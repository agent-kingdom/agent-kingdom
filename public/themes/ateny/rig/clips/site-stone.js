'use strict';
// Kucie kamienia przy budowie (site, wariant 1). Kamieniarz w wykroku przy bloku marmuru: dłuto w dalszej dłoni, drewniany
// młotek w bliższej. Stuka krótkimi seriami z przedramienia i nadgarstka, tułów stoi, dłuto idzie wzdłuż krawędzi, po
// trafieniu lecą odpryski i pył. W przerwie zdmuchuje pył, odkłada młotek, prostuje plecy z dłonią na krzyżu, przenosi
// ciężar i wraca do bloku. Punkty pracy liczone są z geometrii narzędzi, więc ostrze i obuch trafiają dokładnie.
(() => {
  const r2 = (v) => Math.round(v * 100) / 100;
  const rad = (d) => (d * Math.PI) / 180;

  // ---------- blok marmuru ----------
  const BLOCK = { x0: 7.9, x1: 19.4, y0: -1.3, y1: -12.4, dx: 2.6, dy: -2 };
  const blockSvg = () => {
    const { x0, x1, y0, y1, dx, dy } = BLOCK;
    let seed = 4711;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const span = (a, b) => a + (b - a) * rnd();
    const P = (pts) => pts.map(([x, y]) => `${r2(x)},${r2(y)}`).join(' ');
    let s = '<defs>'
      + '<linearGradient id="at-ss-f" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#b9b09d"/><stop offset=".45" stop-color="#d3cbba"/><stop offset="1" stop-color="#e6dfd0"/></linearGradient>'
      + '<linearGradient id="at-ss-t" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#e8e2d4"/><stop offset="1" stop-color="#fbf8f1"/></linearGradient>'
      + '<linearGradient id="at-ss-s" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#f4f0e6"/><stop offset="1" stop-color="#ddd5c5"/></linearGradient>'
      + '<radialGradient id="at-ss-g"><stop offset="0" stop-color="#1e1408" stop-opacity=".42"/><stop offset=".7" stop-color="#1e1408" stop-opacity=".2"/><stop offset="1" stop-color="#1e1408" stop-opacity="0"/></radialGradient>'
      + '</defs>';
    // cień na ziemi, pod belkami
    s += `<ellipse cx="${r2((x0 + x1) / 2 + 1.6)}" cy="-.2" rx="${r2((x1 - x0) / 2 + 4.6)}" ry="2.5" fill="url(#at-ss-g)"/>`;
    // belki podkładowe widziane od czoła
    for (const bx of [x0 + 1.4, x1 - 3]) {
      s += `<path d="M${r2(bx)},-1.5 h2.5 l.5,-.42 v1.42 l-.5,.5 h-2.5 Z" fill="#6d4e2e" stroke="#35230f" stroke-width=".12" stroke-linejoin="round"/>`
        + `<rect x="${r2(bx)}" y="-1.5" width="2.5" height="1.5" fill="#8d6a42" stroke="#35230f" stroke-width=".12"/>`
        + `<path d="M${r2(bx + 0.4)},-1.1 q.9,.5 1.8,0 M${r2(bx + 0.4)},-.55 q.9,.4 1.8,0" fill="none" stroke="#5b3f22" stroke-width=".09"/>`;
    }
    // bok od strony światła, góra i front
    s += `<polygon points="${P([[x1, y0], [x1 + 0.1, y1], [x1 + dx, y1 + dy], [x1 + dx, y0 + dy]])}" fill="url(#at-ss-s)"/>`;
    s += `<polygon points="${P([[x0, y1], [x1 + 0.1, y1], [x1 + dx, y1 + dy], [x0 + dx, y1 + dy]])}" fill="url(#at-ss-t)"/>`;
    s += `<polygon points="${P([[x0, y0], [x1, y0], [x1 + 0.1, y1], [x0 - 0.08, y1]])}" fill="url(#at-ss-f)"/>`;
    // płaszczyzny ociosu na froncie
    for (let i = 0; i < 26; i++) {
      const cx = span(x0 + 0.5, x1 - 0.5);
      const cy = span(y1 + 1.8, y0 - 0.4);
      const w = span(0.8, 2.2);
      const h = span(0.6, 1.5);
      const pts = [[cx - w, cy - h * 0.3], [cx - w * 0.2, cy - h], [cx + w, cy - h * 0.4], [cx + w * 0.7, cy + h * 0.7], [cx - w * 0.5, cy + h]]
        .map(([x, y]) => [Math.max(x0 + 0.05, Math.min(x1 - 0.05, x)), Math.max(y1 + 1.6, Math.min(y0 - 0.1, y))]);
      s += `<polygon points="${P(pts)}" fill="${i % 3 ? '#fff9ec' : '#7d735f'}" opacity="${r2(span(0.06, i % 3 ? 0.2 : 0.14))}"/>`;
    }
    // bruzdy szpicaka: krótkie równoległe rysy
    let dark = '';
    let lite = '';
    for (let i = 0; i < 70; i++) {
      const x = span(x0 + 0.3, x1 - 1);
      const y = span(y1 + 1.9, y0 - 0.5);
      const l = span(0.4, 1);
      dark += `M${r2(x)},${r2(y)} l${r2(l * 0.62)},${r2(l * 0.78)} `;
      lite += `M${r2(x + 0.11)},${r2(y)} l${r2(l * 0.5)},${r2(l * 0.62)} `;
    }
    s += `<path d="${dark.trim()}" stroke="#786e5a" stroke-width=".11" stroke-linecap="round" opacity=".5"/>`;
    s += `<path d="${lite.trim()}" stroke="#fbf6ea" stroke-width=".09" stroke-linecap="round" opacity=".55"/>`;
    // żyły marmuru
    s += `<path d="M${r2(x0 + 1.6)},${r2(y0 - 2)} q2.6,-3 5,-2.4 t5.2,-3.4" fill="none" stroke="#8c8f92" stroke-width=".11" opacity=".42"/>`;
    s += `<path d="M${r2(x0 + 6)},${r2(y0 - 0.5)} q1.6,-2.2 3.1,-2 t2.4,-2.6" fill="none" stroke="#8c8f92" stroke-width=".08" opacity=".36"/>`;
    // wygładzony pas przy górnej krawędzi (robota kamieniarza)
    s += `<polygon points="${P([[x0 - 0.06, y1], [x1 + 0.1, y1], [x1 + 0.08, y1 + 1.55], [x0 - 0.02, y1 + 1.55]])}" fill="#efe9dc"/>`;
    s += `<path d="M${r2(x0)},${r2(y1 + 1.55)} H${r2(x1 + 0.08)}" stroke="#8d8371" stroke-width=".12" opacity=".7"/>`;
    let marks = '';
    for (let x = x0 + 0.5; x < x1 - 0.2; x += 0.62) marks += `M${r2(x)},${r2(y1 + 0.32)} l.2,1.02 `;
    s += `<path d="${marks.trim()}" stroke="#a79c88" stroke-width=".07" opacity=".55"/>`;
    // rowek dłuta na wierzchu, wzdłuż krawędzi, i przecinki po dłucie
    s += `<path d="M${r2(x0 + 0.9)},${r2(y1 - 0.5)} H${r2(x1 - 0.6)}" stroke="#a89d88" stroke-width=".13" opacity=".7"/>`;
    // obrys
    s += `<path d="M${r2(x0)},${y0} L${r2(x0 - 0.08)},${y1} L${r2(x0 + dx)},${r2(y1 + dy)} L${r2(x1 + dx)},${r2(y1 + dy)} L${r2(x1 + dx)},${r2(y0 + dy)} L${x1},${y0} Z" fill="none" stroke="#5e5444" stroke-width=".15" stroke-linejoin="round"/>`;
    s += `<path d="M${r2(x0 - 0.08)},${y1} L${r2(x1 + 0.1)},${y1} L${r2(x1 + dx)},${r2(y1 + dy)} M${r2(x1 + 0.1)},${y1} L${x1},${y0}" fill="none" stroke="#6f6552" stroke-width=".11" stroke-linejoin="round" opacity=".85"/>`;
    return s;
  };

  // Rozsypane odłamki na ziemi przy bloku.
  const rubbleSvg = () => {
    let seed = 991;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    let s = '<ellipse cx="14" cy="1.5" rx="11" ry="1.5" fill="#e2d8c0" opacity=".3"/>';
    for (let i = 0; i < 34; i++) {
      const x = 4 + rnd() * 23;
      const y = 0.1 + rnd() * 2.4;
      const w = 0.16 + rnd() * rnd() * 0.5;
      const h = w * (0.5 + rnd() * 0.3);
      const a = Math.round(rnd() * 180);
      s += `<path transform="translate(${r2(x)},${r2(y)}) rotate(${a})" d="M${r2(-w)},${r2(h * 0.2)} L${r2(-w * 0.3)},${r2(-h)} L${r2(w)},${r2(-h * 0.5)} L${r2(w * 0.7)},${r2(h)} Z" fill="${i % 4 ? '#ebe4d5' : '#c9bfac'}" stroke="#7d735f" stroke-width=".05"/>`;
    }
    return s;
  };

  // ---------- narzędzia ----------
  // Układ narzędzia w dłoni: początek w punkcie chwytu, oś x prostopadła do kości dłoni, ku kciukowi.
  const MALLET = { head: 4.3, face: 1.55 }; // środek głowy i powierzchnia bijąca w układzie narzędzia
  const CHISEL = { len: 6.4, grip: 3.1, tilt: 14 }; // długość, chwyt od ostrza, odchylenie od pionu (główka ku postaci)

  // Młotek kamieniarski: toczona głowa z oliwki na krótkim trzonku.
  const malletSvg = '<path d="M-1.5,-.3 Q-1.75,0 -1.5,.3 L3.6,.25 L3.6,-.25 Z" fill="#8a6238" stroke="#3a2614" stroke-width=".1" stroke-linejoin="round"/>'
    + '<path d="M-1.3,-.11 L3.4,-.1" stroke="#b9925e" stroke-width=".09" opacity=".85"/>'
    + '<path d="M3.2,-1.3 Q2.92,0 3.2,1.3 Q4.3,1.66 5.4,1.3 Q5.68,0 5.4,-1.3 Q4.3,-1.66 3.2,-1.3 Z" fill="#a17847" stroke="#3a2614" stroke-width=".12" stroke-linejoin="round"/>'
    + '<path d="M3.5,-1.2 Q3.3,0 3.5,1.2 M4.0,-1.34 Q3.86,0 4.0,1.34" fill="none" stroke="#6d4b28" stroke-width=".08" opacity=".7"/>'
    + '<path d="M4.9,-1.32 Q5.12,0 4.9,1.32" fill="none" stroke="#caa572" stroke-width=".2" opacity=".75"/>'
    + '<path d="M3.5,1.32 Q4.3,1.58 5.1,1.32" fill="none" stroke="#e0c7a0" stroke-width=".12" opacity=".8"/>';
  // Dłuto żelazne: płaskie ostrze, główka rozklepana od bicia.
  const chiselSvg = '<path d="M-3.1,-.42 L-2.3,-.2 L2.9,-.2 Q3.0,-.38 3.3,-.32 L3.3,.32 Q3.0,.38 2.9,.2 L-2.3,.2 L-3.1,.42 Z" fill="#62656c" stroke="#26272b" stroke-width=".09" stroke-linejoin="round"/>'
    + '<path d="M-2.6,-.06 L2.8,-.06" stroke="#b4b7bd" stroke-width=".09" opacity=".9"/>'
    + '<path d="M-3.08,-.38 L-3.08,.38" stroke="#d9dbe0" stroke-width=".07"/>';

  // ---------- geometria dłoni ----------
  const B = window.AT_RIG_PARTS?.bones;
  if (!B?.grip) return;
  const GRIP = B.grip[1];
  const rot = ([x, y], d) => { const c = Math.cos(rad(d)); const s = Math.sin(rad(d)); return [x * c - y * s, x * s + y * c]; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const R = (p) => [r2(p[0]), r2(p[1])];
  // Nadgarstek dla punktu chwytu G przy kącie dłoni a.
  const wrist = (G, a) => sub(G, rot([0, GRIP], a));
  // Dłoń z dłutem: ostrze w punkcie P, odchylenie tilt. Dłoń idzie bliżej linii przedramienia (o CHISEL_D od kąta, przy
  // którym dłuto stałoby prosto w dłoni), a dłuto jest obrócone w dłoni o −CHISEL_D (rot propsa chisel), więc stoi tak
  // samo jak dawniej. Dawniej nadgarstek był wygięty o 65–75°. Punkt chwytu G zostaje, przesuwa się tylko nadgarstek.
  const CHISEL_D = 40;
  const chisel = (P, tilt = CHISEL.tilt, grip = CHISEL.grip) => {
    const dir = [-Math.sin(rad(tilt)), -Math.cos(rad(tilt))]; // od ostrza ku główce
    const G = [P[0] + dir[0] * grip, P[1] + dir[1] * grip];
    const a = -90 - tilt + CHISEL_D;
    return { butt: [P[0] + dir[0] * CHISEL.len, P[1] + dir[1] * CHISEL.len], key: { handF: R(wrist(G, a)), handFa: r2(a) } };
  };
  // Dłoń z młotkiem: powierzchnia bijąca w punkcie S przy kącie dłoni a.
  const mallet = (S, a) => { const G = sub(S, rot([MALLET.head, MALLET.face], a)); return { handN: R(wrist(G, a)), handNa: r2(a) }; };
  // Bark i łokieć w danej pozie, żeby stuknięcie obracało samo przedramię wokół nieruchomego łokcia.
  const shoulder = (hip, lean) => add(add(hip, B.torsoAt), rot(B.shoulderN, lean));
  const elbow = (S, W) => {
    const v = sub(W, S); const d = Math.hypot(v[0], v[1]);
    const a = (B.ua * B.ua - B.fa * B.fa + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, B.ua * B.ua - a * a));
    return [S[0] + (a * v[0] - h * v[1]) / d, S[1] + (a * v[1] + h * v[0]) / d];
  };

  // ---------- pozy ----------
  const WORK = { hip: [1.0, -16.8], lean: 28, head: 20, footN: [-6.7, 0], footF: [3.0, 0] };
  const STRIKE_A = -38; // kąt dłoni w chwili trafienia
  const TOP_LINE_A = BLOCK.y1 - 0.42; // pierwsza linia kucia na wierzchu
  const TOP_LINE_B = BLOCK.y1 - 0.9; // druga, głębiej

  // ---------- oś czasu ----------
  const keys = [];
  const hits = [];
  let now = 0;
  const key = (dt, o) => { now += dt; keys.push({ t: r2(now), ...o }); };

  // Jedno stuknięcie: zamach wolniej z przedramienia i nadgarstka, cios szybko, odbicie. Tułów nie dostaje kluczy.
  // Cykl ma około pół sekundy, a zamach zajmuje dwie trzecie: dawniej stuknięcia szły co 0,3 s, cios i odbicie trwały
  // razem 0,12 s, więc łokieć skakał między −97° a −121° co 0,1 s i wyglądało to na drganie, nie na rytm.
  const tap = (P, cycle, pow = 1, tilt = CHISEL.tilt) => {
    const c = chisel(P, tilt);
    const hit = mallet(c.butt, STRIKE_A);
    const E = elbow(shoulder(WORK.hip, WORK.lean), hit.handN);
    const swing = 26 * pow;
    const up = { handN: R(add(E, rot(sub(hit.handN, E), -swing))), handNa: r2(STRIKE_A - swing - 18 * pow) };
    const reb = { handN: R(add(E, rot(sub(hit.handN, E), -5))), handNa: r2(STRIKE_A - 10) };
    // ease klucza opisuje odcinek od tego klucza do następnego
    key(cycle * 0.64, { ...up, ...c.key, ease: 'in' });
    key(cycle * 0.22, { ...hit, ease: 'out' });
    hits.push({ t: now, p: P, pow });
    key(cycle * 0.14, { ...reb, ease: 'inout' });
  };
  const series = (x, y, step, cycles, tilt) => cycles.forEach((c, i) => tap([x + step * i, y], Math.abs(c), c < 0 ? 1.2 : 1, tilt));

  // start: młotek w górze, dłuto na krawędzi
  {
    const c = chisel([10.4, TOP_LINE_A]);
    const hit = mallet(c.butt, STRIKE_A);
    const E = elbow(shoulder(WORK.hip, WORK.lean), hit.handN);
    key(0, { ...WORK, ...c.key, handN: R(add(E, rot(sub(hit.handN, E), -26))), handNa: r2(STRIKE_A - 44) });
  }
  const { t: _start, ...home } = keys[0]; // pierwsza poza, do niej wraca pętla
  series(10.4, TOP_LINE_A, 0.42, [0.52, 0.5, 0.52, -0.62]);
  // przygląda się, ustawia dłuto na nowej linii
  key(0.4, { ...mallet(add(chisel([12.2, TOP_LINE_A]).butt, [-1.2, -2.6]), -66), ...chisel([12.2, TOP_LINE_A - 0.5], 20).key, head: 26, ease: 'out' });
  key(0.5, { hip: [1.2, -16.6], ...chisel([10.8, TOP_LINE_B - 0.3], 18).key });
  key(0.25, { hip: [1.1, -16.7], ...chisel([10.8, TOP_LINE_B]).key, head: 20 });
  series(10.8, TOP_LINE_B, 0.36, [0.5, 0.52, 0.48, 0.52, -0.6]);
  // odsuwa młotek i dłuto, pochyla się, zdmuchuje pył
  key(0.45, { ...mallet([9.2, -18.2], -24), ...chisel([10.4, TOP_LINE_A - 1.6], 32).key, ease: 'out' });
  key(0.5, { hip: [1.5, -15.9], lean: 40, head: 30 });
  const blow1 = now + 0.1;
  key(0.5, { hip: [1.6, -15.8], lean: 41, head: 32 });
  key(0.18, { hip: [1.4, -16.0], lean: 39, head: 30 });
  const blow2 = now + 0.04;
  key(0.34, { hip: [1.6, -15.8], lean: 41, head: 32 });
  // kładzie młotek na bloku
  const REST = { G: [8.6, -13.92], a: -12.6 }; // leży na wierzchu: oparta głowa i koniec trzonka
  key(0.55, { handN: R(wrist(REST.G, REST.a)), handNa: REST.a, hip: [1.4, -16.4], lean: 37, head: 26 });
  key(0.12, { hide: ['mallet'], show: ['malletRest'] });
  // wstaje: tylna noga podchodzi krok do przodu, dłoń z dłutem opada
  // Stojąca miednica jest o 0,15–0,35 u niżej niż dawniej: silnik prostuje lekko zniżoną miednicę (STAND_EASE w rig.js) i
  // przy dawnych −19,45…−19,6 obie stopy wisiały 0,25–0,3 u nad ziemią.
  key(0.4, { handN: [4.2, -18.6], handNa: -24, hip: [0.4, -18.1], lean: 22, head: 18, handF: [4.8, -20.2], handFa: -28 });
  key(0.28, { hip: [0.5, -18.8], lean: 12, footN: [-5.8, -0.9], footNa: 24 });
  key(0.24, { footN: [-4.9, -1.2], footNa: 8, hip: [0.3, -19.0], lean: 6, head: 8, handN: [2.6, -20.6], handNa: -16 });
  key(0.22, { footN: [-3.6, 0], footNa: 0, hip: [0.1, -19.2], lean: 2, head: 2, ease: 'in' });
  // dłoń na krzyżu, wygięcie pleców
  key(0.5, { handN: [-5.4, -24.2], handNa: -32, handF: [3.2, -19.6], handFa: -12, hip: [-0.2, -19.25], lean: -3, head: -3 });
  key(0.55, { hip: [-0.4, -19.2], lean: -9, head: -9, handN: [-5.7, -24.5] });
  key(0.5, { lean: -7, head: -13 });
  key(0.45, { lean: -9.5, head: -7 });
  // przenosi ciężar na przednią nogę, rozluźnia plecy
  key(0.6, { hip: [0.6, -19.0], lean: -2, head: 2, handN: [-3.0, -21.6], handNa: -20 });
  // wraca w wykrok
  key(0.42, { hip: [0.7, -19.0], lean: 6, head: 8, handN: [1.2, -18.2], handNa: -8, footN: [-4.6, -1.1], footNa: 14 });
  key(0.3, { hip: [0.4, -18.4], lean: 12, footN: [-5.8, -1.0], footNa: 10 });
  key(0.24, { hip: [0.2, -17.9], lean: 18, footN: [-6.7, 0], footNa: 0, head: 14 });
  // bierze młotek z bloku
  key(0.5, { hip: [1.4, -16.4], lean: 37, head: 24, handN: R(wrist(REST.G, REST.a)), handNa: REST.a, ...chisel([10.6, TOP_LINE_A - 1.2], 26).key });
  key(0.1, { show: ['mallet'], hide: ['malletRest'] });
  key(0.46, { ...WORK, ...chisel([10.4, TOP_LINE_A]).key, handN: home.handN, handNa: home.handNa });
  // lekkie stuknięcie osadzające dłuto i powrót do pierwszej klatki
  const seat = (cycle) => tap([10.4, TOP_LINE_A], cycle, 0.6);
  seat(0.36);
  key(0.34, home);
  const dur = r2(now);

  // ---------- odpryski i pył ----------
  const pct = (t) => `${r2((t / dur) * 100)}%`;
  const OFF = 'translate(0px,0px) scale(0)';
  let seed = 3571;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // Parabola drobiny: start w punkcie uderzenia, wzlot, opad za krawędzią lub na ziemię.
  const chipAnim = (events, i) => {
    const a = { '0%': OFF };
    let busy = -1;
    events.forEach((e, n) => {
      if ((n + i) % 3 === 2 || e.t < busy) return;
      const life = 0.3 + rnd() * 0.22;
      if (e.t + life + 0.02 > dur) return;
      const vx = 3 + rnd() * 9 * (i % 4 === 3 ? -0.5 : 1);
      const vy = -(4 + rnd() * 7) * e.pow;
      const spin = 120 + rnd() * 500;
      const G = 46;
      a[pct(e.t - 0.01)] = OFF;
      for (const f of [0, 0.25, 0.5, 0.75, 1]) {
        const tt = life * f;
        const x = e.p[0] + vx * tt;
        const y = e.p[1] + vy * tt + 0.5 * G * tt * tt;
        a[pct(e.t + tt)] = `translate(${r2(x)}px,${r2(y)}px) rotate(${Math.round(spin * tt * 4)}deg) scale(${f === 1 ? 0 : 1})`;
      }
      a[pct(e.t + life + 0.01)] = OFF;
      busy = e.t + life + 0.02;
    });
    a['100%'] = OFF;
    return a;
  };
  // Obłoczek pyłu przy uderzeniu i przy zdmuchiwaniu.
  const puffAnim = (events, i, reach = 1) => {
    const a = { '0%': OFF };
    let busy = -1;
    events.forEach((e, n) => {
      if ((n + i) % 2 === 1 || e.t < busy) return;
      const life = 0.55 * reach;
      a[pct(e.t - 0.01)] = OFF;
      const dx = (1.6 + i * 0.5) * reach * 2;
      const dy = -1.1 - i * 0.3;
      for (const [f, sc, op] of [[0, 0.22, 0.75], [0.3, 0.7, 0.55], [0.7, 1.05, 0.26], [1, 1.25, 0]]) {
        a[pct(e.t + life * f)] = `translate(${r2(e.p[0] + dx * f)}px,${r2(e.p[1] + dy * f)}px) scale(${r2(sc * (reach > 1 ? 1.5 : 1))});opacity:${op}`;
      }
      a[pct(e.t + life + 0.01)] = OFF;
      busy = e.t + life + 0.02;
    });
    a['100%'] = OFF;
    return a;
  };

  const chipSvg = (i) => {
    const w = 0.16 + (i % 3) * 0.08;
    return `<path d="M${r2(-w)},${r2(w * 0.3)} L${r2(-w * 0.2)},${r2(-w)} L${r2(w)},${r2(-w * 0.4)} L${r2(w * 0.6)},${r2(w * 0.8)} Z" fill="${i % 2 ? '#f6f1e6' : '#ded6c6'}" stroke="#7d735f" stroke-width=".05"/>`;
  };
  const dustSvg = '<defs><radialGradient id="at-ss-d"><stop offset="0" stop-color="#f6efdc" stop-opacity=".95"/><stop offset=".5" stop-color="#ebe2c8" stop-opacity=".55"/><stop offset="1" stop-color="#ddd0ad" stop-opacity="0"/></radialGradient></defs>'
    + '<circle r="2" fill="url(#at-ss-d)"/><circle cx="1.2" cy="-.5" r="1.4" fill="url(#at-ss-d)"/><circle cx="-1" cy="-.3" r="1.2" fill="url(#at-ss-d)"/>';

  const blows = [{ t: blow1, p: [12.8, TOP_LINE_B], pow: 1 }, { t: blow2, p: [13.2, TOP_LINE_B], pow: 1 }];
  const props = {
    rubble: { at: [0, 0], z: 'propsB', svg: rubbleSvg() },
    block: { at: [0, 0], z: 'propsB', svg: blockSvg() },
    malletRest: { at: REST.G, z: 'propsB', svg: `<g transform="rotate(${REST.a})">${malletSvg}</g>` },
    chisel: { slot: 'toolF', rot: -CHISEL_D, svg: chiselSvg },
    mallet: { slot: 'toolN', svg: malletSvg },
  };
  for (let i = 0; i < 9; i++) props[`chip${i}`] = { at: [0, 0], z: 'propsF', svg: chipSvg(i), anim: chipAnim(hits, i) };
  for (let i = 0; i < 3; i++) props[`puff${i}`] = { at: [0, 0], z: 'propsF', svg: dustSvg, anim: puffAnim(hits, i) };
  for (let i = 0; i < 2; i++) props[`blow${i}`] = { at: [0, 0], z: 'propsF', svg: dustSvg, anim: puffAnim(blows, 0, 2.6 - i * 0.5) };

  window.AtRig.clip('site-stone', { act: 'site', v: 1, dur, props, keys });
})();
