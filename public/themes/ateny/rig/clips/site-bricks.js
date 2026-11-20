'use strict';
// Układanie cegieł przy budowie (site, wariant 0). Niski murek biegnie w rzucie mapy w górę w prawo, za plecami postaci,
// stosik suszonych cegieł leży na ziemi od strony widza. Murarz kuca, bierze cegłę obiema rękami, wstaje, obraca się ku
// murkowi, kładzie ją, bierze kielnię z kopczyka zaprawy, rozgarnia zaprawę, stuka trzy razy rękojeścią, odkłada kielnię,
// sprawdza okiem i przestępuje wzdłuż muru do następnej cegły. Po drugiej cegle kuca przy murku i patrzy wzdłuż warstwy,
// zasłania ją ciałem (wtedy wierzchnia warstwa znika) i cofa się dwa kroki na początek pętli.
(() => {
  const r2 = (v) => Math.round(v * 100) / 100;

  // ---------- rzut murka: i wzdłuż muru (w cegłach), c w poprzek (0 = lico od strony widza), z wysokość ----------
  const AX = [4.2, -2.1];
  const CX = [-2.2, -1.1];
  const H = 2.1;
  const W0 = [3.6, -1.4];
  const pt = (i, c, z) => [W0[0] + AX[0] * i + CX[0] * c, W0[1] + AX[1] * i + CX[1] * c - z];
  const P = (pts) => pts.map(([x, y]) => `${r2(x)},${r2(y)}`).join(' ');

  // Faktura gliny: drobne plamki i źdźbła sieczki na licu cegły.
  const speck = (seed, pts, n) => {
    let s = seed;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const [a, b, d] = pts;
    let out = '';
    for (let i = 0; i < n; i++) {
      const u = 0.06 + rnd() * 0.88;
      const v = 0.08 + rnd() * 0.84;
      const x = a[0] + (b[0] - a[0]) * u + (d[0] - a[0]) * v;
      const y = a[1] + (b[1] - a[1]) * u + (d[1] - a[1]) * v;
      const l = rnd() * 0.55 + 0.12;
      const q = rnd();
      out += q < 0.3
        ? `<path d="M${r2(x)},${r2(y)}l${r2(l)},${r2(l * (rnd() - 0.5))}" stroke="#d9c79c" stroke-width=".07" opacity=".7"/>`
        : `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(0.05 + rnd() * 0.08)}" fill="${q < 0.65 ? '#5f4a2e' : '#e3d2ac'}" opacity=".5"/>`;
    }
    return out;
  };
  const TONES = [['#c9ae84', '#b19369', '#7d6444'], ['#c2a57a', '#a98a60', '#775f40'], ['#cfb68e', '#b89b72', '#826a4a']];
  // Jedna cegła: i0..i1 wzdłuż muru, warstwa nr course.
  const brick = (i0, i1, course, seed) => {
    const z0 = course * H + 0.14;
    const z1 = (course + 1) * H;
    const [top, face, end] = TONES[seed % TONES.length];
    const a = i0 + 0.012;
    const b = i1 - 0.012;
    const long = [pt(a, 0, z0), pt(b, 0, z0), pt(b, 0, z1), pt(a, 0, z1)];
    const head = [pt(a, 0, z0), pt(a, 1, z0), pt(a, 1, z1), pt(a, 0, z1)];
    const lid = [pt(a, 0, z1), pt(b, 0, z1), pt(b, 1, z1), pt(a, 1, z1)];
    return `<polygon points="${P(head)}" fill="${end}"/><polygon points="${P(long)}" fill="${face}"/><polygon points="${P(lid)}" fill="${top}"/>`
      + `<path d="M${r2(lid[0][0])},${r2(lid[0][1])}L${r2(lid[1][0])},${r2(lid[1][1])}" stroke="#e6d6b0" stroke-width=".1" opacity=".75"/>`
      + speck(seed * 131 + 977, [long[3], long[2], long[0]], 9) + speck(seed * 53 + 311, [lid[0], lid[1], lid[3]], 7);
  };
  // Stałe dwie warstwy: druga cofnięta o pół cegły, koniec schodkowy jak przy prawdziwym murowaniu.
  const wallSvg = () => {
    let s = `<polygon points="${P([pt(-0.2, -0.5, 0), pt(4.2, -0.5, 0), pt(4.2, 1.1, 0), pt(-0.2, 1.1, 0)])}" fill="#1e1408" opacity=".24"/>`;
    for (let i = 3; i >= 0; i--) s += brick(i, i + 1, 0, i + 2);
    for (let i = 3; i >= 0; i--) s += brick(i + 0.5, Math.min(4, i + 1.5), 1, i + 4);
    return s;
  };
  // Kopczyk zaprawy na początku drugiej warstwy, tuż przed wierzchnimi cegłami.
  const HEAP = pt(0.75, 0.5, H * 2);
  const heapSvg = () => `<path d="M${r2(HEAP[0] - 2)},${r2(HEAP[1] + 0.3)}q.5,-1.5 2,-1.6q1.5,.1 2.1,1.5q-1.9,.9 -4.1,.1Z" fill="#b9ad97" stroke="#6b5f4b" stroke-width=".1"/>`
    + `<path d="M${r2(HEAP[0] - 1.1)},${r2(HEAP[1] - 0.4)}q.8,-.7 1.5,-.2" fill="none" stroke="#e0d6c2" stroke-width=".14"/>`;
  // Kielnia: rękojeść od (-1.5, 0) do (1.2, 0), brzeszczot dalej w stronę +x. Wspólny rysunek dla dłoni i kopczyka.
  const trowelBody = '<path d="M1.1,0H1.9l.35,-.5" fill="none" stroke="#4a4038" stroke-width=".22"/>'
    + '<path d="M2.15,-.55L5.2,-.75L2.3,.25Z" fill="#8d8a80" stroke="#3b3730" stroke-width=".08"/>'
    + '<path d="M-1.55,-.26Q-1.7,0 -1.55,.26L1.15,.2V-.2Z" fill="#7a5230" stroke="#34210f" stroke-width=".08"/>';
  const REST = 55; // kąt kielni wbitej w kopczyk, ten sam co dłoni w chwili chwytu
  const GRIP = [HEAP[0] - 3.4, HEAP[1] - 3.6];
  const trowelRest = () => `<g transform="translate(${r2(GRIP[0])},${r2(GRIP[1])}) rotate(${REST})">${trowelBody}</g>`;
  // Cegła w dłoniach: leży poziomo przy handNa = -25, od bliższej dłoni ku dalszej.
  const heldSvg = '<g transform="rotate(25)"><polygon points="-.2,.6 5.2,.6 6.3,-.2 .9,-.2" fill="#c9ae84"/><rect x="-.2" y=".6" width="5.4" height="1.85" fill="#b19369"/>'
    + '<polygon points="5.2,.6 6.3,-.2 6.3,1.65 5.2,2.45" fill="#7d6444"/></g>';
  const stackSvg = (n) => {
    const box = (x, y, w, tone) => `<polygon points="${P([[x, y - 1.7], [x + w, y - 1.7], [x + w + 2, y - 2.7], [x + 2, y - 2.7]])}" fill="${TONES[tone][0]}"/>`
      + `<polygon points="${P([[x + w, y], [x + w + 2, y - 1], [x + w + 2, y - 2.7], [x + w, y - 1.7]])}" fill="${TONES[tone][2]}"/>`
      + `<rect x="${x}" y="${r2(y - 1.7)}" width="${w}" height="1.7" fill="${TONES[tone][1]}"/>`
      + speck(tone * 73 + n * 7 + 101, [[x, y - 1.7], [x + w, y - 1.7], [x, y]], 6);
    return box;
  };
  const stack = stackSvg(1);
  // Stosik leży przed stopami, bliżej widza: wierzch kończy się poniżej linii stóp, więc nie zasłania nóg na żadnym stanowisku.
  const stackBase = () => `<ellipse cx="11" cy="6.1" rx="7.5" ry="1.9" fill="#1e1408" opacity=".25"/>`
    + stack(7, 6.1, 5.4, 1) + stack(12.6, 6.1, 2.2, 2) + stack(7.4, 4.4, 5, 2);
  const stackTop = () => stack(7.6, 2.7, 5, 0);

  // ---------- punkty pracy ----------
  const TOP = (i) => { const p = pt(i + 0.5, 0.5, H * 3); return [p[0], p[1]]; };
  const B1 = TOP(1);
  const B2 = TOP(2);
  const PILE = [11.1, 1.3];
  const A = 1.4;
  const B = 3.6;
  const C = 10.6;
  const NEAR = [-3.2, -2.6]; // nadgarstek bliższej dłoni względem środka niesionej cegły
  const FAR = [2.2, -2.5];
  const onBrick = (c) => ({ handN: [c[0] + NEAR[0], c[1] + NEAR[1]], handF: [c[0] + FAR[0], c[1] + FAR[1]], handNa: -25, handFa: -25 });
  const feet = (x) => ({ footN: [x + 2.7, 0.3], footF: [x - 2.2, -0.5], footNa: 0, footFa: 0 });
  // Nadgarstek dla kielni: płasko na cegle (środek brzeszczotu w p) albo pionowo rękojeścią w dół (koniec rękojeści w p).
  const toRest = [GRIP[0] + 0.94, GRIP[1] - 0.66]; // nadgarstek przy kielni wbitej w kopczyk
  const blade = (p) => [p[0] - 2.9, p[1] - 1.8];
  const butt = (p) => [p[0] - 1.15, p[1] - 1.5];
  // Przy chwycie z kopczyka i przy rozgarnianiu dłoń stała pod kątem, który dawał kielni właściwe położenie, ale nadgarstek
  // był wtedy wygięty o 60–80°. Teraz dłoń jest obrócona o TD ku przedramieniu, kielnia o +TD w dłoni (anim trowelH), a
  // nadgarstek przesunięty tak, żeby punkt chwytu (PALM wzdłuż dłoni) został w miejscu: kielnia leży tam, gdzie leżała.
  const TD = 45;
  const PALM = 2.1;
  const rad = (d) => (d * Math.PI) / 180;
  const held = (W, a) => {
    const b = a - TD;
    const G = [W[0] - PALM * Math.sin(rad(a)), W[1] + PALM * Math.cos(rad(a))];
    return { handN: [r2(G[0] + PALM * Math.sin(rad(b))), r2(G[1] - PALM * Math.cos(rad(b)))], handNa: b };
  };
  const turns = []; // chwile obrotu kielni w dłoni: [t od, t do, obrót od, obrót do, krzywa]
  // Bark i łokieć w danej pozie (jak w solve() silnika), żeby stuknięcie obracało samo przedramię wokół łokcia.
  const SK = window.AT_RIG_PARTS?.bones;
  if (!SK?.shoulderN) return;
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
  const rotv = ([px, py], d) => [px * Math.cos(rad(d)) - py * Math.sin(rad(d)), px * Math.sin(rad(d)) + py * Math.cos(rad(d))];
  const shoulderN = (hip, lean) => { const s = rotv(SK.shoulderN, lean); return [hip[0] + SK.torsoAt[0] + s[0], hip[1] + SK.torsoAt[1] + s[1]]; };
  const elbowAt = (S, W) => {
    const v = sub(W, S); const d = Math.hypot(v[0], v[1]);
    const a = (SK.ua * SK.ua - SK.fa * SK.fa + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, SK.ua * SK.ua - a * a));
    return [S[0] + (a * v[0] - h * v[1]) / d, S[1] + (a * v[1] + h * v[0]) / d];
  };
  const TAP = 22; // zamach przedramienia przy stukaniu
  const TAP_A = -70; // kąt dłoni w górze zamachu: kielnia pochyla się lekko od twarzy

  const keys = [];
  let t = 0;
  const at = (dt, o) => { t = Math.round((t + dt) * 1000) / 1000; keys.push({ t, ...o }); };

  const hang = (x) => ({ handN: [x + 0.4, -19.2], handF: [x + 2.1, -19], handNa: 0, handFa: 0 });
  // Stojąca miednica na −19,2: silnik i tak podnosi ją łagodnie ku pełnemu wyprostowi (STAND_EASE w rig.js), a przy
  // dawnym −19,5 bliższa stopa wisiała wtedy 0,25 u nad ziemią.
  const relaxed = (x) => ({ ...feet(x), hip: [x - 0.2, -19.2], lean: 4, head: 8, ...hang(x - 0.2) });
  keys.push({ t: 0, ...relaxed(A), hide: ['brickH', 'b1', 'b2', 'mud1', 'mud2', 'trowelH'], show: ['trowelR'] });

  // Jedna cegła: x stanowisko, c środek cegły na murku, b rekwizyt cegły, m rekwizyt zaprawy.
  // tap: poza tułowia na czas stukania (druga cegła leży wyżej i dalej, więc tułów pochyla się mniej). put: przesunięcie
  // miednicy przy kładzeniu cegły; przy drugiej, wyższej i dalszej, dawniej sięgał z tej samej pozy co przy pierwszej
  // i oba nadgarstki wyginały się o 56–60°.
  const lay = (x, c, b, m, tap, put = [0, 0]) => {
    const pick = [PILE[0] - 0.1, PILE[1] - 1.5];
    // przysiad: ciężar w piętach, kolana idą do przodu, plecy pochylone
    at(0.32, { hip: [x - 0.9, -17.2], lean: 16, head: 16, handN: [x + 1.4, -17.6], handF: [x + 3.2, -17.2], ease: 'inout' });
    at(0.55, { hip: [PILE[0] - 10.4, -6.5], lean: 72, head: -20, ...onBrick(pick), ease: 'out' });
    // chwyt, cegła odchodzi ze stosika
    at(0.16, { hip: [PILE[0] - 10.4, -6.9], show: ['brickH'] });
    at(0.5, { hip: [x - 0.9, -18.2], lean: 12, head: 2, ...onBrick([x + 6.4, -17.8]), ease: 'inout' });
    // obrót ku murkowi: dalsza stopa cofa się w głąb, potem bliższa, biodro za nimi
    at(0.24, { hip: [x - 0.4, -18.7], lean: 10, head: -6, footF: [x - 1.4, -2.1], footFa: 10, ease: 'inout' });
    at(0.22, { hip: [x - 0.1, -18.7], footF: [x - 1.5, -1.2], footFa: 0 });
    // kładzie cegłę, z ugięciem kolan
    at(0.5, { hip: [x - 1.6 + put[0], -14.8 + put[1]], lean: 38, head: 12, ...onBrick([c[0], c[1] - 1.6]), ease: 'inout' });
    at(0.2, { hip: [x - 1.6 + put[0], -14.5 + put[1]], lean: 39, ...onBrick([c[0], c[1] - 1.2]), show: [b], hide: ['brickH'] });
    // odciąga dłonie, sięga po kielnię
    at(0.3, { hip: [x - 1.6, -13.2], lean: 45, head: 8, ...held(toRest, REST), handF: [x + 5.2, -11.2], handFa: -40, ease: 'inout' });
    at(0.12, { show: ['trowelH'], hide: ['trowelR'] });
    // rozgarnia zaprawę: dwa pociągnięcia po wierzchu cegły
    at(0.34, { hip: [x - 1.6, -13.8], lean: 42, ...held(blade([c[0] - 1.9, c[1] - 0.1]), 12), head: 14, ease: 'inout' });
    at(0.3, { ...held(blade([c[0] + 1.5, c[1] - 0.2]), 8), show: [m], ease: 'inout' });
    at(0.26, { ...held(blade([c[0] - 1.2, c[1] - 0.1]), 14), ease: 'inout' });
    const t0 = t;
    // Stuka rękojeścią: samo przedramię obraca się wokół nieruchomego łokcia, o TAP stopni w górę i z powrotem, a dłoń
    // odchyla się lekko w przód (TAP_A), żeby brzeszczot nie szedł ku twarzy przy wyższej cegle. Dawniej nadgarstek szedł
    // pionowo o 2 u przy prawie prostej ręce, więc łokieć skakał między −70° a −16° pięć razy w pół sekundy i wyglądało to
    // na drganie. Tułów pochyla się bliżej cegły (tap), żeby łokieć przy uderzeniu był zgięty o 60–70°.
    const hitW = butt([c[0], c[1] - 0.2]);
    const E = elbowAt(shoulderN(tap.hip, tap.lean), hitW);
    const lift = (deg) => { const v = rotv(sub(hitW, E), -deg); return [r2(E[0] + v[0]), r2(E[1] + v[1])]; };
    at(0.3, { ...tap, handN: lift(TAP), handNa: TAP_A, ease: 'in' });
    turns.push([t0, t, TD, 0, 'inout']);
    for (let n = 0; n < 3; n++) {
      at(0.13, { handN: hitW, handNa: -90, ease: 'out' });
      at(0.09, { handN: lift(4), handNa: -93, ease: 'inout' });
      if (n < 2) at(0.27, { handN: lift(TAP), handNa: TAP_A, ease: 'in' });
    }
    const t1 = t;
    // odkłada kielnię na kopczyk
    at(0.34, { hip: [x - 1.6, -13.2], lean: 45, ...held(toRest, REST), ease: 'inout' });
    turns.push([t1, t, 0, TD, 'out']);
    at(0.1, { show: ['trowelR'], hide: ['trowelH'] });
    // sprawdza okiem: prostuje się, głowa nad cegłą, dłoń na udzie
    at(0.42, { hip: [x - 0.7, -18.4], lean: 20, head: 18, handN: [x + 2.2, -18.2], handNa: -10, handF: [x + 3.4, -19], handFa: -10, ease: 'inout' });
    at(0.36, { head: 12, lean: 22 });
  };
  // Krok z miejsca na miejsce: najpierw noga prowadząca, potem druga; pięta w górę, stopa przeniesiona, biodro nad podporą.
  const step = (x0, x1) => {
    const m = (x0 + x1) / 2;
    at(0.24, { hip: [m - 0.3, -19.5], lean: 8, head: 6, footN: [m + 2.9, -1.3], footNa: -14, ...hang(m - 0.3), ease: 'inout' });
    at(0.2, { hip: [x1 - 0.3, -19.2], footN: [x1 + 2.7, 0.3], footNa: 0, ...hang(x1 - 0.3) });
    at(0.24, { footF: [m - 1.8, -1.9], footFa: 12, ease: 'inout' });
    at(0.18, { footF: [x1 - 2.2, -0.5], footFa: 0, hip: [x1 - 0.2, -19.2], ...hang(x1 - 0.2) });
  };

  lay(A, B1, 'b1', 'mud1', { hip: [A - 1.0, -12.9], lean: 49 });
  step(A, B);
  lay(B, B2, 'b2', 'mud2', { hip: [B - 1.0, -13.4], lean: 46 }, [1.6, -1.8]);
  step(B, C);
  // Kuca przy murku i patrzy wzdłuż warstwy: ciało zasłania wierzchnie cegły, które wtedy znikają.
  at(0.5, { hip: [C - 1.4, -11.8], lean: 26, head: 6, handN: [C + 5.2, -12.6], handNa: -30, handF: [C + 5.6, -12], handFa: -30, ease: 'inout' });
  at(0.4, { head: 2, hide: ['b1', 'b2', 'mud1', 'mud2'] });
  at(0.48, { hip: [C - 0.3, -19.2], lean: 6, head: 6, ...hang(C - 0.3), ease: 'inout' });
  // Cofa się dwa kroki, nie odwracając wzroku od roboty.
  step(C, (C + A) / 2 + 0.1);
  step((C + A) / 2 + 0.1, A);
  at(0.1, relaxed(A));

  // Czasy powyżej są w tempie roboczym; całą pętlę sprowadzamy do 16,4 s (dawniej 15,6 s, wolniejsze stukanie dodało
  // 0,9 s czasu roboczego, a reszta ruchu ma zostać w tym samym tempie).
  const DUR = 16.4;
  const tEnd = t;
  for (const k of keys) k.t = Math.round((k.t / tEnd) * DUR * 1000) / 1000;
  // Obrót kielni w dłoni: te same krzywe co ruch dłoni między kluczami (próbki co ćwierć odcinka), poza tym TD.
  const CURVE = { inout: (f) => f * f * (3 - 2 * f), out: (f) => 1 - (1 - f) * (1 - f) };
  const pc = (v) => `${r2((v / tEnd) * 100)}%`;
  const trowelAnim = { '0%': `rotate(${TD}deg)` };
  for (const [a, b, ra, rb, e] of turns) {
    for (const f of [0, 0.25, 0.5, 0.75, 1]) trowelAnim[pc(a + (b - a) * f)] = `rotate(${r2(ra + (rb - ra) * CURVE[e](f))}deg)`;
  }
  trowelAnim['100%'] = `rotate(${TD}deg)`;

  AtRig.clip('site-bricks', {
    act: 'site',
    v: 0,
    dur: DUR,
    props: {
      wall: { z: 'propsB', svg: wallSvg },
      trowelR: { z: 'propsB', svg: trowelRest },
      heap: { z: 'propsB', svg: heapSvg },
      b1: { z: 'propsB', svg: () => brick(1, 2, 2, 1) },
      mud1: { z: 'propsB', svg: () => `<ellipse cx="${r2(B1[0])}" cy="${r2(B1[1])}" rx="1.8" ry=".62" fill="#b9ad97" opacity=".92"/>` },
      b2: { z: 'propsB', svg: () => brick(2, 3, 2, 3) },
      mud2: { z: 'propsB', svg: () => `<ellipse cx="${r2(B2[0])}" cy="${r2(B2[1])}" rx="1.8" ry=".62" fill="#b9ad97" opacity=".92"/>` },
      stack: { z: 'propsF', svg: stackBase },
      stackTop: { z: 'propsF', svg: stackTop },
      brickH: { slot: 'toolN', svg: heldSvg },
      trowelH: { slot: 'toolN', front: true, svg: trowelBody, anim: trowelAnim },
    },
    keys,
  });
})();
