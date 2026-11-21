'use strict';
// Naparstkowo: budowa, wariant 1 (spec §C.13): wykrój z papieru pakowego przypinany szpilkami do podłogi.
// Wspólny zestaw (ujęcia, próbkowanie, kroki, nadgarstek z grotu) jest w site-measure.js (window.NpSite).
//
// Skrzat kuca przed wykrojem (papier pakowy z przerywanym konturem rękawa, płasko na podłodze). Dalsza dłoń trzyma
// przed piersią poduszeczkę-pomidorek, bliższa wyjmuje z niej szpilkę i wbija ją pionowo w papier: dojście nad punkt,
// krótki nacisk (0,15 s, miednica o 0,3 u w dół), puszcza — szpilka zostaje w papierze. Trzy szpilki w kolejności
// środek, przód, między nimi; przed drugą przesuwa się w przysiadzie bliżej. Potem wygładza papier, wstaje, ogląda
// robotę z rękami na biodrach, kuca znowu, wyjmuje szpilki, wyrównuje wykrój (przesuwa go o włos w przód i z powrotem)
// i zaczyna od nowa. t = 0: dłoń wciska pierwszą szpilkę (poza czytelna bez ruchu). Zasięg dłoni skrzata nie sięga
// 20 u, więc wykrój leży na x 7–19 u, a szpilki w [11,6], [15,8], [13,8] (spec: 12, 16, 14).
(() => {
  const R = window.NapRig;
  // rekwizyt malowany jak część (NapRig.paintProp; bez malunku wektor)
  const PP = (n, svg) => (window.NapRig?.paintProp || ((m, s) => (c) => (typeof s === 'function' ? s(c) : s)))(n, svg);
  const D = window.NpDraw;
  const K = window.NpSite;
  if (!R || !D || !K) return;
  const { r2, add, mix, wristAt, timeline, bake, steps, capeFor, STAND_Y } = K;

  const DUR = 13;
  const X0 = 1.4; // miednica w przysiadzie przy pierwszej szpilce
  const X1 = 2.8; // przysiad bliżej, dla szpilki w przodzie
  const XS = -0.6; // stoi i ogląda robotę (krok w tył)
  const HY = -5.3;
  const LEAN = 50;
  const PINS = [[11.6, -0.55], [15.8, -0.35], [13.8, -0.7]];
  const PIN_L = 2.3; // szpilka w dłoni: grot PIN_L pod chwytem, wzdłuż osi dłoni
  const TIP = [0, PIN_L];
  const NA = -6; // dłoń przy wbijaniu: palce w dół
  const CUSH = [6.2, -8.6]; // pomidorek w dalszej dłoni (x względem miednicy)

  // Papier pakowy na podłodze (rzut podłogi: równoległobok), przerywany kontur rękawa, nacięcia, linia nitki.
  const PAPER = 'M7.6,-2.6 L19.9,-2.9 L18.6,1.3 L6.3,1.5 Z';
  const PAPER_SHD = '<ellipse cx="13" cy=".9" rx="7.8" ry="1.3" fill="rgba(58,36,30,.18)"/>';
  const paperBody = () => `${D.olP(PAPER)}<path d="${PAPER}" fill="#d2b183" stroke="#8a6a44" stroke-width=".22" stroke-linejoin="round"/>`
    + '<path d="M8.6,-1.9 Q12.8,-2.9 18.3,-1.7 L17.5,.6 Q12.3,1.1 7.6,.8 Z" fill="none" stroke="#e8705a" stroke-width=".22" stroke-dasharray=".6 .38"/>'
    + '<path d="M9.6,-.4 L16.6,-.6" stroke="#7f549e" stroke-width=".14" stroke-dasharray="1 .3 .2 .3"/>'
    + '<path d="M12.6,-2.36 l.2,.3 l.2,-.3 M12.1,.9 l.2,-.3 l.2,.3" fill="none" stroke="#8a6a44" stroke-width=".14"/>'
    + '<path d="M10.2,-2.25 Q11,-2.15 11.6,-2.32 M14.6,1.0 Q15.4,.9 16.2,1.02" stroke="#efe0bf" stroke-width=".22" opacity=".8"/>';
  // Szpilka: stalowy trzon w osi y od (0,0) w dół do grotu (0, L), szklana główka w (0,0).
  const HEADS = ['#f48270', '#7f549e', '#e8b04a'];
  const pinBody = (L, col) => {
    const d = `M-.2,0 L.2,0 L.12,${r2(L - 0.35)} L0,${r2(L)} L-.12,${r2(L - 0.35)} Z`;
    return `${D.olP(d)}<path class="nst" d="${d}" fill="url(#n-st)" stroke="#4f4b45" stroke-width=".1"/>`
      + `<circle r=".62" fill="${col}" stroke="${D.shade(col, -0.45)}" stroke-width=".18"/><circle cx=".2" cy="-.22" r=".2" fill="#fff6ee" opacity=".85"/>`;
  };
  // szpilka w dłoni: główka w chwycie (między palcami), grot TIP
  const handPin = (i) => () => pinBody(PIN_L, HEADS[i]);
  // szpilka wbita: grot w papierze, wystaje 1,5 u (reszta w papierze i podłodze), lekko przechylona
  const stuckPin = (i) => () => `<g transform="rotate(${[4, -3, 6][i]}) translate(0,-1.5)">${pinBody(1.5, HEADS[i])}</g>`;
  // Pomidorek na szpilki w dalszej dłoni: czerwona poduszka z zielonym ogonkiem i kilkoma główkami.
  const cushSvg = () => {
    const d = 'M-1.9,.5 a1.95,1.6 0 1,0 3.9,0 a1.95,1.6 0 1,0 -3.9,0 Z';
    return `${D.olP(d)}<path d="${d}" fill="#d9483b" stroke="#7d2a22" stroke-width=".26"/>`
      + '<path d="M0,-1.05 V2.05 M-1.25,-.7 Q-.6,.6 -1.2,1.75 M1.25,-.7 Q.6,.6 1.2,1.75" stroke="#a8352b" stroke-width=".16" fill="none"/>'
      + '<path d="M-.7,-1.15 L0,-1.6 L.7,-1.15 L0,-.95 Z" fill="#6c9a4a" stroke="#3f5f2a" stroke-width=".12"/>'
      + '<path d="M-.9,-.6 L-1.5,-2 M.6,-.3 L1.2,-1.9 M1.4,.6 L2.6,-.2" stroke="#9a9ea4" stroke-width=".14"/>'
      + '<circle cx="-1.5" cy="-2" r=".42" fill="#e8b04a"/><circle cx="1.2" cy="-1.9" r=".42" fill="#7f549e"/><circle cx="2.6" cy="-.2" r=".42" fill="#f48270"/>';
  };

  const squat = (hx) => ({ hip: [hx, HY], lean: LEAN, footN: [hx + 3.3, 0], footNa: 0, footF: [hx - 0.9, 0], footFa: 0 });
  const above = (P, h = 0.9) => [P[0], P[1] - h];
  const POCKET = (hx) => [hx + 7.6, -6.4]; // grot przy pomidorku (bierze szpilkę)
  // Kanały: near (grot szpilki albo czubki palców), tip (1 = szpilka w dłoni, 0 = palce: punkt chwytu), na;
  // far: [dx względem miednicy, y], fa; paper: przesunięcie wykroju w x.
  const SHOTS = [
    { t: 0, ...squat(X0), head: 14, near: PINS[0], tip: 1, na: NA, far: CUSH, fa: -50, paper: 0, cape: 0 },
    // nacisk: miednica w dół, dłoń wciska szpilkę
    { t: 0.15, hip: [X0, HY + 0.3], near: add(PINS[0], [0, 0.15]), e: 'o2' },
    { t: 0.3, hip: [X0, HY], near: PINS[0] },
    // dłoń odchodzi, wzrok po papierze
    { t: 0.7, near: [PINS[0][0] - 0.6, -4.2], na: -30, head: 6, tip: 0 },
    // wygładza papier ku przodowi (palce sunąw po papierze)
    { t: 1.0, near: [11.0, -1.0], na: -60, head: 16 },
    { t: 1.45, near: [13.7, -1.15], e: 'l' },
    { t: 1.6, near: [13.0, -2.4], head: 10 },
    // bierze szpilkę z pomidorka
    { t: 2.0, near: POCKET(X0), na: -40, head: -6, tip: 1 },
    // przesuwa się w przysiadzie bliżej (dwa drobne kroczki)
    { t: 2.3, hip: [X0 + 0.7, HY + 0.15], footN: [X0 + 4.0, -0.9], footNa: -10, e: 'o2' },
    { t: 2.5, footN: [X1 + 3.3, 0], footNa: 0, e: 'i2' },
    { t: 2.7, hip: [X1, HY], footF: [X0 + 0.5, -0.9], footFa: -10, e: 'o2' },
    { t: 2.9, footF: [X1 - 0.9, 0], footFa: 0, near: above(PINS[1], 1.4), na: NA, head: 18, e: 'i2' },
    { t: 3.15, near: above(PINS[1], 0.5) },
    { t: 3.3, hip: [X1, HY + 0.3], near: add(PINS[1], [0, 0.15]), e: 'o2' },
    { t: 3.45, hip: [X1, HY], near: PINS[1] },
    { t: 3.85, near: [PINS[1][0] - 1.2, -4.2], na: -30, head: 8, tip: 0 },
    // trzecia szpilka: z pomidorka między dwie wbite
    { t: 4.3, near: POCKET(X1), na: -40, head: -4, tip: 1 },
    { t: 4.8, near: above(PINS[2], 1.2), na: NA, head: 16 },
    { t: 5.0, near: above(PINS[2], 0.45) },
    { t: 5.15, hip: [X1, HY + 0.3], near: add(PINS[2], [0, 0.15]), e: 'o2' },
    { t: 5.3, hip: [X1, HY], near: PINS[2] },
    // wygładza wykrój: dwa pociągnięcia dłonią od środka na boki, głowa idzie za dłonią
    { t: 5.7, near: [13.0, -1.2], na: -62, head: 12, tip: 0 },
    { t: 6.05, near: [15.6, -1.3], head: 20, e: 'l' },
    { t: 6.2, near: [13.2, -2.0] },
    { t: 6.35, near: [12.6, -0.9] },
    { t: 6.7, near: [9.6, -0.9], head: 4, e: 'l' },
    // wstaje, krok w tył, dłonie na biodrach, ogląda robotę
    { t: 7.2, hip: [X1 - 0.3, -8.8], lean: 22, footF: [X1 - 1.6, 0], near: [X1 + 6, -9.5], na: -30, far: [3.2, -13.2], head: 10 },
    { t: 7.6, hip: [X1 - 0.5, STAND_Y], lean: 6, footN: [X1 + 1.6, 0], footF: [X1 - 2.5, 0], near: [X1 + 3.9, -13.4], na: 40, far: [2.6, -14.4], fa: 30, head: 18 },
    ...steps(7.65, 8.4, X1 - 0.5, XS, 1, 'N', (hx) => ({ near: [hx + 4.4, -13.4], far: [2.6, -14.4] })),
    { t: 8.8, head: 26, lean: 2 },
    { t: 9.1, head: 16 },
    { t: 9.35, head: 26 },
    { t: 9.6, head: 12, lean: 8 },
    // kuca znowu i wyjmuje szpilki (trzecia, druga, pierwsza), szpilki wracają do pomidorka
    { t: 10.05, hip: [X1 - 0.2, -8.6], lean: 26, footN: [X1 + 3.3, 0], footF: [X1 - 0.9, 0], near: [X1 + 6.4, -9.5], na: -30, far: [4.2, -11.2], fa: -40, head: 8 },
    { t: 10.4, ...squat(X1), near: above(PINS[2], 1.0), tip: 0, na: NA, far: CUSH, fa: -50, head: 16 },
    { t: 10.5, near: PINS[2], tip: 1 },
    { t: 10.75, near: above(PINS[1], 1.0) },
    { t: 10.85, near: PINS[1], tip: 1 },
    { t: 11.05, near: above(PINS[0], 1.2), head: 12 },
    { t: 11.15, near: PINS[0] },
    { t: 11.45, near: POCKET(X1), na: -40, head: -4 },
    // wyrównuje wykrój: przesuwa papier o włos w przód i z powrotem płasko dłonią
    { t: 11.75, near: [12.6, -1.0], na: -60, head: 14, tip: 0 },
    { t: 12.0, near: [13.2, -1.0], paper: 0.6 },
    { t: 12.2, near: [12.6, -1.0], paper: 0 },
    // przysiad wraca do pierwszego stanowiska, szpilka z pomidorka nad punkt
    { t: 12.35, hip: [X0 + 0.6, HY + 0.15], footF: [X0 - 0.5, -0.8], footFa: -10, near: POCKET(X1 - 0.6), na: -40, e: 'o2' },
        { t: 12.55, footF: [X0 - 0.9, 0], footFa: 0, hip: [X0, HY], e: 'i2' },
    { t: 12.75, footN: [X0 + 3.3, 0], near: above(PINS[0], 1.1), na: NA, head: 14, tip: 1 },
    { t: 13, ...squat(X0), head: 14, near: PINS[0], tip: 1, na: NA, far: CUSH, fa: -50, paper: 0, cape: 0 },
  ];
  const FIELDS = ['hip', 'lean', 'head', 'footN', 'footNa', 'footF', 'footFa', 'near', 'tip', 'na', 'far', 'fa', 'paper', 'cape'];
  const at = timeline(SHOTS, FIELDS);
  // Szpilka w dłoni z palcami: tip 1 → punkt near to grot, tip 0 → near to czubki palców (chwyt + 1 u w osi dłoni).
  const frame = (t) => {
    const p = at(t);
    const wN = wristAt(p.near, p.na, mix([0, 1.0], TIP, p.tip));
    const wF = wristAt([p.hip[0] + p.far[0], p.far[1]], p.fa);
    return {
      key: {
        hip: p.hip, lean: p.lean, head: p.head, footN: p.footN, footNa: p.footNa, footF: p.footF, footFa: p.footFa,
        handN: wN, handNa: p.na, handF: wF, handFa: p.fa, cape: p.cape + capeFor(p.lean),
      },
      tr: { paper: `translate(${r2(p.paper)}px,0)` },
    };
  };
  // Szpilki: w dłoni (h0–h2) i wbite (s0–s2, przed lalką: przy pochyleniu peleryna zwisa nad papierem i zasłaniała je).
  const EVENTS = [
    { t: 0, show: ['h0', 'cush'], hide: ['h1', 'h2', 's0', 's1', 's2'] },
    { t: 0.3, show: ['s0'], hide: ['h0'] },
    { t: 1.85, show: ['h1'] },
    { t: 3.4, show: ['s1'], hide: ['h1'] },
    { t: 4.15, show: ['h2'] },
    { t: 5.3, show: ['s2'], hide: ['h2'] },
    { t: 10.5, show: ['h2'], hide: ['s2'] },
    { t: 10.8, show: ['h1'], hide: ['s1', 'h2'] },
    { t: 11.1, show: ['h0'], hide: ['s0', 'h1'] },
    { t: 11.4, hide: ['h0'] },
    { t: 12.6, show: ['h0'] },
  ];
  const { keys, props } = bake(DUR, frame, EVENTS);
  R.clip('site-pin', {
    act: 'site',
    v: 1,
    dur: DUR,
    props: {
      paper: { z: 'propsB', svg: ((p) => (c) => PAPER_SHD + p(c))(PP('sp-paper', paperBody())), anim: props.paper.anim },
      s0: { z: 'propsF', at: PINS[0], svg: stuckPin(0) },
      s2: { z: 'propsF', at: PINS[2], svg: stuckPin(2) },
      s1: { z: 'propsF', at: PINS[1], svg: stuckPin(1) },
      h0: { slot: 'toolN', front: true, svg: handPin(0) },
      h1: { slot: 'toolN', front: true, svg: handPin(1) },
      h2: { slot: 'toolN', front: true, svg: handPin(2) },
      cush: { slot: 'toolF', front: true, svg: PP('sp-cush', cushSvg()) },
    },
    keys,
  });
})();
