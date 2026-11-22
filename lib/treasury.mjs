// Treasury ("Skarbiec"): how much of the subscription plan limits is left, and who spends it.
//
// Sources (local files, plus one read-only plan-usage request to Anthropic with the token Claude Code already has):
//   Claude  — <claudeDir>/agent-kingdom/limits.json, written by tools/skarbnik.mjs. Claude Code passes the
//             status line script `rate_limits` (five_hour / seven_day: used_percentage, resets_at), the skarbnik
//             saves it. Fresh only while some Claude Code session is running; the age is reported as `at`.
//   Claude, live — every LIVE_EVERY_MS the same plan-usage request /usage makes (api.anthropic.com/api/oauth/usage),
//             with the access token Claude Code keeps in <claudeDir>/.credentials.json. Read-only: the token is never
//             refreshed here (Claude Code does that), an expired or missing token just skips the request. Without
//             it the two files above are the only source, and in VS Code they go stale until someone opens /usage.
//   Codex   — the newest rollout in ~/.codex/sessions: every token_count event carries `rate_limits`
//             (primary / secondary window: used_percent, window_minutes, resets_at) plus plan_type and credits.
//   Spend   — tokens recorded in Claude transcripts (assistant `message.usage`, one entry per message id),
//             weighted by rough relative price, summed per session over the last 5 hours. Anthropic does not
//             publish how many tokens make 1% of a window, so a session's share of the window is an estimate.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { lastLineWith } from './tail.mjs';

export const WINDOW_5H = 5 * 3600_000;
const KEEP_MS = 6 * 3600_000; // spend entries kept: the 5 h window plus room to estimate between limit readings
const CALIB_MIN_STEP = 2; // percent points between two readings needed to learn "percent per spend unit"
const LIMITS_EVERY_MS = 10_000;
const SPEND_EVERY_MS = 20_000;
const LIVE_EVERY_MS = 15 * 60_000; // Anthropic answers 429 when asked too often (it also counts Claude Code's own /usage)
const LIVE_BACKOFF_MS = 30 * 60_000;
const LIVE_NO_TOKEN_MS = 60_000; // no token: only a file read, so look again soon (Claude Code renews it itself) // after an error (401, 429, network) wait longer before asking again
const USAGE_URL = 'https://api.anthropic.com/api/oauth/usage';
const CHUNK = 1 << 20;
const USAGE_MARK = Buffer.from('"output_tokens"');
const SCRIPT_NAME = 'skarbnik.mjs';

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
// resets_at arrives as unix seconds (Codex) or seconds / ISO text (Claude status line): always milliseconds.
export function toMs(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number' || /^\d+(\.\d+)?$/.test(String(v))) {
    const n = Number(v);
    return n < 1e12 ? n * 1000 : n;
  }
  const t = Date.parse(String(v));
  return Number.isFinite(t) ? t : null;
}
const clampPct = (v) => Math.max(0, Math.min(100, v));
const windowKey = (minutes) => (minutes <= 360 ? '5h' : minutes >= 7 * 1440 - 60 ? 'week' : `${Math.round(minutes / 60)}h`);

// One window, normalised: { key: '5h' | 'week', left: 0..100, resetsAt: ms | null }.
function windowOf(key, usedPct, resetsAt, now) {
  const used = num(usedPct);
  if (used == null) return null;
  const reset = toMs(resetsAt);
  // After the reset the status line may still show the old percentage until the next message.
  // afterReset: the reading is older than the reset, so the real use since then is unknown (the map shows "?").
  const after = Boolean(reset && reset <= now);
  const left = after ? 100 : clampPct(100 - used);
  return { key, left: Math.round(left * 10) / 10, resetsAt: reset && reset > now ? reset : null, ...(after ? { afterReset: true } : {}) };
}

export function claudeLimits(saved, now) {
  const rl = saved?.rate_limits;
  if (!rl || typeof rl !== 'object') return null;
  const windows = [
    windowOf('5h', rl.five_hour?.used_percentage, rl.five_hour?.resets_at, now),
    windowOf('week', rl.seven_day?.used_percentage, rl.seven_day?.resets_at, now),
  ].filter(Boolean);
  if (!windows.length) return null;
  return { vendor: 'claude', at: num(saved.at), plan: null, windows, credits: null, source: 'skarbnik' };
}

// The same windows as Claude Code keeps them in ~/.claude.json (cachedUsageUtilization) every time it fetches
// the plan usage itself — /usage, the IDE usage view, limit warnings — in any client, VS Code included.
// Plans without a 5-hour window have five_hour: null.
export function cachedClaudeLimits(cfg, now) {
  const cu = cfg?.cachedUsageUtilization;
  const u = cu?.utilization;
  if (!u || typeof u !== 'object') return null;
  const windows = [
    u.five_hour && windowOf('5h', u.five_hour.utilization, u.five_hour.resets_at, now),
    u.seven_day && windowOf('week', u.seven_day.utilization, u.seven_day.resets_at, now),
  ].filter(Boolean);
  if (!windows.length) return null;
  const plan = typeof cfg.oauthAccount?.planDisplayName === 'string' ? cfg.oauthAccount.planDisplayName : null;
  return { vendor: 'claude', at: num(cu.fetchedAtMs), plan, windows, credits: null, source: 'claude-code' };
}

// Retry-After as seconds or an HTTP date -> milliseconds from now, or null.
function toRetryMs(v, now) {
  if (v == null || v === '') return null;
  if (/^\d+$/.test(String(v))) return Number(v) * 1000;
  const t = Date.parse(String(v));
  return Number.isFinite(t) ? Math.max(0, t - now) : null;
}

// Plan usage straight from Anthropic, the way /usage asks for it. The answer has the same shape as
// cachedUsageUtilization.utilization. Returns null when there is no usable token; throws on a failed request.
export async function fetchClaudeUsage(credsFile, now, fetchImpl = globalThis.fetch) {
  let o = null;
  try { o = JSON.parse(await fsp.readFile(credsFile, 'utf8'))?.claudeAiOauth; } catch { return null; }
  if (!o?.accessToken || (num(o.expiresAt) && num(o.expiresAt) < now + 60_000)) return null;
  const r = await fetchImpl(USAGE_URL, {
    headers: { Authorization: `Bearer ${o.accessToken}`, 'anthropic-beta': 'oauth-2025-04-20', 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) {
    const e = new Error(`plan usage: HTTP ${r.status}`);
    e.status = r.status;
    e.retryAfterMs = toRetryMs(r.headers?.get?.('retry-after'), now);
    throw e;
  }
  const u = await r.json();
  return u && typeof u === 'object' ? u : null;
}

export function codexLimits(rl, at, now) {
  if (!rl || typeof rl !== 'object') return null;
  const windows = [rl.primary, rl.secondary].filter((w) => w && typeof w === 'object')
    .map((w) => windowOf(windowKey(num(w.window_minutes) || 0), w.used_percent, w.resets_at, now))
    .filter(Boolean)
    .sort((a, b) => (a.key === '5h' ? -1 : b.key === '5h' ? 1 : 0));
  if (!windows.length) return null;
  const c = rl.credits;
  const credits = c && typeof c === 'object' && (c.has_credits || c.unlimited)
    ? { unlimited: Boolean(c.unlimited), balance: num(c.balance) } : null;
  return { vendor: 'codex', at, plan: typeof rl.plan_type === 'string' ? rl.plan_type : null, windows, credits };
}

// ---------- Antigravity ----------
// Antigravity keeps the signed-in user's status in its VS Code-style state database (globalStorage/state.vscdb,
// key antigravityUnifiedStateSync.userStatus): base64 text wrapping a base64 protobuf. Inside, field 33.1 lists
// the models: 1 name, 15 quota { 1 remainingFraction (float, absent = 0 = used up), 2 { 1 resetTime seconds } },
// and field 36 the plan (2: display name). The format is internal and undocumented: anything unexpected -> null.
export function antigravityStateFile(platform = process.platform, home = os.homedir(), env = process.env) {
  if (platform === 'darwin') return path.join(home, 'Library', 'Application Support', 'Antigravity', 'User', 'globalStorage', 'state.vscdb');
  if (platform === 'win32') return path.join(env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'Antigravity', 'User', 'globalStorage', 'state.vscdb');
  return path.join(env.XDG_CONFIG_HOME || path.join(home, '.config'), 'Antigravity', 'User', 'globalStorage', 'state.vscdb');
}

// Protobuf without a schema: field number -> list of values (varint as Number, bytes as Buffer, fixed32 as float).
function pbFields(buf) {
  const out = new Map();
  let i = 0;
  const varint = () => {
    let v = 0;
    let mul = 1;
    for (;;) {
      if (i >= buf.length) throw new Error('pb: truncated');
      const b = buf[i++];
      v += (b & 127) * mul;
      if (!(b & 128)) return v;
      mul *= 128;
    }
  };
  while (i < buf.length) {
    const key = varint();
    const f = Math.floor(key / 8);
    const wt = key % 8;
    let val;
    if (wt === 0) val = varint();
    else if (wt === 2) { const n = varint(); val = buf.subarray(i, i + n); i += n; }
    else if (wt === 5) { val = buf.readFloatLE(i); i += 4; }
    else if (wt === 1) { val = buf.readDoubleLE(i); i += 8; }
    else throw new Error(`pb: wire type ${wt}`);
    if (!out.has(f)) out.set(f, []);
    out.get(f).push(val);
  }
  return out;
}
const pb1 = (m, f) => m?.get(f)?.[0];
const pbMsg = (m, f) => { const b = pb1(m, f); return Buffer.isBuffer(b) ? pbFields(b) : null; };

// userStatus value -> { plan, families: [{ key, label, left, resetsAt }] } — one window per model family
// (Gemini, Claude, …): the least remaining fraction among its models, so the bar shows the tightest one.
export function antigravityFromStatus(value, now) {
  const outer = Buffer.from(String(value || ''), 'base64');
  // Structure: outer {1: entry {1: "userStatusSentinelKey", 2: {1: <base64 text of the status protobuf>}}}.
  // Read it by fields — a regex over the bytes broke once the length prefix happened to be a base64 letter.
  let b64 = null;
  try {
    const inner = pbMsg(pbMsg(pbFields(outer), 1), 2);
    const txt = pb1(inner, 1);
    if (Buffer.isBuffer(txt)) b64 = txt.toString('latin1');
  } catch { b64 = null; }
  b64 ||= outer.toString('latin1').match(/[A-Za-z0-9+/=]{100,}/)?.[0];
  if (!b64) return null;
  let root;
  try { root = pbFields(Buffer.from(b64, 'base64')); } catch { return null; }
  const models = pbMsg(root, 33)?.get(1) || [];
  const fam = new Map();
  for (const raw of models) {
    const m = pbFields(raw);
    const name = pb1(m, 1)?.toString('utf8');
    const q = pbMsg(m, 15);
    if (!name || !q) continue;
    const frac = typeof pb1(q, 1) === 'number' ? pb1(q, 1) : 0;
    const reset = (pb1(pbMsg(q, 2), 1) || 0) * 1000;
    const label = name.split(/[\s(]/)[0];
    // A model past its reset time is full again even if the app has not refreshed it yet.
    const left = reset && reset <= now ? 100 : Math.max(0, Math.min(100, Math.round(frac * 1000) / 10));
    const prev = fam.get(label);
    if (!prev || left < prev.left) fam.set(label, { key: label.toLowerCase(), label, left, resetsAt: reset > now ? reset : null });
  }
  if (!fam.size) return null;
  // Families sharing one pool (same state and reset, e.g. Claude and GPT-OSS) become one bar.
  const merged = [];
  for (const f of fam.values()) {
    const same = merged.find((x) => x.left === f.left && x.resetsAt === f.resetsAt && f.left < 100);
    if (same) { same.label += ` · ${f.label}`; same.key += `+${f.key}`; } else merged.push({ ...f });
  }
  const plan = pbMsg(root, 36);
  return { plan: pb1(plan, 2)?.toString('utf8') || null, families: merged };
}

let sqliteLib = null;
const loadSqlite = () => (sqliteLib ??= import('node:sqlite').catch(() => null));
export async function antigravityLimits(file, now) {
  if (!file || !fs.existsSync(file)) return null;
  const lib = await loadSqlite();
  if (!lib) return null;
  const url = pathToFileURL(file);
  url.searchParams.set('immutable', '1'); // the database belongs to the running app: no locks, no helper files
  let db = null;
  try {
    db = new lib.DatabaseSync(url, { readOnly: true });
    const row = db.prepare('SELECT value FROM ItemTable WHERE key = ?').get('antigravityUnifiedStateSync.userStatus');
    const st = row && antigravityFromStatus(row.value, now);
    if (!st) return null;
    const at = fs.statSync(file).mtimeMs;
    return { vendor: 'antigravity', at, plan: st.plan, windows: st.families, credits: null, source: 'antigravity' };
  } catch {
    return null;
  } finally {
    db?.close();
  }
}

// Newest Codex rollout: sessions/YYYY/MM/DD/rollout-*.jsonl, newest day first.
async function newestRollout(sessionsDir) {
  const desc = async (dir) => {
    try { return (await fsp.readdir(dir)).filter((n) => /^\d+$/.test(n)).sort().reverse(); } catch { return []; }
  };
  for (const y of (await desc(sessionsDir)).slice(0, 2)) {
    for (const m of (await desc(path.join(sessionsDir, y))).slice(0, 3)) {
      for (const d of await desc(path.join(sessionsDir, y, m))) {
        const dir = path.join(sessionsDir, y, m, d);
        let best = null;
        let names = [];
        try { names = await fsp.readdir(dir); } catch { continue; }
        for (const n of names) {
          if (!n.endsWith('.jsonl')) continue;
          try {
            const st = await fsp.stat(path.join(dir, n));
            if (!best || st.mtimeMs > best.mtimeMs) best = { file: path.join(dir, n), mtimeMs: st.mtimeMs, size: st.size };
          } catch { /* vanished */ }
        }
        if (best) return best;
      }
    }
  }
  return null;
}

// Rough price weight of one assistant message: input 1, cache write 1.25, cache read 0.1, output 5,
// times the model family (opus 5, sonnet 3, haiku 1). Only proportions matter.
export function usageWeight(usage, model) {
  if (!usage || typeof usage !== 'object') return 0;
  const m = String(model || '').toLowerCase();
  const fam = m.includes('haiku') ? 1 : m.includes('sonnet') ? 3 : 5;
  const w = (num(usage.input_tokens) || 0) + 1.25 * (num(usage.cache_creation_input_tokens) || 0)
    + 0.1 * (num(usage.cache_read_input_tokens) || 0) + 5 * (num(usage.output_tokens) || 0);
  return w * fam;
}
const tokensOf = (u) => (num(u?.input_tokens) || 0) + (num(u?.cache_creation_input_tokens) || 0)
  + (num(u?.cache_read_input_tokens) || 0) + (num(u?.output_tokens) || 0);

// Assistant message with usage -> [id, { ts, w, tokens }] or null. Claude Code writes one record per content
// block, all with the same message id and usage, so callers keep one entry per id.
export function usageEntry(rec) {
  const msg = rec?.message;
  if (rec?.type !== 'assistant' || !msg?.usage || !msg.id) return null;
  const ts = Date.parse(rec.timestamp);
  if (!Number.isFinite(ts)) return null;
  return [msg.id, { ts, w: usageWeight(msg.usage, msg.model), tokens: tokensOf(msg.usage) }];
}

// Session that owns a transcript file: <proj>/<sid>.jsonl or <proj>/<sid>/subagents/.../agent-*.jsonl.
export function ownerOf(projectsDir, file) {
  const parts = path.relative(projectsDir, file).split(path.sep);
  if (parts.length === 2) return path.basename(parts[1], '.jsonl');
  if (parts.length > 3 && parts[2] === 'subagents') return parts[1];
  return null;
}

// Last-5-hours spend per session, read incrementally: on first sight a file is read backwards only until
// entries older than the window, then only new bytes.
export class SpendLedger {
  constructor({ projectsDir, window = WINDOW_5H, keep = KEEP_MS }) {
    this.projectsDir = projectsDir;
    this.window = window;
    this.keep = Math.max(keep, window);
    this.files = new Map(); // file -> { owner, offset, rest, msgs: Map(id -> entry) }
  }

  async listRecent(since) {
    const out = [];
    const walk = async (dir, depth) => {
      let ents = [];
      try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch { return; }
      for (const e of ents) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (depth < 5 && e.name !== 'tool-results' && e.name !== 'memory') await walk(p, depth + 1);
        } else if (e.name.endsWith('.jsonl') && e.name !== 'journal.jsonl') {
          try {
            const st = await fsp.stat(p);
            if (st.mtimeMs >= since) out.push({ file: p, size: st.size });
          } catch { /* vanished */ }
        }
      }
    };
    await walk(this.projectsDir, 0);
    return out;
  }

  async readBackward(fh, end, since, msgs) {
    let carry = Buffer.alloc(0);
    for (let hi = end; hi > 0;) {
      const lo = Math.max(0, hi - CHUNK);
      const part = Buffer.alloc(hi - lo);
      await fh.read(part, 0, part.length, lo);
      const data = Buffer.concat([part, carry]);
      const first = lo === 0 ? -1 : data.indexOf(10);
      carry = first === -1 ? Buffer.alloc(0) : data.subarray(0, first);
      let older = false;
      for (const line of data.toString('utf8', first + 1).split('\n')) {
        if (!line.includes('"output_tokens"')) continue;
        let rec;
        try { rec = JSON.parse(line); } catch { continue; }
        const e = usageEntry(rec);
        if (!e) continue;
        if (e[1].ts < since) older = true;
        else msgs.set(...e);
      }
      if (older) return;
      hi = lo;
    }
  }

  async readFile(f, size, since) {
    const fh = await fsp.open(f.file, 'r');
    try {
      if (f.offset < 0 || size < f.offset) {
        f.msgs = new Map();
        // Start on a line boundary: the bytes after the last newline belong to a line still being written.
        const tail = Buffer.alloc(Math.min(size, 1 << 16));
        await fh.read(tail, 0, tail.length, size - tail.length);
        const nl = tail.lastIndexOf(10);
        const end = nl === -1 ? (tail.length === size ? 0 : size) : size - tail.length + nl + 1;
        await this.readBackward(fh, end, since, f.msgs);
        f.offset = end;
        f.rest = Buffer.alloc(0);
      }
      if (size > f.offset) {
        let buf = Buffer.alloc(size - f.offset);
        const { bytesRead } = await fh.read(buf, 0, buf.length, f.offset);
        buf = buf.subarray(0, bytesRead);
        f.offset += bytesRead;
        const data = f.rest.length ? Buffer.concat([f.rest, buf]) : buf;
        const last = data.lastIndexOf(10);
        f.rest = Buffer.from(data.subarray(last + 1));
        if (last >= 0) {
          for (const line of data.toString('utf8', 0, last).split('\n')) {
            if (!line.includes('"output_tokens"')) continue;
            let rec;
            try { rec = JSON.parse(line); } catch { continue; }
            const e = usageEntry(rec);
            if (e && e[1].ts >= since) f.msgs.set(...e);
          }
        }
      }
    } finally { await fh.close(); }
  }

  // Weighted spend of all sessions in [from, to): used to learn and apply "percent of a window per unit".
  weightBetween(from, to) {
    let w = 0;
    for (const f of this.files.values()) for (const e of f.msgs.values()) if (e.ts >= from && e.ts < to) w += e.w;
    return w;
  }

  // Oldest moment the ledger fully covers.
  get coveredFrom() { return this.polledAt ? this.polledAt - this.keep : Infinity; }

  // -> { total, tokens, bySession: Map(sessionId -> { w, tokens }) } for the window ending now.
  async poll(now) {
    const since = now - this.keep;
    const win = now - this.window;
    this.polledAt = now;
    const seen = new Set();
    for (const { file, size } of await this.listRecent(since)) {
      const owner = ownerOf(this.projectsDir, file);
      if (!owner) continue;
      seen.add(file);
      let f = this.files.get(file);
      if (!f) {
        f = { file, owner, offset: -1, rest: Buffer.alloc(0), msgs: new Map() };
        this.files.set(file, f);
      }
      try { await this.readFile(f, size, since); } catch { /* keep previous state, retry next poll */ }
    }
    const bySession = new Map();
    let total = 0;
    let tokens = 0;
    for (const [file, f] of this.files) {
      for (const [id, e] of f.msgs) if (e.ts < since) f.msgs.delete(id);
      if (!seen.has(file) && !f.msgs.size) { this.files.delete(file); continue; }
      let w = 0;
      let t = 0;
      for (const e of f.msgs.values()) if (e.ts >= win) { w += e.w; t += e.tokens; }
      if (!w) continue;
      const s = bySession.get(f.owner) || { w: 0, tokens: 0 };
      s.w += w;
      s.tokens += t;
      bySession.set(f.owner, s);
      total += w;
      tokens += t;
    }
    return { total, tokens, bySession };
  }
}

// Plan limits + spend, polled at their own pace from the collector tick.
export class Treasury {
  constructor({ claudeDir, codexDir, globalFile, antigravityFile, fetchImpl } = {}) {
    this.claudeDir = claudeDir || path.join(os.homedir(), '.claude');
    this.codexDir = codexDir || path.join(os.homedir(), '.codex');
    this.limitsFile = path.join(this.claudeDir, 'agent-kingdom', 'limits.json');
    this.calibFile = path.join(this.claudeDir, 'agent-kingdom', 'calib.json');
    this.credsFile = path.join(this.claudeDir, '.credentials.json');
    this.fetchImpl = fetchImpl || globalThis.fetch;
    this.live = null; // { utilization, fetchedAtMs } from the last successful request
    this.liveNext = 0;
    // Last outcome of the live request, shown in the treasury menu: { ok, at, since, error }. The token is never logged.
    this.liveState = null;
    this.antigravityFile = antigravityFile === undefined ? antigravityStateFile() : antigravityFile;
    // Claude Code's global config: ~/.claude.json, or .claude.json inside CLAUDE_CONFIG_DIR when that is set.
    this.globalFile = globalFile || (path.resolve(this.claudeDir) === path.join(os.homedir(), '.claude')
      ? path.join(os.homedir(), '.claude.json') : path.join(this.claudeDir, '.claude.json'));
    try { this.calib = JSON.parse(fs.readFileSync(this.calibFile, 'utf8')) || {}; } catch { this.calib = {}; }
    this.anchors = {};
    this.ledger = new SpendLedger({ projectsDir: path.join(this.claudeDir, 'projects') });
    this.limitsAt = 0;
    this.spendAt = 0;
    this.limits = { claude: null, codex: null, antigravity: null, skarbnik: false, claudeInstalled: false };
    this.spend = { total: 0, tokens: 0, bySession: new Map() };
  }

  async readLimits(now) {
    let saved = null;
    try { saved = JSON.parse(await fsp.readFile(this.limitsFile, 'utf8')); } catch { /* not installed yet */ }
    let codex = null;
    const roll = await newestRollout(path.join(this.codexDir, 'sessions'));
    if (roll) {
      try {
        const line = await lastLineWith(roll.file, roll.size, Buffer.from('"rate_limits"'));
        const rec = line ? JSON.parse(line) : null;
        const rl = rec?.payload?.rate_limits ?? rec?.rate_limits;
        codex = codexLimits(rl, toMs(rec?.timestamp) || roll.mtimeMs, now);
      } catch { /* malformed: no data */ }
    }
    let cfg = null;
    try { cfg = JSON.parse(await fsp.readFile(this.globalFile, 'utf8')); } catch { /* no Claude Code config */ }
    // Freshest of the two Claude readings: the skarbnik (every reply in terminal sessions) or Claude Code's own cache.
    await this.refreshLive(now);
    const a = claudeLimits(saved, now);
    const b = cachedClaudeLimits(cfg, now);
    const c = this.live ? cachedClaudeLimits({ cachedUsageUtilization: this.live, oauthAccount: cfg?.oauthAccount }, now) : null;
    const plan = b?.plan ?? c?.plan ?? null;
    const claude = [a, b, c].filter(Boolean).sort((x, y) => (y.at || 0) - (x.at || 0))
      .map((x) => ({ ...x, plan: x.plan ?? plan, ...(x === c ? { source: 'live' } : {}) }))[0] || null;
    if (claude) this.learn(claude, now);
    const antigravity = await antigravityLimits(this.antigravityFile, now);
    // Claude Code installed = it has a projects directory; only then the plate keeps a Claude slot without data.
    const claudeInstalled = fs.existsSync(path.join(this.claudeDir, 'projects'));
    return { claude, codex, antigravity, skarbnik: skarbnikInstalled(this.claudeDir), claudeInstalled };
  }

  // Asks Anthropic for the plan usage at most every LIVE_EVERY_MS; errors only push the next try further away.
  async refreshLive(now) {
    if (now < this.liveNext || !this.fetchImpl) return;
    this.liveNext = now + LIVE_EVERY_MS;
    let error = null;
    try {
      const u = await fetchClaudeUsage(this.credsFile, now, this.fetchImpl);
      if (u) this.live = { utilization: u, fetchedAtMs: now };
      else { error = 'no-token'; this.liveNext = now + LIVE_NO_TOKEN_MS; }
    } catch (e) {
      error = e?.status ? `HTTP ${e.status}` : String(e?.cause?.code || e?.name || 'error');
      // 429: wait as long as Anthropic asks (15 min to 1 h); other errors: the usual longer pause.
      const wait = e?.status === 429 && e.retryAfterMs != null
        ? Math.min(3600_000, Math.max(LIVE_EVERY_MS, e.retryAfterMs)) : LIVE_BACKOFF_MS;
      this.liveNext = now + wait;
    }
    const prev = this.liveState;
    if (error) {
      // Log each new kind of failure once (a failure that repeats stays quiet until something changes).
      if (prev?.error !== error) console.error(`[skarbiec] odczyt limitów Claude na żywo nie działa: ${error === 'no-token' ? 'brak ważnego tokenu Claude Code w .credentials.json' : error}; następna próba za ${Math.round((this.liveNext - now) / 60_000)} min`);
      this.liveState = { ok: false, at: now, since: prev && !prev.ok ? prev.since : now, error, next: this.liveNext };
    } else {
      if (prev && !prev.ok) console.error(`[skarbiec] odczyt limitów Claude na żywo znów działa (przerwa od ${new Date(prev.since).toLocaleTimeString('pl-PL')})`);
      this.liveState = { ok: true, at: now, since: prev?.ok ? prev.since : now, error: null, next: this.liveNext };
    }
  }

  // Learns how many percent of a window one unit of weighted spend costs: two readings of the same window period
  // at least CALIB_MIN_STEP points apart, with the spend between them still in the ledger. Smoothed and saved,
  // so the next start can estimate right away.
  learn(claude, now) {
    for (const w of claude.windows) {
      const used = 100 - w.left;
      const r = { at: claude.at, used, resetsAt: w.resetsAt };
      const a = this.anchors[w.key];
      const samePeriod = a && Math.abs((a.resetsAt || 0) - (w.resetsAt || 0)) < 5 * 60_000;
      if (!a || !samePeriod || used < a.used || a.at < this.ledger.coveredFrom || !r.at) {
        this.anchors[w.key] = r;
        continue;
      }
      if (r.at <= a.at || used - a.used < CALIB_MIN_STEP) continue;
      const dw = this.ledger.weightBetween(a.at, r.at);
      if (dw > 0) {
        const k = (used - a.used) / dw;
        const prev = this.calib[w.key];
        this.calib[w.key] = prev ? 0.6 * prev + 0.4 * k : k;
        try {
          fs.mkdirSync(path.dirname(this.calibFile), { recursive: true });
          fs.writeFileSync(this.calibFile, JSON.stringify(this.calib));
        } catch { /* keep in memory */ }
      }
      this.anchors[w.key] = r;
    }
  }

  // Window as read plus the estimate for now: reading + learned rate × spend since the reading.
  estimate(claude, now) {
    if (!claude) return null;
    const windows = claude.windows.map((w) => {
      const k = this.calib[w.key];
      if (!k || !claude.at || claude.at < this.ledger.coveredFrom || now - claude.at < 60_000) return w;
      const est = (100 - w.left) + k * this.ledger.weightBetween(claude.at, now);
      return { ...w, leftNow: Math.round(Math.max(0, 100 - est) * 10) / 10 };
    });
    return { ...claude, windows };
  }

  async poll(now) {
    if (now - this.limitsAt >= LIMITS_EVERY_MS) {
      this.limitsAt = now;
      this.limits = await this.readLimits(now);
    }
    if (now - this.spendAt >= SPEND_EVERY_MS) {
      this.spendAt = now;
      this.spend = await this.ledger.poll(now);
    }
    return this.view(now);
  }

  // Snapshot part: limits as they are, plus per-session spend (share of the window's weighted tokens and,
  // when the Claude 5 h window is known, the estimated percent of that window).
  view(now) {
    const claude = this.estimate(this.limits.claude, now);
    const w5 = claude?.windows.find((w) => w.key === '5h');
    const used5h = w5 ? 100 - (w5.leftNow ?? w5.left) : null;
    const kWeek = this.calib.week;
    const sessions = {};
    for (const [id, s] of this.spend.bySession) {
      const share = this.spend.total ? s.w / this.spend.total : 0;
      sessions[id] = {
        share: Math.round(share * 1000) / 1000,
        tokens: s.tokens,
        pct5h: used5h == null ? null : Math.round(share * used5h * 10) / 10,
        // Percent of the week spent in the last 5 h, once the rate is learned (plans without a 5 h window too).
        pctWeek: kWeek ? Math.round(s.w * kWeek * 10) / 10 : null,
      };
    }
    const { codex, antigravity, skarbnik, claudeInstalled } = this.limits;
    return { at: now, claude, codex, antigravity, skarbnik, claudeInstalled, sessions, claudeLive: this.liveState };
  }
}

// ---------- skarbnik: status line script installation ----------
const settingsFile = (claudeDir) => path.join(claudeDir, 'settings.json');
const chainFile = (claudeDir) => path.join(claudeDir, 'agent-kingdom', 'skarbnik.json');
const isOurs = (cmd) => typeof cmd === 'string' && cmd.includes(SCRIPT_NAME);

function readSettings(claudeDir) {
  const f = settingsFile(claudeDir);
  if (!fs.existsSync(f)) return {};
  return JSON.parse(fs.readFileSync(f, 'utf8')); // a broken settings.json must stop the install, not be overwritten
}
function writeAtomic(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

export function skarbnikInstalled(claudeDir) {
  try { return isOurs(readSettings(claudeDir)?.statusLine?.command); } catch { return false; }
}

// Puts the skarbnik in front of the user's status line: an existing status line command keeps working,
// the skarbnik runs it and shows its output. settings.json is backed up once before the first change.
export function installSkarbnik(claudeDir, scriptPath) {
  const s = readSettings(claudeDir);
  const prev = s.statusLine;
  if (isOurs(prev?.command)) return { ok: true, already: true };
  const file = settingsFile(claudeDir);
  const backup = `${file}.agent-kingdom.bak`;
  if (fs.existsSync(file) && !fs.existsSync(backup)) fs.copyFileSync(file, backup);
  writeAtomic(chainFile(claudeDir), `${JSON.stringify({ previous: prev ?? null }, null, 2)}\n`);
  s.statusLine = { type: 'command', command: `node ${JSON.stringify(scriptPath)}`, padding: prev?.padding ?? 0 };
  writeAtomic(file, `${JSON.stringify(s, null, 2)}\n`);
  return { ok: true, chained: Boolean(prev?.command) };
}

export function uninstallSkarbnik(claudeDir) {
  const s = readSettings(claudeDir);
  if (!isOurs(s.statusLine?.command)) return { ok: true, already: true };
  let prev = null;
  try { prev = JSON.parse(fs.readFileSync(chainFile(claudeDir), 'utf8')).previous ?? null; } catch { /* none */ }
  if (prev) s.statusLine = prev;
  else delete s.statusLine;
  writeAtomic(settingsFile(claudeDir), `${JSON.stringify(s, null, 2)}\n`);
  return { ok: true };
}
