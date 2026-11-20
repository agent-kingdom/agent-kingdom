'use strict';
// Stoa Królewska: pisarz stoi przy swoim stole z tabliczką woskową na przedramieniu dalszej ręki, rylec trzyma w bliższej.
// Tułów spokojny, pracuje przedramię i nadgarstek: szybkie krótkie kreski wierszem, przesuw w prawo, skok do nowego
// wiersza. Potem przerwa: spojrzenie w górę, przestępuje, stuka rylcem w brodę, wraca, przekłada rylec w palcach, ściera
// błąd tępym końcem, poprawia słowo i odwraca tabliczkę na czystą stronę. Punkty rylca liczone są na tabliczce, więc
// czubek trafia w wosk także wtedy, gdy nadgarstek się kołysze.
(() => {
  const R = window.AtRig;
  if (!R || typeof R.clip !== 'function') return;

  const RAD = Math.PI / 180;
  const PALM = R.skeleton?.palm || [0, 1.47]; // slot narzędzia w kości dłoni
  const rnd = (v) => Math.round(v * 100) / 100;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const rotv = ([x, y], a) => {
    const c = Math.cos(a * RAD);
    const s = Math.sin(a * RAD);
    return [x * c - y * s, x * s + y * c];
  };

  // ---------- tabliczka ----------
  // Pozycja trzymania: nadgarstek dalszej ręki przed brzuchem, przedramię poziomo, tabliczka leży na nim i na dłoni.
  const HAND_F = [6.8, -24];
  const ANGLE_F = -142;
  const SLOT_F = add(HAND_F, rotv(PALM, ANGLE_F));
  const toSlot = (p) => rotv(sub(p, SLOT_F), -ANGLE_F); // punkt ekranu → układ dłoni przy pozycji trzymania

  const C = [8.4, -26.9]; // środek tabliczki na ekranie
  const E1 = [0.99, -0.14]; // dłuższy bok, przód uniesiony ku oczom
  const E2 = [-0.33, 0.62]; // krótszy bok w skrócie: ziemia widziana z góry mapy
  const on = (u, v, lift = 0) => [C[0] + u * E1[0] + v * E2[0], C[1] + u * E1[1] + v * E2[1] - lift];
  const quad = (a, b) => [on(-a, -b), on(a, -b), on(a, b), on(-a, b)].map(toSlot);
  const pts = (list) => `M${list.map((p) => `${rnd(p[0])},${rnd(p[1])}`).join(' L')} Z`;
  const seg = (u0, u1, v) => {
    const a = toSlot(on(u0, v));
    const b = toSlot(on(u1, v));
    return `M${rnd(a[0])},${rnd(a[1])} L${rnd(b[0])},${rnd(b[1])}`;
  };
  const edge = toSlot(sub(on(0, 0), [0, -0.38])).map((v, i) => v - toSlot(on(0, 0))[i]); // grubość deski ku dołowi ekranu
  const lower = [on(-3, 2), on(3, 2)].map(toSlot);
  const TABLET = `<path d="${pts([lower[0], lower[1], add(lower[1], edge), add(lower[0], edge)])}" fill="#5e3c1c" stroke="#2f1d0c" stroke-width=".1"/>`
    + `<path d="${pts(quad(3, 2))}" fill="#8e5e2e" stroke="#46290f" stroke-width=".14"/>`
    + `<path d="${pts(quad(2.55, 1.45))}" fill="#30251c" stroke="#23180f" stroke-width=".1"/>`
    + `<path d="${seg(-2.5, 2.5, -1.38)}" stroke="#6b5a48" stroke-width=".09" fill="none"/>`;
  const SCRATCH = (d) => `<path d="${d}" fill="none" stroke="#c9b897" stroke-width=".17" stroke-dasharray=".5 .12 .3 .16 .62 .14"/>`;
  const V1 = -0.85;
  const V2 = -0.1;
  const V3 = 0.65;
  const X0 = -2.2;
  const X1 = 2.15;
  const XE = 1.1; // tu zaczyna się słowo do poprawienia w drugim wierszu
  const X3 = 0.1; // koniec krótkiego trzeciego wiersza

  // ---------- rylec ----------
  // Pręt z brązu leży w palcach pod kątem do dłoni; ostry koniec TL od chwytu, tępa łopatka BL w drugą stronę.
  // D: dłoń obrócona w linii przedramienia, a rylec w palcach o tyle samo w drugą stronę — czubek i kierunek rylca
  // zostają te same. Dawniej nadgarstek był wygięty o 60–105° przez cały klip.
  const D = -55;
  const BETA = 44 - D;
  const TL = 2.9;
  const BL = 2.35;
  const STYLUS = '<path d="M-.14,-1.85 L.14,-1.85 L.09,2.4 L0,2.9 L-.09,2.4 Z" fill="#c29350" stroke="#5e4220" stroke-width=".07"/>'
    + '<path d="M-.34,-2.35 L.34,-2.35 L.14,-1.8 L-.14,-1.8 Z" fill="#c29350" stroke="#5e4220" stroke-width=".07"/>'
    + '<path d="M-.05,-1.8 L-.03,2.3" stroke="#ecd08e" stroke-width=".06" opacity=".8"/>';
  // Nadgarstek, przy którym wskazany koniec rylca trafia w punkt p.
  const wrist = (p, a, len = TL) => sub(p, rotv(add(PALM, rotv([0, len], BETA)), a));

  // ---------- bliższa ręka: kolejne punkty rylca ----------
  const AW = -73 + D; // kąt dłoni przy pisaniu
  const hand = [];
  const show = [];
  const put = (t, p, a, len) => hand.push({ t, h: wrist(p, a, len), a });
  // Pseudolosowe tempo i wysokość kresek: wiersze nie są identyczne.
  const noise = (i) => {
    const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
    return x - Math.floor(x);
  };
  let T = 0.28;
  put(0, on(X0, V1, 0.35), AW);

  // Wiersz: naprzemiennie w górę i w dół litery, co kilka kresek rylec unosi się nad odstępem między słowami.
  function line(u0, u1, v, n, seed) {
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const up = i % 2 ? -1 : 1;
      const r = noise(seed + i);
      const gap = i > 0 && i < n && i % 5 === 0;
      put(T, on(u0 + (u1 - u0) * f, v + up * (0.17 + r * 0.1), gap ? 0.3 : 0), AW + up * (6 + r * 3) + f * 5);
      T = rnd(T + (gap ? 0.24 : 0.13 + r * 0.06));
    }
  }
  // Skok do początku następnego wiersza: dłoń wraca łukiem nad woskiem.
  function hop(u, v) {
    const last = hand[hand.length - 1];
    hand.push({ t: rnd(T + 0.04), h: sub(last.h, [0, 0.3]), a: last.a });
    put(rnd(T + 0.32), on(u, v, 0.32), AW);
    T = rnd(T + 0.44);
  }

  line(X0, X1, V1, 11, 1);
  const tL1 = T;
  hop(X0, V2);
  line(X0, X1, V2, 11, 20);
  const tL2 = T;
  hop(X0, V3);
  line(X0, X3, V3, 5, 40);
  const tL3 = T;

  // Przerwa: rylec odchodzi od wosku, dłoń idzie pod brodę, tępy koniec stuka w brodę.
  const TAP = [1.45, -33.25]; // broda przy głowie uniesionej
  const AC = -103 + D;
  const tThink = rnd(T + 0.25);
  hand.push({ t: tThink, h: wrist(on(X3 + 0.3, V3, 0.9), AW + 8), a: AW + 8 });
  const tChin = rnd(tThink + 0.62);
  // Przy stukaniu rylec jest obrócony: chwyt leży dalej od brody o BL wzdłuż pręta, ale w tym samym kierunku co ostrze.
  const chin = (lift) => {
    const dir = rotv(rotv([0, 1], BETA), AC);
    return sub(add(TAP, [dir[0] * (BL + lift), dir[1] * (BL + lift)]), rotv(PALM, AC));
  };
  hand.push({ t: tChin, h: chin(0.42), a: AC });
  T = tChin;
  for (let i = 0; i < 3; i++) {
    hand.push({ t: rnd(T + 0.2), h: chin(0.46), a: AC - 2 });
    hand.push({ t: rnd(T + 0.3), h: chin(0), a: AC + 3 });
    T = rnd(T + 0.34);
  }
  hand.push({ t: rnd(T + 0.34), h: chin(0.5), a: AC });
  const tBack = rnd(T + 0.5);

  // Wraca nad koniec drugiego wiersza i przekłada rylec w palcach, tępym końcem w dół.
  const tOver = rnd(tBack + 0.56);
  hand.push({ t: tOver, h: wrist(on(X1 - 0.4, V2, 0.7), AW + 4), a: AW + 4 });
  const tFlipA = tOver;
  const tFlipB = rnd(tOver + 0.3);
  hand.push({ t: tFlipB, h: wrist(on(X1 - 0.4, V2, 0.55), AW + 4, BL), a: AW + 4 });

  // Ścieranie: kilka mocniejszych przejść po wosku tam i z powrotem.
  T = rnd(tFlipB + 0.16);
  const RUB = 5;
  for (let i = 0; i <= RUB; i++) {
    const u = i % 2 ? XE - 0.1 : X1 + 0.05;
    put(T, on(u, V2 + (i % 2 ? 0.1 : -0.06)), AW + (i % 2 ? -8 : 8), BL);
    T = rnd(T + 0.15);
  }
  const tErased = T;
  put(rnd(T + 0.08), on(X1 - 0.1, V2, 0.55), AW + 2, BL);
  const tFlipC = rnd(T + 0.1);
  const tFlipD = rnd(tFlipC + 0.3);
  put(tFlipD, on(XE, V2, 0.35), AW);
  T = rnd(tFlipD + 0.12);

  // Poprawia słowo.
  line(XE, X1, V2, 4, 60);
  const tFixed = T;

  // Odkłada rękę na bok i odwraca tabliczkę: dłoń dalszej ręki przetacza się wraz z nią.
  const tAway = rnd(T + 0.3);
  hand.push({ t: tAway, h: wrist(on(2.6, 1.8, 1.6), AW + 14), a: AW + 14 });
  const tTurnA = rnd(tAway + 0.02);
  const tTurnB = rnd(tTurnA + 0.62);
  const tTurnM = rnd((tTurnA + tTurnB) / 2);
  const DUR = rnd(tTurnB + 0.72);
  hand.push({ t: rnd(tTurnB + 0.02), h: wrist(on(2.6, 1.8, 1.6), AW + 14), a: AW + 14 });
  hand.push({ t: DUR - 0.12, h: wrist(on(X0, V1, 0.35), AW), a: AW });
  hand.push({ t: DUR, h: wrist(on(X0, V1, 0.35), AW), a: AW });

  // ---------- reszta ciała: wolne przebiegi ----------
  const smooth = (f) => f * f * (3 - 2 * f);
  const mix = (a, b, f) => a + (b - a) * f;
  const HIP = [0.15, -19.5];
  const NF = [3.2, 0];
  const FF = [-2.5, 0];
  const NB = [3.6, 0]; // bliższa stopa po kroku
  const HEAD = 26; // z LEAN daje ok. 32 stopni w dół: wzrok na wosku, szyja jeszcze naturalna
  const LEAN = 6;
  const tLook = rnd(tL3 + 0.1);
  const SLOW = [
    { t: 0, hip: HIP, lean: LEAN, head: HEAD, footN: NF, footF: FF, footNa: 0, footFa: 0, handF: HAND_F, handFa: ANGLE_F },
    { t: rnd(tL1 * 0.5), lean: LEAN + 0.5 },
    { t: tL1, lean: LEAN, head: HEAD + 1 },
    { t: rnd(tL1 + 0.3), head: HEAD },
    { t: rnd((tL1 + tL2) / 2), lean: LEAN + 0.5 },
    { t: tL2, lean: LEAN, head: HEAD + 1.5 },
    { t: tL3, head: HEAD + 1 },
    // przerwa: głowa w górę, ciężar na tylną nogę, tabliczka trochę opada
    { t: rnd(tLook + 0.1), hip: HIP, head: HEAD + 1 },
    { t: rnd(tLook + 0.65), hip: [-0.1, -19.55], lean: 2.5, head: -9, handF: add(HAND_F, [-0.25, 0.5]), handFa: ANGLE_F + 5 },
    // przestępuje bliższą stopą: pięta w górę, przeniesienie, stawia
    { t: rnd(tLook + 0.8), footN: NF, footNa: 0 },
    { t: rnd(tLook + 1.02), footN: [mix(NF[0], NB[0], 0.3), -1.35], footNa: 16 },
    { t: rnd(tLook + 1.22), footN: [mix(NF[0], NB[0], 0.8), -0.62], footNa: 6 },
    { t: rnd(tLook + 1.4), footN: NB, footNa: 0 },
    { t: rnd(tLook + 1.9), hip: [0.2, -19.5], lean: 3, head: -11 },
    { t: rnd(tBack - 0.1), head: -11, handF: add(HAND_F, [-0.25, 0.5]), handFa: ANGLE_F + 5 },
    { t: rnd(tOver - 0.02), hip: [0.3, -19.5], lean: LEAN, head: HEAD + 2, handF: HAND_F, handFa: ANGLE_F },
    { t: tFixed, head: HEAD + 1 },
    // odwraca tabliczkę: dłoń obraca się razem z deską
    { t: tTurnA, handF: HAND_F, handFa: ANGLE_F },
    { t: tTurnM, handF: add(HAND_F, [0.15, -0.45]), handFa: ANGLE_F - 9, head: HEAD + 1 },
    { t: tTurnB, handF: HAND_F, handFa: ANGLE_F },
    // bliższa stopa wraca na miejsce
    { t: rnd(tTurnA + 0.05), hip: [0.3, -19.5], footN: NB, footNa: 0 },
    { t: rnd(tTurnA + 0.32), hip: [-0.1, -19.52], footN: [mix(NF[0], NB[0], 0.7), -1.2], footNa: 14 },
    { t: rnd(tTurnA + 0.55), footN: [mix(NF[0], NB[0], 0.2), -0.46], footNa: 5 },
    { t: rnd(tTurnA + 0.72), footN: NF, footNa: 0 },
    { t: DUR, hip: HIP, lean: LEAN, head: HEAD, footN: NF, footF: FF, footNa: 0, footFa: 0, handF: HAND_F, handFa: ANGLE_F },
  ].sort((a, b) => a.t - b.t);

  const FIELDS = ['hip', 'lean', 'head', 'footN', 'footF', 'footNa', 'footFa', 'handF', 'handFa'];
  // Każde pole ma własną listę punktów, a między nimi płynne przejście.
  const track = {};
  for (const f of FIELDS) track[f] = SLOW.filter((k) => k[f] !== undefined).map((k) => ({ t: k.t, v: k[f] }));
  function at(f, t) {
    const L = track[f];
    let i = 0;
    while (i < L.length - 2 && L[i + 1].t <= t) i += 1;
    const a = L[i];
    const b = L[i + 1];
    const q = smooth(Math.min(1, Math.max(0, (t - a.t) / Math.max(1e-6, b.t - a.t))));
    return Array.isArray(a.v) ? a.v.map((v, j) => mix(v, b.v[j], q)) : mix(a.v, b.v, q);
  }
  function nearAt(t) {
    let i = 0;
    while (i < hand.length - 2 && hand[i + 1].t <= t) i += 1;
    const a = hand[i];
    const b = hand[i + 1];
    const q = Math.min(1, Math.max(0, (t - a.t) / Math.max(1e-6, b.t - a.t)));
    return { h: [mix(a.h[0], b.h[0], q), mix(a.h[1], b.h[1], q)], a: mix(a.a, b.a, q) };
  }

  // ---------- klucze: punkty ręki i punkty wolnych przebiegów na jednej osi czasu ----------
  const marks = [
    { t: tL1, show: ['line1'] },
    { t: rnd(tL2 - 0.7), show: ['line2a'] },
    { t: tL2, show: ['line2b'] },
    { t: tL3, show: ['line3'] },
    { t: tErased, hide: ['line2b'] },
    { t: tFixed, show: ['line2b'] },
    { t: tTurnM, hide: ['line1', 'line2a', 'line2b', 'line3'] },
  ];
  const times = [...new Set([...hand.map((k) => k.t), ...SLOW.map((k) => k.t), ...marks.map((k) => k.t)])].sort((a, b) => a - b);
  const keys = times.filter((t, i) => i === 0 || t - times[i - 1] > 0.015).map((t, i, list) => {
    const n = nearAt(t);
    const k = { t, handN: n.h.map(rnd), handNa: rnd(n.a) };
    for (const f of FIELDS) {
      const v = at(f, t);
      k[f] = Array.isArray(v) ? v.map(rnd) : rnd(v);
    }
    const gap = (list[i + 1] ?? DUR) - t;
    k.ease = gap > 0.22 ? 'inout' : 'linear';
    for (const m of marks) {
      if (Math.abs(m.t - t) > 0.016) continue;
      if (m.show) k.show = [...(k.show || []), ...m.show];
      if (m.hide) k.hide = [...(k.hide || []), ...m.hide];
    }
    return k;
  });

  // ---------- animacje rekwizytów ----------
  const pct = (t) => `${rnd((t / DUR) * 100)}%`;
  // Rylec przekładany w palcach: obrót wokół chwytu o pół okręgu i z powrotem.
  const stylusAnim = {
    '0%': 'rotate(0deg)',
    [pct(tFlipA)]: 'rotate(0deg)',
    [pct(tFlipB)]: 'rotate(-180deg)',
    [pct(tFlipC)]: 'rotate(-180deg)',
    [pct(tFlipD)]: 'rotate(-360deg)',
    '100%': 'rotate(-360deg)',
  };

  // Tabliczka przewraca się wokół dłuższej osi: skrót krótszego boku idzie do zera i wraca (s = 1 → 0 → 1).
  const c0 = toSlot(C);
  const a1 = sub(toSlot(on(1, 0)), c0);
  const a2 = sub(toSlot(on(0, 1)), c0);
  const det = a1[0] * a2[1] - a1[1] * a2[0];
  function flip(s) {
    // L = E · diag(1, s) · E⁻¹ w układzie dłoni, środek tabliczki stoi w miejscu
    const b1 = [a2[1] / det, -a2[0] / det];
    const b2 = [-a1[1] / det, a1[0] / det];
    const m = (i, j) => a1[i] * [b1[0], b1[1]][j] + s * a2[i] * [b2[0], b2[1]][j];
    const l = [m(0, 0), m(1, 0), m(0, 1), m(1, 1)];
    const e = c0[0] - (l[0] * c0[0] + l[2] * c0[1]);
    const f = c0[1] - (l[1] * c0[0] + l[3] * c0[1]);
    return `matrix(${l.map((v) => v.toFixed(4)).join(',')},${e.toFixed(3)},${f.toFixed(3)})`;
  }
  const tabletAnim = { '0%': flip(1), [pct(rnd(tTurnA - 0.02))]: flip(1) };
  for (let i = 1; i <= 8; i++) {
    const f = i / 8;
    tabletAnim[pct(rnd(mix(tTurnA, tTurnB, f)))] = flip(Math.max(0.02, Math.abs(Math.cos(Math.PI * f))));
  }
  tabletAnim['100%'] = flip(1);

  R.clip('scribe', {
    act: 'scribe',
    dur: DUR,
    props: {
      tablet: { slot: 'toolF', svg: TABLET, anim: tabletAnim },
      line1: { slot: 'toolF', svg: SCRATCH(seg(X0, X1, V1)), anim: tabletAnim },
      line2a: { slot: 'toolF', svg: SCRATCH(seg(X0, XE, V2)), anim: tabletAnim },
      line2b: { slot: 'toolF', svg: SCRATCH(seg(XE, X1, V2)), anim: tabletAnim },
      line3: { slot: 'toolF', svg: SCRATCH(seg(X0, X3, V3)), anim: tabletAnim },
      stylus: { slot: 'toolN', rot: BETA, svg: STYLUS, anim: stylusAnim },
    },
    keys,
  });
})();
