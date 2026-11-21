'use strict';
// Naparstkowo: budowa, wariant 3 (spec §C.13): dźwignia z drewnianej linijki na szpulce podważa wielki guzik.
// Wspólny zestaw (ujęcia, próbkowanie, kroki, nadgarstek z punktu) jest w site-measure.js (window.NpSite).
//
// Wzór: wariant dźwigni w ateny/rig/clips/site-measure.js — dłonie są liczone z położenia linijki w każdej próbce,
// więc trzymają ją dokładnie. Linijka leży na szpulce (oś obrotu F), koniec wsunięty pod brzeg guzika (r 4 u).
// Skrzat w wykroku naciska drugi koniec obiema dłońmi: guzik przetacza się o 1/8 obrotu w przód, ale leży w płytkim
// dołku, więc po puszczeniu stacza się z powrotem i kołysze. Trzy podważenia (trzecie mocniej, na palcach), między
// nimi strząsa dłoń, ociera czoło, przestępuje; na końcu prostuje się z rękami na biodrach, zaciera dłonie i chwyta
// znowu. t = 0: w pół nacisku, guzik uniesiony (poza czytelna bez ruchu).
(() => {
  const R = window.NapRig;
  // rekwizyt malowany jak część (NapRig.paintProp; bez malunku wektor)
  const PP = (n, svg) => (window.NapRig?.paintProp || ((m, s) => (c) => (typeof s === 'function' ? s(c) : s)))(n, svg);
  const D = window.NpDraw;
  const K = window.NpSite;
  if (!R || !D || !K) return;
  const { r2, rad, rotv, add, mix, wristAt, timeline, bake, steps, onToe, capeFor, STAND_Y } = K;

  const DUR = 13;
  const F = [11, -2.7]; // oś obrotu linijki: wierzch szpulki
  const TIP = 3.6; // od osi do końca pod guzikiem
  const HANDLE = 12.8; // od osi do końca w dłoniach
  const A_HI = 42; // kąt linijki (w dół-w prawo od osi do końca pod guzikiem): koniec dłoni w górze
  const A_LO = 27;
  const BTN = { r: 4, c: [16.6, -4.0] };
  const HX = -3.6; // miednica w wykroku
  // Punkt na linijce w odległości s od osi (s > 0 ku guzikowi, s < 0 ku dłoniom), plus n w poprzek (n > 0 w górę).
  const onLever = (a, s, n = 0) => {
    const d = [Math.cos(rad(a)), Math.sin(rad(a))];
    const up = [d[1], -d[0]];
    return [F[0] + d[0] * s + up[0] * n, F[1] + d[1] * s + up[1] * n];
  };

  // Linijka-dźwignia w osi x od −HANDLE do TIP (oś obrotu w 0,0), z podziałką bez cyfr i mosiężnym okuciem.
  const W = 0.85;
  const leverSvg = () => {
    const d = `M${-HANDLE},${-W / 2} L${TIP},${-W / 2} L${TIP + 0.35},0 L${TIP},${W / 2} L${-HANDLE},${W / 2} Z`;
    let s = `${D.olP(d)}<path d="${d}" fill="#d2a86a" stroke="#6e4f2c" stroke-width=".18" stroke-linejoin="round"/>`;
    s += `<path d="M${-HANDLE + 0.3},${-W / 2 + 0.16} L${TIP - 0.2},${-W / 2 + 0.16}" stroke="#f0d6a6" stroke-width=".14"/>`;
    for (let x = -HANDLE + 0.7, i = 1; x < TIP - 0.4; x += 0.7, i++) s += `<path d="M${r2(x)},${-W / 2} v${i % 5 ? 0.25 : 0.42}" stroke="#4e3418" stroke-width=".1"/>`;
    s += `<path d="M${-HANDLE},${-W / 2} h.7 v${W} h-.7 Z" fill="#c99a45" stroke="#7a5420" stroke-width=".14"/>`;
    return s;
  };
  // Szpulka-podpora (leży na boku, wierzch w osi F) i dołek pod guzikiem.
  const SPOOL_P = PP('sl-spool', `${D.olP('M-5.6,-3.8 H5.6 V3.8 H-5.6 Z')}${D.spool('#c3549d')}`);
  const fulcrumSvg = (c) => `<ellipse cx="${F[0]}" cy="-.1" rx="2.6" ry=".5" fill="rgba(58,36,30,.28)"/><g transform="translate(${F[0]},${r2(F[1] + 1.36)}) scale(.36)">${SPOOL_P(c)}</g>`;
  const dentSvg = () => `<ellipse cx="${BTN.c[0]}" cy=".1" rx="4.6" ry=".9" fill="rgba(58,36,30,.3)"/><path d="M${BTN.c[0] - 4.8},.15 Q${BTN.c[0]},1.1 ${BTN.c[0] + 4.8},.15" fill="none" stroke="#8a6a4f" stroke-width=".2" opacity=".6"/>`;
  const buttonSvg = () => D.bigButton(BTN.r);

  // Guzik toczy się o kąt phi (stopnie, > 0 w przód): środek przesuwa się o r·phi, obrót phi (bez poślizgu).
  const roll = (phi) => [BTN.r * rad(phi), 0];

  // Kanały: a (kąt linijki), phi (obrót guzika), sF (gdzie dalsza dłoń trzyma linijkę, s < 0; bliższa w SN), offN (0 = na linijce,
  // 1 = dłoń wolna w punkcie freeN), freeN, na; offF / freeF analogicznie dla dalszej dłoni.
  const STRAIN = { hip: [HX + 0.5, -8.7], lean: 48, head: 22 };
  const READY = { hip: [HX, -9.5], lean: 32, head: 10 };
  const FEET = { footN: [HX + 3.6, 0], footNa: 0, footF: [HX - 3.4, 0], footFa: 0 };
  const SHOTS = [
    { t: 0, ...FEET, hip: [HX + 0.3, -9.0], lean: 42, head: 18, a: 32, phi: 26, sF: -11.6, offN: 0, offF: 0, freeN: [0, -14], freeF: [0, -14], na: -30, fa: -30, cape: 0 },
    { t: 0.55, ...STRAIN, a: A_LO, phi: 45, e: 'o2' },
    // trzyma: drżenie
    { t: 0.75, lean: 49, head: 24, a: A_LO + 0.6, phi: 44 },
    { t: 0.95, lean: 47.5, a: A_LO - 0.3, phi: 45 },
    // puszcza: guzik stacza się do dołka i kołysze
    { t: 1.45, ...READY, a: A_HI, phi: -7, e: 's' },
    { t: 1.75, phi: 3, head: 16 },
    { t: 2.0, phi: 0 },
    // strząsa bliższą dłoń przy biodrze
    { t: 2.2, offN: 1, freeN: [HX + 4.8, -12.6], na: -10, head: 4 },
    { t: 2.35, freeN: [HX + 5.2, -11.6], na: 20 },
    { t: 2.5, freeN: [HX + 4.8, -12.8], na: -30 },
    { t: 2.65, freeN: [HX + 5.2, -11.6], na: 20 },
    { t: 2.8, freeN: [HX + 4.8, -12.6], na: -10 },
    { t: 3.1, offN: 0, na: -30, head: 10 },
    // drugie podważenie
    { t: 3.95, ...STRAIN, a: A_LO, phi: 45, head: 26, e: 'i2' },
    { t: 4.15, lean: 49.5, a: A_LO + 0.5 },
    { t: 4.35, lean: 48, a: A_LO, phi: 45 },
    { t: 4.85, ...READY, a: A_HI, phi: -8, e: 's' },
    { t: 5.15, phi: 3.5 },
    { t: 5.4, phi: 0 },
    // ociera czoło grzbietem dłoni (dłoń w linii przedramienia, jak w Atenach), dalsza trzyma linijkę
    { t: 5.65, offN: 1, freeN: [HX + 9.2, -18.2], na: -110, lean: 26, hip: [HX - 0.2, -9.9], head: 0 },
    { t: 5.85, freeN: [HX + 8.0, -24.4], na: -160, lean: 24, head: -4 },
    { t: 6.1, freeN: [HX + 9.0, -25.6], head: -8 },
    { t: 6.3, freeN: [HX + 7.6, -25.4], head: -2 },
    { t: 6.45, freeN: [HX + 9.2, -18.0], na: -100 },
    { t: 6.7, offN: 0, na: -30, lean: 32, hip: [HX, -9.5], head: 8 },
    // przestępuje: dalsza stopa dalej w tył, mocniejszy wykrok
    { t: 6.8, footF: [HX - 3.0, -1.4], footFa: -10, hip: [HX + 0.1, -9.7], e: 'o2' },
    { t: 7.1, footF: [HX - 4.4, 0], footFa: 0, hip: [HX - 0.2, -9.3], e: 'i2' },
    // trzecie podważenie, mocniej: na palcach dalszej stopy, guzik o kilka stopni dalej
    { t: 7.95, hip: [HX + 0.7, -8.5], lean: 52, head: 28, a: A_LO - 1.5, phi: 54, footF: onToe([HX - 4.4, 0], 30, K.TOE), footFa: 30, e: 'i2' },
    { t: 8.2, lean: 53, a: A_LO - 1.0, phi: 53 },
    { t: 8.45, lean: 52, a: A_LO - 1.5, phi: 54 },
    { t: 9.0, hip: [HX - 0.1, -9.5], lean: 30, head: 12, a: A_HI, phi: -10, footF: [HX - 4.4, 0], footFa: 0, e: 's' },
    { t: 9.3, phi: 4.5 },
    { t: 9.55, phi: -1.5 },
    { t: 9.75, phi: 0 },
    // prostuje się, ręce na biodrach, patrzy na guzik i kręci głową
    { t: 10.2, offN: 1, offF: 1, freeN: [HX + 3.5, -14.6], na: 30, freeF: [HX + 2.8, -14.8], fa: 30, hip: [HX - 0.6, -9.6], lean: 6, head: 14 },
    { t: 10.5, head: 6 },
    { t: 10.75, head: 18 },
    { t: 11.0, head: 8 },
    // zaciera dłonie przed piersią
    { t: 11.35, freeN: [HX + 6.4, -15.4], na: -70, freeF: [HX + 5.6, -15.8], fa: -70, head: 4, lean: 10 },
    { t: 11.5, freeN: [HX + 6.9, -15.6] },
    { t: 11.65, freeN: [HX + 6.0, -15.3] },
    { t: 11.8, freeN: [HX + 6.9, -15.6] },
    // chwyta linijkę i zaczyna naciskać
    { t: 12.25, offN: 0, offF: 0, sF: -11.6, na: -30, fa: -30, ...READY },
    { t: 13, ...FEET, hip: [HX + 0.3, -9.0], lean: 42, head: 18, a: 32, phi: 26, sF: -11.6, offN: 0, offF: 0, na: -30, fa: -30, cape: 0, e: 'i2' },
  ];
  const SN = -9.6; // chwyt bliższej dłoni na linijce (od osi)
  const GRIP_A = -62; // kąt bliższej dłoni względem linijki
  const FIELDS = ['hip', 'lean', 'head', 'footN', 'footNa', 'footF', 'footFa', 'a', 'phi', 'sF', 'offN', 'offF', 'freeN', 'freeF', 'na', 'fa', 'cape'];
  const at = timeline(SHOTS, FIELDS);
  const a0 = SHOTS[0].a;
  const phi0 = SHOTS[0].phi;
  const frame = (t) => {
    const p = at(t);
    // pięść leży na linijce: chwyt 0,55 u nad jej osią
    const oN = Math.max(0, Math.min(1, p.offN));
    const gN = mix(onLever(p.a, SN, 0.6), p.freeN, oN);
    // bliższa dłoń na linijce trzyma stały kąt względem niej (GRIP_A), więc kopia linijki w jej slocie stoi w miejscu
    const na = mix(p.a + GRIP_A, p.na, oN);
    const gF = mix(onLever(p.a, p.sF, 0.6), p.freeF, Math.max(0, Math.min(1, p.offF)));
    const rl = roll(p.phi);
    const r0 = roll(phi0);
    return {
      key: {
        hip: p.hip, lean: p.lean, head: p.head, footN: p.footN, footNa: p.footNa, footF: p.footF, footFa: p.footFa,
        handN: wristAt(gN, na), handNa: na, handF: wristAt(gF, p.fa), handFa: p.fa, cape: p.cape + capeFor(p.lean),
      },
      tr: {
        lever: `rotate(${r2(p.a - a0)}deg)`,
        // toczenie względem pozy z t = 0 (rysunek stoi w niej), lekkie uniesienie przy największym wychyleniu
        btn: (() => {
          const lift = (phi) => -0.5 * Math.max(0, Math.sin(rad(phi * 2)));
          const d = rotv([rl[0] - r0[0], lift(p.phi) - lift(phi0)], -phi0); // w układzie rysunku (obrócony o phi0)
          return `translate(${r2(d[0])}px,${r2(d[1])}px) rotate(${r2(p.phi - phi0)}deg)`;
        })(),
      },
    };
  };
  const EVENTS = [{ t: 0, show: ['leverN'] }, { t: 2.0, hide: ['leverN'] }, { t: 3.1, show: ['leverN'] }, { t: 5.5, hide: ['leverN'] }, { t: 6.7, show: ['leverN'] }, { t: 10.0, hide: ['leverN'] }, { t: 12.25, show: ['leverN'] }];
  const { keys, props } = bake(DUR, frame, EVENTS);
  const btnAt = add(BTN.c, roll(phi0));
  btnAt[1] -= 0.5 * Math.max(0, Math.sin(rad(phi0 * 2)));
  R.clip('site-lever', {
    act: 'site',
    v: 3,
    dur: DUR,
    props: {
      dent: { z: 'propsB', svg: dentSvg },
      fulcrum: { z: 'propsB', svg: fulcrumSvg },
      button: { z: 'propsB', at: btnAt.map(r2), rot: phi0, svg: PP('sl-button', buttonSvg()), anim: props.btn.anim },
      lever: { z: 'propsB', at: F, rot: a0, svg: PP('sl-lever', leverSvg()), anim: props.lever.anim },
      // Ta sama linijka w slocie bliższej dłoni (nad tułowiem i nogami): w świecie pokrywa się z kopią z propsB, ale
      // rysuje się przed ciałem, więc widać ją między dłońmi. Widoczna, gdy dłoń trzyma linijkę.
      leverN: { slot: 'toolN', svg: () => `<g transform="rotate(${-GRIP_A}) translate(${-SN},.6)">${leverSvg()}</g>` },
    },
    keys,
  });
})();
