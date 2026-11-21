'use strict';
// Naparstkowo, lalka: Przymierzalnia (act-drill, spec §C.5). Skrzat wpina długie szpilki w tkaninę na manekinie
// krawieckim: wyjmuje szpilkę z mosiężnej puszeczki w dalszej dłoni, celuje (krótkie cofnięcie), wpina w talię (manekin
// chwieje się na trójnogu), wygładza fałdę płasko dłonią, na palcach wpina w bark, cofa się dwoma drobnymi krokami
// i ocenia z przekrzywioną głową, wraca, przepina szpilkę z piersi niżej, mierzy centymetrem ze stroju tape (koniec taśmy
// zdjęty z karku, rozciągnięty od talii do piersi), wyjmuje szpilki z talii i barku do puszeczki i wpina pierś na nowo.
//
// Manekin rysuje klip (rekwizyt w propsB, ta sama geometria co places/drill.js: stopa [23,68; −0,32] px od stóp skrzata,
// skala 1,35 w px mapy), a miejsce chowa swój (view.js, NapRig.takes). Wbite szpilki są osobnymi rekwizytami w układzie
// manekina z tą samą animacją kołysania, więc chwieją się razem z nim. Barwa przewieszonej próbki zależy od stanowiska
// (form-a, form-b, form-c): jeden klip na rozmiar, kolor przez zmienną CSS --np-fab ustawianą tu według data-role.
// Dalsza dłoń nie sięga manekina (dalszy bark jest 3,3 u za bliższym, a manekin stoi tuż przed skrzatem), więc trzyma
// puszeczkę ze szpilkami przed piersią; „poduszka seta” ze specyfikacji to ta puszeczka.
//
// Bez roli manekina (samotny na stanowisku pary fit-a/fit-b albo stanowisko bez roli): klip 'drill-solo' — próbka
// tkaniny przewieszona przez dalsze przedramię, skrzat wpina w nią szpilki, mierzy ją centymetrem, ogląda.
(() => {
  const NR = window.NapRig;
  // rekwizyt malowany jak część (NapRig.paintProp; bez malunku wektor)
  const PP = (n, svg) => (window.NapRig?.paintProp || ((m, s) => (c) => (typeof s === 'function' ? s(c) : s)))(n, svg);
  const KR = window.KISRig;
  const B = window.NP_RIG_BONES;
  const D = window.NpDraw;
  if (!NR || typeof NR.clip !== 'function' || !B || !D || !KR) return;

  const RAD = Math.PI / 180;
  const r2 = (v) => Math.round(v * 100) / 100;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const add = (a, b) => [r2(a[0] + b[0]), r2(a[1] + b[1])];
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const SCOPE = NR.SCOPE || 'html:is([data-theme="naparstkowo"], [data-theme-base~="naparstkowo"])';

  // ---------- manekin (px mapy, places/drill.js) ----------
  const FOOT_PX = [23.68, -0.32];
  const FORM_S = 1.35;
  const FABS = { 'form-a': '#d9a9a0', 'form-b': '#a9b496', 'form-c': '#8c7a9a' };
  // Kontur korpusu od strony skrzata (px mapy, względem stóp skrzata): x(y), liniowo między pomiarami ze spec.
  const CONTOUR = [[-26.0, 14.2], [-32.7, 11.5], [-40.8, 10.2], [-47.6, 12.9]];
  const edgeX = (y) => {
    for (let i = 0; i < CONTOUR.length - 1; i++) {
      const [ya, xa] = CONTOUR[i];
      const [yb, xb] = CONTOUR[i + 1];
      if (y <= ya && y >= yb) return xa + ((xb - xa) * (y - ya)) / (yb - ya);
    }
    return y > CONTOUR[0][0] ? CONTOUR[0][1] : CONTOUR[CONTOUR.length - 1][1];
  };
  // Manekin z NpDraw.mannequin (z cieniem, jak w grupie wobble miejsca), próbka w kolorze stanowiska (var(--np-fab)).
  // Bez namalowanych szpilek manekina (ostatni path i kółka): klip wbija własne, dwa komplety myliły.
  // v5: malowane manekiny (trzy obrazy rastrowe, widać tylko ten ze stanowiska: styl np-drill-fab niżej); bez nich wektor
  const FORM_P = D.mannequinImg ? ['a', 'b', 'c'].map((l) => D.mannequinImg(l, `npf npf-${l}`)).join('') : '';
  const FORM = FORM_P ? D.FORM_SHADOW + FORM_P : D.mannequin('#d9a9a0').replace(/<path d="M-4,-34[^>]*\/>(<circle[^>]*\/>){3}/, '').replace(/fill="#d9a9a0" stroke="[^"]*"/, 'style="fill:var(--np-fab,#d9a9a0);stroke:#4a3426;stroke-opacity:.55" ');

  // ---------- szpilki ----------
  // Szpilka w dłoni: główka w chwycie (0,0), ostrze w +y, grot 4,0 u od chwytu (spec). Główka w kolorze z listy.
  const HEADS = ['#f48270', '#c3549d', '#7f549e'];
  const PIN_LEN = 4.0;
  const PIN = (c) => `<path d="M-.12,.35 L.12,.35 L.05,${PIN_LEN - 0.5} L0,${PIN_LEN} L-.05,${PIN_LEN - 0.5} Z" fill="#9a9d9f" stroke="#55585b" stroke-width=".08"/>`
    + `<circle cy=".1" r=".62" fill="${c}" stroke="${D.shade(c, -0.45)}" stroke-width=".18"/><circle cx="-.2" cy="-.1" r=".2" fill="#fff" fill-opacity=".7"/>`;
  // Mosiężna puszeczka ze szpilkami (w dalszej dłoni, układ dłoni: chwyt w 0,0).
  const TIN = `<g transform="translate(.2,.4)">${D.olP('M-1.5,-1.3 L1.5,-1.3 L1.5,1.3 L-1.5,1.3 Z')}`
    + '<path d="M-1.5,-1.3 L1.5,-1.3 L1.5,1.3 L-1.5,1.3 Z" fill="#c99a45" stroke="#6b4a1e" stroke-width=".26"/><path d="M-1.5,-.95 L1.5,-.95" stroke="#f0cd86" stroke-width=".3"/>'
    + '<path d="M-.9,-1.3 L-1.1,-2.6 M-.1,-1.3 L.1,-2.8 M.7,-1.3 L.9,-2.5" stroke="#9a9d9f" stroke-width=".14"/>'
    + '<circle cx="-1.1" cy="-2.7" r=".42" fill="#f48270"/><circle cx=".1" cy="-2.9" r=".42" fill="#7f549e"/><circle cx=".9" cy="-2.6" r=".42" fill="#c3549d"/></g>';

  // ---------- centymetr rozciągnięty (koniec w dłoni, początek na karku) ----------
  // Pasek długości 1 wzdłuż +x (anim daje translate, rotate, scaleX), żółty jak strój tape, kreski bez cyfr.
  let TICKS = '';
  for (let i = 1; i < 20; i++) TICKS += `M${r2(i / 20)},-.42 L${r2(i / 20)},${i % 4 ? -0.12 : 0.1} `;
  const TAPE = '<path d="M0,-.45 L1,-.45 L1,.45 L0,.45 Z" fill="#f2cf5b" stroke="#8a6526" stroke-width=".22" vector-effect="non-scaling-stroke"/>'
    + `<path d="${TICKS}" stroke="#4a3426" stroke-width=".7" vector-effect="non-scaling-stroke"/>`;

  // ---------- kinematyka ----------
  const shAt = (hip, lean, side = 'N') => {
    const q = rotv(B[`shoulder${side}`], lean);
    return [hip[0] + B.torsoAt[0] + q[0], hip[1] + B.torsoAt[1] + q[1]];
  };
  const wristFor = (T, a, loc) => {
    const q = rotv([B.grip[0] + loc[0], B.grip[1] + loc[1]], a);
    return [r2(T[0] - q[0]), r2(T[1] - q[1])];
  };

  // Kołysanie manekina po zdarzeniach [t, rodzaj]: 'in' — wpięcie (+5,5°, −2,8, +1,3, 0), 'out' — wyrwanie (−3°, +1,4, 0).
  function wobbleAnim(events, dur) {
    const pts = [[0, 0]];
    for (const [t, kind] of events) {
      // Amplituda ponad spec (3,5°): przy wielkości mapy 3,5° na trójnogu było prawie niewidoczne.
      const seq = kind === 'in' ? [[0, 0], [0.08, 5.5], [0.3, -2.8], [0.52, 1.3], [0.78, 0]] : [[0, 0], [0.07, -3], [0.3, 1.4], [0.55, 0]];
      for (const [dt, a] of seq) pts.push([t + dt, a]);
    }
    pts.push([dur, 0]);
    const out = {};
    for (const [t, a] of pts.sort((p, q) => p[0] - q[0])) out[`${r3((Math.min(dur, Math.max(0, t)) / dur) * 100)}%`] = `rotate(${a}deg)`;
    return out;
  }

  // Centymetr: próbki pozy z silnika (normalize + sampleKeys + solve, te same funkcje co compile), translate do karku,
  // obrót i scaleX do punktu chwytu bliższej dłoni.
  function tapeAnim(name, def, t0, t1, dur, k) {
    const S = NR.skeleton;
    if (!S) return null;
    const K = KR.normalize(name, def, S, 'NapRig', [], NR.extraBones.map((e) => e.channel).filter(Boolean));
    const out = {};
    const at = (t) => {
      const p = KR.sampleKeys(K, t);
      const { joints } = KR.solve(p, S);
      const g = rotv(S.grip, joints.handNA);
      const a = [p.root[0] + joints.neck[0] + 0.6, p.root[1] + joints.neck[1] + 0.9];
      const b = [p.root[0] + joints.wristN[0] + g[0], p.root[1] + joints.wristN[1] + g[1]];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return `translate(${r2(a[0])}px,${r2(a[1])}px) rotate(${r2(Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD)}deg) scale(${r2(Math.max(0.3, L))},1)`;
    };
    out['0%'] = at(t0);
    for (let t = t0; t <= t1 + 1e-6; t += 0.05) out[`${r3((t / dur) * 100)}%`] = at(t);
    out['100%'] = at(t1);
    return out;
  }

  function build(k, helper, solo) {
    const keys = [];
    const checks = [];
    const K = (t, o) => keys.push({ t: r2(t), ...o });
    const F = [FOOT_PX[0] / k, FOOT_PX[1] / k]; // stopa manekina w układzie postaci
    const fs = FORM_S / k; // px manekina → u postaci
    // Punkt wpięcia w px (y) → układ postaci. Grot wchodzi w tkaninę tak głęboko, że główka zostaje ok. 1 px przed
    // konturem: szpilka czyta się jako wbita, a dłoń na główce dotyka tkaniny (przy 2,5 px szpilka sterczała w powietrzu).
    const DEEP = r2(PIN_LEN * k * 0.9 - 1.0);
    const C = (yPx, deep = DEEP) => [r2((edgeX(yPx) + deep) / k), r2(yPx / k)];
    // Pozycje celów (px y) — pomocnik niżej, bo jest mniejszy. Pierś projektanta na wysokości barku, nie twarzy
    // (dłoń przy wpięciu nie zasłania nosa).
    const Y = helper ? { c1: -31, c1b: -29.8, c2: -26.5, c3: -34 } : { c1: -35, c1b: -33.6, c2: -27.5, c3: -42 };
    const ANG = helper && !solo ? { c1: -132, c1b: -128, c2: -118, c3: -138 } : { c1: -116, c1b: -112, c2: -94, c3: -118 }; // kąt dłoni (szpilki) przy wpięciu: w przód, lekko w górę
    let T;
    if (solo) {
      // Próbka na dalszym przedramieniu: punkty wpięcia blisko dalszej dłoni (układ root, root = 0).
      const fw = helper ? [7.2, -16.6] : [7.4, -17.0];
      T = { c1: add(fw, [1.6, -1.6]), c1b: add(fw, [1.9, -1.0]), c2: add(fw, [1.1, -0.4]), c3: add(fw, [2.3, -2.2]) };
    } else T = { c1: C(Y.c1), c1b: C(Y.c1b), c2: C(Y.c2), c3: C(Y.c3) };

    const LEAN = solo ? 10 : helper ? 4 : 6;
    const HIP = helper ? [0.4, -10.9] : [0.6, -10.9];
    const HIPT = add(HIP, [0.3, -0.9]); // na palcach
    // Stopa na palcach: czubek (śródstopie, 3,1 u przed kostką) stoi, pięta unosi się o kąt a (dodatni: palce w dół).
    const TOE = B.foot.ball;
    const palce = (f, a) => [r2(f[0] + TOE * (1 - Math.cos(a * RAD))), r2(-TOE * Math.sin(a * RAD))];
    const tip = (o = {}) => ({ ...(solo ? {} : { handF: add(tinAt, [0.3, -0.8]) }), hip: HIPT, footN: palce(footN, 20), footF: palce(footF, 20), footNa: 20, footFa: 20, ...o });
    // Korzeń: wpięcie w talię (C2) z ręką wyciągniętą na ok. 6,6 u od barku.
    let root = 0;
    if (!solo) {
      const sh = shAt(HIP, LEAN);
      const w = wristFor(T.c2, ANG.c2, [0, PIN_LEN]);
      const dy = w[1] - sh[1];
      const RE = helper ? 6.2 : 5.9;
      root = r2(w[0] - sh[0] - Math.sqrt(Math.max(0, RE * RE - dy * dy)));
    }
    const R = (p) => [r2(p[0] - root), r2(p[1])];
    const pinW = (c, back = 0) => { // nadgarstek: grot w celu c (back > 0 — cofnięty wzdłuż szpilki)
      const a = ANG[c];
      return { handN: wristFor(R(T[c]), a, [0, PIN_LEN + back]), handNa: a };
    };
    const ins = (t, c, show, hide = []) => {
      checks.push({ id: `grot ${c}`, t: r2(t), side: 'N', local: [0, PIN_LEN], at: T[c] });
      K(t, { ...pinW(c), ease: 'out', show, hide });
    };
    const footN = helper ? [2.8, 0] : [3.0, 0];
    const footF = helper ? [-2.3, 0] : [-2.5, 0];
    const tinAt = helper ? [5.6, -13.9] : [5.9, -14.0]; // dalsza dłoń z puszeczką przed piersią (układ root)
    const farTin = { handF: solo ? [helper ? 7.2 : 7.4, helper ? -16.6 : -17.0] : tinAt, handFa: solo ? -80 : -30 };
    const takeW = { handN: solo ? [5.4, -17.6] : add(tinAt, [0.7, -3.1]), handNa: -20 }; // nad puszeczką: wyjmuje szpilkę
    const body = { hip: HIP, lean: LEAN };
    const ev = []; // zdarzenia kołysania
    const wob = (t, kind) => ev.push([t, kind]);

    // 0: szpilka wbita w pierś (C1), dłoń na główce
    K(0, { ...body, head: 10, footN, footF, footNa: 0, footFa: 0, ...pinW('c1'), ...farTin, root: [root, 0] });
    K(0.3, { ...pinW('c1', -0.2), head: 8 }); // dociska główkę
    K(0.55, { ...takeW, head: 18, lean: LEAN + 3 }); // do puszeczki
    K(0.75, { show: ['held'] });
    K(0.95, { ...pinW('c2', 2.2), head: 12, lean: LEAN, ease: 'out' }); // celuje
    K(1.18, { ...pinW('c2', 3.0), ease: 'inout' }); // krótkie cofnięcie
    ins(1.3, 'c2', ['in2'], ['held']);
    wob(1.3, 'in');
    // wygładza fałdę dłonią płasko po tkaninie, od talii w dół o 6 px (wnętrze dłoni do manekina)
    const palm = (yPx) => (solo ? add(T.c2, [-0.4, (yPx + 27.5) / k]) : [r2((edgeX(Math.max(-27, yPx)) + 0.1) / k), r2(yPx / k)]);
    const flatK = (t, yPx, o = {}) => {
      const P = palm(yPx);
      checks.push({ id: 'dłoń na tkaninie', t: r2(t), side: 'N', local: [-1.15, 0], at: P });
      K(t, { handN: wristFor(R(P), -180, [-1.15, 0]), handNa: -180, ...o });
    };
    // podchodzi krok bliżej (przednia stopa, tylna dostawia), wygładza, wraca
    const ST = solo ? 0 : helper ? 1.0 : 1.2;
    const HS = add(HIP, [ST, 0.15]);
    K(1.55, { ...pinW('c2', 1.6), head: 14 });
    if (ST) {
      K(1.72, { hip: add(HIP, [ST * 0.5, 0.25]), footN: add(footN, [ST * 0.6, -0.8]), footNa: -10, lean: LEAN + 3 });
      K(1.88, { footN: add(footN, [ST, 0]), footNa: 0, footF: add(footF, [ST * 0.5, -0.7]), footFa: 14 });
      K(2.02, { hip: HS, lean: LEAN + 6, footF: add(footF, [ST, 0]), footFa: 0 });
    }
    flatK(2.15, -31, { head: 16 });
    flatK(2.65, -25.8, { ease: 'linear', head: 18 });
    flatK(2.95, -30, { ease: 'out' });
    if (ST) {
      K(3.1, { hip: add(HIP, [ST * 0.5, 0.25]), footF: add(footF, [ST * 0.5, -0.7]), footFa: 14, lean: LEAN, handN: [5.6, -13.2], handNa: -30 });
      K(3.25, { footF, footFa: 0, footN: add(footN, [ST * 0.5, -0.8]), footNa: -8 });
      K(3.38, { hip: HIP, footN, footNa: 0 });
    }
    // na palcach do barku
    K(3.5, { ...takeW, head: 16 });
    K(3.6, { show: ['held'] });
    K(3.85, { ...tip({ lean: LEAN - 2 }), ...pinW('c3', 2.4), head: 2 });
    K(4.02, { ...pinW('c3', 3.1) });
    ins(4.2, 'c3', ['in3'], ['held']);
    wob(4.2, 'in');
    K(4.45, { ...pinW('c3', 1.0) });
    // cofa się dwoma drobnymi krokami (najpierw tylna stopa), ocenia z przekrzywioną głową
    const BK = solo ? 1.6 : 2.0;
    K(4.75, { ...body, ...farTin, footN, footF, footNa: 0, footFa: 0, head: 8, handN: [5.4, -12.8], handNa: -20 });
    K(4.95, { hip: add(HIP, [-BK * 0.5, 0.2]), footF: add(footF, [-BK * 0.6, -0.8]), footFa: 16 });
    K(5.12, { footF: add(footF, [-BK, 0]), footFa: 0 });
    K(5.3, { handF: add(farTin.handF, [-BK * 0.8, 0]), handN: [5.4 - BK * 0.8, -12.9], hip: add(HIP, [-BK, 0.1]), footN: add(footN, [-BK * 0.6, -0.8]), footNa: -8, lean: 1 });
    K(5.48, { footN: add(footN, [-BK, 0]), footNa: 0, head: 14, lean: -2, hip: add(HIP, [-BK, 0]), handN: [5.4 - BK, -13.0], handNa: -20, handF: add(farTin.handF, [-BK, 0]) });
    K(5.8, { head: -6 });
    K(6.05, { head: 4 });
    // wraca (przednia stopa pierwsza) i wyjmuje szpilkę z piersi — szarpnięcie 0,1 s
    K(6.25, { handF: add(farTin.handF, [-BK * 0.4, 0]), handN: [5.4 - BK * 0.4, -13.0], hip: add(HIP, [-BK * 0.4, 0.2]), lean: LEAN - 2, footN: add(footN, [-BK * 0.3, -0.8]), footNa: -10 });
    K(6.42, { footN, footNa: 0, footF: add(footF, [-BK * 0.5, -0.7]), footFa: 14 });
    K(6.58, { ...body, ...farTin, footF, footFa: 0, ...pinW('c1', -0.1), head: 10 });
    K(6.68, { ...pinW('c1', 1.3), hide: ['in1'], show: ['held'], ease: 'out' });
    wob(6.62, 'out');
    // poprawia fałdę na piersi i wpina niżej (C1')
    K(7.0, { ...pinW('c1b', 2.4), head: 14 });
    K(7.5, { ...pinW('c1b', 1.6), head: 18 });
    K(7.95, { ...pinW('c1b', 3.0), head: 14 });
    ins(8.2, 'c1b', ['in1b'], ['held']);
    wob(8.2, 'in');
    // mierzy: zdejmuje koniec centymetra z karku, prowadzi go od talii do piersi i oddaje
    const endN = helper ? [3.7, -15.9] : [3.6, -16.2]; // koniec centymetra wiszący na piersi (strój tape)
    K(8.6, { handN: endN, handNa: -160, head: -4, ...body });
    K(8.75, { show: ['tape'] });
    // koniec taśmy przy główce szpilki (główka 4 u przed grotem, wzdłuż szpilki)
    const headOf = (c) => { const q = rotv([0, PIN_LEN], ANG[c]); return [r2(T[c][0] - q[0]), r2(T[c][1] - q[1])]; };
    const meas = (c) => ({ handN: wristFor(R(headOf(c)), -95, [0, -0.2]), handNa: -95 });
    K(9.2, { ...meas('c2'), head: 16 });
    checks.push({ id: 'koniec taśmy przy główce C2', t: 9.2, side: 'N', local: [0, -0.2], at: headOf('c2') });
    K(9.55, { ...meas('c2'), head: 18 });
    K(10.0, { ...meas('c1b'), head: 8, ease: 'inout' });
    K(10.25, { ...meas('c1b'), head: 4 });
    K(10.5, { handN: endN, handNa: -160, head: -2 });
    K(10.62, { hide: ['tape'] });
    // wyjmuje szpilki z talii i barku do puszeczki
    K(10.85, { ...pinW('c2', -0.1), head: 12 });
    K(10.95, { ...pinW('c2', 1.3), hide: ['in2'], show: ['held'], ease: 'out' });
    wob(10.9, 'out');
    K(11.25, { ...takeW, head: 18 });
    K(11.35, { hide: ['held'] });
    K(11.6, { ...tip({ lean: LEAN - 2 }), ...pinW('c3', -0.1), head: 2 });
    K(11.7, { ...pinW('c3', 1.4), hide: ['in3'], show: ['held'], ease: 'out' });
    wob(11.65, 'out');
    K(11.95, { ...body, ...farTin, footN, footF, footNa: 0, footFa: 0, ...pinW('c1b', -0.1), head: 10 });
    // i przepina pierś z powrotem w C1 (zamknięcie pętli)
    K(12.05, { ...pinW('c1b', 1.3), hide: ['in1b'], ease: 'out' });
    wob(12.0, 'out');
    K(12.45, { ...pinW('c1', 2.6), head: 12 });
    ins(12.75, 'c1', ['in1'], ['held']);
    wob(12.75, 'in');
    const DUR = 13.0;
    K(DUR, { ...body, head: 10, footN, footF, footNa: 0, footFa: 0, ...pinW('c1'), ...farTin });
    keys.sort((a, b) => a.t - b.t);
    // Solo: zamiast stać z próbką przy piersi przez całą ocenę, skrzat cofa się i unosi próbkę wysoko pod światło na
    // wyciągniętej dalszej ręce, strząsa ją dwa razy, przechyla głowę i ogląda z dołu; potem wraca do piersi.
    if (solo) {
      for (const q of keys) if (q.t > 4.75 && q.t < 6.25) { delete q.handF; delete q.handFa; }
      const UPF = helper ? [5.6, -24.4] : [6.0, -24.9];
      const KM = (t, o) => { const q = keys.find((x) => x.t === r2(t)); if (q) Object.assign(q, o); else K(t, o); };
      KM(5.05, { handF: add(UPF, [0.6, 2.4]), handFa: -150 });
      KM(5.3, { handF: UPF, handFa: -172, head: -14 });
      KM(5.45, { handF: add(UPF, [0.3, 1.2]), handFa: -160 });
      KM(5.6, { handF: UPF, handFa: -176 });
      KM(5.75, { handF: add(UPF, [0.3, 1.0]), handFa: -162, head: -18 });
      KM(6.05, { handF: add(UPF, [-0.2, 0.2]), handFa: -168, head: -10 });
      keys.sort((a, b) => a.t - b.t);
    }
    // Odcinki, na których cięciwa ruchu dłoni przechodzi przez bark (z góry, znad piersi manekina, w dół do puszeczki
    // albo centymetra) albo wychodzi poza zasięg: klucz w połowie drogi, odsunięty od barku na 4,5–8,2 u, w przód, gdy
    // środek cięciwy wypada w samym barku. Krzywa in + out daje ten sam przebieg co jeden inout.
    const bow = (ta, tb) => {
      const A = keys.find((q) => q.t === ta);
      const Bk = keys.find((q) => q.t === tb);
      if (!A || !Bk || !A.handN || !Bk.handN) return;
      const st = (f) => { let o = {}; for (const q of keys) if (q.t <= f) o = { ...o, ...q }; return o; };
      const s0 = st(ta);
      const s1 = st(tb);
      const hip = [(s0.hip[0] + s1.hip[0]) / 2, (s0.hip[1] + s1.hip[1]) / 2];
      const sh = shAt(hip, ((s0.lean ?? LEAN) + (s1.lean ?? LEAN)) / 2);
      const m = [(A.handN[0] + Bk.handN[0]) / 2, (A.handN[1] + Bk.handN[1]) / 2];
      const d = [m[0] - sh[0], m[1] - sh[1]];
      const L = Math.hypot(d[0], d[1]);
      const dir = L > 1.5 && d[0] > -0.5 ? [d[0] / L, d[1] / L] : [0.94, 0.34];
      const r = Math.min(8.2, Math.max(4.5, L));
      A.ease = 'in';
      keys.push({ t: r2((ta + tb) / 2), handN: [r2(sh[0] + dir[0] * r), r2(sh[1] + dir[1] * r)], ease: 'out' });
      keys.sort((a, b) => a.t - b.t);
    };
    [[0.3, 0.55], [4.45, 4.75], [8.2, 8.6], [10.25, 10.5], [10.5, 10.85], [11.7, 11.95]].forEach(([a, b]) => bow(a, b));

    // ---------- rekwizyty ----------
    const props = {};
    const wanim = solo ? null : wobbleAnim(ev, DUR);
    if (!solo) props.form = { z: 'propsB', at: [r2(F[0]), r2(F[1])], scale: r3(fs), anim: wanim, svg: FORM };
    else props.swatch = { slot: 'toolF', front: true, rot: 80, svg: '<g transform="translate(-.3,-.4)"><path d="M-1.2,-.4 L4.4,-.6 L4.6,4.6 L3.8,4.1 L3,4.7 L2.2,4.1 L1.4,4.7 L.6,4.1 L-.2,4.7 L-1,4.1 Z" fill="#d9a9a0" stroke="#8a5a52" stroke-width=".28" stroke-linejoin="round"/><path d="M-.6,.4 L3.8,.2" stroke="#f8eedb" stroke-width=".26" stroke-dasharray=".7 .5"/></g>' };
    if (!solo) props.tin = { slot: 'toolF', front: true, svg: PP('pin-tin', TIN) };
    props.held = { slot: 'toolN', front: true, svg: PIN(HEADS[0]) };
    // Szpilki wbite: grot w punkcie celu, kąt dłoni przy wpięciu. W układzie manekina (z jego kołysaniem) albo postaci (solo).
    const stuck = (c, color) => {
      const a = ANG[c];
      if (solo) return { z: 'propsF', at: T[c].map((v, d) => r2(v + (d ? 0 : root))), rot: a, svg: `<g transform="translate(0,${-PIN_LEN})">${PIN(color)}</g>` };
      const L = [(T[c][0] - F[0]) / fs, (T[c][1] - F[1]) / fs];
      return { z: 'propsB', at: [r2(F[0]), r2(F[1])], scale: r3(fs), anim: wanim, svg: `<g transform="translate(${r2(L[0])},${r2(L[1])}) rotate(${a}) scale(${r3(1 / fs)})"><g transform="translate(0,${-PIN_LEN})">${PIN(color)}</g></g>` };
    };
    props.in1 = stuck('c1', HEADS[0]);
    props.in1b = stuck('c1b', HEADS[0]);
    props.in2 = stuck('c2', HEADS[1]);
    props.in3 = stuck('c3', HEADS[2]);
    return { keys, props, checks, root, DUR };
  }

  const def = (k, helper, solo, selector) => {
    const { keys, props, checks, DUR } = build(k, helper, solo);
    const d = { act: 'drill', dur: DUR, set: 'tape', selector, props, keys, checks };
    const anim = tapeAnim(selector, d, 8.6, 10.62, DUR, k);
    if (anim) props.tape = { z: 'propsF', anim, svg: TAPE };
    return d;
  };
  const FORM_SEL = ':is([data-role="form-a"], [data-role="form-b"], [data-role="form-c"], [data-v="form"])'; // data-v="form": karta legendy (rig/legend.js)
  NR.clip('drill', def(1.45, false, false, `.w.hero.act-drill${FORM_SEL} .np-rig`));
  NR.clip('drill-pom', def(1.1, true, false, `.w.peltast.act-drill${FORM_SEL} .np-rig`));
  // Solo: wszystko poza manekinem i parą. Rekwizyty klipu pokazuje jego selektor, więc musi wykluczać inne warianty
  // (inaczej próbka solo wisiałaby też przy manekinie i w parze).
  const SOLO = `:not(${FORM_SEL}):not([data-paired])`;
  NR.clip('drill-solo', def(1.45, false, true, `.w.hero.act-drill${SOLO} .np-rig`));
  NR.clip('drill-solo-pom', def(1.1, true, true, `.w.peltast.act-drill${SOLO} .np-rig`));
  if (typeof NR.takes === 'function') NR.takes('form-a', 'form-b', 'form-c');

  // Barwa próbki na manekinie według stanowiska (ta sama co w places/drill.js FORMS).
  if (typeof document !== 'undefined' && document.head && typeof document.createElement === 'function') {
    const st = document.createElement('style');
    st.id = 'np-drill-fab';
    st.textContent = Object.entries(FABS).map(([role, c]) => `${SCOPE} .w[data-role="${role}"] .np-rig{--np-fab:${c}}`).join('');
    // malowany manekin: domyślnie form-a, przy roli stanowiska jego własny
    st.textContent += `${SCOPE} .np-rig .npf:not(.npf-a){display:none}`
      + ['a', 'b', 'c'].map((l) => `${SCOPE} .w[data-role="form-${l}"] .np-rig .npf{display:none}${SCOPE} .w[data-role="form-${l}"] .np-rig .npf-${l}{display:inline}`).join('');
    document.head.append(st);
  }
})();
