#!/usr/bin/env node
// Malowanie arkuszy części lalek przez Replicate, w stylu malowanych Aten.
// Wejście: wynik bake (sheet-<i>.png + layout.json), wyjście: sheet-<i>-p.png obok.
// Uruchomienie: node tools/rig/paint/paint.mjs <skin> <bakeDir> --ledger <plik> [--label kto] [--only i,j]
//   [--model openai/gpt-image-2|nano-banana-pro] [--quality medium|low] [--until HH:MM] [--wait-until HH:MM] [--skip-existing]
//   [--hint "tekst"] (dopisek do promptu każdego arkusza, np. przy przemalowaniu samych rąk: bake.cjs --parts)
// Model: openai/gpt-image-2, quality medium (nigdy high); nano-banana-pro tylko jawnie przez --model.
// Rejestr (--ledger albo REPLICATE_LEDGER, limit --ledger-max / REPLICATE_LEDGER_MAX, domyślnie 220): przed każdym
// wywołaniem dopisujemy linię "<label> <cel> ~$<koszt>" i liczymy linie oraz sumę kosztów (linia bez ~$ liczy się
// jak gpt-image-2 medium); ponad limit linii albo kwoty (--budget / REPLICATE_BUDGET_USD, domyślnie 20 USD) nie wołamy API.
// Bez rejestru nie wołamy wcale. Ceny Replicate za obraz: gpt-image-2 low 0,012, medium 0,047, auto/high 0,128 USD.
// Token: REPLICATE_API_TOKEN, --env-file <plik env> (zmienna --env-var, domyślnie REPLICATE_API_KEY_RC_AGENTS_TEAM),
// albo plik replicate.token / replicate.path w PAINT_TOKEN_DIR lub dwa katalogi nad bakeDir. Token nigdy nie jest wypisywany.
// Bez tokenu (do --wait-until) albo gdy API zawodzi: shade.py.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const API = process.env.REPLICATE_API_BASE || 'https://api.replicate.com/v1'; // podmiana tylko do testów
const MODEL_ALIAS = { 'gpt-image-2': 'openai/gpt-image-2', 'nano-banana-pro': 'google/nano-banana-pro' };
const CONC = 8, RETRIES = 1, TIMEOUT = 300e3, DATA_MAX = 200 * 1024;
const REF_SRC = path.join(ROOT, 'public/themes/ateny/sprites/walk_0.webp');

// --- argumenty
const argv = process.argv.slice(2);
const opt = (name) => { const k = argv.indexOf(name); return k >= 0 ? argv[k + 1] : null; };
const VALUED = ['--only', '--until', '--wait-until', '--model', '--quality', '--ledger', '--ledger-max', '--budget', '--label', '--env-file', '--env-var', '--hint'];
const pos = argv.filter((a, k) => !a.startsWith('--') && !VALUED.includes(argv[k - 1]));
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
const MODEL = MODEL_ALIAS[opt('--model')] || opt('--model') || 'openai/gpt-image-2';
const MODELS = [MODEL]; // bez cichego przechodzenia na inne (płatne) modele
const QUALITY = opt('--quality') || 'medium';
if (!['medium', 'low'].includes(QUALITY)) { console.error('--quality: tylko medium albo low'); process.exit(2); }
const LEDGER = opt('--ledger') || process.env.REPLICATE_LEDGER || null;
const LEDGER_MAX = +(opt('--ledger-max') || process.env.REPLICATE_LEDGER_MAX || 220);
const BUDGET = +(opt('--budget') || process.env.REPLICATE_BUDGET_USD || 20);
const PRICE = { 'openai/gpt-image-2': { low: 0.012, medium: 0.047 }, 'google/nano-banana-pro': 0.15 }; // USD za obraz
const priceOf = (model, q) => { const p = PRICE[model]; return typeof p === 'number' ? p : p?.[q] ?? 0.15; };
const LABEL = (opt('--label') || process.env.PAINT_LABEL || 'paint').replace(/\s+/g, '_');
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

// Podpowiedź stroju arkusza: layout.json (bake.cjs --group) zna grupy części arkusza, prompts.json["<skin>:groups"] ich opis.
function groupHint(i) {
  const G = PROMPTS[`${SKIN}:groups`];
  if (!G) return '';
  try {
    const sh = JSON.parse(fs.readFileSync(path.join(BAKE, 'layout.json'), 'utf8')).sheets.find((s) => s.i === i);
    return (sh?.groups || []).map((g) => G[g]).filter(Boolean).join(' ');
  } catch { return ''; }
}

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
function pickToken(txt, name) {
  // plik env: najpierw podana zmienna, potem REPLICATE_API_TOKEN albo inna zmienna REPLICATE_*
  const n = name && new RegExp(`^\\s*(?:export\\s+)?${name}\\s*[=:]\\s*["']?([^\\s"']+)`, 'm').exec(txt);
  if (n) return n[1];
  const a = /REPLICATE_API_TOKEN\s*[=:]\s*["']?([^\s"']+)/.exec(txt) || /^\s*(?:export\s+)?REPLICATE[A-Z0-9_]*\s*[=:]\s*["']?(r8_[^\s"']+)/m.exec(txt);
  if (a) return a[1];
  const b = /\br8_[A-Za-z0-9]{10,}\b/.exec(txt);
  if (b) return b[0];
  return txt.trim().split(/\s+/)[0] || null;
}
function readToken() {
  if (process.env.REPLICATE_API_TOKEN && process.env.REPLICATE_API_TOKEN.trim()) return process.env.REPLICATE_API_TOKEN.trim();
  if (opt('--env-file')) {
    try { const t = pickToken(fs.readFileSync(opt('--env-file'), 'utf8'), opt('--env-var') || 'REPLICATE_API_KEY_RC_AGENTS_TEAM'); if (t) return t; } catch { /* brak */ }
  }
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
// --- wspólny rejestr wywołań (twardy limit kosztów)
function ledgerOk(purpose, usd) {
  if (!LEDGER) { log('brak rejestru (--ledger / REPLICATE_LEDGER): nie wołam API'); return false; }
  try {
    fs.appendFileSync(LEDGER, `${LABEL} ${purpose.replace(/\s+/g, ' ')} ~$${usd.toFixed(3)}\n`);
    const lines = fs.readFileSync(LEDGER, 'utf8').split('\n').filter((l) => l.trim());
    const n = lines.length;
    const sum = lines.reduce((a, l) => a + (+(/~\$(\d+(?:\.\d+)?)/.exec(l)?.[1] ?? 0.047)), 0);
    if (n > LEDGER_MAX || sum > BUDGET) { log(`rejestr: ${n}/${LEDGER_MAX}, ~$${sum.toFixed(2)}/$${BUDGET}: ponad limit, nie wołam API`); return false; }
    log(`rejestr: ${n}/${LEDGER_MAX}, ~$${sum.toFixed(2)}/$${BUDGET}`);
    return true;
  } catch (e) { log(`rejestr nieczytelny (${e.message}): nie wołam API`); return false; }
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
  const q = enumOf(sch, 'quality'); // gpt-image-2: medium, nigdy high
  if (q && q.includes(QUALITY)) inp.quality = QUALITY;
  const mod = enumOf(sch, 'moderation');
  if (mod && mod.includes('low')) inp.moderation = 'low';
  if (P.number_of_images) inp.number_of_images = 1;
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

const PRED = {}; // ostatnia predykcja arkusza: id, czasy, metrics
async function predict(model, input, limitMs, purpose) {
  if (!ledgerOk(purpose, priceOf(model, input.quality))) { const e = new Error('limit rejestru'); e.ledger = true; throw e; }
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
  PRED[purpose] = { id: p.id, status: p.status, created_at: p.created_at, started_at: p.started_at, completed_at: p.completed_at, metrics: p.metrics || null };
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
      const hint = [groupHint(i), opt('--hint') || ''].filter(Boolean).join(' ');
      if (hint) input.prompt = `${input.prompt} ${hint}`;
      for (let a = 0; a <= RETRIES && !pastUntil(); a++) {
        const t1 = Date.now();
        const limit = UNTIL != null ? Math.max(5e3, Math.min(TIMEOUT, UNTIL - Date.now())) : TIMEOUT;
        try {
          const purpose = `${SKIN} sheet-${i} ${model} ${input.quality || ''}`.trim();
          await download(await predict(model, input, limit, purpose), dst);
          log(`sheet-${i}: ${model} ${sec(t1)} s (łącznie ${sec(t0)} s) metrics ${JSON.stringify(PRED[purpose]?.metrics)}`);
          return { i, model, s: +sec(t0), pred: PRED[purpose] };
        } catch (e) {
          log(`sheet-${i}: ${model} próba ${a + 1} nieudana po ${sec(t1)} s: ${e.message}`);
          if (e.ledger) break;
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
  for (const r of results) prev[r.i] = { model: r.model, s: r.s, ...(r.pred ? { pred: r.pred } : {}) };
  fs.writeFileSync(f, JSON.stringify(prev, null, 1));
} catch { /* log pomocniczy */ }
log(`gotowe w ${sec(T0)} s`);
process.exit(results.every((r) => r.model !== 'BRAK') ? 0 : 1);
