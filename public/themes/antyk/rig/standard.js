'use strict';
// Antyk: sztandar spartański drużyny (AkRig.banner). Zwraca napis SVG do <g class="rig-banner ak-std"> lalki: drzewce,
// płat w kolorze drużyny ze znakiem dostawcy, pod nim brązowa tabliczka z nazwą modelu i rząd falerów (effort).
// Jedyny wyjątek od zasady „bez liter w rysunkach”: znak dostawcy i nazwa modelu (jak flaga Aten, rig/flag.js).
// Tekst nigdy nie jest lustrzany: wszystko z literami (i symetryczne części z gradientem światła) leży w <g class="ak-flip">,
// które reguła odbija z powrotem, gdy postać patrzy w lewo.
//
// Układ: postać w (0,0) stopami, twarz w +x, y w dół, jednostka u. W sztandarze stopka drzewca leży w (0,0) grupy
// .ak-sg-mast, drzewce idzie w −y. Położenie całości ustawia CSS (reguły niżej, jeden <style id="ak-std-css">):
//   wbity     domyślnie (praca, Pałac): drzewce pionowo w ziemi za postacią (x −10,5 u bohater, −9 pomocnik), kopczyk;
//   niesiony  .act-walk, .act-carry: drzewce w dalszej dłoni w punkcie GRIP, pochylone 28° do tyłu, oparte o dalszy bark;
//             płat wisi na poprzeczce zawieszonej na drzewcu (wahadło), więc zostaje pionowy i odchyla się na wietrze;
//   rejs      .act-sail: w gnieździe na rufie łodzi, skala 0,6;   obóz  .act-camp: schowany;
//   ubogi     .ak-t-poor: krzywy kij przewieszony na plecach (obie ręce zajęte), przy pracy wbity krzywo.
// Wbicie po dojściu ma opóźnienie 1,8 s (dłużej niż postój noszących w pętli, 1,4–1,6 s), podniesienie jest od razu.
// Płat faluje animacją CSS `d: path(...)` z klatek liczonych raz na rodzaj i status (zero JS w klatce), osobno w ciszy
// i na wietrze; kołysanie w marszu idzie w takt kroku (--ak-t klipu chodu, faza --ak-d lalki).
//
// Dla klipów chodu (U7) i eskorty (U6): AkRig.standard = { grip, tilt, gripLen, slung, plant } — punkt chwytu drzewca
// w dalszej dłoni i jego pochylenie (KISRig.gait({ pole: grip.hero, poleTilt: tilt }) → poleWrist(handFa)).
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną flagę
  const R = window.AkRig;
  if (!R || !R.ready) return; // bez silnika lalki art.js rysuje stary sztandar sk7

  const TAU = Math.PI * 2;
  const n = (v) => String(Math.round(v * 100) / 100);
  const SEL = 'html[data-theme="antyk"]';
  const HELD = '.w:is(.act-walk, .act-carry)';
  const WINDY = '.w:is(.act-walk, .act-carry, .act-sail)';
  const PLANT_DELAY = 1.8; // s

  // ---------- wymiary (u) ----------
  // grip: punkt chwytu na drzewcu w układzie postaci (dalsza dłoń w marszu); gripLen: chwyt nad stopką drzewca;
  // L: długość drzewca; plant: x wbicia za postacią; slung: gniazdo na plecach ubogiego.
  const TILT = 28;
  const GEO = {
    hero: { L: 46, Lpoor: 40, grip: [4.4, -16.4], gripLen: 10, plant: -10.5, slung: [-3.5, -15], bar: 6.5, hw: 6.4, h: 13.5, notch: 3.1, plate: [11, 3.4], plateMax: 15, mono: 5.2, fs: [2.3, 3.0] },
    helper: { L: 38, Lpoor: 34, grip: [4.2, -16.0], gripLen: 6, plant: -9.0, slung: [-2.9, -15], penW: 12, penH: 7.6, plate: [9, 3], plateMax: 12.4, mono: 3.6, fs: [2.0, 2.6] },
  };
  const SINK = 0.2; // grot stopki (sauroter) wchodzi w ziemię, kopczyk zakrywa jego czubek
  // Pochylenie 28° (spec mówiła 37°): przy 37° płat wisiał na wysokości barków i tabliczkę zasłaniały hełm i tarcza;
  // przy 28° i chwycie 10 u nad stopką drzewce leży na dalszym barku (x ≈ 0,4 na wysokości barku), a płat wisi nad głową.
  // Kąt zawieszenia płata względem drzewca: w marszu płat wraca do pionu i odchyla się o 8° do tyłu.
  const LEAN_WIND = 8;
  const TALL = 9;

  // ---------- kolory ----------
  const HEX = /^#[0-9a-f]{6}$/i;
  const rgb = (c) => {
    const v = parseInt(c.slice(1), 16);
    return [v >> 16, (v >> 8) & 255, v & 255];
  };
  const mix = (a, b, t) => {
    const [x, y] = [rgb(a), rgb(b)];
    const m = x.map((v, i) => Math.round(v + (y[i] - v) * t));
    return `#${((1 << 24) | (m[0] << 16) | (m[1] << 8) | m[2]).toString(16).slice(1)}`;
  };
  // Względna jasność i kontrast według WCAG 2 (jak inkOn w theme.js i flaga Aten).
  const lum = (c) => {
    const [r, g, b] = rgb(c).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const INK_DARK = '#2a1708';
  const INK_LIGHT = '#fffaf0';
  const GOLD = '#f2d27a';
  const CRIMSON = '#7a1414';
  const inkOn = (c) => (ratio(c, INK_DARK) > ratio(c, INK_LIGHT) ? INK_DARK : INK_LIGHT);
  // Tabliczki: brąz (najjaśniejszy przystanek #d0a258) albo bielona deska ubogiego; tusz #2a1708 ma na nich ≥ 6,5 : 1.
  const PLATE_FACE = { bronze: '#d0a258', board: '#c9ae7e' };

  function paint(color, tier) {
    const team = HEX.test(String(color)) ? String(color).toLowerCase() : '#a3241f';
    const cloth = tier === 'poor' ? mix(team, '#b7aa8d', 0.36) : team;
    const ink = inkOn(cloth);
    const dark = lum(cloth) < 0.05;
    return {
      team,
      cloth,
      ink,
      dark,
      edge: dark ? mix(cloth, '#7f8798', 0.42) : mix(cloth, '#1a0f06', 0.55),
      // Blada linia rąbka: tkana nić jaśniejsza od płata (na jasnym płacie ciemniejsza).
      hem: lum(cloth) > 0.35 ? mix(cloth, '#2a1708', 0.42) : mix(cloth, '#f6ead0', 0.55),
      // Znak dostawcy: na bogatych sztandarach złoty, jeśli złoto ma co najmniej 4,2 : 1 z płatem, inaczej tusz.
      sign: (tier === 'rich' || tier === 'royal') && ratio(cloth, GOLD) >= 4.2 ? GOLD : ink,
    };
  }

  // ---------- krzywe ----------
  // Gładka krzywa przez punkty (Catmull-Rom jako krzywe Béziera). Pierwszy punkt jest już w ścieżce.
  function spline(p) {
    let s = '';
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b, c, d] = [p[Math.max(i - 1, 0)], p[i], p[i + 1], p[Math.min(i + 2, p.length - 1)]];
      s += `C${n(b[0] + (c[0] - a[0]) / 6)},${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (d[0] - b[0]) / 6)},${n(c[1] - (d[1] - b[1]) / 6)} ${n(c[0])},${n(c[1])}`;
    }
    return s;
  }
  const line = (from, to, steps, at) => Array.from({ length: steps + 1 }, (_, i) => at(from + ((to - from) * i) / steps));
  const poly = (p) => p.slice(1).map((q) => `L${n(q[0])},${n(q[1])}`).join('');

  // ---------- płat bohatera (vexillum z jaskółczym wycięciem) ----------
  // Układ płata: (0,0) to środek poprzeczki, płat wisi w +y. u od −1 (tył) do 1 (przód), v od 0 (poprzeczka) do dołu.
  // Dół ma wycięcie w kształcie V: przy u = 0 kończy się o notch wyżej niż w rogach.
  const CUT = {
    poor: { ripple: 0.36, sway: 0.62, rest: 5.2, fray: [0, 0.55, 0.1, 0.7, 0.2, 0.45, 0, 0.5, 0.28, 0.62, 0.05] },
    modest: { ripple: 0.3, sway: 0.5, rest: 6.0 },
    rich: { ripple: 0.27, sway: 0.44, rest: 6.6, fringe: { n: 22, len: 0.9 } },
    royal: { ripple: 0.24, sway: 0.4, rest: 7.2, fringe: { n: 24, len: 1.1 }, double: true },
  };
  const vBot = (g, u) => 1 - (g.notch / g.h) * (1 - Math.abs(u));
  function vpoint(g, c, u, v, ph, wind) {
    const low = Math.max(v, 0) ** 1.35;
    const swell = Math.sin(u * 3.4 + ph) + 0.38 * Math.sin(u * 7.3 - 1.1 + 2 * ph);
    let x = g.hw * u * (1 - 0.03 * v) + 0.16 * v * Math.sin(u * 2.1 + 0.7) + c.sway * low * Math.sin(ph + u * 1.1);
    let y = 0.3 + g.h * v + 0.16 * v * Math.cos(u * 2.7 + 0.4) + c.ripple * low * swell;
    if (wind) {
      // Wiatr od przodu (u = 1): dół ciągnie do tyłu bardziej niż góra, zawietrzny róg podnosi się i trzepocze.
      const t = (1 - u) / 2;
      x += low * (0.3 * Math.sin(u * 4.6 + ph) - 0.6 - 1.1 * t * t) + 0.7 * t * v * Math.sin(v * 5 + 2 * ph);
      y += low * (0.3 + 1.1 * t) * 0.75 * Math.sin(u * 4.4 + ph) - 1.0 * t * low + 0.24 * low * Math.sin(u * 9 + 2 * ph + 0.6);
    }
    return [x, y];
  }
  function vOutline(g, c, ph, wind) {
    const top = line(-1, 1, 8, (u) => {
      const [x, y] = vpoint(g, c, u, 0, ph, wind);
      return [x, y + 0.2 * Math.abs(Math.sin(TAU * (u + 1)))]; // płytkie łuki między wiązaniami
    });
    const right = line(0, 1, 4, (v) => vpoint(g, c, 1, v, ph, wind));
    const left = line(1, 0, 4, (v) => vpoint(g, c, -1, v, ph, wind));
    const half = (a, b) => line(a, b, 5, (u) => vpoint(g, c, u, vBot(g, u), ph, wind));
    let br = half(1, 0);
    let bl = half(0, -1);
    if (c.fray) {
      // Postrzępiony dół ubogiego płótna: nitki wystają nierówno, łamana zamiast krzywej.
      br = line(1, 0, 10, (u) => vpoint(g, c, u, vBot(g, u), ph, wind)).map((p, i) => [p[0], p[1] + c.fray[i] * 0.8]);
      bl = line(0, -1, 10, (u) => vpoint(g, c, u, vBot(g, u), ph, wind)).map((p, i) => [p[0], p[1] + c.fray[10 - i] * 0.8]);
      return `M${n(top[0][0])},${n(top[0][1])}${spline(top)}${spline(right)}${poly(br)}${poly(bl)}${spline(left)}Z`;
    }
    return `M${n(top[0][0])},${n(top[0][1])}${spline(top)}${spline(right)}${spline(br)}L${n(bl[0][0])},${n(bl[0][1])}${spline(bl)}${spline(left)}Z`;
  }
  // Blada linia rąbka wsunięta w płat, leży na tej samej powierzchni (faluje razem z nim).
  function vHem(g, c, ph, wind) {
    const [a, k] = [0.86, 0.075];
    const top = line(-a, a, 4, (u) => vpoint(g, c, u, k, ph, wind));
    const right = line(k, vBot(g, a) - k, 3, (v) => vpoint(g, c, a, v, ph, wind));
    const br = line(a, 0, 4, (u) => vpoint(g, c, u, vBot(g, u) - k * 1.15, ph, wind));
    const bl = line(0, -a, 4, (u) => vpoint(g, c, u, vBot(g, u) - k * 1.15, ph, wind));
    const left = line(vBot(g, a) - k, k, 3, (v) => vpoint(g, c, -a, v, ph, wind));
    return `M${n(top[0][0])},${n(top[0][1])}${spline(top)}${spline(right)}${spline(br)}L${n(bl[0][0])},${n(bl[0][1])}${spline(bl)}${spline(left)}Z`;
  }
  // Frędzle wzdłuż obu skośnych krawędzi dołu; na wietrze ciągną do tyłu.
  function vFringe(g, c, ph, wind) {
    let s = '';
    const { n: count, len } = c.fringe;
    for (let i = 0; i < count; i++) {
      const u = -1 + (2 * (i + 0.5)) / count;
      if (Math.abs(u) < 0.06) continue;
      const [x, y] = vpoint(g, c, u, vBot(g, u), ph, wind);
      const jag = 0.8 + 0.2 * Math.sin(i * 2.4);
      const dx = (wind ? -0.5 * len : 0) + (wind ? 0.3 : 0.08) * Math.sin(ph * (wind ? 2 : 1) + i * 0.9);
      s += `M${n(x)},${n(y - 0.1)}L${n(x + dx)},${n(y + len * jag * (wind ? 0.8 : 1))}`;
    }
    return s;
  }

  // ---------- proporczyk pomocnika ----------
  // Układ drzewca: oś w x = 0, stopka w (0,0). Trójkąt przywiązany wzdłuż drzewca od y0 do y0 + H, wierzchołek w kierunku
  // dir. Kierunki (w układzie drzewca): w ciszy opada do tyłu, na wietrze przy pionowym drzewcu leci poziomo do tyłu, przy
  // drzewcu pochylonym o TILT (marsz) — też poziomo w świecie, więc w układzie drzewca w górę i do tyłu.
  const rot = ([x, y], deg) => {
    const a = (deg * Math.PI) / 180;
    return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  };
  const unit = ([x, y]) => {
    const l = Math.hypot(x, y);
    return [x / l, y / l];
  };
  const PEN_DIR = {
    calm: unit([-0.8, 0.6]),
    windV: unit([-0.99, 0.1]),
    windS: unit(rot([-0.99, 0.12], TILT)),
  };
  const penY0 = (G, L) => -L + 1.0;
  function penPoint(G, L, s, edge, ph, dir, wind, poor) {
    const y0 = penY0(G, L);
    const H = G.penH;
    const W = G.penW * (poor ? 0.92 : 1);
    const mid = [0.3, y0 + H / 2];
    const tip = [mid[0] + dir[0] * W, mid[1] + dir[1] * W];
    const from = edge < 0 ? [0.3, y0] : [0.3, y0 + H];
    const nrm = [-dir[1], dir[0]];
    const amp = (wind ? 0.85 : 0.45) * s ** 1.15;
    const k = wind ? 1.7 : 0.9;
    const wave = amp * Math.sin(TAU * k * s - ph) + (wind ? 0.18 * s * Math.sin(TAU * 2.6 * s - 2 * ph) : 0);
    // Krawędzie zbiegają się w wierzchołku z lekkim wybrzuszeniem (płótno, nie blacha).
    const belly = 0.35 * Math.sin(Math.PI * s) * (edge < 0 ? -1 : 1);
    return [from[0] + (tip[0] - from[0]) * s + nrm[0] * (wave + belly), from[1] + (tip[1] - from[1]) * s + nrm[1] * (wave + belly)];
  }
  function penOutline(G, L, ph, state, poor) {
    const dir = PEN_DIR[state];
    const wind = state !== 'calm';
    const up = line(0, 1, 8, (s) => penPoint(G, L, s, -1, ph, dir, wind, poor));
    const down = line(1, 0, 8, (s) => penPoint(G, L, s, 1, ph, dir, wind, poor));
    if (poor) {
      // Postrzępiony koniec: wierzchołek ucięty i rozszarpany.
      const cut = up.slice(0, 7);
      const back = down.slice(2);
      const a = cut[cut.length - 1];
      const b = back[0];
      const rag = [0.25, 0.5, 0.75].map((t, i) => {
        const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const d = PEN_DIR[state];
        const j = [0.9, 0.2, 0.7][i];
        return [p[0] + d[0] * j, p[1] + d[1] * j];
      });
      return `M${n(cut[0][0])},${n(cut[0][1])}${spline(cut)}${poly([a, ...rag, b])}${spline(back)}Z`;
    }
    return `M${n(up[0][0])},${n(up[0][1])}${spline(up)}${spline(down)}Z`;
  }
  // Miejsce znaku na proporczyku (przy drzewcu, gdzie płótno najszersze).
  function penMono(G, L, state, poor) {
    const dir = PEN_DIR[state];
    const s = 0.3;
    const W = G.penW * (poor ? 0.92 : 1);
    return [0.3 + dir[0] * W * s, penY0(G, L) + G.penH / 2 + dir[1] * W * s];
  }

  // ---------- gradienty (raz) ----------
  let defsDone = false;
  // Malowany splot wełny (engine.js weaveDef, img/pa-weave.webp) jako wzór na płacie: kafel 8 u.
  const WEAVE = 8;
  const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('');
  // Gradienty w poprzek (światło z prawej): leżą w grupach .ak-flip, więc po odbiciu postaci światło zostaje z prawej.
  const across = (id, list) => `<linearGradient id="${id}">${stops(list)}</linearGradient>`;
  const downward = (id, list) => `<linearGradient id="${id}" x2="0" y2="1">${stops(list)}</linearGradient>`;
  const FOLD = { len: 7.4, f: (t) => Math.sin(TAU * t) + 0.62 * Math.sin(2 * TAU * t + 1.0) + 0.3 * Math.sin(3 * TAU * t + 0.4) };
  function foldGradient() {
    let s = '';
    const steps = 20;
    let max = 0;
    for (let i = 0; i < steps; i++) max = Math.max(max, Math.abs(FOLD.f(i / steps)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const v = FOLD.f(t) / max;
      s += `<stop offset="${n(t)}" stop-color="${v < 0 ? '#120802' : '#fff4dc'}" stop-opacity="${n(Math.abs(v) * (v < 0 ? 0.3 : 0.2))}"/>`;
    }
    return `<linearGradient id="ak-sg-fold" gradientUnits="userSpaceOnUse" x1="0" x2="${FOLD.len}" y1="0" y2="0" spreadMethod="repeat">${s}</linearGradient>`;
  }
  function sharedDefs() {
    if (defsDone) return;
    defsDone = true;
    R.defs([
      across('ak-sg-wood', [[0, '#1c1108'], [0.28, '#4a3018'], [0.66, '#7a5530'], [0.82, '#4b311a'], [1, '#170d05']]),
      across('ak-sg-wood-p', [[0, '#3a3024'], [0.35, '#6e5e47'], [0.68, '#8f7c5c'], [1, '#2f271c']]),
      across('ak-sg-wood-r', [[0, '#120804'], [0.3, '#3a1c0c'], [0.64, '#6e3a1a'], [0.78, '#9a6a40'], [0.88, '#3f200e'], [1, '#0e0603']]),
      across('ak-sg-bz', [[0, '#3c2710'], [0.42, '#8a6232'], [0.68, '#d0a564'], [0.84, '#9a7038'], [1, '#3c2710']]),
      across('ak-sg-au', [[0, '#6e4a12'], [0.3, '#b98a2e'], [0.62, '#f8e7a8'], [0.8, '#d6a845'], [1, '#6e4a12']]),
      across('ak-sg-plate', [[0, '#7a5422'], [0.07, '#c89a54'], [0.62, '#d0a258'], [0.93, '#c89a54'], [1, '#8a6128']]),
      across('ak-sg-board', [[0, '#7d6440'], [0.06, '#bfa272'], [0.6, '#c9ae7e'], [0.94, '#bfa272'], [1, '#6f5838']]),
      downward('ak-sg-shade', [[0, '#120802', 0.34], [0.12, '#120802', 0], [0.5, '#fff6e2', 0.06], [0.84, '#120802', 0], [1, '#120802', 0.26]]),
      downward('ak-sg-bevel', [[0, '#fff3d0', 0.55], [0.18, '#fff3d0', 0], [0.8, '#1a0e04', 0], [1, '#1a0e04', 0.5]]),
      `<radialGradient id="ak-sg-disc" cx=".62" cy=".35" r=".7">${stops([[0, '#fff6d8', 0.75], [0.35, '#fff6d8', 0], [1, '#1a0e04', 0.35]])}</radialGradient>`,
      `<radialGradient id="ak-sg-earth" cx=".55" cy=".3" r=".75">${stops([[0, '#8c7550'], [0.6, '#6a5434'], [1, '#3e301c']])}</radialGradient>`,
      foldGradient(),
      R.weaveDef?.('ak-sg-weave', WEAVE) || '',
    ].join(''));
  }

  // ---------- CSS (raz), klatki płata raz na rodzaj i status ----------
  const FRAMES = 6;
  let sheet = null;
  const made = new Set();
  const css = (text) => {
    if (!sheet) {
      sheet = document.getElementById('ak-std-css') || document.createElement('style');
      sheet.id = 'ak-std-css';
      if (!sheet.parentNode) document.head.append(sheet);
    }
    sheet.textContent += text;
  };
  function keyframes(name, make) {
    let s = `@keyframes ${name}{`;
    for (let i = 0; i <= FRAMES; i++) s += `${n((i * 100) / FRAMES)}%{d:path("${make((TAU * (i % FRAMES)) / FRAMES)}")}`;
    return `${s}}`;
  }
  const POOR = '.ak-t-poor';
  // Klatki płata bohatera: cisza (0) i wiatr (1); proporczyk: cisza, wiatr przy pionowym drzewcu (V), w marszu (S).
  function heroCss(tier) {
    const key = `h-${tier}`;
    if (made.has(key)) return;
    made.add(key);
    const g = GEO.hero;
    const c = CUT[tier];
    const A = `${SEL} .ak-sg-${key}`;
    const W = `${SEL} ${WINDY} .ak-sg-${key}`;
    const layers = [['s', (ph, w) => vOutline(g, c, ph, w)], ['b', (ph, w) => vHem(g, c, ph, w)]];
    if (c.fringe) layers.push(['r', (ph, w) => vFringe(g, c, ph, w)]);
    let s = '';
    for (const [k, make] of layers) {
      s += keyframes(`ak-std-${key}-${k}0`, (ph) => make(ph, false)) + keyframes(`ak-std-${key}-${k}1`, (ph) => make(ph, true));
      s += `${A} .ak-sg-${k}{animation-name:ak-std-${key}-${k}0}${W} .ak-sg-${k}{animation-name:ak-std-${key}-${k}1}`;
    }
    s += `${A} .ak-sg-a{animation-duration:${c.rest}s}${W} .ak-sg-a{animation-duration:1.05s}`;
    css(`@media (prefers-reduced-motion: no-preference){${s}}`);
    // Bez ruchu: płat na wietrze stoi w pierwszej klatce wiatru (atrybut d to klatka ciszy).
    css(layers.map(([k, make]) => `${W} .ak-sg-${k}{d:path("${make(0, true)}")}`).join(''));
  }
  function helperCss(tier) {
    const key = `p-${tier}`;
    if (made.has(key)) return;
    made.add(key);
    const G = GEO.helper;
    const poor = tier === 'poor';
    const L = poor ? G.Lpoor : G.L;
    const A = `${SEL} .ak-sg-${key}`;
    // Wiatr przy pionowym drzewcu: rejs i ubogi z kijem na plecach; w marszu z drzewcem w dłoni — wiatr S.
    const V = poor ? `${SEL} ${WINDY} .ak-sg-${key}` : `${SEL} .w.act-sail .ak-sg-${key}`;
    const S = `${SEL} ${HELD} .ak-sg-${key}`;
    let s = keyframes(`ak-std-${key}-s0`, (ph) => penOutline(G, L, ph, 'calm', poor))
      + keyframes(`ak-std-${key}-s1`, (ph) => penOutline(G, L, ph, 'windV', poor));
    s += `${A} .ak-sg-s{animation-name:ak-std-${key}-s0;animation-duration:${CUT[tier].rest * 0.8}s}`
      + `${V} .ak-sg-s{animation-name:ak-std-${key}-s1;animation-duration:.8s}`;
    if (!poor) {
      s += keyframes(`ak-std-${key}-s2`, (ph) => penOutline(G, L, ph, 'windS', poor));
      s += `${S} .ak-sg-s{animation-name:ak-std-${key}-s2;animation-duration:.8s}`;
    }
    css(`@media (prefers-reduced-motion: no-preference){${s}}`);
    // Bez ruchu: proporczyk stoi w pierwszej klatce swojego stanu (atrybut d to klatka ciszy).
    css(`${V} .ak-sg-s{d:path("${penOutline(G, L, 0, 'windV', poor)}")}`
      + (poor ? '' : `${S} .ak-sg-s{d:path("${penOutline(G, L, 0, 'windS', poor)}")}`));
    // Znak na proporczyku: położenie zależy od kierunku płótna; w marszu cofa pochylenie drzewca, żeby stał prosto.
    const [cx, cy] = penMono(G, L, 'calm', poor);
    const [vx, vy] = penMono(G, L, 'windV', poor);
    let m = `${A} .ak-sg-pm{transform:translate(${n(cx)}px,${n(cy)}px) rotate(0deg)}`
      + `${V} .ak-sg-pm{transform:translate(${n(vx)}px,${n(vy)}px) rotate(0deg)}`;
    if (!poor) {
      const [sx, sy] = penMono(G, L, 'windS', poor);
      m += `${S} .ak-sg-pm{transform:translate(${n(sx)}px,${n(sy)}px) rotate(${TILT}deg)}`;
    }
    css(m);
  }

  const mast = (x, y, a, d, sc = 1) => `translate(${n(x)}px,${n(y)}px) rotate(${n(a)}deg) translate(0px,${n(d)}px) scale(${sc})`;
  function baseCss() {
    if (made.has('base')) return;
    made.add('base');
    const H = GEO.hero;
    const P = GEO.helper;
    const B = `${SEL} .ak-std`;
    // Położenia całego drzewca (ta sama lista funkcji transform, więc przejście interpoluje kąt, a nie macierz).
    const plantH = mast(H.plant, SINK, 0, 0);
    const plantP = mast(P.plant, SINK, 0, 0);
    const heldH = mast(H.grip[0], H.grip[1], -TILT, H.gripLen);
    const heldP = mast(P.grip[0], P.grip[1], -TILT, P.gripLen);
    const sail = mast(-17, -4.6, 0, 0, 0.6);
    // Ubogi: krzywy kij wbity krzywo; w marszu przewieszony na plecach (gniazdo przy pasie), lekko do tyłu.
    const plantPoorH = mast(H.plant + 1.5, 0.6, -5, 0);
    const plantPoorP = mast(P.plant + 1.2, 0.6, -5, 0);
    const slungH = mast(H.slung[0], H.slung[1], -4, 0);
    const slungP = mast(P.slung[0], P.slung[1], -4, 0);
    css(`
${SEL} .w[data-face="-1"] .ak-flip{transform:scaleX(-1)}
${B} .ak-sg text{font-family:Cinzel,'EB Garamond',Georgia,serif;font-weight:700;text-anchor:middle}
${B} .ak-sg-m{paint-order:stroke;stroke-linejoin:round}
${SEL} .w.act-camp .ak-std{display:none}

/* Położenia drzewca: wbity (domyślnie), niesiony w dalszej dłoni, w łodzi; ubogi na plecach. */
${B} .ak-sg-mast{transform:${plantH}}
${B} .ak-sg-p .ak-sg-mast{transform:${plantP}}
${SEL} ${HELD} .ak-std .ak-sg-mast{transform:${heldH}}
${SEL} ${HELD} .ak-std .ak-sg-p .ak-sg-mast{transform:${heldP}}
${SEL} .w.act-sail .ak-std .ak-sg-mast{transform:${sail}}
${SEL} .ak-t-poor .ak-std .ak-sg-mast{transform:${plantPoorH}}
${SEL} .ak-t-poor .ak-std .ak-sg-p .ak-sg-mast{transform:${plantPoorP}}
${SEL} ${HELD} .ak-t-poor .ak-std .ak-sg-mast{transform:${slungH}}
${SEL} ${HELD} .ak-t-poor .ak-std .ak-sg-p .ak-sg-mast{transform:${slungP}}
${SEL} .w.act-sail .ak-t-poor .ak-std .ak-sg-mast{transform:${sail}}

/* Zawieszenie płata (wahadło na drzewcu): przy wbitym drzewcu prosto, w marszu wraca do pionu i odchyla się z wiatrem. */
${B} .ak-sg-top{transform:rotate(0deg)}
${SEL} ${WINDY} .ak-std .ak-sg-top{transform:rotate(${LEAN_WIND}deg)}
${SEL} ${HELD} .ak-std .ak-sg-top{transform:rotate(${TILT + LEAN_WIND}deg)}
${SEL} ${HELD} .ak-t-poor .ak-std .ak-sg-top{transform:rotate(${4 + LEAN_WIND}deg)}
${B} .ak-sg-cloth{transform:skewX(0deg) scaleY(1)}
${SEL} ${WINDY} .ak-std .ak-sg-cloth{transform:skewX(-6deg) scaleY(.97)}
${B} .ak-sg-plq{transform:translate(0px,0px) rotate(0deg)}
${SEL} ${WINDY} .ak-std .ak-sg-h .ak-sg-plq{transform:translate(-1.5px,-.3px) rotate(4deg)}
${B} .ak-sg-foot{opacity:1}
${SEL} ${HELD} .ak-std .ak-sg-foot{opacity:0}
${SEL} .w.act-sail .ak-std .ak-sg-foot{display:none}

@media (prefers-reduced-motion: no-preference){
  ${B} .ak-sg-mast{transition:transform .55s cubic-bezier(.45,0,.3,1) ${PLANT_DELAY}s}
  ${SEL} ${HELD} .ak-std .ak-sg-mast{transition:transform .4s cubic-bezier(.45,0,.3,1)}
  ${B} .ak-sg-top, ${B} .ak-sg-cloth, ${B} .ak-sg-plq{transition:transform 1.3s cubic-bezier(.3,1.6,.55,1) ${PLANT_DELAY + 0.3}s}
  ${SEL} ${WINDY} .ak-std :is(.ak-sg-top, .ak-sg-cloth, .ak-sg-plq){transition:transform .5s ease-out}
  ${B} .ak-sg-foot{transition:opacity .4s linear ${PLANT_DELAY + 0.25}s}
  ${SEL} ${HELD} .ak-std .ak-sg-foot{transition:opacity .15s linear}
  ${B} .ak-sg-a{animation-timing-function:linear;animation-iteration-count:infinite;animation-delay:calc(var(--ak-sgd, 0s) + var(--ak-d, 0s))}
  /* Spokojne kołysanie wbitego sztandaru (±3°), fałdy płyną powoli. */
  ${B} .ak-sg-hang{animation:ak-std-hang 5.6s ease-in-out infinite alternate;animation-delay:calc(var(--ak-sgd, 0s) + var(--ak-d, 0s))}
  ${B} .ak-sg-fold{animation:ak-std-drift 7.3s ease-in-out infinite alternate;animation-delay:var(--ak-sgd, 0s)}
  ${SEL} ${WINDY} .ak-std .ak-sg-fold{animation:ak-std-run 1.9s linear infinite}
  ${SEL} ${WINDY} .ak-std .ak-sg-hang{animation:ak-std-flap .7s ease-in-out infinite alternate;animation-delay:var(--ak-sgd, 0s)}
  /* W marszu drzewce kołysze się w takt kroku (czas pętli klipu chodu), a płat na zawieszeniu spóźnia się o ćwierć kroku. */
  ${SEL} ${HELD} .ak-std .ak-sg-sway{animation:ak-std-step calc(var(--ak-t, .52s) * var(--ak-tm, 1)) ease-in-out infinite;animation-delay:var(--ak-d, 0s)}
  ${SEL} ${HELD} .ak-std .ak-sg-hang{animation:ak-std-swing calc(var(--ak-t, .52s) * var(--ak-tm, 1)) ease-in-out infinite;animation-delay:calc(var(--ak-d, 0s) - var(--ak-t, .52s) * var(--ak-tm, 1) / 4)}
}
/* Punkty obrotu (wyższa waga niż .ak-rig g z reguł silnika). */
${B} .ak-sg-h .ak-sg-top, ${B} .ak-sg-h .ak-sg-hang{transform-origin:0 ${n(-H.L + 2)}px}
${B} .ak-sg-h.ak-sg-h-poor .ak-sg-top, ${B} .ak-sg-h.ak-sg-h-poor .ak-sg-hang{transform-origin:0 ${n(-H.Lpoor + 2)}px}
${B} .ak-sg-p .ak-sg-top, ${B} .ak-sg-p .ak-sg-hang{transform-origin:0 ${n(penY0(P, P.L) + P.penH + 0.9)}px}
${B} .ak-sg-p.ak-sg-p-poor .ak-sg-top, ${B} .ak-sg-p.ak-sg-p-poor .ak-sg-hang{transform-origin:0 ${n(penY0(P, P.Lpoor) + P.penH + 0.9)}px}
${B} .ak-sg-h.ak-sg-tall .ak-sg-top, ${B} .ak-sg-h.ak-sg-tall .ak-sg-hang{transform-origin:0 ${n(-H.L - TALL + 2)}px}
${B} .ak-sg-h .ak-sg-sway{transform-origin:0 ${-H.gripLen}px}
${B} .ak-sg-p .ak-sg-sway{transform-origin:0 ${-P.gripLen}px}
@keyframes ak-std-hang{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
@keyframes ak-std-flap{from{transform:rotate(-1.6deg) skewX(1.5deg)}to{transform:rotate(1.6deg) skewX(-1.5deg)}}
@keyframes ak-std-swing{0%,100%{transform:rotate(-2.4deg)}50%{transform:rotate(2.4deg)}}
@keyframes ak-std-step{0%,100%{transform:rotate(-.9deg) translateY(.15px)}50%{transform:rotate(.9deg) translateY(-.15px)}}
@keyframes ak-std-drift{from{transform:translateX(-.6px)}to{transform:translateX(.6px)}}
@keyframes ak-std-run{to{transform:translateX(-${FOLD.len}px)}}
`);
  }

  // ---------- drzewce, okucia, zwieńczenia ----------
  const woodOf = (tier) => (tier === 'poor' ? 'ak-sg-wood-p' : tier === 'royal' ? 'ak-sg-wood-r' : 'ak-sg-wood');
  function pole(tier, L, hero) {
    const w = hero ? 0.4 : 0.34;
    const fill = woodOf(tier);
    if (tier === 'poor') {
      // Nieheblowany, krzywy kij z sękami i odciętymi gałązkami; bez okuć.
      const k = (y) => n(0.28 * Math.sin(y * 0.19) + 0.12 * Math.sin(y * 0.53));
      const pts = line(0, -L, 10, (y) => y);
      const left = pts.map((y) => `${n(+k(y) - w)},${n(y)}`);
      const right = pts.slice().reverse().map((y) => `${n(+k(y) + w * 0.92)},${n(y)}`);
      return `<path d="M${left.join('L')}L${right.join('L')}Z" fill="url(#${fill})" stroke="#2a2118" stroke-width=".06"/>`
        + `<path d="M${k(-11)},-11 l-.9,-1.1 M${k(-27)},-27 l.85,-1.2 M${k(-L + 6)},${-L + 6} l-.7,-.9" stroke="#5a4a34" stroke-width=".3" stroke-linecap="round"/>`
        + `<ellipse cx="${k(-19)}" cy="-19" rx=".3" ry=".42" fill="#2e2418"/><ellipse cx="${k(-34)}" cy="-34" rx=".26" ry=".36" fill="#2e2418"/>`;
    }
    const top = -L;
    let s = `<path d="M${-w},-2.2 L${-w * 0.8},${top} Q0,${top - 0.3} ${w * 0.8},${top} L${w},-2.2 Z" fill="url(#${fill})"/>`
      + `<path d="M-.1,-5 L-.06,${top + 14} M.13,-12 L.08,${top + 4}" stroke="#120802" stroke-width=".06" opacity=".55" fill="none"/>`;
    // Sauroter: brązowy grot stopki (2,2 u), przy wbiciu wchodzi w ziemię.
    s += `<path d="M${-w - 0.08},-2.4 L${w + 0.08},-2.4 L${w * 0.6},-1.1 L0,0 L${-w * 0.6},-1.1 Z" fill="url(#${tier === 'royal' ? 'ak-sg-au' : 'ak-sg-bz'})" stroke="#2c1a08" stroke-width=".05"/>`
      + `<path d="M${-w - 0.1},-2.55 H${w + 0.1}" stroke="#2c1a08" stroke-width=".18"/>`;
    if (tier === 'rich') {
      // Okute drzewce: brązowe obręcze przy chwycie i pod zwieńczeniem.
      for (const y of [-(hero ? GEO.hero.gripLen : GEO.helper.gripLen) - 1.6, -(hero ? GEO.hero.gripLen : GEO.helper.gripLen) + 1.6, top + 3.2]) {
        s += `<rect x="${-w - 0.07}" y="${n(y - 0.35)}" width="${n(2 * w + 0.14)}" height=".7" rx=".12" fill="url(#ak-sg-bz)"/>`;
      }
    }
    if (tier === 'royal') {
      // Złocone drzewce: złote opaski co kilka u na ciemnym, polerowanym drewnie.
      for (let y = -5; y > top + 2; y -= 5.2) s += `<rect x="${-w - 0.05}" y="${n(y - 0.5)}" width="${n(2 * w + 0.1)}" height="1" fill="url(#ak-sg-au)"/>`;
      s += `<path d="M${-w * 0.2},-3 L${-w * 0.15},${top + 1}" stroke="#fbe9b0" stroke-width=".07" opacity=".45"/>`;
    }
    return s;
  }
  function finial(tier, L) {
    const t = -L;
    if (tier === 'poor') return `<path d="M-.3,${t + 0.2} L0,${t - 0.7} L.32,${t + 0.1} Z" fill="#6a5a40"/>`; // ścięty czubek kija
    if (tier === 'modest') {
      // Brązowy liść na tulei.
      return `<path d="M-.42,${t + 0.6} H.42 L.36,${t - 0.4} H-.36 Z" fill="url(#ak-sg-bz)"/>`
        + `<path d="M0,${t - 3.6} C.85,${t - 2.7} .95,${t - 1.4} .34,${t - 0.4} H-.34 C-.95,${t - 1.4} -.85,${t - 2.7} 0,${t - 3.6} Z" fill="url(#ak-sg-bz)" stroke="#3c2710" stroke-width=".07"/>`
        + `<path d="M0,${t - 3.3} V${t - 0.6}" stroke="#f1d79a" stroke-width=".09" opacity=".75"/>`;
    }
    if (tier === 'rich') {
      // Grot włóczni z żeberkiem i tuleją z pierścieniem.
      return `<path d="M-.42,${t + 0.6} H.42 L.36,${t - 0.9} H-.36 Z" fill="url(#ak-sg-bz)"/><path d="M-.5,${t - 0.25} H.5" stroke="#3c2710" stroke-width=".2"/>`
        + `<path d="M0,${t - 5.6} C.7,${t - 4.5} 1.05,${t - 3.2} .8,${t - 1.9} L.34,${t - 0.9} H-.34 L-.8,${t - 1.9} C-1.05,${t - 3.2} -.7,${t - 4.5} 0,${t - 5.6} Z" fill="url(#ak-sg-bz)" stroke="#3c2710" stroke-width=".08"/>`
        + `<path d="M0,${t - 5.2} V${t - 1.1}" stroke="#f6dfa4" stroke-width=".11" opacity=".8"/>`;
    }
    // Dokana: dwie złote belki pionowe połączone dwiema poprzecznymi — znak Dioskurów (bez liter).
    const up = (x) => `<rect x="${n(x - 0.28)}" y="${t - 5.4}" width=".56" height="5.2" rx=".12" fill="url(#ak-sg-au)" stroke="#5a3c0c" stroke-width=".06"/>`;
    const bar = (y) => `<rect x="-1.75" y="${n(y - 0.26)}" width="3.5" height=".52" rx=".1" fill="url(#ak-sg-au)" stroke="#5a3c0c" stroke-width=".06"/>`;
    return `<path d="M-.44,${t + 0.6} H.44 L.4,${t - 0.3} H-.4 Z" fill="url(#ak-sg-au)"/>`
      + bar(t - 0.45) + up(-1.2) + up(1.2) + bar(t - 2.6) + bar(t - 4.9)
      + `<circle cx="-1.2" cy="${t - 5.75}" r=".42" fill="url(#ak-sg-au)"/><circle cx="1.2" cy="${t - 5.75}" r=".42" fill="url(#ak-sg-au)"/>`;
  }
  // Poprzeczka bohatera (13 u) z wiązaniem na krzyż; zawieszona tuż pod zwieńczeniem.
  function crossbar(tier, y) {
    const x = GEO.hero.bar;
    const fill = tier === 'poor' ? 'ak-sg-wood-p' : woodOf(tier);
    let s = `<path d="M${-x},${n(y - 0.24)} Q0,${n(y - 0.34)} ${x},${n(y - 0.24)} L${x},${n(y + 0.24)} Q0,${n(y + 0.16)} ${-x},${n(y + 0.24)} Z" fill="url(#${fill})"/>`;
    s += `<path d="M${-x},${n(y - 0.05)} H${x}" stroke="#fff0d0" stroke-width=".07" opacity=".25"/>`;
    // Wiązania płata: rzemyk albo brązowe / złote kółka.
    const ring = tier === 'poor' || tier === 'modest' ? null : tier === 'rich' ? 'ak-sg-bz' : 'ak-sg-au';
    for (const u of [-1, -0.5, 0, 0.5, 1]) {
      const tx = n(GEO.hero.hw * u * 0.98);
      s += ring
        ? `<ellipse cx="${tx}" cy="${n(y + 0.28)}" rx=".28" ry=".5" fill="none" stroke="url(#${ring})" stroke-width=".16"/>`
        : `<path d="M${tx},${n(y - 0.3)} V${n(y + 0.75)}" stroke="${tier === 'poor' ? '#6f5d3f' : '#7d6240'}" stroke-width=".28" stroke-linecap="round"/>`;
    }
    // Zakończenia poprzeczki i jej zawieszenie na drzewcu.
    if (tier === 'poor') s += `<path d="M-.5,${n(y - 0.5)} L.5,${n(y + 0.5)} M.5,${n(y - 0.5)} L-.5,${n(y + 0.5)}" stroke="#7a6848" stroke-width=".28" stroke-linecap="round"/>`;
    else {
      const m = tier === 'modest' || tier === 'rich' ? 'ak-sg-bz' : 'ak-sg-au';
      s += `<rect x="-.5" y="${n(y - 0.5)}" width="1" height="1" rx=".18" fill="url(#${m})"/>`;
      s += `<circle cx="${-x - 0.15}" cy="${n(y)}" r="${tier === 'modest' ? 0.3 : 0.42}" fill="url(#${m})"/><circle cx="${x + 0.15}" cy="${n(y)}" r="${tier === 'modest' ? 0.3 : 0.42}" fill="url(#${m})"/>`;
    }
    return s;
  }

  // ---------- napisy ----------
  // Szerokości Cinzel 700 w em (z flagi Aten): długa nazwa najpierw maleje, potem zwęża się przez textLength.
  const CINZEL = { a: 0.64, b: 0.6, c: 0.68, d: 0.75, e: 0.56, f: 0.53, g: 0.73, h: 0.75, i: 0.35, j: 0.34, k: 0.67, l: 0.55, m: 0.86, n: 0.78, o: 0.78, p: 0.59, q: 0.77, r: 0.66, s: 0.51, t: 0.6, u: 0.7, v: 0.64, w: 0.87, x: 0.65, y: 0.64, z: 0.61, A: 0.72, B: 0.67, C: 0.78, D: 0.83, E: 0.63, F: 0.6, G: 0.84, H: 0.86, I: 0.39, J: 0.38, K: 0.76, L: 0.62, M: 0.95, N: 0.86, O: 0.88, P: 0.66, Q: 0.88, R: 0.75, S: 0.58, T: 0.67, U: 0.82, V: 0.73, W: 0.97, X: 0.73, Y: 0.7, Z: 0.66, 0: 0.65, 1: 0.39, 2: 0.62, 3: 0.56, 4: 0.62, 5: 0.55, 6: 0.63, 7: 0.54, 8: 0.6, 9: 0.63, ' ': 0.25, '.': 0.22, '-': 0.38 };
  const widthOf = (s) => [...s].reduce((w, ch) => w + (CINZEL[ch] ?? 0.66), 0);
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  // Te same znaki dostawców co na flagach Aten (użytkownik poznaje dostawcę w obu stylach).
  const MONOGRAM = { claude: 'C', codex: 'X', antigravity: 'A', gemini: 'G', deepseek: 'D', mistral: 'M', llama: 'L', meta: 'L', qwen: 'Q', grok: 'Gr', grog: 'Gr' };
  const monogram = (vendor) => {
    const v = String(vendor || 'claude').toLowerCase();
    const key = Object.keys(MONOGRAM).find((k) => v.includes(k));
    return key ? MONOGRAM[key] : esc((v.replace(/[^a-z0-9]/g, '')[0] || 'C').toUpperCase());
  };

  // Effort: pięć falerów (krążków) pod tabliczką; wypełnione od bladej żółci do czerwieni, puste — matowy brąz.
  const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
  const HEAT = ['#e9dc9c', '#e8b84a', '#e08a35', '#cf4f2b', '#a3201b'];
  function phalerae(tier, effort, y, hero) {
    const lvl = EFFORTS.indexOf(effort);
    if (lvl < 0) return '';
    const r = hero ? 0.7 : 0.62;
    const gap = r * 2.5;
    let s = '';
    const xs = HEAT.map((_, i) => (i - 2) * gap);
    if (tier === 'poor') {
      // Bez ramki: gliniane paciorki na sznurku przewieszonym pod deską.
      s += `<path d="M${n(xs[0] - r)},${n(y - 0.9)} Q0,${n(y + 0.5)} ${n(xs[4] + r)},${n(y - 0.9)}" fill="none" stroke="#6f5d3f" stroke-width=".16"/>`;
      xs.forEach((x, i) => {
        const yy = y - 0.9 + 1.4 * (1 - ((x / (xs[4] + r)) ** 2)) * 0.5 + 0.2;
        s += `<circle cx="${n(x)}" cy="${n(yy)}" r="${n(r * 0.86)}" fill="${i <= lvl ? HEAT[i] : '#8a7656'}" opacity="${i <= lvl ? 1 : 0.45}" stroke="#2a1a0a" stroke-width=".07"/>`;
      });
      return `<g class="ak-sg-eff">${s}</g>`;
    }
    // Brązowa listwa, z niej krążki na krótkich drucikach.
    const bar = tier === 'royal' ? 'ak-sg-au' : 'ak-sg-bz';
    s += `<rect x="${n(xs[0] - r - 0.4)}" y="${n(y - 0.95)}" width="${n(xs[4] - xs[0] + 2 * r + 0.8)}" height=".36" rx=".14" fill="url(#${bar})"/>`;
    xs.forEach((x, i) => {
      const on = i <= lvl;
      s += `<path d="M${n(x)},${n(y - 0.62)} V${n(y - r + 0.05)}" stroke="#3c2710" stroke-width=".1"/>`
        + `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${on ? HEAT[i] : '#9a7a4a'}" opacity="${on ? 1 : 0.35}" stroke="${on ? '#3a1a06' : '#3c2710'}" stroke-width=".09"/>`
        + (on ? `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="url(#ak-sg-disc)"/>` : '');
    });
    return `<g class="ak-sg-eff">${s}</g>`;
  }

  // Tabliczka z nazwą modelu (y = górna krawędź), szerokość rośnie dla długich nazw do plateMax, dalej tekst się zwęża.
  // Zwraca [svg, dolna krawędź]. Cała w .ak-flip (symetryczna wobec x = 0): napis i światło zawsze jak dla twarzy w prawo.
  function plaque(tier, name, effort, y, G, hero) {
    const [w0, h] = G.plate;
    // Cinzel pisze małe litery kapitalikami, więc tabela CINZEL (×0,74) zaniżała szerokość i długie nazwy („GPT-5.6 Sol”)
    // wychodziły poza tabliczkę. Szacunek ×0,86, a długość napisu zawsze wymuszona (textLength): napis wypełnia
    // tabliczkę dokładnie, niezależnie od tego, czy krój zdążył się wczytać.
    const KW = 0.86;
    const em = widthOf(name);
    const fs = Math.max(G.fs[0], Math.min(G.fs[1], (w0 - 1.6) / (em * KW)));
    const need = em * fs * KW + 1.8;
    const w = Math.min(G.plateMax, Math.max(w0, need));
    const room = w - 1.6;
    const fit = ` textLength="${n(Math.min(room, em * fs * KW))}" lengthAdjust="spacingAndGlyphs"`;
    const x = -w / 2;
    let s = '';
    if (tier === 'poor') {
      // Bielona deska z napisem malowanym pędzlem, na sznurku.
      s += `<path d="M${n(x)},${n(y + 0.2)} L${n(-x - 0.1)},${n(y)} L${n(-x)},${n(y + h)} L${n(x + 0.15)},${n(y + h + 0.15)} Z" fill="url(#ak-sg-board)" stroke="#4a3a24" stroke-width=".1"/>`
        + `<path d="M${n(x + 0.6)},${n(y + h * 0.3)} H${n(x + w * 0.4)} M${n(x + w * 0.55)},${n(y + h * 0.78)} H${n(-x - 0.7)}" stroke="#8a7050" stroke-width=".07" opacity=".7"/>`;
    } else {
      const face = 'ak-sg-plate';
      s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${h}" rx=".3" fill="url(#${face})" stroke="#4a3010" stroke-width=".1"/>`
        + `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${h}" rx=".3" fill="url(#ak-sg-bevel)"/>`;
      if (tier === 'rich') s += `<rect x="${n(x + 0.38)}" y="${n(y + 0.36)}" width="${n(w - 0.76)}" height="${n(h - 0.72)}" rx=".18" fill="none" stroke="#6a4a1c" stroke-width=".09" opacity=".85"/>`;
      if (tier === 'royal') {
        s += `<rect x="${n(x - 0.25)}" y="${n(y - 0.25)}" width="${n(w + 0.5)}" height="${n(h + 0.5)}" rx=".42" fill="none" stroke="url(#ak-sg-au)" stroke-width=".42"/>`
          + `<rect x="${n(x + 0.12)}" y="${n(y + 0.12)}" width="${n(w - 0.24)}" height="${n(h - 0.24)}" rx=".22" fill="none" stroke="${CRIMSON}" stroke-width=".2"/>`;
      }
      // Nity w rogach.
      for (const sx of [x + 0.42, -x - 0.42]) s += `<circle cx="${n(sx)}" cy="${n(y + h / 2)}" r=".16" fill="#5a3c14"/>`;
    }
    const ty = y + h / 2 + fs * 0.35;
    s += `<text class="ak-sg-t" y="${n(ty)}" font-size="${n(fs)}"${fit} fill="${INK_DARK}">${esc(name)}</text>`;
    let bottom = y + h;
    const eff = phalerae(tier, effort, bottom + 1.35, hero);
    if (eff) bottom += 2.1;
    return [`<g class="ak-flip">${s}${eff}</g>`, bottom, w];
  }
  // Sznurki tabliczki: dwa od zaczepu (y0) do górnej krawędzi tabliczki (y1).
  const cords = (tier, xs, y0, y1, plateW) => {
    const tone = tier === 'poor' ? '#6f5d3f' : tier === 'royal' ? '#8a6a24' : '#4a3418';
    const px = plateW / 2 - 1.1;
    return xs.map((x, i) => `<path d="M${n(x)},${n(y0)} L${n(i ? px : -px)},${n(y1 + 0.15)}" stroke="${tone}" stroke-width=".14" fill="none"/>`).join('');
  };

  // ---------- kopczyk przy wbitym drzewcu ----------
  function ground(tier) {
    const back = '<ellipse cx=".4" cy=".2" rx="3.6" ry="1.2" fill="#1a1006" opacity=".28"/><ellipse cx="-1.4" cy=".1" rx="2.2" ry=".6" fill="#120b04" opacity=".18"/>';
    let front = '<path d="M-1.9,.35 C-1.6,-.45 -.7,-.95 0,-.95 C.8,-.95 1.7,-.4 2,.35 C1,.7 -1,.7 -1.9,.35 Z" fill="url(#ak-sg-earth)" stroke="#3a2c18" stroke-width=".07"/>'
      + '<path d="M-.9,-.35 l.3,.1 M.6,-.6 l.35,.05 M1.2,-.1 l.25,.12" stroke="#2e2212" stroke-width=".1" stroke-linecap="round"/>';
    if (tier === 'rich' || tier === 'royal') {
      // Dwa polne kamienie klinują drzewce.
      front += '<path d="M-2.6,.4 L-2.8,-.3 L-2.1,-.8 L-1.3,-.5 L-1.2,.35 Z" fill="#a39880" stroke="#4d4537" stroke-width=".07"/>'
        + '<path d="M1.5,.45 L1.6,-.35 L2.4,-.6 L3,-.15 L2.8,.4 Z" fill="#8f846c" stroke="#4d4537" stroke-width=".07"/>';
    }
    return { back, front };
  }

  // ---------- sztandar ----------
  let count = 0;
  function banner({ color, vendor = 'claude', model = '', effort = '', tier, hero = true, tall = false, lite = false } = {}) {
    const info = (() => { try { return window.modelInfo?.(vendor, model); } catch (e) { return null; } })();
    // Model nieznany (brak wpisu, inherit, <synthetic>): sam znak dostawcy, bez tabliczki i falerów.
    const name = !model || info?.id === null ? '' : String(info?.label || model);
    const rank = CUT[tier] ? tier : CUT[info?.tier] ? info.tier : 'modest';
    const kind = hero === false ? 'p' : 'h';
    const G = kind === 'h' ? GEO.hero : GEO.helper;
    // tall: sztandar niesiony przez straż króla — drzewce dłuższe o TALL, żeby tabliczka wisiała nad grzebieniami straży.
    const big = !!tall && kind === 'h' && rank !== 'poor';
    const L = (rank === 'poor' ? G.Lpoor : G.L) + (big ? TALL : 0);
    const p = paint(color, rank);
    sharedDefs();
    baseCss();
    if (kind === 'h') heroCss(rank); else helperCss(rank);
    const id = `ak-sg-${++count}`;
    const d = -((count * 2.399) % 7.3); // każdy sztandar w innej fazie
    const mark = monogram(vendor);
    const wide = mark.length > 1;
    const f = ground(rank);
    const px = rank === 'poor' ? G.plant + (kind === 'h' ? 1.5 : 1.2) : G.plant; // ubogi wbija kij krzywo, bliżej
    const metal = `<g class="ak-flip">${pole(rank, L, kind === 'h')}${finial(rank, L)}</g>`;
    let top = '';

    if (kind === 'h') {
      // Płat bohatera: poprzeczka 2 u pod szczytem, płat, pod nim tabliczka na sznurkach i falery.
      const g = G;
      const c = CUT[rank];
      const yb = -L + 2;
      const shape = vOutline(g, c, 0, false);
      const edge = vHem(g, c, 0, false);
      const inner = `<rect class="ak-sg-fold" x="-14" y="-.5" width="30" height="${g.h + 2}" fill="url(#ak-sg-fold)"/>`
        + `<rect x="-8" y="0" width="16" height="${g.h + 0.6}" fill="url(#ak-sg-shade)"/>`
        + `<path d="${shape}" fill="url(#w-fd)"/>`;
      let band = '';
      const hemPath = (attrs) => `<path class="ak-sg-b ak-sg-a" d="${edge}" fill="none" stroke-linejoin="round" ${attrs}/>`;
      if (rank === 'poor') band = '';
      else if (rank === 'modest') band = hemPath(`stroke="${p.hem}" stroke-width=".22" opacity=".75"`);
      else if (rank === 'rich') band = hemPath(`stroke="#3a2406" stroke-width=".6" opacity=".55"`) + hemPath(`stroke="url(#ak-sg-au)" stroke-width=".36"`);
      else band = hemPath(`stroke="url(#ak-sg-au)" stroke-width=".7"`) + hemPath(`stroke="${CRIMSON}" stroke-width=".36"`) + hemPath(`stroke="#f6e19c" stroke-width=".1" stroke-dasharray=".5 .4"`);
      let tassels = '';
      if (c.fringe) {
        const thr = vFringe(g, c, 0, false);
        const thread = (stroke, w) => `<path class="ak-sg-r ak-sg-a" d="${thr}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
        tassels = rank === 'rich' ? thread(mix(p.cloth, '#150b05', 0.45), 0.3) + thread('url(#ak-sg-au)', 0.16)
          : thread(CRIMSON, 0.38) + thread('url(#ak-sg-au)', 0.2);
      }
      // Łata na ubogim płótnie, przyszyta grubym ściegiem.
      const patch = rank === 'poor'
        ? `<g transform="translate(3.4,4.2) rotate(-6)"><rect x="-1.4" y="-1.2" width="2.8" height="2.4" fill="${mix(p.cloth, '#6e5a3c', 0.3)}"/><rect x="-1.25" y="-1.05" width="2.5" height="2.1" fill="none" stroke="${mix(p.cloth, '#1a0f06', 0.55)}" stroke-width=".12" stroke-dasharray=".38 .3"/></g>`
        : '';
      const my = (g.h - g.notch) * 0.46 + 0.4; // znak w górnej połowie płata
      const size = wide ? g.mono * 0.82 : g.mono;
      const sign = `<g class="ak-flip"><text class="ak-sg-m" y="${n(my + size * 0.35)}" font-size="${n(size)}" fill="${p.sign}" stroke="${p.sign}" stroke-width=".08">${mark}</text>`
        + (rank === 'poor' ? '' : `<path d="M-2.6,${n(my + size * 0.55)} H2.6" stroke="${p.sign}" stroke-width=".16" opacity=".6"/>`) + '</g>';
      const cloth = `<g transform="translate(0,${n(yb)})"><g class="ak-sg-cloth">`
        + `<clipPath id="${id}"><path class="ak-sg-s ak-sg-a" d="${shape}"/></clipPath>`
        + tassels
        + `<path class="ak-sg-s ak-sg-a" d="${shape}" fill="${p.cloth}" stroke="${p.edge}" stroke-width=".14" stroke-linejoin="round"/>`
        // splot na wierzchu (przechodzi też przez znak); w trybie lekkim bez niego
        + `<g clip-path="url(#${id})">${inner}${patch}${sign}${lite ? '' : `<rect x="-8" y="-.5" width="16" height="${g.h + 1}" fill="url(#ak-sg-weave)" opacity=".75"/>`}</g>`
        + band
        + `</g></g>`;
      // Tabliczka wisi na sznurkach przypiętych do dołu płata (rogi wycięcia przy u = ±0,6).
      let plq = '';
      if (name) {
        const hang = yb + g.h * vBot(g, 0.6) + 0.1;
        const [svg, , w] = plaque(rank, name, effort, yb + g.h + 0.9, g, true);
        plq = `<g class="ak-sg-plq">${cords(rank, [-g.hw * 0.6, g.hw * 0.6], hang - 0.6, yb + g.h + 0.9, w)}${svg}</g>`;
      }
      top = `<g class="ak-sg-top"><g class="ak-flip">${crossbar(rank, yb)}</g><g class="ak-sg-hang">${plq}${cloth}</g></g>`;
    } else {
      // Proporczyk pomocnika przywiązany do drzewca; tabliczka wisi na kołku pod nim.
      const shape = penOutline(G, L, 0, 'calm', rank === 'poor');
      const [mx, my] = penMono(G, L, 'calm', rank === 'poor');
      const size = wide ? G.mono * 0.82 : G.mono;
      const y0 = penY0(G, L);
      const lash = `<path d="M-.5,${n(y0 - 0.2)} L.5,${n(y0 + 0.4)} M-.5,${n(y0 + G.penH - 0.3)} L.5,${n(y0 + G.penH + 0.3)}" stroke="${rank === 'poor' ? '#6f5d3f' : '#7d6240'}" stroke-width=".26" stroke-linecap="round"/>`;
      const pen = `<g class="ak-sg-pen"><clipPath id="${id}"><path class="ak-sg-s ak-sg-a" d="${shape}"/></clipPath>`
        + `<path class="ak-sg-s ak-sg-a" d="${shape}" fill="${p.cloth}" stroke="${p.edge}" stroke-width=".13" stroke-linejoin="round"/>`
        + `<g clip-path="url(#${id})"><rect class="ak-sg-fold" x="-16" y="${n(y0 - 12)}" width="32" height="26" fill="url(#ak-sg-fold)" transform="rotate(-28 0 ${n(y0)})"/>`
        + `${lite ? '' : `<rect x="-16" y="${n(y0 - 12)}" width="32" height="26" fill="url(#ak-sg-weave)" opacity=".75"/>`}</g>`
        + `<g class="ak-sg-pm" transform="translate(${n(mx)},${n(my)})"><g class="ak-flip"><text class="ak-sg-m" y="${n(size * 0.35)}" font-size="${n(size)}" fill="${p.sign}" stroke="${p.sign}" stroke-width=".07">${mark}</text></g></g>`
        + lash + `</g>`;
      let plq = '';
      if (name) {
        const peg = y0 + G.penH + 0.9;
        const [svg, , w] = plaque(rank, name, effort, peg + 1.7, G, false);
        plq = `<g class="ak-sg-top"><g class="ak-flip"><path d="M-.9,${n(peg)} H.9" stroke="url(#${rank === 'poor' ? 'ak-sg-wood-p' : 'ak-sg-bz'})" stroke-width=".42" stroke-linecap="round"/></g>`
          + `<g class="ak-sg-hang"><g class="ak-sg-plq">${cords(rank, [-0.7, 0.7], peg, peg + 1.7, w)}${svg}</g></g></g>`;
      }
      top = pen + plq;
    }

    return `<g class="ak-sg ak-sg-${kind} ak-sg-${kind}-${rank}${big ? ' ak-sg-tall' : ''}" style="--ak-sgd:${n(d)}s">`
      + `<g class="ak-sg-foot" transform="translate(${n(px)},0)">${f.back}</g>`
      + `<g class="ak-sg-mast"><g class="ak-sg-sway">${metal}${top}</g></g>`
      + `<g class="ak-sg-foot" transform="translate(${n(px)},0)">${f.front}</g>`
      + `</g>`;
  }

  R.banner = banner;
  // Geometria dla klipów chodu i eskorty: chwyt drzewca w dalszej dłoni (układ postaci) i jego pochylenie (stopnie, szczyt
  // do tyłu), jak cfg.pole / cfg.poleTilt w KISRig.gait.
  R.standard = {
    tilt: TILT,
    grip: { hero: GEO.hero.grip.slice(), helper: GEO.helper.grip.slice() },
    gripLen: { hero: GEO.hero.gripLen, helper: GEO.helper.gripLen },
    plant: { hero: GEO.hero.plant, helper: GEO.helper.plant },
    slung: { hero: GEO.hero.slung.slice(), helper: GEO.helper.slung.slice() },
    contrast: (face = PLATE_FACE.bronze) => ratio(face, INK_DARK),
  };
})();
