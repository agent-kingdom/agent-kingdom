'use strict';
// Ateny, lalka: Metroon. Czytelnik przy wysokim stole trzyma zwój oburącz i czyta kolumnę: głowa przesuwa się skokami w
// dół, wraca na górę następnej kolumny, a dłonie przewijają (jedna zwija, druga rozwija). Zatrzymuje się, unosi wzrok,
// kiwa głową. Przenosi ciężar, robi krok do stołu, kładzie zwój na blacie i wodzi palcem po wierszu, potem zwija, odkłada
// i bierze następny. Zwój to wałki i arkusz z własnymi animacjami; dłonie w IK idą za tymi samymi punktami.
// Stół jest w jednostkach mapy, więc dla pomocnika (k = 1,1) leży wyżej i dalej niż dla bohatera (k = 1,45).
(() => {
  if (!window.AtRig || typeof window.AtRig.clip !== 'function') return;

  const DUR = 16;
  const STEP = 0.12;
  const TS = 14; // chwila zamiany zwoju: dłonie są już na następnym

  const mix = (a, b, f) => a + (b - a) * f;
  const lerpV = (a, b, f) => a.map((v, i) => mix(v, b[i], f));
  const smooth = (f) => f * f * (3 - 2 * f);
  const EASE = { s: smooth, in: (f) => f * f * f, out: (f) => 1 - (1 - f) ** 3, l: (f) => f };
  const rnd = (v) => Math.round(v * 100) / 100;
  const r3 = (v) => Math.round(v * 1000) / 1000;

  // Ujęcia. Pominięte pole trzyma wartość poprzedniego ujęcia.
  // open: rozwarcie zwoju, lay: 0 w dłoniach, 1 na blacie, nf: 1 palec na tekście, ns: miejsce palca w wierszu,
  // rel: dłonie przechodzą z odłożonego zwoju na następny, wN i wF: obrót nadgarstków przy przewijaniu.
  const HOLD_C = [8.1, -28.3]; // zwój w dłoniach: pod brodą, w linii wzroku
  // Dalsza dłoń na górnym wałku: przedramię idzie stromo w górę, więc dłoń leży wzdłuż niego (przy -95° nadgarstek był
  // odgięty o 72°). Wałek ma własną animację, a punkt chwytu wylicza wrist(), więc zwój zostaje na miejscu.
  const HOLD_AF = -135;
  const POSES = (T) => [
    { t: 0, hip: [0.3, -19.65], lean: 6, head: 20, footN: [2.6, 0], footF: [-2.4, 0], c: HOLD_C, open: 1, lay: 0, nf: 0, ns: 0, rel: 0, aN: -80, aF: HOLD_AF, wN: 0, wF: 0, fa: 0 },
    // oczy schodzą wzdłuż kolumny: krótki skok, długie zatrzymanie
    { t: 1.1 },
    { t: 1.28, head: 22.5 },
    { t: 2.3 },
    { t: 2.48, head: 25 },
    { t: 3.3 },
    { t: 3.48, head: 27.5, lean: 6.8 },
    { t: 4.1 },
    // powrót na górę następnej kolumny: przewija, ciężar przechodzi na tylną nogę
    { t: 4.4, head: 21, lean: 6, open: 0.82, wN: -16, wF: 14 },
    { t: 4.75, open: 0.68, wN: 10, wF: -12, hip: [-0.1, -19.68] },
    { t: 5.1, open: 0.84, wN: -14, wF: 12, hip: [-0.4, -19.7] },
    { t: 5.45, open: 1, wN: 0, wF: 0 },
    { t: 6.3 },
    { t: 6.48, head: 23 },
    { t: 7.3 },
    { t: 7.48, head: 25.5 },
    { t: 7.95 },
    // unosi wzrok, zastanawia się, kiwa głową ze zrozumieniem; ciężar wraca na przednią nogę
    { t: 8.3, head: 7, lean: 3.5, hip: [0.35, -19.65] },
    { t: 8.62, head: 18 },
    { t: 8.92, head: 8 },
    { t: 9.2, head: 16 },
    { t: 9.45, head: 10 },
    // odciąża przednią nogę i robi krok do stołu
    { t: 10.0, hip: [-0.5, -19.7], head: 16 },
    { t: 10.25, footN: [T.stepN * 0.5 + 1.3, -1.1], fa: 10, e: 'l' },
    { t: 10.55, footN: [T.stepN, 0], fa: 0, hip: [T.hip[0] * 0.8, T.hip[1] - 0.15], lean: T.lean * 0.6, head: 16, c: T.mid },
    // kładzie otwarty zwój na blacie
    { t: 11.15, lay: 1, hip: T.hip, lean: T.lean, head: 15, aN: T.aL, aF: T.aL - 8 },
    // bliższa dłoń zostawia wałek, palec idzie po wierszu skokami, głowa za nim
    { t: 11.5, nf: 1, ns: 0, aN: T.aP },
    { t: 11.95 },
    { t: 12.1, ns: 0.34, head: 16 },
    { t: 12.4 },
    { t: 12.55, ns: 0.66, head: 17 },
    { t: 12.85 },
    { t: 13.0, ns: 1, head: 18 },
    { t: 13.15, head: 12 },
    // zwija: palec wraca na wałek, dłonie schodzą się
    { t: 13.35, head: 16, nf: 0, aN: T.aL },
    { t: 13.78, open: 0.04, wN: -14, wF: 14 },
    // zostawia zwinięty zwój, dłonie przechodzą na następny
    { t: TS, rel: 1, wN: 0, wF: 0 },
    // podnosi, prostuje się
    { t: 14.6, lay: 0, hip: [T.hip[0] * 0.7, T.hip[1] - 0.1], lean: T.lean * 0.45, head: 16, c: T.mid, aN: -80, aF: HOLD_AF },
    // krok z powrotem i rozwijanie
    { t: 14.85, footN: [T.stepN * 0.5 + 1.3, -1.1], fa: 10, hip: [0.5, -19.6], open: 0.3, e: 'l' },
    { t: 15.15, footN: [2.6, 0], fa: 0, hip: [0.3, -19.65], lean: 6.5, open: 0.65, wN: -12, wF: 12 },
    { t: DUR, lean: 6, head: 20, open: 1, wN: 0, wF: 0, c: HOLD_C },
  ];

  // Zwój w dłoniach: arkusz nachylony ku czytelnikowi, wałki leżą poprzecznie jak na malunku z role_archive, bliższy
  // niżej. Na blacie: wałki wzdłuż dłuższej krawędzi stołu, rozwarcie w poprzek (rzut izometryczny mapy).
  const O_H = [1.3, -3.9]; // od bliższego wałka do dalszego, w dłoniach
  const L_H = [2.7, -0.45]; // połowa wałka
  const O_T = [4.2, -2.1];
  const L_T = [2.3, 1.15];
  const GRIP = 2.1; // punkt chwytu w kości dłoni (bones.grip)
  const FINGER = 2.5; // czubek palców
  const dirOf = (a) => [-Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)];
  const wrist = (pt, a, len) => { const d = dirOf(a); return [pt[0] - d[0] * len, pt[1] - d[1] * len]; };

  // T: stół w jednostkach postaci (bohater i pomocnik), liczony z rzutu mapy: blat 29 px, środek 21,8 px przed stopami.
  const makeClip = (name, T, selector) => {
    const C_T = T.c;
    const NEXT = [C_T[0] - 0.76, C_T[1] + 1.51];

    const filled = [];
    POSES(T).forEach((p, i) => {
      const prev = i ? filled[i - 1] : {};
      filled.push({ ...prev, ...p, e: p.e || 's' });
    });

    const poseAt = (t) => {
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
    };

    const keys = [];
    const sheetAnim = {};
    const rollNAnim = {};
    const rollFAnim = {};
    const n = Math.round(DUR / STEP);
    const times = [];
    for (let i = 0; i <= n; i++) times.push(i === n ? DUR : rnd(i * STEP));
    times.push(TS, rnd(TS - 0.01));
    times.sort((a, b) => a - b);
    let prevT = -1;
    for (const t of times) {
      if (t === prevT) continue;
      prevT = t;
      const p = poseAt(t);
      const before = t < TS;
      const tableC = before ? C_T : NEXT;
      const C = lerpV(p.c, tableC, p.lay);
      const O = lerpV(O_H, O_T, p.lay).map((v) => v * p.open);
      const L = lerpV(L_H, L_T, p.lay);
      const RN = [C[0] - O[0] / 2, C[1] - O[1] / 2];
      const RF = [C[0] + O[0] / 2, C[1] + O[1] / 2];
      // dłonie: chwyt na wałkach; przy przejściu na następny zwój nadgarstki płyną do jego punktu
      const shift = before ? lerpV([0, 0], [NEXT[0] - C_T[0], NEXT[1] - C_T[1]], p.rel) : [0, 0];
      const aN = p.aN + p.wN;
      const aF = p.aF + p.wF;
      const gN = wrist([RN[0] + shift[0], RN[1] + shift[1]], aN, GRIP);
      const gF = wrist([RF[0] + shift[0], RF[1] + shift[1]], aF, GRIP);
      // palec: czubek bliższej dłoni na środku arkusza, idzie wzdłuż wiersza
      const line = [C[0] + L[0] * (p.ns * 1.05 - 0.8), C[1] + L[1] * (p.ns * 1.05 - 0.8)];
      keys.push({
        t,
        hip: p.hip.map(rnd),
        lean: rnd(p.lean),
        head: rnd(p.head),
        handN: lerpV(gN, wrist(line, aN, FINGER), p.nf).map(rnd),
        handF: gF.map(rnd),
        handNa: rnd(aN),
        handFa: rnd(aF),
        footN: p.footN.map(rnd),
        footNa: rnd(p.fa),
        footF: p.footF.map(rnd),
      });
      const pct = `${rnd((t / DUR) * 100)}%`;
      const o = [RN[0] - L[0], RN[1] - L[1]];
      sheetAnim[pct] = `matrix(${r3(L[0] / 5)},${r3(L[1] / 5)},${r3(O[0] / 10)},${r3(O[1] / 10)},${rnd(o[0])},${rnd(o[1])})`;
      const ang = rnd((Math.atan2(L[1], L[0]) * 180) / Math.PI);
      rollNAnim[pct] = `translate(${rnd(RN[0])}px,${rnd(RN[1])}px) rotate(${ang}deg)`;
      rollFAnim[pct] = `translate(${rnd(RF[0])}px,${rnd(RF[1])}px) rotate(${ang}deg)`;
    }
    // Na blacie przed wizytą i po niej leży jeden zwój w tym samym miejscu: następny pojawia się pod rozłożonym arkuszem.
    const cover = keys.find((k) => k.t >= 11.4);
    cover.show = ['nextRoll'];
    cover.hide = ['laid'];
    const swap = keys.find((k) => k.t === TS);
    swap.show = ['laid'];
    swap.hide = ['nextRoll'];

    const angT = (Math.atan2(L_T[1], L_T[0]) * 180) / Math.PI;
    const onTable = (at) => `<g transform="translate(${rnd(at[0])},${rnd(at[1])}) rotate(${rnd(angT)})">${ROLL_SHADOW}${ROLL}</g>`;

    window.AtRig.clip(name, {
      act: 'archive',
      selector,
      dur: DUR,
      props: {
        laid: { at: [0, 0], z: 'propsB', svg: onTable(C_T) },
        nextRoll: { at: [0, 0], z: 'propsB', svg: onTable(NEXT) },
        sheet: { at: [0, 0], z: 'propsB', svg: SHEET, anim: sheetAnim },
        rollN: { at: [0, 0], z: 'propsB', svg: ROLL, anim: rollNAnim },
        rollF: { at: [0, 0], z: 'propsB', svg: ROLL, anim: rollFAnim },
      },
      keys,
    });
  };

  // Arkusz w układzie 10 na 10: pergamin z zażółconym brzegiem i rzędami pisma, wrysowany między wałki przez matrix.
  let writing = '';
  for (let v = 1.4, r = 0; v < 9; v += 1.15, r++) {
    let u = 0.9;
    for (let k = 0; u < 8.9 && k < 9; k++) {
      const w = 0.7 + ((r * 7 + k * 5) % 6) * 0.22;
      writing += `M${rnd(u)},${rnd(v)}h${rnd(Math.min(w, 9.1 - u))}`;
      u += w + 0.28;
    }
  }
  const SHEET = '<rect x="0" y="0" width="10" height="10" fill="#e8d9b2"/>'
    + '<rect x="0" y="0" width="10" height="1" fill="rgba(120,90,50,.22)"/><rect x="0" y="9" width="10" height="1" fill="rgba(120,90,50,.22)"/>'
    + '<rect x="0" y="0" width="1" height="10" fill="rgba(150,115,65,.14)"/><rect x="9" y="0" width="1" height="10" fill="rgba(90,65,35,.2)"/>'
    + `<path d="${writing}" fill="none" stroke="rgba(55,40,25,.62)" stroke-width=".34"/>`;
  // Wałek: papirus zwinięty na pręcie, z prawej koniec z widoczną spiralą.
  const ROLL = '<rect x="-2.75" y="-0.62" width="5.5" height="1.24" rx="0.5" fill="#d8c596" stroke="#7d6238" stroke-width=".16"/>'
    + '<path d="M-2.5,-0.3 H2.4" stroke="rgba(255,244,214,.75)" stroke-width=".26"/><path d="M-2.5,0.36 H2.4" stroke="rgba(92,66,32,.42)" stroke-width=".3"/>'
    + '<ellipse cx="2.75" cy="0" rx="0.42" ry="0.62" fill="#c2ab78" stroke="#7d6238" stroke-width=".15"/><ellipse cx="2.75" cy="0" rx="0.18" ry="0.28" fill="none" stroke="#7d6238" stroke-width=".1"/>';
  const ROLL_SHADOW = '<ellipse cx="0.2" cy="0.72" rx="3" ry="0.36" fill="rgba(40,28,12,.28)"/>';

  makeClip('archive', { c: [12.2, -21.8], mid: [9.2, -24.6], hip: [1.6, -19.35], lean: 22, stepN: 4.5, aL: -60, aP: -50 }, '.w.hero.act-archive .rig');
  makeClip('archive-helper', { c: [14.4, -28.6], mid: [10, -27.4], hip: [2.2, -19.5], lean: 11, stepN: 5.4, aL: -84, aP: -95 }, '.w.peltast.act-archive .rig');
})();
