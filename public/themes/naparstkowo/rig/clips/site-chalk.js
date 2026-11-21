'use strict';
// Naparstkowo: budowa, wariant 2 (spec §C.13): kreda krawiecka i drewniana linijka na podłodze.
// Wspólny zestaw (ujęcia, próbkowanie, kroki, klęk, nadgarstek z grotu) jest w site-measure.js (window.NpSite).
//
// Skrzat klęczy na dalszym kolanie przed linijką (koniec przyciska szpulka nici). Bliższa dłoń prowadzi kredę wzdłuż
// krawędzi linijki: tułów pochyla się z 55° do 62°, żeby dłoń doszła do końca kreski (kreska rośnie razem z grotem).
// Zdmuchuje pył (trzy pyłki), odsuwa linijkę o 2 u od siebie w głąb (rzut podłogi: o 1 u w górę), ciągnie drugą kreskę,
// stuka kredą w linijkę, wstaje, cofa się o krok i ogląda kreski z dłonią przy brodzie. Klęka znowu, ściera obie
// kreski dłonią (od prawej, kreska maleje pod dłonią), cofa linijkę i zaczyna od nowa. Dalsza dłoń opiera się
// o bliższe udo (sięgnąć podłogi nie może: dalszy bark stoi wyżej). t = 0: kreda na początku kreski przy linijce.
// Zasięg: kreska ma 7 u (spec 14 u), linijka 12 u — dłoń skrzata z klęku dalej nie sięga.
(() => {
  const R = window.NapRig;
  // rekwizyt malowany jak część (NapRig.paintProp; bez malunku wektor)
  const PP = (n, svg) => (window.NapRig?.paintProp || ((m, s) => (c) => (typeof s === 'function' ? s(c) : s)))(n, svg);
  const D = window.NpDraw;
  const K = window.NpSite;
  if (!R || !D || !K) return;
  const { r2, mix, wristAt, timeline, bake, steps, kneelF, chalkSvg, CHALK_TIP, rise, tuck, lift, stand, capeFor } = K;

  const DUR = 12;
  const HX = 1.0;
  const HY = -5.5;
  const kA = kneelF([HX, HY]);
  const L1 = [[HX + 6.6, 0.2], [HX + 13.4, 0.2]]; // pierwsza kreska (grot kredy), tuż przed przednią krawędzią linijki
  const SH = -1.0; // przesunięcie linijki od widza (rzut podłogi), pierwsza kreska zostaje widoczna przed nią
  const L2 = [[HX + 6.8, 0.2 + SH], [HX + 13.4, 0.2 + SH]];
  const NA = -48; // dłoń z kredą: palce w przód i w dół
  const FAR_KNEEL = [4.4, -7.6];
  const FAR_STAND = [2.9, -14.6];

  // Linijka: drewniana listwa w rzucie podłogi (górna ścianka i przednia krawędź), kreski podziałki bez cyfr.
  const RX0 = HX + 5.6;
  const RX1 = HX + 18.6;
  const RULER_SHD = `<ellipse cx="${r2((RX0 + RX1) / 2)}" cy="-.1" rx="6.6" ry=".7" fill="rgba(58,36,30,.22)"/>`;
  const rulerSvg = () => {
    const top = `M${RX0},-1.35 L${RX1},-1.5 L${RX1 - 0.2},-.62 L${RX0 - 0.2},-.47 Z`;
    const front = `M${RX0 - 0.2},-.47 L${RX1 - 0.2},-.62 L${RX1 - 0.2},-.2 L${RX0 - 0.2},-.05 Z`;
    let s = `${D.olP(`M${RX0},-1.35 L${RX1},-1.5 L${RX1 - 0.2},-.2 L${RX0 - 0.2},-.05 Z`)}`;
    s += `<path d="${top}" fill="#d9b277" stroke="#6e4f2c" stroke-width=".16" stroke-linejoin="round"/>`;
    s += `<path d="${front}" fill="#a87d47" stroke="#6e4f2c" stroke-width=".16" stroke-linejoin="round"/>`;
    for (let i = 1, x = RX0 + 0.6; x < RX1 - 0.3; x += 0.6, i++) {
      const y = -0.47 - (x - RX0) * 0.0125;
      s += `<path d="M${r2(x - 0.2)},${r2(y)} l.03,${i % 5 ? -0.3 : -0.55}" stroke="#4e3418" stroke-width=".09"/>`;
    }
    s += `<path d="M${RX0 + 0.4},-1.1 L${RX1 - 0.6},-1.25" stroke="#f0d6a6" stroke-width=".12" opacity=".8"/>`;
    return s;
  };
  // Szpulka nici leży na końcu linijki jako obciążnik (w skali 0,5).
  const spoolSvg = () => `<g transform="translate(${RX1 - 1.6},-1.9) scale(.5)">${D.olP('M-5.6,-3.8 H5.6 V3.8 H-5.6 Z')}${D.spool('#3f8f8a')}</g>`;
  // Kreska kredą: od (0,0) w prawo, długość z t = 0 (rośnie przez anim scaleX).
  const lineSvg = (len) => `<path d="M0,.08 H${r2(len)}" stroke="#7d86a6" stroke-width=".8" stroke-linecap="round" opacity=".55"/><path d="M0,-.04 H${r2(len)}" stroke="#fdfcf8" stroke-width=".52" stroke-linecap="round"/>`;
  // Pyłek kredy: jasne kółeczko z cieniem.
  const dustSvg = (r) => `<circle r="${r}" fill="#fbf9f3" opacity=".9"/><circle r="${r}" fill="none" stroke="#b9c1d8" stroke-width=".1"/>`;

  const kneel = (lean) => ({ hip: [HX, HY], lean, footN: [HX + 5.0, 0], footNa: 0, footF: kA.footF, footFa: kA.footFa });
  const above = (P, h) => [P[0], P[1] - h];
  const XB = HX - 1.8; // stoi krok za stanowiskiem
  // Kanały: near (grot kredy), na; far ([dx, y] względem miednicy), fa; l1, l2 (długość kresek 0…1, wycieranie
  // zmniejsza od prawej), ruler (przesunięcie linijki 0…1 = SH), cape.
  const SHOTS = [
    { t: 0, ...kneel(55), head: 6, near: L1[0], na: NA, far: FAR_KNEEL, fa: -30, l1: 0, l2: 0, ruler: 0, cape: 0 },
    // pierwsza kreska: tułów pochyla się za dłonią, głowa idzie za grotem
    { t: 1.2, lean: 62, head: 18, near: L1[1], l1: 1, e: 's' },
    { t: 1.45, near: above(L1[1], 1.2), lean: 60, head: 14 },
    // zdmuchuje pył: głowa nisko nad końcem kreski
    { t: 1.75, lean: 64, head: 26, near: [HX + 10.4, -3.4], na: -30 },
    { t: 2.1, lean: 60, head: 14 },
    // odsuwa linijkę w głąb: knykcie na linijce, linijka idzie razem z dłonią
    { t: 2.45, near: [HX + 11.6, -1.1], na: NA, head: 10, ruler: 0 },
    { t: 2.9, near: [HX + 11.6, -1.1 + SH], ruler: 1 },
    { t: 3.2, near: above(L2[0], 0.8), lean: 55, head: 6 },
    { t: 3.35, near: L2[0] },
    // druga kreska
    { t: 4.45, lean: 62, head: 18, near: L2[1], l2: 1, e: 's' },
    { t: 4.65, near: above(L2[1], 1.0), lean: 60 },
    { t: 4.95, lean: 64, head: 26, near: [HX + 10.4, -3.4], na: -30 },
    { t: 5.25, lean: 58, head: 12 },
    // stuka kredą w linijkę (dwa razy), sprawdza równoległość
    { t: 5.45, near: [HX + 9.0, -0.9 + SH], na: NA, head: 8 },
    { t: 5.55, near: [HX + 9.0, -1.6 + SH] },
    { t: 5.65, near: [HX + 9.0, -0.9 + SH] },
    { t: 5.75, near: [HX + 9.0, -1.6 + SH] },
    // wstaje i cofa się o krok
    { t: 6.0, near: [HX + 7.2, -6.6], na: -20, head: 4 },
    { t: 6.15, ...lift(HX) },
    { t: 6.3, ...tuck(HX) },
    { t: 6.45, ...rise(HX), near: [HX + 6.4, -10.4], far: FAR_STAND, head: 2 },
    { t: 6.85, ...stand(HX), near: [HX + 5.4, -12.6], head: 10 },
    ...steps(6.9, 7.6, HX, XB, 1, 'N', (hx) => ({ near: [hx + 5.4, -12.6] })),
    // ogląda kreski z dłonią przy brodzie (kreda w palcach), dwa stuknięcia w brodę
    { t: 8.0, near: [XB + 7.2, -19.6], na: 175, head: 24, lean: 3 },
    { t: 8.4, near: [XB + 7.2, -19.2], head: 20 },
    { t: 8.6, near: [XB + 7.2, -19.7] },
    { t: 8.8, near: [XB + 7.2, -19.2], head: 26 },
    { t: 9.0, near: [XB + 7.2, -19.6] },
    // klęka znowu
    ...steps(9.1, 9.7, XB, HX, 1, 'N', (hx) => ({ near: [hx + 5.4, -12.6], na: -20, head: 12 })),
    { t: 9.95, ...rise(HX), near: [HX + 6.4, -10.4], head: 8 },
    { t: 10.08, ...tuck(HX) },
    { t: 10.2, ...lift(HX) },
    { t: 10.4, ...kneel(58), near: above(L2[1], 0.6), na: -62, far: FAR_KNEEL, fa: -30, head: 16 },
    // ściera drugą kreskę (dłoń od prawej do lewej), cofa linijkę, ściera pierwszą
    { t: 10.85, near: above(L2[0], 0.6), l2: 0, lean: 55, head: 8, e: 'l' },
    { t: 11.05, near: [HX + 9.0, -1.1 + SH], ruler: 1 },
    { t: 11.35, near: [HX + 9.0, -1.1], ruler: 0 },
    { t: 11.5, near: above(L1[1], 0.6), lean: 60, head: 16 },
    { t: 11.8, near: above(L1[0], 0.9), l1: 0, lean: 55, head: 6, e: 'l' },
    { t: 12, ...kneel(55), head: 6, near: L1[0], na: NA, far: FAR_KNEEL, fa: -30, l1: 0, l2: 0, ruler: 0, cape: 0 },
  ];
  const FIELDS = ['hip', 'lean', 'head', 'footN', 'footNa', 'footF', 'footFa', 'near', 'na', 'far', 'fa', 'l1', 'l2', 'ruler', 'cape'];
  const at = timeline(SHOTS, FIELDS);
  // pyłki: chwile zdmuchnięcia i punkt startu (koniec świeżej kreski)
  const PUFFS = [[1.75, L1[1]], [4.95, L2[1]]];
  const dustTr = (t, i) => {
    let s = 'translate(0px,0px) scale(.001)';
    for (const [t0, P] of PUFFS) {
      const f = (t - t0) / 0.7;
      if (f >= 0 && f <= 1) {
        const dx = [1.4, 2.6, 2.0][i] * f;
        const dy = -[1.6, 0.9, 2.4][i] * f;
        s = `translate(${r2(P[0] + 0.4 + dx)}px,${r2(P[1] - 0.4 + dy)}px) scale(${r2(Math.max(0.001, 1 - f * 0.7))})`;
      }
    }
    return s;
  };
  const len1 = L1[1][0] - L1[0][0];
  const len2 = L2[1][0] - L2[0][0];
  const frame = (t) => {
    const p = at(t);
    return {
      key: {
        hip: p.hip, lean: p.lean, head: p.head, footN: p.footN, footNa: p.footNa, footF: p.footF, footFa: p.footFa,
        handN: wristAt(p.near, p.na, CHALK_TIP), handNa: p.na, handF: wristAt([p.hip[0] + p.far[0], p.far[1]], p.fa), handFa: p.fa, cape: p.cape + capeFor(p.lean),
      },
      tr: {
        ruler: `translate(0px,${r2(p.ruler * SH)}px)`,
        l1: `scale(${Math.max(0.001, r2(p.l1))},1)`,
        l2: `scale(${Math.max(0.001, r2(p.l2))},1)`,
        d0: dustTr(t, 0), d1: dustTr(t, 1), d2: dustTr(t, 2),
      },
    };
  };
  const EVENTS = [
    { t: 0, hide: ['l2', 'd0', 'd1', 'd2'] },
    { t: 1.7, show: ['d0', 'd1', 'd2'] },
    { t: 2.5, hide: ['d0', 'd1', 'd2'] },
    { t: 3.3, show: ['l2'] },
    { t: 4.9, show: ['d0', 'd1', 'd2'] },
    { t: 5.7, hide: ['d0', 'd1', 'd2'] },
    { t: 10.9, hide: ['l2'] },
  ];
  const { keys, props } = bake(DUR, frame, EVENTS);
  R.clip('site-chalk', {
    act: 'site',
    v: 2,
    dur: DUR,
    props: {
      l1: { z: 'propsB', at: L1[0], svg: lineSvg(len1), anim: props.l1.anim },
      l2: { z: 'propsB', at: L2[0], svg: lineSvg(len2), anim: props.l2.anim },
      ruler: { z: 'propsB', svg: ((p) => (c) => RULER_SHD + p(c))(PP('sc-ruler', rulerSvg() + spoolSvg())), anim: props.ruler.anim },
      chalk: { slot: 'toolN', front: true, svg: chalkSvg },
      d0: { z: 'propsF', svg: dustSvg(0.32), anim: props.d0.anim },
      d1: { z: 'propsF', svg: dustSvg(0.24), anim: props.d1.anim },
      d2: { z: 'propsF', svg: dustSvg(0.2), anim: props.d2.anim },
    },
    keys,
  });
})();
