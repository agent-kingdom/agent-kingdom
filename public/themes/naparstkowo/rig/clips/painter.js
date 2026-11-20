'use strict';
// Naparstkowo, lalka: Pracownia (spec §C.12, 14 s, strój „stained”: plamy akwareli na fartuchu). Skrzat szkicuje fotel
// ołówkiem-różdżką na tablicy sztalugi (sztalugę rysuje miejsce: places/painter.js). Macza grot w palecie-guziku, którą
// trzyma w dalszej dłoni, rysuje oparcie jednym długim pociągnięciem, ociera grot, dokłada siedzisko i nóżki. Odstępuje
// dwa kroki, mierzy na wyciągniętą rękę z różdżką w pionie, przekrzywia głowę, ocenia z paletą przy brodzie, wraca,
// cieniuje oparcie czterema krótkimi kreskami i znów macza grot; szkic gaśnie przed końcem pętli. Kreski leżą na
// płaszczyźnie tablicy (px mapy przez k), więc grot jest na tablicy przy każdym kroku.
(() => {
  const R = window.NapRig;
  if (!R || typeof R.clip !== 'function') return;
  const D = window.NpDraw;

  // Kreska szkicu czytelna z daleka (każdy kawałek oparcia rysuje całą linię od początku, więc nie ma pasków):
  // szeroka kremowa poświata pod spodem i grubsza linia (było 0,9 bez poświaty, przy
  // zoomie całej mapy szkic znikał). Grubości w px mapy płaszczyzny tablicy.
  const glowLine = (d, col, w) => `<path d="${d}" fill="none" stroke="#fdf0df" stroke-width="${w * 2.6}" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // ---------- wspólne narzędzia osi czasu (jak w ateny/rig/clips/scribe.js: każde pole ma własne punkty) ----------
  const RAD = Math.PI / 180;
  const r2 = (v) => Math.round(v * 100) / 100;
  const r4 = (v) => Math.round(v * 10000) / 10000;
  const mix = (a, b, f) => a + (b - a) * f;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, s) => [a[0] * s, a[1] * s];
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const dir = (a) => rotv([0, 1], a); // kierunek kości dłoni przy kącie a (0 — w dół, −90 — w przód, −180 — w górę)
  const smooth = (f) => f * f * (3 - 2 * f);
  const EASE = { s: smooth, l: (f) => f, in: (f) => f * f, out: (f) => 1 - (1 - f) * (1 - f) };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Ścieżki pól: punkt { t, e?, pole: wartość }; pole bez punktu w chwili t przechodzi płynnie między sąsiednimi.
  function tracker(POSES, DUR) {
    const T = {};
    for (const p of [...POSES].sort((a, b) => a.t - b.t)) {
      for (const [k, v] of Object.entries(p)) {
        if (k === 't' || k === 'e') continue;
        (T[k] || (T[k] = [])).push({ t: p.t, v, e: p.e || 's' });
      }
    }
    for (const L of Object.values(T)) {
      if (L[0].t > 0) L.unshift({ ...L[0], t: 0 });
      if (L[L.length - 1].t < DUR) L.push({ t: DUR, v: L[0].v, e: 's' });
    }
    return (f, t) => {
      const L = T[f];
      if (!L) return undefined;
      let i = 0;
      while (i < L.length - 2 && L[i + 1].t <= t) i += 1;
      const a = L[i];
      const b = L[i + 1];
      const q = EASE[b.e](clamp((t - a.t) / Math.max(1e-6, b.t - a.t), 0, 1));
      return Array.isArray(a.v) ? a.v.map((v, j) => mix(v, b.v[j], q)) : mix(a.v, b.v, q);
    };
  }
  // Klucze klipu: próbki co STEP plus wszystkie chwile ujęć i przełączeń; derive(at, t) daje pola klucza.
  function bake(DUR, POSES, marks, derive, STEP = 0.1) {
    const at = tracker(POSES, DUR);
    const ts = new Set();
    for (let t = 0; t < DUR - 1e-6; t += STEP) ts.add(r2(t));
    for (const p of POSES) ts.add(r2(p.t));
    for (const m of marks) ts.add(r2(m.t));
    ts.add(DUR);
    const times = [...ts].filter((t) => t >= 0 && t <= DUR).sort((a, b) => a - b).filter((t, i, l) => i === 0 || t - l[i - 1] > 0.012);
    return times.map((t) => {
      const k = { t, ...derive(at, t), ease: 'linear' };
      for (const m of marks) {
        if (Math.abs(m.t - t) > 0.012) continue;
        if (m.show) k.show = [...(k.show || []), ...m.show];
        if (m.hide) k.hide = [...(k.hide || []), ...m.hide];
      }
      return k;
    });
  }
  // Dłoń w ujęciach jest podana punktem kontaktu (n), kątem (a) i odległością od nadgarstka (L); między ujęciami płynie
  // nadgarstek (w), nie punkt kontaktu, więc obrót dłoni nie wyrzuca ręki łukiem. Gdy kąt stoi, kontakt jest dokładny.
  // Ujęcie z punktem kontaktu bez kąta albo chwytu trzyma kąt i chwyt poprzedniego ujęcia tej dłoni.
  function wristify(POSES, DUR, root, n, a, L, w) {
    POSES.sort((x, y) => x.t - y.t);
    // kąty w jednym zakresie (−270°, 90°]: od dłoni w tył-w górę przez górę i przód do dołu, bez przeskoku o obrót
    for (const p of POSES) if (p[a] != null) p[a] = ((((p[a] + 270) % 360) + 360) % 360) - 270 || p[a];
    let la = null;
    let lL = null;
    for (const p of POSES) {
      if (p[a] != null) la = p[a];
      if (p[L] != null) lL = p[L];
      if (!p[n]) continue;
      if (p[a] == null) p[a] = la;
      if (p[L] == null) p[L] = lL;
    }
    for (const p of POSES) if (p[n]) p[w] = sub(sub(p[n], root), mul(dir(p[a]), p[L]));
  }
  const pct = (t, DUR) => `${r2((t / DUR) * 100)}%`;

  // Kąt dłoni dla punktu kontaktu n (świat) przy chwycie L: najbliżej a0, ale tak, żeby nadgarstek nie zginał się
  // ponad ~40° względem przedramienia (IK rdzenia, łokieć w tył) i ręka sięgała. sh — bark bliższy w świecie.
  const B_ = window.NP_RIG_BONES;
  const wrapA = (v) => v - 360 * Math.round(v / 360);
  function fitA(n, L, a0, sh, span = 90, prev = a0) {
    let best = null;
    for (let a = a0 - span; a <= a0 + span; a += 1) {
      const w = sub(n, mul(dir(a), L));
      const ik = window.KISRig.ik2(sh, w, B_.ua, B_.fa, -1);
      const bend = Math.abs(wrapA(a - ik.th2));
      const sc = 20 * ik.over + 0.05 * Math.max(0, bend - 40) + 0.012 * Math.abs(a - a0) + 0.01 * Math.abs(a - prev);
      if (!best || sc < best.sc) best = { sc, a };
    }
    return best.a;
  }
  const shoulderN = (root, hip, lean) => add(add(add(hip, [0.2, -4]), rotv([3.7, -6], lean)), root);
  // Poza oknami kontaktu dłoń nie zgina się w nadgarstku bardziej niż o lim stopni względem przedramienia: przejścia
  // między pozami nie wykręcają dłoni (kąt bezwzględny przechodziłby przez nienaturalne zgięcia).
  function easeHand(a, w, hip, lean, ROOT, inContact, lim = 60) {
    if (inContact) return a;
    const th2 = window.KISRig.ik2(shoulderN(ROOT, hip, lean), add(w, ROOT), B_.ua, B_.fa, -1).th2;
    const r = wrapA(a - th2);
    return th2 + clamp(r, -lim, lim);
  }
  // W oknach kontaktu (grot na kartce lub tablicy) nadgarstek liczymy z punktu kontaktu i kąta w każdej próbce, więc
  // grot nie zbacza, gdy dłoń się obraca; poza nimi płynie ścieżka nadgarstka. Przejście trwa 0,1 s.
  function wristN(at, t, ROOT, win) {
    const d = Math.min(...win.map(([a, b]) => (t < a ? a - t : t > b ? t - b : 0)), 1);
    const c = clamp(1 - d / 0.1, 0, 1);
    const w = at('wn', t);
    if (c <= 0) return w;
    const wc = sub(sub(at('n', t), ROOT), mul(dir(at('a', t)), at('L', t)));
    return [mix(w[0], wc[0], c), mix(w[1], wc[1], c)];
  }
  // Klucz klipu z próbek ścieżek: nadgarstki z punktów kontaktu, głowa patrzy na grot (look 1) albo ma własny kąt.
  const derive = (ROOT, win = []) => (at, t) => {
    const hip = at('hip', t);
    const lean = at('lean', t);
    const wN = wristN(at, t, ROOT, win);
    const n = at('n', t);
    const eye = add(add(add(hip, [0.2, -4]), ROOT), rotv([2.6, -11.2], lean));
    const gaze = Math.atan2(n[1] - eye[1], n[0] - eye[0]) / RAD - lean;
    const head = mix(at('head', t) ?? 0, clamp(gaze * 0.6, -26, 22), at('look', t)) + at('headO', t);
    return {
      root: ROOT, hip: hip.map(r2), lean: r2(lean), head: r2(head),
      footN: at('footN', t).map(r2), footF: at('footF', t).map(r2), footNa: r2(at('footNa', t)), footFa: r2(at('footFa', t)),
      handN: wN.map(r2), handNa: r2(mix(easeHand(at('a', t), wN, hip, lean, ROOT, false), at('a', t), clamp(1 - Math.min(...win.map(([a, b]) => (t < a ? a - t : t > b ? t - b : 0)), 1) / 0.35, 0, 1))), handF: at('wf', t).map(r2), handFa: r2(at('af', t)),
      cape: r2(at('cape', t)), hat: at('hat', t).map(r2),
    };
  };
  const contactOf = (POSES, DUR, skipN = () => false) => (t) => {
    const at = tracker(POSES, DUR);
    const still = (a, l) => Math.abs(at(a, t + 0.03) - at(a, t - 0.03)) < 0.05 && Math.abs(at(l, t + 0.03) - at(l, t - 0.03)) < 0.01;
    return { N: { p: at('n', t), L: at('L', t), skip: skipN(t) }, F: { skip: true } }; // paleta nie dotyka miejsca
  };
  // punkt krzywej Béziera trzeciego stopnia
  const bez = (P0, P1, P2, P3, s) => {
    const q = 1 - s;
    return [0, 1].map((i) => q * q * q * P0[i] + 3 * q * q * s * P1[i] + 3 * q * s * s * P2[i] + s * s * s * P3[i]);
  };

  // ---------- tablica na sztaludze (places/painter.js: board, onL) ----------
  const DUR = 14;
  const B = (x, y) => [8.64 + 0.894 * x, -47.6 + 0.447 * x + y]; // punkt tablicy (układ rysunku tablicy) → px
  const CORAL = '#f48270';
  // Szkic fotela z obrazu „room”: oparcie (dwa łuki), siedzisko, dwie nóżki — w układzie tablicy.
  const S1 = [];
  for (let i = 0; i <= 16; i++) {
    const s = i / 16;
    S1.push(s <= 0.5 ? bez([8, 17], [7, 13], [9, 11], [12, 11], s * 2) : bez([12, 11], [15, 11], [17, 13], [16, 17], s * 2 - 1));
  }
  const S2 = [[7.4, 17], [16.6, 17]];
  const LEGS = [[[8, 17], [8, 19]], [[16, 17], [16, 19]]];
  const HATCH = [[9.2, 13.6], [10.0, 12.6], [11.0, 12.0], [9.4, 15.0]]; // cieniowanie oparcia: krótkie kreski
  const WAND = 7.0; // różdżka od chwytu do grotu
  const GRIP = 1.05;
  const WL = WAND + GRIP;
  // Ołówek-różdżka (układ chwytu, grot w +y): smukły lakierowany pręt, mosiężna oprawka, grot z kropką farby .paint.
  const WAND_OL = 'M-.42,-1.8 L.42,-1.8 L.3,6.2 L0,7.2 L-.3,6.2 Z';
  const WAND_SVG = D.olP(WAND_OL)
    + '<path class="npn" d="M-.4,-1.8 L.4,-1.8 L.3,5.6 L-.3,5.6 Z" fill="url(#n-pn)" stroke="#7a5426" stroke-width=".26"/>'
    + '<path d="M-.33,5.6 L.33,5.6 L.26,6.25 L-.26,6.25 Z" fill="#c99a45" stroke="#7a5420" stroke-width=".18"/>'
    + '<path d="M-.26,6.25 L0,7.2 L.26,6.25 Z" fill="#efd6ab" stroke="#7a5426" stroke-width=".16"/>'
    + `<circle class="paint" cx="0" cy="${WAND}" r=".55" fill="${CORAL}" stroke="#a5605a" stroke-width=".14"/>${D.GLOW(0, WAND, 1.5)}`
    + '<path d="M-.42,-1.8 h.84 v-1 a.42,.42 0 0 0 -.84,0 Z" fill="#e9a79e" stroke="#a5605a" stroke-width=".2"/>';
  // Paleta: porcelanowy guzik-muszelka r 2,6 z czterema farbami i wgłębieniem do maczania (środek w 0,0).
  const PAL_R = 2.6;
  const PAL_SVG = `${D.olP(D.ell([[0, 0, PAL_R, PAL_R * 0.62]]))}`
    + `<ellipse rx="${PAL_R}" ry="${r2(PAL_R * 0.62)}" fill="#fbf6ee" stroke="#8a6a4f" stroke-width=".3"/><ellipse rx="${PAL_R}" ry="${r2(PAL_R * 0.62)}"${D.OV} fill-opacity=".5"/>`
    + '<ellipse rx="1.05" ry=".6" fill="#efe5d2" stroke="#cdb998" stroke-width=".2"/>'
    + [[-1.7, -0.5, CORAL], [-0.5, -1.15, '#c3549d'], [0.9, -1.1, '#7f549e'], [1.8, -0.2, '#a9b496']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx=".5" ry=".34" fill="${c}"/>`).join('');

  function makeClip(name, k, selector, G) {
    const u = (p) => [p[0] / k, p[1] / k];
    const ROOT = [G.rootX, 0];
    const FT = 2.45;
    const fromWrist = (w, a, L) => add(add(w, ROOT), mul(dir(a), L));
    const onB = (p) => u(B(...p)); // punkt tablicy → u
    const POSES = [];
    const P = (o) => POSES.push(o);
    const marks = [];
    const props = {};
    const plane = `scale(${r4(1 / k)}) matrix(.894,.447,0,1,8.64,-47.6)`;
    const AW = G.aDraw;
    const off = (p, h = 0.5) => add(u(B(...p)), [-h * 0.6, -h * 0.4]); // grot odsunięty od tablicy
    // Kąt różdżki dla punktu grotu: nadgarstek ok. 6,4 u od barku (ręka nie prostuje się ani nie składa do końca),
    // możliwie blisko zwykłego kąta rysowania AW.
    const SH = add(add(add(G.hip, [0.2, -4]), rotv([3.7, -6], G.lean)), ROOT);
    let lastA = AW;
    const aim = (n, lo = -175, hi = -70) => {
      lastA = fitA(n, WL, clamp(lastA, lo, hi), SH, Math.max(lastA - lo, hi - lastA, 30), lastA);
      lastA = clamp(lastA, lo, hi);
      return { n, a: lastA };
    };

    // ---------- ciało ----------
    const hip = G.hip;
    const fN = [2.4, 0];
    const fF = [-2.1, 0];
    P({ t: 0, hip, lean: G.lean, footN: fN, footF: fF, footNa: 0, footFa: 0, look: 1, headO: 0, cape: 0, hat: [0, 0, 0], head: 6 });
    // paleta w dalszej dłoni: środek palety obok chwytu, zawsze poziomo
    const PALW = G.palW;
    const aP = G.aPal;
    const palC = (w = PALW, a = aP) => add(add(add(w, ROOT), mul(dir(a), GRIP)), [1.7, 0]);
    P({ t: 0, f: palC(), af: aP, Lf: 0 });
    // Paleta: punkt kontaktu dalszej dłoni to środek palety (L 0: nadgarstek liczy wristify z przesunięcia niżej).
    const mid = S1[4];
    const START = aim(onB(mid));
    const NEAR = aim(add(onB(mid), [-1.2, 2.2]));
    P({ t: 0, ...START, L: WL });
    // ---------- macza grot: do środka palety, dwa zakręcenia ----------
    const dipAt = (dx = 0, dy = 0) => add(palC(), [dx, dy - 0.15]);
    P({ t: 0.3, ...NEAR, look: 1 });
    P({ t: 0.5, ...aim(dipAt(-0.4), -80, -10), head: 20, look: 0.3 });
    P({ t: 0.62, ...aim(dipAt(0.5, 0.1), -80, -10) });
    P({ t: 0.74, ...aim(dipAt(-0.3), -80, -10) });
    P({ t: 0.86, ...aim(dipAt(0.4, 0.1), -80, -10) });
    // ---------- S1 jednym długim pociągnięciem: najpierw nad tablicą, potem po łuku oparcia ----------
    P({ t: 1.05, ...aim(off(S1[0], 1.2)), look: 1 });
    P({ t: 1.15, ...aim(onB(S1[0])) });
    const t1 = 1.15;
    const t2 = 3.1;
    S1.forEach((p, i) => {
      if (!i) return;
      const t = r2(t1 + ((t2 - t1) * i) / (S1.length - 1));
      P({ t, ...aim(onB(p)), e: 'l' });
      if (i % 2 === 0) {
        const id = `s1_${i / 2}`;
        props[id] = { at: [0, 0], z: 'propsB', svg: `<g transform="${plane}">${glowLine(`M${S1.slice(0, i + 1).map((q) => q.map(r2).join(',')).join(' L')}`, CORAL, 1.5)}</g>` };
        marks.push({ t, show: [id] }, { t: 13.4, hide: [id] });
      }
    });
    // ociera grot o brzeg palety
    P({ t: 3.3, ...aim(off(S1[16], 1.2)) });
    P({ t: 3.45, ...aim(dipAt(1.9, -0.2), -80, -10), look: 0.3 });
    P({ t: 3.6, ...aim(dipAt(2.3, 0.3), -80, -10) });
    // S2 i nóżki krótkimi kreskami
    P({ t: 3.85, ...aim(off(S2[0], 1.0)), look: 1 });
    P({ t: 3.95, ...aim(onB(S2[0])) });
    P({ t: 4.35, ...aim(onB(S2[1])), e: 'l' });
    props.s2 = { at: [0, 0], z: 'propsB', svg: `<g transform="${plane}">${glowLine(`M${S2.map((q) => q.join(',')).join(' L')}`, CORAL, 1.5)}</g>` };
    marks.push({ t: 4.35, show: ['s2'] }, { t: 13.4, hide: ['s2'] });
    LEGS.forEach(([a, b], i) => {
      const t0 = 4.55 + i * 0.42;
      P({ t: r2(t0), ...aim(off(a, 0.9)) });
      P({ t: r2(t0 + 0.08), ...aim(onB(a)) });
      P({ t: r2(t0 + 0.28), ...aim(onB(b)), e: 'l' });
      const id = `leg${i}`;
      props[id] = { at: [0, 0], z: 'propsB', svg: `<g transform="${plane}">${glowLine(`M${a.join(',')} L${b.join(',')}`, CORAL, 1.5)}</g>` };
      marks.push({ t: r2(t0 + 0.28), show: [id] }, { t: 13.4, hide: [id] });
    });
    P({ t: 5.5, ...aim(off(LEGS[1][1], 1.4)) });
    // ---------- odstępuje dwa kroki, mierzy na wyciągniętą rękę (różdżka pionowo), przekrzywia głowę ----------
    const back = -4.0;
    const shN = (h, lean) => add(add(add(h, [0.2, -4]), rotv([3.7, -6], lean)), ROOT);
    const hipB = add(hip, [back, 0.1]);
    P({ t: 5.6, hip, footN: fN, footF: fF, footNa: 0, footFa: 0, lean: G.lean });
    P({ t: 5.9, hip: add(hip, [-0.8, -0.15]), footF: [fF[0] - 1.8, -1.1], footFa: -14, e: 'in' });
    P({ t: 6.2, hip: add(hip, [-2.1, 0]), footF: [fF[0] + back, 0], footFa: 0, lean: G.lean - 3, cape: 3, e: 'out' });
    P({ t: 6.45, footN: [fN[0] + back * 0.5, -1.1], footNa: 15, e: 'in' });
    P({ t: 6.75, hip: hipB, footN: [fN[0] + back, 0], footNa: 0, lean: -2, cape: -1.5, e: 'out' });
    P({ t: 6.0, n: fromWrist([4.6, -15.0], -60, WL), a: -60, look: 0.6 });
    const measure = fromWrist(sub(add(shN(hipB, -2), mul([Math.sin(100 * RAD), -Math.cos(100 * RAD)], 8.5)), ROOT), -165, WL);
    P({ t: 7.0, n: measure, a: -165, look: 0, head: -4, cape: 0 });
    P({ t: 7.3, head: -12, headO: 0 });
    P({ t: 7.65, head: 6 });
    P({ t: 7.8, n: add(measure, [0.15, 0]), a: -167 });
    // ---------- ocenia: paleta przy brodzie, kiwnięcie ----------
    P({ t: 5.75, f: palC(), af: aP, Lf: 0 });
    P({ t: 6.75, f: palC(add(PALW, [back, 0])), af: aP, Lf: 0 });
    const chinW = [4.6 + back, -19.5];
    P({ t: 7.95, f: palC(chinW, -150), af: -150, Lf: 0, head: 4 });
    P({ t: 8.3, head: 12 });
    P({ t: 8.5, head: 4 });
    P({ t: 8.7, head: 10 });
    P({ t: 8.95, f: palC(chinW, -150) });
    P({ t: 8.2, n: fromWrist([3.6 + back, -14.5], -40, WL), a: -40 });
    // ---------- wraca ----------
    P({ t: 9.0, hip: hipB, footN: [fN[0] + back, 0], footF: [fF[0] + back, 0], footNa: 0, footFa: 0, lean: -2 });
    P({ t: 9.25, hip: add(hipB, [1.6, -0.15]), footN: [fN[0] + back * 0.5, -1.1], footNa: 15, look: 0.5, e: 'in' });
    P({ t: 9.5, hip: add(hip, [-1.0, 0]), footN: fN, footNa: 0, lean: G.lean - 2, e: 'out' });
    P({ t: 9.7, footF: [fF[0] + back * 0.5, -1.0], footFa: -12, e: 'in' });
    P({ t: 9.95, hip, footF: fF, footFa: 0, lean: G.lean, look: 1, e: 'out' });
    P({ t: 9.55, f: palC(), af: aP, Lf: 0 });
    // ---------- poprawki: cztery krótkie stuknięcia grotem w oparcie ----------
    P({ t: 9.8, ...aim(off(HATCH[0], 1.2)) });
    HATCH.forEach((h, i) => {
      const t0 = 10.1 + i * 0.45;
      const b = [h[0] + 0.6, h[1] + 0.5];
      P({ t: r2(t0), ...aim(off(h, 0.7)), headO: 0 });
      P({ t: r2(t0 + 0.08), ...aim(onB(h)) });
      P({ t: r2(t0 + 0.22), ...aim(onB(b)), e: 'l', headO: 1.5 });
      P({ t: r2(t0 + 0.34), ...aim(off(b, 0.8)) });
      const id = `h${i}`;
      props[id] = { at: [0, 0], z: 'propsB', svg: `<g transform="${plane}">${glowLine(`M${h.join(',')} L${b.map(r2).join(',')}`, '#c3549d', 1.15)}</g>` };
      marks.push({ t: r2(t0 + 0.22), show: [id] }, { t: 13.4, hide: [id] });
    });
    // ---------- macza grot i wraca do t = 0 (szkic gaśnie: następny fotel na czystej tablicy) ----------
    P({ t: 12.3, ...aim(off(HATCH[3], 1.4)), headO: 0, look: 1 });
    P({ t: 12.65, ...aim(dipAt(-0.4), -80, -10), look: 0.3, head: 20 });
    P({ t: 12.8, ...aim(dipAt(0.5, 0.1), -80, -10) });
    P({ t: 12.95, ...aim(dipAt(-0.3), -80, -10) });
    P({ t: 13.1, ...aim(dipAt(0.4, 0.1), -80, -10) });
    P({ t: 13.45, ...NEAR, look: 1 });
    P({ t: DUR, ...START, L: WL, look: 1, headO: 0 });

    // dalsza dłoń: kontaktem jest środek palety, więc nadgarstek = środek − przesunięcie − chwyt
    wristify(POSES, DUR, ROOT, 'n', 'a', 'L', 'wn');
    for (const p of POSES) {
      if (!p.f) continue;
      const a = p.af ?? POSES.filter((q) => q.af != null && q.t <= p.t).slice(-1)[0]?.af ?? aP;
      p.af = a;
      p.Lf = 0;
      p.wf = sub(sub(sub(p.f, [1.7, 0]), ROOT), mul(dir(a), GRIP));
    }
    const at = tracker(POSES, DUR);
    // paleta poziomo niezależnie od kąta dłoni (obrót przeciwny do dłoni)
    const palAnim = {};
    for (let t = 0; t <= DUR + 1e-6; t = r2(t + 0.1)) palAnim[pct(t, DUR)] = `rotate(${r2(-at('af', t))}deg) translate(1.7px,0px)`;
    // paleta malowana jak część (NapRig.paintProp), bez malunku wektor; pędzel zostaje wektorem (.paint i .nglow świecą)
    props.wand = { slot: 'toolN', front: true, svg: WAND_SVG };
    props.palette = { slot: 'toolF', front: true, svg: R.paintProp ? R.paintProp('palette', PAL_SVG) : PAL_SVG, anim: palAnim };

    // okna, w których nadgarstek idzie z grotu (cała praca przy tablicy i palecie) i okna samego kontaktu (test)
    const WIN = [[0, 5.5], [9.8, DUR]];
    const TOUCH = [[0.5, 0.86], [1.15, 3.1], [3.45, 3.6], [3.95, 4.35], [4.63, 4.83], [5.05, 5.25], [10.18, 10.32], [10.63, 10.77], [11.08, 11.22], [11.53, 11.67], [12.65, 13.1]];
    const keys = bake(DUR, POSES, marks, derive(ROOT, WIN), 0.05);
    R.clip(name, {
      act: 'painter',
      selector,
      set: 'stained',
      dur: DUR,
      props,
      keys: R.reachKeys ? R.reachKeys(keys) : keys,
      // grot na tablicy (szkic, S2, nóżki, poprawki) i w palecie
      contactOf: contactOf(POSES, DUR, (t) => !TOUCH.some(([a, b]) => t >= a && t <= b)),
    });
  }

  // Ustawienia (spec §C.12): stoi przodem do tablicy, paleta w dalszej dłoni.
  makeClip('painter', 1.45, '.w.hero.act-painter .np-rig', { rootX: 1.8, hip: [0.3, -10.9], lean: 4, aDraw: -112, palW: [6.4, -15.2], aPal: -60 });
  makeClip('painter-helper', 1.1, '.w.peltast.act-painter .np-rig', { rootX: 3.8, hip: [0.2, -10.9], lean: 0, aDraw: -124, palW: [6.4, -15.6], aPal: -60 });
})();
