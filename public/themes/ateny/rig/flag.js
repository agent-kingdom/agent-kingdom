'use strict';
// Ateny: flaga drużyny, tkany semeion na drzewcu (docs/RIG.md §Ateny). AtRig.banner({ color, vendor, model, tier })
// zwraca napis SVG do kości `banner`: drzewce z poprzeczką, płat w kolorze drużyny, znak dostawcy i nazwa modelu (tekst
// wektorowy, czytelny po zbliżeniu, nigdy lustrzany). Układ jak w lalce: stopy w (0,0), postać patrzy w +x, u = jednostka.
//
// Dwa położenia ustawia sam CSS (reguły niżej, wstrzykiwane raz):
//   przy pracy   drzewce x = -11 w kamiennej podstawce za postacią, płat wisi i lekko faluje;
//   w marszu     .act-walk i .act-carry: drzewce w dalszej dłoni, chwyt [6,5; -24], stopa nad ziemią, płat powiewa do tyłu.
// Silnik przerywa noszenie w pętli (harbor, treasury) na 1,4 do 1,6 s, więc wbicie flagi ma opóźnienie 1,8 s: krótki postój
// nie przestawia drzewca i nie miga podstawką, a dojście do stanowiska kończy się wbiciem.
//
// Kształt płata jest liczony z jednej powierzchni P(u, v, faza), a CSS animuje prawdziwe `d: path(...)` obrysu, bordiury
// i frędzli, więc tkanina naprawdę faluje (klatki liczą się raz, zero JS w klatce). Odchylenie do tyłu to skos całego płata
// z przejściem, dzięki czemu po zatrzymaniu płat opada jak wahadło; fałdy to paski gradientu przesuwane pod obrysem.
(() => {
  const TAU = Math.PI * 2;
  const n = (v) => String(Math.round(v * 100) / 100);
  const SEL = 'html[data-theme="ateny"]';
  const HELD = '.w:is(.act-walk, .act-carry)'; // drzewce w dłoni
  const WINDY = '.w:is(.act-walk, .act-carry, .act-sail)'; // płat na wietrze (łódź płynie, więc też)
  const PLANT_DELAY = 1.8; // s, dłużej niż postój przy noszeniu w pętli
  const POLE_X = -11;
  const GRIP = [6.5, -24];
  const FOOT_Y = GRIP[1] + 22; // stopa drzewca w marszu, 2 u nad ziemią
  const SOCKET_Y = -1.7; // tu drzewce wchodzi w podstawkę
  // W dłoni drzewce kończy się nad kolanem (11 u nad ziemią), a nie przy stopach: ciemna kreska sięgająca ziemi między
  // nogami czytała się na mapie jak trzecia noga. Dolny odcinek (rfl-low) widać tylko w podstawce, okucie idzie w górę.
  const LOW_Y = -9;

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
  // Względna jasność i kontrast według WCAG 2, tak jak inkOn w theme.js.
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
  const GOLD = '#f6e19c';
  const PURPLE = '#4c1157';
  const inkOn = (c) => (ratio(c, INK_DARK) > ratio(c, INK_LIGHT) ? INK_DARK : INK_LIGHT);
  // Wełna w kolorze pasa pod nazwą: płat odsunięty od tuszu, aż napis ma co najmniej 6,5 : 1 także w cieniu fałdy.
  const plateFor = (cloth, ink) => {
    const to = ink === INK_DARK ? '#fff6e2' : '#140a04';
    let t = 0.14;
    while (t < 0.86 && ratio(mix(cloth, to, t), ink) < 6.5) t += 0.04;
    return mix(cloth, to, t);
  };

  // Barwy jednej flagi. Płótno ubogiej flagi jest spłowiałe, ale wciąż niesie odcień drużyny.
  function paint(color, tier) {
    const team = HEX.test(String(color)) ? String(color).toLowerCase() : '#8a7a5a';
    const cloth = tier === 'poor' ? mix(team, '#b7aa8d', 0.36) : team;
    const ink = inkOn(cloth);
    const dark = lum(cloth) < 0.05;
    return {
      team,
      cloth,
      ink,
      plate: plateFor(cloth, ink),
      dark,
      deep: mix(cloth, '#150b05', 0.62),
      lit: mix(cloth, dark ? '#c9d0e6' : '#fff3d6', dark ? 0.62 : 0.55),
      edge: dark ? mix(cloth, '#7f8798', 0.42) : mix(cloth, '#1a0f06', 0.55),
      // Znak dostawcy na bogatych flagach złoty, jeśli złoto ma 4,2 : 1 (na grzbiecie fałdy w świetle zostaje ponad 3, próg
      // WCAG dla dużego znaku), inaczej tusz.
      sign: tier !== 'poor' && tier !== 'modest' && ratio(cloth, GOLD) >= 4.2 ? GOLD : ink,
    };
  }

  // ---------- kształt płata ----------
  const CUT = {
    // hw: pół szerokości, top: górna krawędź, h: wysokość, ripple i sway: fala w spoczynku, rest: czas wahnięcia w s,
    // text: szerokość pola na nazwę (wewnątrz bordiury).
    poor: { hw: 8.2, top: -54.9, h: 14.2, ripple: 0.42, sway: 0.72, rest: 5.4, text: 14, fray: [0, 0.5, -0.1, 0.62, 0.06, 0.34, -0.22, 0.46, 0.08, 0.72, -0.08, 0.38, 0], fringe: null },
    modest: { hw: 8.5, top: -54.9, h: 14.8, ripple: 0.34, sway: 0.58, rest: 6.2, text: 13.6, fringe: { n: 30, len: 1.05 } },
    rich: { hw: 8.5, top: -54.9, h: 14.8, ripple: 0.3, sway: 0.5, rest: 6.8, text: 13, fringe: { n: 34, len: 1.4 } },
    royal: { hw: 8.6, top: -54.9, h: 14.9, ripple: 0.26, sway: 0.44, rest: 7.4, text: 12.6, fringe: { n: 34, len: 1.55 } },
  };

  // Punkt powierzchni: u od -1 (tył) do 1 (przód), v od 0 (pod poprzeczką) do 1 (dół). Układ drzewca: x = 0 to oś drzewca.
  // Góra jest przywiązana do poprzeczki, więc fala rośnie ku dołowi. wind: fala biegnie od przodu ku tyłowi i rośnie.
  function point(c, u, v, ph, wind) {
    const low = v ** 1.35;
    const swell = Math.sin(u * 3.4 + ph) + 0.38 * Math.sin(u * 7.3 - 1.1 + 2 * ph);
    let x = c.hw * u * (1 - 0.03 * v) + 0.2 * v * Math.sin(u * 2.1 + 0.7) + c.sway * low * Math.sin(ph + u * 1.1);
    let y = c.top + c.h * v + 0.2 * v * Math.cos(u * 2.7 + 0.4) + c.ripple * low * swell;
    if (wind) {
      // t: 0 przy krawędzi nawietrznej, 1 przy zawietrznej. Dół ciągnie do tyłu bardziej niż góra, róg zawietrzny unosi się.
      const t = (1 - u) / 2;
      x += low * (0.32 * Math.sin(u * 4.6 + ph) - 1.5 - 1.9 * t * t) + 0.95 * t * v * Math.sin(v * 5 + 2 * ph);
      y += low * (0.34 + 1.5 * t) * 0.8 * Math.sin(u * 4.4 + ph) - 1.9 * t * low + 0.3 * low * Math.sin(u * 9 + 2 * ph + 0.6);
    }
    return [x, y];
  }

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

  // Obrys płata: góra z lekkimi łukami między wiązaniami, boki i dół z powierzchni. Dół ubogiego płótna jest postrzępiony.
  function outline(c, ph, wind) {
    const top = line(-1, 1, 8, (u) => {
      const [x, y] = point(c, u, 0, ph, wind);
      return [x, y + 0.24 * Math.abs(Math.sin(TAU * (u + 1)))];
    });
    const right = line(0, 1, 4, (v) => point(c, 1, v, ph, wind));
    const steps = c.fray ? c.fray.length - 1 : 10;
    const bottom = line(1, -1, steps, (u) => point(c, u, 1, ph, wind));
    if (c.fray) bottom.forEach((p, i) => { p[1] -= c.fray[i]; });
    const left = line(1, 0, 4, (v) => point(c, -1, v, ph, wind));
    const edge = c.fray
      ? `L${bottom.slice(1).map((p) => `${n(p[0])},${n(p[1])}`).join('L')}`
      : spline(bottom);
    return `M${n(top[0][0])},${n(top[0][1])}${spline(top)}${spline(right)}${edge}${spline(left)}Z`;
  }

  // Bordiura: prostokąt wsunięty w płat, leży na tej samej powierzchni, więc faluje razem z nim.
  function hem(c, ph, wind) {
    const [u, a, b] = [0.905, 0.06, 0.915];
    const top = line(-u, u, 4, (s) => point(c, s, a, ph, wind));
    const right = line(a, b, 3, (v) => point(c, u, v, ph, wind));
    const bottom = line(u, -u, 6, (s) => point(c, s, b, ph, wind));
    const left = line(b, a, 3, (v) => point(c, -u, v, ph, wind));
    return `M${n(top[0][0])},${n(top[0][1])}${spline(top)}${spline(right)}${spline(bottom)}${spline(left)}Z`;
  }

  // Frędzle: nitki z dolnej krawędzi, na wietrze ciągną do tyłu.
  function fringe(c, ph, wind) {
    let s = '';
    const { n: count, len } = c.fringe;
    for (let i = 0; i < count; i++) {
      const u = -1 + (2 * (i + 0.5)) / count;
      const [x, y] = point(c, u, 1, ph, wind);
      const jag = 0.8 + 0.2 * Math.sin(i * 2.4);
      const dx = (wind ? -0.55 * len : 0) + (wind ? 0.34 : 0.1) * Math.sin(ph * (wind ? 2 : 1) + i * 0.9);
      s += `M${n(x)},${n(y - 0.12)}L${n(x + dx)},${n(y + len * jag * (wind ? 0.82 : 1))}`;
    }
    return s;
  }

  // Kita ostatniego stopnia: końskie włosie wychodzi spod grotu, unosi się i spada ku tyłowi; na wietrze prostuje się.
  function plumeSpine(t, ph, wind, off = 0) {
    const w = wind ? 1 : 0;
    const x = -0.15 - (8.2 + 1.7 * w) * t + (0.14 + 0.4 * w) * t * t * Math.sin(ph) * 2;
    const arc = 2.2 * Math.sin(Math.PI * Math.min(t * 1.32, 1));
    const fall = (3.9 - 2.5 * w) * t ** 2.1;
    const y = -57.3 - arc + fall + (0.1 + 0.26 * w) * t * Math.sin(t * 7 + ph);
    return [x, y + off * (1 - t * 0.7)];
  }
  function plume(ph, wind) {
    const width = (t) => 0.26 + 1.2 * Math.sin(Math.PI * t ** 0.6) * (1 - 0.2 * t);
    const up = line(0, 1, 7, (t) => plumeSpine(t, ph, wind, -width(t)));
    const down = line(1, 0, 7, (t) => plumeSpine(t, ph, wind, width(t)));
    return `M${n(up[0][0])},${n(up[0][1])}${spline(up)}${spline(down)}Z`;
  }
  // Pasma włosia na kicie: dwie jaśniejsze nitki wzdłuż grzbietu.
  function plumeHair(ph, wind) {
    let s = '';
    for (const off of [-0.62, -0.1, 0.46]) {
      const p = line(0.04, 0.9, 5, (t) => plumeSpine(t, ph, wind, off));
      s += `M${n(p[0][0])},${n(p[0][1])}${spline(p)}`;
    }
    return s;
  }

  // ---------- gradienty, tekstury i wzory (wspólne, raz w dokumencie) ----------
  const NS = 'http://www.w3.org/2000/svg';
  let bank = null;
  const made = new Set();
  function addDefs(key, markup) {
    if (made.has(key)) return;
    made.add(key);
    if (!bank) {
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('id', 'rfl-defs');
      svg.setAttribute('width', '0');
      svg.setAttribute('height', '0');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      bank = document.createElementNS(NS, 'defs');
      svg.append(bank);
      (document.body || document.documentElement).append(svg);
    }
    const box = document.createElementNS(NS, 'svg');
    box.innerHTML = markup;
    bank.append(...box.childNodes);
  }
  const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('');
  const across = (id, list) => `<linearGradient id="${id}">${stops(list)}</linearGradient>`;
  const downward = (id, list) => `<linearGradient id="${id}" x2="0" y2="1">${stops(list)}</linearGradient>`;

  // Tkanina: osnowa i wątek w nieregularnych odstępach, grubsze przędze wełny. Kafel 6 × 6 u nie ma widocznego powtórzenia.
  function weave(id, step, dark, light, slubs) {
    const rnd = (i) => {
      const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
      return v - Math.floor(v);
    };
    let s = '';
    for (let i = 0, k = Math.round(6 / step); i < k; i++) {
      const p = n((i + 0.5) * step);
      s += `<path d="M0,${p}H6" stroke="#000" stroke-opacity="${n(dark * (0.5 + rnd(i) * 0.9))}" stroke-width="${n(step * 0.4)}"/>`;
      s += `<path d="M${p},0V6" stroke="#fff" stroke-opacity="${n(light * (0.5 + rnd(i + 40) * 0.9))}" stroke-width="${n(step * 0.34)}"/>`;
    }
    for (let i = 0; i < slubs; i++) {
      const [x, y, l] = [n(rnd(i + 80) * 5.4), n(rnd(i + 120) * 5.8), n(0.5 + rnd(i + 160) * 1.3)];
      s += `<path d="M${x},${y}h${l}" stroke="${i % 2 ? '#000' : '#fff'}" stroke-opacity=".16" stroke-width=".11" stroke-linecap="round"/>`;
    }
    return `<pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse">${s}</pattern>`;
  }

  function sharedDefs() {
    addDefs('shared', [
      across('rfl-wood', [[0, '#1f130a'], [0.3, '#4b3220'], [0.62, '#6d4b2f'], [0.8, '#3f2919'], [1, '#180e07']]),
      across('rfl-wood-p', [[0, '#3a3024'], [0.35, '#6e5e47'], [0.65, '#8a7757'], [1, '#332a1f']]),
      across('rfl-wood-r', [[0, '#120a06'], [0.3, '#38200f'], [0.6, '#6a3f1f'], [0.72, '#99704a'], [0.82, '#3f2412'], [1, '#0e0704']]),
      downward('rfl-bar', [[0, '#70503a'], [0.5, '#3f2919'], [1, '#1a0f07']]),
      across('rfl-gold', [[0, '#6e4a12'], [0.28, '#c9973b'], [0.52, '#f8e7a8'], [0.72, '#d6a845'], [1, '#6e4a12']]),
      `<linearGradient id="rfl-gold-w" gradientUnits="userSpaceOnUse" x1="-9" x2="9" y1="-55" y2="-40">${stops([[0, '#a97a24'], [0.3, '#f0d27c'], [0.5, '#b98a2e'], [0.72, '#f8e7a8'], [1, '#94691c']])}</linearGradient>`,
      across('rfl-bronze', [[0, '#3c2710'], [0.45, '#94693a'], [0.65, '#c29a62'], [1, '#3c2710']]),
      downward('rfl-stone-t', [[0, '#e0d6bd'], [1, '#b7ab90']]),
      across('rfl-stone-s', [[0, '#5d5444'], [0.55, '#8e836c'], [0.86, '#c0b49a'], [1, '#a3987f']]),
      across('rfl-marble-s', [[0, '#6c675b'], [0.5, '#a39c8b'], [0.84, '#d6cfbf'], [1, '#b7b0a0']]),
      downward('rfl-marble-t', [[0, '#e6dfcf'], [1, '#c0b8a6']]),
      across('rfl-plume', [[0, '#7a2a88'], [0.45, '#561461'], [1, '#2c0a33']]),
      weave('rfl-wool', 0.42, 0.07, 0.05, 16),
      weave('rfl-linen', 0.6, 0.1, 0.06, 22),
      weave('rfl-fine', 0.3, 0.055, 0.06, 8),
    ].join(''));
  }

  // Fałdy: okresowy pasek gradientu, doliny węższe od grzbietów. Kolor cienia i światła bierze się z płata, nie z czerni.
  const FOLD = { len: 13.3, f: (t) => Math.sin(TAU * t) + 0.62 * Math.sin(2 * TAU * t + 1.0) + 0.3 * Math.sin(3 * TAU * t + 0.4) };
  function foldGradient(id, fold, p, weight) {
    let s = '';
    const steps = 22;
    let max = 0;
    for (let i = 0; i < steps; i++) max = Math.max(max, Math.abs(fold.f(i / steps)));
    const [aD, aL] = p.dark ? [0.42, 0.2] : [0.3, 0.24];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const v = fold.f(t) / max;
      s += `<stop offset="${n(t)}" stop-color="${v < 0 ? p.deep : p.lit}" stop-opacity="${n(Math.abs(v) * (v < 0 ? aD : aL) * weight)}"/>`;
    }
    return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="${fold.len}" y1="0" y2="0" spreadMethod="repeat">${s}</linearGradient>`;
  }
  function clothDefs(p, tier, c) {
    const key = `${p.team.slice(1)}-${tier}`;
    addDefs(key, [
      `<linearGradient id="rfl-c-${key}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${c.top}" y2="${c.top + c.h}">${stops([[0, mix(p.cloth, p.deep, 0.55)], [0.09, p.cloth], [0.55, mix(p.cloth, p.lit, 0.1)], [0.9, p.cloth], [1, mix(p.cloth, p.deep, 0.32)]])}</linearGradient>`,
      foldGradient(`rfl-f-${key}`, FOLD, p, 1),
      `<linearGradient id="rfl-kd-${key}">${stops([[0, p.deep, 0], [0.5, p.deep, p.dark ? 0.7 : 0.55], [1, p.deep, 0]])}</linearGradient>`,
      `<linearGradient id="rfl-kl-${key}">${stops([[0, p.lit, 0], [0.5, p.lit, p.dark ? 0.34 : 0.42], [1, p.lit, 0]])}</linearGradient>`,
    ].join(''));
    return key;
  }

  // Układ fałd wiszącego płata: od każdego wiązania schodzi klin (ostry przy poprzeczce, szeroki i miękki na dole), obok
  // niego grzbiet w świetle, a między wiązaniami płat tworzy płytkie łuki. Wiszą w grupie, która kołysze się od góry.
  function drape(c, key) {
    let s = '';
    const y0 = c.top - 0.1;
    const y1 = c.top + c.h + 0.6;
    const lean = [-1.1, 0.5, -0.5, 0.9, 0.6];
    [-1, -0.5, 0, 0.5, 1].forEach((u, i) => {
      const x = c.hw * u;
      const j = lean[i];
      const wedge = (dx, half, fill) => `<path d="M${n(x + dx - 0.12)},${n(y0)}C${n(x + dx - 0.3)},${n(y0 + 5)} ${n(x + dx + j * 0.4 - half * 0.6)},${n(y0 + 10)} ${n(x + dx + j - half)},${n(y1)}H${n(x + dx + j + half)}C${n(x + dx + j * 0.4 + half * 0.6)},${n(y0 + 10)} ${n(x + dx + 0.3)},${n(y0 + 5)} ${n(x + dx + 0.12)},${n(y0)}Z" fill="url(#${fill})"/>`;
      s += wedge(0, 1.5, `rfl-kd-${key}`) + wedge(1.05, 1.15, `rfl-kl-${key}`);
    });
    // Płytkie łuki pod poprzeczką między wiązaniami.
    for (let i = 0; i < 4; i++) {
      const [a, b] = [c.hw * (-1 + i * 0.5), c.hw * (-0.5 + i * 0.5)];
      const m = (a + b) / 2;
      s += `<path d="M${n(a)},${n(y0)}Q${n(m)},${n(y0 + 3.1)} ${n(b)},${n(y0)}Q${n(m)},${n(y0 + 1.4)} ${n(a)},${n(y0)}Z" fill="url(#rfl-kd-${key})"/>`;
    }
    return s;
  }

  // ---------- CSS (raz na dokument), klatki płata raz na stopień ----------
  const FRAMES = 8;
  const css = (text) => {
    const el = document.createElement('style');
    el.textContent = text;
    document.head.append(el);
  };
  function keyframes(name, make) {
    let s = `@keyframes ${name}{`;
    for (let i = 0; i <= FRAMES; i++) s += `${n((i * 100) / FRAMES)}%{d:path("${make((TAU * (i % FRAMES)) / FRAMES)}")}`;
    return `${s}}`;
  }
  function tierCss(tier, c) {
    if (made.has(`css-${tier}`)) return;
    made.add(`css-${tier}`);
    const A = `${SEL} .rfl-${tier}`;
    const W = `${SEL} ${WINDY} .rfl-${tier}`;
    const layers = [['s', (ph, w) => outline(c, ph, w)], ['b', (ph, w) => hem(c, ph, w)]];
    if (c.fringe) layers.push(['r', (ph, w) => fringe(c, ph, w)]);
    if (tier === 'royal') layers.push(['k', plume], ['q', plumeHair]);
    let s = '';
    for (const [k, make] of layers) {
      s += keyframes(`rfl-${tier}-${k}0`, (ph) => make(ph, false)) + keyframes(`rfl-${tier}-${k}1`, (ph) => make(ph, true));
      s += `${A} .rfl-${k}{animation-name:rfl-${tier}-${k}0}${W} .rfl-${k}{animation-name:rfl-${tier}-${k}1}`;
    }
    s += `${A} .rfl-a{animation-duration:${c.rest}s}${W} .rfl-a{animation-duration:1.15s}`;
    css(`@media (prefers-reduced-motion: no-preference){${s}}`);
  }
  const FLIP = '.w[transform*="scale(-"] .rig-flip { transform: scaleX(-1); }';
  function baseCss() {
    if (made.has('css')) return;
    made.add('css');
    css(`
${FLIP}
.rig-flip { transform-origin: 0 0; }
.rfl text { font-family: Cinzel, 'EB Garamond', Georgia, serif; font-weight: 700; text-anchor: middle; }
.rfl-m { paint-order: stroke; stroke-linejoin: round; }

/* Położenia: przy pracy podstawka i drzewce za postacią, w marszu drzewce w dłoni. Do podstawki z opóźnieniem. */
${SEL} .rfl-mast {
  transform: translate(${POLE_X}px, 0) rotate(0deg);
  transform-origin: 0 ${GRIP[1] - FOOT_Y}px;
  transition: transform .55s cubic-bezier(.45, 0, .3, 1) ${PLANT_DELAY}s;
}
${SEL} ${HELD} .rfl-mast {
  transform: translate(${GRIP[0]}px, ${FOOT_Y}px) rotate(-2.6deg);
  transition: transform .4s cubic-bezier(.45, 0, .3, 1);
}
${SEL} .rfl-foot { opacity: 1; transition: opacity .4s linear ${PLANT_DELAY + 0.2}s; }
${SEL} ${HELD} .rfl-foot { opacity: 0; transition: opacity .2s linear; }
${SEL} .w.act-sail .rfl-foot { display: none; }
${SEL} .rfl-butt { opacity: 0; transition: opacity .1s linear ${PLANT_DELAY + 0.4}s; }
${SEL} ${HELD} .rfl-butt { opacity: 1; transition: opacity .1s linear; }
${SEL} ${HELD} .rfl .rfl-butt { transform: translate(0, ${n(LOW_Y - SOCKET_Y + 0.1)}px); }
${SEL} .rfl-low { opacity: 1; transition: opacity .1s linear ${PLANT_DELAY + 0.4}s; }
${SEL} ${HELD} .rfl-low { opacity: 0; transition: none; }

/* Na lektyce drzewce jest przymocowane do ramy: stoi tam, gdzie postawiła je grupa .lit-flag, bez podstawki. */
${SEL} .lit-flag .rfl-mast, ${SEL} ${HELD} .lit-flag .rfl-mast { transform: none; transition: none; }
${SEL} .lit-flag .rfl-foot, ${SEL} ${HELD} .lit-flag .rfl-foot { display: none; }
${SEL} .lit-flag .rfl-butt, ${SEL} ${HELD} .lit-flag .rfl-butt { opacity: 1; transition: none; transform: none; }
${SEL} .lit-flag .rfl-low, ${SEL} ${HELD} .lit-flag .rfl-low { opacity: 1; transition: none; }

/* Płat na wietrze odchyla się do tyłu, po zatrzymaniu wraca z wahnięciem. */
${SEL} .rfl-cloth {
  transform: skewX(0deg) scaleY(1);
  transform-origin: 0 -55px;
  transition: transform 1.25s cubic-bezier(.3, 1.7, .55, 1);
}
${SEL} ${WINDY} .rfl-cloth { transform: skewX(-9deg) scaleY(.975); transition: transform .5s ease-out; }
${SEL} .rfl-panel { transition: transform 1.25s cubic-bezier(.3, 1.7, .55, 1); }
/* Fala unosi dolny rąbek o ok. 1,4 u, a bordiura leży nad tkaniną: nazwa idzie wyżej i mniej się przechyla, inaczej rąbek zjada końcówkę (FABLE 5.). */
${SEL} ${WINDY} .rfl-panel { transform: skewY(3deg) skewX(-5deg) scaleY(.86); transition: transform .5s ease-out; }

@media (prefers-reduced-motion: no-preference) {
  .rfl-a {
    animation-timing-function: linear;
    animation-iteration-count: infinite;
    animation-delay: calc(var(--fl-d, 0s) + var(--rig-d, 0s));
  }
  ${SEL} .rfl-fold { animation: rfl-drift 7.1s ease-in-out infinite alternate; animation-delay: var(--fl-d, 0s); }
  ${SEL} .rfl-drape { animation: rfl-hang 5.3s ease-in-out infinite alternate; animation-delay: var(--fl-d, 0s); }
  ${SEL} ${WINDY} .rfl-fold { animation: rfl-run 2.3s linear infinite; }
  ${SEL} ${WINDY} .rfl-drape { animation: rfl-flap .8s ease-in-out infinite alternate; }
  ${SEL} ${HELD} .rfl-sway { animation: rfl-sway .92s ease-in-out infinite alternate; animation-delay: var(--fl-d, 0s); }
  ${SEL} ${HELD} .lit-flag .rfl-sway { animation: none; }
}
/* Punkty obrotu: wyższa waga niż .rig g z rig.css. */
.rfl .rfl-sway { transform-origin: 0 ${GRIP[1] - FOOT_Y}px; }
.rfl .rfl-fold, .rfl .rfl-drape, .rfl .rfl-panel { transform-origin: 0 -55px; }
@keyframes rfl-drift { from { transform: translateX(-.7px); } to { transform: translateX(.7px); } }
@keyframes rfl-hang { from { transform: skewX(-1.5deg); } to { transform: skewX(1.5deg); } }
@keyframes rfl-run { to { transform: translateX(-${FOLD.len}px); } }
@keyframes rfl-flap { from { transform: skewX(-3deg); } to { transform: skewX(3deg); } }
@keyframes rfl-sway { from { transform: rotate(-.7deg) translateY(.12px); } to { transform: rotate(.7deg) translateY(-.12px); } }
`);
  }

  // ---------- drewno, metal i kamień ----------
  const POLE_TOP = -56.3;
  function pole(tier) {
    const fill = tier === 'poor' ? 'rfl-wood-p' : tier === 'modest' ? 'rfl-wood' : 'rfl-wood-r';
    if (tier === 'poor') {
      // Nieheblowany kij: lekko krzywy, z sękami.
      return `<path class="rfl-low" d="M-.4,${SOCKET_Y} L-.357,${LOW_Y - 0.05} L.358,${LOW_Y - 0.05} L.36,-8 L.48,-7.4 L.37,-6.8 L.42,${SOCKET_Y} Z" fill="url(#${fill})"/>`
        + `<path d="M-.357,${LOW_Y} L-.34,-12 L-.46,-12.7 L-.33,-13.4 L-.36,-31 L-.3,-32 L-.42,-32.6 L-.27,-33.2 L-.26,${POLE_TOP} L.25,${POLE_TOP - 0.2} L.3,-30 L.44,-29.2 L.32,-28.5 L.358,${LOW_Y} Z" fill="url(#${fill})"/>`
        + `<path d="M-.1,-10 L-.05,-22 M.1,-16 L.06,-30 M-.1,-36 L-.04,-52" stroke="#2a2118" stroke-width=".07" opacity=".7" fill="none"/>`;
    }
    return `<path class="rfl-low" d="M-.37,${SOCKET_Y} L-.355,${LOW_Y - 0.05} L.355,${LOW_Y - 0.05} L.37,${SOCKET_Y} Z" fill="url(#${fill})"/>`
      + `<path d="M-.355,${LOW_Y} L-.27,${POLE_TOP} Q0,${POLE_TOP - 0.32} .27,${POLE_TOP} L.355,${LOW_Y} Z" fill="url(#${fill})"/>`
      + `<path d="M-.1,-10 L-.06,-30 M.12,-14 L.08,-44 M-.03,-34 L-.02,-54" stroke="#150c06" stroke-width=".06" opacity=".6" fill="none"/>`;
  }
  // Dolny kawałek drzewca widać tylko w dłoni; przy pracy siedzi w podstawce.
  function butt(tier) {
    const fill = tier === 'poor' ? 'rfl-wood-p' : tier === 'modest' ? 'rfl-wood' : 'rfl-wood-r';
    const base = `<path d="M-.38,0 L-.37,${SOCKET_Y - 0.1} L.37,${SOCKET_Y - 0.1} L.38,0 Q0,.22 -.38,0 Z" fill="url(#${fill})"/>`;
    if (tier === 'poor') return base;
    if (tier === 'modest') return `${base}<path d="M-.42,-.9 H.42 V0 Q0,.5 -.42,0 Z" fill="url(#rfl-bronze)"/>`;
    return `${base}<path d="M-.46,-1.5 H.46 L.3,-.3 L0,1 L-.3,-.3 Z" fill="url(#rfl-gold)"/>`;
  }
  function crossbar(tier, c) {
    const x = c.hw + 1.15;
    const y = -55.34;
    let s = `<path d="M${-x},${y - 0.25} Q0,${y - 0.34} ${x},${y - 0.25} L${x},${y + 0.25} Q0,${y + 0.16} ${-x},${y + 0.25} Z" fill="url(#rfl-bar)"/>`;
    const rope = tier === 'poor' ? '#6f5d3f' : tier === 'modest' ? '#7d6240' : null;
    // Wiązania płata na poprzeczce: sznurek albo złote kółka.
    for (const u of [-1, -0.5, 0, 0.5, 1]) {
      const tx = n(c.hw * u);
      s += rope
        ? `<path d="M${tx},${y - 0.3} V${y + 0.82}" stroke="${rope}" stroke-width=".32" stroke-linecap="round"/><path d="M${n(c.hw * u - 0.14)},${y + 0.02} l.3,.12" stroke="#2c1e10" stroke-width=".07"/>`
        : `<ellipse cx="${tx}" cy="${y + 0.24}" rx=".3" ry=".58" fill="none" stroke="url(#rfl-gold)" stroke-width=".17"/>`;
    }
    // Zakończenia i wiązanie na krzyż z drzewcem.
    if (tier === 'poor') s += `<path d="M-.55,${y - 0.55} L.55,${y + 0.55} M.55,${y - 0.55} L-.55,${y + 0.55}" stroke="#7a6848" stroke-width=".3" stroke-linecap="round"/>`;
    else s += `<rect x="-.52" y="${y - 0.5}" width="1.04" height="1" rx=".18" fill="url(#${tier === 'modest' ? 'rfl-bronze' : 'rfl-gold'})"/>`;
    if (tier === 'modest') s += `<path d="M${-x - 0.16},${y - 0.32} h.34 v.64 h-.34 z M${x - 0.18},${y - 0.32} h.34 v.64 h-.34 z" fill="url(#rfl-bronze)"/>`;
    if (tier === 'rich' || tier === 'royal') s += `<circle cx="${-x - 0.2}" cy="${y}" r=".52" fill="url(#rfl-gold)"/><circle cx="${x + 0.2}" cy="${y}" r=".52" fill="url(#rfl-gold)"/>`;
    return s;
  }
  function finial(tier) {
    if (tier === 'poor') return '';
    if (tier === 'modest') return `<path d="M-.34,${POLE_TOP + 0.5} H.34 L.3,${POLE_TOP - 0.3} Q0,${POLE_TOP - 0.9} -.3,${POLE_TOP - 0.3} Z" fill="url(#rfl-bronze)"/>`;
    const spear = `<path d="M0,-60.4 C.72,-59.3 1.02,-58.5 .78,-57.7 L.32,-57.1 L.32,-56.1 L-.32,-56.1 L-.32,-57.1 L-.78,-57.7 C-1.02,-58.5 -.72,-59.3 0,-60.4 Z" fill="url(#rfl-gold)" stroke="#6e4a12" stroke-width=".07"/>`
      + `<path d="M0,-60 V-57.2" stroke="#fbf0c4" stroke-width=".1" opacity=".85"/><path d="M-.42,-56.75 H.42" stroke="#7a5418" stroke-width=".14"/>`;
    if (tier === 'rich') return spear;
    const hair = `<path class="rfl-k rfl-a" d="${plume(0, false)}" fill="url(#rfl-plume)" stroke="#23082a" stroke-width=".08"/>`
      + `<path class="rfl-q rfl-a" d="${plumeHair(0, false)}" fill="none" stroke="#a85cb6" stroke-width=".12" stroke-linecap="round" opacity=".8"/>`;
    return hair + spear;
  }

  // Kamienna podstawka przy pracy: im wyższy stopień, tym staranniej obrobiona. Tylna część leży pod drzewcem, przednia nad.
  function stoneBase(tier) {
    const shadow = '<ellipse cx=".5" cy=".1" rx="5.2" ry="1.7" fill="#1a1006" opacity=".3"/><ellipse cx=".3" cy=".06" rx="3.9" ry="1.15" fill="#120b04" opacity=".32"/>';
    if (tier === 'poor') {
      // Kopczyk polnych kamieni.
      const stone = (d, tone) => `<path d="${d}" fill="${tone}" stroke="#3b3225" stroke-width=".09" stroke-linejoin="round"/>`;
      return {
        back: shadow + stone('M-2.8,.2 L-3.3,-.9 L-2.3,-2 L-.7,-2.2 L-.2,-1 L-.6,.2 Z', '#8d8269') + stone('M.2,.2 L.1,-1.4 L1.1,-2.3 L2.6,-1.7 L3.2,-.5 L2.7,.2 Z', '#a79b80'),
        front: stone('M-1.7,.3 L-2,-.7 L-1,-1.5 L.2,-1.35 L.9,-.5 L.5,.3 Z', '#b3a78b') + stone('M.5,.34 L.7,-.5 L1.6,-.95 L2.5,-.5 L2.4,.3 Z', '#94896f'),
      };
    }
    const tones = tier === 'modest' ? ['rfl-stone-s', 'rfl-stone-t'] : ['rfl-marble-s', 'rfl-marble-t'];
    const wall = (y, r) => `<path d="M${-r},${y} L${-r - 0.05},-.2 C${-r + 0.8},${1} ${r - 0.8},${1} ${r + 0.05},-.2 L${r},${y} Z" fill="url(#${tones[0]})"/>`;
    const top = (y, r, ry) => `<ellipse cx="0" cy="${y}" rx="${r}" ry="${ry}" fill="url(#${tones[1]})" stroke="#4d4537" stroke-width=".07"/>`;
    const hole = (y) => `<ellipse cx="0" cy="${y}" rx=".66" ry=".31" fill="#20170e"/>`;
    const y = -1.95;
    if (tier === 'modest') {
      // Ociosany blok: nierówny rant, spękania.
      return {
        back: `${shadow}<path d="M-3.25,-1.8 L-3.42,-.2 C-2.5,.95 2.5,.95 3.42,-.25 L3.2,-1.86 Z" fill="url(#rfl-stone-s)"/>`
          + `<path d="M-3.25,-1.9 C-3.1,-2.75 -1.5,-3.1 .1,-3.06 C1.7,-3.08 3.1,-2.7 3.2,-1.95 C3.1,-1.2 1.6,-.82 .05,-.82 C-1.6,-.8 -3.15,-1.2 -3.25,-1.9 Z" fill="url(#rfl-stone-t)" stroke="#4d4537" stroke-width=".08"/>`
          + `<path d="M-2.2,-.6 L-1.8,.1 L-2,.5 M1.4,-.5 L1.1,.2 M2.5,-1.1 L2.2,-.7" stroke="#463e30" stroke-width=".08" fill="none"/>${hole(y)}`,
        front: `<path d="M-.5,${y + 0.18} L-1,${y + 0.42} L-.2,${y + 0.56} L.6,${y + 0.42} L.5,${y + 0.18} Q0,${y + 0.36} -.5,${y + 0.18} Z" fill="#a89c82" stroke="#4d4537" stroke-width=".06"/>`,
      };
    }
    // Toczony krążek z profilem; najwyższy stopień ma złotą obręcz.
    const ring = tier === 'royal' ? `<path d="M-3.5,-.72 C-2.5,.28 2.5,.28 3.5,-.72" fill="none" stroke="url(#rfl-gold)" stroke-width=".3"/>` : '';
    return {
      back: shadow + wall(-1.2, 3.55) + top(-1.2, 3.55, 1.2) + ring + wall(y, 2.75) + top(y, 2.75, 0.98) + hole(y),
      front: '',
    };
  }

  // ---------- napisy ----------
  // Szerokości Cinzel 700 w em (zmierzone w przeglądarce): nazwa dłuższa niż pole zwęża się przez textLength.
  const CINZEL = { a: 0.64, b: 0.6, c: 0.68, d: 0.75, e: 0.56, f: 0.53, g: 0.73, h: 0.75, i: 0.35, j: 0.34, k: 0.67, l: 0.55, m: 0.86, n: 0.78, o: 0.78, p: 0.59, q: 0.77, r: 0.66, s: 0.51, t: 0.6, u: 0.7, v: 0.64, w: 0.87, x: 0.65, y: 0.64, z: 0.61, A: 0.72, B: 0.67, C: 0.78, D: 0.83, E: 0.63, F: 0.6, G: 0.84, H: 0.86, I: 0.39, J: 0.38, K: 0.76, L: 0.62, M: 0.95, N: 0.86, O: 0.88, P: 0.66, Q: 0.88, R: 0.75, S: 0.58, T: 0.67, U: 0.82, V: 0.73, W: 0.97, X: 0.73, Y: 0.7, Z: 0.66, 0: 0.65, 1: 0.39, 2: 0.62, 3: 0.56, 4: 0.62, 5: 0.55, 6: 0.63, 7: 0.54, 8: 0.6, 9: 0.63, ' ': 0.25, '.': 0.22, '-': 0.38 };
  const widthOf = (s) => [...s].reduce((w, ch) => w + (CINZEL[ch] ?? 0.66), 0);
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const MONOGRAM = { claude: 'C', codex: 'X', antigravity: 'A', gemini: 'G', deepseek: 'D', mistral: 'M', llama: 'L', meta: 'L', qwen: 'Q', grok: 'Gr', grog: 'Gr' };
  const monogram = (vendor) => {
    const v = String(vendor || 'claude').toLowerCase();
    const key = Object.keys(MONOGRAM).find((k) => v.includes(k));
    return key ? MONOGRAM[key] : esc((v.replace(/[^a-z0-9]/g, '')[0] || 'C').toUpperCase());
  };
  // Ozdoba przy znaku: tkana kreska po obu stronach, na bogatych flagach z rombem. Symetryczna, więc odbicie jej nie zmienia.
  function rule(p, tier, y, from, to) {
    if (tier === 'poor') return '';
    const tone = p.sign;
    let s = `<path d="M${from},${n(y)}H${to}M${-from},${n(y)}H${-to}" stroke="${tone}" stroke-width=".26" stroke-linecap="square" opacity=".82"/>`;
    if (tier !== 'modest') {
      const x = (from + to) / 2;
      for (const sx of [x, -x]) s += `<path d="M${n(sx - 0.62)},${n(y)}L${n(sx)},${n(y - 0.62)}L${n(sx + 0.62)},${n(y)}L${n(sx)},${n(y + 0.62)}Z" fill="${tone}"/>`;
    }
    return s;
  }
  function sign(p, tier, c, mark, name, lift = 0) {
    const wide = mark.length > 1;
    if (!name) {
      const mid = c.top + c.h / 2;
      const size = wide ? 6.6 : 7.8;
      return `<g class="rig-flip">${rule(p, tier, mid, wide ? 5.3 : 3.9, 6.4)}`
        + `<text class="rfl-m" y="${n(mid + size * 0.35)}" font-size="${size}" fill="${p.sign}" stroke="${p.sign}" stroke-width=".1">${mark}</text></g>`;
    }
    // Długa nazwa najpierw maleje (do 2,3 u), a dopiero potem zwęża się przez textLength.
    const em = widthOf(name);
    const max = c.text;
    const fs = Math.max(2.3, Math.min(3.3, max / (em * 0.74)));
    const fit = em * fs > max ? ` textLength="${max}" lengthAdjust="spacingAndGlyphs"` : '';
    const [plateY, plateH] = plateBox(c);
    const size = wide ? 4.3 : 5.2;
    const my = c.top + (plateY - c.top) * 0.53;
    return `<g class="rig-flip">${rule(p, tier, my, wide ? 4.1 : 3.2, 6.1)}`
      + `<text class="rfl-m" y="${n(my + size * 0.35)}" font-size="${size}" fill="${p.sign}" stroke="${p.sign}" stroke-width=".08">${mark}</text>`
      + `<text class="rfl-t" y="${n(plateY + plateH / 2 + fs * 0.35 - lift)}" font-size="${n(fs)}"${fit} fill="${p.ink}">${esc(name)}</text>`
      + `</g>`;
  }
  // Effort: pięć odcinków na dole pasa pod nazwą, wypełnione od bladego żółtego do czerwieni (jak w panelu Budów).
  const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
  const HEAT = ['#e9dc9c', '#e8b84a', '#e08a35', '#cf4f2b', '#a3201b'];
  function effortBar(c, effort) {
    const lvl = EFFORTS.indexOf(effort);
    if (lvl < 0) return '';
    const [py, ph] = plateBox(c);
    const gap = 0.3;
    const total = c.hw * 1.5;
    const w = (total - gap * 4) / 5;
    const y = py + ph - 1.2; // nad bordiurą, pod nazwą (nazwa podniesiona o 1,1 w sign)
    return `<g class="rfl-effort"><rect x="${n(-total / 2 - 0.2)}" y="${n(y - 0.15)}" width="${n(total + 0.4)}" height=".8" rx=".25" fill="#150b05" opacity=".55"/>`
      + HEAT.map((h, i) => `<rect x="${n(-total / 2 + i * (w + gap))}" y="${n(y)}" width="${n(w)}" height=".52" fill="${i <= lvl ? h : '#fff'}" opacity="${i <= lvl ? 1 : 0.16}"/>`).join('')
      + '</g>';
  }
  // Pas pod nazwą: [górna krawędź, wysokość].
  const plateBox = (c) => [c.top + c.h * 0.615, c.h * 0.285];

  // ---------- flaga ----------
  let count = 0;
  function banner({ color, vendor = 'claude', model = '', effort = '', tier } = {}) {
    const info = window.modelInfo?.(vendor, model);
    // Model nieznany (brak wpisu, inherit, <synthetic>): sam znak dostawcy, bez nazwy.
    const name = !model || info?.id === null ? '' : String(info?.label || model);
    const rank = CUT[tier] ? tier : CUT[info?.tier] ? info.tier : 'modest';
    const c = CUT[rank];
    const p = paint(color, rank);
    sharedDefs();
    const key = clothDefs(p, rank, c);
    baseCss();
    tierCss(rank, c);
    const id = `rfl-${++count}`;
    const shape = outline(c, 0, false);
    const edge = hem(c, 0, false);
    const fabric = rank === 'poor' ? 'rfl-linen' : rank === 'modest' ? 'rfl-wool' : 'rfl-fine';
    const y1 = c.top + c.h;

    // Tkanina pod obrysem: osnowa, fałdy i kliny od wiązań, pas pod nazwą. Napis leży w tkaninie: splot przechodzi też przez litery.
    const weaveRect = (extra = '') => `<rect x="-24" y="-56" width="48" height="20" fill="url(#${fabric})"${extra}/>`;
    let inner = weaveRect()
      + `<rect class="rfl-fold" x="-40" y="-56" width="80" height="20" fill="url(#rfl-f-${key})"/>`
      + `<g class="rfl-drape">${drape(c, key)}</g>`;
    if (rank === 'poor') {
      // Łata z innego kawałka płótna, przyszyta grubym ściegiem.
      const patch = mix(p.cloth, '#6e5a3c', 0.3);
      inner += `<g transform="translate(5,-50.5) rotate(-5)"><rect x="-1.7" y="-1.5" width="3.4" height="3" fill="${patch}"/>`
        + `<rect x="-1.7" y="-1.5" width="3.4" height="3" fill="url(#rfl-linen)"/>`
        + `<rect x="-1.5" y="-1.3" width="3" height="2.6" fill="none" stroke="${mix(patch, '#1a0f06', 0.55)}" stroke-width=".13" stroke-dasharray=".42 .34"/></g>`;
    }
    let panel = '';
    if (name) {
      const [py, ph] = plateBox(c);
      const x = n(c.hw * 0.86);
      const w = n(c.hw * 1.72);
      panel = `<rect x="${-x}" y="${n(py)}" width="${w}" height="${n(ph)}" fill="${p.plate}" opacity=".88"/>`
        + `<path d="M${-x},${n(py)}H${x}" stroke="${mix(p.plate, p.ink, 0.5)}" stroke-width=".14" opacity=".8"${rank === 'poor' ? ' stroke-dasharray=".5 .4"' : ''}/>`;
    }
    inner += `<g class="rfl-panel">${panel}${sign(p, rank, c, monogram(vendor), name, name && EFFORTS.includes(effort) ? 1.1 : 0)}${name ? effortBar(c, effort) : ''}</g>${weaveRect(' opacity=".6"')}`;
    // Cień poprzeczki na płacie i ciężar dolnego rąbka.
    inner += `<rect x="-24" y="${c.top - 0.2}" width="48" height="1.3" fill="${p.deep}" opacity=".26"/>`
      + `<rect x="-24" y="${n(y1 - 0.5)}" width="48" height="1.6" fill="${p.deep}" opacity=".16"/>`;

    // Bordiura po stopniach.
    let band = '';
    const path = (attrs) => `<path class="rfl-b rfl-a" d="${edge}" fill="none" stroke-linejoin="round" ${attrs}/>`;
    if (rank === 'poor') band = path(`stroke="${mix(p.cloth, '#1a0f06', 0.42)}" stroke-width=".15" stroke-dasharray=".62 .44" opacity=".8"`);
    else if (rank === 'modest') {
      const tone = mix(p.cloth, p.dark ? p.lit : p.deep, 0.62);
      band = path(`stroke="${tone}" stroke-width=".62" opacity=".92"`) + path(`stroke="${mix(tone, p.lit, 0.6)}" stroke-width=".12" stroke-dasharray=".5 .5"`);
    } else if (rank === 'rich') {
      band = path(`stroke="#3a2406" stroke-width="1.16" opacity=".78"`) + path(`stroke="url(#rfl-gold-w)" stroke-width=".92"`)
        + path(`stroke="#4a2f08" stroke-width=".42" stroke-dasharray=".55 .55" opacity=".9"`);
    } else {
      band = path(`stroke="url(#rfl-gold-w)" stroke-width="1.5"`) + path(`stroke="${PURPLE}" stroke-width="1.06"`)
        + path(`stroke="url(#rfl-gold-w)" stroke-width=".3" stroke-dasharray=".8 .46"`);
    }

    let tassels = '';
    if (c.fringe) {
      const threads = fringe(c, 0, false);
      const thread = (stroke, w, extra = '') => `<path class="rfl-r rfl-a" d="${threads}" fill="none" stroke="${stroke}" stroke-width="${w}" ${extra}/>`;
      if (rank === 'modest') tassels = thread(mix(p.cloth, p.deep, 0.34), 0.34);
      else if (rank === 'rich') tassels = thread(mix(p.cloth, p.deep, 0.5), 0.36) + thread('url(#rfl-gold-w)', 0.2);
      else tassels = thread(PURPLE, 0.4) + thread('url(#rfl-gold-w)', 0.24);
    }

    const f = stoneBase(rank);
    const d = -((count * 2.399) % 7.3); // każda flaga w innej fazie
    return `<g class="rfl rfl-${rank}" style="--fl-d:${n(d)}s">`
      + `<g class="rfl-foot" transform="translate(${POLE_X},0)">${f.back}</g>`
      + `<g class="rfl-mast" transform="translate(${POLE_X},0)"><g class="rfl-sway">`
      + `<g class="rfl-butt">${butt(rank)}</g>${pole(rank)}${finial(rank)}${crossbar(rank, c)}`
      + `<g class="rfl-cloth">`
      + `<clipPath id="${id}"><path class="rfl-s rfl-a" d="${shape}"/></clipPath>`
      + tassels
      + `<path class="rfl-s rfl-a" d="${shape}" fill="url(#rfl-c-${key})" stroke="${p.edge}" stroke-width=".16" stroke-linejoin="round"/>`
      + `<g clip-path="url(#${id})">${inner}</g>`
      + band
      + `</g></g></g>`
      + (f.front ? `<g class="rfl-foot" transform="translate(${POLE_X},0)">${f.front}</g>` : '')
      + `</g>`;
  }

  window.AtRigBanner = banner;
  if (window.AtRig) window.AtRig.banner = banner;
})();
