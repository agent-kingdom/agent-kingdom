'use strict';
// Ateny, lalka: rejs łodzią gońca (act-sail). Wioślarz siedzi na środkowej ławce twarzą ku rufie, bo łódź płynie dziobem
// naprzód, i ciągnie jedno wiosło obiema rękami: wychylenie, wiosło do wody, ciąg z nóg i pleców, na końcu z rąk,
// wyjęcie dociskiem dłoni, powrót z piórem płasko. Wiosło obraca się na dulce w burcie, dłonie liczone są z tego samego
// wiosła, więc nie odrywają się od drzewca. Kołysze się tylko łódź (mały przechył w rytmie pociągnięć), nie postać.
// Łódź na mapie ma stałą skalę, więc pomocnik (mniejszy) dostaje własną wersję klipu z wyższą burtą i dłuższym piórem.
(() => {
  const AR = window.AtRig;
  if (!AR) return;

  const PALM = AR.skeleton?.palm || [0, 1.47];
  const STROKES = [2.6, 2.8, 2.7]; // trzy pociągnięcia o różnej długości, żeby pętla nie stukała jak metronom
  const STEP = 0.1;
  const rnd = (v) => Math.round(v * 100) / 100;
  const smooth = (f) => f * f * (3 - 2 * f);
  const clamp01 = (f) => Math.max(0, Math.min(1, f));

  // Przebieg wartości w fazie pociągnięcia u (0…1): [u, wartość], wygładzony między punktami.
  const curve = (pts) => (u) => {
    let i = 0;
    while (i < pts.length - 2 && pts[i + 1][0] <= u) i += 1;
    const [a, va] = pts[i];
    const [b, vb] = pts[i + 1];
    return va + (vb - va) * smooth(clamp01((u - a) / (b - a)));
  };
  // Dłonie względem dulki: hx wzdłuż łodzi (+ ku rufie), hy w górę; ramiona pracują na końcu ciągu i na początku powrotu.
  const HX = curve([[0, 5.5], [0.07, 5.5], [0.42, -4.9], [0.48, -4.9], [0.66, 0.2], [0.88, 4.9], [1, 5.5]]);
  const HY = curve([[0, -4.8], [0.07, -7.1], [0.42, -7.3], [0.5, -4.8], [0.9, -4.7], [1, -4.8]]);
  // Pochylenie całego tułowia: plecy ruszają po nogach i kończą przed ramionami, wracają po ramionach.
  const LEAN = curve([[0, 30], [0.1, 29], [0.36, -14], [0.46, -13], [0.58, -5], [0.72, 12], [0.9, 27], [1, 30]]);
  // Miednica: nogi pchają pierwsze, ciało odjeżdża na ławce o ułamek.
  const SLIDE = curve([[0, -2.8], [0.08, -2.8], [0.26, -4.6], [0.5, -4.8], [0.92, -3], [1, -2.8]]);
  // Pióro: w wodzie na sztorc, nad wodą płasko.
  const FEATHER = curve([[0, 0.92], [0.05, 1], [0.44, 1], [0.54, 0.4], [0.86, 0.4], [1, 0.92]]);
  // Piana przy piórze w ciągu.
  const FOAM = curve([[0, 0], [0.07, 0.2], [0.14, 1], [0.4, 1], [0.5, 0], [1, 0]]);
  // Przechył łodzi: nos idzie w górę w ciągu, siada w powrocie (stopnie), lekkie unoszenie.
  const PITCH = curve([[0, 0.5], [0.12, 0.6], [0.4, -0.9], [0.62, -0.5], [1, 0.5]]);
  const HEAVE = curve([[0, 0.25], [0.3, -0.25], [0.7, 0.1], [1, 0.25]]);

  // Nadgarstek bez łamania: dłoń obejmuje drzewce w tym samym punkcie (PALM od nadgarstka), a jej kąt idzie za
  // przedramieniem, żeby zgięcie nie przekraczało WRIST_MAX. Drzewce jest okrągłe, więc pięść może się na nim obrócić;
  // dawniej bliższa dłoń przy chwycie i na końcu ciągu była zgięta o 65–75°.
  const SK = AR.skeleton;
  const WRIST_MAX = 45;
  const RAD = Math.PI / 180;
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const wrapA = (a) => a - 360 * Math.round(a / 360);
  const wristAt = (g, a) => [g[0] + Math.sin(a * RAD) * PALM[1], g[1] - Math.cos(a * RAD) * PALM[1]];
  function easeWrist(hip, hipa, torsoA, side, g, a) {
    if (!SK?.shoulderN || typeof AR.ik2 !== 'function') return { w: wristAt(g, a), a };
    const wo = rotv(SK.waist, hipa);
    const so = rotv(side === 'N' ? SK.shoulderN : SK.shoulderF, torsoA);
    const sh = [hip[0] + wo[0] + so[0], hip[1] + wo[1] + so[1]];
    for (let k = 0; k < 8; k++) {
      const { th2 } = AR.ik2(sh, wristAt(g, a), SK.ua, SK.fa, -1);
      const rel = wrapA(a - th2);
      if (Math.abs(rel) <= WRIST_MAX + 0.5) break;
      a = th2 + Math.sign(rel) * WRIST_MAX;
    }
    return { w: wristAt(g, a), a };
  }

  const DUR = rnd(STROKES.reduce((s, v) => s + v, 0));
  // Punkt czasu t → numer pociągnięcia i faza.
  function phase(t) {
    let at = 0;
    for (let i = 0; i < STROKES.length; i++) {
      if (t < at + STROKES[i] || i === STROKES.length - 1) return { i, u: clamp01((t - at) / STROKES[i]) };
      at += STROKES[i];
    }
    return { i: 0, u: 0 };
  }

  const LB = 24; // rysowana długość części za dulką
  const shaftOut = '<path d="M0,-.4 L18,-.34 L18,.34 L0,.4 Z" fill="#8f6a42" stroke="#4f3a24" stroke-width=".18"/><path d="M0,-.16 L18,-.14" stroke="rgba(255,236,200,.4)" stroke-width=".16"/>';
  const bladeSvg = '<path d="M17.6,-.34 L20,-1.2 L23,-1.32 Q24.2,0 23,1.32 L20,1.2 L17.6,.34 Z" fill="#a07c4e" stroke="#4f3a24" stroke-width=".2" stroke-linejoin="round"/><path d="M18.8,0 L23.4,0" stroke="rgba(60,40,20,.4)" stroke-width=".2"/>';
  const thole = '<path d="M-.55,.9 L-.42,-1.5 L.42,-1.5 L.55,.9 Z" fill="#5a3b1c" stroke="#2e1d0d" stroke-width=".16"/><path d="M-.95,-.7 C-.4,.2 .6,.2 1.05,-.7" fill="none" stroke="#6b5233" stroke-width=".5" stroke-linecap="round"/>';
  const foamSvg = '<ellipse cx="0" cy="0" rx="6" ry="1.5" fill="rgba(240,250,252,.26)"/><ellipse cx="-1" cy=".2" rx="3.4" ry=".7" fill="rgba(255,255,255,.42)"/>';

  // bk: skala łodzi w jednostkach postaci (1 bohater, 1,318 pomocnik).
  function build(bk) {
    const dy = -7 * (bk - 1); // burta pomocnika jest wyżej, więc i on siedzi wyżej
    const T = [4.6, -7.9 + dy]; // dulka w układzie postaci (oś x postaci biegnie ku rufie)
    const SEAT = -10 + dy;
    const RATIO = 3 * (1 + (bk - 1) * 0.9); // dźwignia: pióro ma sięgnąć wody także w większej łodzi
    const IN = LB / RATIO;
    const inner = `<path d="M${rnd(-IN - 1.2)},-.42 Q${rnd(-IN - 1.5)},0 ${rnd(-IN - 1.2)},.42 L0,.4 L0,-.4 Z" fill="#8f6a42" stroke="#4f3a24" stroke-width=".18"/><path d="M${rnd(-IN - 1)},-.15 L0,-.15" stroke="rgba(255,236,200,.4)" stroke-width=".16"/>`;
    const FOOT = 2.2 + dy * 0.6;

    const keys = [];
    const aIn = {};
    const aOut = {};
    const aBlade = {};
    const aFoam = {};
    const rock = {};
    const n = Math.round(DUR / STEP);
    for (let k = 0; k <= n; k++) {
      const t = k === n ? DUR : rnd(k * STEP);
      const { i, u } = phase(t === DUR ? 0 : t);
      const amp = [1, 1.06, 0.96][i];
      const hx = HX(u);
      const hy = HY(u);
      const H = [T[0] + hx, T[1] + hy]; // koniec uchwytu: bliższa dłoń, jej bark jest dalej od wiosła
      const L = Math.hypot(hx, hy);
      const f = Math.max(0.5, 1 - 2.5 / L);
      const G = [T[0] + hx * f, T[1] + hy * f]; // dalsza dłoń, bliżej dulki
      const a = -Math.atan2(hy, hx) * 57.3 - 90; // dłoń poprzecznie do drzewca
      const handA = Math.max(-150, Math.min(-20, a * 0.4 - 62));
      const lean = LEAN(u) * amp;
      const hip = [rnd(SLIDE(u)), rnd(SEAT + (Math.abs(lean) > 20 ? 0.1 : 0))];
      const gN = easeWrist(hip, rnd(lean * 0.3), rnd(lean * 0.3) + rnd(lean * 0.7), 'N', H, handA);
      const gF = easeWrist(hip, rnd(lean * 0.3), rnd(lean * 0.3) + rnd(lean * 0.7), 'F', G, handA);
      const look = i === 2 ? smooth(clamp01((u - 0.56) / 0.12)) * smooth(clamp01((0.92 - u) / 0.12)) : 0; // zerka przez ramię na kurs
      keys.push({
        t,
        hip,
        hipa: rnd(lean * 0.3),
        lean: rnd(lean * 0.7),
        head: rnd(-lean * 0.75 - look * 15 + 2),
        handN: gN.w.map(rnd),
        handF: gF.w.map(rnd),
        handNa: rnd(gN.a),
        handFa: rnd(gF.a),
        footN: [8, rnd(FOOT)],
        footF: [6.8, rnd(FOOT)],
        footNa: 0,
        footFa: 0,
        ease: 'linear',
      });
      // W łodzi: x postaci = −x łodzi; rekwizyty stoją w układzie łodzi.
      const Tb = [-T[0], T[1]];
      const B = [Tb[0] + hx * RATIO, Tb[1] - hy * RATIO];
      const ang = rnd((Math.atan2(B[1] - Tb[1], B[0] - Tb[0]) * 180) / Math.PI);
      const s = rnd(Math.hypot(B[0] - Tb[0], B[1] - Tb[1]) / LB);
      const pct = `${rnd((t / DUR) * 100)}%`;
      const base = `translate(${rnd(Tb[0])}px,${rnd(Tb[1])}px) rotate(${ang}deg)`;
      aIn[pct] = `${base} scaleX(${s})`;
      aOut[pct] = `${base} scaleX(${s})`;
      aBlade[pct] = `${base} scale(${s},${rnd(FEATHER(u))})`;
      const fm = FOAM(u);
      aFoam[pct] = `translate(${rnd(B[0] * 0.92 + Tb[0] * 0.08)}px,${rnd(B[1] * 0.92 + Tb[1] * 0.08)}px) scale(${rnd(Math.max(0.01, fm) * bk)})`;
      rock[pct] = `translateY(${rnd(HEAVE(u) * amp)}px) rotate(${rnd(PITCH(u) * amp)}deg)`;
    }
    const props = {
      oarIn: { at: [0, 0], z: 'propsB', svg: inner, anim: aIn },
      oarOut: { at: [0, 0], z: 'propsF', svg: shaftOut, anim: aOut },
      blade: { at: [0, 0], z: 'propsF', svg: bladeSvg, anim: aBlade },
      foam: { at: [0, 0], z: 'propsF', svg: foamSvg, anim: aFoam },
      tholePin: { at: [-T[0], T[1]], z: 'propsF', svg: thole },
    };
    return { keys, props, rock };
  }

  const hero = build(1);
  const helper = build(Math.round((1.45 / 1.1) * 1000) / 1000);
  AR.clip('sail', { act: 'sail', dur: DUR, set: 'sailor', keys: hero.keys, props: hero.props, selector: '.w.hero.act-sail .rig' });
  AR.clip('sail-pom', { act: 'sail', dur: DUR, set: 'sailor', keys: helper.keys, props: helper.props, selector: '.w.peltast.act-sail .rig' });

  // Postać siedzi tyłem do dziobu: lustro tylko na ciele, łódź i wiosło zostają w układzie mapy. Wiosło z rysunku łodzi
  // znika, bo wiosłuje postać. Korzeń lalki w tym klipie się nie rusza, więc lustro nie gryzie się z klatkami kości.
  if (typeof document !== 'undefined' && !document.getElementById('at-rig-sail')) {
    const frames = Object.entries(hero.rock).map(([q, tr]) => `${q}{transform:${tr}}`).join('');
    const st = document.createElement('style');
    st.id = 'at-rig-sail';
    st.textContent = '.w.act-sail .rig{animation:none!important}.w.act-sail .rig .r-root{transform:scaleX(-1)!important}'
      + '.w.act-sail .rig .boatf .oar{display:none!important}'
      + `@media (prefers-reduced-motion: no-preference){@keyframes at-boat-rock{${frames}}`
      + '.w.act-sail .rig .boatf,.w.act-sail .rig .boatb{transform-origin:0 2px;animation:at-boat-rock var(--rig-t) linear var(--rig-d,0s) infinite}}';
    document.head.append(st);
  }
})();
