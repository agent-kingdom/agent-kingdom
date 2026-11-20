'use strict';
// Naparstkowo, lalka: Przystań Paczek (act-harbor, spec §C.8). Nosiciel w pętli staje z paczką przy piersi na 1,4 s:
// przysiada z prostymi plecami, opiera się na flagi-szpilce wbitej grotem w deski, stawia paczkę przed palcami,
// przybija metkę płaską dłonią (klaps), chwyta paczkę i wstaje z nóg — na 1,4 s jest znów w pozie startowej noszenia
// (carry.js, wariant „hug”), więc odchodzi bez skoku. Silnik wstrzymuje nosiciela tylko na 1,4 s (loopPauseMs),
// dlatego klip ma sync: true (zaczyna od t = 0 przy każdym wejściu).
// Wersja długa (od 1,6 s; widzą ją legenda i postać bez pętli, z flagą wbitą za plecami, więc obie dłonie są wolne):
// znowu odkłada paczkę i przyciska ją kolanem, dwa razy owija sznurkiem (sznurek biegnie od palców do wierzchu,
// po każdym okrążeniu zostaje na paczce nowa nitka), zawiązuje kokardkę dwoma pociągnięciami na boki, przybija metkę
// i podnosi paczkę oburącz do piersi (domknięcie pętli).
//
// Paczka to ładunek silnika (toolKey parcel w slocie kości cargo), więc tutaj porusza nią kanał cargo: klip liczy jej
// położenie w świecie (przy piersi jak w carry albo na deskach) i przelicza na układ tułowia. Metka, sznurek, nitki
// i kokardka to rekwizyty z klatkami liczonymi z tego samego położenia paczki, więc trzymają się jej boku.
(() => {
  const NR = window.NapRig;
  const B = window.NP_RIG_BONES;
  const D = window.NpDraw;
  if (!NR || typeof NR.clip !== 'function' || !B || !D) return;

  // Bez ruchu (prefers-reduced-motion) rekwizyt nie ma klatek, więc stałby w (0,0). Dlatego rysunek dostaje na stałe
  // transformację z t = 0 (atrybut SVG), a każda klatka anim kończy się jej odwrotnością: w ruchu wynik jest ten sam.
  function still(props) {
    const fns = (tr) => [...tr.matchAll(/(\w+)\(([^)]*)\)/g)].map(([, f, a]) => [f, a.split(',').map((v) => parseFloat(v))]);
    for (const p of Object.values(props)) {
      if (!p.anim) continue;
      const t0 = p.anim['0%'] ?? Object.values(p.anim)[0];
      const list = fns(t0);
      const attr = list.map(([f, a]) => `${f}(${a.join(',')})`).join(' ');
      const inv = list.slice().reverse().map(([f, a]) => {
        if (f === 'translate') return `translate(${-a[0]}px,${-(a[1] || 0)}px)`;
        if (f === 'rotate') return `rotate(${-a[0]}deg)`;
        if (f === 'scale') return `scale(${1 / a[0]},${1 / (a[1] ?? a[0])})`;
        return '';
      }).join(' ');
      const body = p.svg;
      p.svg = typeof body === 'function' ? (c) => `<g transform="${attr}">${body(c)}</g>` : `<g transform="${attr}">${body}</g>`;
      p.anim = Object.fromEntries(Object.entries(p.anim).map(([q, v]) => [q, `${v} ${inv}`])); // nowy obiekt: klatki bywają wspólne
    }
    return props;
  }

  const RAD = Math.PI / 180;
  const rd = (v) => Math.round(v * 100) / 100;
  const mix = (a, b, f) => a + (b - a) * f;
  const lerpV = (a, b, f) => a.map((v, i) => mix(v, b[i], f));
  const clamp01 = (f) => Math.max(0, Math.min(1, f));
  const smooth = (f) => { const x = clamp01(f); return x * x * (3 - 2 * x); };
  const EASE = { s: smooth, in: (f) => f * f * f, out: (f) => 1 - (1 - f) ** 3, l: (f) => f };
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  // Nadgarstek, przy którym punkt chwytu dłoni (kąt a) trafia w punkt p.
  const wristFor = (p, a) => sub(p, rotv(B.grip, a));

  const DUR = 9.6;
  const STEP = 0.05;
  const CARGO = [5.6, -3.2]; // slot ładunku względem pasa (skeleton.js)
  const HALF = [4, 3.5]; // pół paczki (D.parcel: 8 × 7 u)
  const GROUND = [8.4, -HALF[1]]; // środek paczki postawionej przed palcami

  // Poza startowa = noszenie „hug” z carry.js: paczka przy piersi, bliższa dłoń pod nią, dalsza trzyma flagę.
  const HUG = { cargo: [2.9, 0.9, -2], hold: [-2.2, 4.2], handA: -88 };
  const FLAG_G = window.NpLoco?.FLAG_G || [4.4, -13.5];
  const FLAG_A = window.NpLoco?.FLAG_A ?? -80;
  const PLANT_G = [2.9, -12.05]; // flaga oparta grotem o deski (grot 12 u pod chwytem, szpilka +6°)

  // Ujęcia: pominięte pole trzyma poprzednią wartość. pc: 0 — paczka przy piersi, 1 — na deskach (s: przesunięcie
  // w świecie po postawieniu, np. dociśnięcie). n, f: chwyt bliższej i dalszej dłoni (null: dłoń przy paczce wg hugN).
  const REST = {
    hip: [0.3, -9.7], lean: -4, head: 3, footN: [2.4, 0], footF: [-2.0, 0], footNa: 0, footFa: 0,
    pc: 0, n: 'hug', na: null, f: FLAG_G, fa: FLAG_A, squash: 1, kneeN: 1,
  };
  const SQUAT = { hip: [-1.0, -6.6], lean: 30, head: 2, footN: [2.9, 0], footF: [-2.3, 0], footFa: 22 };
  // Chwyty na paczce są w jej układzie (środek w 0,0), więc dłoń jedzie z paczką, gdy ta zjeżdża albo wstaje.
  const top = (dx, dy = 0) => ({ r: [dx, -HALF[1] + dy] }); // punkt na wierzchu paczki
  const face = (dx, dy) => ({ r: [dx, dy] }); // punkt na boku paczki (od środka)
  const POSES = [
    { t: 0, ...REST },
    // przysiad: biodra w tył, plecy proste, paczka zjeżdża przed palce, flaga grotem w deski jak laska
    { t: 0.22, hip: [-0.4, -8.6], lean: 14, head: 10, f: [3.4, -12.8], fa: -50 },
    { t: 0.5, ...SQUAT, pc: 1, n: top(-2.6, -0.2), na: -40, f: PLANT_G, fa: -40, e: 'out' },
    // dłoń w górę, klaps płaską dłonią w metkę (0,85), odbicie
    { t: 0.7, n: face(-0.2, -6.4), na: -30, head: 6, lean: 28 },
    { t: 0.84, n: face(-0.8, -1.4), na: -12, e: 'in' },
    { t: 0.9, squash: 1 },
    { t: 0.98, n: face(-0.4, -2.2), na: -18, squash: 1, e: 'out' },
    // chwyta paczkę od spodu i wstaje z nóg; paczka idzie z dłonią do piersi
    { t: 1.1, n: face(-HALF[0] + 0.5, -2.0), na: -22, lean: 31, head: 10 },
    { t: 1.25, hip: [-0.2, -8.3], lean: 10, pc: 0.5, n: face(-HALF[0] + 0.3, -0.4), na: -40, head: 6 },
    { t: 1.4, ...REST, e: 's' },
    { t: 1.6, ...REST },
    // ===== wersja długa =====
    // odkłada znowu, oburącz, i przyciska kolanem
    { t: 1.95, hip: [-0.3, -8.3], lean: 12, pc: 0.5, n: face(-HALF[0] + 0.3, -0.4), na: -40, head: 6 },
    { t: 2.3, ...SQUAT, footFa: 0, footN: [3.6, 0], pc: 1, n: top(0.6, -0.1), na: -36, f: top(-2.4, -0.1), fa: -20, head: 16 },
    { t: 2.7, hip: [-0.2, -6.0], lean: 26, kneeN: 1 },
    { t: 3.2, n: top(1.0, -1.4), na: -30, f: top(-2.6, -0.2), head: 12 },
  ];
  // Sznurek: dwa okrążenia po 0,8 s (dłoń po elipsie nad wierzchem, łokieć przełącza się), dalsza trzyma koniec.
  const LOOP0 = 3.4;
  for (let r = 0; r < 2; r++) {
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * 2 * Math.PI;
      POSES.push({ t: rd(LOOP0 + r * 1.4 + (i / 8) * 0.8), n: top(1.0 + 2.2 * Math.sin(a), -1.4 - 1.5 * (1 - Math.cos(a)) * 0.5 + 0.9 * Math.sin(a * 2) * 0), na: rd(-30 - 30 * Math.sin(a)), head: rd(12 + 4 * Math.sin(a)), e: 'l' });
    }
    // po okrążeniu dociąga sznurek w dół (napięcie) i chwilę patrzy
    POSES.push({ t: rd(LOOP0 + r * 1.4 + 1.0), n: top(1.6, -0.3), na: -20, head: 18, e: 'out' });
    POSES.push({ t: rd(LOOP0 + r * 1.4 + 1.3), n: top(1.0, -1.4), na: -30, head: 13 });
  }
  POSES.push(
    // kokardka: obie dłonie nad wierzchem, dwa pociągnięcia na boki
    { t: 6.5, n: top(0.4, -1.6), na: -60, f: top(-0.6, -1.7), fa: -40, lean: 28, head: 16 },
    { t: 6.72, n: top(2.0, -1.2), f: top(-2.2, -1.3), e: 'out' },
    { t: 6.9, n: top(0.6, -1.8), f: top(-0.8, -1.9) },
    { t: 7.12, n: top(2.1, -1.0), f: top(-2.3, -1.1), e: 'out' },
    { t: 7.4, n: top(0.6, -3.0), na: -40, f: top(-2.4, -0.2), fa: -20, head: 12 },
    // metka z przodu: klaps
    { t: 7.75, n: face(-0.2, -6.0), na: -30, head: 20 },
    { t: 7.9, n: face(-0.8, -1.4), na: -12, e: 'in' },
    { t: 7.96, squash: 1 },
    { t: 8.06, n: face(-0.4, -2.2), na: -18, squash: 1, e: 'out' },
    // podnosi oburącz i wstaje: domknięcie pętli
    { t: 8.4, n: face(-HALF[0] + 0.5, -2.0), na: -22, f: top(-2.8, 0.2), fa: -30, lean: 31, head: 10 },
    { t: 8.6, hip: [-1.1, -6.4] },
    { t: 9.05, hip: [-0.3, -8.2], lean: 12, pc: 0.5, n: face(-HALF[0] + 0.3, -0.4), na: -40, f: top(-1.8, -0.1), fa: -20, head: 6 },
    { t: DUR, ...REST },
  );

  const filled = [];
  POSES.sort((a, b) => a.t - b.t).forEach((p, i) => {
    const prev = i ? filled[i - 1] : {};
    filled.push({ ...prev, ...p, e: p.e || 's' });
  });
  const lerpAny = (a, b, f) => (Array.isArray(a) && Array.isArray(b) ? lerpV(a, b, f) : typeof a === 'number' && typeof b === 'number' ? mix(a, b, f) : f < 0.5 ? a : b);
  function poseAt(t) {
    let i = 0;
    while (i < filled.length - 2 && filled[i + 1].t <= t) i += 1;
    const a = filled[i];
    const b = filled[i + 1];
    const f = EASE[b.e]((t - a.t) / Math.max(1e-6, b.t - a.t));
    const out = { A: a, B: b, fr: f };
    for (const k of Object.keys(b)) if (k !== 't' && k !== 'e') out[k] = lerpAny(a[k], b[k], f);
    return out;
  }

  // Paczka w świecie: przy piersi (wg pozy) albo na deskach; przejście wygładzone. Zwraca [x, y, kąt].
  const chestOf = (hip, lean) => {
    const waist = add(hip, B.torsoAt);
    const c = add(waist, rotv(add(CARGO, [HUG.cargo[0], HUG.cargo[1]]), lean));
    return [c[0], c[1], lean + HUG.cargo[2]];
  };
  // Bliższa dłoń „hug”: chwyt pod paczką przy piersi (jak carry.js).
  const hugN = (box) => {
    const g = add([box[0], box[1]], rotv(HUG.hold, box[2]));
    return { g, a: HUG.handA + box[2] };
  };

  const keys = [];
  const A = { label: {}, string: {}, wrap1: {}, wrap2: {}, bow: {} };
  const n = Math.round(DUR / STEP);
  for (let k = 0; k <= n; k++) {
    const t = k === n ? DUR : rd(k * STEP);
    const p = poseAt(t === DUR ? 0 : t);
    const ch = chestOf(p.hip, p.lean);
    const s = smooth(p.pc);
    const box = [mix(ch[0], GROUND[0], s), mix(ch[1], GROUND[1], s), mix(ch[2], 0, s)];
    // Dłoń bliższa: hug przy piersi, inaczej chwyt z ujęcia; między nimi płynnie (dłoń nie odrywa się od paczki).
    const resolve = (v, a, fallback) => {
      if (v === 'hug') return hugN(box);
      if (v && v.r) return { g: add([box[0], box[1]], rotv(v.r, box[2])), a: (a ?? fallback) + box[2] };
      return { g: v, a: a ?? fallback };
    };
    const nA = resolve(p.A.n, p.A.na, -40);
    const nB = resolve(p.B.n, p.B.na, -40);
    const ng = lerpV(nA.g, nB.g, p.fr);
    const na = mix(nA.a, nB.a, p.fr);
    const fA = resolve(p.A.f, p.A.fa, -30);
    const fB = resolve(p.B.f, p.B.fa, -30);
    const fg = lerpV(fA.g, fB.g, p.fr);
    const fa = mix(fA.a, fB.a, p.fr);
    // Paczka niesiona dłonią w chwili wstawania (1,1–1,4 i 8,4–9,6): idzie z ujęcia do piersi razem z pozą.
    const cargoLocal = (() => {
      const waist = add(p.hip, B.torsoAt);
      const loc = sub(rotv(sub([box[0], box[1]], waist), -p.lean), CARGO);
      return [rd(loc[0]), rd(loc[1] + (1 - p.squash) * HALF[1]), rd(box[2] - p.lean)];
    })();
    keys.push({
      t,
      ease: 'linear',
      hip: p.hip.map(rd),
      lean: rd(p.lean),
      head: rd(p.head),
      footN: p.footN.map(rd),
      footF: p.footF.map(rd),
      footNa: rd(p.footNa),
      footFa: rd(p.footFa),
      kneeN: 1,
      handN: wristFor(ng, na).map(rd),
      handNa: rd(na),
      handF: wristFor(fg, fa).map(rd),
      handFa: rd(fa),
      cargo: cargoLocal,
      cape: rd(-p.lean * 0.15),
    });
    const pct = `${rd((t / DUR) * 100)}%`;
    const base = `translate(${rd(box[0])}px,${rd(box[1])}px) rotate(${rd(box[2])}deg)`;
    const sq = `translate(0px,${rd((1 - p.squash) * HALF[1])}px) scale(1,${rd(p.squash)})`;
    A.label[pct] = `${base} ${sq}`;
    A.wrap1[pct] = `${base} ${sq}`;
    A.wrap2[pct] = `${base} ${sq}`;
    A.bow[pct] = `${base} translate(0.3px,${rd(-HALF[1] + (1 - p.squash) * 2 * HALF[1])}px) scale(${rd(t > 6.6 && t < 7.3 ? 0.85 + 0.15 * Math.abs(Math.sin(((t - 6.6) / 0.38) * Math.PI)) : 1)})`;
    // Sznurek od wierzchu paczki do palców bliższej dłoni.
    const tip = add(ng, rotv([0, 0.9], na));
    const from = [box[0] + 0.3, box[1] - HALF[1]];
    const dx = tip[0] - from[0];
    const dy = tip[1] - from[1];
    A.string[pct] = `translate(${rd(from[0])}px,${rd(from[1])}px) rotate(${rd(Math.atan2(dy, dx) / RAD)}deg) scale(${rd(Math.max(0.05, Math.hypot(dx, dy)))},1)`;
  }
  // Klatki widoczności: metka po klapsie, sznurek w czasie owijania, nitki po każdym okrążeniu, kokardka po wiązaniu.
  const at = (t) => keys.reduce((best, k) => (Math.abs(k.t - t) < Math.abs(best.t - t) ? k : best), keys[0]);
  const mark = (t, key, names) => { const k = at(t); k[key] = [...(k[key] || []), ...names]; };
  mark(0, 'hide', ['label', 'string', 'wrap1', 'wrap2', 'bow']);
  mark(0.85, 'show', ['label']);
  mark(1.6, 'hide', ['label']);
  mark(3.3, 'show', ['string']);
  mark(LOOP0 + 1.0, 'show', ['wrap1']);
  mark(LOOP0 + 2.4, 'show', ['wrap2']);
  mark(6.45, 'hide', ['string']);
  mark(7.15, 'show', ['bow']);
  mark(7.9, 'show', ['label']);

  // ---------- rekwizyty (układ paczki: środek w 0,0) ----------
  // Metka: kremowa przywieszka z oczkiem i dwiema kreskami (bez liter), przypięta na lewym dole boku paczki.
  const LABEL = `<g transform="translate(-2.3,1.5) rotate(-6)">${D.olP('M-1.5,-1 L1.3,-1 L1.8,0 L1.3,1 L-1.5,1 Z')}`
    + '<path d="M-1.5,-1 L1.3,-1 L1.8,0 L1.3,1 L-1.5,1 Z" fill="#fbf4e2" stroke="#8a6a4f" stroke-width=".26" stroke-linejoin="round"/>'
    + '<circle cx="1.1" cy="0" r=".26" fill="none" stroke="#8a6a4f" stroke-width=".18"/>'
    + '<path d="M-1.1,-.35 L.5,-.35 M-1.1,.35 L.1,.35" stroke="#b39b78" stroke-width=".22" stroke-linecap="round"/>'
    + '<path d="M-1.5,-1 L-1.5,1" stroke="#e8705a" stroke-width=".4"/></g>';
  const STRING = '<path d="M0,0 L1,0" stroke="#efe0bd" stroke-width=".34" stroke-linecap="round" vector-effect="none"/>';
  const WRAP = (x) => `<path d="M${x},-3.5 L${x},3.5" stroke="#efe0bd" stroke-width=".46" stroke-linecap="round"/><path d="M${x - 0.12},-3.4 L${x - 0.12},3.4" stroke="#a88152" stroke-width=".14"/>`;
  const BOW = '<path d="M0,0 C-1.6,-1.9 -3.1,-.9 -2.3,.1 C-1.7,.8 -.6,.3 0,0 C.6,.3 1.7,.8 2.3,.1 C3.1,-.9 1.6,-1.9 0,0 Z" fill="#e8705a" stroke="#9c4a39" stroke-width=".26" stroke-linejoin="round"/>'
    + '<path d="M-.2,.1 L-1.1,1.9 M.2,.1 L1.2,1.8" stroke="#e8705a" stroke-width=".4" stroke-linecap="round"/><circle r=".45" fill="#c95a46"/>';

  NR.clip('harbor', {
    act: 'harbor',
    dur: DUR,
    sync: true,
    props: still({
      wrap1: { z: 'propsF', svg: WRAP(-1.6), anim: A.wrap1 },
      wrap2: { z: 'propsF', svg: WRAP(2.2), anim: A.wrap2 },
      label: { z: 'propsF', svg: LABEL, anim: A.label },
      bow: { z: 'propsF', svg: BOW, anim: A.bow },
      string: { z: 'propsF', svg: STRING, anim: A.string },
    }),
    keys: NR.unslide ? NR.unslide(keys) : keys,
  });
})();
