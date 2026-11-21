'use strict';
// Antyk, lalka: rejs łodzią (act-sail, strój rower). Spartanin siedzi na ławce twarzą ku rufie (łódź płynie dziobem, czyli
// zdobioną stewą, w +x postaci), stopy zaparte o podnóżek, i ciągnie jedno wiosło na dulce w bliższej burcie obiema
// rękami. Trzy pociągnięcia różnej długości (1,25 + 1,10 + 1,40 s): wychylenie z prostymi rękami, pióro wchodzi do wody,
// ciąg nogami (miednica odjeżdża na ławce), potem plecami, na końcu rękami do piersi; docisk uchwytu w dół wyjmuje pióro,
// powrót z piórem płasko nad wodą. W trzecim pociągnięciu wioślarz zerka przez ramię na kurs (dziób jest za jego plecami).
// Wiosło liczone jest z uchwytu i dulki w każdej klatce, więc przechodzi przez dulkę, a dłonie nie schodzą z drzewca.
// Łódź z wioślarzem, wiosłem i tarczą przechyla się razem (jedna krzywa kołysania na wszystkich warstwach figury).
// Układy: klucze kości są w układzie wioślarza (ciało odbija owijka .ak-mirror, rig.css: +x = ku rufie); rekwizyty
// (propsB/propsF) i łódź z art.js są w układzie figury, więc x rekwizytu = −x wioślarza.
// Pomocnik (peltast, skala 1,25) dostaje łódź powiększoną 1,16 (= 1,45/1,25), żeby wszystkie łodzie na mapie były
// równe: jego klip liczy burtę, ławkę, dulkę i dźwignię wiosła w tej skali.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  const K = window.KISRig;
  if (!R?.clip || !K?.ik2) return;

  const B = R.bones;
  const PALM = B.grip || [0, 1.1];
  const STROKES = [1.25, 1.1, 1.4]; // trzy pociągnięcia różnej długości, żeby pętla nie stukała jak metronom
  const AMP = [1, 1.06, 0.95]; // drugie mocniejsze, trzecie lżejsze (wioślarz się ogląda)
  const STEP = 0.05;
  const BK_HELPER = Math.round((1.45 / 1.25) * 1000) / 1000; // 1,16
  const RAD = Math.PI / 180;
  const rnd = (v) => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? 0 : r; };
  const smooth = (f) => f * f * (3 - 2 * f);
  const clamp01 = (f) => Math.max(0, Math.min(1, f));

  // Przebieg wartości w fazie pociągnięcia u (0…1): punkty [u, wartość], wygładzone między sobą.
  const curve = (pts) => (u) => {
    let i = 0;
    while (i < pts.length - 2 && pts[i + 1][0] <= u) i += 1;
    const [a, va] = pts[i];
    const [b, vb] = pts[i + 1];
    return va + (vb - va) * smooth(clamp01((u - a) / (b - a)));
  };
  // Uchwyt względem dulki (u postaci): hx wzdłuż łodzi (+ ku rufie: chwyt +6,0, koniec ciągu −4,4), hy w górę (ciąg −6,8
  // trzyma pióro w wodzie, powrót −4,6 dociska uchwyt i unosi pióro nad wodę).
  const HX = curve([[0, 6.0], [0.05, 6.0], [0.4, -4.4], [0.47, -4.4], [0.66, 0.6], [0.88, 5.7], [1, 6.0]]);
  const HY = curve([[0, -4.6], [0.05, -6.8], [0.42, -6.9], [0.5, -4.6], [0.92, -4.5], [1, -4.6]]);
  // Pochylenie (miednica + tułów): plecy ruszają po nogach i kończą przed rękami, wracają za rękami.
  const LEAN = curve([[0, 28], [0.08, 27], [0.34, -12], [0.45, -11], [0.57, -4], [0.72, 12], [0.9, 26], [1, 28]]);
  // Miednica na ławce: nogi pchają pierwsze, ciało odjeżdża o ułamek ku dziobowi (−x wioślarza) i wraca w powrocie.
  const SLIDE = curve([[0, 0], [0.06, 0], [0.24, -0.8], [0.46, -0.9], [0.9, -0.1], [1, 0]]);
  // Pióro: na sztorc w wodzie, płasko nad wodą (skala w poprzek drzewca).
  const FEATHER = curve([[0, 0.9], [0.05, 1], [0.44, 1], [0.54, 0.35], [0.88, 0.35], [1, 0.9]]);
  // Piana przy piórze w ciągu.
  const FOAM = curve([[0, 0], [0.06, 0.25], [0.14, 1], [0.4, 1], [0.5, 0], [1, 0]]);
  // Wir po wyjęciu pióra: rośnie i zostaje za łodzią (ku rufie), znika przed kolejnym wyjęciem.
  const SWIRL = curve([[0, 0.9], [0.3, 1.15], [0.42, 0], [0.47, 0], [0.52, 0.45], [1, 0.9]]);
  // Kołysanie łodzi z wioślarzem: dziób w górę w ciągu (+0,6°), w dół w powrocie (−0,9°), unoszenie ±0,25 u.
  const PITCH = curve([[0, -0.3], [0.12, 0.6], [0.4, 0.4], [0.62, -0.9], [1, -0.3]]);
  const HEAVE = curve([[0, 0.1], [0.25, -0.25], [0.6, 0.25], [1, 0.1]]);

  const DUR = rnd(STROKES.reduce((s, v) => s + v, 0)); // 3,75 s
  function phase(t) {
    let at = 0;
    for (let i = 0; i < STROKES.length; i++) {
      if (t < at + STROKES[i] - 1e-9 || i === STROKES.length - 1) return { i, u: clamp01((t - at) / STROKES[i]) };
      at += STROKES[i];
    }
    return { i: 0, u: 0 };
  }

  // Nadgarstek bez łamania (jak Ateny easeWrist): pięść obejmuje drzewce w tym samym punkcie, kąt dłoni idzie za
  // przedramieniem tak, by zgięcie w nadgarstku nie przekraczało 45°.
  const WRIST_MAX = 45;
  const wrapA = (a) => a - 360 * Math.round(a / 360);
  const wristAt = (g, a) => [g[0] + Math.sin(a * RAD) * PALM[1], g[1] - Math.cos(a * RAD) * PALM[1]];
  function easeWrist(hip, hipa, torsoA, side, g, a) {
    const wo = K.rotv(B.torsoAt, hipa);
    const so = K.rotv(side === 'N' ? B.shoulderN : B.shoulderF, torsoA);
    const sh = [hip[0] + wo[0] + so[0], hip[1] + wo[1] + so[1]];
    for (let k = 0; k < 8; k++) {
      const { th2 } = K.ik2(sh, wristAt(g, a), B.ua, B.fa, -1);
      const rel = wrapA(a - th2);
      if (Math.abs(rel) <= WRIST_MAX + 0.5) break;
      a = th2 + Math.sign(rel) * WRIST_MAX;
    }
    return { w: wristAt(g, a), a };
  }

  // ---------- rysunki rekwizytów (układ figury, u) ----------
  const IN = 7; // rysowana długość części wewnętrznej (uchwyt → dulka); skala X dopasowuje ją do klatki
  const WOOD = '#8f6a42';
  const INK = '#3e2a16';
  // Część wewnętrzna: od dulki (0,0) do uchwytu w −x; rączka zgrubiała, za ciałem (dłonie rysują się na niej).
  const oarIn = `<path d="M${-IN - 0.9},-.46 Q${-IN - 1.3},0 ${-IN - 0.9},.46 L${-IN + 1.6},.4 L0,.32 L0,-.32 L${-IN + 1.6},-.4 Z" fill="${WOOD}" stroke="${INK}" stroke-width=".18" stroke-linejoin="round"/>`
    + `<path d="M${-IN - 0.6},-.16 L-.4,-.12" stroke="rgba(255,236,200,.38)" stroke-width=".14"/>`;
  // Część zewnętrzna: drzewce od dulki do pióra (+x), nad burtą.
  const oarOut = (r) => {
    const L = IN * r;
    return `<path d="M0,-.32 L${rnd(L - 2.6)},-.26 L${rnd(L - 2.6)},.26 L0,.32 Z" fill="${WOOD}" stroke="${INK}" stroke-width=".18"/>`
      + `<path d="M.3,-.12 L${rnd(L - 2.8)},-.1" stroke="rgba(255,236,200,.38)" stroke-width=".14"/>`;
  };
  // Pióro: szerokie, na końcu drzewca; skala Y = ustawienie pióra (1 na sztorc, 0,35 płasko).
  const blade = (r) => {
    const L = IN * r;
    const a = rnd(L - 2.8);
    return `<path d="M${a},-.3 L${rnd(L - 1.2)},-1.05 L${rnd(L + 2.2)},-1.2 Q${rnd(L + 3.3)},0 ${rnd(L + 2.2)},1.2 L${rnd(L - 1.2)},1.05 L${a},.3 Z" fill="#a07c4e" stroke="${INK}" stroke-width=".2" stroke-linejoin="round"/>`
      + `<path d="M${rnd(L - 1.4)},0 L${rnd(L + 2.6)},0" stroke="rgba(60,40,20,.42)" stroke-width=".22"/>`;
  };
  // Dulka: kołek w burcie z rzemiennym uchem (tropos), w którym chodzi drzewce.
  const thole = '<path d="M-.5,1 L-.4,-1.4 L.4,-1.4 L.5,1 Z" fill="#5a3b1c" stroke="#2e1d0d" stroke-width=".16"/>'
    + '<path d="M-.95,-.6 C-.4,.3 .6,.3 1.05,-.6" fill="none" stroke="#6b4a26" stroke-width=".5" stroke-linecap="round"/>';
  const foamSvg = '<ellipse cx="0" cy="0" rx="4.6" ry="1.2" fill="rgba(240,250,252,.3)"/><ellipse cx="-.8" cy=".15" rx="2.6" ry=".6" fill="rgba(255,255,255,.5)"/>'
    + '<circle cx="2.4" cy="-.7" r=".35" fill="rgba(255,255,255,.55)"/><circle cx="-2.6" cy="-.5" r=".28" fill="rgba(255,255,255,.5)"/>';
  // Krople z pióra po wyjęciu z wody: spadają i znikają.
  const dripSvg = '<circle cx="0" cy="0" r=".32" fill="rgba(235,248,255,.8)"/><circle cx="-.7" cy="1.1" r=".24" fill="rgba(235,248,255,.7)"/><circle cx=".5" cy="2" r=".2" fill="rgba(235,248,255,.6)"/>';
  const swirlSvg = '<ellipse cx="0" cy="0" rx="3.4" ry=".95" fill="none" stroke="rgba(245,252,255,.42)" stroke-width=".3"/>'
    + '<ellipse cx=".5" cy=".05" rx="1.6" ry=".42" fill="none" stroke="rgba(245,252,255,.35)" stroke-width=".24"/>';
  // Aspis drużyny zawieszona na zewnętrznej burcie (wioślarz nie nosi jej na plecach): obręcz z brązu, lico drużyny,
  // połysk kopuły, maczuga Heraklesa (episema, bez liter). Leży płasko na burcie, więc w widoku z boku jest lekko spłaszczona.
  const aspisHung = (c) => {
    const t = c.team || '#a3241f';
    const light = c.light;
    return '<path d="M0,-4.4 L0,-3.4" stroke="#4a2e14" stroke-width=".5" stroke-linecap="round"/>'
      + `<ellipse cx="0" cy="0" rx="4.1" ry="3.7" fill="${t}" class="wrm" stroke="url(#w-rim)" stroke-width="1"/>`
      + `<ellipse cx="0" cy="0" rx="4.6" ry="4.2" fill="none" stroke="${light ? '#2a1a08' : '#3a2410'}" stroke-width=".3"/>`
      + `<ellipse class="wdm" cx="0" cy="0" rx="3.55" ry="3.2" fill="url(#w-dm)" stroke="${light ? 'rgba(30,10,2,.8)' : 'rgba(40,14,4,.45)'}" stroke-width=".3"/>`
      + (R.kit?.episema ? R.kit.episema(0, 0, 0.55, 0.52) : '');
  };

  // Malowana łódź (props.js, img/prop-boat: smołowane klepki, oko na dziobie, taran z brązu; dziób w +x figury): cały
  // obraz z wnętrzem i dalszą burtą za wioślarzem (propsB), sama bliższa burta pod linią nadburcia przed nim (propsF,
  // prop-boatFront). Nadburcie w środku łodzi na y −7 (jak art.js), dulka siedzi na nim. Rysunek łodzi z art.js
  // (.boatb/.boatf) chowa wtedy reguła niżej. Aspis na burcie też malowana (lico drużyny z lambdą).
  const PK = R.kit || {};
  const PNT = !!PK.painted?.();
  const BOAT = [-23.3, -17.9, 48, 17.34];
  const boatB = () => '<ellipse cx="0" cy=".7" rx="27" ry="3.2" fill="rgba(235,247,252,.32)"/>' + PK.pimg('boat', BOAT);
  const boatF = () => PK.pimg('boatFront', BOAT);
  const aspisHungP = (c) => '<path d="M0,-4.4 L0,-3.4" stroke="#4a2e14" stroke-width=".5" stroke-linecap="round"/>' + PK.pimg(c?.tier === 'royal' ? 'aspisFaceR' : 'aspisFace', [-3.9, -3.75, 7.8, 7.5], c);

  // bk: skala łodzi w jednostkach postaci (1 hoplita, 1,16 peltast).
  function build(bk) {
    const P = [3.2 * bk, -7.6 * bk]; // dulka w układzie wioślarza (+x ku rufie)
    const SEAT = [-0.5 * bk, -8.0 * bk]; // miednica na ławce tuż nad burtą (−7): uda widać, golenie zasłania przód łodzi
    const FOOTN = [8.4 * bk, -2.0 * bk]; // stopy zaparte o podnóżek, palce w górę
    const FOOTF = [7.8 * bk, -2.2 * bk];
    const RATIO = 1.8 * bk; // dźwignia w rzucie: pióro w wodzie (y ≥ 3,8) w ciągu, nad wodą (y ≤ 1,5) w powrocie
    const keys = [];
    const contacts = [];
    const aIn = {};
    const aOut = {};
    const aBlade = {};
    const aFoam = {};
    const aSwirl = {};
    const aDrip = {};
    const rock = {};
    let exit = null; // miejsce wyjęcia pióra (wir zostaje w wodzie)
    const n = Math.round(DUR / STEP);
    // Wir ostatniego pociągnięcia trwa przez początek pętli: punkt wyjęcia z poprzedniej pętli.
    {
      const u = 0.47;
      const hx = HX(u) * AMP[2];
      exit = [-P[0] + RATIO * hx, P[1] - RATIO * HY(u)];
    }
    for (let k = 0; k <= n; k++) {
      const t = k === n ? DUR : rnd(k * STEP);
      const { i, u } = phase(t === DUR ? 0 : t);
      const amp = AMP[i];
      const hx = HX(u) * amp;
      const hy = HY(u);
      const H = [P[0] + hx, P[1] + hy]; // koniec uchwytu: bliższa dłoń
      const L = Math.hypot(hx, hy);
      const f = Math.max(0.45, 1 - 1.6 / L);
      const G = [P[0] + hx * f, P[1] + hy * f]; // dalsza dłoń 1,6 u bliżej dulki
      const a = -Math.atan2(hy, hx) / RAD - 90; // dłoń w poprzek drzewca
      const handA = Math.max(-150, Math.min(-20, a * 0.4 - 62));
      const lean = LEAN(u) * amp;
      const hipa = rnd(lean * 0.3);
      const torso = rnd(lean * 0.7);
      const hip = [rnd(SEAT[0] + SLIDE(u) * amp), rnd(SEAT[1])];
      const gN = easeWrist(hip, hipa, hipa + torso, 'N', H, handA);
      const gF = easeWrist(hip, hipa, hipa + torso, 'F', G, handA);
      // Zerknięcie przez ramię na kurs w powrocie trzeciego pociągnięcia (głowa w tył i w górę).
      const look = i === 2 ? smooth(clamp01((u - 0.55) / 0.12)) * smooth(clamp01((0.95 - u) / 0.12)) : 0;
      keys.push({
        t,
        hip,
        hipa,
        lean: torso,
        head: rnd(-lean * 0.7 + 3 - look * 18),
        handN: gN.w.map(rnd),
        handF: gF.w.map(rnd),
        handNa: rnd(gN.a),
        handFa: rnd(gF.a),
        footN: FOOTN.map(rnd),
        footF: FOOTF.map(rnd),
        footNa: -20,
        footFa: -20,
        ease: 'linear',
      });
      if (k % 5 === 0) {
        contacts.push({ t, hand: 'N', target: H.map(rnd), tol: 0.3, note: 'uchwyt wiosła' });
        contacts.push({ t, hand: 'F', target: G.map(rnd), tol: 0.3, note: 'drzewce' });
      }
      // Układ figury: x = −x wioślarza. Wiosło: dulka Pf, uchwyt Pf + (−hx, hy), pióro Pf + RATIO·(hx, −hy).
      const Pf = [-P[0], P[1]];
      const ang = (Math.atan2(-hy, hx) * 180) / Math.PI; // kierunek dulka → pióro
      const s = L / IN;
      const pct = `${rnd((t / DUR) * 100)}%`;
      const base = `translate(${rnd(Pf[0])}px,${rnd(Pf[1])}px) rotate(${rnd(ang)}deg)`;
      aIn[pct] = `${base} scaleX(${rnd(s)})`;
      aOut[pct] = `${base} scaleX(${rnd(s)})`;
      aBlade[pct] = `${base} scale(${rnd(s)},${rnd(FEATHER(u))})`;
      const Bf = [Pf[0] + RATIO * hx, Pf[1] - RATIO * hy];
      const fm = FOAM(u) * amp;
      aFoam[pct] = `translate(${rnd(Bf[0] * 0.95 + Pf[0] * 0.05)}px,${rnd(Bf[1] + 0.4 * bk)}px) scale(${rnd(Math.max(0.01, fm) * bk)})`;
      if (u >= 0.44 && u < 0.5) exit = [Bf[0], Bf[1]];
      const sw = SWIRL(u);
      const drift = u >= 0.47 ? (u - 0.47) : u + 0.53; // wir zostaje za łodzią (ku rufie, −x figury)
      aSwirl[pct] = `translate(${rnd(exit[0] - drift * 5 * bk)}px,${rnd(Math.max(exit[1], 3.6 * bk) + 0.3)}px) scale(${rnd(Math.max(0.01, sw) * bk)})`;
      // Krople: od wyjęcia (u 0,46) przez pół powrotu spadają spod końca pióra.
      const dk = clamp01((u - 0.46) / 0.2);
      const tipF = Pf[0] + (RATIO * hx * (IN * RATIO + 2.6)) / (IN * RATIO);
      const tipY = Pf[1] - (RATIO * hy * (IN * RATIO + 2.6)) / (IN * RATIO);
      const on = u >= 0.46 && u < 0.66 ? 1 - dk * dk : 0.01;
      aDrip[pct] = `translate(${rnd(tipF)}px,${rnd(tipY + 0.4 + dk * 2.4 * bk)}px) scale(${rnd(Math.max(0.01, on) * bk)})`;
      rock[pct] = `translateY(${rnd(HEAVE(u) * amp * bk)}px) rotate(${rnd(-PITCH(u) * amp)}deg)`;
    }
    const props = {
      ...(PNT ? { boatB: { at: [0, 0], z: 'propsB', scale: bk, svg: boatB }, boatF: { at: [0, 0], z: 'propsF', scale: bk, svg: boatF } } : {}),
      // malowana łódź ma niższą burtę niż art.js: tarcza wisi wyżej, cała na kadłubie
      aspisHung: { at: [-12.5 * bk, (PNT ? -4.9 : -3.4) * bk], z: 'propsF', scale: bk, svg: PNT ? aspisHungP : aspisHung },
      oarIn: { z: 'propsB', svg: oarIn, anim: aIn },
      swirl: { z: 'propsF', svg: swirlSvg, anim: aSwirl },
      tholePin: { at: [-P[0], P[1]], z: 'propsF', scale: bk, svg: thole },
      oarOut: { z: 'propsF', svg: oarOut(RATIO), anim: aOut },
      blade: { z: 'propsF', svg: blade(RATIO), anim: aBlade },
      foam: { z: 'propsF', svg: foamSvg, anim: aFoam },
      drip: { z: 'propsF', svg: dripSvg, anim: aDrip },
    };
    return { keys, props, rock, contacts };
  }

  const hero = build(1);
  const helper = build(BK_HELPER);
  const note = 'wiosło przez dulkę w każdej klatce; dłonie na drzewcu (≤ 0,3 u od linii wiosła)';
  R.clip('sail', { act: 'sail', dur: DUR, set: 'rower', keys: hero.keys, props: hero.props, contacts: hero.contacts, note, selector: '.w.hero.act-sail .ak-rig' });
  R.clip('sail-pom', { act: 'sail', dur: DUR, set: 'rower', keys: helper.keys, props: helper.props, contacts: helper.contacts, note, selector: '.w.peltast.act-sail .ak-rig' });

  // Kołysanie: ta sama krzywa na łodzi (art.js .boatb/.boatf), rekwizytach i ciele (.ak-mirror — z odbiciem w klatkach,
  // bo animacja zastępuje statyczne scaleX(−1) z rig.css). Obrót wokół (0; 2) — środka kadłuba na wodzie. Łódź
  // pomocnika dostaje powiększenie 1,16. Bez ruchu (prefers-reduced-motion) zostają statyczne reguły: łódź bez
  // przechyłu, ciało odbite przez rig.css.
  const fr = (rock, tail) => Object.entries(rock).map(([q, tr]) => `${q}{transform:${tr}${tail}}`).join('');
  const sc = `scale(${BK_HELPER})`;
  const A = 'html[data-theme="antyk"] .w';
  const run = (nm) => `animation:${nm} var(--ak-t) linear var(--ak-d,0s) infinite`;
  // Poza statyczna (prefers-reduced-motion i chwila przed startem animacji): rekwizyty z własnymi klatkami dostają
  // przekształcenie klatki 0 %, czyli chwyt wiosła z piórem tuż nad wodą, a nie drzewce leżące poziomo w łodzi.
  const still = (clip, props, sel) => Object.entries(props).filter(([, q]) => q.anim)
    .map(([nm, q]) => `${A}${sel}.act-sail .ak-rig .ak-rp-${clip}-${nm}{transform:${q.anim['0%']}}`).join('');
  R.css(still('sail', hero.props, '.hero') + still('sail-pom', helper.props, '.peltast'));
  // Rekwizyty innych klipów (np. dory klipu idle z act '*', który pasuje do każdej czynności) nie mają co robić w łodzi.
  R.css(`${A}.act-sail .ak-rig .ak-rp:not([class*="ak-rp-sail"]){display:none}`);
  if (PNT) R.css(`${A}.act-sail .ak-rig>:is(.boatb,.boatf){display:none}`); // łódź malowana w rekwizytach klipu
  R.css(`${A}.act-sail .ak-rig>:is(.boatb,.boatf,.propsB,.propsF,.ak-mirror){transform-box:view-box;transform-origin:0 2px}`
    + `${A}.peltast.act-sail .ak-rig>:is(.boatb,.boatf){transform:${sc}}`
    + '@media (prefers-reduced-motion: no-preference){'
    + `@keyframes ak-sail-rock{${fr(hero.rock, '')}}`
    + `@keyframes ak-sail-rockm{${fr(hero.rock, ' scaleX(-1)')}}`
    + `@keyframes ak-sail-pom-rock{${fr(helper.rock, '')}}`
    + `@keyframes ak-sail-pom-rockb{${fr(helper.rock, ` ${sc}`)}}`
    + `@keyframes ak-sail-pom-rockm{${fr(helper.rock, ' scaleX(-1)')}}`
    + `${A}.hero.act-sail .ak-rig>:is(.boatb,.boatf,.propsB,.propsF){${run('ak-sail-rock')}}`
    + `${A}.hero.act-sail .ak-rig>.ak-mirror{${run('ak-sail-rockm')}}`
    + `${A}.peltast.act-sail .ak-rig>:is(.propsB,.propsF){${run('ak-sail-pom-rock')}}`
    + `${A}.peltast.act-sail .ak-rig>:is(.boatb,.boatf){${run('ak-sail-pom-rockb')}}`
    + `${A}.peltast.act-sail .ak-rig>.ak-mirror{${run('ak-sail-pom-rockm')}}`
    + '}');
})();
