'use strict';
// Ateny: malowana lalka ze stawami na wspólnym silniku core/rig.js (window.KISRig, dokumentacja: docs/RIG.md). Każda kość
// to <g> z animacją CSS, każda część to <image> w pełnej rozdzielczości. Klipy (rig/clips/*.js) dają punkty docelowe
// dłoni, stóp i miednicy; silnik je próbkuje, liczy kinematykę odwrotną i wstawia gotowe @keyframes, więc w klatce nie
// działa żaden JS. Tu zostaje tylko to, co ateńskie: części z obrazów i ich farbowanie na kolor drużyny, łachmany
// ubogiego, lektyka dostojnika (litter.js), flaga (flag.js), łódź rejsu.
//   AtRig.clip(name, def)   rejestruje klip (pola: docs/RIG.md §Klipy)
//   AtRig.compile()         liczy wszystkie klipy i wstawia <style>; render() woła je sam, gdy coś się zmieniło
//   AtRig.render(opts)      znaczniki postaci: { color, hero, toolKey, seed, zzz, boat, vendor, model, tier }
//   AtRig.puppet(opts)      sama lalka bez cienia i flagi (lektyka): { tier, team } → { body, propsB, propsF }
//   AtRig.poseAt(name, u)   stawy klipu w ułamku pętli u (podgląd, sprawdzanie kontaktu narzędzia)
//   AtRig.ik2(...)          czysta funkcja IK dwóch kości
//   AtRig.whenBaked()       Promise: kolejka farbowania pusta
//   AtRig.parts, .clips     dane części i klipy
(() => {
  const DIR = new URL('.', document.currentScript?.src || location.href).pathname;
  const K = window.KISRig;

  // ---------- dane części ----------
  // parts-data.js wczytuje się przed tym plikiem; zestawy strojów (sets/*.js) dopisują się do tego samego obiektu.
  if (!window.AT_RIG_PARTS) window.AT_RIG_PARTS = { missing: true, px: 29, sets: {}, bones: null };
  const parts = () => window.AT_RIG_PARTS;

  // ---------- farbowanie ----------
  // Części dye: true wypiekamy leniwie na kolor drużyny. Na mapie najpierw szybki wypiek w 1/4 rozdzielczości (wystarcza
  // do k · 1,45 · dpr ≈ 7 px/u), więc po ułamku sekundy postać ma właściwą barwę, a pełna rozdzielczość dochodzi tylko dla
  // części widocznych na ekranie po przybliżeniu. Podgląd (dev/) piecze od razu w pełnej. Filtrów CSS na obrazach nie ma.
  const IS_MAP = typeof location !== 'undefined' && !/\/dev\//.test(location.pathname);
  const LOW = 0.25;
  const THREADS = Math.min(3, Math.max(1, (globalThis.navigator?.hardwareConcurrency || 2) - 1));
  const bakedUrl = new Map(); // `${plik}|${kolor}` → blob URL
  const bakedScale = new Map(); // ten sam klucz → skala wypieku
  const queued = new Set();
  const queue = [];
  let pumping = null;
  const srcOf = (f) => (f.startsWith('data:') || f.startsWith('/') ? f : `${DIR}${f}`);
  let warnOnce = (msg) => console.warn(msg); // podmieniane na warnOnce instancji niżej

  const absUrl = (f) => (f.startsWith('data:') ? f : new URL(srcOf(f), location.href).href);
  // Wypiek jednego pliku: ta sama funkcja działa w wątku roboczym (wtedy nie czeka na klatki mapy) i, jako zapas, na głównym.
  async function recolorFile(url, team, cloth, recolor, scale) {
    const bmp = await createImageBitmap(await (await fetch(url)).blob());
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const cv = new OffscreenCanvas(w, h);
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h);
    recolor(px.data, team, cloth);
    ctx.putImageData(px, 0, 0);
    return cv.convertToBlob({ type: 'image/webp', quality: 0.92 });
  }
  // Odpowiedź wątku czeka na wolną chwilę głównego wątku, więc wątek dostaje kilka zadań naraz: inaczej przy zajętej mapie
  // wypiek szedłby w tempie klatek (zmierzone: 75 z 86 części po 8 s mimo małych obrazów).
  const workers = []; // undefined: jeszcze nie próbowano, null: nie ma wątku
  const pending = new Map(); // nr zadania → { i, res, rej }
  let jobId = 0;
  function bakeWorker(i) {
    if (workers[i] !== undefined) return workers[i];
    workers[i] = null;
    try {
      const body = `${window.Art.atRecolorSrc}\nconst recolorFile = ${recolorFile};\n`
        + 'onmessage = async ({ data: { id, url, team, cloth, scale } }) => { try { postMessage({ id, blob: await recolorFile(url, team, cloth, recolorPixels, scale) }); } catch (e) { postMessage({ id, error: String(e) }); } };';
      const w = new Worker(URL.createObjectURL(new Blob([body], { type: 'text/javascript' })));
      w.onmessage = ({ data }) => {
        const p = pending.get(data.id);
        pending.delete(data.id);
        if (data.blob) p?.res(data.blob);
        else p?.rej(new Error(data.error));
      };
      w.onerror = (e) => {
        workers[i] = null;
        for (const [id, p] of pending) {
          if (p.i !== i) continue;
          pending.delete(id);
          p.rej(e);
        }
      };
      workers[i] = w;
    } catch (e) { /* zostaje główny wątek */ }
    return workers[i];
  }
  const inWorker = (w, i, msg) => new Promise((res, rej) => {
    const id = ++jobId;
    pending.set(id, { i, res, rej });
    w.postMessage({ id, ...msg });
  });
  async function bakeOne({ f, team, cloth, scale }, i) {
    const recolor = window.Art?.atRecolor;
    if (!recolor) return;
    const key = `${f}|${team}`;
    if ((bakedScale.get(key) || 0) >= scale) return;
    const url = absUrl(f);
    const w = bakeWorker(i % THREADS);
    const onMain = () => recolorFile(url, team, cloth, recolor, scale);
    const blob = await (w ? inWorker(w, i % THREADS, { url, team, cloth, scale }).catch(onMain) : onMain());
    const out = URL.createObjectURL(blob);
    const old = bakedUrl.get(key);
    bakedUrl.set(key, out);
    bakedScale.set(key, scale);
    document.querySelectorAll(`image[data-tc="${team}"]`).forEach((el) => {
      if (el.dataset.rf === f) el.setAttribute('href', out);
    });
    if (old) URL.revokeObjectURL(old);
  }
  async function pump(i) {
    while (queue.length) {
      const job = queue.shift();
      try {
        await bakeOne(job, i);
      } catch (e) {
        warnOnce(`[AtRig] farbowanie ${job.f.slice(0, 60)}: ${e?.message || 'błąd'}`);
      }
    }
  }
  function startPump() {
    pumping ||= Promise.all(Array.from({ length: THREADS * 4 }, (_, i) => pump(i))).then(() => {
      pumping = null;
      if (queue.length) startPump();
    });
  }
  // Część statusu idzie na początek kolejki, część stroju czynności (later) i pełna rozdzielczość na koniec.
  function wantBake(part, team, later, scale = IS_MAP ? LOW : 1) {
    const key = `${part.f}|${team}`;
    const qk = `${key}|${scale}`;
    if ((bakedScale.get(key) || 0) >= scale || queued.has(qk)) return;
    queued.add(qk);
    const job = { f: part.f, team, cloth: part.dye !== 'blue', scale };
    if (later) queue.push(job);
    else queue.unshift(job);
    startPump();
  }
  const whenBaked = async () => {
    while (pumping) await pumping; // eslint-disable-line no-await-in-loop
  };

  // Po przybliżeniu widoczne części przechodzą na pełną rozdzielczość (silnik woła onScan dla każdej postaci z widoku).
  function sharpen(g, { k, off }) {
    const dpr = window.devicePixelRatio || 1;
    const sharp = k * 1.45 * dpr > parts().px * LOW * 0.9;
    if (off || !sharp) return;
    for (const el of g.querySelectorAll('.rig image[data-tc]')) {
      if (bakedScale.get(`${el.dataset.rf}|${el.dataset.tc}`) >= 1 || getComputedStyle(el).display === 'none') continue;
      wantBake({ f: el.dataset.rf, dye: el.dataset.dye || true }, el.dataset.tc, true, 1);
    }
  }

  const f2 = (v) => Math.round(v * 100) / 100;
  // <image> części; ax, ay to staw w px, więc obraz leży tak, że staw wypada w (0,0) kości.
  function partTag(part, team, cls, later) {
    const px = parts().px;
    let href = srcOf(part.f);
    let data = '';
    if (part.dye && team) {
      wantBake(part, team, later);
      href = bakedUrl.get(`${part.f}|${team}`) || href;
      data = ` data-rf="${part.f}" data-tc="${team}"${part.dye === 'blue' ? ' data-dye="blue"' : ''}`;
    }
    return `<image${cls ? ` class="${cls}"` : ''}${data} href="${href}" x="${f2(-part.ax / px)}" y="${f2(-part.ay / px)}" width="${f2(part.w / px)}" height="${f2(part.h / px)}" preserveAspectRatio="none"/>`;
  }
  // Część może też być wektorem (svg), jak u stylów bez obrazów: wtedy rysuje ją silnik.
  const drawPart = (part, ctx) => (part.f ? partTag(part, ctx.team, ctx.cls, ctx.later) : `<g${ctx.cls ? ` class="${ctx.cls}"` : ''}>${typeof part.svg === 'function' ? part.svg(ctx) || '' : part.svg || ''}</g>`);

  // Rekwizyt bez svg: część z obrazu (parts.props) albo narzędzie z art.js.
  function propPart(p, ctx) {
    const P = parts();
    const part = P.props?.[p.src] || P.sets?.props?.[p.src];
    if (part) return partTag(part, ctx?.team, '', ctx?.bake);
    const v = typeof window.Art?.atToolBare === 'function' ? window.Art.atToolBare(p.src) : '';
    return v ? `<g transform="translate(0,-11.2)">${v}</g>` : '';
  }

  // Ubogi pracuje we własnych łachmanach: strój czynności (fartuch, strój wioślarza) zrównywał go ze skromnym.
  const POOR_KEEPS = '.rig-poor .rs{display:none!important}.rig-poor image[class*="rb-"]{display:inline!important}';

  const R = K.create({
    ns: 'rig',
    pfx: 'r',
    scope: '', // jeden styl na stronie; Ateny mają własne, niezakresowe nazwy (rig-*), więc bez zakresu, jak dotąd
    theme: 'ateny',
    tag: 'AtRig',
    styleId: 'at-rig-clips',
    css: POOR_KEEPS,
    baseCss: false, // stałe reguły lalki są w rig/rig.css
    bones: () => parts().bones,
    parts,
    drawPart,
    propPart,
    // Rekwizyty lektyki tylko u dostojnika.
    skipProps: (c, ctx) => c.selector?.includes('.lit-') && ctx.tier !== 'royal',
    pairs: [['spar-a', 'spar-b']],
    onScan: sharpen,
    render: {
      defaults: { boat: true, vendor: 'claude' },
      // Fable niosą na lektyce: dostojnik, czterech tragarzy i baldachim (rig/litter.js).
      alt: ({ tier, team, hero, toolKey, seed, zzz, boat, vendor, model, effort }) => (tier === 'royal' && api.litter
        ? api.litter({ color: team, hero, toolKey, seed, zzz, boat, vendor, model, effort }) : null),
      layers({ team, hero, boat, vendor, model, effort, tier, zzz }) {
        const A = window.Art;
        const withBoat = boat && typeof A?.boatBack === 'function' && typeof A?.boatFront === 'function';
        // Łódź jak dotąd: rzemieślnik jest mniejszy, więc jego łódź dostaje skalę wyrównującą do przycumowanej.
        const k = hero ? 1 : Math.round((1.45 / 1.1) * 1000) / 1000;
        const sc = k === 1 ? '' : ` scale(${k})`;
        return {
          back: withBoat ? `<g${sc ? ` transform="${sc.trim()}"` : ''}>${A.boatBack(team)}</g>` : '',
          front: withBoat ? `<g class="boat-front-wrap"${sc ? ` transform="${sc.trim()}"` : ''}>${A.boatFront(team)}</g>` : '',
          banner: api.banner?.({ color: team, vendor, model, effort, tier, hero }) || '',
          over: zzz ? '<g class="zzz"><text x="-20" y="-12">z</text><text x="-14" y="-21">z</text><text x="-8" y="-31">Z</text></g>' : '',
        };
      },
    },
  });
  warnOnce = R.warnOnce;

  // Ten sam obiekt co instancja silnika (klipy, kompilacja, lalka), z ateńskimi dodatkami: banner (flag.js),
  // litter (litter.js) i legend (legend.js) dopisują się do niego same.
  const api = Object.assign(R, { whenBaked, partTag });
  window.AtRig = api;
})();
