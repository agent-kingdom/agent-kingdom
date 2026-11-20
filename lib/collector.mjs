// Collects Claude Code agent state from disk files:
//   ~/.claude/sessions/<pid>.json             — live sessions (busy / idle / waiting status)
//   ~/.claude/projects/<slug>/<session>.jsonl — transcript: actions, title, last prompt, model
//   <session>/subagents/agent-*.jsonl         — subagents (+ meta.json with description)
//   <session>/subagents/workflows/wf_*/       — workflow agents (+ journal.jsonl)
//   <session>/workflows/wf_*.json             — written at workflow run completion (completed / killed)
//   <session>/workflows/scripts/<name>-wf_*.js — workflow script: name and agent count (a rerun
//                                               points to its script in the Workflow tool result in transcript)
//   <session catalog>/.ai/tasks/<task>/plan.md — task plan (stages and their state)
//   ~/.claude/plans/<slug>.md                 — plan from plan mode, approved in session (static: no stages)
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { classifyToolUse, classifyTask, clip, featureFor, modelId, productFor } from './classify.mjs';
import { agentCallCount, parsePlan, titleOf, TODO_STATE } from './plans.mjs';
import { JsonlTail } from './tail.mjs';
import { CodexSource } from './sources/codex.mjs';
import { AntigravitySource } from './sources/antigravity.mjs';
import { Treasury } from './treasury.mjs';

const BOOTSTRAP_BYTES = 1024 * 1024; // on initial read we parse only the tail of the file
const SCAN_CHUNK = 4 << 20; // parse lines from the skipped prefix when they fit in chunk (longest lines ~2 MB)
const MAX_ACTIONS = 40;
const TOOL_GRACE_MS = 60_000; // how long agent "stays in room" after the last tool use
const DORMANT_MS = 15 * 60_000; // session without a status and without writes for this long is dormant
const SUB_QUIET_MS = 12 * 60_000; // subagent without writes for this long (and no pending tool) considered finished...
const SUB_STALE_MS = 20 * 60_000; // ...and older than this is never displayed
const WF_END_SLACK_MS = 5_000; // workflow completion file created few ms after last journal entry
const TASK_COUNTS_MIN = 20; // minimum actions required to evaluate task kind by rooms
const ORDER_WORDS = 6; // prompt with this many words is a directive; shorter ("continue") is only last word
const TRUNCATED_MIN = 190; // last-prompt record truncates to 200 chars + "…"
const FINISH_TOOLS = new Set(['SubagentHandback', 'StructuredOutput']);
const PASTED = /<\/?pasted_content[^>]*>/g;
const AUTO_PROMPT = /^(I hit my usage limit|This session is being continued)/; // application messages, not directives
const INTERRUPTED = '[Request interrupted by user'; // Esc or TaskStop: agent stops working
const TOOL_ID = Buffer.from('"type":"tool_use","id":"');
const USER_REC = Buffer.from('"type":"user"');
const ASSISTANT_REC = Buffer.from('"type":"assistant"');
const TOOL_RESULT = Buffer.from('"tool_use_id"');
const QUEUED = Buffer.from('"commandMode":"prompt"');
const TITLE_REC = /^\{"type":"(ai-title|custom-title|summary|last-prompt)"/;
const TITLE_TYPES = new Set(['ai-title', 'custom-title', 'summary', 'last-prompt']);
const PLAN_APPROVED = Buffer.from('User has approved your plan'); // result of ExitPlanMode after user approval
const WF_RUN = Buffer.from('"runId":"wf_'); // Workflow tool result: run id, name, and script
const WF_RUN_LINE_MAX = 64 << 10; // line with run result is ~3.5 KB; don't search inside huge tool results
const MAX_WF_RUNS = 64;
const WF_MISS_MS = 10_000; // retry failed workflow name lookup no earlier than this many ms
const SCRIPT_MAX_BYTES = 1 << 20;
const PLAN_MAX_AGE_MS = 14 * 24 * 3600_000; // plan untouched longer than this is history, not active work
const TASK_NAME_MIN = 5; // shorter task name ("fix") in branch or session dir is coincidental, not a match
const PLAN_MAX_BYTES = 2 << 20;
const PLAN_DIR_MS = 30_000; // where .ai/tasks lives for session dir — check infrequently
const PLAN_LIST_MS = 5_000; // new task folders appear rarely; plan modifications caught by stat every tick
const PLAN_UP_LEVELS = 4; // session may be launched inside a repo subdirectory
const MAX_PLAN_REFS = 16;
const MAX_TODOS = 40;
const TASK_PLAN = /\/\.ai\/tasks\/[^/]+\/plan\.md$/;
// Plan path in Bash command ("cat .ai/tasks/x/plan.md", "f=.ai/tasks/x/plan.md"); we don't
// guess shell variables ($WT/...).
const PLAN_IN_CMD = /(?:^|[\s'"`=:(<>|;&])([^\s'"`=:(<>|;&$]*\.ai\/tasks\/[^\s'"`/;|&<>()$]+\/plan\.md)(?![\w.-])/g;

// Collects tool use IDs from bytes [from, to) without decoding the entire buffer; IDs truncated
// at range end are left for next chunk. History copies (api-request-blob) share IDs, avoiding duplicates.
function collectIds(buf, from, to, seen) {
  for (let i = buf.indexOf(TOOL_ID, from); i !== -1 && i < to; i = buf.indexOf(TOOL_ID, i + TOOL_ID.length)) {
    const s = i + TOOL_ID.length;
    const e = buf.indexOf(0x22, s);
    if (e === -1 || e > to) return;
    if (e > s) seen.add(buf.toString('latin1', s, e));
  }
}

// Lines from the skipped prefix of the transcript worth parsing: titles, human prompts (including
// large ones with screenshots), and responses with tool calls — the room of every action counts toward
// the task kind. Tool-less responses too: they carry the model when the tail has only large results or screenshots.
// History copies (api-request-blob) follow API format without "type":"assistant".
function isPrefixLine(line) {
  if (TITLE_REC.test(line.toString('latin1', 0, 40))) return true;
  // From tool results, only approved plan from plan mode (ExitPlanMode) and launched workflow
  // (Workflow: run name and script). Key "runId" without backslashes is a record field,
  // not a quote in result content.
  if (line.indexOf(USER_REC) !== -1) {
    return line.indexOf(TOOL_RESULT) === -1 || line.indexOf(PLAN_APPROVED) !== -1
      || (line.length <= WF_RUN_LINE_MAX && line.indexOf(WF_RUN) !== -1);
  }
  return line.indexOf(ASSISTANT_REC) !== -1 || line.indexOf(QUEUED) !== -1;
}

// Scans bytes [0, end) of a file in chunks without parsing everything: collects unique tool use IDs,
// and with `reduce` also parses lines with titles, prompts, and tool calls.
async function scanFile(file, end, seen, reduce = null) {
  const fh = await fsp.open(file, 'r');
  const buf = Buffer.alloc(Math.max(256, Math.min(SCAN_CHUNK, end)));
  let len = 0; // bytes in buffer: incomplete line from previous chunk + new bytes
  let pos = 0;
  try {
    while (pos < end) {
      if (len === buf.length) { // line longer than buffer: collect IDs immediately, leave overlap
        collectIds(buf, 0, len, seen);
        len = buf.copy(buf, 0, len - 200, len);
      }
      const { bytesRead } = await fh.read(buf, len, Math.min(buf.length - len, end - pos), pos);
      if (!bytesRead) break;
      pos += bytesRead;
      len += bytesRead;
      const last = buf.lastIndexOf(10, len - 1);
      if (last < 0) continue;
      // Complete lines first (action counts toward room totals), then IDs from remainder of chunk.
      for (let s = 0; reduce && s < last;) {
        const e = buf.indexOf(10, s);
        const line = buf.subarray(s, e);
        if (isPrefixLine(line)) {
          try { reduce(JSON.parse(line.toString('utf8'))); } catch { /* a single bad record does not break the rest */ }
        }
        s = e + 1;
      }
      collectIds(buf, 0, last, seen);
      len = buf.copy(buf, 0, last + 1, len);
    }
    collectIds(buf, 0, len, seen);
  } finally { await fh.close(); }
}

function newTranscriptState() {
  return {
    title: null, customTitle: null, lastPrompt: null, prompt: null, firstPrompt: null, order: null,
    cwd: null, branch: null, actions: [], pending: new Map(), counts: {}, seen: new Set(),
    model: null, sideModel: null, // latest response model: main and side conversation, see noteModel()
    effort: null, // effort level of latest main conversation response: low | medium | high | xhigh | max
    lastTs: 0, lastKind: null, finished: false,
    // Agent task list: TodoWrite provides full list at once, TaskCreate/TaskUpdate modify one at a time.
    todoKind: null, todos: [], tasks: new Map(), taskSeq: 0, taskCreates: new Map(),
    planRefs: new Map(), // plan.md touched by session (file tools, Bash) -> { ts, wrote }
    modePlan: null, // { file, ts } — plan from plan mode approved by user
    wfRuns: new Map(), // workflow run (wf_…) -> { name, script } from Workflow tool result
  };
}

// Model that authored the response. In a subagent file, all records have isSidechain, while in a session
// transcript such a record is an external side conversation, so models are kept separate: session only takes main.
function noteModel(s, rec) {
  const m = modelId(rec.message?.model);
  if (m) s[rec.isSidechain ? 'sideModel' : 'model'] = m;
  // Effort only from main conversation (side chain may run on another); perTurnEffort is level for this turn, effort is session setting.
  const e = rec.perTurnEffort || rec.effort;
  if (m && !rec.isSidechain && typeof e === 'string') s.effort = e;
}

// Task list: TodoWrite replaces whole list; TaskCreate appends task with sequential number
// (tool result updates it if Claude Code assigned another), TaskUpdate changes status or deletes.
function noteTodos(s, part) {
  const inp = part.input;
  if (part.name === 'TodoWrite') {
    if (!Array.isArray(inp.todos)) return;
    s.todos = inp.todos.filter((t) => t && typeof t === 'object').slice(0, 200).map((t) => ({
      text: clip(t.content ?? t.subject, 120) || '', active: clip(t.activeForm, 120), state: TODO_STATE[t.status] || 'todo',
    }));
    s.todoKind = 'todos';
    return;
  }
  if (part.name === 'TaskCreate') {
    const id = String(++s.taskSeq);
    s.tasks.set(id, { text: clip(inp.subject ?? inp.description, 120) || '', active: clip(inp.activeForm, 120), state: 'todo' });
    s.taskCreates.set(part.id, id);
    if (s.taskCreates.size > 50) s.taskCreates.delete(s.taskCreates.keys().next().value);
    if (s.tasks.size > 200) s.tasks.delete(s.tasks.keys().next().value);
    s.todoKind = 'tasks';
    return;
  }
  const id = inp.taskId == null ? null : String(inp.taskId);
  const t = id && s.tasks.get(id);
  if (!t) return; // task outside this transcript
  if (inp.status === 'deleted') s.tasks.delete(id);
  else {
    if (TODO_STATE[inp.status]) t.state = TODO_STATE[inp.status];
    if (inp.subject) t.text = clip(inp.subject, 120);
    if (inp.activeForm) t.active = clip(inp.activeForm, 120);
  }
  s.todoKind = 'tasks';
}

// TaskCreate result gives the ID assigned by Claude Code ("Task #3 created…").
function noteTaskId(s, part, rec) {
  const made = s.taskCreates.get(part.tool_use_id);
  if (made === undefined) return;
  s.taskCreates.delete(part.tool_use_id);
  const real = rec.toolUseResult?.task?.id;
  if (real == null || String(real) === made || !s.tasks.has(made) || s.tasks.has(String(real))) return;
  s.tasks = new Map([...s.tasks].map(([k, v]) => [k === made ? String(real) : k, v]));
  if (Number(real) > s.taskSeq) s.taskSeq = Number(real);
}

// Task plans touched by session: path in file tool or Bash command. wrote =
// write via file tool; read-only (including Bash) associates plan with session only in its repo —
// a session viewing another's plans does not adopt them.
const WRITE_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);

function notePlanRefs(s, part, cwd, ts) {
  const add = (p, wrote) => {
    let f = String(p);
    if (f.startsWith('~/')) f = path.join(os.homedir(), f.slice(2));
    else if (!path.isAbsolute(f)) {
      if (!cwd) return;
      f = path.resolve(cwd, f);
    }
    f = path.normalize(f);
    if (!TASK_PLAN.test(f)) return;
    const was = s.planRefs.get(f);
    s.planRefs.delete(f);
    s.planRefs.set(f, { ts, wrote: wrote || Boolean(was?.wrote) });
    if (s.planRefs.size > MAX_PLAN_REFS) s.planRefs.delete(s.planRefs.keys().next().value);
  };
  const inp = part.input;
  const fp = inp.file_path ?? inp.notebook_path;
  if (typeof fp === 'string' && fp.includes('.ai/tasks/')) add(fp, WRITE_TOOLS.has(part.name));
  if (part.name === 'Bash' && typeof inp.command === 'string' && inp.command.includes('.ai/tasks/')) {
    for (const m of inp.command.matchAll(PLAN_IN_CMD)) add(m[1], false);
  }
}

// New (not yet counted) tool call: task list and plan references. Side conversation
// (isSidechain — subagent recorded in parent transcript) does not alter session task list or plan.
function noteTool(s, part, rec, ts) {
  if (rec.isSidechain || !part.input || typeof part.input !== 'object') return;
  if (part.name === 'TodoWrite' || part.name === 'TaskCreate' || part.name === 'TaskUpdate') noteTodos(s, part);
  else notePlanRefs(s, part, rec.cwd || s.cwd, ts);
}

// Approved plan from plan mode: ExitPlanMode result has content and file path. Rejected
// plan (result is error string) does not belong to session — may be transferred to another.
function notePlanMode(s, rec, ts) {
  const r = rec.toolUseResult;
  if (!rec.isSidechain && r && typeof r === 'object' && typeof r.plan === 'string' && typeof r.filePath === 'string' && r.filePath.endsWith('.md')) {
    s.modePlan = { file: r.filePath, ts };
  }
}

// Launched workflow: Workflow tool result provides run id, workflow name, and script path.
// Rerunning (scriptPath param) gets a new id, while its script retains the filename
// from the first run — without this entry we wouldn't know the name or agent count.
function noteWorkflowRun(s, rec) {
  const r = rec.toolUseResult;
  if (rec.isSidechain || !r || typeof r !== 'object' || typeof r.runId !== 'string' || !/^wf_[\w-]+$/.test(r.runId)) return;
  const name = typeof r.workflowName === 'string' ? clip(r.workflowName, 80) : null;
  const script = typeof r.scriptPath === 'string' && path.isAbsolute(r.scriptPath) ? r.scriptPath : null;
  if (!name && !script) return;
  s.wfRuns.delete(r.runId);
  s.wfRuns.set(r.runId, { name: name || null, script });
  if (s.wfRuns.size > MAX_WF_RUNS) s.wfRuns.delete(s.wfRuns.keys().next().value);
}

function todosView(st) {
  const items = st?.todoKind === 'todos' ? st.todos : st?.todoKind === 'tasks' ? [...st.tasks.values()] : null;
  if (!items?.length) return null;
  const cur = items.find((t) => t.state === 'active');
  return {
    items: items.slice(0, MAX_TODOS).map(({ text, state }) => ({ text, state })),
    done: items.filter((t) => t.state === 'done').length,
    total: items.length,
    current: cur ? cur.active || cur.text : null,
  };
}

// Beginning of file, at most max bytes, sliced on line boundary (without partial UTF-8 sequences).
async function readHead(file, size, max) {
  const fh = await fsp.open(file, 'r');
  try {
    const buf = Buffer.alloc(Math.min(size, max));
    const { bytesRead } = await fh.read(buf, 0, buf.length, 0);
    let end = bytesRead;
    if (size > max) {
      const nl = buf.lastIndexOf(10, bytesRead - 1);
      if (nl > 0) end = nl;
    }
    return buf.toString('utf8', 0, end);
  } finally { await fh.close(); }
}

// Agent count from workflow script. Path comes from transcript, so read only a regular
// .js file of reasonable size (not device, not FIFO, not huge file); without it count is unknown.
async function scriptAgents(file) {
  if (!file || !path.isAbsolute(file) || !/\.[cm]?js$/.test(file)) return null;
  try {
    const st = await fsp.stat(file);
    if (!st.isFile() || st.size > SCRIPT_MAX_BYTES) return null;
    return agentCallCount(await fsp.readFile(file, 'utf8'));
  } catch { return null; }
}

// Fallback name for untitled plan: task folder without date ("2026-10-16-pdf-pins" -> "pdf-pins").
const planName = (file) => (TASK_PLAN.test(file) ? path.basename(path.dirname(file)).replace(/^\d{4}-\d{2}-\d{2}-/, '') : 'Plan');

// Plan task name as distinct segment in branch or session directory: "feature/pdf-pin-comments"
// and "…/pdf-pin-comments" match task "2026-10-16-pdf-pin-comments". Case insensitive.
function namesTask(file, texts) {
  const name = planName(file);
  if (!TASK_PLAN.test(file) || name.length < TASK_NAME_MIN) return false;
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu');
  return texts.some((t) => typeof t === 'string' && re.test(t));
}

// Interruption marker in user record: full content or separate text part (not tool result
// that merely quotes this string).
function isInterrupt(c) {
  const hit = (t) => String(t ?? '').trimStart().startsWith(INTERRUPTED);
  return typeof c === 'string' ? hit(c) : Array.isArray(c) && c.some((p) => p?.type === 'text' && hit(p.text));
}

// Action not yet counted: ID to set, room to counters. Same path for file head
// and tail, so counts do not depend on server start time. Returns room and label, or null.
function countTool(s, part) {
  if (!part.id || s.seen.has(part.id)) return null;
  s.seen.add(part.id);
  const view = classifyToolUse(part.name, part.input);
  s.counts[view.zone] = (s.counts[view.zone] || 0) + 1;
  return view;
}

function notePrompt(s, text) {
  const t = String(text || '').replace(PASTED, '').trim();
  if (!t || t.startsWith('<') || t.startsWith('[Request interrupted')) return false;
  if (!s.firstPrompt) s.firstPrompt = t;
  if (!AUTO_PROMPT.test(t) && t.split(/\s+/).length >= ORDER_WORDS) s.order = t;
  s.prompt = t;
  s.lastKind = 'prompt';
  return true;
}

// Human prompts: from user record or message queued while agent was working.
// Returns true when a real directive arrived (not meta, not compact summary).
function notePrompts(s, rec) {
  if (rec.isMeta || rec.isCompactSummary) return false;
  let c = rec.message?.content;
  if (rec.type === 'attachment') {
    if (rec.attachment?.type !== 'queued_command' || rec.attachment.commandMode !== 'prompt') return false;
    c = rec.attachment.prompt;
  }
  if (typeof c === 'string') return notePrompt(s, c);
  if (!Array.isArray(c)) return false;
  let noted = false;
  for (const part of c) if (part?.type === 'text' && notePrompt(s, part.text)) noted = true;
  return noted;
}

function reduceTranscript(s, rec) {
  const ts = rec.timestamp ? Date.parse(rec.timestamp) : 0;
  if (rec.cwd) s.cwd = rec.cwd;
  if (rec.gitBranch) s.branch = rec.gitBranch;
  switch (rec.type) {
    case 'ai-title': if (rec.aiTitle) s.title = rec.aiTitle; return;
    case 'custom-title': if (rec.customTitle) s.customTitle = rec.customTitle; return;
    case 'summary': if (rec.summary && !s.title) s.title = rec.summary; return;
    case 'last-prompt': if (rec.lastPrompt) s.lastPrompt = rec.lastPrompt; return;
    case 'attachment': if (notePrompts(s, rec)) s.finished = false; return;
    case 'user': {
      if (ts) s.lastTs = Math.max(s.lastTs, ts);
      const c = rec.message?.content;
      if (Array.isArray(c)) {
        for (const part of c) {
          if (part?.type !== 'tool_result') continue;
          s.pending.delete(part.tool_use_id);
          noteTaskId(s, part, rec);
        }
      }
      notePlanMode(s, rec, ts);
      noteWorkflowRun(s, rec);
      // New command wakes finished subagent. Interruption (Esc, TaskStop, killed workflow) finishes
      // its work — otherwise it would remain on map until SUB_QUIET_MS or SUB_STALE_MS.
      if (notePrompts(s, rec)) s.finished = false;
      else if (isInterrupt(c)) s.finished = true;
      return;
    }
    case 'assistant': {
      if (ts) s.lastTs = Math.max(s.lastTs, ts);
      noteModel(s, rec);
      const c = rec.message?.content;
      if (!Array.isArray(c)) return;
      let tool = false;
      let fresh = false;
      let finish = false;
      for (const part of c) {
        if (part?.type === 'tool_use') {
          tool = true;
          // Same action second time (repeated history, copy from prefix) — already counted.
          const view = countTool(s, part);
          if (!view) continue;
          noteTool(s, part, rec, ts);
          s.actions.push({ id: part.id, ts, zone: view.zone, label: view.label });
          if (s.actions.length > MAX_ACTIONS) s.actions.shift();
          s.pending.set(part.id, ts);
          s.lastKind = 'tool';
          fresh = true;
          if (FINISH_TOOLS.has(part.name)) finish = true;
        } else if (part?.type === 'thinking' || part?.type === 'redacted_thinking') {
          s.lastKind = 'thinking';
        } else if (part?.type === 'text' && part.text?.trim()) {
          s.lastKind = 'text';
        }
      }
      // Result returned or turn ended without tools: agent finished. New tool: working again.
      if (finish || (!tool && rec.message?.stop_reason === 'end_turn')) s.finished = true;
      else if (fresh) s.finished = false;
    }
  }
}

// Skipped prefix on startup: titles, prompts, and rooms of all actions, so counters
// (and task kind) do not depend on server start time. Same for task list, plan traces,
// plan mode plan, launched workflows, and model. Recent actions, timestamp, and completion come from file tail.
function reducePrefix(s, rec) {
  const ts = rec.timestamp ? Date.parse(rec.timestamp) : 0;
  if (rec.type === 'user' || rec.type === 'attachment') {
    notePrompts(s, rec);
    if (rec.type === 'user') {
      notePlanMode(s, rec, ts);
      noteWorkflowRun(s, rec);
    }
  } else if (TITLE_TYPES.has(rec.type)) reduceTranscript(s, rec);
  else if (rec.type === 'assistant') {
    noteModel(s, rec);
    if (!Array.isArray(rec.message?.content)) return;
    for (const part of rec.message.content) if (part?.type === 'tool_use' && countTool(s, part)) noteTool(s, part, rec, ts);
  }
}

const scanPrefix = (file, end, s) => scanFile(file, end, s.seen, (rec) => reducePrefix(s, rec));

function newJournalState() {
  return { started: new Map(), done: new Set() };
}

function reduceJournal(s, rec) {
  if (!rec.agentId) return;
  if (rec.type === 'started') s.started.set(rec.agentId, { label: rec.label, phase: rec.phase });
  else if (['result', 'error', 'failed', 'cancelled'].includes(rec.type)) s.done.add(rec.agentId);
}

// PID can be reused by another process — on Linux we also check process start time.
function isAlive(sess) {
  try { process.kill(sess.pid, 0); } catch (e) { if (e.code !== 'EPERM') return false; }
  if (sess.procStart && process.platform === 'linux') {
    try {
      const stat = fs.readFileSync(`/proc/${sess.pid}/stat`, 'utf8');
      return stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19] === String(sess.procStart);
    } catch { return false; }
  }
  return true;
}

// Session status. Claude Code writes it to the session file, but not every app does: Code in the Claude
// desktop app often leaves the field out and keeps the process alive after its chat window is closed.
// Without a status we infer it from the transcript: a pending tool call or a recent write means busy,
// otherwise the session waits for a message, and after DORMANT_MS of silence it is dormant (most likely
// closed in the app). An unknown status is never "busy" by default — that kept closed sessions on the map as working.
export function sessionStatus(sess, st, now) {
  if (['busy', 'idle', 'waiting'].includes(sess.status)) return { status: sess.status, statusKnown: true, dormant: false };
  const last = Math.max(Number(st?.lastTs) || 0, Number(sess.updatedAt) || 0, Number(sess.startedAt) || 0);
  const quiet = last ? now - last : Infinity;
  const tool = st?.actions?.at(-1);
  const pending = Boolean(tool && st.pending?.has(tool.id));
  if (quiet < TOOL_GRACE_MS || (pending && quiet < DORMANT_MS)) return { status: 'busy', statusKnown: false, dormant: false };
  return { status: 'idle', statusKnown: false, dormant: quiet >= DORMANT_MS };
}

function workingView(st, now) {
  if (!st) return { zone: 'brief', label: 'Pracuje…' };
  const last = st.actions.at(-1);
  if (last && (st.pending.has(last.id) || now - last.ts < TOOL_GRACE_MS)) return { zone: last.zone, label: last.label };
  return { zone: 'brief', label: st.lastKind === 'text' ? 'Pisze odpowiedź' : 'Myśli…' };
}

function sessionView(status, st, now) {
  if (status === 'waiting') {
    const last = st?.actions.at(-1);
    return { zone: 'lounge', label: last && st.pending.has(last.id) ? `Czeka na zgodę: ${last.label}` : 'Czeka na Twoją decyzję' };
  }
  if (status === 'idle') return { zone: 'lounge', label: 'Czeka na Twoją wiadomość' };
  return workingView(st, now);
}

// Same message: matching prefixes after normalizing whitespace (a few hundred chars suffice — directive
// can be 100k chars long). Prefix check is only sufficient when the shorter one is a last-prompt
// record truncated to 200 chars ("…" suffix); short "ok" is not the directive "ok, now rebuild...".
function samePrompt(a, b) {
  const head = (s) => String(s).slice(0, 600).replace(/\s+/g, ' ').trim().slice(0, 400);
  const x = head(a);
  const y = head(b);
  if (x === y) return true;
  const [short, long, raw] = x.length <= y.length ? [x, y, a] : [y, x, b];
  return String(raw).length >= TRUNCATED_MIN && short.endsWith('…') && long.startsWith(short.slice(0, -1).trimEnd());
}

const publicActions = (st) => (st?.actions || []).slice(-24).map(({ ts, zone, label }) => ({ ts, zone, label }));
const toolUses = (st) => (st ? st.seen.size : 0);
// Actions used to assess task kind (excluding planning and delegation in briefing room).
const taskActions = (st) => Object.entries(st?.counts || {}).reduce((n, [zone, k]) => (zone === 'brief' ? n : n + k), 0);
const sum = (map) => [...(map?.values() || [])].reduce((a, b) => a + b, 0);

export class Collector extends EventEmitter {
  constructor({ claudeDir, products }) {
    super();
    this.products = products;
    this.sessionsDir = path.join(claudeDir, 'sessions');
    this.projectsDir = path.join(claudeDir, 'projects');
    this.plansDir = path.resolve(claudeDir, 'plans'); // compared with path.resolve(file)
    this.tails = new Map();
    this.metas = new Map();
    this.wfInfo = new Map(); // workflow -> { name, total, parent }: name and agent count from script
    this.transcripts = new Map();
    this.taskById = new Map(); // session -> { key, task, counted }: task kind doesn't jump every tick
    this.teamCounts = new Map(); // session -> Map(agentId -> unique actions) across all its subagents
    this.fileCounts = new Map(); // untracked subagent file -> { size, n, parent }
    this.wfEnded = new Map(); // workflow -> { mtimeMs of run end file, parent }
    this.planOf = new Map(); // live session -> its plan file (only these files served by /api/plan)
    this.planCache = new Map(); // plan file -> { mtimeMs, size, view, touched }: parsed on change
    this.taskDirs = new Map(); // session dir -> { dir: <repo>/.ai/tasks or null, at }
    this.taskLists = new Map(); // .ai/tasks dir -> { files: [plan.md…], at }
    this.codex = new CodexSource({ products: this.products });
    this.antigravity = new AntigravitySource({ products: this.products });
    this.treasury = new Treasury({ claudeDir });
    this.snapshot = null;
    this.lastJson = '';
    this.logged = new Set();
  }

  start(intervalMs = 1000) {
    const loop = async () => {
      try { await this.tick(); } catch (e) { this.warn(e); }
      setTimeout(loop, intervalMs);
    };
    loop();
  }

  // Errors repeat every tick (also alternating), so we log each once. Key is message
  // and throw location — the rest of stack depends on caller. Set cleared every 200 distinct errors.
  warn(e) {
    const msg = String(e?.stack || e).split('\n', 2).join('\n');
    if (this.logged.has(msg)) return;
    if (this.logged.size >= 200) this.logged.clear();
    this.logged.add(msg);
    console.error('[sparta]', e);
  }

  tail(file, kind = 'transcript') {
    let t = this.tails.get(file);
    if (!t) {
      t = kind === 'journal'
        ? new JsonlTail(file, reduceJournal, newJournalState, { bootstrap: Infinity })
        : new JsonlTail(file, reduceTranscript, newTranscriptState, { prefix: scanPrefix });
      this.tails.set(file, t);
    }
    return t;
  }

  async tick() {
    const now = Date.now();
    const agents = [];
    const live = new Set();
    const sessions = [];
    for (const sess of await this.liveSessions()) {
      live.add(sess.sessionId);
      // A single unreadable session must not stop the entire snapshot.
      try {
        const file = await this.findTranscript(sess.sessionId);
        let st = null;
        if (file) {
          const t = this.tail(file);
          await t.sync();
          st = t.state;
        }
        const agent = this.sessionAgent(sess, st, now);
        const team = file ? await this.subagents(file, agent, now, st) : [];
        agent.teamToolUses = sum(this.teamCounts.get(agent.id));
        agents.push(agent, ...team);
        sessions.push({ agent, sess, st });
      } catch (e) {
        this.warn(e);
        continue;
      }
    }
    await this.plans(sessions, now);
    const [codexAgents, agyAgents] = await Promise.all([
      this.codex.poll(now).catch((e) => { this.warn(e); return []; }),
      this.antigravity.poll(now).catch((e) => { this.warn(e); return []; }),
    ]);
    agents.push(...codexAgents, ...agyAgents);
    // Skarbiec: plan limits and per-session spend (estimated share of the Claude 5 h window, with helpers).
    const treasury = await this.treasury.poll(now).catch((e) => { this.warn(e); return null; });
    if (treasury) for (const a of agents) if (a.kind === 'session' && a.vendor === 'claude') a.spend = treasury.sessions[a.id] || null;
    for (const [file, t] of this.tails) if (now - t.touched > 5 * 60_000) this.tails.delete(file);
    for (const [file, c] of this.planCache) if (now - c.touched > 5 * 60_000) this.planCache.delete(file);
    for (const map of [this.taskDirs, this.taskLists]) for (const [k, v] of map) if (now - v.at > 10 * 60_000) map.delete(k);
    for (const map of [this.taskById, this.teamCounts, this.planOf]) for (const id of map.keys()) if (!live.has(id)) map.delete(id);
    for (const map of [this.fileCounts, this.wfEnded, this.wfInfo]) for (const [k, c] of map) if (!live.has(c.parent)) map.delete(k);

    const json = JSON.stringify([agents, treasury && { ...treasury, at: 0 }]);
    this.snapshot = { at: now, agents, treasury };
    if (json !== this.lastJson) {
      this.lastJson = json;
      this.emit('snapshot', this.snapshot);
    }
  }

  async liveSessions() {
    let names;
    try { names = await fsp.readdir(this.sessionsDir); } catch { return []; }
    const out = [];
    for (const n of names) {
      if (!n.endsWith('.json')) continue;
      let d;
      try { d = JSON.parse(await fsp.readFile(path.join(this.sessionsDir, n), 'utf8')); } catch { continue; }
      if (d?.pid && d.sessionId && isAlive(d)) out.push(d);
    }
    return out.sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0));
  }

  async findTranscript(sessionId) {
    const cached = this.transcripts.get(sessionId);
    // A session that enters a worktree (EnterWorktree) gets its transcript moved to that worktree's project directory,
    // together with subagents/ and workflows/. Once the remembered file is gone, search again; otherwise the session
    // would stay visible without its team.
    if (cached?.file && fs.existsSync(cached.file)) return cached.file;
    if (cached && !cached.file && Date.now() - cached.checkedAt < 10_000) return null;
    let file = null;
    try {
      for (const dir of await fsp.readdir(this.projectsDir)) {
        const f = path.join(this.projectsDir, dir, `${sessionId}.jsonl`);
        if (fs.existsSync(f)) { file = f; break; }
      }
    } catch { /* missing projects directory */ }
    this.transcripts.set(sessionId, { file, checkedAt: Date.now() });
    return file;
  }

  // Task kind determines the building type, so compute it once: recalculate only on title
  // or branch change, or when words yielded nothing and there are enough actions to evaluate by rooms.
  // We ignore the last prompt ("continue"). The threshold is checked against the same
  // counters that are then evaluated so an empty assessment does not freeze "other".
  taskFor(id, title, st) {
    const key = `${title}|${st?.branch || ''}`;
    const counted = taskActions(st) >= TASK_COUNTS_MIN;
    const cached = this.taskById.get(id);
    if (cached && cached.key === key && !(cached.task.id === 'other' && counted && !cached.counted)) return cached.task;
    const task = classifyTask([title, st?.firstPrompt, st?.branch], counted ? st.counts : null);
    this.taskById.set(id, { key, task, counted });
    return task;
  }

  sessionAgent(sess, st, now) {
    const { status, statusKnown, dormant } = sessionStatus(sess, st, now);
    const cwd = st?.cwd || sess.cwd;
    const branch = st?.branch || null;
    const title = st?.customTitle || st?.title || sess.name || path.basename(cwd || '');
    // Directive is the last substantive command; short "continue" is shown separately as lastWord.
    // Transcript prompt is the most up-to-date: last-prompt record does not keep up with messages
    // queued while agent was working, so it serves only as fallback.
    const latest = st?.prompt || st?.lastPrompt || null;
    const order = st?.order || null;
    const view = dormant ? { zone: 'lounge', label: 'Uśpiona: od dawna bez ruchu, pewnie zamknięta w aplikacji' } : sessionView(status, st, now);
    return {
      id: sess.sessionId,
      vendor: 'claude',
      model: st?.model || null,
      effort: st?.effort || null,
      kind: 'session',
      parentId: null,
      name: sess.name || sess.sessionId.slice(0, 8),
      title: clip(title, 90),
      prompt: clip(order || latest, 300),
      lastWord: order && latest && !samePrompt(latest, order) ? clip(latest, 120) : null,
      product: productFor(cwd, this.products),
      feature: featureFor(branch, cwd),
      branch,
      cwd,
      app: sess.entrypoint || null,
      task: this.taskFor(sess.sessionId, title, st),
      status,
      statusKnown,
      dormant,
      alert: status === 'waiting',
      zone: view.zone,
      bubble: view.label,
      startedAt: sess.startedAt || null,
      lastTs: st?.lastTs || sess.updatedAt || null,
      // Since when current status lasts (Claude Code records this in session file); map computes signal freshness from it.
      statusSince: Number(sess.statusUpdatedAt) || null,
      toolUses: toolUses(st),
      teamToolUses: 0,
      actions: publicActions(st),
      plan: null, // plan file and stages — populated by plans() after inspecting all sessions
      todos: todosView(st),
      flows: [], // ongoing session workflows — populated by subagents()
    };
  }

  // Session team: subagents and workflow agents. st — session transcript state (workflow runs
  // from Workflow tool results).
  async subagents(transcript, parent, now, st) {
    const dir = path.join(transcript.slice(0, -'.jsonl'.length), 'subagents');
    const out = [];
    const team = new Map();
    await this.scanAgentDir(dir, parent, now, out, team, null);
    let wfs = [];
    try { wfs = await fsp.readdir(path.join(dir, 'workflows')); } catch { /* no workflows */ }
    for (const wf of wfs) {
      const run = st?.wfRuns?.get(wf) || null;
      await this.scanAgentDir(path.join(dir, 'workflows', wf), parent, now, out, team, { id: wf, sessionDir: path.dirname(dir), run });
    }
    this.teamCounts.set(parent.id, team);
    return out;
  }

  async scanAgentDir(dir, parent, now, out, team, wf) {
    let names;
    try { names = await fsp.readdir(dir); } catch { return; }
    let journal = null;
    let journalMtime = 0;
    let ended = false;
    let info;
    const running = new Set();
    for (const n of names) {
      if (!n.startsWith('agent-') || !n.endsWith('.jsonl')) continue;
      try {
        const file = path.join(dir, n);
        const agentId = n.slice('agent-'.length, -'.jsonl'.length);
        let stat;
        try { stat = await fsp.stat(file); } catch { continue; }
        const stale = now - stat.mtimeMs > SUB_STALE_MS;
        if (wf && !journal && !stale) {
          const jt = this.tail(path.join(dir, 'journal.jsonl'), 'journal');
          await jt.sync();
          journal = jt.state;
          journalMtime = jt.mtimeMs;
          ended = await this.workflowEnded(wf, jt.mtimeMs, parent.id);
        }
        // We don't track finished or long-untouched agents, but their actions count toward construction progress.
        if (stale || ended || journal?.done.has(agentId)) {
          team.set(agentId, await this.countFile(file, stat.size, parent.id));
          continue;
        }
        const t = this.tail(file);
        await t.sync();
        const st = t.state;
        team.set(agentId, st.seen.size);
        if (st.finished) continue;
        // Workflow agent is alive until journal records its end — even when thinking long without writes.
        if (!journal?.started.has(agentId)) {
          const pendingRecent = [...st.pending.values()].some((ts) => now - ts < SUB_STALE_MS);
          if (now - t.mtimeMs > SUB_QUIET_MS && !pendingRecent) continue;
        }

        const meta = await this.meta(path.join(dir, `agent-${agentId}.meta.json`));
        // Foreground subagent ends together with parent turn.
        if (!wf && meta?.requestShape === 'foreground' && parent.status !== 'busy') continue;
        if (wf && info === undefined) info = await this.workflowInfo(wf, parent.id, now);

        const started = journal?.started.get(agentId);
        const label = started?.label || meta?.description || meta?.agentType || 'subagent';
        const view = workingView(st, now);
        out.push({
          id: agentId,
          vendor: 'claude',
          model: st.sideModel || st.model,
          kind: wf ? 'workflow' : 'subagent',
          parentId: parent.id,
          name: clip(label, 40),
          title: clip(label, 90),
          agentType: meta?.agentType || null,
          phase: started?.phase || meta?.workflowPhase || null,
          workflow: info?.name ?? null,
          prompt: clip(st.firstPrompt, 300),
          product: parent.product,
          feature: parent.feature,
          branch: parent.branch,
          cwd: st.cwd || parent.cwd,
          task: parent.task,
          status: 'busy',
          alert: false,
          zone: view.zone,
          bubble: view.label,
          lastTs: st.lastTs || null,
          toolUses: toolUses(st),
          actions: publicActions(st),
        });
        if (wf) running.add(agentId);
      } catch (e) {
        this.warn(e); // corrupted file of one agent does not hide the rest of the team
      }
    }
    // Ongoing workflow: someone is working or journal is fresh (nobody works between phases).
    if (wf && journal && !ended && (running.size || now - journalMtime < SUB_QUIET_MS)) {
      if (info === undefined) info = await this.workflowInfo(wf, parent.id, now);
      parent.flows.push(flowView(info, journal, running));
    }
  }

  // Workflow run end. Claude Code writes file <session>/workflows/<wf>.json only then
  // (status completed or killed), a few ms after the last journal entry. A killed workflow writes
  // nothing to the journal, so without this its agents would stay on map until SUB_STALE_MS. Journal
  // distinctly newer than file = resumed run that is ongoing again.
  async workflowEnded(wf, journalMtime, parent) {
    const known = this.wfEnded.get(wf.id);
    if (known && known.mtimeMs >= journalMtime - WF_END_SLACK_MS) return true;
    let st;
    try { st = await fsp.stat(path.join(wf.sessionDir, 'workflows', `${wf.id}.json`)); } catch { return false; }
    if (st.mtimeMs < journalMtime - WF_END_SLACK_MS) return false;
    this.wfEnded.set(wf.id, { mtimeMs: st.mtimeMs, parent });
    return true;
  }

  // Unique actions in untracked subagent file: scanned once per file size.
  async countFile(file, size, parent) {
    const t = this.tails.get(file);
    if (t && t.offset === size) return t.state.seen.size;
    const cached = this.fileCounts.get(file);
    if (cached && cached.size === size) return cached.n;
    const seen = new Set();
    try { await scanFile(file, size, seen); } catch { return cached?.n ?? 0; }
    this.fileCounts.set(file, { size, n: seen.size, parent });
    return seen.size;
  }

  async meta(file) {
    if (this.metas.has(file)) return this.metas.get(file);
    try {
      const m = JSON.parse(await fsp.readFile(file, 'utf8'));
      this.metas.set(file, m);
      return m;
    } catch { return null; }
  }

  // Workflow name and agent count (from script code). First try Workflow tool result from session
  // transcript (wf.run: run name and script — also for reruns whose script holds the initial run id),
  // otherwise fallback to <name>-<wf_id>.js in session scripts dir. Remember matches until session ends;
  // retry failed lookups after WF_MISS_MS or immediately when transcript yields a (new) tool result.
  async workflowInfo(wf, parent, now = Date.now()) {
    const known = this.wfInfo.get(wf.id);
    if (known?.name) return known;
    if (known && known.run === (wf.run || null) && now - known.at < WF_MISS_MS) return null;
    let name = wf.run?.name || null;
    let script = wf.run?.script || null;
    if (!name || !script) {
      const dir = path.join(wf.sessionDir, 'workflows', 'scripts');
      let f;
      try { f = (await fsp.readdir(dir)).find((x) => x.endsWith(`-${wf.id}.js`)); } catch { /* no scripts directory */ }
      if (f) {
        name ||= f.slice(0, -`-${wf.id}.js`.length);
        script ||= path.join(dir, f);
      }
    }
    // Script path only (without name in result): name from first run file.
    if (!name && script) name = path.basename(script).replace(/-wf_[\w-]+\.js$/, '').replace(/\.[cm]?js$/, '') || null;
    if (!name) {
      this.wfInfo.set(wf.id, { name: null, total: null, parent, at: now, run: wf.run || null });
      return null;
    }
    const info = { name, total: await scriptAgents(script), parent, at: now };
    this.wfInfo.set(wf.id, info);
    return info;
  }

  // Plans of all live sessions. File selection priority:
  //   1. session plan.md: written by session via file tool or located in its repo and read by it
  //      (including Bash) — newest among them,
  //   2. plan from plan mode approved in this session — ahead of 1. when approved later than
  //      session last touched its plan.md (session switched to a new task),
  //   3. fallback: newest plan.md in <session repo>/.ai/tasks/*/, provided it is not owned by another
  //      live session (two sessions in one repo don't share someone else's plan) and appears to be this
  //      session's work — see fallbackPlan().
  // Untouched plan older than PLAN_MAX_AGE_MS is history — skipped.
  async plans(sessions, now) {
    const owners = new Map();
    for (const one of sessions) {
      try {
        const dirs = new Set();
        for (const cwd of new Set([one.agent.cwd, one.sess.cwd].filter(Boolean))) {
          const d = await this.tasksDir(cwd, now);
          if (d) dirs.add(d);
        }
        one.dirs = dirs;
        one.mine = [...(one.st?.planRefs || [])]
          .filter(([f, r]) => r.wrote || dirs.has(path.dirname(path.dirname(f)))).map(([f]) => f);
        for (const f of one.mine) {
          if (!owners.has(f)) owners.set(f, new Set());
          owners.get(f).add(one.agent.id);
        }
      } catch (e) {
        this.warn(e);
      }
    }
    for (const { agent, sess, st, dirs, mine = [] } of sessions) {
      try {
        const mode = st?.modePlan && path.dirname(path.resolve(st.modePlan.file)) === this.plansDir ? st.modePlan : null;
        const touched = Math.max(0, ...mine.map((f) => st.planRefs.get(f)?.ts || 0));
        let best = mode && mode.ts > touched ? await this.newestPlan([mode.file], now, mode.ts) : null;
        if (!best) best = await this.newestPlan(mine, now);
        if (!best && mode) best = await this.newestPlan([mode.file], now, mode.ts);
        if (!best) best = await this.fallbackPlan(agent, sess, dirs, owners, now);
        if (best) this.planOf.set(agent.id, best.file);
        else this.planOf.delete(agent.id);
        agent.plan = best?.view || null;
      } catch (e) {
        this.warn(e);
      }
    }
  }

  // Fallback for session without its own plan traces: newest plan.md from its repo, but only one
  // that appears to be its work — modified while session was already alive (e.g. by its workflow whose writes don't
  // land in session transcript), or with task name in branch or session dir. A new session in main
  // repo does not inherit someone else's plan from a week ago, and a plan with all stages completed is
  // history, not active work. Session receives its own plans as soon as it reads or writes them (step 1).
  async fallbackPlan(agent, sess, dirs, owners, now) {
    const since = Number(sess?.startedAt) || 0;
    // Search task name in branch and session path relative downward from repo folder — not in parent
    // folders (e.g. "1-PROJECT-(RC)", "progs"), which would match every session on this machine.
    const names = (file) => {
      const root = path.dirname(path.dirname(path.dirname(path.dirname(file)))); // <repo>/.ai/tasks/<task>/plan.md
      const rel = (cwd) => {
        if (!cwd) return null;
        const r = path.relative(path.dirname(root), cwd);
        return r && !r.startsWith('..') && !path.isAbsolute(r) ? r : null;
      };
      return [agent.branch, rel(agent.cwd), rel(sess?.cwd)];
    };
    const ours = (file, mtimeMs) => (since > 0 && mtimeMs >= since) || namesTask(file, names(file));
    // Candidates by listing timestamp (at most a few seconds old); strictly inspect the 3 newest.
    const cands = [];
    for (const d of dirs || []) cands.push(...await this.taskPlans(d, now));
    const free = cands.filter(({ file, mtimeMs }) => now - mtimeMs <= PLAN_MAX_AGE_MS
      && (!owners.get(file) || owners.get(file).has(agent.id)) && ours(file, mtimeMs));
    const files = free.sort((a, b) => b.mtimeMs - a.mtimeMs).slice(0, 3).map((c) => c.file);
    return this.newestPlan(files, now, 0, (file, st, view) => ours(file, st.mtimeMs) && !(view.total > 0 && view.done === view.total));
  }

  // Newest (by mtime) plan from list that exists, is fresh, can be read, and — when accept(file, stat, view)
  // is provided — passes that test.
  async newestPlan(files, now, since = 0, accept = null) {
    const found = [];
    for (const f of new Set(files)) {
      let st;
      try { st = await fsp.stat(f); } catch { continue; }
      if (st.isFile() && now - Math.max(st.mtimeMs, since) <= PLAN_MAX_AGE_MS) found.push({ f, st });
    }
    found.sort((a, b) => b.st.mtimeMs - a.st.mtimeMs);
    for (const { f, st } of found) {
      const view = await this.planView(f, st);
      if (view && (!accept || accept(f, st, view))) return { file: f, view };
    }
    return null;
  }

  // Plan view for snapshot (without content). Parsed only when mtime or size changes.
  // Plan from plan mode (~/.claude/plans) is written once by Claude Code on approval and never modified
  // afterwards: its stages would stay forever "todo" keeping construction at 0% with "Stage 1/N". Such
  // plan is static (static: true): title and content (/api/plan) remain, stages omitted — progress
  // is calculated from actions instead. Task plan (.ai/tasks) has static: false.
  async planView(file, st) {
    const c = this.planCache.get(file);
    if (c && c.mtimeMs === st.mtimeMs && c.size === st.size) {
      c.touched = Date.now();
      return c.view;
    }
    let view = null;
    if (await this.safePlan(file)) {
      const p = parsePlan(await readHead(file, st.size, PLAN_MAX_BYTES), { fallbackTitle: planName(file) });
      const mtime = Math.round(st.mtimeMs);
      view = path.dirname(path.resolve(file)) === this.plansDir
        ? { file, title: p.title, mtime, stages: [], done: 0, total: 0, current: null, static: true }
        : { file, title: p.title, mtime, stages: p.stages, done: p.done, total: p.total, current: p.current, static: false };
    }
    this.planCache.set(file, { mtimeMs: st.mtimeMs, size: st.size, view, touched: Date.now() });
    return view;
  }

  // Only plan files are served: .ai/tasks/<task>/plan.md or *.md in ~/.claude/plans, also after
  // resolving symlinks (symlink plan.md -> ~/.ssh/... will not pass).
  async safePlan(file) {
    let real;
    try { real = await fsp.realpath(file); } catch { return false; }
    if (TASK_PLAN.test(real)) return true;
    if (!real.endsWith('.md')) return false;
    try { return path.dirname(real) === await fsp.realpath(this.plansDir); } catch { return false; }
  }

  // Directory .ai/tasks in session repo: inside session directory or several parent levels (session may
  // be in repo subdirectory). Cache result briefly.
  async tasksDir(cwd, now) {
    let d = this.taskDirs.get(cwd);
    if (!d || now - d.at > PLAN_DIR_MS) {
      let dir = null;
      for (let p = path.resolve(cwd), k = 0; k <= PLAN_UP_LEVELS; k++, p = path.dirname(p)) {
        try {
          if ((await fsp.stat(path.join(p, '.ai', 'tasks'))).isDirectory()) { dir = path.join(p, '.ai', 'tasks'); break; }
        } catch { /* not here */ }
        if (p === path.dirname(p) || p === os.homedir()) break;
      }
      d = { dir, at: now };
      this.taskDirs.set(cwd, d);
    }
    return d.dir;
  }

  // plan.md in task folders (<.ai/tasks>/<task>/plan.md) with mtime. Refresh list every
  // few seconds so tick cost doesn't scale with number of old tasks in repo.
  async taskPlans(dir, now) {
    let l = this.taskLists.get(dir);
    if (!l || now - l.at > PLAN_LIST_MS) {
      const plans = [];
      try {
        for (const e of await fsp.readdir(dir, { withFileTypes: true })) {
          if (!e.isDirectory()) continue;
          const file = path.join(dir, e.name, 'plan.md');
          try { plans.push({ file, mtimeMs: (await fsp.stat(file)).mtimeMs }); } catch { /* folder without plan */ }
        }
      } catch { /* directory gone */ }
      l = { plans, at: now };
      this.taskLists.set(dir, l);
    }
    return l.plans;
  }

  // Full plan content for /api/plan: strictly the file assigned to this live session by the last tick —
  // path is never supplied externally.
  async readPlan(sessionId) {
    const file = this.planOf.get(sessionId);
    if (!file || !(await this.safePlan(file))) return null;
    let st;
    try { st = await fsp.stat(file); } catch { return null; }
    if (!st.isFile()) return null;
    const markdown = await readHead(file, st.size, PLAN_MAX_BYTES);
    return { file, title: titleOf(markdown) || planName(file), mtime: Math.round(st.mtimeMs), markdown };
  }
}

// Workflow progress: phase of the latest launched agent that is still running (or of the last
// one overall), count of finished agents, currently running agents, and total expected agents — when calculable from script.
function flowView(info, journal, running) {
  let phase = null;
  let runningPhase = null;
  for (const [id, a] of journal.started) {
    if (!a.phase) continue;
    phase = a.phase;
    if (running.has(id)) runningPhase = a.phase;
  }
  const total = info?.total != null && info.total >= journal.started.size ? info.total : null;
  return { name: info?.name || 'workflow', phase: clip(runningPhase || phase, 60), done: journal.done.size, running: running.size, total };
}
