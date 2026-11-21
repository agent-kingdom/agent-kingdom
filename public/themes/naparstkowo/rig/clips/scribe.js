'use strict';
// Naparstkowo, lalka: Pisarnia (spec §C.11, 26 s). Skrzat pisze ołówkiem w notesie na biurku z pudełka zapałek (biurko
// rysuje miejsce: places/scribe.js). Grot idzie po liniach notesu krótkimi kreskami liter, słowa pojawiają się za nim,
// głowa śledzi grot. Przerwa: stuka ołówkiem w podbródek, wyjmuje z kieszeni temperówkę, kręci w niej ołówkiem (wiórki
// spadają), dmucha na grafit. Skreśla słowo zygzakiem i wpisuje nad nim poprawkę, zakręca podpis, odkłada ołówek na blat,
// wyrywa kartkę za róg, składa ją na pół i w przysiadzie wsuwa do uchylonej szufladki, otrzepuje kolana i zaczyna nową
// stronę. Punkty grotu liczone są na płaszczyźnie notesu (w px mapy, potem przez k), więc grafit zostaje na kartce.
(() => {
  const R = window.NapRig;
  // rekwizyt malowany jak część (NapRig.paintProp; bez malunku wektor)
  const PP = (n, svg) => (window.NapRig?.paintProp || ((m, s) => (c) => (typeof s === 'function' ? s(c) : s)))(n, svg);
  if (!R || typeof R.clip !== 'function') return;
  const D = window.NpDraw;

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
  const derive = (ROOT, win = [], lookAt = 'n') => (at, t) => {
    const hip = at('hip', t);
    const lean = at('lean', t);
    const wN = wristN(at, t, ROOT, win);
    const n = at(lookAt, t);
    const eye = add(add(add(hip, [0.2, -4]), ROOT), rotv([2.6, -11.2], lean));
    const gaze = Math.atan2(n[1] - eye[1], n[0] - eye[0]) / RAD - lean;
    const head = mix(at('head', t) ?? 0, clamp(gaze * 0.5 - 4, -30, 16), at('look', t)) + at('headO', t);
    return {
      root: ROOT, hip: hip.map(r2), lean: r2(lean), head: r2(head),
      footN: at('footN', t).map(r2), footF: at('footF', t).map(r2), footNa: r2(at('footNa', t)), footFa: r2(at('footFa', t)),
      handN: wN.map(r2), handNa: r2(mix(easeHand(at('a', t), wN, hip, lean, ROOT, false), at('a', t), clamp(1 - Math.min(...win.map(([a, b]) => (t < a ? a - t : t > b ? t - b : 0)), 1) / 0.35, 0, 1))), handF: at('wf', t).map(r2), handFa: r2(at('af', t)),
      cape: r2(at('cape', t)), hat: at('hat', t).map(r2),
    };
  };
  // Test kontaktu (metadane klipu, rdzeń je pomija): punkt kontaktu tylko wtedy, gdy kąt dłoni i chwyt stoją.
  const contactOf = (POSES, DUR, skipN = () => false) => (t) => {
    const at = tracker(POSES, DUR);
    const still = (a, l) => Math.abs(at(a, t + 0.03) - at(a, t - 0.03)) < 0.05 && Math.abs(at(l, t + 0.03) - at(l, t - 0.03)) < 0.01;
    return { N: { p: at('n', t), L: at('L', t), skip: skipN(t) }, F: { p: at('f', t), L: at('Lf', t), skip: !still('af', 'Lf') } };
  };
  // Pseudolosowe tempo i wysokość kresek (jak w ateny/rig/clips/scribe.js): wiersze nie są identyczne.
  const noise = (i) => {
    const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
    return x - Math.floor(x);
  };
  const mm = (m, p) => [m[0] * p[0] + m[2] * p[1], m[1] * p[0] + m[3] * p[1]]; // macierz 2×2 [a,b,c,d] razy wektor

  // ---------- biurko z pudełka zapałek i notes (places/scribe.js: desk, onT) ----------
  const DUR = 26;
  const O = [19.52, -21.12]; // px: początek notesu na blacie
  const A = [0.894, 0.447, -0.894, 0.447]; // oś wiersza u i oś kolumny v w px
  const NP = (u, v) => add(O, mm(A, [u, v]));
  const INK = '#6b6a75';
  const SLOT = [13.0, -2.6]; // szczelina uchylonej szufladki (px)
  const LINES = [2.5, 4.5, 6.5, 8.5];
  const TIP = 4.6; // grot ołówka od chwytu
  const GRIP = 1.05;
  const PL = TIP + GRIP; // od nadgarstka do grotu
  // Ołówek w dłoni (układ chwytu, grot w +y): sześciokątny lakier, oprawka, gumka, świecący grafit.
  const PENCIL_OL = 'M-.5,2.9 L0,4.6 L.5,2.9 L.5,-2.9 L-.5,-2.9 Z';
  const PENCIL = D.olP(PENCIL_OL) + D.pencil(TIP, -1.6, 1, '#5d5868', null, true) + D.GLOW(0, TIP, 1.4);

  function makeClip(name, k, selector, G) {
    const u = (p) => [p[0] / k, p[1] / k]; // px → u
    const ROOT = [G.rootX, 0];
    const FT = 2.45;
    const fromWrist = (w, a, L) => add(add(w, ROOT), mul(dir(a), L));
    const POSES = [];
    const P = (o) => POSES.push(o);
    const marks = [];
    const props = {};
    const plane = `scale(${r4(1 / k)}) matrix(${A.join(',')},${O.join(',')})`; // układ notesu w układzie lalki
    const lifted = (p, h = 0.55) => add(p, [0, -h]); // grot nad kartką (px)
    const AW = G.aWrite;
    // kąt ołówka dla punktu grotu (px): najbliżej aWrite przy wygodnym nadgarstku
    const SHW = shoulderN(ROOT, G.hip, G.lean);
    const AWat = (px) => fitA(u(px), PL, AW, SHW, 50);
    // kąt dłoni wzdłuż przedramienia dla nadgarstka w (układ korzenia) przy pochyleniu lean, plus odchyłka off
    const alongArm = (w, lean, off = 0) => window.KISRig.ik2(shoulderN(ROOT, G.hip, lean), add(w, ROOT), B_.ua, B_.fa, -1).th2 + off;
    // ---------- pisanie: grot po wierszu, kreski w górę i w dół litery, odstępy między słowami ----------
    let T = 0;
    let wid = 0;
    const ink = []; // wszystkie słowa strony (rysunek wyrwanej kartki)
    function line(u0, u1, v, t0, seed, opt = {}) {
      T = t0;
      let uu = u0;
      let i = 0;
      while (uu < u1 - 0.3) {
        const len = Math.min(u1 - uu, 0.9 + noise(seed + i * 3) * 1.1);
        const pts = [];
        const n = Math.max(3, Math.round(len / 0.32));
        const aw = AWat(NP(uu + 0.6, v));
        P({ t: r2(T), n: u(lifted(NP(uu, v))), a: aw, L: PL, e: 'l' });
        T += 0.07;
        for (let j = 0; j <= n; j++) {
          const r = noise(seed + i * 17 + j);
          const up = j % 2 ? -1 : 1;
          const p = [uu + (len * j) / n, v + up * (0.22 + r * 0.12) - 0.1];
          pts.push(p);
          P({ t: r2(T), n: u(NP(...p)), a: aw + up * (2 + r * 2), e: 'l' });
          T += 0.075 + r * 0.06;
          // słowo pojawia się za grotem w całości, gdy grot je skończy (dawniej po połowie: z daleka różnicy nie widać,
          // a każdy kawałek to osobna animacja widoczności)
          if (j === n) {
            const id = `w${wid++}`;
            const seg = pts.slice(0, j + 1);
            props[id] = { at: [0, 0], z: 'propsB', svg: `<g transform="${plane}"><path d="M${seg.map((q) => q.map(r2).join(',')).join(' L')}" fill="none" stroke="${INK}" stroke-width=".38" stroke-linejoin="round" stroke-linecap="round"/></g>` };
            marks.push({ t: r2(T - 0.02), show: [id] });
            (opt.ids || []).push(id);
            ink.push(seg);
          }
        }
        P({ t: r2(T), n: u(lifted(NP(uu + len, v))), a: aw, e: 'l' });
        T += 0.07;
        uu += len + 0.32;
        i += 1;
      }
      return T;
    }
    const hop = (u0, v, dt = 0.28) => {
      P({ t: r2(T + 0.06), n: u(lifted(NP(u0 + 1.2, v - 1), 1.6)), a: AWat(NP(u0 + 1.2, v - 1)) - 6, e: 's' });
      T += dt;
      P({ t: r2(T), n: u(lifted(NP(u0, v))), a: AWat(NP(u0 + 0.6, v)), e: 's' });
      T += 0.06;
    };
    const page = []; // słowa bieżącej kartki (chowane przy wyrywaniu)
    const keep = []; // słowa z końca pętli (widoczne od t = 0: wiersz L0 i pół L1)

    // ---------- ciało ----------
    const hip = G.hip;
    const fN = [2.4, 0];
    const fF = [-2.0, 0];
    P({ t: 0, hip, lean: G.lean, footN: fN, footF: fF, footNa: 0, footFa: 0, look: 1, headO: 0, cape: 0, hat: [0, 0, 0], head: 10 });
    // dalsza dłoń przytrzymuje notes przy rogu (opuszki)
    const HOLD = u(add(NP(1, 8.5), [-1.5, 0.8]));
    P({ t: 0, f: HOLD, af: G.aHold, Lf: FT });

    // 0–6: dopisuje drugą połowę L1, L2 i trzy czwarte L3
    const SPLIT = 3.4; // tu urywa się wiersz L1 na końcu pętli
    P({ t: 0, n: u(lifted(NP(SPLIT, LINES[1]))), a: AWat(NP(SPLIT + 0.6, LINES[1])), L: PL });
    line(SPLIT, 7, LINES[1], 0.0, 11, { ids: page });
    hop(1, LINES[2]);
    line(1, 7, LINES[2], T, 31, { ids: page });
    const tL2 = T;
    hop(1, LINES[3]);
    line(1, 3.4, LINES[3], T, 57, { ids: page });
    const tL3a = T;
    P({ t: r2(tL2 / 2), lean: G.lean + 1.5, headO: 1 });
    P({ t: r2(tL3a), lean: G.lean, headO: 0 });

    // ogląda wiersz, stuka ołówkiem w podbródek
    const tTap = r2(Math.max(tL3a + 0.35, 6.0));
    const aChin = alongArm(G.chin, G.lean - 6, -25);
    const chin = (dy) => fromWrist([G.chin[0], G.chin[1] + dy], aChin, PL);
    P({ t: tTap, n: chin(0.5), a: aChin, L: PL, look: 0, head: -6, lean: G.lean - 6 });
    P({ t: r2(tTap + 0.15), n: chin(0) });
    P({ t: r2(tTap + 0.27), n: chin(0.45) });
    P({ t: r2(tTap + 0.39), n: chin(0) });
    P({ t: r2(tTap + 0.51), n: chin(0.45), head: -2 });
    // ---------- temperuje: dalsza dłoń z kieszeni z temperówką, dłonie przed piersią, ołówek obraca się w niej ----------
    const SH = G.sharp; // środek temperówki (układ korzenia)
    const tPk = 6.95;
    P({ t: 6.55, f: HOLD, af: G.aHold, Lf: FT });
    P({ t: tPk, f: fromWrist([3.4, -13.2], -10, GRIP), af: -10, Lf: GRIP });
    P({ t: 7.35, f: add(SH, ROOT), af: -125, Lf: GRIP, look: 0, head: 12, lean: G.lean - 8 });
    marks.push({ t: 7.0, show: ['sharp'] });
    const turnA = fitA(add(SH, ROOT), PL, -150, shoulderN(ROOT, G.hip, G.lean - 8), 60);
    P({ t: 7.45, n: add(add(SH, ROOT), rotv([0, 0.35], turnA)), a: turnA, L: PL });
    const tw = [];
    for (let i = 0; i < 4; i++) {
      const t0 = 7.6 + i * 0.45;
      P({ t: r2(t0 + 0.2), n: add(add(SH, ROOT), rotv([0, 0.35], turnA + 24)), a: turnA + 24, headO: 1 });
      P({ t: r2(t0 + 0.42), n: add(add(SH, ROOT), rotv([0, 0.35], turnA - 24)), a: turnA - 24, headO: 0 });
      tw.push(r2(t0 + 0.3));
    }
    P({ t: 9.45, n: add(add(SH, ROOT), rotv([0, 0.35], turnA)), a: turnA, head: 12 });
    // dmucha na grafit: ołówek przed usta, głowa w przód
    P({ t: 9.75, n: fromWrist(add(G.chin, [0.8, 4.4]), -158, PL), a: -158, head: 2, headO: 0 });
    P({ t: 9.95, headO: 6, lean: G.lean - 5 });
    P({ t: 10.15, headO: 0 });
    // temperówka wraca do kieszeni, dłoń na róg notesu
    P({ t: 9.75, f: fromWrist([3.4, -13.2], -10, GRIP), af: -10, Lf: GRIP });
    marks.push({ t: 9.8, hide: ['sharp'] });
    P({ t: 10.1, f: HOLD, af: G.aHold, Lf: FT, look: 1, lean: G.lean });
    // wiórki: trzy spiralki wypadają z temperówki i spadają
    const shWorld = add(SH, ROOT);
    tw.slice(0, 3).forEach((t0, i) => {
      const id = `shav${i}`;
      const drift = [1.2 + i * 0.7, -shWorld[1] - 0.6];
      const anim = { '0%': 'translate(0px,0px) rotate(0deg)', [pct(t0, DUR)]: 'translate(0px,0px) rotate(0deg)' };
      anim[pct(r2(t0 + 0.25), DUR)] = `translate(${r2(drift[0] * 0.4)}px,${r2(drift[1] * 0.3)}px) rotate(120deg)`;
      anim[pct(r2(t0 + 0.65), DUR)] = `translate(${r2(drift[0])}px,${r2(drift[1])}px) rotate(260deg)`;
      anim['100%'] = `translate(${r2(drift[0])}px,${r2(drift[1])}px) rotate(260deg)`;
      const col = ['#d9b98a', '#c9a675', '#e0c49a'][i];
      props[id] = { at: add(shWorld, [0.9, 0.2]).map(r2), z: 'propsF', anim, svg: `<path d="M0,0 L1.25,-.42 Q1.5,.12 1.15,.55 Z" fill="${col}" stroke="#8a6a4f" stroke-width=".12"/><path d="M1.25,-.42 Q1.5,.12 1.15,.55" fill="none" stroke="#5d5868" stroke-width=".22"/>` };
      marks.push({ t: t0, show: [id] }, { t: r2(t0 + 0.75), hide: [id] });
    });

    // ---------- dokańcza L3, skreśla słowo w L2 zygzakiem, wpisuje poprawkę, zakręca podpis ----------
    P({ t: 10.3, n: u(lifted(NP(3.75, LINES[3]))), a: AWat(NP(4.35, LINES[3])), L: PL });
    line(3.75, 7, LINES[3], 10.38, 83, { ids: page });
    // zygzak po słowie w L2
    const z0 = 2.6;
    const z1 = 4.0;
    T = r2(T + 0.3);
    const az = AWat(NP(z0 + 0.7, LINES[2]));
    P({ t: T, n: u(lifted(NP(z0, LINES[2] - 0.6))), a: az, look: 1 });
    const zz = [];
    for (let i = 0; i <= 6; i++) {
      T = r2(T + 0.08);
      const p = [z0 + ((z1 - z0) * i) / 6, LINES[2] - 0.1 + (i % 2 ? 0.45 : -0.45)];
      zz.push(p);
      P({ t: T, n: u(NP(...p)), a: az + (i % 2 ? 4 : -4), e: 'l' });
    }
    props.strike = { at: [0, 0], z: 'propsB', svg: `<g transform="${plane}"><path d="M${zz.map((q) => q.map(r2).join(',')).join(' L')}" fill="none" stroke="${INK}" stroke-width=".42" stroke-linejoin="round"/></g>` };
    marks.push({ t: T, show: ['strike'] });
    page.push('strike');
    ink.push(zz);
    T = r2(T + 0.1);
    P({ t: T, n: u(lifted(NP(z1, LINES[2] - 0.2), 1.2)), a: az });
    // poprawka nad skreśleniem, drobnym pismem
    T = r2(T + 0.3);
    const fix = [];
    for (let i = 0; i <= 7; i++) {
      const p = [z0 + 0.1 + i * 0.19, LINES[2] - 1.15 + (i % 2 ? -0.18 : 0.18)];
      fix.push(p);
      P({ t: T, n: u(NP(...p)), a: az + (i % 2 ? 2 : -2), e: 'l' });
      T = r2(T + 0.1 + noise(200 + i) * 0.05);
    }
    props.fix = { at: [0, 0], z: 'propsB', svg: `<g transform="${plane}"><path d="M${fix.map((q) => q.map(r2).join(',')).join(' L')}" fill="none" stroke="${INK}" stroke-width=".3" stroke-linejoin="round"/></g>` };
    marks.push({ t: T, show: ['fix'] });
    page.push('fix');
    ink.push(fix);
    P({ t: r2(T + 0.2), n: u(lifted(NP(6.6, 9.4), 1.4)), a: AWat(NP(6.6, 9.4)) });
    // przegląda całą stronę: głowa wędruje
    const tLook = r2(T + 0.25);
    P({ t: tLook, look: 1, headO: 0 });
    P({ t: 14.55, look: 0.4, head: 16, headO: -3 });
    // ---------- odkłada ołówek, wyrywa kartkę za róg ----------
    const PEN_DOWN = 14.8;
    const penAt = NP(10.5, 9.4);
    P({ t: 14.55, n: u(lifted(penAt, 0.8)), a: -70, L: PL });
    P({ t: PEN_DOWN, n: u(penAt), a: -70, L: PL, look: 1, head: 14 });
    marks.push({ t: PEN_DOWN, hide: ['pencil'], show: ['penDesk'] });
    const CORNER = NP(0, 11);
    const TT = 15.35; // chwila wyrwania
    const aPinch = fitA(u(CORNER), GRIP, G.aPinch, shoulderN(ROOT, G.hip, G.lean + 6), 60);
    P({ t: 15.15, n: u(lifted(CORNER, 0.6)), a: aPinch, L: GRIP, lean: G.lean + 6 });
    P({ t: TT, n: u(CORNER), a: aPinch, L: GRIP });
    // kartka jedzie łukiem w górę i w tył do [3; −24] (nadgarstek), dalsza dłoń trzyma notes
    const HELDW = G.held;
    const heldAt = (dx = 0, dy = 0, a = -170) => fromWrist([HELDW[0] + dx, HELDW[1] + dy], a, GRIP);
    P({ t: 15.7, n: add(u(add(CORNER, [-2, -3])), [0, 0]), a: -120, lean: G.lean - 2, look: 0, head: 6, cape: -2 });
    P({ t: 16.2, n: heldAt(), a: -170, lean: G.lean - 10, head: -4, cape: 0 });
    // składa na pół: dłonie razem przed piersią
    P({ t: 16.6, n: heldAt(1.5, 3, -160), a: -160, head: 8 });
    P({ t: 16.6, f: HOLD, af: G.aHold, Lf: FT });
    P({ t: 17.1, f: fromWrist([5.6, -19.0], -150, FT), af: -150, Lf: FT });
    P({ t: 17.9, n: heldAt(1.8, 3.2, -165), a: -165, head: 10 });
    P({ t: 18.3, f: fromWrist([3.0, -13.0], -15, FT), af: -15, Lf: FT });
    // przysiad i wsuwa złożoną kartkę do szufladki
    const SQ = G.squat;
    P({ t: 18.4, hip, lean: G.lean - 10, footN: fN, footF: fF, footNa: 0, footFa: 0 });
    P({ t: 19.2, hip: SQ.hip, lean: SQ.lean, footN: SQ.footN, footF: SQ.footF, footFa: SQ.footFa, cape: 4 });
    // złożona kartka zwisa z palców grzbietem w dół (θ 58°), jej koniec trafia w szczelinę
    const slotIn = u(sub(SLOT, [2.3, 2.9]));
    P({ t: 19.15, n: add(slotIn, [-0.8, -2.2]), a: -40, L: GRIP, head: 20, look: 0 });
    P({ t: 19.6, n: slotIn, a: -30 });
    P({ t: 20.15, n: add(slotIn, [0.9, 1.2]), a: -30 });
    P({ t: 20.4, n: add(slotIn, [0.2, -0.8]), a: -35 });
    P({ t: 19.4, f: fromWrist([SQ.knee[0], SQ.knee[1]], -20, FT), af: -20, Lf: FT });
    // wstaje, otrzepuje kolana
    P({ t: 20.6, hip: add(SQ.hip, [0.2, -0.4]), lean: SQ.lean - 4 });
    P({ t: 20.85, hip: [0.2, -8.6], lean: 30, footN: fN, footF: fF, footFa: 0, cape: 1.5 });
    P({ t: 21.2, hip: [0.2, -8.7], lean: 30 });
    const knee = (dx) => fromWrist([4.8 + dx, -9.0], -10, FT);
    P({ t: 20.75, n: knee(0), a: -10, L: FT, head: 22 });
    P({ t: 20.9, n: knee(0.6) });
    P({ t: 21.05, n: knee(-0.3) });
    P({ t: 21.2, n: knee(0.5) });
    P({ t: 20.9, f: fromWrist([2.6, -9.8], -5, FT), af: -5, Lf: FT });
    P({ t: 21.05, f: fromWrist([3.2, -9.6], -5, FT) });
    P({ t: 21.2, f: fromWrist([2.6, -9.8], -5, FT) });
    P({ t: 21.4, hip, lean: G.lean, cape: 0, look: 1 });
    P({ t: 21.5, f: HOLD, af: G.aHold, Lf: FT });
    // bierze ołówek
    P({ t: 21.4, n: u(lifted(penAt, 0.6)), a: -70, L: PL });
    P({ t: 21.55, n: u(penAt), a: -70 });
    marks.push({ t: 21.55, show: ['pencil'], hide: ['penDesk'] });
    // ---------- nowa kartka: pisze L0 i pół L1, wraca do t = 0 ----------
    P({ t: 21.75, n: u(lifted(NP(1, LINES[0]))), a: AWat(NP(1.6, LINES[0])), L: PL });
    line(1, 7, LINES[0], 21.82, 101, { ids: keep });
    hop(1, LINES[1]);
    line(1, SPLIT - 0.32, LINES[1], T, 141, { ids: keep });
    if (T > DUR - 0.08) console.warn(`[NapRig] ${name}: pisanie wychodzi poza pętlę (${r2(T)} s)`);
    P({ t: DUR, n: u(lifted(NP(SPLIT, LINES[1]))), a: AWat(NP(SPLIT + 0.6, LINES[1])), L: PL, look: 1, headO: 0 });

    // ---------- wyrwana kartka: w notesie leży płasko, potem w palcach; składa się na pół, znika w szufladzie ----------
    marks.push({ t: TT, hide: [...page, ...keep], show: ['card'] }, { t: 20.15, hide: ['card'] });
    // kartka w układzie rogu (u od 0 do 8, v − 11 od −11 do 0), z całym pismem strony
    const cardInk = ink.map((seg) => `M${seg.map(([x, y]) => `${r2(x)},${r2(y - 11)}`).join(' L')}`).join(' ');
    const CARD = `<path d="M0,-11 L8,-11.6 L8,-.6 L0,0 Z" fill="#f8f2e6" stroke="#8a6a4f" stroke-width=".45"/>`
      + `<path d="${LINES.map((v) => `M1,${r2(v - 11)} H7`).join(' ')}" stroke="#b9c6cf" stroke-width=".35"/>`
      + `<path d="${cardInk}" fill="none" stroke="${INK}" stroke-width=".38" stroke-linejoin="round"/>`
      + '<path d="M8,-11.6 l-.4,.9 l.4,.8 l-.4,.9 l.4,.8 l-.4,.9 l.4,.8 l-.4,.9 l.4,.8 l-.4,.9 l.4,.8 l-.4,.9 l.4,.8" fill="none" stroke="#8a6a4f" stroke-width=".3"/>';
    wristify(POSES, DUR, ROOT, 'n', 'a', 'L', 'wn');
    wristify(POSES, DUR, ROOT, 'f', 'af', 'Lf', 'wf');
    const at = tracker(POSES, DUR);
    // Macierz kartki w slocie bliższej dłoni (punkt chwytu = róg): leży na blacie (A), w palcach pionowo (obrót θ),
    // składa się wzdłuż u. Slot obraca się z dłonią, więc odejmujemy kąt dłoni.
    const cardAt = (t) => {
      const q = smooth(clamp((t - TT) / (16.2 - TT), 0, 1));
      const th = mix(0, 18, smooth(clamp((t - 15.6) / 0.8, 0, 1))) + mix(0, 40, smooth(clamp((t - 18.6) / 0.9, 0, 1)));
      const s = 0.85;
      const Hm = [s * Math.cos(th * RAD), s * Math.sin(th * RAD), -s * Math.sin(th * RAD), s * Math.cos(th * RAD)];
      const fold = 1 - 0.5 * smooth(clamp((t - 17.0) / 0.9, 0, 1));
      const M = A.map((v, i) => mix(v, Hm[i], q) / k);
      const Mf = [M[0] * fold, M[1] * fold, M[2], M[3]];
      const a = -at('a', t);
      const c1 = rotv([Mf[0], Mf[1]], a);
      const c2 = rotv([Mf[2], Mf[3]], a);
      return `matrix(${[...c1, ...c2].map(r4).join(',')},0,0)`;
    };
    const cardAnim = {};
    for (let t = 15.2; t <= 20.3; t = r2(t + 0.05)) cardAnim[pct(t, DUR)] = cardAt(t);
    cardAnim['0%'] = cardAt(TT);
    cardAnim['100%'] = cardAt(20.3);
    props.card = { slot: 'toolN', svg: PP('sc-card', CARD), anim: cardAnim };
    // ołówek w dłoni i odłożony na blat (na prawej stronie notesu, wzdłuż v)
    props.pencil = { slot: 'toolN', front: true, svg: PENCIL };
    props.penDesk = { at: [0, 0], z: 'propsB', svg: `<g transform="${plane}"><g transform="translate(10.5,9.4) rotate(-90)">${D.pencil(0, -7, 1, '#5d5868', null, true)}</g></g>` };
    // temperówka w dalszej dłoni: mosiężny klocek z otworem
    props.sharp = { slot: 'toolF', front: true, svg: `${D.olP('M-.9,-.7 h1.8 v1.4 h-1.8 Z')}<rect x="-.9" y="-.7" width="1.8" height="1.4" rx=".25" fill="#d1a031" stroke="#7a5420" stroke-width=".22"/><path d="M-.6,-.35 h1.2" stroke="#f0cd86" stroke-width=".22"/><circle cx="0" cy=".2" r=".32" fill="#4a3010"/>` };

    const WIN = [[0, tL3a], [7.45, 9.45], [10.38, tLook - 0.25], [21.82, DUR]];
    const keys = bake(DUR, POSES, marks, derive(ROOT, WIN), 0.05);
    R.clip(name, {
      act: 'scribe',
      selector,
      dur: DUR,
      props,
      keys: R.reachKeys ? R.reachKeys(R.unslide(keys)) : keys,
      // grot na kartce: pisanie, skreślenie, podpis i temperówka (reszta to ruchy w powietrzu)
      contactOf: contactOf(POSES, DUR, (t) => !WIN.some(([a, b]) => t >= a && t <= b)),
    });
  }

  // Ustawienia (spec §C.11): pochylony nad notesem, dalsza dłoń przytrzymuje róg.
  makeClip('scribe', 1.45, '.w.hero.act-scribe .np-rig', {
    rootX: 1.5, hip: [0.6, -10.6], lean: 18, aWrite: -52, aHold: -60, aPinch: -70, chin: [5.4, -22.2], sharp: [10.4, -17.6], held: [6.4, -19.6],
    squat: { hip: [0.6, -5.4], lean: 38, footN: [3.2, 0], footF: [-2.6, 0], footFa: 26, knee: [4.4, -8.0] },
  });
  makeClip('scribe-helper', 1.1, '.w.peltast.act-scribe .np-rig', {
    rootX: 3.0, hip: [0.4, -10.85], lean: 12, aWrite: -70, aHold: -80, aPinch: -82, chin: [5.2, -22.4], sharp: [10.2, -18.2], held: [6.8, -20.8],
    squat: { hip: [0.4, -5.6], lean: 36, footN: [3.2, 0], footF: [-2.6, 0], footFa: 26, knee: [4.4, -7.8] },
  });
})();
