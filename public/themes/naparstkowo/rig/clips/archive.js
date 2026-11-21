'use strict';
// Naparstkowo, lalka: Biblioteka Wzorników (spec §C.10, 16 s). Skrzat stoi przy stojaku z otwartym wzornikiem (stojak
// rysuje miejsce: places/archive.js). Wodzi palcem po próbkach i kiwa głową, przewraca kartkę (chwyta brzeg, prowadzi
// ją łukiem do grzbietu, puszcza, kartka kładzie się sama), potem dwie następne szybciej. Wyjmuje jedną próbkę ze strony,
// ogląda ją pod światło i obraca w palcach, przykłada do fartucha, wsuwa z powrotem. Cofa się dwa kroki, patrzy w górę
// na wieżę wzorników, drapie się pod naparstkiem, wraca i przerzuca trzy kartki naraz z powrotem do zakładki, więc
// pętla kończy się na tej samej stronie, którą pokazuje miejsce.
// Stojak jest w pikselach mapy, a postać ma skalę k (projektant 1,45, pomocnik 1,1): punkty strony liczymy w px i dzielimy
// przez k, więc każdy rodzaj ma osobny klip (selektor .hero / .peltast) z tym samym ruchem.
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

  // ---------- wzornik na stojaku (places/archive.js: stand) ----------
  const DUR = 16;
  const SPINE = [21.76, -21.64]; // px: grzbiet na wysokości y = 0 strony (strona od −1 do 12 w dół)
  const SK = Math.tan(14 * RAD); // skos stron (skewY ±14°)
  // punkt bliższej strony: s 0 brzeg … 1 grzbiet, v 0 góra … 1 dół (px)
  const pg = (s, v) => [SPINE[0] - 11 * (1 - s), SPINE[1] - 1 + 13 * v - SK * 11 * (1 - s)];
  // Kolory wzorników (places/archive.js: SW) i zestawy próbek kolejnych stron. P0 to strona, którą rysuje miejsce.
  const SW = ['#e9ddc6', '#d9a9a0', '#4a4f6a', '#7d5c7a', '#a9b496', '#e6d8bf', '#c98f8f', '#8c7a9a'];
  const PAGE = [
    [1, 2, 3, 4].map((i) => SW[i % 8]),
    ['#a9b496', '#c98f8f', '#e6d8bf', '#4a4f6a'],
    ['#7d5c7a', '#e9ddc6', '#d9a9a0', '#a9b496'],
    ['#c9a675', '#8c7a9a', '#4a4f6a', '#d9a9a0'],
  ];
  const BACK = [null, ['#8c7a9a', '#e6d8bf', '#a9b496', '#c98f8f'], ['#4a4f6a', '#d9a9a0', '#7d5c7a', '#e9ddc6'], ['#e6d8bf', '#7d5c7a', '#c98f8f', '#a9b496']];
  const PAPER = '#f8f2e6';
  const LINE = '#6b4a33';
  // Kartka w układzie grzbietu (x od −11 do 0, y od −1 do 12, bez skosu), cztery próbki tkanin z ząbkowanym dołem.
  const swatch = (x, y, col) => `<path d="M${x},${y} h4.2 v4.4 l-.53,.6 l-.52,-.6 l-.53,.6 l-.52,-.6 l-.53,.6 l-.52,-.6 l-.53,.6 l-.52,-.6 Z" fill="${col}" stroke="${D.shade(col, -0.35)}" stroke-width=".3"/>`;
  const leafSvg = (cols, back = false) => `<rect x="-11" y="-1" width="11" height="13" rx="1" fill="${back ? '#efe5d2' : PAPER}" stroke="${LINE}" stroke-width=".5"/>`
    + cols.map((c, i) => swatch(-10 + (i % 2) * 5, 0.5 + Math.floor(i / 2) * 6, c)).join('')
    + '<path d="M-.4,-.6 V11.6" stroke="rgba(107,74,51,.35)" stroke-width=".7"/>';
  const SW0 = [-5, 0.5]; // próbka wyjmowana ze strony 3 (prawa górna, przy grzbiecie)
  const swC = (x, y) => [SPINE[0] + x, SPINE[1] + y - SK * -x];
  const SWATCH_AT = swC(SW0[0] + 2.1, SW0[1] + 2.6); // środek próbki na stronie (px)

  // Kartki: kąt obrotu wokół grzbietu (c = cos, 1 — leży na bliższej stronie, −1 — na dalszej) i uniesienie łukiem.
  const FLIPS = [
    { i: 1, a: 1.75, b: 2.6, from: 1 },
    { i: 2, a: 3.4, b: 3.9, from: 1 },
    { i: 3, a: 4.4, b: 4.9, from: 1 },
    // przerzucenie z powrotem: trzy kartki jedna po drugiej, kciuk przy grzbiecie
    { i: 3, a: 12.98, b: 13.52, from: -1 },
    { i: 2, a: 13.12, b: 13.7, from: -1 },
    { i: 1, a: 13.26, b: 13.9, from: -1 },
  ];
  const flipOf = (i, t) => {
    // stan kartki i w chwili t: { c, lift }
    let c = -2;
    let lift = 0;
    for (const f of FLIPS.filter((x) => x.i === i)) {
      if (t < f.a) { if (c === -2) c = f.from === 1 ? 1 : -1; continue; }
      if (t >= f.b) { c = -f.from; continue; }
      const q = smooth((t - f.a) / (f.b - f.a));
      const ang = f.from === 1 ? Math.PI * q : Math.PI * (1 - q);
      c = Math.cos(ang);
      lift = (f.from === 1 ? 3.2 : 2.4) * Math.sin(Math.PI * q);
      return { c, lift };
    }
    return { c: c === -2 ? 1 : c, lift };
  };
  const leafM = ({ c, lift }) => `matrix(${r4(c)},${r4(SK * Math.abs(c))},0,1,0,${r2(-lift)})`;
  // punkt chwytu kartki (lx od grzbietu, ly od góry): palce w połowie szerokości, bo brzeg strony zasłania peleryna
  const edgeOf = (i, t, ly = 5.5, lx = 6.2) => {
    const { c, lift } = flipOf(i, t);
    return [SPINE[0] - lx * c, SPINE[1] + ly - SK * lx * Math.abs(c) - lift];
  };

  function makeClip(name, k, selector, G) {
    const u = (p) => [p[0] / k, p[1] / k]; // px → u (świat, stopy w 0,0)
    const ROOT = [G.rootX, 0];
    const FT = 2.45; // od nadgarstka do opuszków
    const PINCH = 1.25; // chwyt palcami (próbka, brzeg kartki)
    // punkt kontaktu dla nadgarstka w (układ korzenia) i kąta a
    const fromWrist = (w, a, L = FT) => add(add(w, ROOT), mul(dir(a), L));
    const E1 = u(pg(0.44, 0.5));

    const POSES = [];
    const P = (o) => POSES.push(o);
    // ---------- ciało: stoi przy stojaku, ciężar na przedniej nodze ----------
    P({ t: 0, hip: G.hip, lean: G.lean, footN: G.footN, footF: G.footF, footNa: 0, footFa: 0, look: 1, headO: 0, cape: 0, hat: [0, 0, 0] });
    // ---------- dłoń bliższa: n (punkt kontaktu w świecie), a (kąt dłoni), L (od nadgarstka do kontaktu) ----------
    P({ t: 0, n: E1, a: G.aRead, L: FT });
    // czyta: palec schodzi w dół kolumny próbek, dwa kiwnięcia
    P({ t: 0.5, n: u(pg(0.46, 0.56)) });
    P({ t: 0.9, n: u(pg(0.57, 0.62)), headO: 2 });
    P({ t: 1.05, headO: -2 });
    P({ t: 1.2, n: u(pg(0.58, 0.74)), headO: 3 });
    P({ t: 1.35, headO: -1 });
    // chwyta brzeg kartki
    P({ t: 1.5, n: u(pg(0.44, 0.6)), a: G.aRead, L: FT, headO: 0 });
    P({ t: 1.68, n: u(edgeOf(1, 1.75, 5.5, G.lx)), a: G.aGrab, L: PINCH });
    // ---------- dłoń dalsza: f, af, Lf ----------
    P({ t: 0, f: u(G.farOn), af: G.aFar, Lf: FT });

    // Przewracanie: dłoń jedzie z brzegiem kartki do chwili puszczenia, potem wraca na stronę.
    const follow = (i, t0, t1, ly = 5.5) => {
      for (let t = t0; t <= t1 + 1e-6; t += 0.05) P({ t: r2(t), n: u(edgeOf(i, r2(t), ly, G.lx)), e: 'l' });
    };
    // Chwila, w której kartka ma dany cos kąta (bisekcja; kartka obraca się monotonicznie).
    const timeAtC = (fl, cT) => {
      let lo = fl.a;
      let hi = fl.b;
      for (let j = 0; j < 30; j++) {
        const m = (lo + hi) / 2;
        const { c } = flipOf(fl.i, m);
        if ((fl.from === 1 ? c > cT : c < cT)) lo = m;
        else hi = m;
      }
      return r2((lo + hi) / 2);
    };
    // puszcza kartkę, gdy brzeg wychodzi poza zasięg: projektant za grzbietem, pomocnik przed nim
    const C_REL = k > 1.3 ? 0.22 : 0.25;
    const relOf = (fl) => timeAtC(fl, C_REL);
    follow(1, 1.75, relOf(FLIPS[0]));
    P({ t: relOf(FLIPS[0]) + 0.3, n: u(pg(0.55, 0.42)), a: G.aRead, L: FT });
    P({ t: 2.6, n: u(pg(0.52, 0.36)), headO: 1 });
    // czyta następną stronę
    P({ t: 2.9, n: u(pg(0.52, 0.5)), headO: 3 });
    P({ t: 3.05, headO: 0 });
    P({ t: 3.3, n: u(edgeOf(2, 3.4, 5.5, G.lx)), a: G.aGrab, L: PINCH });
    follow(2, 3.4, relOf(FLIPS[1]));
    P({ t: relOf(FLIPS[1]) + 0.22, n: u(pg(0.45, 0.45)), a: G.aRead, L: FT });
    P({ t: 4.05, n: u(pg(0.51, 0.42)), headO: 2 });
    P({ t: 4.3, n: u(edgeOf(3, 4.4, 5.5, G.lx)), a: G.aGrab, L: PINCH, headO: 0 });
    follow(3, 4.4, relOf(FLIPS[2]));
    P({ t: relOf(FLIPS[2]) + 0.22, n: u(pg(0.45, 0.4)), a: G.aRead, L: FT });
    P({ t: 5.0, n: u(pg(0.53, 0.32)), headO: 3 });
    // wyjmuje próbkę: palce na próbce, chwyt, wysuwa ją w górę
    P({ t: 5.45, n: u(SWATCH_AT), a: G.aGrab, L: PINCH, headO: 4 });
    P({ t: 5.7, n: u(SWATCH_AT) });
    P({ t: 6.0, n: u(add(SWATCH_AT, [-0.6, -4.5])), headO: 0 });
    // pod światło: ręka w górę i w przód, głowa w górę, próbka obraca się w palcach
    P({ t: 6.0, hip: G.hip, lean: G.lean, look: 1, f: u(G.farOn), af: G.aFar, Lf: FT });
    P({ t: 6.7, n: fromWrist([7.5, -28.5], -150, PINCH), a: -150, L: PINCH, hip: add(G.hip, [-0.4, -0.1]), lean: 1, look: 0, head: -20, cape: -2, f: fromWrist([4.4, -14.6], -78), af: -78, Lf: FT });
    P({ t: 7.2, n: fromWrist([7.3, -28.2], -126, PINCH), a: -126 });
    P({ t: 7.7, n: fromWrist([7.6, -28.6], -172, PINCH), a: -172, head: -17 });
    P({ t: 8.1, n: fromWrist([7.5, -28.4], -150, PINCH), a: -150, head: -20, cape: 0 });
    // przykłada do fartucha
    P({ t: 8.7, n: fromWrist([6.0, -15.5], -88, PINCH), a: -88, L: PINCH, head: 22, lean: G.lean * 0.6 });
    P({ t: 9.0, n: fromWrist([6.1, -15.2], -96, PINCH), a: -96, head: 20 });
    // wsuwa z powrotem
    P({ t: 9.35, n: u(add(SWATCH_AT, [-0.6, -4.5])), a: G.aGrab, L: PINCH, lean: G.lean, look: 1, hip: G.hip });
    P({ t: 9.6, n: u(SWATCH_AT), headO: 3 });
    P({ t: 9.75, f: u(G.farOn), af: G.aFar, Lf: FT });
    P({ t: 10.0, n: u(pg(0.47, 0.55)), a: G.aRead, L: FT, headO: 0 });
    // ---------- cofa się dwa kroki, patrzy na wieżę, drapie się pod naparstkiem ----------
    const back = -3;
    const hipB = add(G.hip, [back, 0.05]);
    const fN = G.footN;
    const fF = G.footF;
    P({ t: 10.0, hip: G.hip, footN: fN, footF: fF, footNa: 0, footFa: 0, lean: G.lean, look: 1 });
    P({ t: 10.25, hip: add(G.hip, [-0.6, -0.15]), footF: [fF[0] - 1.6, -1.1], footFa: -12, e: 'in' });
    P({ t: 10.5, hip: add(G.hip, [-1.6, 0]), footF: [fF[0] + back, 0], footFa: 0, lean: 3, cape: 3, e: 'out' });
    P({ t: 10.75, footN: [fN[0] + back * 0.5, -1.0], footNa: 14, e: 'in' });
    P({ t: 11.0, hip: hipB, footN: [fN[0] + back, 0], footNa: 0, lean: 0, cape: -1.5, e: 'out' });
    P({ t: 10.3, n: fromWrist([5.2 - 1.0, -13.0], -40), a: -40, L: FT, f: fromWrist([2.4 - 1.0, -13.2], -20), af: -20, Lf: FT });
    P({ t: 11.0, n: fromWrist([5.0 + back, -13.4], -40), f: fromWrist([2.2 + back, -13.4], -20) });
    P({ t: 10.85, look: 0, head: -8 });
    P({ t: 11.2, head: -25 });
    // drapie się: palce pod rantem naparstka, który unosi się trochę
    const scratch = (dx) => fromWrist([0.9 + back + dx, -27.1], -205);
    P({ t: 11.45, n: scratch(0), a: -205, L: FT, hat: [0.5, -1.1, -5], cape: 0 });
    P({ t: 11.6, n: scratch(0.35), hat: [0.5, -1.3, -6] });
    P({ t: 11.75, n: scratch(-0.2) });
    P({ t: 11.9, n: scratch(0.35), hat: [0.5, -1.2, -5] });
    P({ t: 12.05, n: scratch(-0.1), head: 10 });
    P({ t: 12.2, n: fromWrist([5.0 + back * 0.6, -13.5], -40), a: -40, hat: [0, 0, 0], head: 6 });
    // wraca do stojaka
    P({ t: 12.15, hip: hipB, footN: [fN[0] + back, 0], footF: [fF[0] + back, 0], footNa: 0, footFa: 0 });
    P({ t: 12.35, hip: add(hipB, [1.2, -0.15]), footN: [fN[0] + back * 0.5, -1.1], footNa: 16, look: 0, e: 'in' });
    P({ t: 12.6, hip: add(G.hip, [-0.7, 0]), footN: fN, footNa: 0, lean: G.lean * 0.7, look: 1, head: 6, e: 'out' });
    P({ t: 12.75, footF: [fF[0] + back * 0.5, -1.0], footFa: -10, e: 'in' });
    P({ t: 12.95, hip: G.hip, footF: fF, footFa: 0, lean: G.lean, e: 'out' });
    P({ t: 12.15, f: fromWrist([2.2 + back, -13.4], -20), af: -20, Lf: FT });
    P({ t: 12.95, f: fromWrist([2.4, -13.2], -20), af: -20, Lf: FT });
    P({ t: 13.5, f: u(G.farOn), af: G.aFar, Lf: FT });
    // przerzuca z powrotem: kciuk przy grzbiecie, potem prowadzi ostatnią kartkę na bliższą stronę
    P({ t: 12.98, n: u(pg(0.6, 0.48)), a: G.aGrab, L: PINCH });
    const back1 = FLIPS[5];
    follow(1, timeAtC(back1, k > 1.3 ? 0.35 : 0.6), back1.b);
    P({ t: 14.15, n: u(pg(0.52, 0.52)), a: G.aRead, L: FT, headO: 2 });
    // wodzi palcem i wraca do początku
    P({ t: 14.6, n: u(pg(0.47, 0.42)), headO: 0 });
    P({ t: 15.0, n: u(pg(0.58, 0.46)), headO: 3 });
    P({ t: 15.4, headO: 0 });
    P({ t: 16, n: E1, a: G.aRead, L: FT, headO: 0 });

    const marks = [];
    // kartki do przodu: nowa strona pod spodem od chwili uniesienia, odwrotna strona kartki po przejściu przez grzbiet
    for (const fl of FLIPS) {
      const mid = (fl.a + fl.b) / 2;
      if (fl.from === 1) {
        marks.push({ t: fl.a, show: [`near${fl.i}`, `leaf${fl.i}f`] }, { t: r2(mid), show: [`leaf${fl.i}b`], hide: [`leaf${fl.i}f`] });
      } else {
        marks.push({ t: r2(mid), show: [`leaf${fl.i}f`], hide: [`leaf${fl.i}b`] }, { t: fl.b, hide: [`leaf${fl.i}f`, `near${fl.i}`] });
      }
    }
    marks.push({ t: 5.7, show: ['sw', 'hole'] }, { t: 9.6, hide: ['sw', 'hole'] });

    wristify(POSES, DUR, ROOT, 'n', 'a', 'L', 'wn');
    wristify(POSES, DUR, ROOT, 'f', 'af', 'Lf', 'wf');
    const keys = bake(DUR, POSES, marks, (at, t) => {
      const hip = at('hip', t);
      const lean = at('lean', t);
      const a = at('a', t);
      const af = at('af', t);
      const n = at('n', t);
      const wN = at('wn', t);
      const wF = at('wf', t);
      // głowa: patrzy na palce bliższej dłoni (look 1) albo ma własny kąt (look 0)
      const waist = add(hip, [0.2, -4]);
      const eye = add(add(waist, ROOT), rotv([2.6, -11.2], lean));
      const gaze = Math.atan2(n[1] - eye[1], n[0] - eye[0]) / RAD - lean;
      const look = at('look', t);
      const head = mix(at('head', t) ?? 0, clamp(gaze * 0.5 - 6, -30, 15), look) + at('headO', t);
      return {
        root: ROOT, hip: hip.map(r2), lean: r2(lean), head: r2(head),
        footN: at('footN', t).map(r2), footF: at('footF', t).map(r2), footNa: r2(at('footNa', t)), footFa: r2(at('footFa', t)),
        handN: wN.map(r2), handNa: r2(easeHand(a, wN, hip, lean, ROOT, false, 75)), handF: wF.map(r2), handFa: r2(af),
        cape: r2(at('cape', t)), hat: at('hat', t).map(r2),
      };
    });

    // ---------- rekwizyty: kartki z animacją obrotu wokół grzbietu, strony pod spodem, próbka w palcach ----------
    const AT = u(SPINE).map(r2);
    const SC = r4(1 / k);
    const flat = `matrix(1,${r4(SK)},0,1,0,0)`;
    const props = {};
    for (const i of [1, 2, 3]) {
      props[`near${i}`] = { at: AT, scale: SC, z: 'propsB', svg: PP(`ar-near${i}`, `<g transform="${flat}">${leafSvg(PAGE[i])}</g>`) };
    }
    // otwór po wyjętej próbce (na stronie 3)
    props.hole = { at: AT, scale: SC, z: 'propsB', svg: `<g transform="${flat}"><rect x="${SW0[0]}" y="${SW0[1]}" width="4.2" height="5" fill="#efe5d2" stroke="#b9a37f" stroke-width=".3" stroke-dasharray=".8 .5"/></g>` };
    for (const i of [1, 2, 3]) {
      const anim = {};
      for (let t = 0; t <= DUR + 1e-6; t += 0.05) anim[pct(r2(t), DUR)] = leafM(flipOf(i, r2(t)));
      for (const fl of FLIPS.filter((x) => x.i === i)) for (const t of [fl.a, fl.b]) anim[pct(t, DUR)] = leafM(flipOf(i, t));
      const back = BACK[i];
      props[`leaf${i}f`] = { at: AT, scale: SC, z: 'propsB', svg: PP(`ar-leaf${i}f`, leafSvg(PAGE[i - 1])), anim };
      props[`leaf${i}b`] = { at: AT, scale: SC, z: 'propsB', svg: PP(`ar-leaf${i}b`, leafSvg(back, true)), anim };
    }
    // próbka w palcach (układ chwytu bliższej dłoni): 4 × 5 px tkaniny, ząbkowany dół, zwisa z palców
    const w = 4 / k;
    const h = 5 / k;
    const col = PAGE[3][1];
    const sw = `M${r2(-w / 2)},${r2(0.15)} h${r2(w)} v${r2(h)} l${r2(-w / 4)},-.35 l${r2(-w / 4)},.35 l${r2(-w / 4)},-.35 l${r2(-w / 4)},.35 Z`;
    props.sw = { slot: 'toolN', front: true, svg: `${D.olP(sw)}<path d="${sw}" fill="${col}" stroke="${D.shade(col, -0.4)}" stroke-width=".3"/><path d="M${r2(-w / 2 + 0.4)},${r2(0.6)} h${r2(w - 0.8)}" stroke="#f8eedb" stroke-width=".22" stroke-dasharray=".5 .35"/>` };

    R.clip(name, {
      act: 'archive',
      selector,
      dur: DUR,
      props,
      keys: R.reachKeys ? R.reachKeys(keys) : keys,
      // metadane testu kontaktu (rdzeń je pomija): punkt opuszków / chwytu bliższej dłoni i dalszej
      contactOf: (t) => {
        const at = tracker(POSES, DUR);
        // kontakt liczy się tylko, gdy kąt dłoni i chwyt stoją (przejścia w powietrzu pomijamy)
        const still = (a, l) => Math.abs(at(a, t + 0.03) - at(a, t - 0.03)) < 0.05 && Math.abs(at(l, t + 0.03) - at(l, t - 0.03)) < 0.01;
        return { N: { p: at('n', t), L: at('L', t), skip: !still('a', 'L') }, F: { p: at('f', t), L: at('Lf', t), skip: !still('af', 'Lf') } };
      },
    });
  }

  // Ustawienia (spec §C.10): projektant bliżej stojaka i mocniej pochylony; dalsza dłoń oparta o stronę.
  makeClip('archive', 1.45, '.w.hero.act-archive .np-rig', {
    rootX: -0.2, hip: [0.4, -10.8], lean: 17, footN: [2.4, 0], footF: [-2.1, 0],
    lx: 6.2, aRead: -34, aGrab: -55, aFar: -70, farOn: pg(0.5, 0.06),
  });
  makeClip('archive-helper', 1.1, '.w.peltast.act-archive .np-rig', {
    rootX: 2.2, hip: [0.3, -10.85], lean: 8, footN: [2.4, 0], footF: [-2.1, 0],
    lx: 8.6, aRead: -50, aGrab: -72, aFar: -84, farOn: pg(0.45, 0.06),
  });
})();
