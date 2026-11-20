'use strict';
// Ateny, lalka: Pireus. Tragarz przy amforach: kuca z ugiętymi kolanami i prostymi plecami, chwyta amforę za oba ucha,
// wstaje z nóg, przestępuje pod ciężarem, stawia ją z powrotem i układa, a potem ściąga linę obiema rękami.
// Amfora to jeden rekwizyt z własną animacją: dłonie w IK idą za tymi samymi punktami, więc nie odrywają się od uch.
(() => {
  const AR = window.AtRig;
  if (!AR) return;

  const PALM = AR.skeleton?.palm || [0, 1.47];
  const DUR = 8.6;
  const STEP = 0.1;
  const JH = 14.6; // wysokość amfory w jednostkach postaci
  const JS = JH / 21.8;
  const JAR_D = 'M-0.8,0 L-1.1,-2.4 C-3.8,-5 -5.8,-9.4 -5.6,-12.6 C-5.4,-15.2 -3.8,-16.6 -2,-17 L-1.8,-20.2 L-2.6,-20.4 L-2.6,-21.8 L2.6,-21.8 L2.6,-20.4 L1.8,-20.2 L2,-17 C3.8,-16.6 5.4,-15.2 5.6,-12.6 C5.8,-9.4 3.8,-5 1.1,-2.4 L0.8,0 Z';
  const JAR_H = 'M-1.9,-19.6 C-5,-20.2 -5.9,-17.4 -4.7,-15.4 M1.9,-19.6 C5,-20.2 5.9,-17.4 4.7,-15.4';
  const JAR = `<g transform="scale(${JS.toFixed(3)})"><path d="${JAR_H}" fill="none" stroke="#7d4526" stroke-width="1.5" stroke-linecap="round"/>`
    + `<path d="${JAR_D}" fill="#b9673a" stroke="#5f3219" stroke-width=".55"/>`
    + '<path d="M2.6,-15.4 C4.8,-13.6 5.1,-9.6 3.2,-5.8 L1.1,-2.4 L0.8,0 L-.2,0 C1.8,-5 3.2,-10 2.6,-15.4 Z" fill="rgba(40,18,6,.34)"/>'
    + '<path d="M-3.8,-14.4 C-4.6,-11.8 -4.2,-8.6 -2.8,-6.2" fill="none" stroke="rgba(255,226,190,.42)" stroke-width="1.1" stroke-linecap="round"/></g>';
  const SH = '<ellipse cx="0" cy="0" rx="4.4" ry="1.3" fill="rgba(30,20,8,.32)"/>';
  const ROPE_A = [23.4, -6.6]; // lina biegnie od palika cumowniczego przed postacią
  const ROPE_LEN = 10;
  const STAKE = '<ellipse cx="23.6" cy=".2" rx="2.8" ry=".9" fill="rgba(30,20,8,.3)"/><path d="M22.5,0 L22.8,-7.6 Q23.5,-8.5 24.2,-7.6 L24.5,0 Z" fill="#6b4c2c" stroke="#33200f" stroke-width=".2"/><path d="M23.7,-7.8 L23.9,-.2" stroke="rgba(255,236,200,.28)" stroke-width=".28"/><path d="M22.6,-6.3 Q23.5,-5.6 24.4,-6.3 M22.6,-5.4 Q23.5,-4.7 24.4,-5.4" fill="none" stroke="#6b5233" stroke-width=".5"/>';
  // Bliższa dłoń na wierzchu amfory: ta sama malowana część, żeby palce leżały na uchu, a nie pod nim.
  const hp = AR.parts?.sets?.base?.hand;
  const PX = AR.parts?.px || 29;
  const HAND_TOP = hp ? `<image href="/themes/ateny/rig/${hp.f}" x="${(-hp.ax / PX).toFixed(2)}" y="${(-hp.ay / PX).toFixed(2)}" width="${(hp.w / PX).toFixed(2)}" height="${(hp.h / PX).toFixed(2)}" preserveAspectRatio="none"/>` : '';

  const mix = (a, b, f) => a + (b - a) * f;
  const smooth = (f) => f * f * (3 - 2 * f);
  const EASE = { s: smooth, in: (f) => f * f * f, out: (f) => 1 - (1 - f) ** 3 };

  const JX = 7.9; // amfora stoi tuż przed palcami, a dalsza dłoń sięga ucha bez przeprostu
  const REST = { hip: [0, -19.3], lean: 2, hipa: 0, head: 3, footN: [2.2, 0], footF: [-3.4, 0], footNa: 0, footFa: 0, handN: [1.6, -18.8], handF: [-0.4, -19], handNa: -6, handFa: -6, g: 0, r: 0, jar: [JX, 0, 0] };
  const SQUAT = { hip: [-2.2, -13.4], lean: 47, head: -22 };

  // Ujęcia pracy. Pominięte pole trzyma wartość z poprzedniego ujęcia; g = 1: dłonie na uchach, r = 1: dłonie na linie.
  const POSES = [
    { t: 0, ...REST },
    { t: 0.3, head: 16, lean: 4 }, // patrzy na amforę
    // przysiad: biodra w tył i w dół, plecy pochylone, ręce sięgają uch
    { t: 1.1, ...SQUAT, handN: [5, -15], handF: [11, -15], handNa: -24, handFa: -24 },
    { t: 1.4, g: 1, handNa: 8, handFa: -8 },
    { t: 1.6, hip: [-2.2, -13], lean: 48 }, // napięcie, zanim ciężar drgnie
    // wstaje z nóg, amfora tuż przy ciele
    { t: 2.5, hip: [0.2, -18.8], lean: 10, head: 2, jar: [5.9, -6.4, -3] },
    // niesie ciężar, przestępuje: ciężar na przednią, tylna do przodu i z powrotem
    { t: 3, hip: [1.1, -19], jar: [6.3, -6.8, -2] },
    { t: 3.45, footF: [-0.4, -1.75], footFa: 20, e: 's' },
    { t: 3.8, footF: [0.8, 0], footFa: 0, hip: [1.3, -18.8] },
    { t: 4.3, footF: [-1.2, -1.75], footFa: 20, hip: [0.2, -19] },
    { t: 4.6, footF: [-3.4, 0], footFa: 0, hip: [0, -18.9] },
    // stawia kolanami, nie plecami
    { t: 5.4, ...SQUAT, jar: [JX - 0.5, 0, -2], head: -20 },
    // układa: dosuwa i obraca na miejsce
    { t: 5.7, jar: [JX, 0, 0] },
    { t: 5.95, g: 0, handN: [5, -14.4], handF: [11, -14.4], handNa: -24, handFa: -24 },
    // prostuje się i sięga po linę
    { t: 6.6, hip: [0.8, -19.2], lean: 14, head: -6, handN: [8.2, -21.2], handF: [5.2, -22.2], handNa: -66, handFa: -66 },
    { t: 6.8, r: 1 },
    // ciąg: odchyla się na tylną nogę, ręce do biodra
    { t: 7.35, hip: [-1.8, -19.2], lean: -11, head: 6, handN: [3.4, -20.2], handF: [0.2, -21.8], handNa: -60, handFa: -60, e: 'out' },
    { t: 7.55, hip: [-1.2, -19.3], lean: -7 },
    { t: 7.75, r: 0, lean: -2 },
    { t: DUR, ...REST },
  ];
  const filled = [];
  POSES.forEach((p, i) => filled.push({ ...(i ? filled[i - 1] : {}), ...p, e: p.e || 's' }));

  const lerpV = (a, b, f) => a.map((v, i) => mix(v, b[i], f));
  function poseAt(t) {
    let i = 0;
    while (i < filled.length - 2 && filled[i + 1].t <= t) i += 1;
    const a = filled[i];
    const b = filled[i + 1];
    const f = EASE[b.e]((t - a.t) / Math.max(1e-6, b.t - a.t));
    const out = {};
    for (const k of Object.keys(b)) {
      if (k === 't' || k === 'e') continue;
      out[k] = Array.isArray(b[k]) ? lerpV(a[k], b[k], f) : mix(a[k], b[k], f);
    }
    return out;
  }
  // Punkt w układzie amfory (0,0 stopka, −v w górę) w układzie postaci.
  function onJar(j, u, v) {
    const r = (j[2] * Math.PI) / 180;
    return [j[0] + u * Math.cos(r) - v * Math.sin(r), j[1] + u * Math.sin(r) + v * Math.cos(r)];
  }
  const wrist = (g, a) => {
    const r = (a * Math.PI) / 180;
    return [g[0] + Math.sin(r) * PALM[1], g[1] - Math.cos(r) * PALM[1]];
  };

  // Nadgarstek bez łamania: chwyt (dłoń, PALM od nadgarstka) zostaje w miejscu, a kąt dłoni idzie za przedramieniem tak,
  // żeby zgięcie nadgarstka nie przekraczało WRIST_MAX. Ucha amfory to pętle, więc dłoń może się na nich obrócić; dawniej
  // dłonie wisiały pionowo z ucha przy przedramieniu prawie poziomym (nadgarstek zgięty o 65–70°).
  const SK = AR.skeleton;
  const WRIST_MAX = 48;
  const RAD = Math.PI / 180;
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const wrapA = (a) => a - 360 * Math.round(a / 360);
  const gripOf = (w, a) => [w[0] - Math.sin(a * RAD) * PALM[1], w[1] + Math.cos(a * RAD) * PALM[1]];
  function shoulder(p, side) {
    const hipa = p.lean * 0.18;
    const waist = [p.hip[0] + rotv(SK.waist, hipa)[0], p.hip[1] + rotv(SK.waist, hipa)[1]];
    const o = rotv(side === 'N' ? SK.shoulderN : SK.shoulderF, p.lean);
    return [waist[0] + o[0], waist[1] + o[1]];
  }
  function easeWrist(p, side, w, a) {
    if (!SK?.shoulderN || typeof AR.ik2 !== 'function') return { w, a };
    const sh = shoulder(p, side);
    const g = gripOf(w, a);
    for (let k = 0; k < 8; k++) {
      const { th2 } = AR.ik2(sh, wrist(g, a), SK.ua, SK.fa, -1);
      const rel = wrapA(a - th2);
      if (Math.abs(rel) <= WRIST_MAX + 0.5) break;
      a = th2 + Math.sign(rel) * WRIST_MAX;
    }
    return { w: wrist(g, a), a };
  }

  const rnd = (v) => Math.round(v * 100) / 100;
  const keys = [];
  const jarAnim = {};
  const shAnim = {};
  const ropeAnim = {};
  const handAnim = {};
  const n = Math.round(DUR / STEP);
  for (let i = 0; i <= n; i++) {
    const t = i === n ? DUR : rnd(i * STEP);
    const p = poseAt(t);
    // Na linie tylna dłoń prowadzi, a przednia leży na tej samej prostej, o szerokość chwytu bliżej palika.
    const dRope = [ROPE_A[0] - p.handF[0], ROPE_A[1] - p.handF[1]];
    const lRope = Math.hypot(dRope[0], dRope[1]);
    const onRope = [p.handF[0] + (dRope[0] / lRope) * 2.4, p.handF[1] + (dRope[1] / lRope) * 2.4];
    const fixN = easeWrist(p, 'N', lerpV(lerpV(p.handN, onRope, p.r), wrist(onJar(p.jar, -3.9, -11.8), p.handNa), p.g), p.handNa);
    const fixF = easeWrist(p, 'F', lerpV(p.handF, wrist(onJar(p.jar, 3.9, -11.8), p.handFa), p.g), p.handFa);
    const hN = fixN.w;
    const hF = fixF.w;
    keys.push({
      t,
      hip: p.hip.map(rnd),
      hipa: rnd(p.lean * 0.18),
      lean: rnd(p.lean * 0.82),
      head: rnd(p.head),
      handN: hN.map(rnd),
      handF: hF.map(rnd),
      handNa: rnd(fixN.a),
      handFa: rnd(fixF.a),
      footN: p.footN.map(rnd),
      footF: p.footF.map(rnd),
      footNa: rnd(p.footNa),
      footFa: rnd(p.footFa),
      ease: 'linear',
    });
    const pct = `${rnd((t / DUR) * 100)}%`;
    jarAnim[pct] = `translate(${rnd(p.jar[0])}px,${rnd(p.jar[1])}px) rotate(${rnd(p.jar[2])}deg)`;
    const lift = Math.min(1, Math.max(0, -p.jar[1] / 6));
    shAnim[pct] = `translate(${rnd(p.jar[0])}px,.3px) scale(${rnd(1 - lift * 0.7)})`;
    // Lina leży luźno przy ziemi, a napięta idzie do bliższej dłoni.
    const hold = [mix(ROPE_A[0] - 12, p.handF[0], p.r), mix(-0.5, p.handF[1] + 1, p.r)];
    const dx = hold[0] - ROPE_A[0];
    const dy = hold[1] - ROPE_A[1];
    handAnim[pct] = `translate(${rnd(hN[0])}px,${rnd(hN[1])}px) rotate(${rnd(fixN.a)}deg)`;
    ropeAnim[pct] = `translate(${ROPE_A[0]}px,${ROPE_A[1]}px) rotate(${rnd((Math.atan2(dy, dx) * 180) / Math.PI)}deg) scaleX(${rnd(Math.hypot(dx, dy) / ROPE_LEN)})`;
  }

  keys.find((k) => k.t >= 1.3).show = ['handTop'];
  keys.find((k) => k.t >= 5.8).hide = ['handTop'];

  AR.clip('harbor', {
    act: 'harbor',
    dur: DUR,
    set: 'sailor',
    props: {
      jarShadow: { at: [0, 0], z: 'propsB', svg: SH, anim: shAnim },
      rope: { at: [0, 0], z: 'propsB', svg: `<path d="M0,-.3 L${ROPE_LEN},-.3 L${ROPE_LEN},.3 L0,.3 Z" fill="#6b5233"/>`, anim: ropeAnim },
      stake: { at: [0, 0], z: 'propsB', svg: STAKE },
      jar: { at: [0, 0], z: 'propsF', svg: JAR, anim: jarAnim },
      handTop: { at: [0, 0], z: 'propsF', svg: HAND_TOP, anim: handAnim },
    },
    keys,
  });
})();
