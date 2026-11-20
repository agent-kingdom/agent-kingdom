#!/usr/bin/env node
// Malowanie arkuszy części lalek przez Replicate, w stylu malowanych Aten.
// Wejście: wynik bake (sheet-<i>.png + layout.json), wyjście: sheet-<i>-p.png obok.
// Uruchomienie: node tools/rig/paint/paint.mjs <skin> <bakeDir> [--only i,j] [--until HH:MM] [--wait-until HH:MM] [--skip-existing]
// Token: REPLICATE_API_TOKEN, albo plik replicate.token / replicate.path (ścieżka do pliku z tokenem)
// w PAINT_TOKEN_DIR lub dwa katalogi nad bakeDir. Bez tokenu (do --wait-until) albo gdy API zawodzi: shade.py.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const API = process.env.REPLICATE_API_BASE || 'https://api.replicate.com/v1'; // podmiana tylko do testów
const MODELS = ['google/nano-banana-pro', 'google/nano-banana', 'black-forest-labs/flux-kontext-pro'];
const CONC = 8, RETRIES = 2, TIMEOUT = 120e3, DATA_MAX = 200 * 1024;
const REF_SRC = path.join(ROOT, 'public/themes/ateny/sprites/walk_0.webp');

// --- argumenty
const argv = process.argv.slice(2);
const opt = (name) => { const k = argv.indexOf(name); return k >= 0 ? argv[k + 1] : null; };
const pos = argv.filter((a, k) => !a.startsWith('--') && !['--only', '--until', '--wait-until'].includes(argv[k - 1]));
const [SKIN, BAKE_ARG] = pos;
if (!SKIN || !BAKE_ARG) {
  console.error('użycie: node tools/rig/paint/paint.mjs <skin> <bakeDir> [--only i,j] [--until HH:MM] [--wait-until HH:MM] [--skip-existing]');
  process.exit(2);
}
const BAKE = path.resolve(BAKE_ARG);
const ONLY = opt('--only') ? opt('--only').split(',').map((s) => +s.trim()).filter((n) => Number.isFinite(n)) : null;
const SKIP = argv.includes('--skip-existing');
const at = (hhmm) => { // dzisiejsza godzina HH:MM -> ms
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(); d.setHours(h, m || 0, 0, 0);
  return d.getTime();
};
const UNTIL = at(opt('--until'));                  // po tej godzinie już bez API, reszta lokalnie
const WAIT_UNTIL = at(opt('--wait-until') || '13:40'); // do kiedy czekać na token

const T0 = Date.now();
const sec = (t) => ((Date.now() - t) / 1000).toFixed(1);
const log = (s) => console.log(`[paint ${SKIN} +${sec(T0)}s] ${s}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- prompt
const PROMPTS = JSON.parse(fs.readFileSync(path.join(HERE, 'prompts.json'), 'utf8'));
if (!PROMPTS[SKIN]) { console.error(`brak promptu dla skórki ${SKIN} w prompts.json`); process.exit(2); }
const PROMPT = `${PROMPTS.core} ${PROMPTS[SKIN]}`;
// model z jednym obrazem nie dostaje wzorca stylu
const single = (p) => p.replace('Image 1 is', 'The image is')
  .replace('as the character in image 2', 'as a high-end hand-painted game character illustration');

// --- arkusze
function sheetIds() {
  let ids = [];
  try {
    ids = JSON.parse(fs.readFileSync(path.join(BAKE, 'layout.json'), 'utf8')).sheets.map((s) => s.i);
  } catch {
    ids = fs.readdirSync(BAKE).map((f) => /^sheet-(\d+)\.png$/.exec(f)).filter(Boolean).map((m) => +m[1]);
  }
  ids = ids.filter((i) => fs.existsSync(path.join(BAKE, `sheet-${i}.png`))).sort((a, b) => a - b);
  if (ONLY) ids = ids.filter((i) => ONLY.includes(i));
  if (SKIP) ids = ids.filter((i) => !fs.existsSync(path.join(BAKE, `sheet-${i}-p.png`)));
  return ids;
}

// --- token (nigdy nie wypisywany)
function pickToken(txt) {
  // plik env: REPLICATE_API_TOKEN albo inna zmienna REPLICATE_* (np. REPLICATE_API_KEY_RC_AGENTS_TEAM)
  const a = /REPLICATE_API_TOKEN\s*[=:]\s*["']?([^\s"']+)/.exec(txt) || /^\s*(?:export\s+)?REPLICATE[A-Z0-9_]*\s*[=:]\s*["']?(r8_[^\s"']+)/m.exec(txt);
  if (a) return a[1];
  const b = /\br8_[A-Za-z0-9]{10,}\b/.exec(txt);
  if (b) return b[0];
  return txt.trim().split(/\s+/)[0] || null;
}
function readToken() {
  if (process.env.REPLICATE_API_TOKEN && process.env.REPLICATE_API_TOKEN.trim()) return process.env.REPLICATE_API_TOKEN.trim();
  const dirs = [process.env.PAINT_TOKEN_DIR, path.resolve(BAKE, '..', '..'), path.resolve(BAKE, '..')].filter(Boolean);
  for (const dir of dirs) {
    try { const t = fs.readFileSync(path.join(dir, 'replicate.token'), 'utf8').trim(); if (t) return pickToken(t); } catch { /* brak */ }
    try {
      const p = fs.readFileSync(path.join(dir, 'replicate.path'), 'utf8').trim();
      if (p) { const t = fs.readFileSync(p, 'utf8'); if (t.trim()) return pickToken(t); }
    } catch { /* brak */ }
  }
  return null;
}
async function waitToken() {
  for (;;) {
    const t = readToken();
    if (t) return t;
    if (Date.now() >= WAIT_UNTIL) return null;
    log('brak tokenu Replicate, czekam 15 s');
    await sleep(15e3);
  }
}

// --- Replicate HTTP
let TOKEN = null;
async function api(method, url, body, extra = {}) {
  const form = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers = { Authorization: `Bearer ${TOKEN}`, ...(body && !form ? { 'Content-Type': 'application/json' } : {}), ...(extra.headers || {}) };
  const res = await fetch(url.startsWith('http') ? url : API + url, {
    method, headers, body: form ? body : body ? JSON.stringify(body) : undefined, signal: extra.signal,
  });
  const txt = await res.text();
  let json = null;
  try { json = JSON.parse(txt); } catch { /* nie JSON */ }
  if (!res.ok) {
    const e = new Error(`${method} ${url.replace(API, '')} -> ${res.status} ${txt.slice(0, 240).replace(/\s+/g, ' ')}`);
    e.status = res.status;
    e.retryAfter = +(res.headers.get('retry-after') || 0);
    throw e;
  }
  return json;
}

const schemas = new Map();
function schema(model) {
  if (!schemas.has(model)) {
    schemas.set(model, api('GET', `/models/${model}`).then((m) => {
      const all = m?.latest_version?.openapi_schema?.components?.schemas || {};
      return { all, input: all.Input?.properties || {} };
    }).catch((e) => { schemas.delete(model); throw e; })); // chwilowy błąd: następny arkusz spróbuje znowu
  }
  return schemas.get(model);
}
function enumOf(sch, prop) {
  const p = sch.input[prop];
  if (!p) return null;
  if (p.enum) return p.enum;
  const ref = p.$ref || (p.allOf || p.anyOf || []).find((x) => x.$ref)?.$ref;
  return ref ? sch.all[ref.split('/').pop()]?.enum || null : null;
}
function aspectOf(file) { // szer./wys. z nagłówka PNG (IHDR)
  try { const b = fs.readFileSync(file).subarray(16, 24); return b.readUInt32BE(0) / b.readUInt32BE(4); } catch { return 1; }
}
function pickRatio(list, asp) { // jawna proporcja arkusza: match_input_image bierze proporcję wzorca stylu
  let best = null, err = Infinity;
  for (const r of list) {
    const m = /^(\d+):(\d+)$/.exec(r);
    if (!m) continue;
    const e = Math.abs(Math.log((+m[1] / +m[2]) / asp));
    if (e < err) { err = e; best = r; }
  }
  return best || (list.includes('match_input_image') ? 'match_input_image' : null);
}
function buildInput(sch, sheetUrl, refUrl, asp = 1) {
  const P = sch.input, inp = {};
  let two = true;
  if (P.image_input) inp.image_input = [sheetUrl, refUrl];
  else if (P.input_images) inp.input_images = [sheetUrl, refUrl];
  else if (P.input_image) { inp.input_image = sheetUrl; two = false; }
  else if (P.image) { inp.image = sheetUrl; two = false; }
  else throw new Error('schemat bez pola obrazu');
  inp.prompt = two ? PROMPT : single(PROMPT);
  const ar = enumOf(sch, 'aspect_ratio');
  const ratio = ar && pickRatio(ar, asp);
  if (ratio) inp.aspect_ratio = ratio;
  const res = enumOf(sch, 'resolution');
  if (res && res.includes('2K')) inp.resolution = '2K';
  const of = enumOf(sch, 'output_format');
  if (of && of.includes('png')) inp.output_format = 'png';
  const sf = enumOf(sch, 'safety_filter_level');
  if (sf && sf.includes('block_only_high')) inp.safety_filter_level = 'block_only_high';
  return inp;
}

async function asUrl(file) {
  const buf = fs.readFileSync(file);
  const data = `data:image/png;base64,${buf.toString('base64')}`;
  if (buf.length <= DATA_MAX) return data;
  try {
    const fd = new FormData();
    fd.append('content', new Blob([buf], { type: 'image/png' }), path.basename(file));
    const r = await api('POST', '/files', fd, { signal: AbortSignal.timeout(60e3) });
    if (r?.urls?.get) return r.urls.get;
  } catch (e) { log(`upload ${path.basename(file)} nieudany, wysyłam data URI: ${e.message}`); }
  return data;
}

async function predict(model, input, limitMs) {
  const t0 = Date.now();
  let p = await api('POST', `/models/${model}/predictions`, { input },
    { headers: { Prefer: 'wait=60' }, signal: AbortSignal.timeout(limitMs) });
  while (!['succeeded', 'failed', 'canceled'].includes(p.status)) {
    if (Date.now() - t0 > limitMs) {
      try { await api('POST', p.urls.cancel); } catch { /* trudno */ }
      throw new Error(`timeout ${Math.round(limitMs / 1000)} s`);
    }
    await sleep(2000);
    p = await api('GET', p.urls.get, null, { signal: AbortSignal.timeout(30e3) });
  }
  if (p.status !== 'succeeded') throw new Error(`${p.status}: ${String(p.error || '').slice(0, 200)}`);
  const out = Array.isArray(p.output) ? p.output[0] : p.output;
  if (typeof out !== 'string') throw new Error('brak obrazu w output');
  return out;
}

function toPng(file) { // wynik jpg/webp -> png pod tą samą nazwą
  const r = spawnSync('python3', ['-I', '-c',
    'import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]); im.load(); im.convert("RGBA" if "A" in im.mode else "RGB").save(sys.argv[1], "PNG")',
    file], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`konwersja do PNG: ${r.stderr.slice(0, 200)}`);
}
async function download(url, dst) {
  const res = await fetch(url, { headers: url.startsWith(API) ? { Authorization: `Bearer ${TOKEN}` } : {}, signal: AbortSignal.timeout(90e3) });
  if (!res.ok) throw new Error(`pobranie wyniku -> ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const tmp = `${dst}.part`;
  fs.writeFileSync(tmp, buf);
  if (!buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) toPng(tmp);
  fs.renameSync(tmp, dst);
}

let refPromise = null;
function refUrl() { // wzorzec stylu: chodzący Ateńczyk, PNG na białym tle
  if (!refPromise) {
    refPromise = (async () => {
      const png = path.join(BAKE, '_style-ref.png');
      const r = spawnSync('python3', ['-I', '-c',
        'import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("RGBA")\nim.thumbnail((1024,1024))\nbg=Image.new("RGBA",im.size,(255,255,255,255)); bg.alpha_composite(im); bg.convert("RGB").save(sys.argv[2],"PNG")',
        REF_SRC, png], { encoding: 'utf8' });
      if (r.status !== 0) { log(`wzorzec PNG nieudany, wysyłam webp: ${r.stderr.slice(0, 160)}`); return `data:image/webp;base64,${fs.readFileSync(REF_SRC).toString('base64')}`; }
      return asUrl(png);
    })();
  }
  return refPromise;
}

// --- lokalne malowanie (shade.py)
function shadeLocal(ids) {
  if (!ids.length) return true;
  const r = spawnSync('python3', [path.join(HERE, 'shade.py'), BAKE, '--only', ids.join(',')], { stdio: 'inherit' });
  return r.status === 0;
}

const pastUntil = () => UNTIL != null && Date.now() >= UNTIL;
async function paintSheet(i) {
  const t0 = Date.now();
  const dst = path.join(BAKE, `sheet-${i}-p.png`);
  try {
    const sheetUrl = await asUrl(path.join(BAKE, `sheet-${i}.png`));
    for (const model of MODELS) {
      if (pastUntil()) break;
      let input;
      try { input = buildInput(await schema(model), sheetUrl, await refUrl(), aspectOf(path.join(BAKE, `sheet-${i}.png`))); } catch (e) { log(`sheet-${i}: ${model} pominięty: ${e.message}`); continue; }
      for (let a = 0; a <= RETRIES && !pastUntil(); a++) {
        const t1 = Date.now();
        const limit = UNTIL != null ? Math.max(5e3, Math.min(TIMEOUT, UNTIL - Date.now())) : TIMEOUT;
        try {
          await download(await predict(model, input, limit), dst);
          log(`sheet-${i}: ${model} ${sec(t1)} s (łącznie ${sec(t0)} s)`);
          return { i, model, s: +sec(t0) };
        } catch (e) {
          log(`sheet-${i}: ${model} próba ${a + 1} nieudana po ${sec(t1)} s: ${e.message}`);
          if (e.status === 429) await sleep(Math.max(e.retryAfter, 3) * 1000);
          else if (e.status >= 400 && e.status < 500) break; // zły input/model: następny model
        }
      }
    }
  } catch (e) { log(`sheet-${i}: ${e.message}`); }
  log(`sheet-${i}: API zawiodło, maluję lokalnie (shade.py)`);
  const ok = shadeLocal([i]);
  return { i, model: ok ? 'shade.py' : 'BRAK', s: +sec(t0) };
}

async function pool(items, n, fn) {
  const out = [];
  let k = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (k < items.length) { const it = items[k++]; out.push(await fn(it)); }
  }));
  return out;
}

// --- start
const ids = sheetIds();
if (!ids.length) { log(`brak arkuszy sheet-<i>.png w ${BAKE}`); process.exit(1); }
log(`arkusze: ${ids.join(',')}`);
TOKEN = await waitToken();
let results;
if (!TOKEN) {
  log('brak tokenu do terminu, maluję lokalnie (shade.py)');
  const ok = shadeLocal(ids);
  results = ids.map((i) => ({ i, model: ok ? 'shade.py' : 'BRAK', s: +sec(T0) }));
} else {
  log(`token jest, modele: ${MODELS.join(' > ')}, równolegle ${CONC}`);
  results = (await pool(ids, CONC, paintSheet)).sort((a, b) => a.i - b.i);
}
for (const r of results) log(`wynik sheet-${r.i}: ${r.model} ${r.s} s`);
try {
  const f = path.join(BAKE, 'paint-log.json');
  const prev = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  for (const r of results) prev[r.i] = { model: r.model, s: r.s };
  fs.writeFileSync(f, JSON.stringify(prev, null, 1));
} catch { /* log pomocniczy */ }
log(`gotowe w ${sec(T0)} s`);
process.exit(results.every((r) => r.model !== 'BRAK') ? 0 : 1);
