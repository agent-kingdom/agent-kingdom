// "Topics" panel: topic registry (~/.claude/stan-repo/tematy.json) merged with Git state read live from disk.
// Response contract for GET /api/topics: .ai/tematy/API.md (backend may add fields without changing meaning).
//
// Read-only Git with no network access: rev-parse, for-each-ref, rev-list, and status --porcelain=v2, always
// `git --no-optional-locks -C <dir>` — other sessions and humans work in worktrees, so do not acquire an index lock.
// Never fetch, push, or run `git worktree`: worktrees are retrieved via %(worktreepath) and <commonDir>/worktrees/*/gitdir files.
// "Server" refers to the latest locally known state (after fetch or push), which is why the response carries lastFetchAt.
//
// Where repositories come from: paths from the registry, directories of live sessions (collector snapshot), files
// in ~/.claude/stan-repo/sesje/*.json from the last 14 days, and optionally config.topics.repos. Each path is resolved by
// rev-parse; the main checkout and worktrees of a single repository are tied together by their shared .git directory (commonDir).
//
// Preview ports (portUp): whether something is listening at http://localhost:<port>. Linux: /proc/net/tcp{,6} without connecting;
// other platforms: probe connection only to 127.0.0.1 and ::1. State is cached for 5s, separately from the 20s response cache.
import { execFile } from 'node:child_process';
import fsp from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { clip, productFor } from './classify.mjs';

const CACHE_MS = 20_000; // recalculate response at most this often; only one calculation at a time
const RESOLVE_MS = 5 * 60_000; // cache path -> repository (rev-parse) for this duration
const GIT_TIMEOUT_MS = 5_000;
const GIT_MAX_BUFFER = 32 << 20;
const GIT_MAX_PROCS = 4; // max concurrent git processes across the entire server
const SESSION_FILES_MS = 14 * 24 * 3600_000; // older session files no longer indicate repositories
const STALE_MS = 7 * 24 * 3600_000; // in-progress topic with no activity for this long triggers a warning
const DAY_MS = 24 * 3600_000;
const MAX_STAT = 200; // maximum changed checkout paths to inspect (for last change timestamp)
const REGISTRY_MAX_BYTES = 4 << 20;
const SESSION_FILE_MAX_BYTES = 1 << 20;
const DEFAULT_WIP = 3;
const MAX_TOPICS = 500;
const MAX_TOPIC_BRANCHES = 50;
const STATUSES = ['w-pracy', 'czeka-na-ciebie', 'czeka-na-kogos', 'odlozony', 'zakonczony'];
// Local branch: name, tip (full and short), commit timestamp, upstream (full, short, ahead/behind), worktree.
const HEAD_FORMAT = ['%(refname)', '%(objectname)', '%(objectname:short)', '%(committerdate:unix)', '%(upstream)',
  '%(upstream:short)', '%(upstream:track)', '%(worktreepath)'].join('%00');
// Ports: state is cached for less time than response (previews start and stop at any moment).
const PORT_MS = 5_000;
const PORT_PROBE_MS = 150; // probe connection: a local server responds in a fraction of this time
const PORT_MAX = 100; // at most this many distinct ports checked in one pass; the rest remain unchecked (null)
const PROC_NET = ['/proc/net/tcp', '/proc/net/tcp6'];
const PROBE_HOSTS = ['127.0.0.1', '::1']; // only addresses used for probe connection — never hosts from data
// Listening addresses reachable via http://localhost (hexadecimal, network byte order): 127.0.0.1, 0.0.0.0, ::1, ::,
// ::ffff:127.0.0.1, and ::ffff:0.0.0.0. Listening exclusively on a LAN address (192.168.…) or 127.0.0.53 does not count.
const LOCAL_LISTEN = new Set(['7f000001', '00000000', `${'0'.repeat(31)}1`, '0'.repeat(32),
  `${'0'.repeat(20)}ffff7f000001`, `${'0'.repeat(20)}ffff00000000`]);
const LITTLE_ENDIAN = os.endianness() === 'LE';

// At most GIT_MAX_PROCS git processes concurrently (shared across all computations); the rest wait in a queue.
let gitRunning = 0;
const gitQueue = [];

// Git environment: stripped of server GIT_* variables (e.g. GIT_DIR would direct every -C to a single repository),
// no locks, no password prompts, and using a consistent (English) message format.
function gitEnv() {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) if (!k.startsWith('GIT_')) env[k] = v;
  return Object.assign(env, { GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' });
}

function gitError(err, stderr, args) {
  const cmd = `git ${args[0]}`;
  let text;
  if (err.code === 'ENOENT') text = 'nie znaleziono programu git w PATH';
  else if (err.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') text = `${cmd}: za dużo danych`;
  else if (err.killed || err.signal) text = `${cmd}: przekroczony limit czasu ${GIT_TIMEOUT_MS / 1000} s`;
  else text = `${cmd}: ${clip(String(stderr || '').split('\n').find((l) => l.trim()) || err.message, 200)}`;
  const e = new Error(text);
  e.gitMissing = err.code === 'ENOENT';
  // Transient error (timeout, signal, max buffer exceeded, failed spawn) — this is not "not a repository".
  e.transient = typeof err.code !== 'number';
  return e;
}

// Single git process: execFile with argument array (no shell), timeout, and output limit. dir is a validated
// absolute path under allowed roots. core.fsmonitor=false: status avoids running fsmonitor hooks
// from repo configuration (command from .git/config would otherwise execute via shell on every refresh).
function runGit(bin, dir, args) {
  return new Promise((resolve, reject) => {
    const start = () => {
      gitRunning++;
      let settled = false;
      const done = (err, stdout, stderr) => {
        if (settled) return;
        settled = true;
        gitRunning--;
        gitQueue.shift()?.();
        if (err) reject(gitError(err, stderr, args));
        else resolve(stdout);
      };
      try {
        execFile(bin, ['--no-optional-locks', '-c', 'core.fsmonitor=false', '-C', dir, ...args],
          { env: gitEnv(), timeout: GIT_TIMEOUT_MS, maxBuffer: GIT_MAX_BUFFER, encoding: 'utf8', windowsHide: true }, done);
      } catch (e) { done(e, '', ''); }
    };
    if (gitRunning < GIT_MAX_PROCS) start();
    else gitQueue.push(start);
  });
}

const lines = (out) => String(out || '').split('\n').map((l) => l.trim()).filter(Boolean);
const str = (v, n) => (typeof v === 'string' && v.trim() ? clip(v, n) : null);
const pathStr = (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 4096) : null);
const shortName = (b) => b.split('/').pop();
const expandHome = (p) => (p === '~' || p.startsWith('~/') ? path.join(os.homedir(), p.slice(1)) : p);
const within = (p, root) => p === root || p.startsWith(root.endsWith(path.sep) ? root : root + path.sep);
const maxOf = (xs) => xs.reduce((m, x) => (Number.isFinite(x) && (m == null || x > m) ? x : m), null);

function tildify(p) {
  const home = os.homedir();
  return p.startsWith(home + path.sep) ? `~${p.slice(home.length)}` : p;
}

// Polish plural inflection for numbers: 1 plik, 2 pliki, 5 plików (12–14 behaves like 5).
function plural(n, one, few, many) {
  if (n === 1) return one;
  const d = n % 10;
  const t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
}
const count = (n, one, few, many) => `${n} ${plural(n, one, few, many)}`;

// "dziś 18:45", "wczoraj 9:05", "17.10 18:45" (from another year: "17.10.2025 18:45").
function whenText(ms, now) {
  const d = new Date(ms);
  const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (ms >= today.getTime()) return `dziś ${hm}`;
  if (ms >= yesterday.getTime()) return `wczoraj ${hm}`;
  const year = d.getFullYear() === today.getFullYear() ? '' : `.${d.getFullYear()}`;
  return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}${year} ${hm}`;
}

// Timestamp from registry: "2026-10-18" (midnight local time) or full ISO 8601.
function dateMs(v) {
  if (typeof v !== 'string' || !v.trim()) return null;
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim());
  const t = d ? new Date(Number(d[1]), Number(d[2]) - 1, Number(d[3])).getTime() : Date.parse(v);
  return Number.isFinite(t) ? t : null;
}

// "w pracy", "W-PRACY", "odłożony" -> contract status key; unknown -> null.
function normStatus(s) {
  const k = String(s ?? '').trim().toLowerCase().replace(/ł/g, 'l').normalize('NFD')
    .replace(/[̀-ͯ]/g, '').replace(/[\s_]+/g, '-');
  return STATUSES.includes(k) ? k : null;
}

// Port inferred from worktree folder name: "…-8086", "…_8086", "…[8089]". Numbers outside developer port range
// (e.g. a year in "release-2024") are not treated as ports.
function portFromName(p) {
  const m = /(?:[-_]|\[)(\d{4,5})\]?$/.exec(path.basename(String(p || '')));
  const n = m ? Number(m[1]) : NaN;
  return n >= 3000 && n <= 65535 ? n : null;
}

// Modified paths parsed from `git status --porcelain=v2 -z`: regular (1), renamed (2, with extra old path field),
// conflicted (u), and untracked (?). Headers (#) and ignored (!) entries are skipped.
function parseStatus(out) {
  return parseStatusEntries(out).map((e) => e.f);
}

// Same as parseStatus, but with a two-letter status code (git porcelain XY; "??" untracked, "UU" conflict).
function parseStatusEntries(out) {
  const files = [];
  const after = (rec, n) => { // text after n-th space (path may contain spaces)
    let i = -1;
    for (let k = 0; k < n; k++) if ((i = rec.indexOf(' ', i + 1)) < 0) return null;
    return rec.slice(i + 1);
  };
  const parts = String(out || '').split('\0');
  for (let i = 0; i < parts.length; i++) {
    const rec = parts[i];
    let f = null;
    let st = '';
    if (rec.startsWith('1 ')) { f = after(rec, 8); st = rec.slice(2, 4); }
    else if (rec.startsWith('2 ')) {
      f = after(rec, 9);
      st = rec.slice(2, 4);
      i++; // old path of renamed file
    } else if (rec.startsWith('u ')) { f = after(rec, 10); st = 'UU'; }
    else if (rec.startsWith('? ')) { f = rec.slice(2); st = '??'; }
    if (f) files.push({ f, st });
  }
  return files;
}

// Malformed JSON error message without file excerpt (V8 appends raw snippet, but registry may contain private data).
function jsonError(e) {
  const m = String(e?.message || e)
    .replace(/,\s*(?:\.\.\.)?".*$/s, '') // snippet: ', "..." is not valid JSON' and truncated ', ..."..."... is not valid JSON'
    .replace(/^Unexpected token '.*?'/s, 'Unexpected token') // single token may also be part of confidential content
    .replace(/ (?:in JSON )?at position \d+ \(line (\d+) column (\d+)\)/, ' (wiersz $1, kolumna $2)');
  return `zepsuty JSON: ${clip(m, 160)}`;
}

function normBranch(b) {
  if (typeof b === 'string') b = { nazwa: b };
  if (!b || typeof b !== 'object' || typeof b.nazwa !== 'string') return null;
  const name = b.nazwa.trim().replace(/^refs\/heads\//, '').slice(0, 250);
  return name ? { name, local: b.lokalnie === true, note: str(b.uwaga, 200) } : null;
}

// Materials: URL must be http(s) — any other address (file path, handoff, javascript:) goes into path as plain text.
function normMaterials(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 20).map((m) => {
    if (typeof m === 'string') m = { adres: m };
    if (!m || typeof m !== 'object') return null;
    const raw = typeof m.adres === 'string' ? m.adres.trim() : '';
    const href = /^https?:\/\/\S+$/i.test(raw) ? raw.slice(0, 2000) : null;
    const label = str(m.opis, 120) || str(raw, 120);
    // path: non-http(s) address (file path, handoff) as copyable text; frontend does not turn it into a link.
    return label ? { label, href, path: href || !raw ? null : raw.slice(0, 1000) } : null;
  }).filter(Boolean);
}

// Extract ClickUp task from https://app.clickup.com/t/<id> or code CU-<id> (in branch, note, materials).
function extractClickupFromText(s) {
  if (typeof s !== 'string' || !s) return null;
  const u = /https?:\/\/app\.clickup\.com\/t\/([a-zA-Z0-9_-]+)/i.exec(s);
  if (u) {
    const code = u[1];
    return { id: /^cu-/i.test(code) ? `CU-${code.slice(3)}` : `CU-${code}`, url: u[0] };
  }
  const c = /\bCU-([a-zA-Z0-9]{5,20})\b/i.exec(s);
  if (c) return { id: `CU-${c[1]}`, url: `https://app.clickup.com/t/${c[1]}` };
  return null;
}

function normClickup(t, branches, materials) {
  const raw = t?.clickup;
  let id = null;
  let url = null;
  let status = null;
  let label = null;
  if (typeof raw === 'string' && raw.trim()) {
    const ext = extractClickupFromText(raw.trim());
    if (ext) ({ id, url } = ext);
    else if (/^[a-zA-Z0-9]{5,20}$/.test(raw.trim())) {
      id = `CU-${raw.trim()}`;
      url = `https://app.clickup.com/t/${raw.trim()}`;
    } else id = str(raw, 40);
  } else if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const rawUrl = str(raw.adres ?? raw.url, 500);
    if (rawUrl && /^https?:\/\/\S+$/i.test(rawUrl)) url = rawUrl;
    const rawId = str(raw.id, 40);
    if (rawId) {
      const ext = extractClickupFromText(rawId);
      if (ext) {
        id = ext.id;
        url ||= ext.url;
      } else {
        const m = /^(?:CU-)?([a-zA-Z0-9]{5,20})$/i.exec(rawId);
        id = m ? `CU-${m[1]}` : rawId;
        if (!url && m) url = `https://app.clickup.com/t/${m[1]}`;
      }
    }
    if (!id && url) {
      const ext = extractClickupFromText(url);
      if (ext) id = ext.id;
    }
    status = str(raw.status, 60);
    label = str(raw.nazwa ?? raw.opis ?? raw.label, 120);
  }
  if (!id || !url) {
    for (const m of materials || []) {
      const ext = extractClickupFromText(m.href || m.path || '') || extractClickupFromText(m.label || '');
      if (ext) {
        id ||= ext.id;
        url ||= ext.url;
        label ||= m.label && !m.label.startsWith('http') ? m.label : null;
        break;
      }
    }
  }
  if (!id || !url) {
    const texts = [
      t?.nazwa, t?.stoiNa, t?.czekaNa, t?.nastepnyKrok, t?.notatka, t?.worktree,
      ...(branches || []).flatMap((b) => [b.name, b.note]),
    ];
    for (const txt of texts) {
      const ext = extractClickupFromText(txt);
      if (ext) {
        id ||= ext.id;
        url ||= ext.url;
        break;
      }
    }
  }
  if (!id && !url && !status) return null;
  return { id: id || 'ClickUp', url: url || null, status: status || null, label: label || null };
}

function normTopic(t, i) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) return null;
  const status = normStatus(t.status);
  const port = Number(t.port);
  const branches = [];
  for (const b of (Array.isArray(t.galezie) ? t.galezie : []).slice(0, MAX_TOPIC_BRANCHES).map(normBranch)) {
    if (b && !branches.some((x) => x.name === b.name)) branches.push(b);
  }
  const materials = normMaterials(t.materialy);
  return {
    id: str(t.id, 80) || `temat-${i + 1}`,
    name: str(t.nazwa, 200) || str(t.id, 80) || `Temat ${i + 1}`,
    projectName: str(t.projekt, 80),
    // Without status or with unknown status: display as 'w-pracy' (on top), keeping original in statusRaw.
    status: status || 'w-pracy',
    statusRaw: status || t.status == null ? null : str(String(t.status), 40),
    repoPath: pathStr(t.repo),
    worktreePath: pathStr(t.worktree),
    port: Number.isInteger(port) && port > 0 && port <= 65535 ? port : null,
    branches,
    goal: str(t.cel ?? t.goal, 400),
    clickup: normClickup(t, branches, materials),
    stack: str(t.stoiNa, 300),
    next: str(t.nastepnyKrok, 300),
    who: str(t.ktoRobi, 60),
    waitingFor: str(t.czekaNa, 200),
    note: str(t.notatka, 1000),
    materials,
    archived: t.zarchiwizowany === true || t.archived === true,
    archivedAt: dateMs(t.zarchiwizowano ?? t.archivedAt),
    startedAt: dateMs(t.od),
    changedAt: dateMs(t.zmieniono),
  };
}

// Topics from registry; duplicate ids receive a suffix (-2, -3) so the frontend can use them as unique keys.
function normTopics(list) {
  const seen = new Set();
  const out = [];
  for (const [i, raw] of list.slice(0, MAX_TOPICS).entries()) {
    const t = normTopic(raw, i);
    if (!t) continue;
    const base = t.id;
    for (let k = 2; seen.has(t.id); k++) t.id = `${base}-${k}`;
    seen.add(t.id);
    out.push(t);
  }
  return out;
}

// Registry: metadata for response and raw topic list. Missing file is not an error (found: false); corrupted file returns
// error and an empty list. Registry contents are never written to logs.
async function readRegistry(file) {
  const meta = { path: tildify(file), found: false, draft: false, error: null, updatedAt: null, wipLimit: DEFAULT_WIP };
  const fail = (error) => ({ meta: Object.assign(meta, { error }), list: [] });
  let st;
  try { st = await fsp.stat(file); } catch (e) {
    return e.code === 'ENOENT' || e.code === 'ENOTDIR' ? { meta, list: [] } : fail(`nie można odczytać rejestru (${e.code || 'błąd'})`);
  }
  meta.found = true;
  if (!st.isFile()) return fail('rejestr nie jest zwykłym plikiem');
  if (st.size > REGISTRY_MAX_BYTES) return fail('rejestr jest za duży');
  let text;
  try { text = await fsp.readFile(file, 'utf8'); } catch (e) { return fail(`nie można odczytać rejestru (${e.code || 'błąd'})`); }
  let data;
  try { data = JSON.parse(text.replace(/^﻿/, '')); } catch (e) { return fail(jsonError(e)); } // editor BOM is not an error
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail('rejestr nie jest obiektem JSON');
  meta.draft = data.szkic === true;
  meta.updatedAt = dateMs(data.zaktualizowano) ?? Math.round(st.mtimeMs);
  const lim = Number(data.limitWPracy);
  if (Number.isInteger(lim) && lim > 0) meta.wipLimit = lim;
  if (data.tematy !== undefined && !Array.isArray(data.tematy)) return fail('pole „tematy” nie jest listą');
  // Branches the user silenced (old experiments, colleagues' copies): stay in Git, no "without topic" warning.
  meta.silenced = new Set((Array.isArray(data.wyciszoneGalezie) ? data.wyciszoneGalezie : [])
    .filter((x) => x && typeof x.repo === 'string' && typeof x.galaz === 'string').map((x) => `${x.repo}\n${x.galaz}`));
  return { meta, list: data.tematy || [] };
}

// Repositories from recent sessions (files ~/.claude/stan-repo/sesje/*.json modified within 14 days): toplevel
// and directory above commonDir (main checkout — session worktree may have already been removed).
async function recentSessionPaths(dir, now) {
  let names;
  try { names = await fsp.readdir(dir); } catch { return []; }
  const out = [];
  await Promise.all(names.filter((n) => n.endsWith('.json')).map(async (n) => {
    const f = path.join(dir, n);
    try {
      const st = await fsp.stat(f);
      if (!st.isFile() || st.size > SESSION_FILE_MAX_BYTES || now - st.mtimeMs > SESSION_FILES_MS) return;
      const d = JSON.parse(await fsp.readFile(f, 'utf8'));
      if (typeof d?.toplevel === 'string') out.push(d.toplevel);
      if (typeof d?.commonDir === 'string' && path.basename(d.commonDir) === '.git') out.push(path.dirname(d.commonDir));
    } catch { /* corrupted or currently being written session file */ }
  }));
  return out;
}

// Checkout HEAD from file: branch ("ref: refs/heads/…") or detached commit (bare hash).
async function readHeadFile(dir) {
  let s;
  try { s = (await fsp.readFile(path.join(dir, 'HEAD'), 'utf8')).trim(); } catch { return null; }
  if (s.startsWith('ref: ')) {
    const ref = s.slice(5).trim();
    return { branch: ref.startsWith('refs/heads/') ? ref.slice(11) : null, sha: null };
  }
  return /^[0-9a-f]{40}([0-9a-f]{24})?$/.test(s) ? { branch: null, sha: s } : null;
}

// Worktrees from <commonDir>/worktrees/<name>/gitdir files (path "<worktree>/.git", absolute or — with
// worktree.useRelativePaths — relative to admin entry dir) and their HEAD, including detached. Without calling `git worktree`.
async function worktreeFiles(commonDir) {
  const dir = path.join(commonDir, 'worktrees');
  let names;
  try { names = await fsp.readdir(dir); } catch { return []; }
  const out = [];
  await Promise.all(names.map(async (n) => {
    const admin = path.join(dir, n);
    try {
      const gitdir = (await fsp.readFile(path.join(admin, 'gitdir'), 'utf8')).trim();
      if (gitdir) out.push({ path: path.dirname(path.resolve(admin, gitdir)), head: await readHeadFile(admin) });
    } catch { /* incomplete worktree entry */ }
  }));
  return out;
}

// Last fetch: latest FETCH_HEAD — in common dir or in a worktree (fetch run inside a worktree writes its own).
async function fetchTime(commonDir) {
  const files = [path.join(commonDir, 'FETCH_HEAD')];
  try {
    for (const n of await fsp.readdir(path.join(commonDir, 'worktrees'))) files.push(path.join(commonDir, 'worktrees', n, 'FETCH_HEAD'));
  } catch { /* no worktrees */ }
  let last = null;
  await Promise.all(files.map(async (f) => {
    try {
      const m = (await fsp.stat(f)).mtimeMs;
      if (last == null || m > last) last = m;
    } catch { /* never fetched */ }
  }));
  return last == null ? null : Math.round(last);
}

function parseHeads(out) {
  const heads = new Map();
  for (const line of String(out || '').split('\n')) {
    const f = line.split('\0');
    if (f.length !== 8 || !f[0].startsWith('refs/heads/')) continue;
    const [ref, sha, short, at, upstream, upstreamShort, track, wt] = f;
    const gone = track.includes('gone');
    const tracked = Boolean(upstream) && !gone;
    heads.set(ref.slice(11), {
      name: ref.slice(11), sha, short, at: Number(at) * 1000 || null,
      upstream: upstream || null, upstreamShort: upstreamShort || null, gone,
      ahead: tracked ? Number(/ahead (\d+)/.exec(track)?.[1] || 0) : null,
      behind: tracked ? Number(/behind (\d+)/.exec(track)?.[1] || 0) : null,
      worktree: wt || null,
    });
  }
  return heads;
}

// Remote branches (refname -> tip), branch names across any remote (remoteNames), default remote "server"
// (origin, or most frequent upstream remote) and its default branch: refs/remotes/<remote>/HEAD, falling back to master or main.
function pickRemote(out, heads) {
  const refs = new Map();
  const symHeads = new Map();
  const names = new Set();
  const remoteNames = new Set();
  for (const line of String(out || '').split('\n')) {
    const [ref, sha, symref] = line.split('\0');
    if (!ref?.startsWith('refs/remotes/')) continue;
    const rest = ref.slice(13);
    const i = rest.indexOf('/');
    if (i <= 0) continue;
    names.add(rest.slice(0, i));
    if (rest.slice(i + 1) === 'HEAD') {
      if (symref) symHeads.set(rest.slice(0, i), symref);
    } else {
      refs.set(ref, sha);
      remoteNames.add(rest.slice(i + 1));
    }
  }
  let remote = names.has('origin') ? 'origin' : null;
  if (!remote) {
    const freq = new Map();
    for (const h of heads.values()) {
      const m = /^refs\/remotes\/([^/]+)\//.exec(h.upstream || '');
      if (m) freq.set(m[1], (freq.get(m[1]) || 0) + 1);
    }
    remote = [...freq].sort((a, b) => b[1] - a[1])[0]?.[0] || [...names].sort()[0] || null;
  }
  let mainBranch = null;
  const pre = `refs/remotes/${remote}/`;
  const sym = remote ? symHeads.get(remote) : null;
  if (sym?.startsWith(pre) && refs.has(sym)) mainBranch = sym.slice(pre.length);
  else if (refs.has(`${pre}master`)) mainBranch = 'master';
  else if (refs.has(`${pre}main`)) mainBranch = 'main';
  return { refs, remoteNames, remote, mainBranch };
}

function uncommittedText(d, now, where) {
  const when = d.lastChangeAt ? `, ${whenText(d.lastChangeAt, now)}` : '';
  return `niezatwierdzone zmiany${where ? ` w ${where}` : ''}: ${count(d.files, 'plik', 'pliki', 'plików')}${when}`;
}

// Ports in LISTEN state (0A) on LOCAL_LISTEN addresses — parsed from /proc/net/tcp or /proc/net/tcp6 text. Kernel prints
// address as 32-bit words in CPU endianness (127.0.0.1 on x86 is 0100007F), and port as hexadecimal number.
function parseProcNet(text, le = LITTLE_ENDIAN) {
  const out = new Set();
  for (const line of String(text || '').split('\n')) {
    const f = line.trim().split(/\s+/);
    if (f[3] !== '0A') continue;
    const m = /^([0-9A-Fa-f]{8}|[0-9A-Fa-f]{32}):([0-9A-Fa-f]{4})$/.exec(f[1] || '');
    if (!m) continue;
    const addr = (le ? m[1].replace(/.{8}/g, (w) => w.match(/../g).reverse().join('')) : m[1]).toLowerCase();
    const port = parseInt(m[2], 16);
    if (port > 0 && LOCAL_LISTEN.has(addr)) out.add(port);
  }
  return out;
}

// Ports listening locally according to /proc (without connecting); null when none of the files can be read.
async function listeningPorts(files) {
  const texts = await Promise.all(files.map((f) => fsp.readFile(f, 'latin1').catch(() => null)));
  if (texts.every((t) => t == null)) return null;
  const out = new Set();
  for (const t of texts) for (const p of parseProcNet(t)) out.add(p);
  return out;
}

// TCP probe connection: true — accepted (immediately closed); false — refused or no reply within PORT_PROBE_MS
// (Windows may retry for seconds on closed ports); null — cannot probe (e.g. IPv6 unavailable).
function probe(host, port) {
  return new Promise((resolve) => {
    let sock = null;
    let settled = false;
    const end = (v) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      sock?.destroy();
      resolve(v);
    };
    const timer = setTimeout(() => end(false), PORT_PROBE_MS);
    try {
      sock = net.connect({ host, port });
      sock.on('connect', () => end(true));
      sock.on('error', (e) => end(e.code === 'ECONNREFUSED' || e.code === 'ECONNRESET' ? false : null));
    } catch { end(null); }
  });
}

// Port list state: { at, method: 'proc' | 'connect', up: Map<port, true | false | null> }. Linux: /proc/net/tcp{,6};
// elsewhere or without /proc — probe connection to 127.0.0.1 and ::1 (port listening on only one of them also works).
async function checkPorts(list, method, files = PROC_NET) {
  const at = Date.now();
  const up = new Map();
  if (method === 'proc') {
    const listening = await listeningPorts(files);
    if (listening) {
      for (const p of list) up.set(p, listening.has(p));
      return { at, method: 'proc', up };
    }
  }
  await Promise.all(list.map(async (p) => {
    const r = await Promise.all(PROBE_HOSTS.map((h) => probe(h, p)));
    up.set(p, r.includes(true) ? true : r.includes(false) ? false : null);
  }));
  return { at, method: 'connect', up };
}

// Response objects containing a port field: topic worktrees and repository checkouts.
function portHolders(body) {
  const out = [];
  for (const t of body.topics || []) if (t.worktree) out.push(t.worktree);
  for (const p of body.projects || []) for (const r of p.repos || []) out.push(...(r.checkouts || []));
  return out;
}

const validPort = (p) => Number.isInteger(p) && p > 0 && p < 65536;

// portUp and portCheckedAt on each response port and aggregated in body.ports (port -> same as portUp).
// Without port or without result: null in both fields.
function stampPorts(body, m) {
  const up = {};
  for (const o of portHolders(body)) {
    const s = m && validPort(o.port) ? m.up.get(o.port) ?? null : null;
    o.portUp = s;
    o.portCheckedAt = s == null ? null : m.at;
    if (validPort(o.port)) up[o.port] = s;
  }
  body.ports = { checkedAt: m?.at ?? null, method: m?.method ?? null, up };
}

class Topics {
  constructor({ claudeDir, products = [], config = {}, getSnapshot = () => null, gitBin = 'git', portCheck = null }) {
    this.claudeDir = claudeDir;
    this.registryFile = path.join(claudeDir, 'stan-repo', 'tematy.json');
    this.sessionsDir = path.join(claudeDir, 'stan-repo', 'sesje');
    this.getSnapshot = getSnapshot;
    this.gitBin = gitBin;
    this.portCheckOverride = portCheck;
    this.resolved = new Map(); // real directory -> { at, value }: rev-parse result
    this.cache = null;
    this.cacheAt = 0;
    this.pending = null;
    this.portMemo = null; // last port state { at, method, up }
    this.portJob = null; // ongoing check { list, promise }
    this.configure({ products, config });
  }

  configure({ products = [], config = {} } = {}) {
    const opts = config?.topics && typeof config.topics === 'object' ? config.topics : {};
    if (typeof opts.registryFile === 'string' && opts.registryFile.trim()) {
      const rf = opts.registryFile.trim();
      this.registryFile = rf.startsWith('~/') ? path.join(os.homedir(), rf.slice(2)) : path.resolve(rf);
    } else {
      this.registryFile = path.join(this.claudeDir, 'stan-repo', 'tematy.json');
    }
    this.products = (products || []).map((p) => (p.re ? p : { ...p, re: new RegExp(p.match, 'i') }));
    this.extraRepos = (Array.isArray(opts.repos) ? opts.repos : []).filter((p) => typeof p === 'string');
    const roots = Array.isArray(opts.roots) ? opts.roots.filter((p) => typeof p === 'string' && p.trim()) : [];
    this.rootList = roots.length ? roots.map((r) => (r.startsWith('~/') || r === '~' ? path.join(os.homedir(), r.slice(1)) : r)) : [os.homedir()];
    this.defaultReviewer = typeof opts.defaultReviewer === 'string' && opts.defaultReviewer.trim() ? opts.defaultReviewer.trim() : 'reviewer';
    // Own identities (names or e-mails) besides git config user.name / user.email — authors change over the years.
    this.myAuthors = (Array.isArray(opts.myAuthors) ? opts.myAuthors : []).map((x) => String(x).trim().toLowerCase()).filter(Boolean);
    this.authorMemo = new Map();
    this.worktreeCleanupCmd = typeof opts.worktreeCleanupCmd === 'string' && opts.worktreeCleanupCmd.trim() ? opts.worktreeCleanupCmd.trim() : '';
    this.wipLimitOverride = Number.isInteger(Number(opts.wipLimit)) && Number(opts.wipLimit) > 0 ? Number(opts.wipLimit) : null;
    const cfgCheck = opts.portCheck === 'proc' || opts.portCheck === 'connect' ? opts.portCheck : null;
    this.portMethod = this.portCheckOverride || cfgCheck || (process.platform === 'linux' ? 'proc' : 'connect');
    this.cache = null;
    this.cacheAt = 0;
  }

  git(dir, args) {
    return runGit(this.gitBin, dir, args);
  }

  // Cached response (CACHE_MS) or recomputed, always with fresh port state (at most PORT_MS old).
  get() {
    let body;
    if (this.cache && Date.now() - this.cacheAt < CACHE_MS) body = Promise.resolve(this.cache);
    else {
      this.pending ||= this.compute().then((v) => {
        this.cache = v;
        this.cacheAt = Date.now();
        return v;
      }).finally(() => { this.pending = null; });
      body = this.pending;
    }
    return body.then((v) => this.withPorts(v));
  }

  // Port state stamped into response (mutating the object, even if cached). Probe error does not fail the response.
  async withPorts(body) {
    const list = [...new Set(portHolders(body).map((o) => o.port).filter(validPort))].slice(0, PORT_MAX);
    let m = null;
    try { m = list.length ? await this.portStates(list) : null; } catch { /* port state unknown: null */ }
    stampPorts(body, m);
    return body;
  }

  // Shared result at most PORT_MS old covering all ports from list; one check at a time
  // (a new check runs only when the ongoing one does not cover all requested ports).
  portStates(list) {
    const m = this.portMemo;
    if (m && Date.now() - m.at < PORT_MS && list.every((p) => m.up.has(p))) return m;
    if (!this.portJob || !list.every((p) => this.portJob.list.includes(p))) {
      const job = { list, promise: null };
      job.promise = checkPorts(list, this.portMethod).then((r) => {
        if (!this.portMemo || r.at >= this.portMemo.at) this.portMemo = r;
        return r;
      }).finally(() => { if (this.portJob === job) this.portJob = null; });
      this.portJob = job;
    }
    return this.portJob.promise;
  }

  async compute() {
    const now = Date.now();
    const ctx = { now, roots: await this.roots(), real: new Map(), dirs: new Map(), gitError: null };
    for (const [k, v] of this.resolved) if (now - v.at > RESOLVE_MS) this.resolved.delete(k);

    const reg = await readRegistry(this.registryFile);
    if (this.wipLimitOverride) reg.meta.wipLimit = this.wipLimitOverride;
    const topics = normTopics(reg.list);
    const sessions = this.sessions();

    // 1. Candidate paths that may point to repositories.
    const cands = new Set();
    for (const t of topics) for (const p of [t.repoPath, t.worktreePath]) if (p) cands.add(p);
    for (const s of sessions) if (s.cwd) cands.add(s.cwd);
    for (const p of await recentSessionPaths(this.sessionsDir, now)) cands.add(p);
    for (const p of this.extraRepos) cands.add(p);

    // 2. Path -> { real, repo: { commonDir, gitDir, toplevel } | null }, or null (does not exist, outside roots).
    const located = new Map();
    await Promise.all([...cands].map(async (p) => located.set(p, await this.locate(p, ctx))));

    // 3. Repositories grouped by commonDir; the main checkout has its .git directory matching commonDir.
    const repos = new Map();
    for (const loc of located.values()) {
      if (!loc?.repo) continue;
      const { commonDir, gitDir, toplevel } = loc.repo;
      if (!repos.has(commonDir)) repos.set(commonDir, { commonDir, main: null, tops: new Set() });
      const r = repos.get(commonDir);
      r.tops.add(toplevel);
      if (gitDir === commonDir) r.main = toplevel;
    }
    await Promise.all([...repos.values()].map(async (r) => {
      if (!r.main && path.basename(r.commonDir) === '.git') r.main = await this.dir(path.dirname(r.commonDir), ctx);
      r.root = r.main || r.commonDir;
      try { await this.readRepo(r, ctx); } catch (e) {
        r.error = e.message;
        if (e.gitMissing) ctx.gitError = e.message;
      }
    }));
    const readable = [...repos.values()].filter((r) => r.heads);

    // 4. Topic -> repository: "repo" or "worktree" from registry; otherwise the sole repository containing
    //    the topic's branches or the sole repository of its project.
    const topicOfPath = new Map(); // real worktree directory of topic -> topic
    const topicsOfMain = new Map(); // main repository directory -> open topics naming it as "repo" without worktree
    for (const r of repos.values()) {
      r.topicOf = new Map(); // branch -> first topic referencing it
      r.localNames = new Set(); // branches marked in registry as local-only
    }
    for (const t of topics) {
      const loc = [t.repoPath, t.worktreePath].map((p) => p && located.get(p)).find((l) => l?.repo);
      t.r = loc ? repos.get(loc.repo.commonDir) : null;
      const wt = t.worktreePath ? located.get(t.worktreePath) : null;
      t.wtPath = wt?.repo?.toplevel || wt?.real || t.worktreePath;
      t.wtExists = Boolean(wt);
      if (!t.r && !t.repoPath && !t.worktreePath && t.branches.length) {
        const has = readable.filter((r) => t.branches.some((b) => r.heads.has(b.name)));
        const proj = readable.filter((r) => t.projectName && productFor(r.root, this.products).name === t.projectName);
        t.r = has.length === 1 ? has[0] : proj.length === 1 ? proj[0] : null;
      }
      if (t.repoPath && !located.get(t.repoPath)?.repo) t.error = `nie znaleziono repozytorium git: ${t.repoPath}`;
      else if (t.r?.error) t.error = `błąd repozytorium: ${t.r.error}`;
      else if (!t.r && t.branches.length) t.error = 'nie wiadomo, w którym repozytorium są gałęzie — dodaj „repo” w rejestrze';
      else t.error = null;
      if (t.wtExists && !topicOfPath.has(t.wtPath)) topicOfPath.set(t.wtPath, t);
      // Main directory named only as "repo" (no worktree): candidate link, used when exactly one open topic claims it.
      const rl = !t.worktreePath && t.repoPath ? located.get(t.repoPath) : null;
      if (rl?.repo && rl.repo.gitDir === rl.repo.commonDir && t.status !== 'zakonczony') {
        const key = rl.repo.toplevel;
        topicsOfMain.set(key, [...(topicsOfMain.get(key) || []), t]);
      }
      if (!t.r) continue;
      for (const b of t.branches) {
        if (!t.r.topicOf.has(b.name)) t.r.topicOf.set(b.name, t);
        if (b.local) t.r.localNames.add(b.name);
      }
    }

    // 5. Sessions -> checkouts (longest matching directory prefix); without repository -> standalone folders.
    const all = [];
    for (const r of readable) for (const c of r.checkouts) all.push({ r, c });
    const byLength = all.filter(({ c }) => c.exists).sort((a, b) => b.c.path.length - a.c.path.length);
    const folders = new Map();
    for (const s of sessions) {
      const cwd = s.cwd && path.isAbsolute(s.cwd) ? await this.real(s.cwd, ctx) : s.cwd;
      const hit = cwd && byLength.find(({ c }) => within(cwd, c.path));
      if (hit) {
        hit.c.sessions.push(s);
        continue;
      }
      if (!folders.has(cwd)) folders.set(cwd, { path: cwd || null, sessions: [] });
      folders.get(cwd).sessions.push(s);
    }
    for (const { r, c } of all) {
      const mainOnly = c.path === r.main && topicsOfMain.get(c.path)?.length === 1 ? topicsOfMain.get(c.path)[0] : null;
      c.topic = topicOfPath.get(c.path) || (c.head?.branch && r.topicOf.get(c.head.branch)) || mainOnly || null;
    }
    await Promise.all(all.map(async ({ r, c }) => { c.view = await this.checkoutView(r, c); }));

    // 6. Topics with branches in merge order, worktree, sessions, and warnings.
    const views = await Promise.all(topics.map(async (t) => {
      try { return await this.topicView(t, all, folders, ctx); } catch (e) {
        return { ...this.topicBase(t), error: `nie udało się policzyć tematu: ${clip(e.message, 120)}`, warnings: [] };
      }
    }));

    // 7. Branches with commits ahead of server that do not belong to any topic and are not agreed local-only.
    for (const r of readable) {
      const inTopicWorktree = new Set(r.checkouts.filter((c) => c.topic && c.head?.branch).map((c) => c.head.branch));
      const silenced = reg.meta.silenced || new Set();
      const candidates = !r.hasRemote ? [] : [...r.heads.values()]
        .filter((h) => r.unpushed.has(h.sha) && !r.topicOf.has(h.name) && !r.localNames.has(h.name) && !inTopicWorktree.has(h.name));
      r.silenced = candidates.filter((h) => silenced.has(`${r.root}\n${h.name}`)).map((h) => h.name);
      r.orphans = candidates.filter((h) => !silenced.has(`${r.root}\n${h.name}`))
        .map((h) => ({ name: h.name, unpushed: r.counts.get(h.name) ?? null, at: h.at, worktree: h.worktree }))
        .sort((a, b) => (b.at || 0) - (a.at || 0));
    }
    // Authors of commits outside the server (by tip, cached): "is this mine or a colleague's copy?".
    this.authorMemo ||= new Map();
    await Promise.all(readable.flatMap((r) => r.orphans.map(async (o) => {
      const h = r.heads.get(o.name);
      const key = `${r.root}\n${h?.sha}`;
      if (!this.authorMemo.has(key)) {
        try {
          // "mine" by e-mail from this repository's git config (names differ over the years, e-mail rarely).
          const me = new Set(this.myAuthors);
          for (const k of ['user.email', 'user.name']) {
            try { const v = (await this.git(r.base, ['config', k])).trim().toLowerCase(); if (v) me.add(v); } catch { /* not set */ }
          }
          const out = await this.git(r.base, ['log', '--format=%an%x09%ae', h.sha, '--not', '--remotes', '--']);
          const n = new Map();
          for (const line of out.split('\n').filter(Boolean)) {
            const [name, mail = ''] = line.split('\t');
            const a = n.get(name.trim()) || { name: name.trim(), commits: 0, mine: false };
            a.commits += 1;
            if (me.has(mail.trim().toLowerCase()) || me.has(a.name.toLowerCase())) a.mine = true;
            n.set(a.name, a);
          }
          this.authorMemo.set(key, [...n.values()].sort((a, b) => b.commits - a.commits));
        } catch { this.authorMemo.set(key, []); }
      }
      o.authors = this.authorMemo.get(key);
    })));

    // 8. Warnings: registry, WIP limit, topics (in order), uncommitted changes in checkouts outside
    //    topics, and orphaned branches.
    const warnings = [];
    const overall = (kind, severity, text, extra = {}) => warnings.push({ kind, severity, text, topic: null, repo: null, path: null, ...extra });
    if (!reg.meta.found) overall('registry', 'warn', `brak rejestru tematów (${reg.meta.path})`);
    else if (reg.meta.error) overall('registry', 'warn', `rejestr tematów: ${reg.meta.error}`);
    const inProgress = views.filter((v) => v.status === 'w-pracy').length;
    if (inProgress > reg.meta.wipLimit) {
      overall('wip-limit', 'info', `${count(inProgress, 'temat', 'tematy', 'tematów')} w pracy, a limit to ${reg.meta.wipLimit} — który odkładamy?`);
    }
    for (const v of views) warnings.push(...v.warnings);
    for (const { r, c } of all) {
      if (c.dirty && !c.topic) overall('uncommitted', 'warn', uncommittedText(c.dirty, now, path.basename(c.path)), { repo: r.root, path: c.path });
    }
    const withOrphans = readable.filter((r) => r.orphans.length);
    for (const r of withOrphans) {
      const n = r.orphans.length;
      const where = withOrphans.length > 1 ? `${path.basename(r.root)}: ` : '';
      overall('orphans', 'warn', `${where}${count(n, 'gałąź', 'gałęzie', 'gałęzi')} z commitami poza serwerem `
        + `${plural(n, 'nie należy', 'nie należą', 'nie należy')} do żadnego tematu`, { repo: r.root });
    }

    // 9. Projects: repositories and active session folders, in order of products from config.json.
    const projects = new Map();
    const project = (p) => {
      const { name, color } = productFor(p, this.products);
      if (!projects.has(name)) projects.set(name, { name, color, repos: [], folders: [] });
      return projects.get(name);
    };
    for (const r of [...repos.values()].sort((a, b) => a.root.localeCompare(b.root))) project(r.root).repos.push(this.repoView(r));
    for (const f of folders.values()) project(f.path).folders.push({ path: f.path, label: this.folderLabel(f.path), sessions: f.sessions });
    const rank = (name) => {
      const i = this.products.findIndex((p) => p.name === name);
      return i < 0 ? this.products.length : i;
    };

    const by = (s) => views.filter((v) => v.status === s).length;
    return {
      at: now,
      registry: reg.meta,
      summary: {
        inProgress, waitingYou: by('czeka-na-ciebie'), waitingOthers: by('czeka-na-kogos'), parked: by('odlozony'),
        done: by('zakonczony'), warnings: warnings.length,
      },
      topics: views,
      projects: [...projects.values()].sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name, 'pl')),
      ports: { checkedAt: null, method: null, up: {} }, // populated by get() on each request (stampPorts)
      warnings,
      gitError: ctx.gitError,
    };
  }

  // Display label for non-git folder: starting from path segment matching product pattern from config.json
  // ("…/AI-AGENTS-STATUS/public/themes" -> "AI-AGENTS-STATUS/public/themes"); if unmatched, full path with "~".
  folderLabel(p) {
    if (!p) return null;
    const parts = p.split(path.sep).filter(Boolean);
    const prod = this.products.find((x) => x.re.test(p));
    const i = prod ? parts.findLastIndex((s) => prod.re.test(s)) : -1;
    return i >= 0 ? parts.slice(i).join('/') : tildify(p);
  }

  // Active sessions from collector snapshot (excluding subagents).
  sessions() {
    let snap = null;
    try { snap = this.getSnapshot(); } catch { /* no snapshot: no sessions */ }
    const agents = Array.isArray(snap?.agents) ? snap.agents : [];
    return agents.filter((a) => a && a.kind === 'session' && a.id).map((a) => ({
      id: String(a.id), title: a.title || a.name || null, status: a.status || null, alert: Boolean(a.alert),
      cwd: typeof a.cwd === 'string' && a.cwd ? a.cwd : null, branch: a.branch || null,
    }));
  }

  async roots() {
    const out = [];
    for (const r of this.rootList) {
      const abs = expandHome(r.trim());
      if (!path.isAbsolute(abs)) continue;
      try { out.push(await fsp.realpath(abs)); } catch { /* root does not exist on this machine */ }
    }
    return out;
  }

  // Canonical directory under allowed roots or null. Absolute paths only ("~/…" resolved from $HOME).
  dir(p, ctx) {
    if (typeof p !== 'string' || !p.trim()) return Promise.resolve(null);
    const abs = expandHome(p.trim());
    if (!path.isAbsolute(abs)) return Promise.resolve(null);
    if (!ctx.dirs.has(abs)) {
      ctx.dirs.set(abs, (async () => {
        try {
          const real = await fsp.realpath(abs);
          return ctx.roots.some((r) => within(real, r)) && (await fsp.stat(real)).isDirectory() ? real : null;
        } catch { return null; }
      })());
    }
    return ctx.dirs.get(abs);
  }

  // Symlink-resolved path, or normalized fallback if missing (for path comparisons).
  real(p, ctx) {
    const abs = path.resolve(p);
    if (!ctx.real.has(abs)) ctx.real.set(abs, fsp.realpath(abs).catch(() => abs));
    return ctx.real.get(abs);
  }

  async locate(p, ctx) {
    const real = await this.dir(p, ctx);
    return real ? { real, repo: await this.resolve(real, ctx) } : null;
  }

  // Directory -> { commonDir, gitDir, toplevel } from rev-parse (cached for RESOLVE_MS), null outside repo.
  async resolve(real, ctx) {
    const hit = this.resolved.get(real);
    if (hit && ctx.now - hit.at < RESOLVE_MS) return hit.value;
    let value = null;
    try {
      // Older git (pre-2.31) does not support --path-format and echoes it back: skip it, resolve relative paths.
      const out = lines(await this.git(real, ['rev-parse', '--path-format=absolute', '--git-common-dir', '--git-dir', '--show-toplevel']))
        .filter((l) => !l.startsWith('--'));
      if (out.length === 3) {
        const [commonDir, gitDir, toplevel] = await Promise.all(out.map((l) => this.real(path.resolve(real, l), ctx)));
        const ok = (p) => ctx.roots.some((r) => within(p, r));
        if (ok(commonDir) && ok(toplevel)) value = { commonDir, gitDir, toplevel };
      }
    } catch (e) {
      if (e.gitMissing) { // without git binary, do not cache as "not a repository"
        ctx.gitError = e.message;
        return null;
      }
      if (e.transient) return hit?.value ?? null; // timeout: previous result or null, without caching for 5 min
    }
    this.resolved.set(real, { at: ctx.now, value });
    return value;
  }

  // Repository state: local and remote branches, merged status, unpushed commits, and checkouts (main and worktree)
  // with uncommitted changes. Commands execute in main checkout or a known worktree if main checkout is missing.
  async readRepo(r, ctx) {
    r.base = r.main || [...r.tops].sort()[0];
    const git = (args) => this.git(r.base, args);
    const [headsOut, remotesOut, lastFetchAt, wts, mainHead] = await Promise.all([
      git(['for-each-ref', `--format=${HEAD_FORMAT}`, 'refs/heads']),
      git(['for-each-ref', '--format=%(refname)%00%(objectname)%00%(symref)', 'refs/remotes']),
      fetchTime(r.commonDir),
      worktreeFiles(r.commonDir),
      r.main ? readHeadFile(r.commonDir) : null,
    ]);
    const heads = parseHeads(headsOut);
    for (const h of heads.values()) if (h.worktree) h.worktree = await this.real(h.worktree, ctx);
    Object.assign(r, pickRemote(remotesOut, heads), { lastFetchAt });
    r.hasRemote = r.refs.size > 0;
    const mainRef = r.mainBranch ? `refs/remotes/${r.remote}/${r.mainBranch}` : null;
    const [mergedOut, unpushedOut] = await Promise.all([
      mainRef ? git(['for-each-ref', `--merged=${mainRef}`, '--format=%(refname)', 'refs/heads']) : '',
      r.hasRemote ? git(['rev-list', '--branches', '--not', '--remotes', '--']) : '',
    ]);
    r.merged = new Set(lines(mergedOut).filter((l) => l.startsWith('refs/heads/')).map((l) => l.slice(11)));
    r.unpushed = new Set(lines(unpushedOut));
    // Count unpushed commits only for branches whose tip is present in the rev-list set.
    r.counts = new Map();
    await Promise.all([...heads.values()].filter((h) => r.unpushed.has(h.sha)).map(async (h) => {
      try {
        r.counts.set(h.name, Number(await git(['rev-list', '--count', `refs/heads/${h.name}`, '--not', '--remotes', '--'])));
      } catch { r.counts.set(h.name, null); }
    }));
    r.serverMemo = new Map();
    r.ownWorkMemo = new Map();
    r.abbrev = heads.values().next().value?.short.length || 7;
    // Checkouts: main, worktrees from gitdir files (including detached HEAD), or falling back to %(worktreepath).
    const cos = new Map();
    const add = async (p, main, head) => {
      const real = await this.real(p, ctx);
      if (!cos.has(real)) cos.set(real, { path: real, main, head, sessions: [] });
    };
    if (r.main) await add(r.main, true, mainHead);
    for (const w of wts) await add(w.path, false, w.head);
    for (const h of heads.values()) if (h.worktree) await add(h.worktree, false, { branch: h.name, sha: null });
    r.checkouts = [...cos.values()].sort((a, b) => b.main - a.main || a.path.localeCompare(b.path));
    await Promise.all(r.checkouts.map(async (c) => {
      try { c.exists = (await fsp.stat(c.path)).isDirectory(); } catch { c.exists = false; }
      if (!c.exists) return;
      if (!ctx.roots.some((root) => within(c.path, root))) {
        c.error = 'poza dozwolonymi katalogami';
        return;
      }
      try { c.dirty = await this.dirty(c.path); } catch (e) { c.error = e.message; }
    }));
    r.heads = heads; // at the end: repository with heads is fully read
  }

  // Uncommitted changes in checkout: file count and latest modification timestamp (stat at most MAX_STAT paths;
  // for deleted files, stat their parent directory). Clean checkout: null.
  async dirty(dir) {
    const entries = parseStatusEntries(await this.git(dir, ['status', '--porcelain=v2', '-z']));
    const files = entries.map((e) => e.f);
    if (!files.length) return null;
    let last = 0;
    await Promise.all(files.slice(0, MAX_STAT).map(async (f) => {
      const p = path.join(dir, f);
      if (!within(p, dir)) return;
      let st = null;
      try { st = await fsp.lstat(p); } catch {
        try { st = await fsp.stat(path.dirname(p)); } catch { /* directory was also deleted */ }
      }
      if (st && st.mtimeMs > last) last = st.mtimeMs;
    }));
    return { files: files.length, lastChangeAt: last ? Math.round(last) : null, list: entries.slice(0, 40), more: Math.max(0, entries.length - 40) };
  }

  // Tip on server for this branch: equal or reachable from upstream (parsed "ahead" from %(upstream:track)),
  // or without upstream — from matching remote branch name (single rev-list --count when tips differ).
  onServer(r, h) {
    if (!r.serverMemo.has(h.name)) {
      r.serverMemo.set(h.name, (async () => {
        if (h.upstream && !h.gone && r.refs.has(h.upstream)) return h.ahead === 0;
        const same = `refs/remotes/${r.remote}/${h.name}`;
        if (!r.refs.has(same)) return false;
        if (r.refs.get(same) === h.sha) return true;
        if (r.unpushed.has(h.sha)) return false;
        return Number(await this.git(r.base, ['rev-list', '--count', h.sha, '--not', same, '--'])) === 0;
      })().catch(() => false));
    }
    return r.serverMemo.get(h.name);
  }

  // Whether branch contained in server main branch had its own commits (or exists on server under its name),
  // or was just freshly branched from master / fast-forwarded without a single commit of its own.
  hasOwnWork(r, name) {
    if (r.remoteNames?.has(name)) return Promise.resolve(true);
    if (!r.ownWorkMemo.has(name)) {
      r.ownWorkMemo.set(name, (async () => {
        try {
          const text = await fsp.readFile(path.join(r.commonDir, 'logs', 'refs', 'heads', name), 'utf8');
          for (const line of lines(text)) {
            const tab = line.indexOf('\t');
            const msg = tab >= 0 ? line.slice(tab + 1).trim() : '';
            if (/^(commit|cherry-pick|rebase)\b/i.test(msg)) return true;
            if (/^merge\b/i.test(msg) && !/Fast-forward/i.test(msg)) return true;
            if (r.remote && msg.includes(`${r.remote}/${name}`)) return true;
          }
          return false;
        } catch {
          return true; // reflog file missing — preserve existing behavior
        }
      })());
    }
    return r.ownWorkMemo.get(name);
  }

  // Branch state (contract: "Branch state" table). Precedence: missing, merged (or base when branched from master
  // without own commits), server, local-agreed, in-other-server-branch, unpushed — agreed local branch pushed to server
  // under its name becomes 'server'. Main branch (master) is never 'merged': matching server or behind is 'server'.
  async branchState(r, name, local) {
    const h = r.heads.get(name);
    if (!h) return { state: 'missing', unpushed: null };
    // No server at all: nowhere to push, so the branch is local by definition (no false "unpushed" alarm).
    if (!r.hasRemote) return { state: 'local-agreed', unpushed: null };
    const off = r.unpushed.has(h.sha);
    const unpushed = off ? r.counts.get(name) ?? null : 0;
    let state;
    if (r.merged.has(name) && name !== r.mainBranch) {
      if (await this.hasOwnWork(r, name)) state = 'merged';
      else state = local ? 'local-agreed' : 'base';
    } else if (await this.onServer(r, h)) state = 'server';
    else if (local) state = 'local-agreed';
    else state = off ? 'unpushed' : 'in-other-server-branch';
    return { state, unpushed };
  }

  // Detached HEAD: commit in server main branch, in another remote branch, or with unpushed commits.
  async detachedState(r, sha) {
    if (!r.hasRemote) return { state: 'unpushed', unpushed: null };
    try {
      const outside = async (...not) => Number(await this.git(r.base, ['rev-list', '--count', sha, '--not', ...not, '--']));
      if (r.mainBranch && (await outside(`refs/remotes/${r.remote}/${r.mainBranch}`)) === 0) return { state: 'merged', unpushed: 0 };
      const n = await outside('--remotes');
      return { state: n ? 'unpushed' : 'in-other-server-branch', unpushed: n };
    } catch { return { state: null, unpushed: null }; }
  }

  async checkoutView(r, c) {
    const branch = c.head?.branch ?? null;
    const detached = Boolean(c.head?.sha);
    const h = branch ? r.heads.get(branch) : null;
    const local = Boolean(branch && r.localNames.has(branch));
    const s = branch ? await this.branchState(r, branch, local)
      : detached ? await this.detachedState(r, c.head.sha) : { state: null, unpushed: null };
    const extCu = branch ? extractClickupFromText(branch) : null;
    const clickup = c.topic?.clickup || (extCu ? { ...extCu, status: null, label: null } : null);
    return {
      path: c.path, main: c.main, exists: c.exists,
      port: (c.topic?.wtPath === c.path && c.topic.port) || portFromName(c.path),
      portUp: null, portCheckedAt: null, // port state is stamped by get() (fresher than response cache)
      branch, detached,
      head: h ? h.short : detached ? c.head.sha.slice(0, r.abbrev) : null,
      state: s.state, ahead: h?.ahead ?? null, behind: h?.behind ?? null, unpushed: s.unpushed,
      // local: branch agreed in registry as local-only; onRemote: branch with this name exists on remote.
      local, onRemote: Boolean(branch && r.remoteNames?.has(branch)),
      dirty: c.dirty ?? null, topic: c.topic?.id ?? null, clickup, sessions: c.sessions, error: c.error ?? null,
    };
  }

  // Topic fields directly from registry (including topics that failed computation).
  topicBase(t) {
    const prod = t.projectName ? this.products.find((p) => p.name === t.projectName) : null;
    const root = t.r?.root || (t.wtExists ? t.wtPath : null);
    return {
      id: t.id, name: t.name, project: t.projectName || (root ? productFor(root, this.products).name : null),
      color: prod?.color || (root ? productFor(root, this.products).color : null),
      status: t.status, ...(t.statusRaw ? { statusRaw: t.statusRaw } : {}),
      archived: Boolean(t.archived), ...(t.archivedAt ? { archivedAt: t.archivedAt } : {}),
      goal: t.goal ?? null, clickup: t.clickup ?? null,
      next: t.next, who: t.who, waitingFor: t.waitingFor, stack: t.stack, note: t.note, materials: t.materials,
      startedAt: t.startedAt, changedAt: t.changedAt, lastActivityAt: maxOf([t.changedAt, t.startedAt]),
      repo: t.r?.root || t.repoPath || null, error: t.error,
      worktree: null, branches: [], sessions: [],
    };
  }

  async topicView(t, all, folders, ctx) {
    const view = this.topicBase(t);
    const r = t.r?.heads ? t.r : null;
    view.branches = await Promise.all(t.branches.map(async (b, order) => {
      const h = r?.heads.get(b.name) || null;
      const s = r ? await this.branchState(r, b.name, b.local) : { state: null, unpushed: null };
      return {
        name: b.name, order, local: b.local, note: b.note, exists: Boolean(h), tip: h?.short ?? null, at: h?.at ?? null,
        state: s.state, upstream: h?.upstreamShort ?? null, upstreamGone: Boolean(h?.gone), ahead: h?.ahead ?? null,
        behind: h?.behind ?? null, unpushed: s.unpushed, merged: s.state === 'merged', worktree: h?.worktree ?? null,
        onRemote: Boolean(r?.remoteNames?.has(b.name)),
      };
    }));
    // Topic checkouts: its dedicated worktree and checkouts where any of its branches is checked out.
    const names = new Set(t.branches.map((b) => b.name));
    const mine = all.filter(({ r: rr, c }) => c.exists && (c.path === t.wtPath || (rr === t.r && names.has(c.head?.branch))));
    const co = mine.find(({ c }) => c.path === t.wtPath)?.c || null;
    if (t.worktreePath || t.port) {
      view.worktree = {
        path: t.wtPath || null, port: t.port ?? (t.wtPath ? portFromName(t.wtPath) : null), portUp: null, portCheckedAt: null,
        exists: t.wtExists,
        branch: co?.view.branch ?? null, detached: co?.view.detached ?? false, head: co?.view.head ?? null, dirty: co?.view.dirty ?? null,
      };
    }
    const seen = new Map();
    for (const { c } of mine) for (const s of c.sessions) seen.set(s.id, s);
    // Non-git topic worktree (plain project folder): active sessions inside child folders.
    if (t.wtExists && !co) for (const f of folders.values()) if (f.path && within(f.path, t.wtPath)) for (const s of f.sessions) seen.set(s.id, s);
    view.sessions = [...seen.values()];
    // Auto-resume: session active in worktree/repo moves parked topic back to in-progress.
    if (t.status === 'odlozony' && view.sessions.some((s) => s && s.status !== 'dormant')) {
      view.status = 'w-pracy';
      t.status = 'w-pracy';
      this.mutateRegistry((data) => {
        const item = data.tematy.find((x) => x && String(x.id) === t.id);
        if (item && item.status === 'odlozony') {
          item.status = 'w-pracy';
          item.zmieniono = new Date().toISOString();
        }
      }).catch(() => {});
    }
    view.lastActivityAt = maxOf([t.changedAt, t.startedAt, ...view.branches.map((b) => b.at), ...mine.map(({ c }) => c.dirty?.lastChangeAt)]);

    const w = [];
    const add = (kind, severity, text, extra = {}) => w.push({ kind, severity, text, topic: t.id, repo: view.repo, path: null, ...extra });
    for (const { c } of mine) {
      if (c.dirty) add('uncommitted', 'warn', uncommittedText(c.dirty, ctx.now, c.path === t.wtPath ? null : path.basename(c.path)), { path: c.path });
    }
    for (const b of view.branches) {
      if (!r?.hasRemote) break;
      if (b.state === 'unpushed') {
        const n = b.unpushed ? count(b.unpushed, 'commit', 'commity', 'commitów') : 'commity';
        add('unpushed-unmarked', 'warn', `${shortName(b.name)}: ${n} poza serwerem — wypchnij albo oznacz jako lokalną`, { branch: b.name });
      }
      // Local-only agreement broken: branch with this name exists on server (e.g. "never push together").
      if (b.local && b.onRemote) add('local-pushed', 'warn', `${shortName(b.name)}: miała zostać tylko lokalnie, a jest na serwerze`, { branch: b.name });
    }
    // Stack: lowest branch not yet in main while a higher branch is already on server (both ignoring local-only and missing).
    if (r?.hasRemote && t.status !== 'zakonczony') {
      const low = view.branches.findIndex((b) => b.exists && !b.local && b.state !== 'merged');
      const high = low < 0 ? -1 : view.branches.findLastIndex((b, i) => i > low && !b.local && b.state === 'server');
      if (high > low) {
        const [hi, lo] = [view.branches[high], view.branches[low]];
        add('stack-order', 'info', `${shortName(hi.name)} na serwerze przed scaleniem ${shortName(lo.name)} do ${r.mainBranch || 'głównej gałęzi'} — scalać po kolei`, { branch: hi.name });
      }
    }
    if (t.status === 'w-pracy' && view.lastActivityAt != null && ctx.now - view.lastActivityAt > STALE_MS) {
      add('stale', 'warn', `bez ruchu od ${Math.floor((ctx.now - view.lastActivityAt) / DAY_MS)} dni`);
    }
    view.warnings = w;
    return view;
  }

  repoView(r) {
    return {
      root: r.root, commonDir: r.commonDir, mainBranch: r.mainBranch ?? null, remote: r.remote ?? null,
      lastFetchAt: r.lastFetchAt ?? null, branchCount: r.heads ? r.heads.size : null, error: r.error ?? null,
      checkouts: r.heads ? r.checkouts.map((c) => c.view) : [], orphans: r.orphans || [], silenced: r.silenced || [],
    };
  }

  // Atomic write to ~/.claude/stan-repo/tematy.json (in-process mutex queue + temp file + fsync + rename).
  mutateRegistry(fn) {
    const run = async () => {
      const dir = path.dirname(this.registryFile);
      await fsp.mkdir(dir, { recursive: true });
      let data = { wersja: 1, szkic: false, zaktualizowano: null, limitWPracy: DEFAULT_WIP, tematy: [] };
      let mode = 0o664;
      try {
        const st = await fsp.stat(this.registryFile);
        mode = st.mode & 0o777;
        const text = await fsp.readFile(this.registryFile, 'utf8');
        const parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) data = parsed;
      } catch (e) {
        if (e.code !== 'ENOENT') throw new Error(`Nie można wczytać rejestru tematów: ${e.message}`);
      }
      if (!Array.isArray(data.tematy)) data.tematy = [];
      const now = isoNow();
      await fn(data, now);
      data.zaktualizowano = now;
      const tmp = path.join(dir, `.tematy-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.tmp`);
      const fh = await fsp.open(tmp, 'w', mode);
      try {
        await fh.writeFile(`${JSON.stringify(data, null, 2)}\n`, 'utf8');
        await fh.sync();
      } finally {
        await fh.close();
      }
      await fsp.rename(tmp, this.registryFile);
      this.cache = null;
      this.cacheAt = 0;
    };
    this.writeChain = (this.writeChain || Promise.resolve()).then(run, run);
    return this.writeChain;
  }

  // Side panel actions: topic updates (goal, ClickUp, status, handover to merge, close)
  // and closing/cleaning physical worktrees while recording state for posterity.
  async act(body) {
    if (!body || typeof body !== 'object') throw new Error('Nieprawidłowe żądanie');
    const action = String(body.action || '');
    if (action === 'update-topic' || action === 'handover-merge' || action === 'close-topic') {
      const id = str(body.id, 80);
      if (!id) throw new Error('Brak identyfikatora tematu');
      await this.mutateRegistry((data, now) => {
        const t = data.tematy.find((x) => x && String(x.id) === id);
        if (!t) throw new Error(`Nie znaleziono tematu „${id}” w rejestrze`);
        const applyClickup = (cuInput, cuStatus, cuLabel) => {
          const prev = t.clickup && typeof t.clickup === 'object' ? { ...t.clickup } : {};
          if (typeof cuInput === 'string') {
            const raw = cuInput.trim();
            if (!raw && !cuStatus) {
              delete t.clickup;
              return;
            }
            if (raw) {
              const ext = extractClickupFromText(raw);
              if (ext) {
                prev.id = ext.id;
                prev.adres = ext.url;
              } else if (/^[a-zA-Z0-9]{5,20}$/.test(raw)) {
                prev.id = `CU-${raw}`;
                prev.adres = `https://app.clickup.com/t/${raw}`;
              } else if (/^https?:\/\/\S+$/i.test(raw)) {
                prev.adres = raw.slice(0, 500);
              } else {
                prev.id = str(raw, 40);
              }
            }
          }
          if (cuStatus !== undefined) prev.status = str(cuStatus, 60);
          if (cuLabel !== undefined) prev.nazwa = str(cuLabel, 120);
          if (prev.id || prev.adres || prev.status) t.clickup = prev;
          else delete t.clickup;
        };
        const appendNote = (txt) => {
          const piece = str(txt, 400);
          if (!piece) return;
          const stamp = `[${now.slice(0, 10)}] ${piece}`;
          t.notatka = t.notatka ? `${String(t.notatka).trim()}\n${stamp}` : stamp;
        };
        if (action === 'handover-merge') {
          const who = str(body.who, 60) || this.defaultReviewer || 'reviewer';
          t.status = 'czeka-na-kogos';
          t.ktoRobi = who;
          t.czekaNa = str(body.waitingFor, 200) || `${who}: wydanie do mastera (merge)`;
          t.nastepnyKrok = str(body.next, 300) || `${who} wydaje gałąź do mastera; po Twojej stronie nic.`;
          if (body.clickupInput !== undefined || body.clickupStatus !== undefined) {
            applyClickup(body.clickupInput ?? '', body.clickupStatus || 'do merge', body.clickupLabel);
          } else if (t.clickup && typeof t.clickup === 'object') {
            t.clickup.status = 'do merge';
          }
          if (body.note) appendNote(body.note);
        } else if (action === 'close-topic') {
          t.status = 'zakonczony';
          t.czekaNa = null;
          t.nastepnyKrok = null;
          if (body.clickupInput !== undefined || body.clickupStatus !== undefined) {
            applyClickup(body.clickupInput ?? '', body.clickupStatus || 'zamknięty', body.clickupLabel);
          } else if (t.clickup && typeof t.clickup === 'object') {
            t.clickup.status = 'zamknięty';
          }
          appendNote(body.note ? `Zamknięto temat: ${body.note}` : 'Temat zamknięty i zarchiwizowany.');
        } else {
          if ('status' in body) {
            const st = normStatus(body.status);
            if (!st) throw new Error('Nieznany status tematu');
            t.status = st;
          }
          if ('cel' in body || 'goal' in body) t.cel = str(body.cel ?? body.goal, 400);
          if ('nastepnyKrok' in body || 'next' in body) t.nastepnyKrok = str(body.nastepnyKrok ?? body.next, 300);
          if ('ktoRobi' in body || 'who' in body) t.ktoRobi = str(body.ktoRobi ?? body.who, 60);
          if ('czekaNa' in body || 'waitingFor' in body) t.czekaNa = str(body.czekaNa ?? body.waitingFor, 200);
          if ('projekt' in body || 'project' in body) t.projekt = str(body.projekt ?? body.project, 80);
          if ('notatka' in body || 'note' in body) t.notatka = str(body.notatka ?? body.note, 1000);
          if (body.appendNote) appendNote(body.appendNote);
          if ('clickupInput' in body || 'clickupStatus' in body || 'clickupLabel' in body) {
            applyClickup(body.clickupInput, body.clickupStatus, body.clickupLabel);
          } else if ('clickup' in body) {
            if (!body.clickup) delete t.clickup;
            else if (typeof body.clickup === 'object') {
              applyClickup(body.clickup.adres || body.clickup.url || body.clickup.id || '', body.clickup.status, body.clickup.nazwa || body.clickup.label);
            }
          }
        }
        t.zmieniono = now;
      });
      return { ok: true, topics: await this.get() };
    }

    // Folder (worktree) without topic -> new topic or attach to an existing one (rule: every worktree has a topic).
    if (action === 'create-topic' || action === 'attach-folder') {
      const wtPath = pathStr(body.worktree);
      if (wtPath && !path.isAbsolute(wtPath)) throw new Error('Podaj pełną ścieżkę katalogu');
      const branch = str(body.branch, 200);
      const linkFolder = (t) => {
        if (wtPath) t.worktree = wtPath;
        if (body.repo && pathStr(body.repo)) t.repo = pathStr(body.repo);
        if ('port' in body && Number.isInteger(Number(body.port)) && Number(body.port) > 0) t.port = Number(body.port);
        if (branch) {
          t.galezie = Array.isArray(t.galezie) ? t.galezie : [];
          if (!t.galezie.some((g) => (typeof g === 'string' ? g : g?.nazwa) === branch)) t.galezie.push({ nazwa: branch });
        }
      };
      let createdId = null;
      await this.mutateRegistry((data, now) => {
        if (action === 'attach-folder') {
          const id = str(body.id, 80);
          const t = data.tematy.find((x) => x && String(x.id) === id);
          if (!t) throw new Error(`Nie znaleziono tematu „${id}” w rejestrze`);
          linkFolder(t);
          t.zmieniono = now;
          return;
        }
        const name = str(body.name, 200);
        if (!name) throw new Error('Podaj nazwę tematu');
        const base = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[łŁ]/g, 'l').toLowerCase()
          .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'temat';
        let id = base;
        for (let i = 2; data.tematy.some((x) => x && String(x.id) === id); i++) id = `${base}-${i}`;
        const status = ['w-pracy', 'czeka-na-ciebie', 'czeka-na-kogos', 'odlozony'].includes(body.status) ? body.status : 'odlozony';
        const t = {
          id, nazwa: name, projekt: str(body.project, 80) || null, status, galezie: [], worktree: null, port: null,
          stoiNa: null, nastepnyKrok: str(body.next, 400) || null, ktoRobi: 'ty', czekaNa: null, materialy: [],
          notatka: null, od: now.slice(0, 10), zmieniono: now,
        };
        linkFolder(t);
        data.tematy.push(t);
        createdId = id;
      });
      this.resolved?.clear?.();
      this.cache = null;
      this.cacheAt = 0;
      return { ok: true, id: createdId, topics: await this.get() };
    }

    // Silence (or un-silence) a branch without topic: it stays in Git, only the warning disappears.
    if (action === 'silence-branch') {
      const repo = pathStr(body.repo);
      const names = (Array.isArray(body.branches) ? body.branches : [body.branch]).map((b) => str(b, 200)).filter(Boolean);
      if (!repo || !names.length) throw new Error('Brak repozytorium albo gałęzi');
      await this.mutateRegistry((data, now) => {
        const list = Array.isArray(data.wyciszoneGalezie) ? data.wyciszoneGalezie : [];
        const same = (x, n) => x && x.repo === repo && x.galaz === n;
        if (body.unsilence) data.wyciszoneGalezie = list.filter((x) => !names.some((n) => same(x, n)));
        else {
          for (const n of names) if (!list.some((x) => same(x, n))) list.push({ repo, galaz: n, od: now.slice(0, 10), notatka: str(body.note, 300) || null });
          data.wyciszoneGalezie = list;
        }
      });
      this.cache = null;
      this.cacheAt = 0;
      return { ok: true, topics: await this.get() };
    }

    if (action === 'archive-topic') {
      const id = str(body.id, 80);
      if (!id) throw new Error('Brak identyfikatora tematu');
      await this.mutateRegistry((data, now) => {
        const t = data.tematy.find((x) => x && String(x.id) === id);
        if (!t) throw new Error(`Nie znaleziono tematu „${id}” w rejestrze`);
        t.zarchiwizowany = true;
        t.zarchiwizowano = now;
        t.zmieniono = now;
      });
      return { ok: true, topics: await this.get() };
    }

    if (action === 'unarchive-topic') {
      const id = str(body.id, 80);
      if (!id) throw new Error('Brak identyfikatora tematu');
      await this.mutateRegistry((data, now) => {
        const t = data.tematy.find((x) => x && String(x.id) === id);
        if (!t) throw new Error(`Nie znaleziono tematu „${id}” w rejestrze`);
        delete t.zarchiwizowany;
        delete t.zarchiwizowano;
        t.zmieniono = now;
      });
      return { ok: true, topics: await this.get() };
    }

    if (action === 'archive-all-closed') {
      let count = 0;
      await this.mutateRegistry((data, now) => {
        for (const t of data.tematy) {
          if (t && t.status === 'zakonczony' && !t.zarchiwizowany) {
            t.zarchiwizowany = true;
            t.zarchiwizowano = now;
            t.zmieniono = now;
            count++;
          }
        }
      });
      return { ok: true, count, topics: await this.get() };
    }

    if (action === 'delete-topic') {
      const id = str(body.id, 80);
      if (!id) throw new Error('Brak identyfikatora tematu');
      let wtToClean = null;
      await this.mutateRegistry((data) => {
        const idx = data.tematy.findIndex((x) => x && String(x.id) === id);
        if (idx === -1) throw new Error(`Nie znaleziono tematu „${id}” w rejestrze`);
        const t = data.tematy[idx];
        if (body.deleteWorktree && t.worktree) wtToClean = t.worktree;
        data.tematy.splice(idx, 1);
      });
      if (wtToClean) {
        try {
          await this.act({ action: 'close-worktree', path: wtToClean, force: true, closeTopic: false });
        } catch { /* ignore error during worktree cleanup */ }
      }
      return { ok: true, topics: await this.get() };
    }

    // Main checkout standing on a branch that is already in the remote main branch: the directory cannot be removed,
    // so "closing" means going back to the main branch (updated from the server), deleting the merged local branch
    // and closing its topic. Refuses on uncommitted changes and when the branch is not fully in the main branch.
    if (action === 'finish-main-branch') {
      const dir = pathStr(body.path);
      if (!dir || !path.isAbsolute(dir)) throw new Error('Podaj pełną ścieżkę katalogu repozytorium');
      const ctx = { now: Date.now(), roots: await this.roots(), real: new Map(), dirs: new Map(), gitError: null };
      const loc = await this.locate(dir, ctx);
      if (!loc?.repo) throw new Error(`Katalog nie jest repozytorium Git: ${dir}`);
      if (loc.repo.gitDir !== loc.repo.commonDir) throw new Error('To jest worktree, nie główny katalog: użyj „Posprzątaj worktree”');
      const real = loc.real;
      const g = (args, ms) => this.git(real, args, ms);
      const dirty = await this.dirty(real);
      if (dirty?.files) throw new Error(`Są niezatwierdzone zmiany (${count(dirty.files, 'plik', 'pliki', 'plików')}). Zacommituj je albo odrzuć, zanim zmienisz gałąź.`);
      let branch = null;
      try { branch = (await g(['symbolic-ref', '--quiet', '--short', 'HEAD'])).trim() || null; } catch { /* detached HEAD */ }
      if (!branch) throw new Error('Katalog nie stoi na żadnej gałęzi (odłączony HEAD)');
      const heads = parseHeads(await g(['for-each-ref', `--format=${HEAD_FORMAT}`, 'refs/heads']));
      const { remote, mainBranch } = pickRemote(await g(['for-each-ref', '--format=%(refname)%00%(objectname)%00%(symref)', 'refs/remotes']), heads);
      if (!remote || !mainBranch) throw new Error('Nie znalazłem gałęzi głównej na serwerze (origin/master ani origin/main)');
      if (branch === mainBranch) throw new Error(`Katalog już stoi na ${mainBranch}`);
      const mainRef = `refs/remotes/${remote}/${mainBranch}`;
      // Fresh state of the main branch from the server; offline we work on what we already have.
      try { await execCmd(this.gitBin, ['-C', real, 'fetch', '--quiet', remote, mainBranch], 30_000, gitEnv()); } catch { /* offline */ }
      try {
        await execCmd(this.gitBin, ['-C', real, 'merge-base', '--is-ancestor', 'HEAD', mainRef], 10_000, gitEnv());
      } catch {
        throw new Error(`Gałąź ${branch} ma commity, których nie ma w ${remote}/${mainBranch}. Nie zamykam, żeby nic nie zginęło.`);
      }
      const done = [];
      const hasLocalMain = heads.has(mainBranch);
      await execCmd(this.gitBin, ['-C', real, 'switch', ...(hasLocalMain ? [mainBranch] : ['-c', mainBranch, '--track', `${remote}/${mainBranch}`])], 20_000, gitEnv());
      done.push(`przełączono na ${mainBranch}`);
      if (hasLocalMain) {
        try {
          await execCmd(this.gitBin, ['-C', real, 'merge', '--ff-only', '--quiet', mainRef], 20_000, gitEnv());
          done.push(`pobrano najnowszy ${remote}/${mainBranch}`);
        } catch {
          done.push(`lokalny ${mainBranch} ma własne commity, więc nie aktualizowałem go z serwera`);
        }
      }
      let deleted = false;
      try {
        await execCmd(this.gitBin, ['-C', real, 'branch', '-d', branch], 10_000, gitEnv());
        deleted = true;
        done.push(`usunięto lokalną gałąź ${branch}`);
      } catch {
        done.push(`gałąź ${branch} została (git nie pozwolił jej usunąć)`);
      }
      const headSha = (await g(['rev-parse', '--short', 'HEAD'])).trim();
      await this.mutateRegistry((data, now) => {
        const topicId = str(body.topicId, 80);
        let t = topicId ? data.tematy.find((x) => x && String(x.id) === topicId) : null;
        t ||= data.tematy.find((x) => x && x.status !== 'zakonczony' && Array.isArray(x.galezie)
          && x.galezie.some((b) => (typeof b === 'string' ? b : b?.nazwa) === branch));
        if (!t) return;
        const summary = `Gałąź ${branch} jest w ${mainBranch}; główny katalog wrócił na ${mainBranch} (${headSha})${deleted ? ', lokalna gałąź usunięta' : ''} dnia ${now.slice(0, 10)}${body.note ? ` — ${str(body.note, 300)}` : ''}.`;
        t.notatka = t.notatka ? `${String(t.notatka).trim()}\n${summary}` : summary;
        if (body.closeTopic !== false) {
          t.status = 'zakonczony';
          t.czekaNa = null;
          t.nastepnyKrok = null;
          if (t.clickup && typeof t.clickup === 'object') t.clickup.status = 'w masterze / zamknięty';
        }
        t.zmieniono = now;
      });
      this.resolved.clear();
      this.cache = null;
      this.cacheAt = 0;
      return { ok: true, info: done.join('; '), topics: await this.get() };
    }

    if (action === 'close-worktree') {
      const wtPath = pathStr(body.path);
      if (!wtPath || !path.isAbsolute(wtPath)) throw new Error('Podaj pełną ścieżkę katalogu worktree');
      const force = Boolean(body.force);
      const ctx = { now: Date.now(), roots: await this.roots(), real: new Map(), dirs: new Map(), gitError: null };
      const loc = await this.locate(wtPath, ctx);
      if (!loc?.repo) throw new Error(`Katalog nie jest repozytorium ani worktree Git: ${wtPath}`);
      if (loc.repo.gitDir === loc.repo.commonDir) {
        throw new Error('To jest główny katalog repozytorium — można usuwać tylko dodatkowe katalogi worktree');
      }
      const realPath = loc.real;
      const dirty = await this.dirty(realPath);
      if (dirty?.files && !force) {
        throw new Error(`W worktree ${path.basename(realPath)} są niezatwierdzone zmiany (${count(dirty.files, 'plik', 'pliki', 'plików')}). Zacommituj lub odrzuć zmiany przed usunięciem (albo użyj opcji wymuszenia).`);
      }
      const headSha = (await this.git(realPath, ['rev-parse', '--short', 'HEAD'])).trim();
      let branch = null;
      try {
        branch = (await this.git(realPath, ['symbolic-ref', '--quiet', '--short', 'HEAD'])).trim() || null;
      } catch { /* detached HEAD */ }
      const remotes = (await this.git(realPath, ['for-each-ref', '--format=%(refname)', 'refs/remotes'])).trim();
      if (remotes && !force) {
        const unpushed = Number((await this.git(realPath, ['rev-list', '--count', 'HEAD', '--not', '--remotes', '--'])).trim());
        if (unpushed > 0) {
          throw new Error(`W worktree ${path.basename(realPath)} są lokalne commity (${unpushed}), których nie ma na serwerze. Wypchnij je przed usunięciem (albo użyj opcji wymuszenia).`);
        }
      }
      const mainDir = path.dirname(loc.repo.commonDir);
      let cleanedByScript = false;
      if (this.worktreeCleanupCmd) {
        const parts = this.worktreeCleanupCmd.trim().split(/\s+/).filter(Boolean);
        if (parts.length) {
          const bin = parts[0].startsWith('~/') ? path.join(os.homedir(), parts[0].slice(2)) : parts[0];
          const rawArgs = parts.slice(1);
          const hasPlaceholder = rawArgs.some((a) => a.includes('{path}'));
          const args = hasPlaceholder ? rawArgs.map((a) => a.replaceAll('{path}', realPath)) : [...rawArgs, realPath];
          try {
            await fsp.access(bin, 0o1);
            await execCmd(bin, args, 60_000);
            cleanedByScript = true;
          } catch (e) {
            if (cleanedByScript && !force) throw e;
            /* if cleanup script file does not exist, fall back to standard git worktree remove */
          }
        }
      }
      let stillExists = true;
      try {
        await fsp.access(realPath);
      } catch {
        stillExists = false;
      }
      if (stillExists) {
        const removeArgs = ['-C', mainDir, 'worktree', 'remove'];
        if (force) removeArgs.push('--force');
        removeArgs.push(realPath);
        try {
          await execCmd(this.gitBin, removeArgs, 20_000, gitEnv());
        } catch (e) {
          if (!force) throw e;
        }
      }
      if (force) {
        try {
          await fsp.rm(realPath, { recursive: true, force: true });
        } catch { /* ignore */ }
      }
      // Always prune worktrees so git metadata is clean
      try {
        await execCmd(this.gitBin, ['-C', mainDir, 'worktree', 'prune'], 10_000, gitEnv());
      } catch { /* ignore */ }
      // Record state for posterity in topics registry:
      await this.mutateRegistry((data, now) => {
        const topicId = str(body.topicId, 80);
        let t = topicId ? data.tematy.find((x) => x && String(x.id) === topicId) : null;
        t ||= data.tematy.find((x) => x && (x.worktree === realPath || x.worktree === wtPath));
        if (!t && branch) {
          t = data.tematy.find((x) => x && x.status !== 'zakonczony' && Array.isArray(x.galezie) && x.galezie.some((g) => (typeof g === 'string' ? g : g?.nazwa) === branch));
        }
        const summary = `Posprzątano worktree ${path.basename(realPath)} (${branch ? `${branch} @ ` : ''}${headSha}) dnia ${now.slice(0, 10)}${body.note ? ` — ${str(body.note, 300)}` : ''}.`;
        if (t) {
          t.notatka = t.notatka ? `${String(t.notatka).trim()}\n${summary}` : summary;
          if (t.worktree === realPath || t.worktree === wtPath) {
            t.worktree = null;
            t.port = null;
          }
          if (body.closeTopic !== false) {
            t.status = 'zakonczony';
            t.czekaNa = null;
            t.nastepnyKrok = null;
            if (t.clickup && typeof t.clickup === 'object') t.clickup.status = 'w masterze / zamknięty';
          }
          t.zmieniono = now;
        } else {
          const baseSlug = (branch ? shortName(branch) : path.basename(realPath)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'worktree';
          let newId = baseSlug;
          for (let k = 2; data.tematy.some((x) => x?.id === newId); k++) newId = `${baseSlug}-${k}`;
          const prod = productFor(mainDir, this.products);
          const cu = extractClickupFromText(branch || realPath);
          data.tematy.push({
            id: newId,
            nazwa: branch ? shortName(branch) : path.basename(realPath),
            projekt: prod?.name || path.basename(mainDir),
            repo: mainDir,
            status: 'zakonczony',
            cel: body.note ? str(body.note, 300) : null,
             ...(cu ? { clickup: { id: cu.id, adres: cu.url, status: 'w masterze / zamknięty' } } : {}),
            galezie: branch ? [{ nazwa: branch }] : [],
            worktree: null,
            port: null,
            stoiNa: null,
            nastepnyKrok: null,
            ktoRobi: 'ty',
            czekaNa: null,
            materialy: [],
            notatka: summary,
            od: now.slice(0, 10),
            zmieniono: now,
          });
        }
      });
      this.resolved.delete(realPath);
      this.portMemo = null;
      return { ok: true, topics: await this.get() };
    }

    throw new Error(`Nieznana akcja: ${clip(action, 40)}`);
  }
}

function isoNow(ms = Date.now()) {
  const d = new Date(ms);
  const pad = (n) => String(Math.abs(n)).padStart(2, '0');
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${sign}${pad(Math.trunc(off / 60))}:${pad(off % 60)}`;
}

function execCmd(bin, args, timeout = 15_000, env = process.env) {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { env, timeout, maxBuffer: 4 << 20, encoding: 'utf8', windowsHide: true }, (err, stdout, stderr) => {
      if (err) {
        const msg = String(stderr || stdout || err.message || '').split('\n').map((l) => l.trim()).filter(Boolean).pop() || err.message;
        reject(new Error(clip(msg, 240)));
      } else resolve(stdout);
    });
  });
}

// createTopics({ claudeDir, products, config, getSnapshot }) -> { get(), act() }: get() returns /api/topics response
// from cache (CACHE_MS) or recalculates it — one computation at a time, shared across concurrent requests — and always
// stamps fresh port state (at most PORT_MS old). gitBin (default "git") and portCheck ('proc' | 'connect',
// default config.topics.portCheck, or auto-detected by OS) are overridden only in tests.
export function createTopics(opts) {
  const topics = new Topics(opts);
  return { get: () => topics.get(), act: (body) => topics.act(body) };
}

export const _test = { parseStatus, portFromName, plural, whenText, normStatus, jsonError, parseProcNet, checkPorts, extractClickupFromText, normClickup };
