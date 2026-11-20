import fsp from 'node:fs/promises';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { JsonlTail, lastLineWith } from '../tail.mjs';
import { classifyToolUse, classifyTask, clip, featureFor, modelId, productFor } from '../classify.mjs';

let sqliteLib = null;
const loadSqlite = () => (sqliteLib ??= import('node:sqlite').catch(() => null));

const STALE_MS = 60 * 60_000;
const TOOL_GRACE_MS = 60_000;
const TURN_CONTEXT = Buffer.from('"type":"turn_context"');

function newCodexState() {
  return {
    sessionId: null,
    cwd: null,
    model: null, // from turn_context record: each turn records the model it runs on
    startedAt: null,
    lastTs: 0,
    prompt: null,
    firstPrompt: null,
    order: null,
    status: 'idle',
    lastKind: null,
    actions: [],
    seen: new Set(),
    pending: new Map(),
    counts: {},
  };
}

function reduceCodexRecord(s, rec) {
  const ts = rec.timestamp ? Date.parse(rec.timestamp) : Date.now();
  if (ts) s.lastTs = Math.max(s.lastTs, ts);

  const p = rec.payload || {};

  if (rec.type === 'session_meta') {
    if (p.cwd) s.cwd = p.cwd.replace(/^file:\/\//, '');
    if (p.session_id || p.id) s.sessionId = p.session_id || p.id;
    if (p.timestamp) s.startedAt = Date.parse(p.timestamp);
    return;
  }

  if (rec.type === 'turn_context') {
    s.model = modelId(p.model) || s.model;
    return;
  }

  // User messages
  if (p.type === 'item_completed' && p.item?.type === 'UserMessage') {
    for (const c of p.item.content || []) {
      if (c.type === 'text' && c.text?.trim()) {
        const t = c.text.trim();
        if (!s.firstPrompt) s.firstPrompt = t;
        s.prompt = t;
        s.order = t;
        s.status = 'busy';
      }
    }
    return;
  }

  // Task start / finish
  if (p.type === 'task_started') {
    s.status = 'busy';
    return;
  }
  if (p.type === 'task_complete' || p.type === 'turn_aborted') {
    s.status = 'idle';
    return;
  }

  // Tools
  let toolName = null;
  let toolInput = null;
  let toolId = null;

  if (p.type === 'item_completed') {
    const it = p.item || {};
    toolId = it.id;
    if (it.type === 'CommandExecution') {
      toolName = 'exec';
      const cmdStr = Array.isArray(it.command) ? it.command.join(' ') : String(it.command || '');
      toolInput = { command: cmdStr, description: it.parsed_cmd?.[0]?.query };
    } else if (it.type === 'FileChange') {
      toolName = 'FileChange';
      const fp = Object.keys(it.changes || {})[0];
      toolInput = { path: fp };
    } else if (it.type === 'ImageView') {
      toolName = 'ImageView';
      toolInput = { path: it.path?.replace(/^file:\/\//, '') };
    } else if (it.type === 'WebSearch' || (it.type === 'Extension' && it.kind === 'web.search')) {
      toolName = 'WebSearch';
      toolInput = { query: it.query || it.action?.query };
    } else if (it.type === 'McpToolCall') {
      toolName = `mcp__${it.server}__${it.tool}`;
      toolInput = it.arguments;
    }
  } else if (rec.type === 'response_item') {
    if (p.type === 'custom_tool_call' || p.type === 'function_call') {
      toolName = p.name;
      toolId = p.id || p.call_id;
      try {
        toolInput = typeof p.arguments === 'string' ? JSON.parse(p.arguments) : p.input || {};
      } catch {
        toolInput = { command: String(p.arguments || p.input || '') };
      }
    } else if (p.type === 'message') {
      s.lastKind = 'text';
    } else if (p.type === 'reasoning') {
      s.lastKind = 'thinking';
    }
  }

  if (toolName && toolId && !s.seen.has(toolId)) {
    s.seen.add(toolId);
    const view = classifyToolUse(toolName, toolInput);
    s.counts[view.zone] = (s.counts[view.zone] || 0) + 1;
    s.actions.push({ id: toolId, ts, zone: view.zone, label: view.label });
    if (s.actions.length > 24) s.actions.shift();
    s.pending.set(toolId, ts);
    s.lastKind = 'tool';
  }
}

// Skipped prefix of a large file: a single turn can be several MiBs, so the tail does not always contain turn_context.
// A read error must not hide the agent; in that case, the model simply remains unknown until the next turn.
async function scanCodexPrefix(file, end, s) {
  try {
    const line = await lastLineWith(file, end, TURN_CONTEXT);
    if (line) s.model = modelId(JSON.parse(line).payload?.model) || s.model;
  } catch { /* remains null */ }
}

function findRolloutFile(sessionsDir, sessionId, updatedAt) {
  if (!sessionsDir || !fs.existsSync(sessionsDir) || !sessionId) return null;
  // 1. Sprawdź datę z updatedAt
  if (updatedAt) {
    const d = new Date(updatedAt);
    if (!isNaN(d.getTime())) {
      const y = String(d.getUTCFullYear());
      const m = String(d.getUTCMonth() + 1).padStart(2, '0');
      const day = String(d.getUTCDate()).padStart(2, '0');
      const sub = path.join(sessionsDir, y, m, day);
      if (fs.existsSync(sub)) {
        try {
          const files = fs.readdirSync(sub);
          const match = files.find((f) => f.includes(sessionId));
          if (match) return path.join(sub, match);
        } catch {}
      }
    }
  }
  // 2. Sprawdź dzisiejszą datę
  const now = new Date();
  const y = String(now.getUTCFullYear());
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  const todaySub = path.join(sessionsDir, y, m, day);
  if (fs.existsSync(todaySub)) {
    try {
      const files = fs.readdirSync(todaySub);
      const match = files.find((f) => f.includes(sessionId));
      if (match) return path.join(todaySub, match);
    } catch {}
  }
  // 3. Przeszukaj ostatnie katalogi z dniami w sessions/
  try {
    const years = fs.readdirSync(sessionsDir).filter((n) => /^\d{4}$/.test(n)).sort().reverse();
    for (const yr of years.slice(0, 2)) {
      const yrPath = path.join(sessionsDir, yr);
      const months = fs.readdirSync(yrPath).filter((n) => /^\d{2}$/.test(n)).sort().reverse();
      for (const mo of months.slice(0, 3)) {
        const moPath = path.join(yrPath, mo);
        const days = fs.readdirSync(moPath).filter((n) => /^\d{2}$/.test(n)).sort().reverse();
        for (const dy of days.slice(0, 10)) {
          const dyPath = path.join(moPath, dy);
          const files = fs.readdirSync(dyPath);
          const match = files.find((f) => f.includes(sessionId));
          if (match) return path.join(dyPath, match);
        }
      }
    }
  } catch {}
  return null;
}

export class CodexSource {
  constructor({ codexDir, products }) {
    this.codexDir = codexDir || path.join(os.homedir(), '.codex');
    this.sessionsDir = path.join(this.codexDir, 'sessions');
    this.indexFile = path.join(this.codexDir, 'session_index.jsonl');
    this.products = products || [];
    this.tails = new Map();
  }

  async poll(now) {
    const recentMeta = [];
    const seenIds = new Set();

    // 1. Codex Desktop i nowsze wersje CLI: baza SQLite state_*.sqlite
    try {
      const dbEntries = fs.existsSync(this.codexDir) ? await fsp.readdir(this.codexDir) : [];
      const stateDbs = dbEntries.filter((f) => /^state_\d+\.sqlite$/.test(f)).sort().reverse();
      if (stateDbs.length) {
        const lib = await loadSqlite();
        if (lib) {
          for (const dbName of stateDbs) {
            const dbFile = path.join(this.codexDir, dbName);
            const url = pathToFileURL(dbFile);
            url.searchParams.set('immutable', '1');
            let db = null;
            try {
              db = new lib.DatabaseSync(url, { readOnly: true });
              const rows = db.prepare(`
                SELECT id, title, rollout_path, cwd, model,
                       COALESCE(updated_at_ms, updated_at * 1000) as updated_ts
                FROM threads
                WHERE archived = 0
                ORDER BY updated_ts DESC
                LIMIT 10
              `).all();
              for (const r of rows) {
                if (!r || !r.id || seenIds.has(r.id)) continue;
                let file = r.rollout_path;
                let mtime = 0;
                if (file && fs.existsSync(file)) {
                  try { mtime = fs.statSync(file).mtimeMs; } catch {}
                } else {
                  file = findRolloutFile(this.sessionsDir, r.id, r.updated_ts);
                  if (file && fs.existsSync(file)) {
                    try { mtime = fs.statSync(file).mtimeMs; } catch {}
                  }
                }
                if (!file || !fs.existsSync(file)) continue;
                const lastActive = Math.max(r.updated_ts || 0, mtime || 0);
                if (now - lastActive <= STALE_MS) {
                  seenIds.add(r.id);
                  recentMeta.push({
                    id: r.id,
                    thread_name: r.title,
                    cwd: r.cwd,
                    model: r.model,
                    updatedTs: lastActive,
                    file,
                  });
                }
              }
              break;
            } catch {
              // błąd odczytu bazy - spróbuj kolejnej bazy lub fallback
            } finally {
              db?.close();
            }
          }
        }
      }
    } catch {}

    // 2. Fallback: session_index.jsonl (starsze wersje CLI lub środowiska testowe)
    if (fs.existsSync(this.indexFile)) {
      try {
        const raw = await fsp.readFile(this.indexFile, 'utf8');
        const lines = raw.trim().split('\n').filter(Boolean);
        for (let i = lines.length - 1; i >= Math.max(0, lines.length - 15); i--) {
          try {
            const item = JSON.parse(lines[i]);
            if (!item?.id || seenIds.has(item.id)) continue;
            const file = findRolloutFile(this.sessionsDir, item.id, item.updated_at);
            if (!file || !fs.existsSync(file)) continue;
            let mtime = 0;
            try { mtime = fs.statSync(file).mtimeMs; } catch {}
            const itemUpdated = item.updated_at ? Date.parse(item.updated_at) : 0;
            const lastActive = Math.max(itemUpdated || 0, mtime || 0);
            if (now - lastActive <= STALE_MS) {
              seenIds.add(item.id);
              recentMeta.push({ ...item, updatedTs: lastActive, file });
            }
          } catch {}
        }
      } catch {}
    }

    const agents = [];

    for (const meta of recentMeta) {
      const file = meta.file || findRolloutFile(this.sessionsDir, meta.id, meta.updated_at);
      if (!file || !fs.existsSync(file)) continue;

      let t = this.tails.get(file);
      if (!t) {
        t = new JsonlTail(file, reduceCodexRecord, newCodexState, { prefix: scanCodexPrefix });
        this.tails.set(file, t);
      }
      await t.sync();
      const st = t.state;

      const cwd = st.cwd || meta.cwd || os.homedir();
      const title = meta.thread_name || 'Codex';
      const prompt = st.order || st.prompt || '';
      const lastAction = st.actions.at(-1);
      const model = st.model || modelId(meta.model);

      let zone = 'brief';
      let bubble = 'Pracuje…';
      if (st.status === 'idle') {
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
        id: `codex_${meta.id}`,
        vendor: 'codex',
        model,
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
        app: 'Codex',
        task: classifyTask([title, st.firstPrompt], st.counts),
        status: st.status,
        alert: false,
        zone,
        bubble,
        startedAt: st.startedAt || meta.updatedTs,
        lastTs: st.lastTs || meta.updatedTs,
        statusSince: meta.updatedTs,
        toolUses: st.seen.size,
        teamToolUses: 0,
        actions: st.actions.slice(-24),
        plan: null,
        todos: null,
        flows: [],
      });
    }

    // Clean up old tails
    for (const [file, t] of this.tails) {
      if (now - t.touched > 10 * 60_000) this.tails.delete(file);
    }

    return agents;
  }
}
