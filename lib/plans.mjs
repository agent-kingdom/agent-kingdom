// Task plans and agent progress tracking, without dependencies or I/O (pure functions):
//   parsePlan      — title and stages from free-form Markdown plan.md: table with stage and status columns,
//                    "## Etap …" / "## Stage …" headings, or, as a fallback, checkbox lists
//   stateOf        — stage state (done / active / todo) parsed from Polish and English words and status markers
//   agentCallCount — number of agents a workflow script will spawn, when statically computable without execution
import { clip } from './classify.mjs';

const NAME_MAX = 120;
const NOTE_MAX = 160;
const MAX_STAGES = 40;

// Word boundaries that also support Polish letters: \b treats "ą", "ł" as whitespace.
const words = (body) => new RegExp(`(?<![\\p{L}\\p{N}_])(?:${body})(?![\\p{L}\\p{N}_])`, 'iu');
const END = '(?:e|y|a|o|i|ą|ym|ych|ymi)?'; // participle endings in Polish: zrobione, zrobiony, zrobiona…

const DONE_STEMS = 'zrobion|ukończon|zakończon|skończon|wykonan|zrealizowan|zielon|przyjęt|zatwierdzon|zaakceptowan|scalon|zmergowan|wdrożon|zamknięt|zbudowan|sprawdzon|zweryfikowan|poprawion|zaliczon|dostarczon|wypchnięt|opublikowan';
// Negations are only evaluated near status words: "niezamknięty kontener" is a bug description, not a stage status.
const NEG_STEMS = 'zrobion|ukończon|zakończon|skończon|wykonan|zrealizowan|przyjęt|zatwierdzon|zaakceptowan|scalon|wdrożon|zbudowan|gotow|rozpoczęt|zaczęt';
const DONE_RE = words(`(?:${DONE_STEMS})${END}|(?:zrobił|skończył|zakończył|ukończył|wdrożył|scalił|zatwierdził)\\p{L}{0,3}|przesz(?:ły|ła|ło|edł)|done|complete|completed|finished|merged|shipped|passed|resolved|approved|accepted`);
// A stage that was dropped or skipped is also settled — it counts as done.
const SKIP_RE = words(`odpad(?:a|ł|ła|ło|ły)|pominięt${END}|anulowan${END}|porzucon${END}|zbędn${END}|skipped|cancell?ed|dropped`);
// "Gotowe" / "ready" alone marks completion, but "kod gotowy, przegląd Codexa" means ready for review: stage is in progress.
const READY_RE = words(`gotow${END}|ready`);
const READY_ALL = new RegExp(READY_RE.source, 'giu');
const DONE_MARK = /[✅✔☑🟢✓]|\[[xX]\]/u;
const COMMIT = /(?<![\p{L}])commit(?:em|u|ted)?\s+`?[0-9a-f]{7,40}(?![0-9a-z])/iu;
const ACTIVE_RE = words(`w toku|w trakcie|w realizacji|w budowie|w przygotowaniu|w pracy|trwa|trwają|teraz|obecnie|aktualnie|rozpoczęt${END}|zaczęt${END}|realizowan${END}|in progress|ongoing|wip|underway|started|doing`);
const ACTIVE_MARK = /[▶►🚧⏳🔄🟡◐]|\[[~/-]\]/u;
// Waiting (for human, migration, review) with partial work completed means "active" (in progress).
const WAIT_RE = words(`czeka|czekają|czekam|oczekuje|oczekują|waiting|blocked|zablokowan${END}|wstrzyman${END}|do poprawy|do decyzji|do akceptacji|do przeglądu|do zatwierdzenia`);
// Anticipation ("zaczynam po zatwierdzeniu 6.2", "starts after") indicates the stage has not started yet.
const TODO_RE = words(`do zrobienia|todo|to do|pending|planned|planowan${END}|not started|not yet|jeszcze nie|później|w kolejce|queued|backlog|zaczynam po|zaczniemy|zacznę|ruszam po|starts? after`);
const TODO_MARK = /[⬜☐]|\[ \]/u;
// Negations ("nie zaczęte", "niegotowe", "not done") are normalized to "todo" before scanning for words.
const NEG_PL = new RegExp(`(?<![\\p{L}])nie\\s*(?:${NEG_STEMS})\\p{L}*`, 'giu');
const NEG_EN = /(?<![\p{L}])not\s+(?:yet\s+)?(?:done|finished|completed?|started|merged|approved)(?![\p{L}])/giu;
const DASHES = /^[\s—–\-−·.…?]*$/u;
const EXACT_DONE = /^(?:ok|tak|yes|x|✓|✔|✅|☑|\[x\])[.!]?$/iu;
// In headings, only markers and unambiguous status words count — the rest is the stage name
// ("Etap 2 — gotowy szkielet" is not done).
const HEAD_RE = words('zrobione|gotowe|ukończone|zakończone|skończone|w toku|w trakcie|trwa|teraz|done|in progress|wip|todo|do zrobienia|nie zaczęte|niezaczęte');

const STAGE_WORD = '(?:etap|stage|krok|step|faza|phase)';
const STAGE_COL = /^(?:etap|stage|krok|step|faza|phase|milestone|kamień)/iu;
const STATUS_COL = /^(?:stan|status|state|postęp|progress)(?![\p{L}])/iu;
const NAME_COL = /^(?:zakres|nazwa|opis|cel|co(?![\p{L}])|name|scope|description|title|tytuł|zadanie|task)/iu;
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const STAGE_HEADING = new RegExp(`^${STAGE_WORD}\\s+([\\p{L}\\p{N}][\\p{L}\\p{N}.]*)(.*)$`, 'iu');
const CELL_ID = new RegExp(`^(?:${STAGE_WORD}\\s+)?([\\p{L}\\p{N}][\\p{L}\\p{N}.]*)\\s*[—–:.)-]?\\s*(.*)$`, 'iu');
const LEAD_MARKS = /^(?:\s*(?:[✅✔☑🟢✓▶►🚧⏳🔄🟡◐⬜☐❌]️?|\[[ xX~/-]\]|~~|\*\*|__))+\s*/u;
const CHECK = /^(\s*)[-*+]\s+\[([ xX~/-])\]\s+(.*)$/;
const ROW = /^\s{0,3}\|/;
const SEP = /^\s{0,3}\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/;
const FENCE = /^\s{0,3}(```|~~~)/;
// "Stan: …", "**Stan:** …", "- Status: …", "Stan 6.0 (2026-10-16, uwagi): …", "Stan etapu 2: …", "Stan 2026-10-16: …".
// Only a stage id and parentheses are allowed between the status keyword and colon — "stan płatności: …" is content, not status.
const STATUS_LINE = /^\s{0,3}(?:[-*+]\s+)?(?:\*\*|__)?(?:stan|status|state|postęp|progress)(?:\s+etapu)?(?:\s+([\p{L}\p{N}][\p{L}\p{N}.]{0,10}))?(?:,?\s+\d{4}-\d{2}-\d{2})?(?:\s*\([^()\n]{0,120}\))?\s*(?:\*\*|__)?\s*[:：]\s*(?:\*\*|__)?\s*(.*)$/iu;
// Clause "<id>[ and <id>…]: <status>" in a combined status line, e.g. "6.1a i 6.1: kod gotowy; testy czekają".
const LABEL = '[\\p{L}\\p{N}][\\p{L}\\p{N}.]{0,12}';
const LABELS = `${LABEL}(?:\\s*(?:,|i|oraz|and|&)\\s*${LABEL})*`;
const CLAUSE_SPLIT = new RegExp(`(?<=[.;])\\s+(?=${LABELS}\\s*:\\s)`, 'u');
const CLAUSE = new RegExp(`^\\s*(${LABELS})\\s*:\\s*([\\s\\S]+)$`, 'u');
// "Commity: 6.0 `8f0970342`, 6.1a `80499813e`" — a stage id paired with a commit hash marks the stage as done.
const ID_HASH = new RegExp(`(?<![\\p{L}\\p{N}.])(${LABEL})\\s+(\`?)([0-9a-f]{7,40})\\2(?![0-9a-z])`, 'gu');

// Strips Markdown into plain text for previews/tooltips: removes markup, links, and inline code.
export function stripMd(s) {
  return String(s ?? '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\((?:[^()]|\([^)]*\))*\)/g, '$1')
    .replace(/`+([^`]*)`+/g, '$1')
    .replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, '$2')
    .replace(/(^|[^\p{L}\p{N}*_])([*_])(?=\S)([^*_]*?\S)\2(?![\p{L}\p{N}])/gu, '$1$3')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/\*\*|~~/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Inline code, paths, and filenames are not status words ("p54-started-payment-tile" does not mean "active").
// Commit hashes and short status tokens in `…` (`—`, `OK`) are preserved.
function prose(raw) {
  const code = (_, c) => {
    const x = c.trim();
    return /^[0-9a-f]{7,40}$/.test(x) || EXACT_DONE.test(x) || DASHES.test(x) ? ` ${x} ` : ' · ';
  };
  return stripMd(String(raw ?? '').replace(/`+([^`]*)`+/g, code))
    .replace(/\S*[/\\]\S*/g, ' ')
    .replace(/[\p{L}\p{N}]+(?:[-_.][\p{L}\p{N}]+){2,}/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Determines status from description. sure = recognized keyword or marker; a non-empty description without them
// is tentatively treated as "active" (someone wrote notes about the stage), which yields to any confident signal.
export function stateOf(raw) {
  const t0 = prose(raw);
  if (DASHES.test(t0)) return { state: 'todo', sure: true };
  if (EXACT_DONE.test(t0)) return { state: 'done', sure: true };
  const t = t0.replace(NEG_PL, ' todo ').replace(NEG_EN, ' todo ');
  const done = DONE_RE.test(t) || SKIP_RE.test(t) || DONE_MARK.test(t) || COMMIT.test(t);
  const wait = WAIT_RE.test(t);
  const todo = TODO_RE.test(t) || TODO_MARK.test(t);
  if (ACTIVE_RE.test(t) || ACTIVE_MARK.test(t)) return { state: 'active', sure: true };
  // Partly done, partly waiting or not yet started: stage is in progress.
  if (done) return { state: wait || todo ? 'active' : 'done', sure: true };
  if (READY_RE.test(t)) {
    const rest = t.replace(READY_ALL, ' ').replace(/\d{4}-\d{2}-\d{2}/g, ' ').replace(/[\s\p{P}\p{S}]+/gu, '');
    return { state: wait || todo || rest ? 'active' : 'done', sure: true };
  }
  if (wait) return { state: 'active', sure: true };
  if (todo) return { state: 'todo', sure: true };
  return { state: 'active', sure: false };
}

// Determines status from heading: only explicit markers and unambiguous keywords, otherwise null.
function headingState(text) {
  const t = stripMd(text);
  if (!(DONE_MARK.test(t) || ACTIVE_MARK.test(t) || TODO_MARK.test(t) || /~~/.test(text) || HEAD_RE.test(t))) return null;
  const s = stateOf(/~~/.test(text) && !HEAD_RE.test(t) ? 'pominięte' : t);
  return s.sure ? s.state : null;
}

const isIdLike = (t) => (/\d/.test(t) && t.length <= 10) || /^[A-Z]{1,2}$/.test(t) || /^[IVXL]{1,6}$/.test(t);
const normId = (t) => stripMd(t).toLowerCase().replace(new RegExp(`^${STAGE_WORD}\\s+`, 'iu'), '').replace(/[.:]+$/, '');
const note = (raw) => {
  const t = stripMd(raw);
  return DASHES.test(t) ? null : clip(t, NOTE_MAX);
};

// Extracts stage ID from the beginning of a cell ("S0", "Etap 1 — backend", "6.1a", "2. Testy"); without ID, uses row number.
function splitId(text, k) {
  const m = text.match(CELL_ID);
  const id = m?.[1].replace(/\.+$/, '');
  if (id && isIdLike(id)) return { id, rest: m[2], ordinal: false };
  return { id: String(k + 1), rest: text, ordinal: true };
}

// Fenced code blocks (``` / ~~~) are excluded from the plan: replaced with empty lines so line numbers match.
function maskFences(lines) {
  let open = false;
  return lines.map((l) => {
    if (FENCE.test(l)) { open = !open; return ''; }
    return open ? '' : l;
  });
}

// Parses table row cells: splits by "|", excluding `inline code` and escaped "\|".
function cells(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const out = [];
  let cur = '';
  let code = false;
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (c === '\\' && s[k + 1] === '|') { cur += '|'; k++; continue; }
    if (c === '`') code = !code;
    if (c === '|' && !code) { out.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  out.push(cur.trim());
  return out;
}

function tables(lines, from = 0, to = lines.length) {
  const out = [];
  for (let i = from; i + 1 < to; i++) {
    if (!ROW.test(lines[i]) || !SEP.test(lines[i + 1])) continue;
    const head = cells(lines[i]).map((h) => stripMd(h));
    const rows = [];
    let j = i + 2;
    for (; j < to && ROW.test(lines[j]); j++) rows.push(cells(lines[j]));
    out.push({ head, rows });
    i = j - 1;
  }
  return out;
}

const statusCol = (head) => head.findIndex((h) => STATUS_COL.test(h));

// Extracts stages from the first table containing both a stage column and a status column.
function fromTable(lines) {
  for (const t of tables(lines)) {
    const si = t.head.findIndex((h) => STAGE_COL.test(h));
    const ti = statusCol(t.head);
    if (si < 0 || ti < 0 || si === ti || !t.rows.length) continue;
    let ni = t.head.findIndex((h, k) => k !== si && k !== ti && NAME_COL.test(h));
    if (ni < 0 && si + 1 < t.head.length && si + 1 !== ti) ni = si + 1;
    return t.rows.map((r, k) => {
      const { id, rest, ordinal } = splitId(stripMd(r[si]), k);
      const status = r[ti] ?? '';
      return { id, name: clip(stripMd(ni >= 0 ? r[ni] : rest) || stripMd(rest), NAME_MAX) || '', state: stateOf(status).state, note: note(status), ordinal };
    });
  }
  return null;
}

// Aggregated state of items (table rows, checkboxes): all done -> done, partial -> active.
function aggregate(states) {
  if (!states.length) return null;
  const done = states.filter((s) => s === 'done').length;
  if (done === states.length) return 'done';
  if (done || states.includes('active')) return 'active';
  return 'todo';
}

const markState = (m) => (m === 'x' || m === 'X' ? 'done' : m === ' ' ? 'todo' : 'active');

// Extracts status signals from section lines: "Status…" lines, tables with status columns, checkboxes.
function sectionSignals(lines, from, to, stage, stages, push) {
  const checks = [];
  for (let i = from; i < to; i++) {
    const l = lines[i];
    const m = l.match(STATUS_LINE);
    if (m && !(m[1] && !isIdLike(m[1].replace(/[.:]+$/, '')))) {
      const target = m[1] ? stages.get(normId(m[1])) || stage : stage;
      const s = stateOf(m[2]);
      push(target, s.sure ? 1 : 4, s.state, note(m[2]));
      continue;
    }
    const c = l.match(CHECK);
    if (c) checks.push(markState(c[2]));
  }
  for (const t of tables(lines, from, to)) {
    const ti = statusCol(t.head);
    if (ti < 0) continue;
    const states = t.rows.map((r) => stateOf(r[ti] ?? '').state);
    const agg = aggregate(states);
    if (agg) push(stage, 3, agg, `gotowe ${states.filter((s) => s === 'done').length}/${states.length}`);
  }
  const agg = aggregate(checks);
  if (agg) push(stage, 3, agg, `gotowe ${checks.filter((s) => s === 'done').length}/${checks.length}`);
}

// Combined status line outside sections: "6.0: commit abc1234. 6.1a i 6.1: kod gotowy; testy czekają".
function clauseSignals(text, stages, push) {
  for (const m of text.matchAll(ID_HASH)) {
    const st = stages.get(normId(m[1]));
    // Bare digits may be regular numbers; a hash without backticks must have at least one hex letter.
    if (st && (m[2] || /[a-f]/.test(m[3]))) push(st, 2, 'done', `commit ${m[3]}`);
  }
  for (const part of stripMd(text).split(CLAUSE_SPLIT)) {
    const m = part.match(CLAUSE);
    if (!m) continue;
    const ids = m[1].split(/\s*(?:,|\bi\b|\boraz\b|\band\b|&)\s*/u).map(normId).filter(Boolean);
    const hit = ids.map((id) => stages.get(id));
    if (!hit.length || hit.some((s) => !s)) continue;
    const s = stateOf(m[2]);
    for (const st of hit) push(st, s.sure ? 2 : 5, s.state, note(m[2]));
  }
}

// Stages from headings like "## Etap 6.0 — testy". The same stage may span multiple sections
// (description under "Stages", test cases under "Cases"): grouped by stage ID. Stages nested inside another stage section are its sub-steps.
function fromHeadings(lines) {
  const heads = [];
  lines.forEach((l, i) => {
    const m = l.match(HEADING);
    if (m) heads.push({ i, level: m[1].length, text: m[2] });
  });
  const stages = new Map();
  const signals = new Map();
  const push = (stage, prio, state, why) => {
    if (!signals.has(stage)) signals.set(stage, []);
    signals.get(stage).push({ prio, state, note: why });
  };
  const sections = [];
  let parentEnd = -1;
  let parentLevel = 7;
  for (let h = 0; h < heads.length; h++) {
    const { i, level, text } = heads[h];
    if (level < 2) continue;
    const lead = text.match(LEAD_MARKS)?.[0] || '';
    const m = text.slice(lead.length).match(STAGE_HEADING);
    const rawId = m?.[1].replace(/[.:]+$/, '');
    if (!m || !isIdLike(rawId)) continue;
    if (i < parentEnd && level > parentLevel) continue; // sub-step inside stage
    let end = lines.length;
    for (let g = h + 1; g < heads.length; g++) if (heads[g].level <= level) { end = heads[g].i; break; }
    parentEnd = end;
    parentLevel = level;
    const key = normId(rawId);
    const name = clip(stripMd(m[2]).replace(/^[\s—–:.)-]+/, ''), NAME_MAX) || '';
    let stage = stages.get(key);
    if (!stage) stages.set(key, (stage = { id: stripMd(rawId), name, ordinal: false }));
    else if (!stage.name && name) stage.name = name;
    const hs = headingState(lead + m[2]);
    if (hs) push(stage, 0, hs, null);
    sections.push({ stage, from: i + 1, to: end });
  }
  // A single heading ("## Krok 0 — zapis wyniku…") is an intro, not a stage plan — like checkbox lists,
  // heading-based stages require at least two stages.
  if (stages.size < 2) return null;
  for (const s of sections) sectionSignals(lines, s.from, s.to, s.stage, stages, push);
  // Status lines outside stage sections (typically a combined status line below the document title).
  const inSection = (i) => sections.some((s) => i >= s.from - 1 && i < s.to);
  lines.forEach((l, i) => {
    if (inSection(i)) return;
    const m = l.match(STATUS_LINE);
    if (!m) return;
    if (m[1] && isIdLike(m[1].replace(/[.:]+$/, '')) && stages.has(normId(m[1]))) {
      const s = stateOf(m[2]);
      push(stages.get(normId(m[1])), s.sure ? 1 : 4, s.state, note(m[2]));
    } else clauseSignals(m[2], stages, push);
  });
  return [...stages.values()].map((stage) => {
    const list = signals.get(stage) || [];
    if (!list.length) return { ...stage, state: 'todo', note: null };
    const best = Math.min(...list.map((s) => s.prio));
    const top = list.filter((s) => s.prio === best);
    return { ...stage, state: aggregate(top.map((s) => s.state)), note: top.find((s) => s.note)?.note ?? null };
  });
}

// Fallback: checkbox list "- [x] …" at the shallowest indentation level.
function fromCheckboxes(lines) {
  const items = [];
  for (const l of lines) {
    const m = l.match(CHECK);
    if (m) items.push({ indent: m[1].replace(/\t/g, '    ').length, mark: m[2], text: m[3] });
  }
  if (items.length < 2) return null;
  const min = Math.min(...items.map((x) => x.indent));
  return items.filter((x) => x.indent === min)
    .map((x, k) => ({ id: String(k + 1), name: clip(stripMd(x.text), NAME_MAX) || '', state: markState(x.mark), note: null, ordinal: true }));
}

export function titleOf(md) {
  for (const l of String(md ?? '').split('\n', 400)) {
    const m = l.match(/^#\s+(.+?)\s*#*\s*$/);
    if (m) return clip(stripMd(m[1]).replace(/^plan\s*[:—–-]\s*/iu, ''), NAME_MAX) || null;
  }
  return null;
}

const label = (s) => (s.ordinal ? s.name || s.id : s.name ? `${s.id} — ${s.name}` : s.id);

// Plan: title, stages, completed count, and current stage. Current is the first "active" stage,
// or when none is active — the first non-completed stage after completed ones; without any status signal, current is null.
export function parsePlan(md, { fallbackTitle = 'Plan' } = {}) {
  const lines = maskFences(String(md ?? '').replace(/\r\n?/g, '\n').split('\n'));
  const title = titleOf(lines.join('\n')) || fallbackTitle;
  const stages = fromTable(lines) || fromHeadings(lines) || fromCheckboxes(lines) || [];
  const done = stages.filter((s) => s.state === 'done').length;
  const total = stages.length;
  const cur = stages.find((s) => s.state === 'active') || (done && done < total ? stages.find((s) => s.state !== 'done') : null);
  return {
    title,
    stages: stages.slice(0, MAX_STAGES).map((s) => {
      const out = { id: s.id, name: s.name, state: s.state };
      if (s.note) out.note = s.note;
      return out;
    }),
    done,
    total,
    current: cur ? label(cur) : null,
  };
}

// Script code stripped of comments and string literals (including `…${}…`): prompt contents cannot mimic tool calls.
function stripCode(src) {
  let out = '';
  for (let i = 0, n = src.length; i < n;) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '/' && d === '/') { const e = src.indexOf('\n', i); i = e < 0 ? n : e; continue; }
    if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    if (c === '\'' || c === '"') {
      for (i++; i < n && src[i] !== c && src[i] !== '\n'; i += src[i] === '\\' ? 2 : 1);
      i++;
      out += '""';
      continue;
    }
    if (c === '`') {
      let depth = 0;
      for (i++; i < n; i++) {
        const ch = src[i];
        if (depth === 0 && ch === '\\') { i++; continue; }
        if (depth === 0 && ch === '`') { i++; break; }
        if (depth === 0 && ch === '$' && src[i + 1] === '{') { depth = 1; i++; continue; }
        if (depth > 0 && ch === '{') depth++;
        else if (depth > 0 && ch === '}') depth--;
      }
      out += '``';
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

// How many agents a workflow script will spawn: count of agent(…) calls in the code,
// provided none are in loops, map/pipeline, or helper functions (returns null if dynamic).
// Verified against real scripts: without loops, count matches agentCount from the run result file.
export function agentCallCount(src) {
  const code = stripCode(String(src ?? ''));
  if (/\.(?:map|flatMap|forEach|reduce)\s*\(|\b(?:for|while)\s*\(|\bpipeline\s*\(|\bArray\.from\s*\(|\bfunction\b|(?:\([^()]+\)|[\w$]+)\s*=>\s*(?:\{|agent\s*\()/.test(code)) return null;
  const n = (code.match(/(?<![\w.$])agent\s*\(/g) || []).length;
  return n || null;
}

// Agent task list: TodoWrite (pending / in_progress / completed) and newer TaskCreate/TaskUpdate.
export const TODO_STATE = { pending: 'todo', in_progress: 'active', completed: 'done' };
