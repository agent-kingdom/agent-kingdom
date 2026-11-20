import fsp from 'node:fs/promises';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { JsonlTail } from '../tail.mjs';
import { classifyToolUse, classifyTask, clip, featureFor, modelId, productFor } from '../classify.mjs';

const STALE_MS = 60 * 60_000;
const TOOL_GRACE_MS = 60_000;
const MODEL_RECHECK_MS = 10_000; // model can change between turns; avoid reopening conversation db on every tick
// Model name in turn config (protobuf): field tag 28 (e2 01), length, string.
const EXEC_MODEL = /\xe2\x01[\x03-\x7f]((?:gemini|claude|gpt)[\w.-]*)/;

let sqlite = null;
const loadSqlite = () => (sqlite ??= import('node:sqlite').catch(() => null)); // Node 22.5+; on older versions model is unknown

// Conversation model. The transcript doesn't specify it, but the conversation database (conversations/<id>.db,
// next to the brain directory) has one row per turn in the executor_metadata table,
// e.g. gemini-3.8-flash-high, claude-opus-5-5-medium (suffix is effort level).
// The database belongs to a running application, so we open it as immutable: no locks and no helper files, at the cost
// of turns not yet checkpointed from WAL to the database file showing up later. Conversations in the older format (.pb)
// are unreadable: remains null.
async function conversationModel(base, convId) {
  const file = path.join(path.dirname(base), 'conversations', `${convId}.db`);
  const lib = await loadSqlite();
  if (!lib || !fs.existsSync(file)) return null;
  const url = pathToFileURL(file);
  url.searchParams.set('immutable', '1');
  let db = null;
  try {
    db = new lib.DatabaseSync(url, { readOnly: true });
    const row = db.prepare('SELECT data FROM executor_metadata ORDER BY idx DESC LIMIT 1').get();
    const m = row?.data && EXEC_MODEL.exec(Buffer.from(row.data).toString('latin1'));
    return m && m[0].charCodeAt(2) === m[1].length ? modelId(m[1]) : null;
  } catch {
    return null; // db being written or missing table
  } finally {
    db?.close();
  }
}

function cleanPrompt(text) {
  if (!text) return '';
  let s = String(text);
  const m = /<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/.exec(s);
  if (m) s = m[1];
  s = s.replace(/<[^>]+>[\s\S]*?<\/[^>]+>/g, '');
  return s.trim();
}

// Katalog roboczy z argumentu narzędzia (Cwd, TargetFile…). Przyjmujemy tylko ścieżkę bezwzględną według reguł
// systemu (/home/…, /Users/…, C:\…), która istnieje: katalog bierzemy wprost, plik zamieniamy na jego katalog.
// Plik jeszcze nieistniejący (dopiero tworzony) daje katalog nadrzędny, jeśli ten istnieje. Inaczej null.
export function cwdFromToolPath(raw) {
  if (typeof raw !== 'string') return null;
  const clean = raw.replace(/^"|"$/g, '').trim();
  if (!clean || !path.isAbsolute(clean)) return null;
  try {
    return fs.statSync(clean).isDirectory() ? clean : path.dirname(clean);
  } catch {
    const dir = path.dirname(clean);
    try { return fs.statSync(dir).isDirectory() ? dir : null; } catch { return null; }
  }
}

export function findProjectRoot(dir, activeWs) {
  if (!dir) return null;
  const resolved = path.resolve(dir);
  if (activeWs && activeWs.size > 0) {
    for (const ws of activeWs) {
      if (resolved === ws || resolved.startsWith(ws + path.sep)) {
        return ws;
      }
    }
  }
  let curr = resolved;
  const home = os.homedir();
  while (curr && curr !== home && curr !== '/' && curr !== '/tmp') {
    try {
      if (fs.existsSync(path.join(curr, '.git'))) return curr;
    } catch {}
    const parent = path.dirname(curr);
    if (parent === curr) break;
    curr = parent;
  }
  return resolved;
}

function isPathInSet(cwd, dirSet) {
  if (!cwd || !dirSet || !dirSet.size) return false;
  const resolved = path.resolve(cwd);
  const home = os.homedir();
  for (const dir of dirSet) {
    if (resolved === dir || resolved.startsWith(dir + path.sep)) {
      return true;
    }
    if (resolved !== home && path.dirname(resolved) !== resolved && dir.startsWith(resolved + path.sep)) {
      return true;
    }
  }
  return false;
}

function newAntigravityState() {
  return {
    convId: null,
    cwd: null,
    model: null, // from conversation db, see conversationModel()
    modelAt: 0,
    startedAt: null,
    lastTs: 0,
    prompt: null,
    firstPrompt: null,
    status: 'idle',
    lastKind: null,
    actions: [],
    seen: new Set(),
    pending: new Map(),
    counts: {},
  };
}

function reduceAntigravityRecord(s, rec) {
  const ts = rec.created_at ? Date.parse(rec.created_at) : Date.now();
  if (ts) {
    if (!s.startedAt) s.startedAt = ts;
    s.lastTs = Math.max(s.lastTs, ts);
  }

  // Check if content or user information specifies workspaces or working directory
  if (rec.content && typeof rec.content === 'string') {
    const m = /Active Workspaces:\s*\n-\s*([^\r\n]+)/.exec(rec.content)
      || /Command Working Directory:\s*([^\r\n]+)/.exec(rec.content)
      || /Workspace:\s*([^\r\n]+)/.exec(rec.content);
    if (m) {
      const p = cwdFromToolPath(m[1].trim());
      if (p) s.cwd = p;
    }
  }

  if (rec.source === 'USER_EXPLICIT' && rec.type === 'USER_INPUT') {
    const raw = cleanPrompt(rec.content);
    if (raw) {
      if (!s.firstPrompt) s.firstPrompt = raw;
      s.prompt = raw;
      s.status = 'busy';
      s.lastKind = 'prompt';
    }
    return;
  }

  if (rec.type === 'PLANNER_RESPONSE') {
    if (Array.isArray(rec.tool_calls) && rec.tool_calls.length) {
      for (let i = 0; i < rec.tool_calls.length; i++) {
        const tc = rec.tool_calls[i];
        const toolId = `${tc.name}_${rec.step_index || 0}_${i}`;
        const args = tc.args || {};

        // Track working directory from any path arguments
        const candidatePath = args.Cwd || args.cwd
          || args.Path || args.path
          || args.FilePath || args.filePath || args.file_path
          || args.SearchPath || args.searchPath
          || args.AbsolutePath || args.absolutePath
          || args.DirectoryPath || args.directoryPath
          || args.TargetFile || args.targetFile || args.target_file;
        const cwd = cwdFromToolPath(candidatePath);
        if (cwd) s.cwd = cwd;

        if (tc.name === 'ask_question' || tc.name === 'ask_permission') {
          s.status = 'waiting';
        } else {
          s.status = 'busy';
        }

        if (!s.seen.has(toolId)) {
          s.seen.add(toolId);
          // Strip quotes from arguments if they are JSON strings
          const cleanArgs = {};
          for (const [k, v] of Object.entries(args)) {
            if (typeof v === 'string' && (v.startsWith('{') || v.startsWith('"'))) {
              try { cleanArgs[k] = JSON.parse(v); } catch { cleanArgs[k] = v; }
            } else {
              cleanArgs[k] = v;
            }
          }

          const view = classifyToolUse(tc.name, cleanArgs);
          s.counts[view.zone] = (s.counts[view.zone] || 0) + 1;
          s.actions.push({ id: toolId, ts, zone: view.zone, label: view.label });
          if (s.actions.length > 24) s.actions.shift();
          s.pending.set(toolId, ts);
          s.lastKind = 'tool';
        }
      }
    } else if (rec.status === 'DONE' && rec.content) {
      s.status = 'idle';
      s.lastKind = 'text';
    } else if (rec.thinking) {
      s.lastKind = 'thinking';
    }
  }
}

export class AntigravitySource {
  constructor({ geminiDirs, products, checkWorkspaces } = {}) {
    this.isDefaultDirs = !geminiDirs;
    this.geminiDirs = geminiDirs || [
      path.join(os.homedir(), '.gemini', 'antigravity-ide', 'brain'),
      path.join(os.homedir(), '.gemini', 'antigravity', 'brain'),
    ];
    this.products = products || [];
    this.checkWorkspaces = checkWorkspaces !== false;
    this.tails = new Map();
    this.cachedWorkspaces = null;
    this.cachedWorkspacesAt = 0;
  }

  async activeWorkspaces(now) {
    if (!this.checkWorkspaces || !this.isDefaultDirs || process.platform !== 'linux') return null;
    if (this.cachedWorkspaces && now - this.cachedWorkspacesAt < 3000) return this.cachedWorkspaces;
    const dirs = new Set();
    try {
      const entries = await fsp.readdir('/proc');
      for (const entry of entries) {
        if (!/^\d+$/.test(entry)) continue;
        try {
          const cmd = await fsp.readFile(`/proc/${entry}/cmdline`, 'latin1');
          if (cmd.includes('agy') && cmd.includes('--add-dir=')) {
            for (const arg of cmd.split('\0')) {
              if (arg.startsWith('--add-dir=')) {
                dirs.add(path.resolve(arg.slice('--add-dir='.length)));
              }
            }
          }
        } catch {
          // process may have exited
        }
      }
    } catch {
      return null;
    }
    this.cachedWorkspaces = dirs;
    this.cachedWorkspacesAt = now;
    return dirs;
  }

  async poll(now) {
    const agents = [];
    const activeWs = await this.activeWorkspaces(now);

    for (const base of this.geminiDirs) {
      if (!fs.existsSync(base)) continue;

      let subdirs = [];
      try {
        subdirs = await fsp.readdir(base);
      } catch {
        continue;
      }

      for (const convId of subdirs) {
        const transFile = path.join(base, convId, '.system_generated', 'logs', 'transcript.jsonl');
        if (!fs.existsSync(transFile)) continue;

        let stat;
        try {
          stat = await fsp.stat(transFile);
        } catch {
          continue;
        }

        if (now - stat.mtimeMs > STALE_MS) continue;

        let t = this.tails.get(transFile);
        if (!t) {
          t = new JsonlTail(transFile, reduceAntigravityRecord, newAntigravityState);
          this.tails.set(transFile, t);
        }
        await t.sync();
        const st = t.state;
        if (now - st.modelAt >= MODEL_RECHECK_MS) {
          st.modelAt = now;
          st.model = (await conversationModel(base, convId)) || st.model;
        }

        let cwd = st.cwd ? findProjectRoot(st.cwd, activeWs) : null;
        if (!cwd && activeWs && activeWs.size === 1) {
          cwd = [...activeWs][0];
        }
        if (!cwd) cwd = os.homedir();

        if (activeWs && activeWs.size > 0 && !isPathInSet(cwd, activeWs)) {
          continue;
        }
        const prompt = st.prompt || '';
        const title = st.prompt ? clip(st.prompt, 40) : 'Antigravity';
        const lastAction = st.actions.at(-1);

        let zone = 'brief';
        let bubble = 'Pracuje…';
        if (st.status === 'waiting') {
          zone = 'palace';
          bubble = 'Czeka na Twoją decyzję';
        } else if (st.status === 'idle') {
          zone = 'camp';
          bubble = 'Czeka na Twoją wiadomość';
        } else if (lastAction && (st.pending.has(lastAction.id) || now - lastAction.ts < TOOL_GRACE_MS)) {
          zone = lastAction.zone;
          bubble = lastAction.label;
        } else if (st.lastKind === 'text') {
          bubble = 'Pisze odpowiedź';
        } else if (st.lastKind === 'thinking') {
          bubble = 'Myśli…';
        }

        agents.push({
          id: `antigravity_${convId.slice(0, 8)}`,
          vendor: 'antigravity',
          model: st.model,
          kind: 'session',
          parentId: null,
          name: clip(title, 24),
          title: clip(title, 90),
          prompt: clip(prompt, 300),
          lastWord: null,
          product: productFor(cwd, this.products),
          feature: featureFor(null, cwd),
          branch: null,
          cwd,
          app: 'Antigravity',
          task: classifyTask([title, st.firstPrompt], st.counts),
          status: st.status,
          dormant: (now - stat.mtimeMs >= 15 * 60_000),
          alert: st.status === 'waiting',
          zone,
          bubble,
          startedAt: st.startedAt || stat.mtimeMs,
          lastTs: st.lastTs || stat.mtimeMs,
          statusSince: stat.mtimeMs,
          toolUses: st.seen.size,
          teamToolUses: 0,
          actions: st.actions.slice(-24),
          plan: null,
          todos: null,
          flows: [],
        });
      }
    }

    // Clean up old tails
    for (const [file, t] of this.tails) {
      if (now - t.touched > 10 * 60_000) this.tails.delete(file);
    }

    return agents;
  }
}
