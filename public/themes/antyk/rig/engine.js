'use strict';
// Antyk: silnik lalki ze stawami — instancja wspólnego KISRig (core/rig.js, docs/RIG.md) z wektorowymi częściami sk7.
// Jedyny globalny obiekt stylu to window.AkRig: ta sama instancja co KISRig.active() na stronie Antyku (klipy, kompilacja,
// poseAt), z dodatkami Antyku (rejestr części i rekwizytów, render z warstwami, strój statusu i rodzaju, slot ładunku).
//
// ============================================ JAK UŻYWAĆ (dla plików części, rekwizytów i klipów) ============================================
// Kolejność wczytywania (themes/catalog.js): art.js → rig/skeleton.js → rig/engine.js → parts/*.js → props.js →
// standard.js → escort.js → clips/*.js → legend.js. Każdy plik zaczyna się strażnikiem
//   (() => { if (document.documentElement.dataset.theme !== 'antyk') return; … })();
// bo Ateny (baza antyk) wczytują te same pliki. Kit rysunkowy sk7 (gradienty, ścieżki, dye7…) jest w window.Art.ak7 —
// czytaj go leniwie, w funkcji części (c.ak7), nigdy przy wczytaniu pliku.
//
// CZĘŚCI — AkRig.part(set, key, fn, opts?)
//   set:  'base' (anatomia wspólna, zapas dla wszystkich), 'hoplite.<status>', 'peltast.<status>' (status: poor, modest,
//         rich, royal), 'role.<strój>' (panoply, smith, athlete, porter, rower, digger, sleeper — klip wybiera strój polem
//         set: '<strój>', bez przedrostka role.).
//         Kolejność szukania części kości: [strój czynności], '<rodzaj>.<status>', '<rodzaj>.modest', 'base'.
//   key:  torsoB (tylna warstwa tułowia: płaszcz, tarcza na plecach), torso, torsoF (nad bliższym ramieniem: naramiennik),
//         skirt, head, ua, fa, hand, thigh, shin, foot, hat (tylko stroje: rysuje się w kości głowy).
//         Klucze kończyn są bez strony: silnik woła je dla N i F (c.far). Można też podać własną część strony: 'uaF', 'footN'.
//         Strój czynności podmienia wszystko oprócz head i foot (głowa i stopy zostają ze statusu; do zdjęcia hełmu
//         służy grupa .ak-helm i reguła CSS — AkRig.css).
//   fn(c) → napis SVG w układzie KOŚCI: staw w (0,0), kość zwisa w +y (ramię od (0,0) do (0, ua)). Ścieżki sk7 w
//         bezwzględnych u pozy stojącej owijaj w c.kit.at(pivot, svg) = <g transform="translate(−pivot)">.
//         Punkty obrotu: AkRig.pivots (hip, waist, neck, shoulderN/F, hipJointN/F).
//   opts: { layer: 'over' } — część rysuje się po dzieciach kości (np. naramiennik nad ramieniem na kości uaN).
//   c (ctx części): { team '#rrggbb', D (dye7: tm, tk, tunic, fold, vars), sk (SKIN7: limb, thin, face), hair (kolor),
//         beard (ścieżka brody), mix (zmieszane ziarno: warianty z bitów, jak mix7 w art.js), seed (surowe), kind
//         ('hoplite' | 'peltast'), tier ('poor'|'modest'|'rich'|'royal'), hero (bool), far (dalsza strona), side ('N'|'F'|''),
//         key, bone (id kości), set (nazwa stroju albo undefined), light (jasna barwa drużyny), ak7 (kit art.js),
//         kit (AkRig.kit: pomocniki z parts/base.js), esc (lalka eskorty) }.
//   Klasy materiałów zostają jak w sk7 (w7sk, w7br, w7tm, w7tk, ck7, pd7, fc7…), więc bliźniaki -m z figure.css działają.
//   Grupa hełmu w głowie: <g class="ak-helm hm7">…</g> (reguły hełmu na czoło są w rig.css).
//
// REKWIZYTY — AkRig.prop(name, { svg, tip, slot, load })
//   svg: napis albo fn(c) (c jak wyżej, bez kości), w układzie DŁONI: początek = chwyt (grip), +y wzdłuż palców.
//   tip: [x, y] punkt kontaktu (metadane testów), slot: zalecany slot. load: true — ładunek slotu .tool
//   (figure.tool(key) silnika; dziś amphora i crate). W klipie: props: { dory: { src: 'dory', slot: 'toolN', rot: … } }
//   — pole src wskazuje rekwizyt z rejestru (albo podaj svg wprost). Klasy: ak-rp, ak-rp-<klip>-<nazwa>.
//
// KLIPY — AkRig.clip(name, def) (format docs/RIG.md §Klipy; pola contacts, note, tip kompilator pomija)
//   Selektory: act / where / v albo selector: '.w.hero.act-forge .ak-rig' (zakres html[data-theme="antyk"] dokłada silnik).
//   Bez klipu czynność stoi w pozie 'stand' (act '*', niżej); clips/idle.js rejestruje własny klip act '*' i wygrywa.
//   Kości: r-<kość> (r-torso ma dwie grupy: torsoB i torso), klatki ak-<klip>-<kość>, czas --ak-t, faza --ak-d, tempo --ak-s.
//
// INNE HAKI
//   AkRig.defs(html)       stałe gradienty (<linearGradient id="ak-…">) do ukrytego <svg id="ak-defs">
//   AkRig.css(text)        stałe reguły CSS dokładane do arkusza #ak-rig-clips (zawsze z html[data-theme="antyk"] na początku)
//   AkRig.banner(o)        sztandar (standard.js): { color, vendor, model, effort, tier, hero } → SVG do <g class="rig-banner ak-std">
//   AkRig.escort(o, api)   eskorta royal (escort.js): dostaje opcje i { figure, puppet } → cały znacznik albo null
//   AkRig.legend()         figure.legend() (legend.js)
//   AkRig.figure(o)        jedna postać (bez eskorty): o jak render + { kind, cls, escort: true, banner: false }
//   AkRig.puppet(o)        sama lalka: { tier, kind, team, seed, hero, escort } → { body, propsB, propsF }
//   AkRig.loadTool(key)    zawartość slotu ładunku (figure.tool)
//   AkRig.bones, .foot, .pivots (skeleton.js), .poseAt, .compile, .clips, .routes, .kit (parts/base.js)
// =================================================================================================================================
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const pre = window.AkRig || {};
  const K = window.KISRig;
  const KINDS = ['hoplite', 'peltast'];
  const TIERS = ['poor', 'modest', 'rich', 'royal'];
  const off = typeof location !== 'undefined' && new URLSearchParams(location.search || '').get('rig') === '0';
  if (!K?.create) { // bez rdzenia: render pusty, art.js zostaje przy rysunku sk7
    window.AkRig = Object.assign(pre, { ready: false, render: () => '', loadTool: () => '' });
    return;
  }

  // ---------- rejestry ----------
  const RAW = new Map(); // nazwa zestawu → { klucz: { fn, layer } }
  const PROPS = {};
  const CSS = [];
  let setsMemo = null;
  const warned = new Set();
  const warnOnce = (msg) => { if (!warned.has(msg)) { warned.add(msg); console.warn(msg); } };

  function part(set, key, fn, opts = {}) {
    if (!RAW.has(set)) RAW.set(set, {});
    RAW.get(set)[key] = { fn, layer: opts.layer };
    setsMemo = null;
    return api;
  }
  function prop(name, def) {
    PROPS[name] = def;
    return api;
  }
  // Stałe gradienty lalki (prefiks ak-): raz do ukrytego <svg id="ak-defs"> w dokumencie.
  function defs(html) {
    if (typeof document.createElementNS !== 'function') return api;
    let d = document.getElementById('ak-defs');
    if (!d) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      d = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      d.id = 'ak-defs';
      svg.append(d);
      (document.body || document.documentElement).append(svg);
    }
    d.insertAdjacentHTML('beforeend', html);
    return api;
  }
  function css(text) {
    CSS.push(text);
    return api;
  }

  // ---------- ctx części ----------
  const dyeMemo = new Map();
  function enrich(ctx) {
    const A = window.Art?.ak7;
    const team = ctx.team || '#a3241f';
    const mix = A ? A.mix7(ctx.seed || 0) : (ctx.seed >>> 0);
    let D = dyeMemo.get(team);
    if (!D && A) { D = A.dye7(team); dyeMemo.set(team, D); }
    const c = {
      ...ctx,
      team,
      mix,
      far: ctx.side === 'F',
      ak7: A,
      kit: api.kit,
      D: D || {},
      light: A ? A.lum7(team) > 0.55 : false,
    };
    if (A) {
      c.sk = A.SKIN7[(mix >>> 3) & 1];
      c.hair = A.HAIR7[(mix >>> 5) & 3];
      c.beard = (mix >>> 13) & 1 ? A.BEARD_SHORT7 : A.BEARD_FULL7;
    }
    return c;
  }
  const safe = (label, fn, c) => {
    try {
      return fn(c) || '';
    } catch (e) {
      warnOnce(`[AkRig] część ${label}: ${e?.message || e}`);
      return '';
    }
  };
  const wrapSet = (name, raw) => {
    const out = {};
    for (const [key, { fn, layer }] of Object.entries(raw || {})) {
      out[key] = { svg: (ctx) => safe(`${name}/${key}`, fn, enrich(ctx)), ...(layer ? { layer } : {}) };
    }
    return out;
  };
  // Zestawy dla silnika: base; '<rodzaj>.<status>' = '<rodzaj>.modest' nadpisany statusem; stroje czynności bez
  // przedrostka role. (nazwa = pole set klipu). Brakujący klucz silnik bierze z base.
  function sets() {
    if (setsMemo) return setsMemo;
    const S = { base: wrapSet('base', RAW.get('base')) };
    for (const kind of KINDS) {
      for (const tier of TIERS) {
        const name = `${kind}.${tier}`;
        S[name] = { ...wrapSet(`${kind}.modest`, RAW.get(`${kind}.modest`)), ...wrapSet(name, RAW.get(name)) };
      }
    }
    for (const [name, raw] of RAW) if (name.startsWith('role.')) S[name.slice(5)] = wrapSet(name, raw);
    setsMemo = { sets: S };
    return setsMemo;
  }

  // Rekwizyt bez svg w klipie: z rejestru (src). Rekwizyty eskorty (klipy esc-*) tylko w lalkach eskorty i odwrotnie.
  function propPart(p, ctx) {
    const q = PROPS[p.src];
    if (!q) { if (p.src) warnOnce(`[AkRig] brak rekwizytu ${p.src}`); return ''; }
    return typeof q.svg === 'function' ? safe(`prop ${p.src}`, q.svg, enrich(ctx)) : q.svg || '';
  }
  const isEscClip = (c) => c.escort === true || /^esc-/.test(c.name || '');
  // Rekwizyty klipu tylko w lalkach, w które klip może trafić: klip z trasą wyłącznie dla bohatera (.w.hero) albo
  // pomocnika (.w.peltast), dla ubogich (.ak-t-poor) albo bez nich (:not(.ak-t-poor)) nie dokłada rekwizytów innym
  // lalkom. Każda postać nosi rekwizyty wszystkich swoich klipów (budżet DOM), więc to połowa węzłów rekwizytów.
  const fitMemo = new Map();
  function propsFit(c, ctx) {
    const mk = `${c.name}|${R.clips.size}`; // nowy klip zmienia trasy
    let f = fitMemo.get(mk);
    if (!f) {
      const routes = R.routes.get(c.name) || [];
      const all = (re) => routes.length > 0 && routes.every((s) => re.test(s));
      f = {
        hero: all(/\.w\.(?:[\w-]+\.)*hero\b|\.w\.hero\b/) ? true : all(/\.w\.(?:[\w-]+\.)*peltast\b/) ? false : null,
        poor: all(/:not\(\.ak-t-poor\)/) ? false : all(/\.ak-t-poor\b(?!\))/) ? true : null,
        // warianty: trasy z [data-v="N"] (wariant stały dla postaci: z ziarna albo variant legendy)
        v: all(/\[data-v="\d"\]/) ? new Set(routes.map((s) => s.match(/\[data-v="(\d)"\]/)[1])) : null,
      };
      fitMemo.set(mk, f);
    }
    const hero = ctx.kind ? ctx.kind === 'hoplite' : ctx.hero !== false;
    if (f.hero !== null && f.hero !== hero) return false;
    if (f.poor !== null && f.poor !== (ctx.tier === 'poor')) return false;
    if (f.v && ctx.v != null && !f.v.has(String(ctx.v))) return false;
    return true;
  }

  // ---------- malowane części (tools/rig/paint, plik rig/paint-data.js) ----------
  // Część rysujemy sami zamiast core/rig.js (cfg.paint pusty): ten sam klucz (znacznik w barwie wzorcowej, KISRig.paintKey),
  // ale bez filtra SVG na obrazie. Plik f to cała pomalowana część (wełna drużyny w szarości), m to maska wełny; raz na
  // drużynę i część barwimy na płótnie (jasność malunku × barwa drużyny) i podmieniamy href na blob, jak Ateny.
  // ?paint=0: sam wektor (podgląd, porównania). Przy KISRig.collecting (bake.cjs) zawsze wektor.
  const PAINT_TEAM = '#3366cc';
  const noPaint = typeof location !== 'undefined' && new URLSearchParams(location.search || '').get('paint') === '0';
  let paintRoot = '';
  try { paintRoot = new URL('../../../', document.currentScript.src).href; } catch (e) { /* bez DOM: ścieżki względne */ }
  const paintUrl = (f) => (/^(data:|blob:|https?:|\/)/.test(f) ? f : paintRoot + f);
  const n3 = (v) => Math.round(v * 1000) / 1000;
  const vecPart = (part, ctx) => `<g${ctx.cls ? ` class="${ctx.cls}"` : ''}>${typeof part.svg === 'function' ? part.svg(ctx) || '' : part.svg || ''}</g>`;
  // ctx klucza jak paintCtx w rdzeniu: barwa wzorcowa, inne pola #rrggbb wypadają
  const keyCtx = (ctx) => {
    const c = { ...ctx, team: PAINT_TEAM };
    for (const [k, v] of Object.entries(ctx)) if (k !== 'team' && typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) c[k] = undefined;
    return c;
  };
  const tintUrl = new Map(); // `${klucz}|${barwa}` → blob URL
  const tintQ = [];
  const tintSeen = new Set();
  let tintPump = null;
  // Mediana jasności wełny części (histogram zamiast sortowania); liczona raz na część, nie na każdą barwę.
  function lumMedian(px, mask) {
    const H = new Uint32Array(256);
    let n = 0;
    for (let i = 0; i < px.length; i += 4) if (mask[i + 3] > 128) { H[(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) | 0]++; n++; }
    if (!n) return 0;
    let c = 0;
    let v = 0;
    while (v < 255 && (c += H[v]) <= n >> 1) v++;
    return Math.max(24, v);
  }
  // Barwienie pikseli wełny: odcień = jasność malunku względem mediany wełny części (fałdy zostają), wełna lekko
  // przygaszona (nie świeci jak farba), światła ku bieli, a przy ciemnej drużynie fałdy lekko podniesione.
  // wool: jasna barwa (limonka, żółć) dostaje ciepłą szarość i mniej jasności, jak dye Naparstkowa (grzebień bez zmian).
  function tintPixels(px, mask, team, med, wool) {
    const v = parseInt(team.slice(1), 16);
    let T = [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
    let g = 0.299 * T[0] + 0.587 * T[1] + 0.114 * T[2];
    T = T.map((x) => x * 0.84 + g * 0.16);
    if (wool && g > 0.5) {
      const t = Math.min(1, (g - 0.5) / 0.15);
      const W = [0.6, 0.56, 0.5];
      T = T.map((x, k) => (x * (1 - 0.18 * t) + W[k] * 0.18 * t) * (1 - 0.08 * t));
      g = 0.299 * T[0] + 0.587 * T[1] + 0.114 * T[2];
    }
    if (g > 0.8) { T = T.map((x) => (x * 0.8) / g); g = 0.8; } // biała wełna: bez tego fałdy giną w bieli
    const lift = Math.max(0, 0.32 - g) * 0.5;
    if (!med) return;
    for (let i = 0; i < px.length; i += 4) {
      const m = mask[i + 3] / 255;
      if (!m) continue;
      const s = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / med;
      for (let k = 0; k < 3; k++) {
        let o = s <= 1 ? T[k] * s : T[k] + (1 - T[k]) * Math.min(1, (s - 1) * 0.55);
        o += lift * (s - 0.6);
        px[i + k] = px[i + k] * (1 - m) + Math.max(0, Math.min(1, o)) * 255 * m;
      }
    }
  }
  // Mediana jasności maski rekwizytu (props.js, pimg): dokładna, z sortowania, bez kubełków histogramu części. Inna
  // liczba niż lumMedian, więc rekwizyty mają własną: ten sam malunek co przed przeniesieniem barwienia do wątku.
  function sortMedian(px, mask) {
    let n = 0;
    for (let i = 3; i < px.length; i += 4) if (mask[i] > 128) n++;
    if (!n) return 0;
    const L = new Float64Array(n);
    n = 0;
    for (let i = 0; i < px.length; i += 4) if (mask[i + 3] > 128) L[n++] = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    L.sort();
    return Math.max(24, L[n >> 1]);
  }
  // Jeden wypiek: ta sama funkcja w wątku roboczym i (zapas) na głównym. Bitmapy i mediana w pamięci podręcznej wątku.
  // prop: rekwizyt (props.js) — mediana sortMedian, bez wool (dawny tintPx rekwizytów, ten sam wynik co do piksela).
  async function tintFile(f, m, team, wool, memo, prop = false) {
    const load = (u) => { if (!memo.has(u)) memo.set(u, fetch(u).then((r) => r.blob()).then((b) => createImageBitmap(b))); return memo.get(u); };
    const [a, b] = await Promise.all([load(f), load(m)]);
    const w = a.width;
    const h = a.height;
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
    const c2 = cv.getContext('2d', { willReadFrequently: true });
    c2.drawImage(b, 0, 0, w, h);
    const mask = c2.getImageData(0, 0, w, h).data;
    c2.clearRect(0, 0, w, h);
    c2.drawImage(a, 0, 0);
    const img = c2.getImageData(0, 0, w, h);
    const mk = `${prop ? 'meds' : 'med'}|${f}`;
    if (!memo.has(mk)) memo.set(mk, prop ? sortMedian(img.data, mask) : lumMedian(img.data, mask));
    tintPixels(img.data, mask, team, memo.get(mk), prop ? false : wool);
    c2.putImageData(img, 0, 0);
    return cv.convertToBlob ? cv.convertToBlob({ type: 'image/webp', quality: 0.9 }) : new Promise((r) => cv.toBlob(r, 'image/webp', 0.9));
  }
  const mainMemo = new Map();
  // Wątek roboczy barwienia (jak bakeWorker Aten): główny wątek dostaje gotowy blob. undefined: nie próbowano, null: brak.
  let tintW;
  const tintJobs = new Map();
  let tintId = 0;
  function tintWorker() {
    if (tintW !== undefined) return tintW;
    tintW = null;
    try {
      if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null;
      const body = `const lumMedian = ${lumMedian};\nconst sortMedian = ${sortMedian};\nconst tintPixels = ${tintPixels};\nconst tintFile = ${tintFile};\nconst memo = new Map();\n`
        + 'onmessage = async ({ data: { id, f, m, team, wool, prop } }) => { try { postMessage({ id, blob: await tintFile(f, m, team, wool, memo, prop) }); } catch (e) { postMessage({ id, error: String(e) }); } };';
      const w = new Worker(URL.createObjectURL(new Blob([body], { type: 'text/javascript' })));
      w.onmessage = ({ data }) => {
        const p = tintJobs.get(data.id);
        tintJobs.delete(data.id);
        if (data.blob) p?.res(data.blob);
        else p?.rej(new Error(data.error));
      };
      w.onerror = (e) => {
        tintW = null;
        for (const p of tintJobs.values()) p.rej(e);
        tintJobs.clear();
      };
      tintW = w;
    } catch (e) { /* zostaje główny wątek */ }
    return tintW;
  }
  // Blob barwionego malunku: w wątku roboczym, a bez Worker/OffscreenCanvas albo po błędzie wątku ta sama funkcja na
  // głównym. f, m: adresy malunku i maski (względne wobec strony albo pełne). Wspólne dla części lalki i rekwizytów.
  function tintBlob(f0, m0, team, wool, prop = false) {
    const f = new URL(f0, location.href).href;
    const m = new URL(m0, location.href).href;
    const onMain = () => tintFile(f, m, team, wool, mainMemo, prop);
    const w = tintWorker();
    return w ? new Promise((res, rej) => { const id = ++tintId; tintJobs.set(id, { res, rej }); w.postMessage({ id, f, m, team, wool, prop }); }).catch(onMain) : onMain();
  }
  async function tintOne({ it, key, team, wool }) {
    const blob = await tintBlob(paintUrl(it.f), paintUrl(it.m), team, wool);
    const url = URL.createObjectURL(blob);
    tintUrl.set(`${key}|${team}`, url);
    return [key, team, url];
  }
  // Kolejka: wątek dostaje wiele zadań naraz; href podmieniany paczkami, jednym zapytaniem o dokładne klucze (nie cały dokument).
  const cssq = (s) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(s) : String(s).replace(/["\\]/g, '\\$&'));
  function pumpTint() {
    if (tintPump) return;
    tintPump = (async () => {
      while (tintQ.length) {
        const batch = tintQ.splice(0, tintWorker() ? 24 : 4);
        const done = (await Promise.all(batch.map((j) => tintOne(j).catch((e) => { warnOnce(`[AkRig] barwienie ${j.key}: ${e?.message || e}`); return null; })))).filter(Boolean);
        if (!done.length || typeof document === 'undefined') continue;
        const want = new Map(done.map(([k, t, u]) => [`${k}|${t}`, u]));
        const sel = done.map(([k, t]) => `image[data-akp="${cssq(k)}"][data-tc="${cssq(t)}"]`).join(',');
        for (const el of document.querySelectorAll(sel)) {
          const u = want.get(`${el.dataset.akp}|${el.dataset.tc}`);
          if (u) el.setAttribute('href', u);
        }
        for (const [k, t, u] of done) offDone('p', k, t, u);
        if (!tintWorker()) await new Promise((r) => setTimeout(r, 0)); // bez wątku: oddaj klatkę między paczkami
      }
      tintPump = null;
    })();
  }
  function tinted(it, key, team, wool = false) {
    const k = `${key}|${team}`;
    const u = tintUrl.get(k);
    if (u) return u;
    if (!tintSeen.has(k)) {
      tintSeen.add(k);
      tintQ.push({ it, key, team, wool });
      pumpTint();
    }
    return '';
  }
  const whenBaked = async () => { while (tintPump) await tintPump; }; // eslint-disable-line no-await-in-loop
  // Stroje czynności poza DOM (cfg.lazySets, core/rig.js): pump szuka obrazów w dokumencie, więc barwa gotowa w czasie,
  // gdy strój leży odpięty, trafia do jego obrazów tu (offDone), a przy przypięciu obraz dostaje gotowy blob. Dzięki
  // temu strój nie wraca z szarym malunkiem. p: część lalki (data-akp, tintUrl), q: rekwizyt (data-akq, props.js).
  const offImgs = new Map(); // `${p|q}|${klucz}|${barwa}` → Set(<image>)
  const offKey = (im) => (im.dataset.akp ? `p|${im.dataset.akp}|${im.dataset.tc}` : im.dataset.akq ? `q|${im.dataset.akq}|${im.dataset.tc}` : '');
  const readyHref = (im) => (im.dataset.akp ? tintUrl.get(`${im.dataset.akp}|${im.dataset.tc}`) : im.dataset.akq ? api.propHref?.(im.dataset.akq, im.dataset.tc) : '') || '';
  function offDone(kind, key, team, url) {
    const k = `${kind}|${key}|${team}`;
    const set = offImgs.get(k);
    if (!set) return;
    for (const im of set) im.setAttribute('href', url);
    offImgs.delete(k);
  }
  function setDetached(el) {
    for (const im of el.querySelectorAll('image[data-tc]')) {
      const k = offKey(im);
      if (!k) continue;
      const u = readyHref(im);
      if (u) { if (im.getAttribute('href') !== u) im.setAttribute('href', u); continue; }
      if (!offImgs.has(k)) offImgs.set(k, new Set());
      offImgs.get(k).add(im);
    }
  }
  function setAttached(el) {
    for (const im of el.querySelectorAll('image[data-tc]')) {
      const u = readyHref(im);
      if (u && im.getAttribute('href') !== u) im.setAttribute('href', u);
      offImgs.get(offKey(im))?.delete(im);
    }
  }
  // Strój czynności (ctx.set) tylko w lalkach, w które trafia któryś jego klip (jak propsFit); ubogi nosi tylko posłanie
  // (rig.css chowa mu resztę). Mniej ukrytych <image> w DOM; przy zbieraniu (bake) wszystko.
  const setMemo = new Map();
  function setFits(ctx) {
    if (ctx.tier === 'poor' && ctx.set !== 'sleeper') return false;
    const mk = `${ctx.set}|${ctx.kind || ''}|${ctx.hero}|${ctx.tier === 'poor'}|${ctx.v}|${!!ctx.escort}|${R.clips.size}`;
    let ok = setMemo.get(mk);
    if (ok === undefined) {
      ok = false;
      for (const c of R.clips.values()) {
        if (c.set !== ctx.set) continue;
        if (ctx.escort ? isEscClip(c) : !isEscClip(c) && propsFit(c, ctx)) { ok = true; break; }
      }
      setMemo.set(mk, ok);
    }
    return ok;
  }
  function drawPart(part, ctx) {
    if (ctx?.set && !K.collecting && !setFits(ctx)) return '';
    const s = vecPart(part, ctx);
    const P = noPaint || K.collecting ? null : (window.KIS_PAINT || {}).antyk;
    if (!P || !s) return s;
    const team = /^#[0-9a-f]{6}$/i.test(ctx?.team || '') ? ctx.team.toLowerCase() : '';
    const key = team ? K.paintKey(vecPart(part, keyCtx(ctx)), PAINT_TEAM) : K.paintKey(s, '');
    const it = P.items?.[key];
    if (!it) return s;
    const open = s.startsWith('<g') ? s.slice(0, s.indexOf('>') + 1) : '<g>';
    let href = paintUrl(it.f);
    let data = '';
    if (it.m && team) {
      // straż króla (lalka eskorty): wełna przygaszona jak jej grzebień w wektorze (helmetGroup dull), król czyta się pierwszy
      const tc = ctx.escort && window.Art?.ak7?.shade ? window.Art.ak7.shade(team, -0.34).toLowerCase() : team;
      href = tinted(it, key, tc, true) || href;
      data = ` data-akp="${key}" data-tc="${tc}"`;
    }
    return `${open}<image${data} href="${href}" x="${n3(it.x)}" y="${n3(it.y)}" width="${n3(it.w)}" height="${n3(it.h)}" preserveAspectRatio="none"/></g>`;
  }

  // Część stroju poza swoją kością (rekwizyt: hełm zdjęty w Pałacu, przy posłaniu w obozie): ten sam rysunek i klucz
  // malunku co na lalce (część statusu w klasie ak-rb-<kość>), bez malunku wektor. ctx: ctx rekwizytu (tier, kind…).
  function partSvg(key, ctx) {
    const set = sets().sets[`${ctx.kind || 'hoplite'}.${TIERS.includes(ctx.tier) ? ctx.tier : 'modest'}`] || {};
    const p = set[key] || sets().sets.base[key];
    return p ? drawPart(p, { ...ctx, cls: `ak-rb-${key}`, bone: key, key, side: '', later: false }) : '';
  }

  // Wzór malowanego splotu wełny (img/pa-weave.webp: ciemne i jasne nitki z alfą, bez szwu) dla płata sztandaru
  // (standard.js); obrazy wstawia tylko ten plik.
  const weaveDef = (id, size) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${size}" height="${size}"><image href="${paintUrl('themes/antyk/img/pa-weave.webp')}" width="${size}" height="${size}"/></pattern>`;

  // ---------- instancja rdzenia ----------
  const cfg = {
    ns: 'ak',
    pfx: 'r',
    root: 'ak-rig',
    rootClass: 'rig',
    cls: { prop: 'ak-rp', set: 'ak-rs', base: 'ak-rb', tier: 'ak-t-' },
    scope: 'html[data-theme="antyk"]',
    theme: 'antyk',
    tag: 'AkRig',
    styleId: 'ak-rig-clips',
    baseCss: true,
    toolSlot: 'N',
    tiers: TIERS,
    pairs: [['spar-a', 'spar-b']],
    bones: () => window.AkRig?.bones || pre.bones,
    parts: sets,
    propPart,
    // Malowane części rysuje drawPart wyżej (bez filtra barwy); bez pliku wektor.
    drawPart,
    // Hełm koryncki jako osobne części głowy (bez kanału: zawsze w spoczynku, bez animacji): helm zamknięty na twarzy
    // (plac ćwiczeń, sparing, straż króla), helmUp zsunięty na ciemię (reszta, twarz widać). rig.css przełącza je klasą kości.
    extraBones: [{ id: 'helm', parent: 'head' }, { id: 'helmUp', parent: 'head' }],
    skipProps: (c, ctx) => (ctx.escort ? !isEscClip(c) : isEscClip(c) || !propsFit(c, ctx)),
    // Strój czynności w DOM tylko wtedy, gdy klip z nim pasuje do postaci (core/rig.js §leniwe stroje): ok. 40 ukrytych
    // <image> mniej na postać od statusu modest wzwyż. Haki trzymają barwienie obrazów odpiętego stroju.
    lazySets: !off,
    onSetAttach: setAttached,
    onSetDetach: setDetached,
    get css() { return CSS.join('') + roleHeadCss(); },
  };
  const R = K.create(cfg);
  // Strój czynności z częścią hat (pilos tragarza, opaska kowala…): w jego klipach hełm (.ak-helm) znika, a twarz pod
  // zamkniętym hełmem (.ak-closed .fc7) się pokazuje. Eskorta (.ak-esc) zostaje w hełmach.
  function roleHeadCss() {
    let s = '';
    const routes = R.routes;
    for (const c of R.clips.values()) {
      if (!c.set || !RAW.get(`role.${c.set}`)?.hat) continue;
      const sel = (routes.get(c.name) || []).map((x) => x.replace(/\.ak-rig(?=$|\[)/, '.ak-rig:not(.ak-esc)'));
      if (!sel.length) continue;
      s += `${sel.map((x) => `${x} :is(.ak-helm,.r-helm,.r-helmUp)`).join(',')}{display:none}`;
      s += `${sel.map((x) => `${x} .ak-closed .fc7`).join(',')}{display:inline}`;
    }
    return s;
  }
  const corePuppet = R.puppet;

  // ---------- ładunek slotu .tool ----------
  function loadTool(key) {
    const q = PROPS[key];
    if (!q?.load) return '';
    return typeof q.svg === 'function' ? safe(`load ${key}`, q.svg, enrich({ team: '#a3241f', seed: 0 })) : q.svg || '';
  }

  // ---------- lalka ----------
  const kindOf = (o) => o.kind || (o.hero === false ? 'peltast' : 'hoplite');
  function puppet({ tier = 'modest', kind, team = '#a3241f', seed = 0, hero, escort = false, tool = '', v } = {}) {
    const k = kind || (hero === false ? 'peltast' : 'hoplite');
    const t = TIERS.includes(tier) ? tier : 'modest';
    return corePuppet({ tier: `${k}.${t}`, team, seed, hero: hero ?? k === 'hoplite', tool, ctx: { tier: t, kind: k, escort, v } });
  }

  const BOAT_OAR = /<g transform="translate\(5,-6\)"><g class="oar">[\s\S]*?<\/g><\/g>/;
  // Jedna postać: korzeń .rig.ak-rig (klasy statusu i rodzaju, zmienne ziarna i wełny drużyny), pole trafienia, cień,
  // tył łodzi, rekwizyty z tyłu, sztandar, ciało (w owijce .ak-mirror — lustro ciała w rejsie, rig.css), przód łodzi,
  // rekwizyty z przodu.
  function figure(opts = {}) {
    const o = { hero: true, toolKey: '', seed: 0, vendor: '', model: '', effort: '', boat: true, banner: true };
    for (const [key, v] of Object.entries(opts)) if (v !== undefined) o[key] = v;
    const team = /^#[0-9a-f]{6}$/i.test(o.color || '') ? o.color.toLowerCase() : '#a3241f';
    const kind = kindOf(o);
    const hero = kind === 'hoplite';
    let tier = o.tier;
    if (!TIERS.includes(tier)) {
      try { tier = window.modelInfo?.(o.vendor, o.model)?.tier; } catch (e) { tier = ''; }
      if (!TIERS.includes(tier)) tier = 'modest';
    }
    const { v, d, s } = R.seedVars(o.seed);
    const pup = puppet({ tier, kind, team, seed: o.seed, hero, escort: !!o.escort, tool: o.escort ? '' : loadTool(o.toolKey), v: o.variant ?? v });
    if (!pup) return '';
    const A = window.Art?.ak7;
    const D = dyeMemo.get(team) || (A ? A.dye7(team) : null);
    if (D && !dyeMemo.has(team)) dyeMemo.set(team, D);
    const banner = o.banner && !o.escort ? (() => {
      try { return api.banner?.({ color: team, vendor: o.vendor, model: o.model, effort: o.effort, tier, hero, lite: !!o.lite }) || ''; } catch (e) { warnOnce(`[AkRig] sztandar: ${e?.message}`); return ''; }
    })() : '';
    const boat = o.boat && !o.escort && A?.boatBack ? A : null;
    const hit = hero ? '<rect class="ak-hit" x="-4.8" y="-31.5" width="9.6" height="31.5" fill="none" pointer-events="all"/>'
      : '<rect class="ak-hit" x="-4.6" y="-32" width="9.2" height="32" fill="none" pointer-events="all"/>';
    const shadow = hero ? '<ellipse class="shadow r-shadow" cx="0" cy="0.4" rx="8" ry="3"/>' : '<ellipse class="shadow r-shadow" cx="0" cy="0.4" rx="7.6" ry="2.9"/>';
    const cls = `rig ak-rig ak-t-${tier} ak-${kind}${o.escort ? ' ak-esc' : ''}${o.cls ? ` ${o.cls}` : ''}`;
    return `<g class="${cls}" data-v="${o.variant ?? v}" data-tier="${tier}" data-vendor="${o.vendor}" data-tool="${o.toolKey}" style="--ak-d:${d}s;--ak-s:${s}${D ? `;${D.vars}` : ''}">`
      + hit + shadow
      + (boat ? boat.boatBack(team) : '')
      + `<g class="propsB">${pup.propsB}</g>`
      + `<g class="rig-banner ak-std">${banner}</g>`
      + `<g class="ak-mirror">${pup.body}</g>`
      + (boat ? boat.boatFront(team).replace(BOAT_OAR, '') : '')
      + `<g class="propsF">${pup.propsF}</g>`
      + '</g>';
  }

  // figure.render (CONTRACT §3.1): postać albo — u statusu royal, gdy jest escort.js — król z eskortą. Nigdy nie rzuca.
  function render(opts = {}) {
    try {
      const o = { ...opts };
      if (api.escort) {
        let tier = o.tier;
        if (!TIERS.includes(tier)) { try { tier = window.modelInfo?.(o.vendor, o.model)?.tier; } catch (e) { tier = ''; } }
        if (tier === 'royal' && !o.lite) { // tryb lekki: król bez eskorty
          const out = api.escort({ ...o, tier }, { figure, puppet });
          if (out) return out;
        }
      }
      return figure(o);
    } catch (e) {
      warnOnce(`[AkRig] render: ${e?.message || e}`);
      return '';
    }
  }

  // ---------- poza zapasowa ----------
  // Spartanin stoi swobodnie i oddycha. To klip act '*' dla każdej czynności bez własnego klipu (pliki klipów jeszcze
  // puste); clips/idle.js rejestruje później własny klip act '*', który go zastępuje.
  R.clip('stand', {
    act: '*',
    dur: 6.4,
    keys: [
      { t: 0, hip: [-0.2, -15.72], lean: 1, head: -1, footN: [1.9, 0], footF: [-1.8, 0], handN: [1.9, -14.4], handNa: -8, handF: [-1.7, -14.5], handFa: 6 },
      { t: 3.2, hip: [-0.1, -15.62], lean: 2.2, head: -3, handN: [2.1, -14.6], handNa: -10, handF: [-1.5, -14.65], handFa: 4 },
      { t: 6.4, hip: [-0.2, -15.72], lean: 1, head: -1, handN: [1.9, -14.4], handNa: -8, handF: [-1.7, -14.5], handFa: 6 },
    ],
  });

  const api = Object.assign(R, {
    ...pre,
    ready: !off,
    render,
    figure,
    puppet,
    part,
    prop,
    css,
    defs,
    loadTool,
    props: PROPS,
    partsRaw: RAW,
    kit: pre.kit || {},
    enrich,
    whenBaked,
    partSvg,
    weaveDef,
    // malowane części rastrowe (parts/base.js, K.spr): adres pliku i czy wolno ich użyć (?paint=0 i wypiek: wektor)
    paintUrl,
    paintOn: () => !noPaint && !K.collecting,
    tintHref: (it, key, team) => tinted(it, key, team),
    // barwienie maski rekwizytu (props.js) w tym samym wątku roboczym co części: Promise<Blob>
    tintProp: (f, m, team) => tintBlob(f, m, team, false, true),
    tintOff: offDone,
  });
  window.AkRig = api;
})();
