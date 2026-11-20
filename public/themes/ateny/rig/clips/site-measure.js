'use strict';
// Budowa, warianty 2 i 3. Wariant 2: mierniczy przy świeżym murze z prętem kanon i pionem na sznurku. Wariant 3: robotnik
// przesuwa blok dźwignią; dłonie są liczone z położenia dźwigni, więc trzymają ją dokładnie w każdej klatce.
(() => {
  if (!window.AtRig || typeof window.AtRig.clip !== 'function') return;
  const r2 = (v) => Math.round(v * 100) / 100;
  const rad = (d) => (d * Math.PI) / 180;
  const pick = (seed) => {
    let s = seed;
    return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  };

  // ---------- wspólne: kamień ciosany ----------
  const TONES = ['#cfc6b2', '#d8d0bd', '#c6bca7', '#ded7c6', '#bfb49e'];
  const ashlar = (x, y, w, h, rnd) => {
    const c = TONES[Math.floor(rnd() * TONES.length)];
    let s = `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" fill="${c}" stroke="#6b604e" stroke-width=".14"/>`;
    s += `<path d="M${r2(x + 0.12)},${r2(y + 0.14)} H${r2(x + w - 0.12)}" stroke="#f1ebdd" stroke-width=".16" opacity=".8"/>`;
    s += `<path d="M${r2(x + 0.12)},${r2(y + h - 0.12)} H${r2(x + w - 0.12)} M${r2(x + w - 0.12)},${r2(y + 0.2)} V${r2(y + h - 0.12)}" stroke="#7d7360" stroke-width=".16" opacity=".55" fill="none"/>`;
    for (let i = 0; i < 9; i++) {
      const px = x + 0.4 + rnd() * (w - 0.9);
      const py = y + 0.4 + rnd() * (h - 0.9);
      s += `<path d="M${r2(px)},${r2(py)} l${r2(0.2 + rnd() * 0.5)},${r2(0.15 + rnd() * 0.35)}" stroke="${i % 2 ? '#8f8570' : '#f5efe2'}" stroke-width=".09" opacity=".5"/>`;
    }
    return s;
  };

  // ---------- wariant 2: mur z ciosów, wznoszony schodkowo ----------
  const WALL = { x0: 7.6, x1: 27, y0: -1.5, course: 4.9, top: 2.4, dx: 2.4 };
  const wallSvg = () => {
    const { x0, x1, y0, course, top, dx } = WALL;
    const rnd = pick(3313);
    const ends = [x1, x1, x1 - 2.5, x1 - 6, x1 - 11]; // prawy koniec warstwy: mur jeszcze rośnie
    let s = `<ellipse cx="${r2((x0 + x1) / 2 + 2)}" cy="-.7" rx="${r2((x1 - x0) / 2 + 4)}" ry="2.1" fill="#1e1408" opacity=".28"/>`;
    ends.forEach((end, row) => {
      const yT = y0 - course * (row + 1);
      const yB = yT + course;
      const above = ends[row + 1] ?? x0;
      // bok i widoczny wierzch warstwy
      s += `<polygon points="${r2(end)},${r2(yB)} ${r2(end + dx)},${r2(yB - top)} ${r2(end + dx)},${r2(yT - top)} ${r2(end)},${r2(yT)}" fill="#a79c86" stroke="#6b604e" stroke-width=".12"/>`;
      if (above < end) s += `<polygon points="${r2(above)},${r2(yT)} ${r2(end)},${r2(yT)} ${r2(end + dx)},${r2(yT - top)} ${r2(above + dx)},${r2(yT - top)}" fill="#ece6d7" stroke="#6b604e" stroke-width=".12"/>`;
      let x = x0;
      let w = (row % 2 ? 3.1 : 5.4) + rnd() * 0.9;
      while (x < end - 0.05) {
        const b = end - x < 7.2 ? end - x : w;
        s += ashlar(x, yT, b, course, rnd);
        x += b;
        w = 5.2 + rnd() * 1.6;
      }
    });
    return s;
  };

  // Pion: sznurek i brązowy ciężarek. Linia idzie w dół od palców, kołysze się wokół punktu chwytu.
  const plumbSvg = '<path d="M0,0 V15.4" stroke="#d9cfae" stroke-width=".2"/><path d="M-.46,15.4 H.46 L.72,16.1 L0,18.1 L-.72,16.1 Z" fill="#a4733a" stroke="#4a2e14" stroke-width=".12"/><path d="M-.22,15.7 L-.34,16.2 L0,17.3 Z" fill="#dcb46e" opacity=".8"/>';
  // Deska do notatek w lewej dłoni: stoi pionowo przy handFa = -68, a dłoń obejmuje jej dolny róg (palce leżą na desce).
  const boardSvg = '<g transform="rotate(68) translate(-.7,-4.9) scale(.74)"><rect x="0" y="-1.5" width="6.8" height="9.2" rx=".3" fill="#b78f5a" stroke="#4e3014" stroke-width=".16"/><path d="M.2,-1.3 L6.6,-1.3 M.5,1.2 H5.4 M.5,3 H4.3 M.5,4.7 H5" stroke="#5a3f22" stroke-width=".1" opacity=".5"/><path d="M.9,.1 H5.1 M.9,1.4 H4.4 M.9,2.7 H3.7" stroke="#17120d" stroke-width=".2" stroke-dasharray=".7 .24 1 .3" opacity=".8"/></g>';
  // Węgiel między palcami, grot idzie dalej wzdłuż osi dłoni.
  const coalSvg = '<path d="M0,.2 L.3,3" stroke="#16120e" stroke-width=".42" stroke-linecap="round"/>';
  // Pręt oparty o mur po odłożeniu: ta sama geometria co pręt w dłoni (pionowo, chwyt u góry).
  const ROD_X = 19.4;
  const rodRest = '<g transform="translate(0,-26.6)"><path d="M0,0 V26" stroke="#b58e57" stroke-width=".72" stroke-linecap="round"/><path d="M0,2 h.55 M0,4 h.55 M0,6 h.55 M0,8 h.55 M0,10 h.55 M0,12 h.55 M0,14 h.55 M0,16 h.55 M0,18 h.55 M0,20 h.55 M0,22 h.55 M0,24 h.55" stroke="#4a3018" stroke-width=".28"/></g>';

  // Dwa stanowiska pomiaru wzdłuż muru; ciężar idzie za dłonią, a stopy stoją, gdy nie robią kroku.
  // Tylna stopa na A stoi o 0,6 u bliżej niż dawniej (−3,4): silnik prostuje lekko zniżoną miednicę (STAND_EASE w rig.js),
  // a przy dawnym rozstawie stopa wisiała wtedy 0,1–0,23 u nad ziemią.
  const A = { hip: 0.7, N: 2.6, F: -2.8, rod: 10.2 };
  const B = { hip: 9.2, N: 11.7, F: 5.9, rod: ROD_X };
  // Pręt w pięści: dłoń idzie w linii przedramienia (ROD_A), a pręt jest obrócony w dłoni (ROD_ROT), żeby stał pionowo.
  // Dawniej dłoń stała pod kątem 25°, a nadgarstek był wygięty o 120°. Punkty handN niżej to położenie, w którym pręt
  // jest chwytany; rod() przesuwa nadgarstek tak, żeby środek pięści (grip, 2,1 u wzdłuż dłoni) został w tym miejscu.
  const ROD_A = -90;
  const ROD_ROT = 25 - ROD_A;
  const PALM = 2.1;
  const rod = ([x, y]) => [r2(x - PALM * Math.sin(rad(25)) - PALM * Math.sin(rad(-ROD_A))), r2(y + PALM * Math.cos(rad(25)) - PALM * Math.cos(rad(ROD_A)))];
  // Węgiel przy pisaniu na desce: dłoń blisko linii przedramienia (COAL_A), węgiel obrócony w niej (COAL_ROT), żeby pisał
  // pod tym samym kątem co dawniej przy dłoni −60° (nadgarstek był wtedy wygięty o 130°). coal() przesuwa nadgarstek tak,
  // żeby palce, a z nimi grot, zostały w tym samym miejscu. Przy −175° nadgarstek był jeszcze wygięty o 65–75° w drugą
  // stronę, bo przedramię przy desce idzie ukośnie w górę, a nie pionowo; przy −125° łokieć zginał się już o 150°.
  const COAL_WAS = -60;
  const COAL_A = -128;
  const COAL_ROT = COAL_WAS - COAL_A;
  const coal = ([x, y]) => [r2(x - PALM * Math.sin(rad(COAL_WAS)) + PALM * Math.sin(rad(COAL_A))), r2(y + PALM * Math.cos(rad(COAL_WAS)) - PALM * Math.cos(rad(COAL_A)))];
  const WX = 1.8; // deska z notatkami (i pisanie na niej) przesunięta w przód i w dół względem dawnego miejsca
  const WY = 2.2;
  const GRIP_Y = -27.6; // nadgarstek przy górnym końcu pręta, gdy pręt stoi na ziemi (dla dłoni pod kątem 25°)
  const UP = -2.4; // pręt uniesiony na czas kroku

  // Uniesiony pion: dłoń w górę w linii przedramienia (dawniej palcami w dół, nadgarstek wygięty o 165°). Sznurek obraca
  // się w dłoni o −PLUMB_UP (anim propsa plumb), więc wisi pionowo.
  const PLUMB_UP = -170;
  const STAND = -19.45;
  const PASS = -19.9; // biodro najwyżej, gdy noga podporowa mija pion
  const hang = (hx) => [hx + 1.9, -18.6]; // dalsza dłoń luźno przy udzie
  const measureKeys = [
    // Pręt stoi przy murze, oczy idą po nacięciach w dół i w górę.
    { t: 0, hip: [A.hip, STAND], lean: 5, head: 8, handN: rod([A.rod, GRIP_Y]), handNa: ROD_A, handF: hang(A.hip), handFa: -6, footN: [A.N, 0], footF: [A.F, 0], hide: ['plumb', 'board', 'coal', 'rodRest'] },
    { t: 0.7, hip: [A.hip + 0.3, STAND + 0.2], lean: 8, head: 26 },
    { t: 1.3, lean: 6, head: 10 },
    // Sięga do pasa po pion i unosi go tuż obok pręta, sznurek uspokaja się w ręce.
    { t: 1.5, hip: [A.hip + 0.2, STAND], handF: [3.2, -20.4], handFa: 0, show: ['plumb'] },
    { t: 2.15, lean: 4, head: 2, handF: [9.2, -32.8], handFa: PLUMB_UP, ease: 'out' },
    { t: 3.1, head: 22, lean: 7 },
    { t: 3.3, handF: [9.2, -32.8], handFa: PLUMB_UP },
    // Opuszcza pion łukiem przed sobą: dawniej dłoń szła prosto z góry przy barku w 0,25 s, łokieć składał się i prostował
    // o 40° na klatkę.
    { t: 3.48, handF: [9.2, -25.6], handFa: -80 },
    { t: 3.68, head: 8, lean: 5, handF: [3.4, -20.4], handFa: 0 },
    { t: 3.92, hide: ['plumb'], handF: hang(A.hip), handFa: -6 },
    // Unosi pręt i robi dwa kroki wzdłuż muru.
    { t: 4.0, handN: rod([A.rod - 0.4, GRIP_Y + UP]), hip: [A.hip + 0.1, STAND], head: 2 },
    { t: 4.36, footF: [0.9, -2.6], footFa: -22, hip: [A.hip + 2.4, PASS], handN: rod([A.rod + 1.8, GRIP_Y + UP]), handF: hang(A.hip + 2.4), ease: 'out' },
    { t: 4.72, footF: [B.F, 0], footFa: 0, hip: [A.hip + 4.0, STAND], handN: rod([A.rod + 3.8, GRIP_Y + UP]), handF: hang(A.hip + 4.0), ease: 'in' },
    { t: 5.08, footN: [7.2, -2.6], footNa: -22, hip: [B.hip - 2.0, PASS], handN: rod([B.rod - 2, GRIP_Y + UP]), handF: hang(B.hip - 2), ease: 'out' },
    { t: 5.44, footN: [B.N, 0], footNa: 0, hip: [B.hip, STAND], handN: rod([B.rod - 0.3, GRIP_Y + UP]), handF: hang(B.hip), ease: 'in' },
    // Stawia pręt przy murze, czyta nacięcie, kiwa głową.
    { t: 5.9, handN: rod([B.rod, GRIP_Y]), hip: [B.hip + 0.2, STAND + 0.2], lean: 7, head: 20 },
    { t: 6.4, head: 26, lean: 9 },
    { t: 6.65, head: 12 },
    { t: 6.9, head: 22 },
    // Zostawia pręt oparty o mur.
    { t: 7.15, head: 8, lean: 5, hide: ['rod'], show: ['rodRest'] },
    { t: 7.6, handN: [B.hip + 3.2, -21.2], handNa: -8, head: 16, show: ['coal'] },
    // Wyjmuje deskę, węgiel w palcach, pisze trzy krótkie linie. Deska stoi o WX, WY dalej przed piersią i niżej niż
    // dawniej, linie są krótsze: dawniej dłoń pisała tuż przy barku, łokieć składał się do −144° i przy każdej linii
    // skakał o 20°; teraz łokieć pracuje spokojnie między −80° a −110°.
    { t: 7.85, handF: [B.hip + 2.4 + WX, -21 + WY], handFa: -68, show: ['board'] },
    { t: 8.3, handF: [B.hip + 3.6 + WX, -23.4 + WY], handFa: -68, handN: coal([B.hip + 1.5 + WX, -30.0 + WY]), handNa: COAL_A, lean: 9, head: 30, ease: 'out' },
    { t: 8.54, handN: coal([B.hip + 3.1 + WX, -30.0 + WY]), ease: 'inout' },
    { t: 8.7, handN: coal([B.hip + 1.5 + WX, -29.0 + WY]) },
    { t: 8.94, handN: coal([B.hip + 3.0 + WX, -29.0 + WY]), ease: 'inout' },
    { t: 9.1, handN: coal([B.hip + 1.5 + WX, -28.1 + WY]) },
    { t: 9.32, handN: coal([B.hip + 2.7 + WX, -28.1 + WY]), ease: 'inout' },
    // Dłoń po pisaniu idzie za przedramieniem (dawniej −30°, nadgarstek wygięty o 65°).
    { t: 9.6, handN: [B.hip + 3.4, -24.6], handNa: -75, head: 18, hide: ['coal'] },
    // Odrywa wzrok, wyciąga rękę w górę ku budowli i ocenia, ile jeszcze do podniesienia.
    { t: 10.2, handN: [B.hip + 6.6, -37.4], handNa: -118, handF: [B.hip + 3.2 + WX * 0.6, -22.8 + WY * 0.6], lean: 0, head: -20, hip: [B.hip + 0.2, STAND], ease: 'out' },
    { t: 10.6, handN: [B.hip + 7.0, -36.8], head: -24 },
    { t: 10.95, handN: [B.hip + 6.6, -37.6], handNa: -112, head: -26 },
    { t: 11.25, handN: [B.hip + 6.8, -37.0], lean: 1 },
    // Chowa deskę, bierze pręt i cofa się dwa kroki, patrząc na mur.
    { t: 11.7, handN: rod([B.rod, GRIP_Y]), handNa: ROD_A, handF: [B.hip + 2.2, -20.6], handFa: -68, head: 6, lean: 6, hide: ['board'] },
    { t: 11.95, handF: hang(B.hip), handFa: -6, handN: rod([B.rod, GRIP_Y + UP]), show: ['rod'], hide: ['rodRest'] },
    { t: 12.32, footN: [7.2, -2.4], footNa: 18, hip: [B.hip - 2.0, PASS], handN: rod([B.rod - 2.4, GRIP_Y + UP]), handF: hang(B.hip - 2), head: -8, ease: 'out' },
    { t: 12.68, footN: [A.N, 0], footNa: 0, hip: [B.hip - 3.9, STAND], handN: rod([A.rod + 3.9, GRIP_Y + UP]), handF: hang(B.hip - 3.9), ease: 'in' },
    { t: 13.04, footF: [0.9, -2.4], footFa: 18, hip: [A.hip + 2.0, PASS], handN: rod([A.rod + 2, GRIP_Y + UP]), handF: hang(A.hip + 2), ease: 'out' },
    { t: 13.4, footF: [A.F, 0], footFa: 0, hip: [A.hip, STAND], handN: rod([A.rod, GRIP_Y + UP + 0.4]), handF: hang(A.hip), ease: 'in' },
    { t: 14, hip: [A.hip, STAND], lean: 5, head: 8, handN: rod([A.rod, GRIP_Y]), handNa: ROD_A, handF: hang(A.hip), handFa: -6, footN: [A.N, 0], footF: [A.F, 0] },
  ];

  // Sznurek pionu: obrót w dłoni przeciwny do jej kąta (pionowo przy dłoni w dół i w górze), po uniesieniu kołysze się.
  const pc = (t) => `${r2((t / 14) * 100)}%`;
  const up = -PLUMB_UP;
  const plumbAnim = {
    '0%': 'rotate(0deg)', [pc(1.5)]: 'rotate(0deg)', [pc(2.15)]: `rotate(${up}deg)`, [pc(2.25)]: `rotate(${up + 2.4}deg)`,
    [pc(2.5)]: `rotate(${up - 1.8}deg)`, [pc(2.8)]: `rotate(${up + 1.2}deg)`, [pc(3.1)]: `rotate(${up - 0.7}deg)`,
    [pc(3.3)]: `rotate(${up}deg)`, [pc(3.48)]: 'rotate(80deg)', [pc(3.68)]: 'rotate(0deg)', '100%': 'rotate(0deg)',
  };
  // Węgiel wzięty przy pasie trzyma się jak dawniej, obraca się w palcach, gdy dłoń idzie do deski (COAL_ROT).
  const coalAnim = { '0%': 'rotate(0deg)', [pc(7.85)]: 'rotate(0deg)', [pc(8.3)]: `rotate(${COAL_ROT}deg)`, [pc(9.28)]: `rotate(${COAL_ROT}deg)`, [pc(9.6)]: 'rotate(0deg)', '100%': 'rotate(0deg)' };
  window.AtRig.clip('site-measure', {
    act: 'site',
    v: 2,
    dur: 14,
    props: {
      wall: { at: [0, 0], z: 'propsB', svg: wallSvg },
      rod: { slot: 'toolN', src: 'kanon', rot: ROD_ROT },
      rodRest: { at: [ROD_X + (-0.98), 0.20], z: 'propsB', svg: rodRest },
      plumb: { slot: 'toolF', svg: plumbSvg, anim: plumbAnim },
      board: { slot: 'toolF', svg: boardSvg },
      coal: { slot: 'toolN', svg: coalSvg, anim: coalAnim },
    },
    keys: measureKeys,
  });

  // ---------- wariant 3: dźwignia i blok na podkładach ----------
  const L = { px: 19.4, py: -4, tip: 3.6, len: 27 }; // obrót dźwigni na kamieniu; tip = koniec pod blokiem, len = ku rękom
  const gripOf = (phi, s, r) => [L.px - (r - s) * Math.cos(rad(phi)), L.py - (r - s) * Math.sin(rad(phi))];
  const leverSvg = `<path d="M${L.tip},0 L${-L.len},0" stroke="#7a5a36" stroke-width="1" stroke-linecap="round"/><path d="M${L.tip},-.2 L${L.tip + 0.5},.15 L${L.tip},.45 Z" fill="#5b5d63" stroke="#2c2d31" stroke-width=".1"/><path d="M${-L.len + 1},-.22 L${-6},-.22" stroke="#a5835a" stroke-width=".22" opacity=".7"/><path d="M${-L.len + 3},.28 L-9,.28" stroke="#4f3a24" stroke-width=".22" opacity=".6"/><path d="M1.3,-.5 V.5 M2,-.5 V.5" stroke="#5b5d63" stroke-width=".28"/>`;
  const BLOCK = { x0: 20.9, x1: 33.5, y0: -1.66, y1: -11.66, dx: 2.6, dy: -2, slope: 3 };
  const stoneSvg = () => {
    const { x0, x1, y0, y1, dx, dy } = BLOCK;
    const rnd = pick(809);
    const w = x1 - x0;
    const h = y0 - y1;
    // Blok rysowany względem dolnej dalekiej krawędzi, bo wokół niej przechyla się przy podważaniu.
    const px = (v) => r2(v - x1);
    const py = (v) => r2(v - y0);
    let s = `<polygon points="${px(x1)},${py(y0)} ${px(x1 + dx)},${py(y0 + dy)} ${px(x1 + dx)},${py(y1 + dy)} ${px(x1)},${py(y1)}" fill="#a79c86" stroke="#5e5444" stroke-width=".14"/>`;
    s += `<polygon points="${px(x0)},${py(y1)} ${px(x1)},${py(y1)} ${px(x1 + dx)},${py(y1 + dy)} ${px(x0 + dx)},${py(y1 + dy)}" fill="#ece6d7" stroke="#5e5444" stroke-width=".14"/>`;
    s += ashlar(px(x0), py(y1), w, h, rnd);
    // guz do lin, którego nie zdążono jeszcze odkuć
    s += `<path d="M${px(x0 + 3)},${py(y1 + 5.8)} h2.7 l.45,.8 v1.3 h-3.6 v-1.3 Z" fill="#c1b7a2" stroke="#5e5444" stroke-width=".13"/>`;
    return s;
  };
  const skidSvg = `<ellipse cx="29" cy="-.2" rx="11" ry="1.7" fill="#1e1408" opacity=".3"/><path d="M19.6,-.93 L39.6,-1.98 L39.6,-.95 L19.6,.1 Z" fill="#8d6a42" stroke="#35230f" stroke-width=".14"/><path d="M20.8,-.5 L38.6,-1.42" stroke="#5b3f22" stroke-width=".1"/>`;
  const fulcrumSvg = `<path d="M${L.px - 2.6},-.1 L${L.px - 1.7},${L.py + 2.2} L${L.px - 0.7},${L.py + 0.28} L${L.px + 0.8},${L.py + 0.42} L${L.px + 2.4},-.4 L${L.px + 1.2},.2 Z" fill="#a89d88" stroke="#544b3b" stroke-width=".14"/><path d="M${L.px - 0.9},${L.py + 0.9} L${L.px + 0.6},${L.py + 1.2}" stroke="#ece6d7" stroke-width=".16" opacity=".7"/>`;

  // Ujęcia: e = krzywa dojścia, a = kąt dźwigni, s = jej wysunięcie, b = [przesunięcie bloku, przechył], nearOff = bliższa
  // dłoń puściła dźwignię. Pole pominięte trzyma wartość z poprzedniego ujęcia.
  const DUR = 13;
  const HIGH = 63;
  const LOW = 49;
  const hipBack = -1.6;
  // Wyprostowana miednica (−19) silnik i tak podnosi łagodnie ku pełnemu wyprostowi (STAND_EASE w rig.js), a wtedy tylna
  // stopa na −8 wisiała 0,2–0,3 u nad ziemią. Miednica stoi więc o 0,15–0,2 u niżej, a tylna stopa o 0,6 u bliżej.
  const SHOTS = [
    { t: 0, a: HIGH, s: 0, b: [0, 0], hip: [hipBack, -18.8], lean: 24, head: 8, footN: [2.2, 0], footF: [-7.4, 0], near: 1, up: 0, rF: 21 },
    { t: 0.55, hip: [hipBack - 0.6, -18.75], lean: 21, head: 6 },
    { t: 1.25, a: LOW, b: [0.7, 1.9], hip: [hipBack + 0.5, -18.5], lean: 36, head: 20, footFa: 16, e: 'in' },
    { t: 1.55, hip: [hipBack + 0.5, -18.4], lean: 37, head: 22 },
    { t: 2.15, a: HIGH, b: [0.7, 0], hip: [hipBack - 0.3, -18.8], lean: 24, head: 8, footFa: 0, e: 's' },
    { t: 2.65, a: HIGH + 1.5, s: 0.7, head: 4, e: 's' },
    // Dźwignia jest tu wysunięta o 0,7 u ku blokowi, więc biodro cofa się mniej niż przy pierwszym wahnięciu: dawniej
    // dalsza dłoń nie sięgała drzewca o 0,07 u.
    { t: 3.0, a: HIGH, hip: [hipBack - 0.15, -18.75], lean: 22 },
    { t: 3.7, a: LOW, b: [1.4, 1.9], hip: [hipBack + 0.5, -18.5], lean: 36, head: 20, footFa: 16, e: 'in' },
    { t: 4.0, hip: [hipBack + 0.5, -18.4], lean: 37, head: 22 },
    { t: 4.6, a: HIGH, b: [1.4, 0], hip: [hipBack - 0.3, -18.8], lean: 24, head: 8, footFa: 0, e: 's' },
    { t: 5.1, a: HIGH + 1.5, s: 1.4, head: 4, hip: [hipBack + 0.3, -18.8], lean: 27, e: 's' },
    { t: 5.45, a: HIGH, hip: [hipBack, -18.75], lean: 26 },
    { t: 6.2, a: LOW - 1, b: [2.1, 2], hip: [hipBack + 0.6, -18.3], lean: 38, head: 22, footFa: 18, e: 'in' },
    { t: 6.7, hip: [hipBack + 0.6, -18.2], lean: 39, head: 24 },
    // Puszcza: blok zsuwa się po pochyłym podkładzie z powrotem.
    { t: 7.2, a: HIGH, b: [1.9, 0], hip: [hipBack + 0.3, -18.8], lean: 27, head: 12, footFa: 0, e: 's' },
    { t: 8.1, a: HIGH + 2, s: 0, b: [0, 0], hip: [hipBack + 0.2, -18.75], lean: 12, head: 16, rF: 25.4, e: 's' },
    // Prostuje się, bliższa dłoń ociera czoło, dalsza trzyma dźwignię.
    { t: 8.6, near: 0, hip: [hipBack + 0.2, -18.75], lean: 7, head: 0 },
    { t: 9.3, up: 1, head: -6 },
    { t: 9.7, up: 2, head: -2 },
    // Ręka schodzi z czoła na dźwignię w dwóch odcinkach: dawniej cały powrót mieścił się w 0,25 s i ramię spadało o 40°
    // na klatkę.
    { t: 9.95, up: 1, head: 2 },
    { t: 10.45, up: 0, head: 10, lean: 6 },
    // Przestępuje: tylna noga idzie krok bliżej, potem znów zapiera się daleko.
    { t: 10.6, footF: [-5.6, -2.4], footFa: -18, hip: [hipBack + 0.6, -19.4], e: 'out' },
    { t: 10.95, footF: [-3.8, 0], footFa: 0, hip: [hipBack + 0.4, -19.35], e: 'in' },
    { t: 11.3, near: 1, a: HIGH, lean: 14, head: 8, rF: 21, hip: [hipBack + 0.2, -19.4] },
    { t: 11.65, footF: [-6, -2.2], footFa: -16, e: 'out' },
    { t: 12, footF: [-7.4, 0], footFa: 0, hip: [hipBack - 0.4, -18.8], lean: 22, e: 'in' },
    { t: 13, a: HIGH, s: 0, b: [0, 0], hip: [hipBack, -18.8], lean: 24, head: 8, footN: [2.2, 0], footF: [-7.4, 0], footFa: 0, near: 1, rF: 21 },
  ];
  const smooth = (f) => f * f * (3 - 2 * f);
  const CURVE = { s: smooth, in: (f) => f * f * f, out: (f) => 1 - (1 - f) ** 3, l: (f) => f };
  const FIELDS = ['a', 's', 'b', 'hip', 'lean', 'head', 'footN', 'footF', 'footNa', 'footFa', 'near', 'up', 'rF'];
  const filled = [];
  SHOTS.forEach((sh, i) => {
    const prev = i ? filled[i - 1] : { footNa: 0, footFa: 0 };
    filled.push({ ...prev, ...sh, e: sh.e || 's' });
  });
  const mix = (a, b, f) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * f) : a + (b - a) * f);
  const shotAt = (t) => {
    let i = 0;
    while (i < filled.length - 2 && t >= filled[i + 1].t) i++;
    const a = filled[i];
    const b = filled[i + 1];
    const f = CURVE[b.e]((t - a.t) / (b.t - a.t));
    const out = {};
    for (const k of FIELDS) out[k] = mix(a[k], b[k], f);
    return out;
  };

  // Dłonie na dźwigni: dalsza zawsze wyżej na drzewcu, bliższa wraca na nią po otarciu czoła.
  // Przy czole dłoń idzie w linii przedramienia (BROW_A), czoło ociera pięść; dawniej nadgarstek był wygięty o 90°.
  const BROW_A = -190;
  // Dalsza dłoń na dźwigni: kąt -45°, chyba że nadgarstek wygiąłby się bardziej niż FAR_BEND względem przedramienia (przy
  // prostowaniu się po puszczeniu dźwigni dawniej o 75–80°). Przedramię liczymy z barku tak jak silnik, z tym samym
  // łagodnym prostowaniem miednicy (normalize w rig.js), żeby kąt był zgodny z tym, co silnik narysuje.
  const FAR_BEND = 40;
  const SK = window.AT_RIG_PARTS?.bones;
  const rotv = ([x, y], d) => { const c = Math.cos(rad(d)); const s = Math.sin(rad(d)); return [x * c - y * s, x * s + y * c]; };
  const farHandA = (hip, lean, grip) => {
    if (!SK || typeof window.AtRig.ik2 !== 'function') return -45;
    const stand = SK.hipStand[1];
    const d = hip[1] - stand;
    const hy = d > 0 && d < 1.4 ? stand + (d * d) / 1.4 : hip[1];
    const w = [hip[0] + SK.torsoAt[0], hy + SK.torsoAt[1]];
    const sh = rotv(SK.shoulderF, lean);
    const fa = window.AtRig.ik2([w[0] + sh[0], w[1] + sh[1]], grip, SK.ua, SK.fa, -1).th2;
    return Math.min(-45, fa + FAR_BEND);
  };
  const leverKeys = [];
  const leverAnim = {};
  const blockAnim = {};
  const STEP = 0.1;
  for (let i = 0; i <= Math.round(DUR / STEP); i++) {
    const t = r2(i * STEP);
    const p = shotAt(t);
    const pct = `${r2((t / DUR) * 100)}%`;
    leverAnim[pct] = `rotate(${r2(p.a)}deg) translateX(${r2(p.s)}px)`;
    blockAnim[pct] = `translate(${r2(p.b[0])}px,${r2(-p.b[0] * 0.0524)}px) rotate(${r2(p.b[1])}deg)`;
    const gN = gripOf(p.a, p.s, 24.4);
    const gF = gripOf(p.a, p.s, p.rF);
    const hipN = [p.hip[0] + 3.6, p.hip[1] - 1];
    // near: 0 = przy biodrze, 1 = na dźwigni; up: 0 = na dole, 1-2 = ociera czoło nad oczami, twarz zostaje odkryta
    const brow = [p.hip[0] + 5.6, -36.7];
    const brow2 = [p.hip[0] + 4, -37.1];
    let hn = mix(hipN, gN, p.near);
    if (p.up > 0) hn = p.up <= 1 ? mix(hn, brow, p.up) : mix(brow, brow2, p.up - 1);
    // Do czoła ma dojść pięść, a nie nadgarstek: przy dłoni w górę (BROW_A) nadgarstek schodzi o długość dłoni niżej.
    const lift = Math.min(1, p.up);
    hn = [hn[0] + PALM * Math.sin(rad(BROW_A)) * lift, hn[1] - PALM * Math.cos(rad(BROW_A)) * lift];
    leverKeys.push({
      t, ease: 'linear', hip: p.hip, lean: p.lean, head: p.head, footN: p.footN, footF: p.footF, footNa: p.footNa, footFa: p.footFa,
      handN: hn, handF: gF, handNa: mix(mix(-5, -60, p.near), BROW_A, Math.min(1, p.up)), handFa: r2(farHandA(p.hip, p.lean, gF)),
    });
  }

  window.AtRig.clip('site-lever', {
    act: 'site',
    v: 3,
    dur: DUR,
    props: {
      skid: { at: [0, 0], z: 'propsB', svg: skidSvg },
      fulcrum: { at: [0, 0], z: 'propsB', svg: fulcrumSvg },
      lever: { at: [L.px, L.py], z: 'propsB', svg: leverSvg, anim: leverAnim },
      stone: { at: [BLOCK.x1, BLOCK.y0], rot: -BLOCK.slope, z: 'propsB', svg: stoneSvg, anim: blockAnim },
    },
    keys: leverKeys,
  });
})();
