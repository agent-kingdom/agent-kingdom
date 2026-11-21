'use strict';
// Naparstkowo: budowy zadań na podłodze pokoju projektantki. Siedem budowli z tektury, papieru, drewna i tkanin rośnie
// z postępem zadania; plac budowy to mata do cięcia z żurawiem z lampy kreślarskiej (szpulka nici zamiast krążka),
// stołem z pudełka zapałek, proporcem na szpilce i składami materiału; wolne działki wytyczają szpilki z nitką (wykrój).
// Rysunek na placu 4×4 pola od (x0, y0); silnik skaluje go o s/4 wokół środka działki.
// Światło z prawej u góry: wierzchy najjaśniejsze, prawe ściany średnie, lewe w cieniu. Cienie na podłodze są
// szaro-fioletowe i padają w lewo; rysuje je tył dekoracji placu (cień silnika z Structures.<typ>.shadow jest brązowy,
// więc shadow = []). Akwarela tylko na częściach wypiekanych: główne plamy koloru w grupach z filtrem nst-w*
// (drżący brzeg, wykwity laserunku, granulacja, ciemniejszy brzeg plamy), sepiowa kreska na wierzchu bez filtra;
// obrys sylwetek jest ciemny i dość gruby, żeby budowla czytała się także w skali całej mapy. Części ruchome
// (proporce, płomyki, żuraw przy pracy, kurz, iskierki) są bez filtrów.
// Części jeszcze niezbudowane nie są rysowane: plan leży płasko (kreda krawiecka na macie), a następną część zapowiada
// najwyżej cienka, przerywana koralowa linia szkicu bez wypełnienia (żadnych jasnych, półprzezroczystych brył).
// Kontrakt: themes/CONTRACT.md (rozdz. 5); wygląd: art bible Naparstkowa (rozdz. 9).
(() => {
  const S = (window.Structures = window.Structures || {});
  const ART = window.Art;

  // ---------- paleta (art bible, rozdz. 3) ----------
  const LINE = '#4a3426'; // obrys sylwetek: ciemna sepia
  const SEP = '#6b4a33'; // kreska sepii
  const SEP2 = '#8a6a4f'; // drobne detale
  const CORAL = '#f48270';
  const CARD = '#d1a970'; // tektura (jasny karton jak na koncepcie)
  const CARDL = '#e6c896';
  const FLUTE = '#a9824f'; // fala tektury na krawędziach cięcia
  const HOLE = '#6e5048'; // ciepły mrok za otworem w tekturze
  const KRAFT = '#c9a675'; // papier pakowy
  const TAPE = '#b98a55'; // taśma pakowa
  const WAL = '#7a5235'; // orzech
  const WALD = '#5a3a24';
  const PAPER = '#f8f2e6';
  const LINEN = '#e9ddc6';
  const BRASS = '#c99a45';
  const BRASSD = '#8a6125';
  const BRASSL = '#f0cd86';
  const STEEL = '#8f8a80';
  const ENAMEL = '#ece2cf'; // kremowa emalia (żuraw-lampa)
  const OCHRE = '#d9a441'; // lakier ołówków
  const ERASER = '#e8a0a0';
  const CHALK = '#f6f0e2'; // kreda krawiecka
  const GRAPH = '#5f5a55'; // grafit ołówka

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const f1 = (v) => Math.round(v * 10) / 10;
  const f2 = (v) => Math.round(v * 100) / 100;
  const f3 = (v) => Math.round(v * 1000) / 1000;
  const shade = (hex, amt) => ART.shade(hex, amt);

  // ---------- definicje wspólne (A.DEFS): akwarela, nakładki światła, kurz, szkło szpilek ----------
  // nst-w1…3: akwarela dla kawałków wypiekanych (drżący brzeg, wykwity laserunku o niskiej częstotliwości, delikatna
  // granulacja, ciemniejszy brzeg plamy) — przepis z art bible 2.1, trzy ziarna, żeby budowle nie miały tych samych plam.
  const washDef = (id, s1, s2, s3, bl = 0.5, gr = 0.26, sc = 2.2) => `<filter id="${id}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">`
    + `<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="1" seed="${s1}" result="wob"/>`
    + `<feDisplacementMap in="SourceGraphic" in2="wob" scale="${sc}" xChannelSelector="R" yChannelSelector="G" result="src"/>`
    + `<feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="1" seed="${s2}" result="bl"/>`
    + `<feColorMatrix in="bl" type="matrix" values="0 0 0 0 .32  0 0 0 0 .22  0 0 0 0 .26  -1 0 0 0 ${bl}" result="blc"/>`
    + '<feComposite in="blc" in2="src" operator="in" result="bloom"/>'
    + `<feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves="2" seed="${s3}" result="gn"/>`
    + `<feColorMatrix in="gn" type="matrix" values="0 0 0 0 .3  0 0 0 0 .22  0 0 0 0 .2  0 0 -.6 0 ${gr}" result="gc"/>`
    + '<feComposite in="gc" in2="src" operator="in" result="gran"/>'
    + '<feMorphology in="src" operator="erode" radius="1.1" result="er"/>'
    + '<feComposite in="src" in2="er" operator="out" result="rim"/>'
    + '<feGaussianBlur in="rim" stdDeviation=".7" result="rimb"/>'
    + '<feColorMatrix in="rimb" type="matrix" values="0 0 0 0 .30  0 0 0 0 .19  0 0 0 0 .16  0 0 0 .42 0" result="rimc"/>'
    + '<feComposite in="rimc" in2="src" operator="in" result="edge"/>'
    + '<feMerge><feMergeNode in="src"/><feMergeNode in="bloom"/><feMergeNode in="gran"/><feMergeNode in="edge"/></feMerge></filter>';
  const stops = (a) => a.map(([o, c, op = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${op}"/>`).join('');
  // nst-w4: łagodniejsza odmiana dla jasnych powierzchni (papier, krem, trawertyn) — mniej ziarna, które na bieli
  // wyglądałoby jak brud
  const DEFS = washDef('nst-w1', 7, 5, 11) + washDef('nst-w2', 13, 17, 19) + washDef('nst-w3', 21, 23, 29) + washDef('nst-w4', 31, 37, 41, 0.44, 0.1)
    // walce i zaokrąglone bryły: cień z lewej, światło z prawej (nakładka na płaski kolor)
    + `<linearGradient id="nst-cyl" x1="0" x2="1">${stops([[0, '#3a2440', 0.34], [0.36, '#3a2440', 0.08], [0.62, '#fff8e8', 0.05], [0.86, '#fff8e8', 0.22], [1, '#3a2440', 0.08]])}</linearGradient>`
    // ściany: ciemniej przy podłodze (cień kontaktowy)
    + `<linearGradient id="nst-ao" x1="0" y1="0" x2="0" y2="1">${stops([[0, '#3a2440', 0], [0.66, '#3a2440', 0.04], [1, '#3a2440', 0.22]])}</linearGradient>`
    // fałdy tkaniny: zasłony, żagiel, markiza, obicie
    + `<linearGradient id="nst-fold" x1="0" x2="1">${stops([[0, '#2a1430', 0.22], [0.24, '#fffaeb', 0.12], [0.5, '#2a1430', 0.1], [0.76, '#fffaeb', 0.14], [1, '#2a1430', 0.24]])}</linearGradient>`
    // kula (globus) i poduchy: blask z prawej u góry, cień z lewej u dołu
    + `<radialGradient id="nst-ball" cx=".66" cy=".3" r=".8">${stops([[0, '#fffaf0', 0.5], [0.4, '#fffaf0', 0], [0.78, '#2a1838', 0.16], [1, '#2a1838', 0.4]])}</radialGradient>`
    // ciepłe światło w oknach i lampkach
    + `<radialGradient id="nst-warm">${stops([[0, '#fff1c8', 0.95], [0.55, '#ffd890', 0.4], [1, '#ffd890', 0]])}</radialGradient>`
    // kurz placu: puszek papieru i nitek (animowany — bez filtrów)
    + `<radialGradient id="nst-fluff">${stops([[0, '#fbf4e2', 0.85], [0.4, '#f7eed6', 0.5], [0.75, '#efe2c4', 0.16], [1, '#efe2c4', 0]])}</radialGradient>`
    // główki szpilek ze szkła: koralowa, mosiężna, kremowa
    + `<radialGradient id="nst-pin" cx=".64" cy=".32" r=".8">${stops([[0, '#ffe2d6'], [0.35, '#f6927f'], [1, '#c2533f']])}</radialGradient>`
    + `<radialGradient id="nst-pinb" cx=".64" cy=".32" r=".8">${stops([[0, '#fff6dc'], [0.4, '#e4bd72'], [1, '#8a6125']])}</radialGradient>`
    + `<radialGradient id="nst-pinc" cx=".64" cy=".32" r=".8">${stops([[0, '#ffffff'], [0.45, '#f3ead8'], [1, '#b9a585']])}</radialGradient>`;
  ART.DEFS += DEFS;

  // ---------- narzędzia rysunku w lokalnych współrzędnych placu ----------
  // I(x, y, z) → punkt ekranu; Q — wielokąt, Ln — łamana; prism — prostopadłościan (lewa ściana y + d w cieniu,
  // prawa x + w średnia, wierzch jasny, obrys sylwetki); cyl — walec pionowy; grow(t0, t1) — postęp etapu 0..1;
  // plane — rysunek na płaszczyźnie pionowej (u w px wzdłuż osi, 32 px na pole; v = −wysokość), flat — na podłodze.
  // mx = −1 w kicie lustrzanym (dekoracja z żurawiem z lewej): płaskie rysunki w pikselach odwracają się w poziomie.
  function makeKit(A, I, p, mx = 1, base = null) {
    const n1 = A.n1;
    const P = (x, y, z = 0) => { const q = I(x, y, z); return `${n1(q[0])},${n1(q[1])}`; };
    const D = (pts, close = true) => `M${pts.map((q) => P(q[0], q[1], q[2] || 0)).join('L')}${close ? 'Z' : ''}`;
    const Q = (pts, fill, extra = '') => `<path d="${D(pts)}" fill="${fill}"${extra}/>`;
    const Ln = (pts, stroke, w = 0.8, extra = '') => `<path d="${D(pts, false)}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
    const grow = (t0, t1) => clamp((p - t0) / (t1 - t0), 0, 1);
    const plane = (o, ax, s) => {
      const a = I(o[0], o[1], o[2] || 0);
      const sg = ax[0] === '-' ? -1 : 1;
      const b = ax.endsWith('x') ? I(o[0] + sg, o[1], o[2] || 0) : I(o[0], o[1] + sg, o[2] || 0);
      return `<g transform="matrix(${f3((b[0] - a[0]) / 32)},${f3((b[1] - a[1]) / 32)},0,1,${n1(a[0])},${n1(a[1])})">${s}</g>`;
    };
    const flat = (o, s) => {
      const a = I(o[0], o[1], o[2] || 0);
      const bx = I(o[0] + 1, o[1], o[2] || 0);
      const by = I(o[0], o[1] + 1, o[2] || 0);
      return `<g transform="matrix(${f3((bx[0] - a[0]) / 32)},${f3((bx[1] - a[1]) / 32)},${f3((by[0] - a[0]) / 32)},${f3((by[1] - a[1]) / 32)},${n1(a[0])},${n1(a[1])})">${s}</g>`;
    };
    const prism = base
      ? (x, y, w, d, h, c, z = 0, o = {}) => base.prism(y, x, d, w, h, c, z, o)
      : (x, y, w, d, h, c, z = 0, o = {}) => {
        const z1 = z + h;
        const L = [[x, y + d, z1], [x + w, y + d, z1], [x + w, y + d, z], [x, y + d, z]];
        const R = [[x + w, y, z1], [x + w, y + d, z1], [x + w, y + d, z], [x + w, y, z]];
        const T = [[x, y, z1], [x + w, y, z1], [x + w, y + d, z1], [x, y + d, z1]];
        let s = Q(L, o.l || shade(c, -0.2)) + Q(R, o.r || shade(c, -0.07)) + (o.top === false ? '' : Q(T, o.t || shade(c, 0.08)));
        if (o.ao !== false && h >= 10) s += Q(L, 'url(#nst-ao)') + Q(R, 'url(#nst-ao)');
        if (o.line !== false) {
          const lw = o.lw || 1.15;
          s += `<path d="${D([[x, y, z1], [x + w, y, z1], [x + w, y, z], [x + w, y + d, z], [x, y + d, z], [x, y + d, z1]])}" fill="none" stroke="${LINE}" stroke-width="${lw}" stroke-linejoin="round"/>`
            + `<path d="${D([[x + w, y, z1], [x + w, y + d, z1], [x, y + d, z1]], false)}M${P(x + w, y + d, z1)}L${P(x + w, y + d, z)}" fill="none" stroke="${SEP}" stroke-width="${f2(lw * 0.55)}" stroke-linejoin="round" stroke-opacity=".85"/>`;
        }
        return s;
      };
    const cyl = (x, y, r, h, c, z = 0, o = {}) => {
      const [cx, cy] = I(x, y, z);
      const rx = r * 45.25;
      const ry = rx / 2;
      const t = cy - h;
      const side = `M${n1(cx - rx)},${n1(t)}L${n1(cx - rx)},${n1(cy)}A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy)}L${n1(cx + rx)},${n1(t)}A${n1(rx)},${n1(ry)} 0 0 1 ${n1(cx - rx)},${n1(t)}Z`;
      const top = `<ellipse cx="${n1(cx)}" cy="${n1(t)}" rx="${n1(rx)}" ry="${n1(ry)}"`;
      let s = `<path d="${side}" fill="${o.side || c}"/>`;
      if (o.sh !== false) s += `<path d="${side}" fill="url(#nst-cyl)"/>`;
      if (o.top !== false) s += `${top} fill="${o.t || shade(c, 0.1)}"/>`;
      if (o.line !== false) {
        s += `<path d="${side}" fill="none" stroke="${LINE}" stroke-width="${o.lw || 0.9}" stroke-linejoin="round"/>`;
        if (o.top !== false) s += `${top} fill="none" stroke="${SEP}" stroke-width="${f2((o.lw || 0.9) * 0.6)}"/>`;
      }
      return s;
    };
    return { A, I, P, D, Q, Ln, grow, plane, flat, prism, cyl, n1, p, mx };
  }
  const kit = (A, x0, y0, p) => makeKit(A, (x, y, h = 0) => A.iso(x0 + x, y0 + y, h), p);
  // Kit z zamienionymi osiami (x ↔ y): lustrzane odbicie placu względem przekątnej (żuraw w lewym narożniku).
  const flipKit = (K, A, x0, y0) => makeKit(A, (x, y, h = 0) => A.iso(x0 + y, y0 + x, h), K.p, -1, K);

  // Akwarela: grupa plam koloru z filtrem (tylko części wypiekane, nigdy animowane).
  const W = (s, n = 1) => (s ? `<g filter="url(#nst-w${n})">${s}</g>` : '');
  // Ząbkowany brzeg (nożyce zygzakowe): punkty od a do b co step, co drugi ząbek o dep w lewo od kierunku a→b.
  function pinked(a, b, step = 1.6, dep = 0.8) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L = Math.hypot(dx, dy) || 1;
    const n = Math.max(2, Math.round(L / step));
    const nx = -dy / L;
    const ny = dx / L;
    const out = [];
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const off = i % 2 ? dep : 0;
      out.push([a[0] + dx * t + nx * off, a[1] + dy * t + ny * off]);
    }
    return out;
  }
  const pp = (pts) => pts.map(([x, y]) => `${f2(x)},${f2(y)}`).join(' L');
  // Fastryga: przerywana kremowa nitka wzdłuż łamanej (płaskie punkty ekranu albo płaszczyzny).
  const stitch = (pts, c = '#fbf3e2', w = 0.55) => `<path d="M${pp(pts)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="1.3 1" stroke-opacity=".9"/>`;

  // Cień bryły na podłodze (słońce z prawej u góry, cień pada w lewo), szaro-fioletowy: miękki półcień i rdzeń.
  function cast(K, x, y, w, d, h, a = 1) {
    const s = Math.min(2.8, h / 40);
    const poly = (e) => [[x - e, y - e, 0], [x + w + e, y - e, 0], [x + w + e, y + d + e, 0], [x + w - s, y + d + s + e, 0], [x - s - e, y + d + s + e, 0], [x - s - e, y + s - e, 0]];
    return K.Q(poly(0.035), `rgba(90,68,98,${f2(0.06 * a)})`) + K.Q(poly(0), `rgba(90,68,98,${f2(0.14 * a)})`)
      + K.Q([[x - 0.06, y - 0.02, 0], [x + w + 0.02, y - 0.02, 0], [x + w + 0.02, y + d + 0.06, 0], [x - 0.06, y + d + 0.06, 0]], `rgba(70,50,80,${f2(0.14 * a)})`);
  }
  // Mały cień kontaktowy pod rekwizytem (elipsa przesunięta w lewo).
  const blot = (K, x, y, rx, ry = rx * 0.42, a = 0.22) => {
    const [cx, cy] = K.I(x, y);
    return `<ellipse cx="${K.n1(cx - rx * 0.25 * K.mx)}" cy="${K.n1(cy + 0.4)}" rx="${K.n1(rx)}" ry="${K.n1(ry)}" fill="rgba(80,60,90,${a})"/>`;
  };

  // ---------- drobne rzeczy z przybornika (budowle, dekoracja, działki) ----------
  // Ołówek leżący albo stojący: sześciokątny trzon w lakierze, oprawka i gumka na końcu b, zatemperowany grot na a.
  function pencil(K, a, b, o = {}) {
    const n1 = K.n1;
    const pa = K.I(...a);
    const pb = K.I(...b);
    const w = o.w || 2.6;
    const c = o.c || OCHRE;
    const dx = pb[0] - pa[0];
    const dy = pb[1] - pa[1];
    const L = Math.hypot(dx, dy) || 1;
    const ux = dx / L;
    const uy = dy / L;
    const tip = Math.min(5.5, L * 0.18);
    const pt = (t) => [pa[0] + ux * t, pa[1] + uy * t];
    const [ta, tb] = [pt(tip), pt(L - 3.2)];
    const seg = (p0, p1, col, ww, cap = 'butt') => `<path d="M${n1(p0[0])},${n1(p0[1])}L${n1(p1[0])},${n1(p1[1])}" stroke="${col}" stroke-width="${ww}" stroke-linecap="${cap}"/>`;
    let s = seg(ta, pb, LINE, w + 1);
    s += seg(ta, tb, c, w) + seg(ta, tb, shade(c, 0.28), w * 0.32);
    s += seg(tb, pt(L - 1.8), '#c8c2b4', w) + seg(pt(L - 1.8), pb, o.er || ERASER, w);
    // zatemperowany grot: drewno i grafit
    const nx = -uy * (w / 2 + 0.2);
    const ny = ux * (w / 2 + 0.2);
    s += `<path d="M${n1(ta[0] + nx)},${n1(ta[1] + ny)}L${n1(ta[0] - nx)},${n1(ta[1] - ny)}L${n1(pa[0])},${n1(pa[1])}Z" fill="#e9c99a" stroke="${LINE}" stroke-width=".5" stroke-linejoin="round"/>`;
    const g = pt(tip * 0.35);
    s += `<path d="M${n1(g[0] + nx * 0.4)},${n1(g[1] + ny * 0.4)}L${n1(g[0] - nx * 0.4)},${n1(g[1] - ny * 0.4)}L${n1(pa[0])},${n1(pa[1])}Z" fill="${GRAPH}"/>`;
    return s;
  }
  // Linijka (deska rusztowania, pomost, pochylnia): płaska listwa od a do b (wzdłuż x albo y), szeroka na wd pól,
  // gruba na h px, z podziałką na jednym brzegu (bez cyfr).
  function ruler(K, a, b, wd = 0.14, h = 2, o = {}) {
    const c = o.c || '#e9d6a0';
    const alongX = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
    const ox = alongX ? 0 : wd;
    const oy = alongX ? wd : 0;
    const z = a[2] || 0;
    const top = [[a[0], a[1], z + h], [b[0], b[1], z + h], [b[0] + ox, b[1] + oy, z + h], [a[0] + ox, a[1] + oy, z + h]];
    const side = alongX
      ? [[a[0], a[1] + wd, z + h], [b[0], b[1] + wd, z + h], [b[0], b[1] + wd, z], [a[0], a[1] + wd, z]]
      : [[a[0] + wd, a[1], z + h], [b[0] + wd, b[1], z + h], [b[0] + wd, b[1], z], [a[0] + wd, a[1], z]];
    let s = K.Q(side, shade(c, alongX ? -0.22 : -0.1)) + K.Q(top, shade(c, 0.05));
    // podziałka: kreski co 1/8 pola, dłuższe co pół pola
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let tk = '';
    for (let t = 0.125; t < len - 0.05; t += 0.125) {
      const k = t / len;
      const px = a[0] + (b[0] - a[0]) * k;
      const py = a[1] + (b[1] - a[1]) * k;
      const L2 = Math.abs((t * 8) % 4) < 0.01 ? 0.45 : 0.25;
      tk += `M${K.P(px + ox, py + oy, z + h)}L${K.P(px + ox * (1 - L2), py + oy * (1 - L2), z + h)}`;
    }
    s += `<path d="${tk}" stroke="${SEP}" stroke-width=".45" opacity=".75"/>`;
    s += `<path d="${K.D([top[0], top[1], top[2], top[3]])}M${K.P(...side[2])}L${K.P(...side[3])}" fill="none" stroke="${LINE}" stroke-width=".7" stroke-linejoin="round"/>`;
    return s;
  }
  // Szpulka nici stojąca: kołnierze z orzecha, nawój nici w kolorze th.
  function spool(K, x, y, z = 0, k = 1, th = '#d9c7a4') {
    const r = 0.11 * k;
    const h = 11 * k;
    return K.cyl(x, y, r * 1.18, 2 * k, WAL, z, { lw: 0.6 }) + K.cyl(x, y, r * 0.9, h - 4 * k, th, z + 2 * k, { lw: 0.6, top: false })
      + K.cyl(x, y, r * 1.18, 2 * k, WAL, z + h - 2 * k, { lw: 0.6, t: '#a8794e' })
      + (() => { const [cx, cy] = K.I(x, y, z + h); return `<ellipse cx="${K.n1(cx)}" cy="${K.n1(cy)}" rx="${f1(r * 14)}" ry="${f1(r * 7)}" fill="${WALD}"/>`; })();
  }
  // Szpilka krawiecka wbita w podłogę: stalowy trzpień i szklana główka (fill = gradient główki).
  function pin(K, x, y, h = 13, head = 'url(#nst-pinc)', r = 2.2, z = 0) {
    const n1 = K.n1;
    const [bx, by] = K.I(x, y, z);
    return `<ellipse cx="${n1(bx - 1.2 * K.mx)}" cy="${n1(by + 0.3)}" rx="2.6" ry="1.1" fill="rgba(80,60,90,.25)"/>`
      + `<path d="M${n1(bx)},${n1(by)}V${n1(by - h)}" stroke="${LINE}" stroke-width="1.6"/><path d="M${n1(bx)},${n1(by)}V${n1(by - h)}" stroke="${STEEL}" stroke-width=".9"/>`
      + `<circle cx="${n1(bx)}" cy="${n1(by - h - r + 0.6)}" r="${r}" fill="${head}" stroke="${LINE}" stroke-width=".45"/>`;
  }

  // Flaga-szpilka na szczycie budowli: stalowa szpilka z koralową główką, próbka tkaniny w kolorze drużyny
  // (ząbkowany brzeg, fastryga, guzik), przypięta lewym brzegiem — powiewa (cloth, oś w miejscu przypięcia).
  // pinFlagAt: w punkcie ekranu (bx, by), szpilka odchylona o ang stopni od pionu.
  function pinFlagAt(bx, by, color, h = 30, fw = 16, fh = 12, ang = 0) {
    const a = ang * RAD;
    const tx = bx + Math.sin(a) * h;
    const ty = by - Math.cos(a) * h;
    const dark = shade(color, -0.42);
    const cloth = `M0,0 L${fw},0 L${pp(pinked([fw, 0], [fw, fh], 1.4, -0.75))} L${pp(pinked([fw, fh], [0, fh], 1.4, -0.75))} Z`;
    const shaft = `M${f1(bx)},${f1(by + 1)}L${f1(tx)},${f1(ty)}`;
    return `<path d="${shaft}" stroke="${LINE}" stroke-width="1.9"/><path d="${shaft}" stroke="${STEEL}" stroke-width="1.1"/>`
      + `<g transform="translate(${f1(tx + Math.sin(a) * -2.2)},${f1(ty + 2.2)})"><g class="cloth"><path d="${cloth}" fill="${color}" stroke="${dark}" stroke-width=".55" stroke-linejoin="round"/>`
      + `<path d="${cloth}" fill="url(#nst-fold)"/>${stitch([[1.4, 1.4], [fw - 1.6, 1.4], [fw - 1.6, fh - 1.6], [1.4, fh - 1.6]])}`
      + `<circle cx="${f1(fw / 2)}" cy="${f1(fh / 2)}" r="1.45" fill="#f4ebd9" stroke="${SEP2}" stroke-width=".3"/>`
      + `<path d="M0,-.6V2.2M0,${f1(fh - 2.2)}V${f1(fh + 0.6)}" stroke="${STEEL}" stroke-width="1.1"/></g></g>`
      + `<circle cx="${f1(tx)}" cy="${f1(ty - 1.6)}" r="2.2" fill="url(#nst-pin)" stroke="#9c4a39" stroke-width=".4"/>`;
  }
  function pinFlag(K, x, y, z, color, h = 30, fw = 16, fh = 12) {
    const [bx, by] = K.I(x, y, z);
    return pinFlagAt(bx, by, color, h, fw, fh, 0);
  }
  // Szkic koralowy następnej części: cienka przerywana linia bez wypełnienia (art bible 9).
  const sketch = (d) => `<path d="${d}" fill="none" stroke="${CORAL}" stroke-width=".8" stroke-dasharray="2 1.5" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".55"/>`;
  // Kreda krawiecka na macie: kremowa linia z delikatnym cieniem (pts lokalne [x, y, z]).
  function chalk(K, pts, closed = true, dash = '') {
    const P = K.D(pts, closed);
    const da = dash ? ` stroke-dasharray="${dash}"` : '';
    const sh = pts.map((q) => { const v = K.I(q[0], q[1], q[2] || 0); return `${K.n1(v[0] - 0.6)},${K.n1(v[1] + 0.8)}`; });
    return `<path d="M${sh.join('L')}${closed ? 'Z' : ''}" fill="none" stroke="rgba(74,52,38,.22)" stroke-width="1.3"${da}/><path d="${P}" fill="none" stroke="${CHALK}" stroke-width="1.3" stroke-linecap="round"${da} opacity=".9"/>`;
  }

  // ---------- rusztowanie z ołówków i linijek ----------
  // poles = [[x, y, h]] — ołówki stojące wzdłuż ściany (gumka u góry), co 22 px pomost z linijki między sąsiednimi
  // ołówkami, wiązania z nici przy pomostach, drabinka z wykałaczek przy odcinku ladder.
  function scaffold(K, poles, ladder = -1) {
    let decks = '';
    let ups = '';
    let ties = '';
    for (let i = 0; i < poles.length - 1; i++) {
      const a = poles[i];
      const b = poles[i + 1];
      const h = Math.min(a[2], b[2]);
      for (let z = 22; z <= h - 6; z += 22) {
        decks += ruler(K, [a[0], a[1], z], [b[0], b[1], z], 0.12, 1.8);
        if (i % 2 === 0) for (const q of [a, b]) { const [sx, sy] = K.I(q[0], q[1], z + 1); ties += `<ellipse cx="${K.n1(sx)}" cy="${K.n1(sy)}" rx="2" ry="1.3" fill="#efe6d4" stroke="${SEP}" stroke-width=".35"/>`; }
      }
      if (i === ladder && h > 26) {
        const zl = Math.min(44, h - 6);
        const P2 = (t, z) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z];
        let lad = K.Ln([P2(0.3, 0), P2(0.33, zl + 4)], LINE, 1.6) + K.Ln([P2(0.3, 0), P2(0.33, zl + 4)], '#c9a271', 0.9)
          + K.Ln([P2(0.58, 0), P2(0.61, zl + 4)], LINE, 1.6) + K.Ln([P2(0.58, 0), P2(0.61, zl + 4)], '#c9a271', 0.9);
        for (let z = 5; z < zl + 2; z += 6) lad += K.Ln([P2(0.3 + (0.03 * z) / zl, z), P2(0.58 + (0.03 * z) / zl, z)], '#b58a5a', 0.9);
        ups += lad;
      }
    }
    for (const [x, y, h] of poles) ups += pencil(K, [x, y, 0], [x, y, h], { w: 2.4 });
    return `<g class="scaffold">${decks}${ups}${ties}</g>`;
  }

  // ======================================================================
  //  DOMEK Z KARTONU — nowa funkcjonalność
  // ======================================================================
  // Dwupiętrowy dom z pudła: główne pudło 3,2 × 3,2 pola ze ścianami 80 px, dach dwuspadowy ze złożonych klap
  // (kalenica wzdłuż x, szczyt od prawej, oświetlonej strony), wieżyczka z mniejszego pudła w tylnym narożniku
  // z rozchylonymi klapami, komin z tekturowej tuby; wycięte okrągłe okna i drzwi z łukiem (na krawędziach cięcia
  // widać falę tektury), klapa drzwi odchylona, ramy okien narysowane ołówkiem, taśma pakowa na narożniku,
  // nad drzwiami markiza z próbki w kolorze drużyny z ząbkowanym brzegiem.
  // Etapy: 0,18 stos płaskich arkuszy z kropkowanymi liniami cięcia · 0,26 dno · 0,30 tylne ściany na podporach
  // z linijek · 0,38 lewa ściana · 0,45 prawa ściana, okna wycięte · 0,60 tylna klapa dachu · 0,72 przednia klapa,
  // szczyt i wieżyczka · 0,85 drzwi, markiza, ramy, komin · 0,95 flaga-szpilka.
  const FORT = { x0: 0.4, x1: 3.6, y0: 0.4, y1: 3.6, hw: 80, ry: 2.0, hr: 114, ov: 0.1, tx0: 0.32, tx1: 1.6, ht: 132, wt: 0.05 };
  S.fort = {
    name: 'Domek z kartonu',
    // height = wierzch gotowej sylwetki nad środkiem działki minus ok. 8 px (wstęga wisi tuż nad nią)
    height: 191,
    shadow: [],
    foot: [0.2, 0.2, 3.6, 3.6],
    // bryły rzucające cień na danym etapie (rysuje je tył dekoracji)
    npCast: (p) => (p < 0.26 ? [[1.15, 1.3, 1.8, 1.6, 7]] : p < 0.3 ? [[0.4, 0.4, 3.2, 3.2, 3], [1.15, 1.3, 1.8, 1.6, 7]]
      : p < 0.38 ? [[0.4, 0.4, 0.06, 3.2, 80], [0.4, 0.4, 3.2, 0.06, 80]] : p < 0.45 ? [[0.4, 0.4, 0.06, 3.2, 80], [0.4, 3.54, 3.2, 0.06, 80]]
        : p < 0.6 ? [[0.4, 0.4, 3.2, 3.2, 80]] : p < 0.72 ? [[0.4, 0.4, 3.2, 3.2, 96]] : [[0.4, 0.4, 3.2, 3.2, 100], [0.32, 0.32, 1.28, 1.28, 140]]),
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { Q, D, plane, prism, n1 } = K;
      const F = FORT;
      const { hw, wt } = F;
      const LEFT = shade(CARD, -0.2);
      const RIGHT = shade(CARD, -0.06);
      const closed = p >= 0.72; // dach zamknięty: wnętrze widać już tylko przez okna
      const lit = p >= 0.85; // w środku pali się światło
      let s = '';

      // dno pudła
      // (po zamknięciu dachu dno i wnętrze widać tylko przez okna: bez akwareli, taniej w wypieku)
      const Wo = closed ? (g) => g : W;
      if (p >= 0.26) s += Wo(prism(F.x0, F.y0, F.x1 - F.x0, F.y1 - F.y0, 1.6, shade(CARD, -0.04), 0, { lw: 0.8, ao: false }), 1);

      // stos płaskich arkuszy (z każdym etapem ubywa ich, bo stają się ścianami); od 0,26 leży na dnie pudła
      const zb = p >= 0.26 ? 1.6 : 0;
      const nSheets = p < 0.3 ? 4 : p < 0.38 ? 3 : p < 0.45 ? 2 : 0;
      if (nSheets) {
        let st = '';
        for (let i = 0; i < nSheets; i++) {
          const ox = 1.15 + hash(i, 3) * 0.16;
          const oy = 1.3 + hash(i, 7) * 0.16;
          st += prism(ox, oy, 1.7, 1.45, 1.7, i % 2 ? CARD : shade(CARD, 0.05), zb + i * 1.7, { lw: 0.7, ao: false });
        }
        s += W(st, 1);
        // na wierzchnim arkuszu kropkowane linie cięcia: okno, drzwi z łukiem, linie zagięcia
        const zt = zb + nSheets * 1.7;
        const ox = 1.15 + hash(nSheets - 1, 3) * 0.16;
        const oy = 1.3 + hash(nSheets - 1, 7) * 0.16;
        s += K.flat([ox, oy, zt + 0.1], `<circle cx="14" cy="13" r="6.5" fill="none" stroke="${SEP}" stroke-width=".6" stroke-dasharray="1 1.2"/>`
          + `<path d="M30,40 V24 A7,7 0 0 1 44,24 V40" fill="none" stroke="${SEP}" stroke-width=".6" stroke-dasharray="1 1.2"/>`
          + `<path d="M4,30 H24 M50,6 V40" stroke="${SEP2}" stroke-width=".5" stroke-dasharray="3 1.6" stroke-opacity=".8"/>`);
        // linijka i ołówek na stosie
        s += ruler(K, [ox + 0.1, oy + 1.1, zt], [ox + 1.5, oy + 1.1, zt], 0.13, 1.4) + pencil(K, [ox + 1.45, oy + 0.25, zt + 1.2], [ox + 0.5, oy + 0.55, zt + 1.2], { w: 2.2 });
      }

      // tylne ściany (od środka widać ich wewnętrzne strony) i wnętrze pudła
      if (p >= 0.3) {
        let wall = '';
        // ściana x = x0 (strona wewnętrzna patrzy w +x: oświetlona jak prawa ściana)
        wall += Q([[F.x0 + wt, F.y0, hw], [F.x0 + wt, F.y1, hw], [F.x0 + wt, F.y1, 1.6], [F.x0 + wt, F.y0, 1.6]], shade(CARD, -0.04));
        // ściana y = y0 (strona wewnętrzna patrzy w +y: w cieniu jak lewa)
        wall += Q([[F.x0, F.y0 + wt, hw], [F.x1, F.y0 + wt, hw], [F.x1, F.y0 + wt, 1.6], [F.x0, F.y0 + wt, 1.6]], shade(CARD, -0.2));
        // wierzchy ścian (grubość tektury)
        wall += Q([[F.x0, F.y0, hw], [F.x0 + wt, F.y0, hw], [F.x0 + wt, F.y1, hw], [F.x0, F.y1, hw]], CARDL) + Q([[F.x0, F.y0, hw], [F.x1, F.y0, hw], [F.x1, F.y0 + wt, hw], [F.x0, F.y0 + wt, hw]], CARDL);
        if (closed) wall += Q([[F.x0 + wt, F.y0 + wt, hw], [F.x0 + wt, F.y1, hw], [F.x0 + wt, F.y1, 1.6], [F.x0 + wt, F.y0 + wt, 1.6]], HOLE, ' opacity=".5"') + Q([[F.x0 + wt, F.y0 + wt, hw], [F.x1, F.y0 + wt, hw], [F.x1, F.y0 + wt, 1.6], [F.x0 + wt, F.y0 + wt, 1.6]], HOLE, ' opacity=".6"');
        s += Wo(wall, 2);
        if (lit) {
          // ciepłe światło w środku (widoczne przez okna)
          const [lx, ly] = K.I(F.x0 + 0.3, F.y0 + 1.6, 46);
          const [mx2, my2] = K.I(F.x0 + 1.8, F.y0 + 0.3, 46);
          s += `<ellipse cx="${n1(lx)}" cy="${n1(ly)}" rx="34" ry="30" fill="url(#nst-warm)" fill-opacity=".75"/><ellipse cx="${n1(mx2)}" cy="${n1(my2)}" rx="34" ry="30" fill="url(#nst-warm)" fill-opacity=".6"/>`;
        }
        s += Ln2(K, [[F.x0, F.y1, hw], [F.x0, F.y0, hw], [F.x1, F.y0, hw]], LINE, 1) + Ln2(K, [[F.x0 + wt, F.y1, 1.6], [F.x0 + wt, F.y0 + wt, 1.6], [F.x1, F.y0 + wt, 1.6]], SEP, 0.6);
        // podpory z linijek przy stojących ścianach (zanim pudło się domknie)
        if (p < 0.45) {
          s += K.Ln([[F.x0 + 1.4, F.y0 + 1.2, 1.6], [F.x0 + wt, F.y0 + 1.25, hw - 12]], LINE, 2.6) + K.Ln([[F.x0 + 1.4, F.y0 + 1.2, 1.6], [F.x0 + wt, F.y0 + 1.25, hw - 12]], '#e9d6a0', 1.6)
            + K.Ln([[F.x0 + 1.9, F.y0 + 1.2, 1.6], [F.x0 + 1.95, F.y0 + wt, hw - 12]], LINE, 2.6) + K.Ln([[F.x0 + 1.9, F.y0 + 1.2, 1.6], [F.x0 + 1.95, F.y0 + wt, hw - 12]], '#e9d6a0', 1.6);
        }
      }

      // wieżyczka w tylnym narożniku (wnętrze pudła ją zasłania: rysowana przed przednimi ścianami i dachem)
      if (p >= 0.72) s += fortTower(K, p);

      // przednie ściany: lewa (y = y1) i prawa (x = x1) z wyciętymi otworami
      const len = (F.x1 - F.x0) * 32;
      const holesL = [['c', 26, 50, 9], ['r', 62, 24, 80, 52]];
      const holesR = [['c', 84, 52, 8], ['d', 38, 0, 60, 44]];
      const cut = p >= 0.45;
      if (p >= 0.38) s += fortWall(K, plane, [F.x0, F.y1, 0], 'x', len, hw, LEFT, cut ? holesL : [], !cut ? holesL : [], 'L', p);
      if (p >= 0.45) s += fortWall(K, plane, [F.x1, F.y1, 0], '-y', len, hw, RIGHT, holesR.filter((h) => h[0] !== 'd' || p >= 0.85), p < 0.85 ? holesR.filter((h) => h[0] === 'd') : [], 'R', p);
      if (p >= 0.45) {
        // taśma pakowa na przednim narożniku (po obu stronach krawędzi) i krawędź narożnika
        s += plane([F.x1, F.y1, 0], '-y', `<rect x="0" y="${-hw}" width="4.2" height="${hw}" fill="${TAPE}" fill-opacity=".85"/><path d="M1.2,${-hw}V0" stroke="#e6c690" stroke-width=".6" stroke-opacity=".7"/>`)
          + plane([F.x1, F.y1, 0], '-x', `<rect x="0" y="${-hw}" width="4.2" height="${hw}" fill="${shade(TAPE, -0.15)}" fill-opacity=".85"/>`);
        s += Ln2(K, [[F.x1, F.y1, 0], [F.x1, F.y1, hw]], SEP, 0.6);
      }
      // szkic następnej części (koral): dach nad otwartym pudłem
      if (p >= 0.45 && p < 0.6) s += sketch(D([[F.x0, F.y0, hw], [F.x0, F.ry, F.hr], [F.x1, F.ry, F.hr], [F.x1, F.y0, hw]], false) + D([[F.x1, F.y1, hw], [F.x1, F.ry, F.hr]], false) + D([[F.x0, F.y1, hw], [F.x0, F.ry, F.hr]], false));

      // dach z klap
      if (p >= 0.6) s += fortRoof(K, p);
      if (p >= 0.6 && p < 0.72) s += sketch(D([[F.x0 - 0.04, F.y1 + F.ov, hw - 4], [F.x0 - 0.04, F.ry, F.hr], [F.x1 + F.ov, F.ry, F.hr], [F.x1 + F.ov, F.y1 + F.ov, hw - 4]], false));

      // drzwi z odchyloną klapą i markiza w kolorze drużyny
      if (p >= 0.85) s += fortDoor(K, color);
      // flaga-szpilka na wieżyczce
      if (p >= 0.95) s += pinFlag(K, F.tx1 - 0.2, F.tx1 - 0.2, F.ht, color);

      // rusztowanie z ołówków przy lewej ścianie (prace przy dachu)
      if (p >= 0.45 && p < 0.85) {
        const hTop = p >= 0.6 ? hw + 18 : hw + 8;
        const poles = [0.62, 1.42, 2.22, 3.02].map((x) => [x, F.y1 + 0.24, hTop - (x > 2.6 ? 6 : 0)]);
        s += scaffold(K, poles, 1);
      }
      return s;
    },
  };
  // Łamana bez zaokrągleń końców (krawędzie brył).
  const Ln2 = (K, pts, c, w) => `<path d="${K.D(pts, false)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;

  // Ściana z tektury z otworami. holes: ['c', u, z, r] — okrągłe okno; ['r', u1, z1, u2, z2] — prostokątne;
  // ['d', u1, z1, u2, z2] — drzwi z łukiem. dotted: otwory jeszcze niewycięte (kropkowana linia cięcia).
  function fortWall(K, plane, o, ax, len, hw, col, holes, dotted, side, p) {
    const hole = (h) => {
      if (h[0] === 'c') return `M${f1(h[1] + h[3])},${-h[2]}A${h[3]},${h[3]} 0 1 0 ${f1(h[1] - h[3])},${-h[2]}A${h[3]},${h[3]} 0 1 0 ${f1(h[1] + h[3])},${-h[2]}Z`;
      if (h[0] === 'r') return `M${h[1]},${-h[2]}H${h[3]}V${-h[4]}H${h[1]}Z`;
      const r = (h[3] - h[1]) / 2;
      return `M${h[1]},${-h[2]}V${f1(-h[4] + r)}A${r},${r} 0 0 1 ${h[3]},${f1(-h[4] + r)}V${-h[2]}Z`;
    };
    const face = `M0,0H${f1(len)}V${-hw}H0Z${holes.map(hole).join('')}`;
    let g = `<path d="${face}" fill="${col}" fill-rule="evenodd"/><path d="${face}" fill="url(#nst-ao)" fill-rule="evenodd"/>`;
    // krawędzie cięcia: jasny pasek tektury z falą (kreski fali w poprzek krawędzi)
    for (const h of holes) {
      const d = hole(h);
      g += `<path d="${d}" fill="none" stroke="${CARDL}" stroke-width="1.6"/><path d="${d}" fill="none" stroke="${FLUTE}" stroke-width="1.6" stroke-dasharray=".5 1.1"/>`
        + `<path d="${d}" fill="none" stroke="${LINE}" stroke-width=".55"/>`;
    }
    for (const h of dotted) g += `<path d="${hole(h)}" fill="none" stroke="${SEP}" stroke-width=".6" stroke-dasharray="1 1.2" stroke-opacity=".85"/>`;
    // ramy okien narysowane ołówkiem (gotowy dom)
    if (p >= 0.85) {
      for (const h of holes) {
        if (h[0] === 'c') g += `<circle cx="${h[1]}" cy="${-h[2]}" r="${f1(h[3] + 2.4)}" fill="none" stroke="${GRAPH}" stroke-width=".55" stroke-opacity=".8"/><path d="M${h[1] - h[3]},${-h[2]}H${h[1] + h[3]}M${h[1]},${-h[2] - h[3]}V${-h[2] + h[3]}" stroke="${GRAPH}" stroke-width=".7" stroke-opacity=".85"/>`;
        else if (h[0] === 'r') g += `<path d="M${h[1] - 2},${-h[2] + 2}H${h[3] + 2}V${-h[4] - 2}H${h[1] - 2}Z M${(h[1] + h[3]) / 2},${-h[2]}V${-h[4]}M${h[1]},${-(h[2] + h[4]) / 2}H${h[3]}" fill="none" stroke="${GRAPH}" stroke-width=".6" stroke-opacity=".85"/>`
          + `<path d="M${h[1] - 3},${-h[2] + 3.6}H${h[3] + 3}" stroke="${GRAPH}" stroke-width="1.1" stroke-opacity=".7"/>`;
      }
    }
    // obrys ściany: góra i boki ciemną kreską, krawędź tektury na wierzchu
    g += `<path d="M0,0V${-hw}H${f1(len)}V0" fill="none" stroke="${LINE}" stroke-width="1.2" stroke-linejoin="round"/><path d="M0,0H${f1(len)}" stroke="${LINE}" stroke-width="1.2"/>`;
    const top = `<path d="M0,${-hw}H${f1(len)}" stroke="${CARDL}" stroke-width=".9" stroke-opacity=".9"/>`;
    return W(plane(o, ax, g), side === 'L' ? 2 : 3) + plane(o, ax, top);
  }

  // Wieżyczka z mniejszego pudła: otwarty wierzch z rozchylonymi klapami (w środku widać wewnętrzne strony tylnych
  // ścian i ciepły mrok), okienka na piętrze; od 0,85 w okienkach pali się światło.
  function fortTower(K, p) {
    const F = FORT;
    const { prism, plane, Q } = K;
    const a = F.tx0;
    const b = F.tx1;
    const w = b - a;
    const h = F.ht;
    const wt = 0.04;
    const ff = 9; // wysokość rozchylonej klapy
    const lit = p >= 0.85;
    const ln = ` stroke="${LINE}" stroke-width=".85" stroke-linejoin="round"`;
    // tylne klapy rozchylone na zewnątrz (widać ich wewnętrzne strony)
    let s = Q([[a, a, h], [b, a, h], [b + 0.05, a - 0.2, h + ff], [a - 0.05, a - 0.2, h + ff]], shade(CARD, -0.22), ln)
      + Q([[a, a, h], [a, b, h], [a - 0.2, b + 0.05, h + ff], [a - 0.2, a - 0.05, h + ff]], shade(CARD, -0.06), ln);
    // wnętrze: ciepły mrok i wewnętrzne strony tylnych ścian (resztę zakrywają ściany przednie)
    let inner = Q([[a, a, h], [b, a, h], [b, b, h], [a, b, h]], HOLE)
      + Q([[a + wt, a, h], [a + wt, b, h], [a + wt, b, h - 24], [a + wt, a, h - 24]], shade(CARD, -0.2))
      + Q([[a, a + wt, h], [b, a + wt, h], [b, a + wt, h - 24], [a, a + wt, h - 24]], shade(CARD, -0.36));
    if (lit) { const [cx, cy] = K.I(a + w * 0.5, a + w * 0.5, h - 6); inner += `<ellipse cx="${K.n1(cx)}" cy="${K.n1(cy)}" rx="18" ry="10" fill="url(#nst-warm)" fill-opacity=".55"/>`; }
    s += inner;
    // ściany zewnętrzne (bez wierzchu) z grubością tektury na krawędziach otworu
    let body = prism(a, a, w, w, h, CARD, 0, { top: false, lw: 1, l: shade(CARD, -0.18), r: shade(CARD, -0.05) });
    s += W(body, 1);
    s += Q([[b - wt, a, h], [b, a, h], [b, b, h], [b - wt, b, h]], CARDL) + Q([[a, b - wt, h], [b, b - wt, h], [b, b, h], [a, b, h]], CARDL);
    // okienka na piętrze wieżyczki: kwadratowe z prawej, okrągłe z lewej (wycięte, z falą tektury)
    const glow = lit ? 0.85 : 0;
    s += plane([b, b, 0], '-y', `<rect x="${f1(w * 16 - 5)}" y="${-h + 11}" width="10" height="11" fill="${HOLE}"/><rect x="${f1(w * 16 - 5)}" y="${-h + 11}" width="10" height="11" fill="url(#nst-warm)" opacity="${glow}"/><rect x="${f1(w * 16 - 5)}" y="${-h + 11}" width="10" height="11" fill="none" stroke="${CARDL}" stroke-width="1.3"/><rect x="${f1(w * 16 - 5)}" y="${-h + 11}" width="10" height="11" fill="none" stroke="${LINE}" stroke-width=".55"/>`
      + (lit ? `<path d="M${f1(w * 16)},${-h + 11}V${-h + 22}M${f1(w * 16 - 5)},${-h + 16.5}H${f1(w * 16 + 5)}" stroke="${GRAPH}" stroke-width=".6" stroke-opacity=".85"/>` : ''))
      + plane([a, b, 0], 'x', `<circle cx="${f1(w * 16)}" cy="${-h + 17}" r="5.2" fill="${HOLE}"/><circle cx="${f1(w * 16)}" cy="${-h + 17}" r="5.2" fill="url(#nst-warm)" opacity="${glow}"/><circle cx="${f1(w * 16)}" cy="${-h + 17}" r="5.2" fill="none" stroke="${CARDL}" stroke-width="1.3"/><circle cx="${f1(w * 16)}" cy="${-h + 17}" r="5.2" fill="none" stroke="${LINE}" stroke-width=".55"/>`);
    // przednie klapy (zewnętrzne strony: prawa w słońcu, lewa w cieniu)
    s += Q([[b, a, h], [b, b, h], [b + 0.2, b + 0.05, h + ff], [b + 0.2, a - 0.05, h + ff]], shade(CARD, 0.04), ln)
      + Q([[a, b, h], [b, b, h], [b + 0.05, b + 0.2, h + ff], [a - 0.05, b + 0.2, h + ff]], shade(CARD, -0.16), ln);
    return s;
  }

  // Dach ze złożonych klap: tylna klapa (od 0,60), przednia i trójkątny szczyt z okienkiem (od 0,72), taśma na kalenicy,
  // komin z tekturowej tuby (od 0,85). Tylna klapa ma wycięcie na wieżyczkę.
  function fortRoof(K, p) {
    const F = FORT;
    const { Q, D, plane, cyl } = K;
    const { hw, hr, ry, ov } = F;
    const xa = F.x0 - 0.04;
    const xb = F.x1 + ov;
    const zAt = (y) => hw + ((hr - hw) * (y - F.y0)) / (ry - F.y0);
    let s = '';
    // tylna klapa (oświetlona połać); od 0,72 z wycięciem na wieżyczkę
    const t1 = F.tx1;
    const backPts = p >= 0.72
      ? [[t1, F.y0, hw], [xb, F.y0, hw], [xb, ry, hr], [xa, ry, hr], [xa, t1, zAt(t1)], [t1, t1, zAt(t1)]]
      : [[xa, F.y0, hw], [xb, F.y0, hw], [xb, ry, hr], [xa, ry, hr]];
    let back = Q(backPts, shade(CARD, 0.06));
    // fala tektury widoczna na bocznej krawędzi cięcia klapy (od strony szczytu)
    back += Q([[xb, F.y0, hw], [xb, ry, hr], [xb, ry, hr - 2.2], [xb, F.y0, hw - 2.2]], CARDL);
    s += W(back, 1) + `<path d="${D(backPts)}" fill="none" stroke="${LINE}" stroke-width="1.2" stroke-linejoin="round"/>`;
    s += `<path d="${D([[xb, F.y0, hw - 2.2], [xb, ry, hr - 2.2]], false)}" fill="none" stroke="${FLUTE}" stroke-width="2" stroke-dasharray=".6 1.1"/>`;
    if (p < 0.72) {
      // zanim przyjdzie przednia klapa, tylną podtrzymuje linijka oparta o dno
      s += K.Ln([[2.4, ry + 0.25, 1.6], [2.4, ry - 0.05, hr - 3]], LINE, 2.8) + K.Ln([[2.4, ry + 0.25, 1.6], [2.4, ry - 0.05, hr - 3]], '#e9d6a0', 1.8);
      return s;
    }
    // trójkątny szczyt od prawej (krótka klapa przycięta w trójkąt) z okrągłym okienkiem
    const gable = Q([[F.x1, F.y0, hw], [F.x1, F.y1, hw], [F.x1, ry, hr]], shade(CARD, -0.05));
    s += W(gable, 3);
    s += plane([F.x1, F.y1, 0], '-y', `<circle cx="${f1((F.y1 - ry) * 32)}" cy="${-hw - 15}" r="6" fill="${HOLE}"/>`
      + `<circle cx="${f1((F.y1 - ry) * 32)}" cy="${-hw - 15}" r="6" fill="url(#nst-warm)" opacity="${p >= 0.85 ? 0.8 : 0}"/>`
      + `<circle cx="${f1((F.y1 - ry) * 32)}" cy="${-hw - 15}" r="6" fill="none" stroke="${CARDL}" stroke-width="1.3"/><circle cx="${f1((F.y1 - ry) * 32)}" cy="${-hw - 15}" r="6" fill="none" stroke="${LINE}" stroke-width=".5"/>`
      + (p >= 0.85 ? `<path d="M${f1((F.y1 - ry) * 32 - 6)},${-hw - 15}H${f1((F.y1 - ry) * 32 + 6)}M${f1((F.y1 - ry) * 32)},${-hw - 21}V${-hw - 9}" stroke="${GRAPH}" stroke-width=".6" stroke-opacity=".85"/>` : ''));
    s += `<path d="${D([[F.x1, F.y0, hw], [F.x1, ry, hr], [F.x1, F.y1, hw]], false)}" fill="none" stroke="${LINE}" stroke-width=".9" stroke-linejoin="round"/>`;
    // przednia klapa (połać nad lewą ścianą, w półcieniu) z krawędzią tektury na okapie
    const front = [[xa, F.y1 + ov, hw - 4], [xb, F.y1 + ov, hw - 4], [xb, ry, hr], [xa, ry, hr]];
    let fr = Q(front, shade(CARD, -0.13)) + Q([[xa, F.y1 + ov, hw - 4], [xb, F.y1 + ov, hw - 4], [xb, F.y1 + ov, hw - 6.2], [xa, F.y1 + ov, hw - 6.2]], CARDL);
    fr += Q([[xb, F.y1 + ov, hw - 4], [xb, ry, hr], [xb, ry, hr - 2.2], [xb, F.y1 + ov, hw - 6.2]], CARDL);
    s += W(fr, 2);
    s += `<path d="${D([[xa, F.y1 + ov, hw - 6.2], [xb, F.y1 + ov, hw - 6.2], [xb, ry, hr - 2.2]], false)}" fill="none" stroke="${FLUTE}" stroke-width="1.6" stroke-dasharray=".6 1.1"/>`;
    s += `<path d="${D([[xa, ry, hr], [xa, F.y1 + ov, hw - 4], [xa, F.y1 + ov, hw - 6.2], [xb, F.y1 + ov, hw - 6.2], [xb, ry, hr - 2.2], [xb, ry, hr]], false)}" fill="none" stroke="${LINE}" stroke-width="1.2" stroke-linejoin="round"/>`
      + `<path d="${D([[xa, F.y1 + ov, hw - 4], [xb, F.y1 + ov, hw - 4]], false)}" stroke="${SEP}" stroke-width=".5"/>`;
    // taśma pakowa wzdłuż kalenicy (po obu połaciach)
    const tp = (y1, y2) => Q([[xa + 0.02, y1, zAt2(y1)], [xb - 0.02, y1, zAt2(y1)], [xb - 0.02, y2, zAt2(y2)], [xa + 0.02, y2, zAt2(y2)]], TAPE, ' opacity=".9"');
    const zAt2 = (y) => (y <= ry ? zAt(y) : hw - 4 + ((hr - hw + 4) * (F.y1 + ov - y)) / (F.y1 + ov - ry));
    s += tp(ry - 0.16, ry) + tp(ry, ry + 0.16) + `<path d="${D([[xa, ry, hr], [xb, ry, hr]], false)}" stroke="${LINE}" stroke-width="1.1"/>`
      + `<path d="${D([[xa + 0.02, ry - 0.1, zAt(ry - 0.1)], [xb - 0.02, ry - 0.1, zAt(ry - 0.1)]], false)}" stroke="#e6c690" stroke-width=".6" opacity=".7"/>`;
    // komin z tekturowej tuby na tylnej połaci
    if (p >= 0.85) {
      const cy = 1.05;
      const zb = zAt(cy) - 3;
      s += cyl(3.0, cy, 0.14, 142 - zb, '#b99b74', zb, { t: '#5a4652', lw: 0.9 })
        + plane([3.0, cy + 0.14, zb], 'x', `<path d="M-6,-6 L6,-14 M-6,-20 L6,-28 M-6,-34 L6,-42" stroke="${SEP2}" stroke-width=".5" stroke-opacity=".7"/>`);
    }
    return s;
  }

  // Drzwi: otwór z łukiem, klapa odchylona na zawiasie z lewej, nad drzwiami markiza w kolorze drużyny.
  function fortDoor(K, color) {
    const F = FORT;
    const { Q, D, plane } = K;
    const yh = F.y1 - 38 / 32; // zawias przy lewym brzegu otworu (u = 38)
    let s = '';
    // klapa drzwi: wychylona przed ścianę (w stronę +x), łuk u góry
    const ex = F.x1 + 0.55;
    const ey = yh + 0.26;
    const top = 44;
    const flap = `M${K.P(F.x1, yh, 0)}L${K.P(F.x1, yh, top - 11)}Q${K.P(F.x1 + 0.02, yh + 0.03, top + 1)} ${K.P((F.x1 + ex) / 2, (yh + ey) / 2, top + 1)}Q${K.P(ex - 0.02, ey - 0.03, top + 1)} ${K.P(ex, ey, top - 11)}L${K.P(ex, ey, 0)}Z`;
    s += `<path d="${flap}" fill="${shade(CARD, -0.16)}"/><path d="${flap}" fill="url(#nst-ao)"/>`
      + `<path d="${flap}" fill="none" stroke="${LINE}" stroke-width=".9" stroke-linejoin="round"/>`
      + `<path d="M${K.P(F.x1 + 0.03, yh + 0.02, 1)}L${K.P(F.x1 + 0.03, yh + 0.02, top - 11)}" stroke="${CARDL}" stroke-width="1.4"/>`;
    // gałka z guzika
    const [kx, ky] = K.I(ex - 0.1, ey - 0.05, 20);
    s += `<circle cx="${K.n1(kx)}" cy="${K.n1(ky)}" r="1.5" fill="${BRASS}" stroke="${LINE}" stroke-width=".4"/>`;
    // markiza: próbka tkaniny w kolorze drużyny wysunięta nad drzwi, z ząbkowanym frontem i fastrygą
    const u1 = 34;
    const u2 = 64;
    const yA = F.y1 - u2 / 32;
    const yB = F.y1 - u1 / 32;
    const out = 0.36;
    const zt = 56;
    const zf = 48;
    const dark = shade(color, -0.35);
    const roof = [[F.x1, yA, zt], [F.x1, yB, zt], [F.x1 + out, yB + 0.03, zf], [F.x1 + out, yA - 0.03, zf]];
    s += Q(roof, color) + Q(roof, 'url(#nst-fold)');
    // falbanka z ząbkami (pionowy pasek przodu markizy)
    const a = K.I(F.x1 + out, yB + 0.03, zf);
    const b = K.I(F.x1 + out, yA - 0.03, zf);
    const vb = [[a[0], a[1]], [b[0], b[1]], [b[0], b[1] + 4.5], ...pinked([b[0], b[1] + 4.5], [a[0], a[1] + 4.5], 1.6, -1)];
    s += `<path d="M${pp(vb)}Z" fill="${shade(color, -0.12)}" stroke="${dark}" stroke-width=".5" stroke-linejoin="round"/>`
      + `<path d="${D(roof)}" fill="none" stroke="${dark}" stroke-width=".7" stroke-linejoin="round"/>`
      + stitch([[a[0] + 1, a[1] + 1.8], [b[0] - 1, b[1] + 1.8]]);
    // listewka mocująca markizę do ściany
    s += plane([F.x1, F.y1, 0], '-y', `<rect x="${u1 - 1}" y="${-zt - 1.6}" width="${u2 - u1 + 2}" height="2" fill="${WAL}" stroke="${LINE}" stroke-width=".4"/>`);
    return s;
  }

  // ======================================================================
  //  KROSNO — naprawa, programowanie, skrypty
  // ======================================================================
  // Krosno podłogowe z orzecha: dwie ramy boczne, pośrodku wysoki zamek z nicielnicami, przed nimi płocha na
  // wspornikach, z tyłu wał osnowowy (x ≈ 0,6), z przodu piersiak (x ≈ 3,4) i pod nim wał tkaniny. Osnowa w kolorze
  // drużyny biegnie wzdłuż x, a tkanina w kolorze drużyny z dwoma kremowymi pasami rośnie od piersiaka ku płosze
  // (postęp to dosłownie utkane płótno), przewija się przez piersiak i nawija na wał; na płótnie czółenko.
  // Etapy: 0,18 belki podstawy · 0,26 słupki boczne · 0,30 ławy boczne, piersiak i wał tkaniny · 0,38 słupy zamka ·
  // 0,45 zamek i wał osnowowy · 0,58 osnowa · 0,70 nicielnice i płocha · 0,70→0,95 tkanina · 0,95 flaga na zamku.
  // Przy pracy płocha się kołysze (turn).
  const LOOM = { y0: 0.62, y1: 3.38, xb: 0.6, xf: 3.4, xc1: 1.8, xc2: 2.22, hc: 114, hb: 58, hf: 56, xr: 2.72, t: 0.12 };
  S.catapult = {
    name: 'Krosno',
    height: 135,
    shadow: [],
    foot: [0.3, 0.5, 3.4, 3.0],
    // rama jest ażurowa: cień rzucają tylko ramy boczne zamka, płat osnowy i tkanina (lekko)
    npCast: (p) => {
      const L = LOOM;
      const out = [];
      if (p >= 0.38) for (const y of [L.y0, L.y1]) out.push([L.xc1 - 0.06, y - 0.06, L.xc2 - L.xc1 + 0.12, 0.12, L.hc, 0.45]);
      if (p >= 0.58) out.push([L.xb, 0.9, L.xf - L.xb, 2.2, L.hb, p >= 0.8 ? 0.45 : 0.3]);
      return out;
    },
    draw(x0, y0, p, color, id, A, opts = {}) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { prism, Q, D, I, n1 } = K;
      const L = LOOM;
      const t = L.t;
      const WC = '#80583a'; // orzech krosna
      const post = (x, y, h, z = 0) => prism(x - t / 2, y - t / 2, t, t, h, WC, z, { lw: 0.85 });
      const railX = (xa, xb, y, z, h = 6) => prism(xa, y - t / 2, xb - xa, t, h, WC, z, { lw: 0.85 });
      const railY = (x, ya, yb, z, h = 6, c = WC) => prism(x - t / 2, ya, t, yb - ya, h, c, z, { lw: 0.85 });
      // rama boczna (y = const): ława podłogowa, słupki, ława środkowa, słupy i belka zamka, wspornik płochy
      const side = (y) => {
        let g = railX(0.42, 3.58, y, 0);
        if (p >= 0.3) g += railX(L.xb, L.xf, y, 26, 5);
        if (p >= 0.26) g += post(L.xb, y, 58, 6);
        if (p >= 0.38) g += post(L.xc1, y, L.hc - 6, 6) + post(L.xc2, y, L.hc - 6, 6);
        if (p >= 0.45) g += railX(L.xc1 - 0.07, L.xc2 + 0.07, y, L.hc - 6, 6);
        if (p >= 0.7) g += railX(L.xc2 + 0.06, L.xr + 0.05, y, 96, 4);
        if (p >= 0.26) g += post(L.xf, y, 54, 6);
        return W(g, 2);
      };
      // wał (walec leżący wzdłuż y): ciemny obrys, drewno, refleks
      const beam = (x, z, r, c, ya = L.y0 + 0.04, yb = L.y1 - 0.04) => {
        const a = I(x, ya, z);
        const b = I(x, yb, z);
        const d = `M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}`;
        return `<path d="${d}" stroke="${LINE}" stroke-width="${f1(r * 2 + 1.4)}" stroke-linecap="round"/><path d="${d}" stroke="${c}" stroke-width="${f1(r * 2)}" stroke-linecap="round"/>`
          + `<path d="M${n1(a[0] + 0.8)},${n1(a[1] - r * 0.5)}L${n1(b[0] + 0.8)},${n1(b[1] - r * 0.5)}" stroke="${shade(c, 0.3)}" stroke-width="${f1(Math.max(0.6, r * 0.5))}" stroke-linecap="round" stroke-opacity=".8"/>`;
      };
      let s = side(L.y0);
      // belki poprzeczne podstawy
      s += railY(0.45, L.y0 + t / 2, L.y1 - t / 2, 0) + railY(3.55, L.y0 + t / 2, L.y1 - t / 2, 0);
      // wał osnowowy z tyłu, od 0,58 z nawiniętą osnową w kolorze drużyny
      if (p >= 0.45) {
        s += beam(L.xb, L.hb, 3.6, '#8c6040');
        if (p >= 0.58) {
          s += beam(L.xb, L.hb, 6.4, color, 0.88, 3.12) + (() => {
            let th = '';
            for (let y = 0.95; y < 3.1; y += 0.12) { const a = I(L.xb, y, L.hb + 6); const b = I(L.xb, y, L.hb - 6); th += `M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}`; }
            return `<path d="${th}" stroke="${shade(color, -0.3)}" stroke-width=".45" opacity=".7"/>`;
          })();
        }
      }
      // zamek: belka poprzeczna na słupach, dwa krążki; od 0,70 nicielnice zawieszone na sznurkach
      const xm = (L.xc1 + L.xc2) / 2;
      if (p >= 0.7) {
        let hd = '';
        for (const [xh, k] of [[xm - 0.06, 0], [xm + 0.08, 1]]) {
          for (const yh of [1.15, 2.85]) hd += K.Ln([[xh, yh, L.hc - 2], [xh, yh, 92]], '#efe6d4', 0.6);
          hd += railY(xh, 0.82, 3.18, 88, 3, '#9a6c47') + railY(xh, 0.82, 3.18, 44, 3, '#9a6c47');
          let ln = '';
          for (let y = 0.9; y < 3.12; y += 0.065) { const a = I(xh, y, 88); const b = I(xh, y, 47); ln += `M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}`; }
          hd += `<path d="${ln}" stroke="${k ? '#e9ddc6' : '#d9cbb0'}" stroke-width=".45" opacity=".9"/>`;
        }
        s += hd;
      }
      if (p >= 0.45) {
        s += railY(xm, L.y0 - 0.08, L.y1 + 0.08, L.hc, 5);
        for (const yh of [1.15, 2.85]) {
          const [cx, cy] = I(xm, yh, L.hc - 1);
          s += `<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="3.2" ry="3.6" fill="#b48557" stroke="${LINE}" stroke-width=".6"/>`;
        }
      }
      // osnowa: nitki od wału osnowowego przez nicielnice i płochę do piersiaka (pod spodem lekki płat nitek)
      if (p >= 0.58) {
        const zH = 60;
        const sheet = [[L.xb, 0.9, L.hb + 5], [L.xf, 0.9, L.hf + 3], [L.xf, 3.1, L.hf + 3], [L.xb, 3.1, L.hb + 5]];
        s += Q(sheet, color, ' opacity=".28"');
        let wp = '';
        for (let y = 0.92; y < 3.1; y += 0.11) {
          const pts = [[L.xb, y, L.hb + 5], [xm, y, zH], [L.xr, y, L.hf + 4], [L.xf, y, L.hf + 3]];
          wp += `M${pts.map((q) => K.P(...q)).join('L')}`;
        }
        s += `<path d="${wp}" fill="none" stroke="${color}" stroke-width=".75"/><path d="${wp}" fill="none" stroke="${shade(color, 0.35)}" stroke-width=".25" stroke-opacity=".8"/>`;
      }
      // tkanina: od piersiaka w stronę płochy, kolor drużyny z dwoma kremowymi pasami, ścieg wątku, czółenko
      const g = clamp((p - 0.7) / 0.25, 0, 1);
      const zc = L.hf + 3.2;
      if (g > 0) {
        const len = g * (L.xf - L.xr - 0.12);
        const xa = L.xf - len;
        const cl = [[xa, 0.9, zc], [L.xf, 0.9, zc], [L.xf, 3.1, zc], [xa, 3.1, zc]];
        let c = Q(cl, color);
        let wv = '';
        for (let x = L.xf - 0.03; x > xa; x -= 0.045) wv += `M${K.P(x, 0.9, zc)}L${K.P(x, 3.1, zc)}`;
        c += `<path d="${wv}" stroke="${shade(color, -0.25)}" stroke-width=".4" opacity=".7"/>`;
        for (const sx of [0.16, 0.42]) {
          if (len > sx + 0.06) c += Q([[L.xf - sx - 0.06, 0.9, zc], [L.xf - sx, 0.9, zc], [L.xf - sx, 3.1, zc], [L.xf - sx - 0.06, 3.1, zc]], '#f4ead6');
        }
        c += `<path d="${K.D([[xa, 0.9, zc], [xa, 3.1, zc]], false)}" stroke="${shade(color, -0.4)}" stroke-width=".9"/>`;
        s += W(c, 1);
        // czółenko z orzecha leży na płótnie przy krawędzi tkania
        const sx = Math.min(L.xf - 0.12, xa + 0.1);
        const a = I(sx, 1.6, zc + 1.4);
        const b = I(sx, 2.2, zc + 1.4);
        s += `<path d="M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}" stroke="${LINE}" stroke-width="4.8" stroke-linecap="round"/><path d="M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}" stroke="#9a6c47" stroke-width="3.6" stroke-linecap="round"/>`
          + `<path d="M${n1(a[0] + (b[0] - a[0]) * 0.35)},${n1(a[1] + (b[1] - a[1]) * 0.35 - 0.6)}L${n1(a[0] + (b[0] - a[0]) * 0.65)},${n1(a[1] + (b[1] - a[1]) * 0.65 - 0.6)}" stroke="#efe6d4" stroke-width="1.6" stroke-linecap="round"/>`;
      }
      // płocha: dwa miecze na wspornikach i grzebień między listwami; przy pracy kołysze się (turn)
      if (p >= 0.7) {
        let bt = '';
        for (const y of [L.y0 + 0.16, L.y1 - 0.16]) bt += prism(L.xr - 0.04, y - 0.04, 0.08, 0.08, 50, '#9a6c47', 46, { lw: 0.7, ao: false });
        bt += railY(L.xr, L.y0 + 0.12, L.y1 - 0.12, 44, 4, '#9a6c47') + railY(L.xr, L.y0 + 0.12, L.y1 - 0.12, 60, 4, '#9a6c47');
        let dn = '';
        for (let y = L.y0 + 0.2; y < L.y1 - 0.2; y += 0.05) { const a = I(L.xr, y, 59.5); const b = I(L.xr, y, 48.5); dn += `M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}`; }
        bt += `<path d="${dn}" stroke="#c8ccd0" stroke-width=".4"/>`;
        // oś kołysania w połowie wspornika płochy; kołysze się (turn) tylko przy pracy — bezczynna płocha wypieka się
        // razem z krosnem (silnik podaje opts.busy; bez niego jak dawniej: turn działa tylko pod .site.busy)
        const [px, py] = I(L.xr, (L.y0 + L.y1) / 2, 96);
        s += opts.busy === false ? bt : `<g transform="translate(${n1(px)},${n1(py)})"><g class="turn"><g transform="translate(${n1(-px)},${n1(-py)})">${bt}</g></g></g>`;
      }
      // piersiak, wał tkaniny pod nim i płótno przewinięte przez piersiak
      if (p >= 0.3) {
        s += beam(L.xf - 0.02, 22, 2.6 + 4 * g, g > 0 ? color : '#8c6040', 0.9, 3.1);
        if (g > 0.12) {
          const band = [[L.xf + 0.07, 0.9, zc], [L.xf + 0.07, 3.1, zc], [L.xf + 0.07, 3.1, 26], [L.xf + 0.07, 0.9, 26]];
          s += W(Q(band, shade(color, -0.06)) + Q(band, 'url(#nst-fold)'), 2) + `<path d="${D(band)}" fill="none" stroke="${shade(color, -0.42)}" stroke-width=".7"/>`;
        }
        s += railY(L.xf, L.y0 - 0.04, L.y1 + 0.04, L.hf - 4, 6);
      }
      s += side(L.y1);
      // szkic koralowy: słupy i belka zamka, zanim staną
      if (p >= 0.3 && p < 0.38) s += sketch(D([[L.xc1, L.y1, 6], [L.xc1, L.y1, L.hc], [L.xc2, L.y1, L.hc], [L.xc2, L.y1, 6]], false) + D([[xm, L.y0, L.hc + 5], [xm, L.y1, L.hc + 5]], false));
      if (p >= 0.95) s += pinFlag(K, xm, L.y1 - 0.18, L.hc + 5, color);
      return s;
    },
  };

  // ======================================================================
  //  PAPIEROWY OKRĘT — wdrożenie
  // ======================================================================
  // Wielki statek origami z kremowego papieru (jasne i cieniowane fasety, ostre linie zagięć) na pochylni z dwóch
  // linijek leżących na ołówkach-wałkach; maszt z zatemperowanego ołówka, żagiel z próbki tkaniny w kolorze drużyny
  // z ząbkowanym brzegiem na rei z patyczka, proporczyk na szczycie, w ładowni dwie paczki.
  // Etapy: 0,18 wielki arkusz z kropkowanymi liniami zagięć · 0,24 pochylnia · 0,30 złożony na pół (niski
  // „kapelusz”) · 0,45→0,60 kadłub się rozkłada · 0,72 maszt · 0,85 żagiel (drużyna) · 0,95 proporczyk i ładunek.
  const SHIP = { yc: 2.0, zk: 6.2, xm: 1.95, lit: '#fbf6ec', mid: '#ece4d4', shd: '#d9cfbd', fold: '#b9ab92' };
  S.trireme = {
    name: 'Papierowy okręt',
    height: 135,
    shadow: [],
    foot: [0.1, 0.8, 3.8, 2.4],
    npCast: (p) => (p < 0.3 ? [[0.45, 0.95, 3.1, 2.1, 2]] : p < 0.45 ? [[0.75, 1.94, 2.5, 0.12, 34, 0.6]]
      : [[0.3, 1.25, 3.4, 1.5, p < 0.6 ? 30 : 40], ...(p >= 0.72 ? [[1.9, 1.95, 0.1, 0.1, 140, 0.5]] : [])]),
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { Q, D, I, n1, plane } = K;
      const { yc, zk, xm, lit, mid, shd, fold } = SHIP;
      const ln = (pts, c = LINE, w = 1) => `<path d="${D(pts, false)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
      let s = '';
      // pochylnia: ołówki-wałki w poprzek, na nich dwie linijki wzdłuż
      const slip = p >= 0.24;
      if (slip) {
        for (const [i, x] of [0.72, 1.55, 2.45, 3.28].entries()) s += pencil(K, [x, 1.2, 1.3], [x, 2.8, 1.3], { w: 2.6, c: i % 2 ? '#c9a271' : OCHRE });
        s += ruler(K, [0.3, 1.36, 2.6], [3.7, 1.36, 2.6], 0.16, 1.8) + ruler(K, [0.3, 2.48, 2.6], [3.7, 2.48, 2.6], 0.16, 1.8);
      }
      if (p < 0.3) {
        // wielki arkusz papieru z kropkowanymi liniami zagięć (schemat łódki), linijka i ołówek obok
        const z = slip ? 4.5 : 0.6;
        const sh = [[0.45, 0.95, z], [3.55, 0.95, z], [3.55, 3.05, z], [0.45, 3.05, z]];
        s += W(Q(sh, lit) + Q([[0.45, 3.05, z], [3.55, 3.05, z], [3.55, 3.05, z - 0.8], [0.45, 3.05, z - 0.8]], shd), 4) + `<path d="${D(sh)}" fill="none" stroke="${SEP}" stroke-width=".8"/>`;
        s += `<path d="${D([[0.45, yc, z], [3.55, yc, z]], false)}${D([[2.0, 0.95, z], [0.9, yc, z]], false)}${D([[2.0, 0.95, z], [3.1, yc, z]], false)}${D([[2.0, 3.05, z], [0.9, yc, z]], false)}${D([[2.0, 3.05, z], [3.1, yc, z]], false)}" fill="none" stroke="${SEP2}" stroke-width=".6" stroke-dasharray="1.6 1.4"/>`;
        s += pencil(K, [1.0, 1.25, z + 1.2], [1.9, 1.15, z + 1.2], { w: 2.2 });
        // szkic koralowy: złożony „kapelusz”
        s += sketch(D([[0.75, yc, zk], [2.0, yc, zk + 30], [3.25, yc, zk]], false));
        return s;
      }
      if (p < 0.45) {
        // złożony na pół: płaski „kapelusz” stojący na pochylni (dwie warstwy), z zagiętym rondem
        const tri = [[0.75, yc + 0.03, zk], [3.25, yc + 0.03, zk], [2.0, yc + 0.03, zk + 30]];
        const brim = [[0.75, yc + 0.06, zk], [3.25, yc + 0.06, zk], [3.07, yc + 0.06, zk + 7], [0.93, yc + 0.06, zk + 7]];
        s += W(Q(tri, mid) + Q(brim, lit), 4)
          + ln([...tri, tri[0]], LINE, 1) + ln([brim[3], brim[2]], fold, 0.8) + ln([[2.0, yc + 0.03, zk + 7], [2.0, yc + 0.03, zk + 30]], fold, 0.6);
        s += sketch(D([[0.12, yc, zk + 56], [0.85, yc, zk], [3.15, yc, zk], [3.88, yc, zk + 56]], false));
        return s;
      }
      // kadłub rozkłada się z „kapelusza” (o: 0 → 1 między 0,45 a 0,60)
      const o = K.grow(0.45, 0.6);
      const half = 0.3 + 0.62 * o;
      const zp = zk + 34 + 22 * o;
      const zg = zk + 22 + 14 * o;
      const S0 = [0.55 - 0.43 * o, yc, zp];
      const B0 = [3.45 + 0.43 * o, yc, zp];
      const K1 = [1.15 - 0.3 * o, yc, zk];
      const K2 = [2.85 + 0.3 * o, yc, zk];
      const M0 = [2.0, yc, zk];
      const Gf = [2.0, yc - half, zg];
      const Gn = [2.0, yc + half, zg];
      // dalsza burta od środka (wnętrze łodzi, w świetle)
      s += W(Q([S0, K1, M0, Gf], lit) + Q([Gf, M0, K2, B0], mid), 4);
      s += ln([Gf, M0], fold, 0.7);
      // środkowy trójkąt po „kapeluszu” znika, gdy kadłub się rozkłada
      if (o < 1) {
        const zt = zg + 22 * (1 - o);
        s += Q([[1.45, yc, zg], [2.55, yc, zg], [2.0, yc, zt]], lit, ` stroke="${LINE}" stroke-width=".8" stroke-linejoin="round"`) + ln([[2.0, yc, zg], [2.0, yc, zt]], fold, 0.6);
      }
      // ładunek: dwie paczki z papieru pakowego ze sznurkiem i lakową pieczęcią
      if (p >= 0.95) {
        for (const [px, py, w] of [[1.2, 1.78, 0.34], [2.5, 1.84, 0.3]]) {
          s += K.prism(px, py, w, 0.3, 11, KRAFT, zk + 2, { lw: 0.7 });
          s += ln([[px + w / 2, py, zk + 13], [px + w / 2, py + 0.3, zk + 13], [px + w / 2, py + 0.3, zk + 2]], '#8a6a4f', 0.6) + ln([[px, py + 0.15, zk + 13], [px + w, py + 0.15, zk + 13], [px + w, py + 0.15, zk + 2]], '#8a6a4f', 0.6);
          const [cx, cy] = I(px + w / 2, py + 0.15, zk + 13);
          s += `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="1.4" fill="${CORAL}" stroke="${LINE}" stroke-width=".3"/>`;
        }
      }
      // maszt z zatemperowanego ołówka (grot w górze)
      if (p >= 0.72) s += pencil(K, [xm, yc, 142], [xm, yc, zk + 2], { w: 3.8 });
      // bliższa burta (z zewnątrz, w cieniu); załamanie w połowie
      s += W(Q([S0, K1, M0, Gn], shd) + Q([Gn, M0, K2, B0], mid), 4);
      s += ln([Gn, M0], fold, 0.8) + ln([S0, Gn, B0], SEP, 0.8);
      s += ln([S0, Gf, B0, K2, K1, S0], LINE, 1.25);
      // podpory z ołówków pod burtą, dopóki okręt nie gotowy
      if (p < 0.95) {
        for (const x of [1.25, 2.75]) {
          const t = Math.abs(x - 2.0) / 1.15;
          s += pencil(K, [x, yc + half * (0.62 + 0.2 * (1 - t)), zk + (zg - zk) * 0.55], [x, yc + half + 0.42, 0.6], { w: 2.2 });
        }
      }
      // żagiel z próbki w kolorze drużyny na rei z patyczka (płaszczyzna x = const przed masztem)
      if (p >= 0.85) {
        const ya = 1.36;
        const yb = 2.64;
        const u = (yb - ya) * 32;
        const dark = shade(color, -0.4);
        const sail = `M0,-126 L${f1(u)},-126 C${f1(u - 3)},-106 ${f1(u - 3)},-88 ${f1(u - 2)},-68 L${pp(pinked([u - 2, -68], [2, -68], 1.7, -1))} C3,-88 3,-106 0,-126 Z`;
        s += W(plane([xm + 0.07, yb, 0], '-y', `<path d="${sail}" fill="${color}"/><path d="${sail}" fill="url(#nst-fold)"/>`), 3)
          + plane([xm + 0.07, yb, 0], '-y', `<path d="${sail}" fill="none" stroke="${dark}" stroke-width=".7" stroke-linejoin="round"/>${stitch([[3, -122], [u - 3, -122]])}${stitch([[3.5, -73], [u - 3.5, -73]])}`
            + `<circle cx="${f1(u / 2)}" cy="-98" r="2.3" fill="#f4ebd9" stroke="${SEP2}" stroke-width=".4"/>`);
        const ra = I(xm + 0.05, 1.28, 128);
        const rb = I(xm + 0.05, 2.72, 128);
        s += `<path d="M${n1(ra[0])},${n1(ra[1])}L${n1(rb[0])},${n1(rb[1])}" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/><path d="M${n1(ra[0])},${n1(ra[1])}L${n1(rb[0])},${n1(rb[1])}" stroke="#d9b98a" stroke-width="1.3" stroke-linecap="round"/>`;
      }
      // proporczyk na szczycie masztu (cloth)
      if (p >= 0.95) {
        const [tx, ty] = I(xm, yc, 139);
        const tri = `M0,0 L${pp(pinked([0, 0], [15, 3.6], 1.5, -0.8))} L${pp(pinked([15, 3.6], [0, 7.4], 1.5, -0.8))} Z`;
        s += `<g transform="translate(${n1(tx + 1.4)},${n1(ty)})"><g class="cloth"><path d="${tri}" fill="${color}" stroke="${shade(color, -0.42)}" stroke-width=".5" stroke-linejoin="round"/><path d="${tri}" fill="url(#nst-fold)"/></g></g>`;
      }
      return s;
    },
  };

  // ======================================================================
  //  FOTEL Z KONTURU — grafika i interfejs
  // ======================================================================
  // Rzeźbiarski fotel klubowy na niskim okrągłym podeście z trawertynu, na toczonych nóżkach z orzecha, obity bukle
  // w kolorze drużyny (guzełki w jaśniejszym i ciemniejszym odcieniu), z jedną koralową poduszką. Magia projektu:
  // cały fotel stoi od początku jako koralowy szkic linią (z iskierkami), a prawdziwy fotel materializuje się
  // w nim od dołu (przycięcie do postępu; przy pracy na linii materializacji skrzą się iskierki — dust).
  // Fotel patrzy wzdłuż przekątnej ku widzowi, więc rysujemy go płasko, symetrycznie wokół środka podestu.
  // Etapy: 0,18 kredowy krąg podestu i pełny szkic · 0,30 podest · 0,40 nóżki · 0,50→0,95 fotel się materializuje ·
  // 0,95 lamówka, poduszka, flaga-szpilka w podeście; szkic blednie do 1,0.
  const CHAIR = {
    back: 'M-52,-56 C-54,-82 -47,-103 -32,-109 C-15,-115 15,-115 32,-109 C47,-103 54,-82 52,-56 Z',
    arm: 'M-46,-4 L-73,-7 C-78,-28 -80,-50 -75,-62 C-71,-72 -59,-75 -50,-71 C-47,-62 -46,-34 -46,-4 Z',
    armTop: 'M-75,-60 C-74,-70 -63,-76 -52,-73 C-49,-71 -48,-67 -48,-64 C-56,-69 -67,-68 -75,-60 Z',
    seat: 'M-46,-30 C-30,-37 30,-37 46,-30 L48,-55 C30,-61 -30,-61 -48,-55 Z',
    front: 'M-46,-30 C-30,-37 30,-37 46,-30 L46,-5 C30,1 -30,1 -46,-5 Z',
    cushion: 'M-21,-57 C-23,-69 -23,-81 -19,-91 C-7,-87 7,-87 19,-91 C23,-81 23,-69 21,-57 C7,-60 -7,-60 -21,-57 Z',
  };
  S.statue = {
    name: 'Fotel z konturu',
    height: 137,
    shadow: [],
    foot: [0.4, 0.4, 3.2, 3.2],
    // okrągły podest rzuca okrągły cień (r: promień w polach), fotel — prostokątny
    npCast: (p) => [...(p >= 0.3 ? [{ r: 1.5, x: 2, y: 2, h: 10 }] : []), ...(p >= 0.5 ? [[1.2, 1.2, 1.6, 1.6, 16 + 100 * clamp((p - 0.5) / 0.45, 0, 1), 0.8]] : [])],
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { n1, I } = K;
      const ch = CHAIR;
      const R = 1.5; // promień podestu w polach
      const zp = p >= 0.3 ? 10 : 0;
      const [cx, cy] = I(2, 2, zp);
      const at = (s2) => `<g transform="translate(${n1(cx)},${n1(cy)})">${s2}</g>`;
      const mir = (s2) => `${s2}<g transform="scale(-1,1)">${s2}</g>`;
      const uid = String(id).replace(/[^\w-]/g, '_');
      let s = '';
      // podest z trawertynu (od 0,30), wcześniej krąg kredą
      if (p >= 0.3) {
        let pod = K.cyl(2, 2, R, 10, '#e5d7bc', 0, { t: '#efe4cd', lw: 1 });
        for (let i = 0; i < 26; i++) {
          const a = hash(i, 4.1) * Math.PI * 2;
          const r = Math.sqrt(hash(i, 9.3)) * (R - 0.12);
          const [px, py] = I(2 + Math.cos(a) * r, 2 + Math.sin(a) * r, 10);
          pod += `<ellipse cx="${n1(px)}" cy="${n1(py)}" rx="${f1(0.7 + hash(i, 2) * 0.9)}" ry=".45" fill="#b9a37f" fill-opacity=".6"/>`;
        }
        s += W(pod, 4);
      } else {
        const pts = [];
        for (let i = 0; i <= 36; i++) { const a = (i / 36) * Math.PI * 2; pts.push([2 + Math.cos(a) * R, 2 + Math.sin(a) * R, 1.2]); }
        s += chalk(K, pts, true, '');
        // płyty trawertynu na podest, ułożone w stos obok kręgu
        let st = blot(K, 0.62, 3.35, 18, 7, 0.2);
        for (let i = 0; i < 3; i++) st += K.prism(0.32 + hash(i, 5) * 0.06, 3.1 + hash(5, i) * 0.06, 0.62, 0.42, 3.4, i % 2 ? '#e5d7bc' : '#ddcfb2', i * 3.4, { lw: 0.7, ao: false });
        s += W(st, 4);
      }
      // bela bukle w kolorze drużyny czeka na obicie (do 0,50)
      // (z tyłu po prawej stronie podestu — przód działki zajmują stanowiska drużyny)
      if (p < 0.5) s += blot(K, 3.45, 0.45, 18, 7, 0.2) + bolt(K, 3.05, 0.28, 0, shade(color, 0.12), 0.56) + bolt(K, 3.0, 0.55, 0, color, 0.66);
      // nóżki z orzecha (od 0,40): toczone, zwężone ku dołowi, z mosiężnymi stopkami
      if (p >= 0.4) {
        const leg = `<path d="M-43,-6 L-36,-6 L-38.4,9 L-41.4,9 Z" fill="${WAL}" stroke="${LINE}" stroke-width=".7" stroke-linejoin="round"/><path d="M-41.6,8 h3.4 v2.2 h-3.4 z" fill="${BRASS}" stroke="${LINE}" stroke-width=".4"/>`;
        s += at(mir(leg));
      }
      // fotel materializuje się od dołu w swoim szkicu
      const m = clamp((p - 0.5) / 0.45, 0, 1);
      if (m > 0) {
        const yTop = 6 - m * 124;
        const col = (a) => shade(color, a);
        const nub = (() => {
          let li = '';
          let dk = '';
          for (let y = -116; y < 2; y += 5.2) {
            for (let x = -80; x < 80; x += 5.2) {
              const h1 = hash(x * 0.37 + 3, y * 0.71);
              const px = f1(x + (hash(y, x) - 0.5) * 3.4);
              const py = f1(y + (h1 - 0.5) * 3.4);
              const r = f1(0.8 + h1 * 0.7);
              const c = `M${f1(px - r)},${py}a${r},${r} 0 1,0 ${f1(2 * r)},0a${r},${r} 0 1,0 ${f1(-2 * r)},0`;
              if (h1 > 0.55) li += c;
              else if (h1 < 0.3) dk += c;
            }
          }
          return `<path d="${li}" fill="${col(0.32)}" fill-opacity=".55"/><path d="${dk}" fill="${col(-0.4)}" fill-opacity=".35"/>`;
        })();
        let body = `<path d="${ch.back}" fill="${col(-0.1)}"/><path d="${ch.back}" fill="url(#nst-ball)"/>`
          + `<path d="${ch.seat}" fill="${col(0.12)}"/>`
          + `<path d="${ch.arm}" fill="${col(-0.24)}"/><path d="${ch.armTop}" fill="${col(-0.06)}"/>`
          + `<g transform="scale(-1,1)"><path d="${ch.arm}" fill="${col(0.04)}"/><path d="${ch.armTop}" fill="${col(0.2)}"/></g>`
          + `<path d="${ch.front}" fill="${col(-0.15)}"/>`;
        const silh = `${ch.back}${ch.seat}${ch.arm}${ch.front}`;
        body += `<clipPath id="nst-cn-${uid}"><path d="${silh}"/><path d="${ch.arm}" transform="scale(-1,1)"/></clipPath><g clip-path="url(#nst-cn-${uid})">${nub}</g>`;
        // przeszycia i kontury obicia
        const sep = (d, w = 0.7, c = LINE) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
        body += sep(ch.back, 1.2) + sep(ch.seat, 0.7, shade(color, -0.5)) + sep(ch.front, 1.1) + sep(ch.arm, 1.1) + `<g transform="scale(-1,1)">${sep(ch.arm, 1.1)}</g>`
          + sep('M-48,-55 C-30,-61 30,-61 48,-55', 0.6, shade(color, -0.5)) + sep('M-40,-96 C-20,-102 20,-102 40,-96', 0.5, shade(color, -0.45));
        if (p >= 0.95) {
          // lamówka (jaśniejszy sznurek) i koralowa poduszka z guzikiem
          body += `<path d="M-46,-30 C-30,-37 30,-37 46,-30" fill="none" stroke="${col(0.4)}" stroke-width="1.3"/><path d="M-75,-60 C-74,-70 -63,-76 -52,-73" fill="none" stroke="${col(0.34)}" stroke-width="1.2"/><path d="M75,-60 C74,-70 63,-76 52,-73" fill="none" stroke="${col(0.44)}" stroke-width="1.2"/>`
            + `<path d="${ch.cushion}" fill="${CORAL}"/><path d="${ch.cushion}" fill="url(#nst-ball)"/><path d="${ch.cushion}" fill="none" stroke="#9c4a39" stroke-width=".8"/>`
            + '<path d="M-14,-84 Q0,-76 14,-84 M-14,-62 Q0,-70 14,-62" fill="none" stroke="#c4604e" stroke-width=".6"/><circle cx="0" cy="-73" r="1.7" fill="#f6efe2" stroke="#9c4a39" stroke-width=".4"/>';
        }
        s += at(`<clipPath id="nst-cp-${uid}"><rect x="-90" y="${f1(yTop)}" width="180" height="${f1(40 - yTop)}"/></clipPath><g clip-path="url(#nst-cp-${uid})">${W(body, 2)}</g>`);
        // iskierki na linii materializacji (dust, tylko przy pracy)
        if (m < 1) {
          let dd = '';
          for (const [x, k] of [[-46, 0], [-18, 1], [12, 2], [40, 3]]) {
            let c = '';
            for (const [dx, dy, r, t] of [[-2, 0, 1.6, 0], [2.4, -1, 1.2, 0.6], [0, 1.2, 1.4, 1.2]]) c += `<circle cx="${dx}" cy="${dy}" r="${r}" style="fill:#ffc9b8;animation-delay:${f1(t + k * 0.3)}s"/>`;
            dd += `<g transform="translate(${x},${f1(yTop)})"><g class="dust">${c}</g></g>`;
          }
          s += at(dd);
        }
      }
      // koralowy szkic całego fotela (magia projektu): linia bez wypełnienia i iskierki; blednie na końcu
      const fade = 1 - clamp((p - 0.9) / 0.1, 0, 1);
      if (fade > 0) {
        const line = (d) => `<path d="${d}" fill="none" stroke="${CORAL}" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/>`;
        let sk = line(ch.back) + line(ch.seat) + line(ch.front) + line(ch.arm) + `<g transform="scale(-1,1)">${line(ch.arm)}</g>` + line(ch.cushion)
          + line('M-41,-5 L-40,9 M41,-5 L40,9');
        for (let i = 0; i < 14; i++) {
          const a = hash(i, 7.7) * Math.PI * 2;
          const r = 70 + hash(i, 1.9) * 26;
          sk += `<circle cx="${f1(Math.cos(a) * r * 0.9)}" cy="${f1(-68 + Math.sin(a) * r * 0.78)}" r="${f1(0.8 + hash(i, 3) * 1.1)}" fill="#ffd2c2"/>`;
        }
        s += at(`<g opacity="${f2(0.9 * fade)}">${sk}</g>`);
      }
      // flaga-szpilka wbita w podest
      if (p >= 0.95) s += pinFlag(K, 3.18, 2.45, 10, color);
      return s;
    },
  };

  // ======================================================================
  //  TEATRZYK — treści: posty, artykuły, teksty
  // ======================================================================
  // Teatrzyk z pudełka po butach i papieru: scena na podeście, ściany boczne i tylna (ok. 84 px), od frontu (prawa,
  // oświetlona strona) fasada z łukiem sceny i szczytem do ok. 116 px, przy łuku kremowy lambrekin z ząbkami
  // obrysowany sepią, kurtyny w kolorze drużyny upięte na boki, w głębi papierowa dekoracja (pokój z lampą wiszącą
  // i fotelem), kulisy z roślinami, rząd świeczek-podgrzewaczy na rampie (fl), przed sceną widownia z pustych
  // szpulek i naparstków. Pudełko w kolorze pudrowego różu, otwarte od góry.
  // Etapy: 0,18 dno pudełka i obrys kredą · 0,32 podest sceny · 0,45 ściany · 0,60 fasada · 0,72 dekoracja i kulisy ·
  // 0,85 kurtyny (drużyna) i lambrekin · 0,95 świeczki na rampie, widownia, flaga-szpilka na szczycie.
  const THEA = { x0: 0.35, x1: 3.45, y0: 0.35, y1: 3.65, hw: 84, hs: 18, wt: 0.06, apex: 116, box: '#ebcdbf', stage: '#c9a271', face: '#f3ebdd' };
  S.theater = {
    name: 'Teatrzyk',
    height: 129,
    shadow: [],
    foot: [0.3, 0.3, 3.4, 3.4],
    npCast: (p) => {
      const T = THEA;
      if (p < 0.32) return [[T.x0, T.y0, T.x1 - T.x0, T.y1 - T.y0, 2]];
      if (p < 0.45) return [[T.x0, T.y0, T.x1 - T.x0 + 0.28, T.y1 - T.y0, T.hs]];
      return [[T.x0, T.y0, T.x1 - T.x0, T.y1 - T.y0, T.hw + 6], ...(p >= 0.6 ? [[T.x1 - 0.06, 1.3, 0.08, 1.4, T.apex, 0.6]] : [])];
    },
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { Q, D, I, n1, plane, prism } = K;
      const T = THEA;
      const { x0: a, x1: b, y0: c, y1: d, hw, hs, wt } = T;
      const U = (d - c) * 32; // szerokość fasady w px (u od przedniego końca y = d)
      const ln = (pts, col = LINE, w = 1) => `<path d="${D(pts, false)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round"/>`;
      let s = '';
      // dno pudełka (płaski karton) — od początku
      s += p < 0.32 ? W(prism(a, c, b - a, d - c, 1.6, shade(T.box, -0.04), 0, { lw: 0.8, ao: false }), 1) : prism(a, c, b - a, d - c, 1.6, shade(T.box, -0.04), 0, { lw: 0.8, ao: false });
      // na początku na dnie leży wycięta z papieru fasada: kropkowana linia łuku i szczytu, ołówek obok
      if (p < 0.32) {
        const sheet = 'M0,0 L0,99 L-60,99 C-68,99 -75,64 -83,49.5 C-75,35 -68,0 -60,0 Z';
        const arch = 'M-6,19 L-28,19 C-38,19 -44,34 -44,49.5 C-44,65 -38,80 -28,80 L-6,80';
        s += W(K.flat([3.3, 0.5, 1.8], `<path d="${sheet}" fill="${T.face}"/>`), 4)
          + K.flat([3.3, 0.5, 1.8], `<path d="${sheet}" fill="none" stroke="${SEP}" stroke-width=".8" stroke-linejoin="round"/><path d="${arch}" fill="none" stroke="${SEP}" stroke-width=".7" stroke-dasharray="1.4 1.3"/>`
            + `<path d="M-2,4 V95 M-58,8 V91" stroke="${SEP2}" stroke-width=".5" stroke-dasharray="3 1.8" stroke-opacity=".8"/><circle cx="-66" cy="49.5" r="4" fill="none" stroke="${CORAL}" stroke-width=".7" stroke-dasharray="1.2 1"/>`)
          + pencil(K, [2.1, 3.05, 3], [2.85, 2.55, 3], { w: 2.2 });
      }
      // podest sceny z deskami i rampa przed fasadą
      if (p >= 0.32) {
        let st = prism(a, c, b - a, d - c, hs, T.stage, 0, { lw: 0.9 });
        let bd = '';
        for (let y = c + 0.22; y < d; y += 0.22) bd += `M${K.P(a, y, hs)}L${K.P(b, y, hs)}`;
        st += `<path d="${bd}" stroke="${shade(T.stage, -0.3)}" stroke-width=".45" opacity=".7"/>`;
        s += W(st, 2);
      }
      // ściany: tylna i dalsza boczna od środka (widać ich wewnętrzne strony), wierzchy tektury
      if (p >= 0.45) {
        let w = Q([[a + wt, c, hw], [a + wt, d, hw], [a + wt, d, hs], [a + wt, c, hs]], shade(T.box, -0.06))
          + Q([[a, c + wt, hw], [b, c + wt, hw], [b, c + wt, hs], [a, c + wt, hs]], shade(T.box, -0.22));
        w += Q([[a, c, hw], [a + wt, c, hw], [a + wt, d, hw], [a, d, hw]], shade(T.box, 0.12)) + Q([[a, c, hw], [b, c, hw], [b, c + wt, hw], [a, c + wt, hw]], shade(T.box, 0.12));
        // ściany od środka razem z dekoracją na tylnej ścianie: jedna plama akwareli
        let room = '';
        if (p >= 0.72) {
          const W2 = (d - c - 2 * wt) * 32;
          room = plane([a + wt, d - wt, 0], '-y', `<rect x="0" y="${-hw}" width="${f1(W2)}" height="${hw - hs}" fill="#cfd6c2"/><rect x="0" y="${-hs - 16}" width="${f1(W2)}" height="16" fill="#dcc6a2"/>`
            + `<rect x="${f1(W2 * 0.58)}" y="${-hw + 16}" width="22" height="28" fill="#f6f1e4" stroke="#8a7a62" stroke-width=".8"/><path d="M${f1(W2 * 0.58 + 11)},${-hw + 16}V${-hw + 44}M${f1(W2 * 0.58)},${-hw + 30}H${f1(W2 * 0.58 + 22)}" stroke="#8a7a62" stroke-width=".7"/>`
            + `<path d="M${f1(W2 * 0.33)},${-hw}V${-hw + 22}" stroke="#5a4652" stroke-width=".7"/><path d="M${f1(W2 * 0.33 - 8)},${-hw + 30} Q${f1(W2 * 0.33)},${-hw + 17} ${f1(W2 * 0.33 + 8)},${-hw + 30} Z" fill="${CORAL}" stroke="#9c4a39" stroke-width=".6"/><ellipse cx="${f1(W2 * 0.33)}" cy="${-hw + 36}" rx="12" ry="4" fill="#fff1c8" fill-opacity=".5"/>`
            + `<path d="M${f1(W2 * 0.2)},${-hs - 6} v-14 q0,-8 8,-8 h12 q8,0 8,8 v14 z" fill="#9a7ab3" stroke="#593c78" stroke-width=".7"/><path d="M${f1(W2 * 0.2 - 3)},${-hs - 6} v-9 h6 v9 M${f1(W2 * 0.2 + 25)},${-hs - 6} v-9 h6 v9" fill="#8e6aa8" stroke="#593c78" stroke-width=".6"/>`
            + `<ellipse cx="${f1(W2 * 0.4)}" cy="${-hs - 4}" rx="22" ry="3.4" fill="#e9b8aa"/>`);
        }
        s += W(w + room, 3) + ln([[a, d, hw], [a, c, hw], [b, c, hw]], LINE, 1);
      }
      // dekoracja na tylnej ścianie: pokój z oknem, lampą wiszącą, fotelem i dywanikiem; kulisy z roślinami
      // (pudełko jest otwarte od góry jak prawdziwy teatrzyk, więc dekoracje widać też z góry)
      if (p >= 0.72) {
        // kulisy: płaskie ścianki z liśćmi po obu stronach sceny
        for (const [y1, y2] of [[c + 0.2, c + 0.62], [d - 0.62, d - 0.2]]) {
          const q = [[2.95, y1, hs + 52], [2.95, y2, hs + 52], [2.95, y2, hs], [2.95, y1, hs]];
          s += Q(q, '#a9b496', ` stroke="${LINE}" stroke-width=".6"`) + plane([2.95, y2, 0], '-y', `<path d="M3,${-hs - 6} q4,-22 1,-44 M8,${-hs - 4} q6,-16 2,-34" fill="none" stroke="#5f7d4e" stroke-width="2.2" stroke-linecap="round"/><path d="M2,${-hs - 30} q-6,-4 -2,-10 q4,4 2,10 M9,${-hs - 22} q6,-3 3,-9 q-4,3 -3,9" fill="#7b9a5c"/>`);
        }
      }
      // kurtyny w kolorze drużyny tuż za fasadą, upięte sznurem na boki (od 0,85)
      if (p >= 0.85) {
        const dark = shade(color, -0.4);
        const cur = (u1, u2, side) => {
          const tie = side < 0 ? u1 + 6 : u2 - 6;
          const out = side < 0 ? u1 : u2;
          const d2 = side < 0
            ? `M${u1},${-hw + 8} H${u2 + 8} C${u2},${-60} ${tie + 2},${-44} ${tie},${-38} C${tie - 2},${-30} ${out + 2},${-24} ${out},${-hs} H${u1} Z`
            : `M${u1 - 8},${-hw + 8} H${u2} V${-hs} H${out} C${out - 2},${-24} ${tie + 2},${-30} ${tie},${-38} C${tie - 2},${-44} ${u1},${-60} ${u1 - 8},${-hw + 8} Z`;
          return `<path d="${d2}" fill="${color}"/><path d="${d2}" fill="url(#nst-fold)"/><path d="${d2}" fill="none" stroke="${dark}" stroke-width=".7"/>`
            + `<path d="M${tie - 3},${-40} q3,4 6,0" fill="none" stroke="#f4ead6" stroke-width="1.4"/>`;
        };
        // draperia u góry łuku i dwie kurtyny
        const drape = `M14,${-hw + 6} H${f1(U - 14)} V-66 ${(() => { let q = ''; const n = 6; for (let i = n; i > 0; i--) { const u1 = 14 + ((U - 28) * i) / n; const u0 = 14 + ((U - 28) * (i - 1)) / n; q += `Q${f1((u0 + u1) / 2)},-57 ${f1(u0)},-66 `; } return q; })()}Z`;
        s += plane([b - 0.04, d, 0], '-y', cur(14, 38, -1) + cur(U - 38, U - 14, 1) + `<path d="${drape}" fill="${shade(color, -0.08)}"/><path d="${drape}" fill="url(#nst-fold)"/><path d="${drape}" fill="none" stroke="${shade(color, -0.42)}" stroke-width=".7"/>`);
      }
      // bliższa ściana boczna (z zewnątrz): pudrowy karton z pasem ozdobnego papieru w kropki
      if (p >= 0.45) {
        const L2 = (b - a) * 32;
        let dots = '';
        for (let u = 4; u < L2 - 2; u += 6) dots += `<circle cx="${u}" cy="-56" r="1.1" fill="${CORAL}" fill-opacity=".7"/><circle cx="${u + 3}" cy="-52" r="1" fill="#7f549e" fill-opacity=".55"/>`;
        const wall = `<rect x="0" y="${-hw}" width="${f1(L2)}" height="${hw}" fill="${shade(T.box, -0.18)}"/><rect x="0" y="${-hw}" width="${f1(L2)}" height="${hw}" fill="url(#nst-ao)"/>`
          + `<rect x="0" y="-61" width="${f1(L2)}" height="13" fill="#f3e6d8"/>${dots}`;
        s += W(plane([a, d, 0], 'x', wall), 2) + plane([a, d, 0], 'x', `<path d="M0,0V${-hw}H${f1(L2)}V0Z" fill="none" stroke="${LINE}" stroke-width="1.2" stroke-linejoin="round"/><path d="M0,-61H${f1(L2)}M0,-48H${f1(L2)}" stroke="${SEP2}" stroke-width=".5"/>`);
      }
      // fasada z łukiem sceny i szczytem; pilastry, gzyms i koralowa rozeta malowane sepią i orzechem
      if (p >= 0.6) {
        const A1 = 20;
        const A2 = U - 20;
        const ac = U / 2;
        const top = `M0,0 V${-hw} H${f1(ac - 26)} C${f1(ac - 20)},${-hw - 20} ${f1(ac - 9)},${-T.apex} ${f1(ac)},${-T.apex} C${f1(ac + 9)},${-T.apex} ${f1(ac + 20)},${-hw - 20} ${f1(ac + 26)},${-hw} H${f1(U)} V0 Z`;
        const arch = `M${A1},${-hs} V-50 C${A1},-64 ${f1(ac - 20)},-72 ${f1(ac)},-72 C${f1(ac + 20)},-72 ${A2},-64 ${A2},-50 V${-hs} Z`;
        let f = `<path d="${top}${arch}" fill="${T.face}" fill-rule="evenodd"/>`
          + `<rect x="6" y="${-hw}" width="9" height="${hw}" fill="#e9dcc6"/><rect x="${f1(U - 15)}" y="${-hw}" width="9" height="${hw}" fill="#e9dcc6"/>`;
        s += W(plane([b, d, 0], '-y', f), 4);
        let dec = `<path d="${top}" fill="none" stroke="${LINE}" stroke-width="1.25" stroke-linejoin="round"/><path d="${arch}" fill="none" stroke="${LINE}" stroke-width="1"/>`
          + `<path d="M6,0V${-hw}M15,0V${-hw}M${f1(U - 15)},0V${-hw}M${f1(U - 6)},0V${-hw}" stroke="${WAL}" stroke-width=".6"/>`
          + `<path d="M0,${-hw + 3}H${f1(U)}" stroke="${WAL}" stroke-width="1"/><path d="M${A1 - 3},${-hs}V-50 C${A1 - 3},-67 ${f1(ac - 22)},-75 ${f1(ac)},-75 C${f1(ac + 22)},-75 ${A2 + 3},-67 ${A2 + 3},-50 V${-hs}" fill="none" stroke="${WAL}" stroke-width=".6"/>`
          + `<circle cx="${f1(ac)}" cy="${-hw - 13}" r="5.2" fill="${CORAL}" stroke="#9c4a39" stroke-width=".6"/><circle cx="${f1(ac)}" cy="${-hw - 13}" r="2" fill="#fbe3d4"/>`
          + `<path d="M${f1(ac - 18)},${-hw - 5} q9,-6 12,-8 M${f1(ac + 18)},${-hw - 5} q-9,-6 -12,-8" fill="none" stroke="${WAL}" stroke-width=".7"/>`;
        // lambrekin: kremowy pas z ząbkami u góry łuku (od 0,85)
        if (p >= 0.85) {
          let sc = `M${A1 + 1},-63 C${A1 + 6},-70 ${f1(ac - 16)},-71 ${f1(ac)},-71 C${f1(ac + 16)},-71 ${A2 - 6},-70 ${A2 - 1},-63 V-60`;
          const n = 8;
          for (let i = n; i > 0; i--) { const u1 = A1 + 1 + ((A2 - A1 - 2) * i) / n; const u0 = A1 + 1 + ((A2 - A1 - 2) * (i - 1)) / n; sc += ` Q${f1((u0 + u1) / 2)},-53 ${f1(u0)},-60`; }
          sc += 'Z';
          dec += `<path d="${sc}" fill="#fbf4e6" stroke="${SEP}" stroke-width=".7" stroke-linejoin="round"/>`;
        }
        s += plane([b, d, 0], '-y', dec);
      }
      // rampa ze świeczkami (fl), widownia ze szpulek i naparstków
      if (p >= 0.95) {
        s += prism(b, 0.75, 0.3, 2.5, hs, T.stage, 0, { lw: 0.9 });
        for (const y of [0.98, 1.56, 2.14, 2.72, 3.12]) {
          s += K.cyl(b + 0.15, y, 0.07, 4, '#d8dbe0', hs, { lw: 0.5, t: '#f6f1e4' });
          const [fx, fy] = I(b + 0.15, y, hs + 4);
          s += `<g transform="translate(${n1(fx)},${n1(fy)}) scale(.38)"><path class="fl" d="M-4.5,0 C-5.5,-6 -1,-8 0,-16 C2,-10 5.5,-7 4.5,0 Z" fill="#f6b13a"/><path class="fl f2" d="M-2.4,0 C-3,-4 -.5,-5.6 .3,-9.6 C1.5,-5.6 3,-3.8 2.4,0 Z" fill="#fff0b3"/></g>`;
        }
        for (const [x, y, k] of [[3.92, 1.15, 0], [3.92, 1.75, 1], [3.92, 2.35, 0], [3.92, 2.95, 1], [4.18, 1.45, 1], [4.18, 2.05, 0], [4.18, 2.65, 1]]) {
          s += k ? spool(K, x, y, 0, 0.72, ['#b7c2a2', '#e2b8ac', '#d9c7a4'][Math.floor(hash(x, y) * 3)]) : thimble(K, x, y);
        }
        s += pinFlag(K, b + 0.02, (c + d) / 2, T.apex, color);
      }
      // rusztowanie z ołówków przy bliższej ścianie (prace przy fasadzie i dekoracjach)
      if (p >= 0.45 && p < 0.85) s += scaffold(K, [0.62, 1.42, 2.22, 3.02].map((x) => [x, d + 0.24, hw + 10]), 2);
      if (p >= 0.45 && p < 0.6) s += plane([b, d, 0], '-y', sketch(`M0,${-hw}H${f1(U / 2 - 26)}C${f1(U / 2 - 20)},${-hw - 20} ${f1(U / 2 - 9)},${-T.apex} ${f1(U / 2)},${-T.apex}C${f1(U / 2 + 9)},${-T.apex} ${f1(U / 2 + 20)},${-hw - 20} ${f1(U / 2 + 26)},${-hw}H${f1(U)}`));
      return s;
    },
  };
  // Naparstek odwrócony dnem do góry (widz w teatrzyku, rekwizyt): mosiężny kubek z dołeczkami.
  function thimble(K, x, y, k = 1) {
    const n1 = K.n1;
    const [bx, by] = K.I(x, y, 0);
    const w = 4.6 * k;
    const h = 8 * k;
    let s = `<ellipse cx="${n1(bx - 1.2)}" cy="${n1(by + 0.4)}" rx="${f1(w + 1)}" ry="${f1(w * 0.42)}" fill="rgba(80,60,90,.22)"/>`
      + `<path d="M${n1(bx - w)},${n1(by)} L${n1(bx - w * 0.8)},${n1(by - h)} Q${n1(bx)},${n1(by - h - 2.4 * k)} ${n1(bx + w * 0.8)},${n1(by - h)} L${n1(bx + w)},${n1(by)} Q${n1(bx)},${n1(by + 2 * k)} ${n1(bx - w)},${n1(by)} Z" fill="${BRASS}" stroke="${LINE}" stroke-width=".6"/>`
      + `<path d="M${n1(bx - w)},${n1(by)} L${n1(bx - w * 0.8)},${n1(by - h)} Q${n1(bx)},${n1(by - h - 2.4 * k)} ${n1(bx + w * 0.8)},${n1(by - h)} L${n1(bx + w)},${n1(by)} Q${n1(bx)},${n1(by + 2 * k)} ${n1(bx - w)},${n1(by)} Z" fill="url(#nst-cyl)"/>`;
    for (let i = 0; i < 6; i++) s += `<circle cx="${n1(bx - w * 0.5 + (i % 3) * w * 0.5)}" cy="${n1(by - h * (0.35 + Math.floor(i / 3) * 0.32))}" r=".45" fill="${BRASSD}" fill-opacity=".8"/>`;
    return s + `<path d="M${n1(bx - w * 0.6)},${n1(by - h * 0.85)}L${n1(bx - w * 0.5)},${n1(by - 1)}" stroke="#fff3cf" stroke-width=".6" stroke-opacity=".8"/>`;
  }

  // ======================================================================
  //  GLOBUS — research
  // ======================================================================
  // Wielki dawny globus na trójnogu z orzecha: płaski pierścień horyzontu z kremowym paskiem podziałki, mosiężny
  // południk z gałką na biegunie, kula z papierowych klinów (blady seledyn mórz, wymyślone lądy w kolorze piasku
  // i szałwii — żadnej prawdziwej geografii ani napisów), sepiowa siatka; flaga-szpilka w kolorze drużyny wbita
  // w globus (cel badań) i wstążka drużyny zawiązana na przedniej nodze. Oś kuli pochylona.
  // Kula w rzucie z góry pod kątem 30° (jak mapa): dla klina wiadomo, którą część widać, więc kliny przybywają
  // naprawdę po kolei — obszar „długości ≤ λ” na widocznej półkuli (przycięcie do postępu, id na budowę).
  // Etapy: 0,18 kredowy krąg i trzy nogi leżące na macie · 0,30 trójnóg · 0,42 pierścień horyzontu · 0,52 szkielet
  // kuli (kilka cienkich żeber) · 0,60→0,85 kliny papieru naklejane po kolei od lewej · 0,88 południk ·
  // 0,95 gałka, flaga-szpilka i wstążka.
  const GLOBE = { zc: 72, R: 47, tilt: 20, e: Math.PI / 6, rf: 1.32, rr: 1.2 };
  const RAD = Math.PI / 180;
  // Punkt kuli (długość λ, szerokość φ w stopniach) w układzie środka kuli: [x, y (w dół), z (> 0: widoczny)].
  const gp = (lam, phi) => {
    const l = lam * RAD;
    const f = phi * RAD;
    const { e, R } = GLOBE;
    return [R * Math.cos(f) * Math.sin(l), R * (Math.cos(f) * Math.cos(l) * Math.sin(e) - Math.sin(f) * Math.cos(e)), Math.sin(f) * Math.sin(e) + Math.cos(f) * Math.cos(l) * Math.cos(e)];
  };
  // Najniższa widoczna szerokość na południku λ (tam południk dochodzi do brzegu kuli).
  const phiMin = (lam) => Math.atan(-Math.cos(lam * RAD) / Math.tan(GLOBE.e)) / RAD;
  const gpath = (pts, close = false) => (pts.length ? `M${pts.map((q) => `${f1(q[0])},${f1(q[1])}`).join('L')}${close ? 'Z' : ''}` : '');
  // Obszar sklejony do południka lb (od −180°): południk lb od bieguna do brzegu, brzeg kuli przez lewą stronę
  // do szczytu, południk tylny (180°) z powrotem do bieguna.
  function goreRegion(lb) {
    if (lb <= -180) return '';
    const { R } = GLOBE;
    const pts = [];
    const fm = phiMin(lb);
    for (let i = 0; i <= 24; i++) pts.push(gp(lb, 90 - (i / 24) * (90 - fm)));
    const last = pts[pts.length - 1];
    let t0 = Math.atan2(last[1], last[0]);
    if (t0 < -Math.PI / 2 - 1e-6) t0 += 2 * Math.PI;
    const t1 = 1.5 * Math.PI;
    const n = Math.max(2, Math.ceil(((t1 - t0) / Math.PI) * 36));
    for (let i = 1; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; pts.push([R * Math.cos(t), R * Math.sin(t)]); }
    const fb = phiMin(180);
    for (let i = 1; i <= 8; i++) pts.push(gp(180, fb + ((90 - fb) * i) / 8));
    return gpath(pts, true);
  }
  // Widoczne odcinki krzywej na kuli (punkty z > 0).
  function visRuns(pts) {
    let d = '';
    let run = [];
    for (const q of pts) {
      if (q[2] > 0.005) run.push(q);
      else { if (run.length > 1) d += gpath(run); run = []; }
    }
    if (run.length > 1) d += gpath(run);
    return d;
  }
  // Wymyślone lądy: [λ, φ, promień w stopniach, ziarno] — tylko na przedniej półkuli.
  const LANDS = [[-46, 20, 24, 1], [24, -14, 21, 2], [8, 48, 13, 3], [-62, -30, 15, 4], [58, 30, 13, 5], [-14, -48, 10, 6]];
  S.temple = {
    name: 'Globus',
    height: 142,
    shadow: [],
    foot: [0.6, 0.6, 2.8, 2.8],
    // kula wisi wysoko na stojaku: jej cień to krąg przesunięty w lewo (h = 0 — bez smugi od podstawy)
    npCast: (p) => {
      const out = [];
      if (p >= 0.3) out.push({ x: 2, y: 2, r: 0.5, h: 16, a: 0.6 });
      if (p >= 0.42) out.push({ x: 2 - 1.8, y: 2 + 1.8, r: 1.32, h: 0, a: 0.35 });
      if (p >= 0.6) out.push({ x: 2 - 1.8, y: 2 + 1.8, r: 0.6 + 0.45 * clamp((p - 0.6) / 0.25, 0, 1), h: 0, a: 0.7 });
      return out;
    },
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { I, n1 } = K;
      const G = GLOBE;
      const uid = String(id).replace(/[^\w-]/g, '_');
      const [ox, oy] = I(2, 2, G.zc);
      const tilt = (s2) => `<g transform="translate(${n1(ox)},${n1(oy)}) rotate(${G.tilt})">${s2}</g>`;
      const at = (s2) => `<g transform="translate(${n1(ox)},${n1(oy)})">${s2}</g>`;
      const AZ = [45, 165, 285];
      const legPts = (a) => {
        const c = Math.cos(a * RAD);
        const sn = Math.sin(a * RAD);
        const P = (r, z) => I(2 + r * c, 2 + r * sn, z);
        return [P(G.rf, 0), P(G.rf + 0.22, 18), P(G.rr - 0.12, 44), P(G.rr, G.zc - 4)];
      };
      const leg = (a) => {
        const [p0, p1, p2, p3] = legPts(a);
        const d = `M${n1(p0[0])},${n1(p0[1])}C${n1(p1[0])},${n1(p1[1])} ${n1(p2[0])},${n1(p2[1])} ${n1(p3[0])},${n1(p3[1])}`;
        return `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="6.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${WAL}" stroke-width="4.8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#a87a52" stroke-width="1.2" stroke-linecap="round" transform="translate(1.1,0)"/>`
          + `<ellipse cx="${n1(p0[0])}" cy="${n1(p0[1] - 1)}" rx="4.4" ry="2.6" fill="${WALD}" stroke="${LINE}" stroke-width=".6"/>`;
      };
      let s = '';
      if (p < 0.3) {
        // kredowy krąg i trzy nogi leżące na macie (czekają na złożenie)
        const pts = [];
        for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push([2 + Math.cos(a) * G.rf, 2 + Math.sin(a) * G.rf, 1.2]); }
        s += chalk(K, pts, true, '');
        for (const a of AZ) {
          const c = Math.cos(a * RAD);
          const sn = Math.sin(a * RAD);
          s += chalk(K, [[2 + (G.rf - 0.1) * c, 2 + (G.rf - 0.1) * sn, 1.2], [2 + (G.rf + 0.1) * c, 2 + (G.rf + 0.1) * sn, 1.2]], false);
        }
        for (const [i, y] of [1.45, 2.0, 2.55].entries()) {
          const a = I(1.0, y, 2.2);
          const b = I(3.0, y + 0.08, 2.2);
          const m2 = I(2.0, y - 0.12, 2.2);
          const d = `M${n1(a[0])},${n1(a[1])}Q${n1(m2[0])},${n1(m2[1])} ${n1(b[0])},${n1(b[1])}`;
          s += `<path d="${d}" fill="none" stroke="rgba(80,60,90,.25)" stroke-width="6" transform="translate(-2,1.5)"/><path d="${d}" fill="none" stroke="${LINE}" stroke-width="5.6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${i % 2 ? '#8a5e3c' : WAL}" stroke-width="4.2" stroke-linecap="round"/>`;
        }
        return s;
      }
      // trójnóg: nogi z boku (za kulą), poprzeczki do piasty i krótka toczona kolumna
      const hub = I(2, 2, 13);
      for (const a of AZ.slice(1)) {
        const c = Math.cos(a * RAD);
        const sn = Math.sin(a * RAD);
        const st = I(2 + (G.rf + 0.12) * c, 2 + (G.rf + 0.12) * sn, 14);
        s += `<path d="M${n1(st[0])},${n1(st[1])}L${n1(hub[0])},${n1(hub[1])}" stroke="${LINE}" stroke-width="3.6"/><path d="M${n1(st[0])},${n1(st[1])}L${n1(hub[0])},${n1(hub[1])}" stroke="#8a5e3c" stroke-width="2.4"/>`;
        s += leg(a);
      }
      s += K.cyl(2, 2, 0.12, 18, WAL, 0, { lw: 0.8, t: '#9a6c47' });
      // pierścień horyzontu: tylna połowa (za kulą)
      const ro = G.rf * 45.25 + 0.3;
      const ri = (G.rf - 0.2) * 45.25;
      const rb = (G.rf - 0.06) * 45.25;
      const half = (r1, r2, up) => `M${f1(-r1)},0A${f1(r1)},${f1(r1 / 2)} 0 0 ${up ? 1 : 0} ${f1(r1)},0L${f1(r2)},0A${f1(r2)},${f1(r2 / 2)} 0 0 ${up ? 0 : 1} ${f1(-r2)},0Z`;
      const ringHalf = (up) => {
        let g = `<path d="${half(ro, ri, up)}" fill="#9a6c47"/><path d="${half(rb, ri + 3.2, up)}" fill="#efe4cc"/>`;
        let tk = '';
        for (let k = 0; k < 72; k++) {
          const t = (k / 72) * Math.PI * 2;
          if ((Math.sin(t) < 0) !== up) continue;
          const r1 = ri + 3.2;
          const r2 = k % 6 ? rb - 3 : rb;
          tk += `M${f1(Math.cos(t) * r1)},${f1((Math.sin(t) * r1) / 2)}L${f1(Math.cos(t) * r2)},${f1((Math.sin(t) * r2) / 2)}`;
        }
        g += `<path d="${tk}" stroke="${SEP}" stroke-width=".45" opacity=".8"/>`;
        g += `<path d="${half(ro, ri, up)}" fill="none" stroke="${LINE}" stroke-width=".9" stroke-linejoin="round"/>`;
        if (!up) g += `<path d="M${f1(-ro)},0A${f1(ro)},${f1(ro / 2)} 0 0 0 ${f1(ro)},0L${f1(ro)},4A${f1(ro)},${f1(ro / 2)} 0 0 1 ${f1(-ro)},4Z" fill="#6e4a2e" stroke="${LINE}" stroke-width=".8" stroke-linejoin="round"/>`;
        return g;
      };
      if (p >= 0.42) s += W(at(ringHalf(true)), 2);
      // szkielet kuli (od 0,52): kilka cienkich żeber wokół biegunów i równik, oś z mosiądzu
      let ball = '';
      if (p >= 0.52) {
        let rib = '';
        for (const lam of [0, 60, 120]) {
          const pts = [];
          for (let i = 0; i <= 72; i++) { const f = -90 + (i / 72) * 360; pts.push(f <= 90 ? gp(lam, f) : gp(lam + 180, 180 - f)); }
          rib += gpath(pts);
        }
        const eq = [];
        for (let i = 0; i <= 72; i++) eq.push(gp(-180 + i * 5, 0));
        rib += gpath(eq);
        const np = gp(0, 90);
        const sp = gp(0, -90);
        ball += `<path d="M${f1(np[0])},${f1(np[1] - 6)}L${f1(sp[0])},${f1(sp[1] + 6)}" stroke="${BRASSD}" stroke-width="1.4"/>`
          + `<path d="${rib}" fill="none" stroke="${LINE}" stroke-width="1.7"/><path d="${rib}" fill="none" stroke="#9a6c47" stroke-width=".9"/>`;
      }
      // kliny papieru (0,60 → 0,85): obszar przycięty do sklejonej części widocznej półkuli
      const gN = Math.round(clamp((p - 0.6) / 0.25, 0, 1) * 12);
      if (gN > 0) {
        const R = G.R;
        let sea = `<circle r="${R}" fill="#b9d4c9"/>`;
        for (const [lam, phi, r, sd] of LANDS) {
          const pts = [];
          let ok = true;
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2;
            const rr = r * (0.72 + 0.5 * hash(sd, i));
            const q = gp(lam + (Math.cos(a) * rr) / Math.max(0.35, Math.cos(phi * RAD)), phi + Math.sin(a) * rr * 0.8);
            if (q[2] < 0.04) ok = false;
            pts.push(q);
          }
          if (ok) sea += `<path d="${gpath(pts, true)}" fill="${sd % 2 ? '#d9c79a' : '#a9b496'}" stroke="${SEP}" stroke-width=".5" stroke-linejoin="round"/>`;
        }
        // siatka: południki co 30° (szwy klinów) i równoleżniki
        let gr = '';
        for (let lam = -150; lam <= 180; lam += 30) { const pts = []; for (let i = 0; i <= 36; i++) pts.push(gp(lam, -90 + i * 5)); gr += visRuns(pts); }
        let par = '';
        for (const f of [-60, -30, 0, 30, 60]) { const pts = []; for (let i = 0; i <= 72; i++) pts.push(gp(-180 + i * 5, f)); par += visRuns(pts); }
        sea += `<path d="${par}" fill="none" stroke="${SEP}" stroke-width=".45" stroke-opacity=".55"/><path d="${gr}" fill="none" stroke="${SEP}" stroke-width=".55" stroke-opacity=".7"/>`
          + `<circle r="${R}" fill="url(#nst-ball)"/>`;
        const reg = goreRegion(-180 + gN * 30);
        ball += `<clipPath id="nst-gc-${uid}"><path d="${reg}"/></clipPath><g clip-path="url(#nst-gc-${uid})">${sea}</g>`;
        // brzeg ostatniego naklejonego klina (świeży szew) i obrys kuli
        if (gN < 12) ball += `<path d="${reg}" fill="none" stroke="${SEP}" stroke-width=".6"/>`;
        else ball += `<circle r="${R}" fill="none" stroke="${LINE}" stroke-width="1.1"/>`;
      }
      // mosiężny południk z podziałką (od 0,88)
      if (p >= 0.88) {
        const rm = G.R + 5;
        let tk = '';
        for (let k = 0; k < 36; k++) { const t = (k / 36) * Math.PI * 2; tk += `M${f1(Math.cos(t) * (rm - 1.2))},${f1(Math.sin(t) * (rm - 1.2))}L${f1(Math.cos(t) * (rm + 1.2))},${f1(Math.sin(t) * (rm + 1.2))}`; }
        ball += `<circle r="${rm}" fill="none" stroke="${LINE}" stroke-width="4.8"/><circle r="${rm}" fill="none" stroke="${BRASS}" stroke-width="3.4"/><path d="${tk}" stroke="${BRASSD}" stroke-width=".5"/><circle r="${rm}" fill="none" stroke="${BRASSL}" stroke-width=".7" stroke-dasharray="${f1(rm * 0.6)} ${f1(rm * 5.7)}" stroke-dashoffset="${f1(rm * 0.5)}"/>`;
        if (p >= 0.95) ball += `<path d="M0,${-rm - 1}V${-rm - 12}" stroke="${LINE}" stroke-width="2.6"/><path d="M0,${-rm - 1}V${-rm - 12}" stroke="${BRASS}" stroke-width="1.4"/><circle cx="0" cy="${-rm - 6}" r="3.2" fill="${BRASS}" stroke="${LINE}" stroke-width=".6"/><circle cx=".9" cy="${-rm - 7}" r="1" fill="${BRASSL}"/>`;
      }
      if (ball) s += p >= 0.6 ? W(tilt(ball), 3) : tilt(ball);
      // przednia noga (przed kulą), potem przednia połowa pierścienia horyzontu
      s += leg(AZ[0]);
      {
        const a = AZ[0];
        const c = Math.cos(a * RAD);
        const sn = Math.sin(a * RAD);
        const st = I(2 + (G.rf + 0.12) * c, 2 + (G.rf + 0.12) * sn, 14);
        s += `<path d="M${n1(st[0])},${n1(st[1])}L${n1(hub[0])},${n1(hub[1])}" stroke="${LINE}" stroke-width="3.6"/><path d="M${n1(st[0])},${n1(st[1])}L${n1(hub[0])},${n1(hub[1])}" stroke="#8a5e3c" stroke-width="2.4"/>`;
      }
      if (p >= 0.42) s += W(at(ringHalf(false)), 2);
      if (p >= 0.95) {
        // flaga-szpilka wbita w globus (cel badań) i wstążka drużyny na przedniej nodze
        const q = gp(38, 38);
        const t = G.tilt * RAD;
        const bx = ox + q[0] * Math.cos(t) - q[1] * Math.sin(t);
        const by = oy + q[0] * Math.sin(t) + q[1] * Math.cos(t);
        s += pinFlagAt(bx, by, color, 30, 16, 12, 14);
        const [p0, , , p3] = legPts(AZ[0]);
        const mx2 = p0[0] + (p3[0] - p0[0]) * 0.55;
        const my2 = p0[1] + (p3[1] - p0[1]) * 0.55;
        const dark = shade(color, -0.4);
        s += `<g transform="translate(${n1(mx2)},${n1(my2)})"><path d="M0,0 C-7,-6 -10,2 -1,1 Z M0,0 C7,-6 10,2 1,1 Z" fill="${color}" stroke="${dark}" stroke-width=".6" stroke-linejoin="round"/>`
          + `<path d="M-1,1 L-4,10 L-2,9 L-1,11 Z M1,1 L4,9.5 L2,8.8 L1.4,10.6 Z" fill="${shade(color, -0.12)}" stroke="${dark}" stroke-width=".5" stroke-linejoin="round"/><circle r="1.5" fill="${shade(color, 0.15)}" stroke="${dark}" stroke-width=".5"/></g>`;
      }
      return s;
    },
  };

  // ======================================================================
  //  KREDENS — dane i raporty
  // ======================================================================
  // Długi kredens malowany na kremowo, z blatem z orzecha (dłuższy bok wzdłuż y, front na prawej, oświetlonej ścianie):
  // dolna część ok. 48 px z szufladami, drzwiczkami z mosiężnymi gałkami i środkową wnęką zasłoniętą marszczoną
  // zasłonką w kolorze drużyny; cofnięta nadstawka z trzema otwartymi półkami ze słojami (guziki, nici), pudełkami
  // próbek i teczkami z etykietami w kolorze drużyny, kremowa falbanka z ząbkami pod półkami, mosiężna lampka
  // na gzymsie.
  // Etapy: 0,18 kreda i cokół · 0,30 korpus dolny · 0,42 szuflady, drzwiczki, zasłonka i blat · 0,55 boki nadstawki ·
  // 0,65 półki · 0,75→0,92 półki zapełniają się rząd po rzędzie · 0,95 gzyms, lampka i flaga-szpilka.
  const KRED = { x0: 0.8, x1: 2.4, y0: 0.2, y1: 3.8, hb: 46, hx0: 0.9, hx1: 1.74, hy0: 0.3, hy1: 3.7, hh: 112, paint: '#ece2cf', shelves: [70, 92] };
  S.stoa = {
    name: 'Kredens',
    height: 155,
    shadow: [],
    foot: [0.8, 0.2, 1.6, 3.6],
    npCast: (p) => {
      const k = KRED;
      const out = [[k.x0, k.y0, k.x1 - k.x0, k.y1 - k.y0, p < 0.3 ? 5 : 50]];
      if (p >= 0.55) out.push([k.hx0, k.hy0, k.hx1 - k.hx0, k.hy1 - k.hy0, k.hh + (p >= 0.95 ? 5 : 0), 0.85]);
      return out;
    },
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { Q, D, I, n1, plane, prism } = K;
      const k = KRED;
      const PAINT = k.paint;
      let s = '';
      // cokół z orzecha
      const plinth = prism(k.x0 + 0.08, k.y0 + 0.08, k.x1 - k.x0 - 0.16, k.y1 - k.y0 - 0.16, 5, WAL, 0, { lw: 0.9 });
      s += p < 0.3 ? W(plinth, 1) : plinth;
      if (p < 0.3) return s + sketch(D([[k.x1, k.y0, 5], [k.x1, k.y0, k.hb], [k.x1, k.y1, k.hb], [k.x1, k.y1, 5]], false) + D([[k.x1, k.y1, k.hb], [k.x0, k.y1, k.hb]], false));
      // korpus dolny: front (prawa ściana) z trzema przęsłami, bok (lewa ściana) z płycinami
      const U = (k.y1 - k.y0) * 32;
      const bays = [[4, 37], [40.5, 74.5], [78, U - 3.2]];
      let low = prism(k.x0, k.y0, k.x1 - k.x0, k.y1 - k.y0, k.hb - 5, PAINT, 5, { lw: 1, r: shade(PAINT, -0.05), l: shade(PAINT, -0.17) });
      s += W(low, 4);
      let fr = '';
      if (p < 0.42) {
        // otwarte przegródki (jeszcze bez szuflad i drzwiczek): ciepły mrok wnęk
        for (const [u1, u2] of bays) fr += `<rect x="${u1 + 1}" y="-44" width="${f1(u2 - u1 - 2)}" height="9" fill="${HOLE}" fill-opacity=".8"/><rect x="${u1 + 1}" y="-32" width="${f1(u2 - u1 - 2)}" height="24" fill="${HOLE}" fill-opacity=".7"/>`;
      } else {
        for (const [i, [u1, u2]] of bays.entries()) {
          const um = (u1 + u2) / 2;
          // szuflada u góry
          fr += `<rect x="${u1 + 1}" y="-44" width="${f1(u2 - u1 - 2)}" height="9" fill="${shade(PAINT, 0.04)}" stroke="${SEP}" stroke-width=".6"/><circle cx="${f1(um)}" cy="-39.5" r="1.6" fill="${BRASS}" stroke="${LINE}" stroke-width=".45"/>`;
          if (i === 1) {
            // środkowa wnęka: marszczona zasłonka w kolorze drużyny z ząbkowanym dołem
            let cur = `M${u1 + 1},-32 H${f1(u2 - 1)} V-10 L${pp(pinked([u2 - 1, -10], [u1 + 1, -10], 1.7, -1))} Z`;
            let folds = '';
            for (let u = u1 + 4; u < u2 - 2; u += 4.2) folds += `M${f1(u)},-31 V-11`;
            fr += `<rect x="${u1 + 1}" y="-32" width="${f1(u2 - u1 - 2)}" height="24" fill="${HOLE}" fill-opacity=".6"/><path d="${cur}" fill="${color}"/><path d="${cur}" fill="url(#nst-fold)"/><path d="${folds}" stroke="${shade(color, -0.32)}" stroke-width=".6" opacity=".8"/>`
              + `<path d="${cur}" fill="none" stroke="${shade(color, -0.45)}" stroke-width=".6"/><path d="M${u1},-32.5 H${u2}" stroke="${BRASSD}" stroke-width="1.1"/>`;
          } else {
            fr += `<rect x="${u1 + 1}" y="-32" width="${f1(u2 - u1 - 2)}" height="24" fill="${shade(PAINT, 0.02)}" stroke="${SEP}" stroke-width=".6"/><rect x="${u1 + 4}" y="-29" width="${f1(u2 - u1 - 8)}" height="18" fill="none" stroke="${SEP2}" stroke-width=".5"/>`
              + `<circle cx="${f1(i ? u1 + 5 : u2 - 5)}" cy="-20" r="1.5" fill="${BRASS}" stroke="${LINE}" stroke-width=".45"/>`;
          }
        }
      }
      s += plane([k.x1, k.y1, 0], '-y', fr);
      s += plane([k.x0, k.y1, 0], 'x', `<rect x="4" y="-42" width="${f1((k.x1 - k.x0) * 32 - 8)}" height="32" fill="none" stroke="${SEP2}" stroke-width=".55" stroke-opacity=".9"/>`);
      // blat z orzecha; potem szkic nadstawki (następna część), zanim staną jej boki
      if (p >= 0.42) s += W(prism(k.x0 - 0.05, k.y0 - 0.05, k.x1 - k.x0 + 0.1, k.y1 - k.y0 + 0.1, 4, WAL, k.hb, { lw: 1, t: '#8f6342' }), 3);
      if (p >= 0.42 && p < 0.55) s += sketch(D([[k.hx1, k.hy0, k.hb + 4], [k.hx1, k.hy0, k.hh], [k.hx1, k.hy1, k.hh], [k.hx1, k.hy1, k.hb + 4]], false) + D([[k.hx1, k.hy1, k.hh], [k.hx0, k.hy1, k.hh]], false));
      if (p < 0.55) return s;
      const zt = k.hb + 4;
      const t = 0.06;
      // nadstawka: tylna ściana i dalszy bok od środka
      let hut = Q([[k.hx0 + t, k.hy0, k.hh], [k.hx0 + t, k.hy1, k.hh], [k.hx0 + t, k.hy1, zt], [k.hx0 + t, k.hy0, zt]], shade(PAINT, -0.12))
        + Q([[k.hx0, k.hy0 + t, k.hh], [k.hx1, k.hy0 + t, k.hh], [k.hx1, k.hy0 + t, zt], [k.hx0, k.hy0 + t, zt]], shade(PAINT, -0.26))
        + Q([[k.hx0 + t, k.hy0, zt + 30], [k.hx0 + t, k.hy1, zt + 30], [k.hx0 + t, k.hy1, zt], [k.hx0 + t, k.hy0, zt]], 'url(#nst-ao)');
      hut += Q([[k.hx0, k.hy0, k.hh], [k.hx1, k.hy0, k.hh], [k.hx1, k.hy0 + t, k.hh], [k.hx0, k.hy0 + t, k.hh]], shade(PAINT, 0.08));
      s += W(hut, 4) + `<path d="${D([[k.hx0, k.hy1, k.hh], [k.hx0, k.hy0, k.hh], [k.hx1, k.hy0, k.hh], [k.hx1, k.hy0, zt]], false)}" fill="none" stroke="${LINE}" stroke-width="1" stroke-linejoin="round"/>`;
      // półki z zawartością: od dolnej (na blacie) do górnej; zawartość przybywa rząd po rzędzie
      const levels = [zt, ...k.shelves.map((z) => z + 3)];
      const fill = clamp((p - 0.75) / 0.17, 0, 1) * 3;
      const board = (z) => {
        let b = prism(k.hx0 + t, k.hy0 + t, k.hx1 - k.hx0 - t, k.hy1 - k.hy0 - 2 * t, 3, PAINT, z, { lw: 0.8, ao: false });
        // kremowa falbanka z ząbkami pod przednią krawędzią półki
        let sc = `M0,${-z} H${f1((k.hy1 - k.hy0 - 2 * t) * 32)}`;
        const n = Math.round((k.hy1 - k.hy0) * 4);
        const L2 = (k.hy1 - k.hy0 - 2 * t) * 32;
        for (let i = n; i > 0; i--) sc += ` Q${f1((L2 * (i - 0.5)) / n)},${f1(-z + 5.5)} ${f1((L2 * (i - 1)) / n)},${-z}`;
        b += plane([k.hx1, k.hy1 - t, 0], '-y', `<path d="${sc}Z" fill="#fbf4e6" stroke="${SEP}" stroke-width=".5" stroke-linejoin="round"/>`);
        return b;
      };
      for (let r = 0; r < 3; r++) {
        if (r > 0) { if (p >= 0.65) s += board(k.shelves[r - 1]); else break; }
        const f = clamp(fill - r, 0, 1);
        if (f > 0) s += shelfRow(K, levels[r], f, r * 7 + 3, color);
      }
      if (p >= 0.65) s += prism(k.hx0 + t, k.hy0 + t, k.hx1 - k.hx0 - t, k.hy1 - k.hy0 - 2 * t, 3, PAINT, k.hh - 3, { lw: 0.8, ao: false });
      // bliższy bok nadstawki (z zewnątrz) z przednią krawędzią
      s += W(prism(k.hx0, k.hy1 - t, k.hx1 - k.hx0, t, k.hh - zt, PAINT, zt, { lw: 1, l: shade(PAINT, -0.18) }), 4);
      // gzyms, lampka i flaga-szpilka
      if (p >= 0.95) {
        s += W(prism(k.hx0 - 0.05, k.hy0 - 0.05, k.hx1 - k.hx0 + 0.12, k.hy1 - k.hy0 + 0.1, 5, WAL, k.hh, { lw: 1, t: '#8f6342' }), 3);
        const ly = 3.2;
        const zl = k.hh + 5;
        s += K.cyl(1.32, ly, 0.08, 1.6, BRASS, zl, { lw: 0.5, t: BRASSL });
        const [lx, lyy] = I(1.32, ly, zl);
        s += `<path d="M${n1(lx)},${n1(lyy - 1.6)}V${n1(lyy - 11)}" stroke="${LINE}" stroke-width="1.8"/><path d="M${n1(lx)},${n1(lyy - 1.6)}V${n1(lyy - 11)}" stroke="${BRASS}" stroke-width=".9"/>`
          + `<ellipse cx="${n1(lx)}" cy="${n1(lyy - 6)}" rx="9" ry="5" fill="url(#nst-warm)" fill-opacity=".7"/>`
          + `<path d="M${n1(lx - 6.4)},${n1(lyy - 10.4)} Q${n1(lx - 5.6)},${n1(lyy - 17)} ${n1(lx)},${n1(lyy - 17.4)} Q${n1(lx + 5.6)},${n1(lyy - 17)} ${n1(lx + 6.4)},${n1(lyy - 10.4)} Z" fill="${BRASS}" stroke="${LINE}" stroke-width=".7"/>`
          + `<path d="M${n1(lx - 6.4)},${n1(lyy - 10.4)} Q${n1(lx - 5.6)},${n1(lyy - 17)} ${n1(lx)},${n1(lyy - 17.4)} Q${n1(lx + 5.6)},${n1(lyy - 17)} ${n1(lx + 6.4)},${n1(lyy - 10.4)} Z" fill="url(#nst-cyl)"/><ellipse cx="${n1(lx)}" cy="${n1(lyy - 10.4)}" rx="6.4" ry="1.4" fill="#fff1c8"/>`;
        s += pinFlag(K, 1.32, 2.55, k.hh + 5, color);
      }
      // rusztowanie z ołówków przy bliższym boku (prace przy nadstawce)
      if (p < 0.92) s += scaffold(K, [0.95, 1.6, 2.25].map((x) => [x, k.y1 + 0.26, k.hh - 6]), 0);
      return s;
    },
  };
  // Rząd na półce kredensu: słoje z guzikami i nićmi, pudełka próbek, teczki z etykietami w kolorze drużyny.
  // f — ile rzędu już stoi (0..1, od tyłu), seed — ziarno układu.
  function shelfRow(K, z, f, seed, color) {
    const k = KRED;
    let s = '';
    let y = k.hy0 + 0.16;
    const end = k.hy0 + 0.16 + (k.hy1 - k.hy0 - 0.32) * f;
    let i = 0;
    const xc = (k.hx0 + k.hx1) / 2 + 0.04;
    while (y < end - 0.1 && i < 30) {
      const kind = Math.floor(hash(seed, i) * 3);
      if (kind === 0) {
        // słój z mosiężną nakrętką i zawartością (guziki albo nici)
        const r = 0.09 + hash(i, seed) * 0.03;
        const h = 12 + hash(seed + 1, i) * 4;
        const fillc = ['#e2b8ac', '#b7c2a2', '#d9c7a4', '#c9b2d6'][Math.floor(hash(i, 3 + seed) * 4)];
        s += K.cyl(xc, y + r, r, h * 0.6, fillc, z, { lw: 0.5, top: false }) + K.cyl(xc, y + r, r, h, '#dfe8e2', z, { side: 'rgba(223,232,226,.35)', t: 'rgba(240,246,242,.5)', lw: 0.6, sh: false })
          + K.cyl(xc, y + r, r * 0.9, 2.2, BRASS, z + h, { lw: 0.5, t: BRASSL });
        y += r * 2 + 0.05;
      } else if (kind === 1) {
        // pudełko z próbkami: kolorowe brzegi kart na wierzchu
        const w = 0.26;
        const h = 8 + hash(i, seed + 2) * 3;
        s += K.prism(xc - 0.16, y, 0.32, w, h, i % 2 ? KRAFT : '#e9ddc6', z, { lw: 0.6, ao: false });
        for (const [j, c] of ['#f48270', '#7f549e', '#a9b496', '#c3549d'].entries()) {
          const yy = y + 0.04 + j * 0.05;
          s += `<path d="${K.D([[xc - 0.12, yy, z + h + 0.3], [xc + 0.12, yy, z + h + 0.3]], false)}" stroke="${c}" stroke-width=".9"/>`;
        }
        y += w + 0.05;
      } else {
        // teczki stojące grzbietami do przodu, z etykietami w kolorze drużyny
        const n = 3 + Math.floor(hash(seed, i + 9) * 3);
        for (let j = 0; j < n; j++) {
          const h = 17 + hash(j, i + seed) * 4;
          const c = ['#c9a675', '#b7c2a2', '#e2b8ac', '#8a8f9a'][(j + i) % 4];
          s += K.prism(xc - 0.17, y, 0.34, 0.06, h, c, z, { lw: 0.5, ao: false })
            + K.plane([xc + 0.17, y + 0.06, z], '-y', `<rect x=".3" y="${f1(-h + 3)}" width="1.3" height="4" fill="${color}"/>`);
          y += 0.065;
        }
        y += 0.05;
      }
      i += 1;
    }
    return s;
  }

  // ======================================================================
  //  WYSTRÓJ PLACU BUDOWY
  // ======================================================================
  // Wszystko w obrębie działki: lokalne x, y od −0.15 do 5.33 (przy s = 6 działka kończy się na 5.33, a 0 to jej
  // tylna krawędź przy każdym rozmiarze). Tył (płaski, pod wszystkim): mata do cięcia z siatką i podziałką na rancie,
  // na początku kreda krawiecka wokół obrysu budowli, cienie budowli i żurawia. Przód: żuraw-lampa w prawym tylnym
  // narożniku (opts.crane 'left' — cały plac w lustrze), stosy tektury, bele tkanin, szpulki, klej, linijki,
  // proporzec drużyny za stołem planów z pudełka zapałek i kurz z papieru przy pracy.

  // Mata do cięcia (samogojąca): szarozielona, z jaśniejszą siatką co pół pola, mocniejszą co dwa pola, kremowym
  // rantem z podziałką na dwóch przednich bokach i cienką krawędzią maty (grubość ok. 1 px).
  function mat(K) {
    const a = -0.15;
    const b = 5.33;
    const z = 1;
    const r = 0.16;
    const { P } = K;
    const rim = `M${P(a + r, a, z)}L${P(b - r, a, z)}Q${P(b, a, z)} ${P(b, a + r, z)}L${P(b, b - r, z)}Q${P(b, b, z)} ${P(b - r, b, z)}L${P(a + r, b, z)}Q${P(a, b, z)} ${P(a, b - r, z)}L${P(a, a + r, z)}Q${P(a, a, z)} ${P(a + r, a, z)}Z`;
    // krawędź maty od strony widza (przednie boki) — ciemniejszy pasek 1 px
    let s = `<path d="M${P(b, a + r, 0)}L${P(b, b - r, 0)}Q${P(b, b, 0)} ${P(b - r, b, 0)}L${P(a + r, b, 0)}L${P(a + r, b, z)}Q${P(b, b, z)} ${P(b, b - r, z)}L${P(b, a + r, z)}Z" fill="#7c826b"/>`;
    s += `<path d="${rim}" fill="#a6ab94"/>`;
    // rant: kremowy pas wzdłuż brzegu (wewnętrzna krawędź pasa)
    const e = 0.2;
    const inner = `M${P(a + e, a + e, z)}L${P(b - e, a + e, z)}L${P(b - e, b - e, z)}L${P(a + e, b - e, z)}Z`;
    s += `<path d="${rim}${inner}" fill="#dcdac4" fill-rule="evenodd" fill-opacity=".75"/>`;
    // siatka: drobna co pół pola, główna co dwa pola
    let minor = '';
    let major = '';
    for (let t = 0; t <= 5.0; t += 0.5) {
      const line = `M${P(t, a + e, z)}L${P(t, b - e, z)}M${P(a + e, t, z)}L${P(b - e, t, z)}`;
      if (Math.abs(t % 2) < 0.01) major += line;
      else minor += line;
    }
    s += `<path d="${minor}" stroke="#e9ecdc" stroke-width=".55" opacity=".45"/><path d="${major}" stroke="#f4f1e2" stroke-width=".9" opacity=".6"/>`;
    // podziałka na rancie przednich boków (kreski co ćwierć pola, dłuższe co pole) — bez cyfr
    let tk = '';
    for (let t = 0.25; t < b - 0.1; t += 0.25) {
      const L = Math.abs(t % 1) < 0.01 ? 0.13 : 0.07;
      tk += `M${P(b, t, z)}L${P(b - L, t, z)}M${P(t, b, z)}L${P(t, b - L, z)}`;
    }
    s += `<path d="${tk}" stroke="#6c715c" stroke-width=".5" opacity=".7"/>`;
    // ukośna linia pomocnicza 45° (jak na prawdziwej macie)
    s += `<path d="M${P(a + e + 0.3, a + e + 0.3, z)}L${P(b - e - 0.3, b - e - 0.3, z)}" stroke="#eef0e2" stroke-width=".6" stroke-dasharray="3 3" stroke-opacity=".4"/>`;
    s += `<path d="${rim}" fill="none" stroke="#6c715c" stroke-width=".8" stroke-opacity=".9"/>`;
    return s;
  }

  // Obrys budowli kredą i kropkowana linia cięcia wokół (na początku budowy).
  function chalkFoot(K, x, y, w, d) {
    const e = 0.12;
    return chalk(K, [[x, y, 1.2], [x + w, y, 1.2], [x + w, y + d, 1.2], [x, y + d, 1.2]])
      + `<path d="${K.D([[x - e, y - e, 1.2], [x + w + e, y - e, 1.2], [x + w + e, y + d + e, 1.2], [x - e, y + d + e, 1.2]])}" fill="none" stroke="#5f6352" stroke-width=".7" stroke-dasharray="1.2 2" stroke-opacity=".75"/>`;
  }

  // Cień budowli z brył tego etapu (npCast(p) → [[x, y, w, d, h], …] w opisie budowli).
  function castOf(K, type, p) {
    const st = type ? S[type] : null;
    if (!st || typeof st.npCast !== 'function') return '';
    return st.npCast(p).map((c, i) => (Array.isArray(c)
      ? cast(K, c[0], c[1], c[2], c[3], c[4], c[5] ?? (i ? 0.7 : 1))
      : castRound(K, c.x, c.y, c.r, c.h, c.a ?? (i ? 0.7 : 1)))).join('');
  }
  // Cień walca o promieniu r (pola): krąg podstawy przesunięty w lewo i obwiednia obu kręgów (kapsuła).
  function castRound(K, cx, cy, r, h, a = 1) {
    const s = Math.min(2.8, h / 40);
    const pts = [];
    // półokrąg podstawy od strony słońca (−135°…45°) i półokrąg cienia od strony przeciwnej (45°…225°)
    for (let i = 0; i <= 16; i++) { const t = (-3 * Math.PI) / 4 + (i / 16) * Math.PI; pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t), 0]); }
    for (let i = 0; i <= 16; i++) { const t = Math.PI / 4 + (i / 16) * Math.PI; pts.push([cx - s + r * Math.cos(t), cy + s + r * Math.sin(t), 0]); }
    return K.Q(pts, `rgba(90,68,98,${f2(0.15 * a)})`) + K.Q(pts.map(([x, y]) => [cx + (x - cx) * 1.03, cy + (y - cy) * 1.03, 0]), `rgba(90,68,98,${f2(0.05 * a)})`);
  }

  // Żuraw z lampy kreślarskiej (lampa z przegubami): ciężka okrągła stopa z orzecha z mosiężnym rantem, dolne ramię
  // odchylone na zewnątrz, przy nim dwie sprężyny, górne ramię wysunięte nad budowlę, mosiężne przeguby; na końcu
  // szpulka nici jako krążek, z niej nitka do mosiężnego haka z ładunkiem (arkusz tektury albo bela tkaniny).
  // Przy pracy górne ramię kiwa się na łokciu (turn), a ładunek jedzie w górę i w dół (hoist); w spoczynku wszystko
  // stoi (wypiekane), a ładunek wisi tuż nad matą. Stopa w x 4.6–5.2, y −0.08–0.52; ramię nad prawym tylnym narożnikiem.
  const CR = { B: [4.92, 0.22], H: 10, E: [5.1, 0.22, 84], T: [3.94, 0.24, 140] };
  function craneShadow(D) {
    const sh = 'rgba(90,68,98,.15)';
    const { B } = CR;
    const s = (x, y, z) => [x - z / 40, y + z / 40, 0]; // rzut na podłogę w lewo
    return D.Q([[B[0] - 0.26, B[1] - 0.22, 0], [B[0] + 0.28, B[1] - 0.22, 0], [B[0] + 0.28, B[1] + 0.26, 0], [B[0] - 0.42, B[1] + 0.44, 0], [B[0] - 0.42, B[1] + 0.04, 0]], sh)
      + `<path d="${D.D([s(B[0], B[1], CR.H), s(5.0, 0.22, 44)], false)}" fill="none" stroke="${sh}" stroke-width="3.4" stroke-linecap="round"/>`;
  }
  function crane(D, p, busy, uid, type) {
    const { I, n1, mx } = D;
    const { B, E, T } = CR;
    const H = [B[0], B[1], CR.H];
    const pt = (q) => I(q[0], q[1], q[2]);
    // ramię: ciemny obrys, kremowa emalia, jasny refleks z prawej
    const bar = (a, b, w = 3.4) => {
      const pa = pt(a);
      const pb = pt(b);
      const d = `M${n1(pa[0])},${n1(pa[1])}L${n1(pb[0])},${n1(pb[1])}`;
      const hd = `M${n1(pa[0] + 0.7)},${n1(pa[1])}L${n1(pb[0] + 0.7)},${n1(pb[1])}`;
      return `<path d="${d}" stroke="${LINE}" stroke-width="${f1(w + 1.8)}" stroke-linecap="round"/><path d="${d}" stroke="${ENAMEL}" stroke-width="${w}" stroke-linecap="round"/><path d="${hd}" stroke="#fffaf0" stroke-width=".7" stroke-linecap="round" stroke-opacity=".85"/>`;
    };
    // sprężyna: drobny zygzak równoległy do ramienia, z boku
    const spring = (a, b, off, n = 14) => {
      const pa = pt(a);
      const pb = pt(b);
      const dx = pb[0] - pa[0];
      const dy = pb[1] - pa[1];
      const L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L;
      const ny = dx / L;
      let d = `M${n1(pa[0] + nx * off)},${n1(pa[1] + ny * off)}`;
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const k = off + (i % 2 ? 1.5 : -1.5);
        d += `L${n1(pa[0] + dx * t + nx * k)},${n1(pa[1] + dy * t + ny * k)}`;
      }
      return `<path d="${d}" fill="none" stroke="${BRASSD}" stroke-width=".85" stroke-linejoin="round"/>`;
    };
    const knuckle = (q, r = 2.8) => { const [x, y] = pt(q); return `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${BRASS}" stroke="${LINE}" stroke-width=".7"/><circle cx="${n1(x + 0.7 * mx)}" cy="${n1(y - 0.7)}" r="${f1(r * 0.36)}" fill="${BRASSL}"/>`; };
    let s = blot(D, B[0], B[1], 17, 7.4, 0.2);
    // stopa: niski walec z orzecha, mosiężny rant i piasta przegubu
    s += W(D.cyl(B[0], B[1], 0.3, 7, WAL, 0, { lw: 1, t: '#8c6040' }), 2)
      + D.cyl(B[0], B[1], 0.29, 0.7, BRASS, 7, { lw: 0.4, sh: false, t: BRASSL }) + D.cyl(B[0], B[1], 0.08, CR.H - 7, BRASS, 7, { lw: 0.6 });
    // dolne ramię ze sprężynami przy stopie (stoi zawsze)
    const sA = [H[0] + 0.02, H[1], H[2] + 6];
    const sB = [H[0] + 0.1, H[1], H[2] + 40];
    s += spring(sA, sB, -4.6 * mx) + bar(H, E) + spring(sA, sB, 4.4 * mx) + knuckle(H, 2.4);
    // górne ramię, szpulka, nitka i ładunek
    const hl = busy ? 34 + 62 * p : 3; // wysokość spodu ładunku (w spoczynku tuż nad matą)
    const ld = [T[0], T[1]];
    const reelZ = T[2];
    let top = bar(E, T, 3) + knuckle(E, 3);
    // szpulka (oś wzdłuż y): tylny kołnierz, nawój nici, przedni kołnierz z otworem; mosiężne widełki
    const fl = (dy, c) => D.plane([T[0], T[1] + dy, reelZ], 'x', `<circle r="8" fill="${c}" stroke="${LINE}" stroke-width=".7"/>`);
    const pb = pt([T[0], T[1] - 0.09, reelZ]);
    const pf = pt([T[0], T[1] + 0.09, reelZ]);
    top += fl(-0.09, '#8a5e3c') + `<path d="M${n1(pb[0])},${n1(pb[1])}L${n1(pf[0])},${n1(pf[1])}" stroke="${LINE}" stroke-width="12" stroke-linecap="round"/><path d="M${n1(pb[0])},${n1(pb[1])}L${n1(pf[0])},${n1(pf[1])}" stroke="#ece0c4" stroke-width="10.4" stroke-linecap="round"/>`
      + `<path d="M${n1(pb[0] - 3.6)},${n1(pb[1] - 2.6)}L${n1(pf[0] - 3.6)},${n1(pf[1] - 2.6)}M${n1(pb[0])},${n1(pb[1] + 0.4)}L${n1(pf[0])},${n1(pf[1] + 0.4)}M${n1(pb[0] + 3)},${n1(pb[1] + 3)}L${n1(pf[0] + 3)},${n1(pf[1] + 3)}" stroke="#c9b089" stroke-width=".55"/>`
      + D.plane([T[0], T[1] + 0.09, reelZ], 'x', `<circle r="8" fill="#b48557" stroke="${LINE}" stroke-width=".7"/><circle r="5.6" fill="none" stroke="#8c6040" stroke-width=".5"/><circle r="1.8" fill="${WALD}"/><circle cx="2.4" cy="-3" r="1.1" fill="#d9ad7c" fill-opacity=".8"/>`)
      + knuckle([T[0], T[1] + 0.11, reelZ], 1.8);
    // ładunek na haku
    const [tx, ty] = pt([T[0], T[1], reelZ - 9]);
    const [hx, hy] = pt([ld[0], ld[1], hl + 24]);
    const fabric = type === 'catapult' || type === 'statue' || type === 'temple';
    let load = `<path d="M${n1(tx)},${n1(ty)}V${n1(hy)}" stroke="${LINE}" stroke-width="1.5"/><path d="M${n1(tx)},${n1(ty)}V${n1(hy)}" stroke="#efe6d4" stroke-width=".8"/>`
      + `<path d="M${n1(hx)},${n1(hy)}c0,2.6 ${f1(2.6 * mx)},3.4 ${f1(3.2 * mx)},1.2" fill="none" stroke="${LINE}" stroke-width="2.1" stroke-linecap="round"/><path d="M${n1(hx)},${n1(hy)}c0,2.6 ${f1(2.6 * mx)},3.4 ${f1(3.2 * mx)},1.2" fill="none" stroke="${BRASS}" stroke-width="1.1" stroke-linecap="round"/>`;
    if (fabric) {
      // bela tkaniny przewiązana sznurkiem, zawieszona na dwóch nitkach
      const a = pt([ld[0], ld[1] - 0.26, hl + 7]);
      const b = pt([ld[0], ld[1] + 0.26, hl + 7]);
      load += `<path d="M${n1(hx)},${n1(hy + 2)}L${n1(a[0])},${n1(a[1] - 6)}M${n1(hx)},${n1(hy + 2)}L${n1(b[0])},${n1(b[1] - 6)}" stroke="#efe6d4" stroke-width=".8"/>`
        + `<path d="M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}" stroke="${LINE}" stroke-width="13.6" stroke-linecap="round"/><path d="M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}" stroke="#d9c7a4" stroke-width="12" stroke-linecap="round"/>`
        + `<path d="M${n1(a[0])},${n1(a[1] - 3)}L${n1(b[0])},${n1(b[1] - 3)}" stroke="#efe2c4" stroke-width="2.4" stroke-linecap="round" stroke-opacity=".8"/>`
        + `<ellipse cx="${n1(b[0])}" cy="${n1(b[1])}" rx="5.2" ry="6" fill="#c9b48f" stroke="${LINE}" stroke-width=".6"/><path d="M${n1(b[0] - 2)},${n1(b[1])}a2,2.4 0 1 1 2.4,1.8" fill="none" stroke="${SEP2}" stroke-width=".5"/>`
        + `<path d="M${n1((a[0] + b[0]) / 2 - 1)},${n1((a[1] + b[1]) / 2 - 6.4)}l1.8,12.6" stroke="${SEP}" stroke-width=".8"/>`;
    } else {
      // arkusz tektury na dwóch nitkach (płaszczyzna x = const, falista krawędź u góry, kropkowane okno do wycięcia)
      const ya = ld[1] - 0.3;
      const yb = ld[1] + 0.3;
      const x = ld[0];
      const pa = pt([x, ya, hl + 26]);
      const pb2 = pt([x, yb, hl + 26]);
      load += `<path d="M${n1(hx)},${n1(hy + 2)}L${n1(pa[0])},${n1(pa[1])}M${n1(hx)},${n1(hy + 2)}L${n1(pb2[0])},${n1(pb2[1])}" stroke="#efe6d4" stroke-width=".8"/>`
        + D.Q([[x, ya, hl + 26], [x, yb, hl + 26], [x, yb, hl], [x, ya, hl]], CARD, ` stroke="${LINE}" stroke-width=".9" stroke-linejoin="round"`)
        + D.Q([[x, ya, hl + 26], [x, yb, hl + 26], [x, yb, hl + 24.4], [x, ya, hl + 24.4]], CARDL)
        + D.Q([[x, ya + 0.1, hl + 19], [x, ya + 0.32, hl + 19], [x, ya + 0.32, hl + 7], [x, ya + 0.1, hl + 7]], 'none', ` stroke="${SEP}" stroke-width=".55" stroke-dasharray="1 1.1"`);
    }
    if (busy) {
      // nitka nie może wystawać nad szpulkę, gdy ładunek jedzie w górę: przycięcie do wysokości szpulki
      top += `<clipPath id="nst-hc-${uid}"><rect x="${n1(tx - 40)}" y="${n1(ty)}" width="80" height="400"/></clipPath><g clip-path="url(#nst-hc-${uid})"><g class="hoist">${load}</g></g>`;
      const [ex, ey] = pt(E);
      s += `<g transform="translate(${n1(ex)},${n1(ey)})"><g class="turn"><g transform="translate(${n1(-ex)},${n1(-ey)})">${top}</g></g></g>`;
    } else {
      s += top + load;
    }
    return s;
  }

  // Stosy tektury: płaskie arkusze jeden na drugim (krawędzie z falą).
  function sheets(D, x, y, w, d, n, seed = 1) {
    let s = blot(D, x + w / 2, y + d / 2, w * 30, w * 12, 0.18);
    let st = '';
    for (let i = 0; i < n; i++) {
      const ox = (hash(seed, i) - 0.5) * 0.08;
      const oy = (hash(i, seed) - 0.5) * 0.08;
      st += D.prism(x + ox, y + oy, w, d, 2, i % 2 ? CARD : shade(CARD, 0.06), i * 2, { lw: 0.6, ao: false });
    }
    return s + st;
  }
  // Bela tkaniny leżąca wzdłuż x: zwój z jaśniejszym refleksem i spiralą na czole (z przodu, od strony +x).
  function bolt(K, x, y, z, c, len = 0.62) {
    const n1 = K.n1;
    const a = K.I(x, y, z + 5);
    const b = K.I(x + len, y, z + 5);
    return `<path d="M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}" stroke="${LINE}" stroke-width="11" stroke-linecap="round"/><path d="M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}" stroke="${c}" stroke-width="9.6" stroke-linecap="round"/>`
      + `<path d="M${n1(a[0])},${n1(a[1] - 2.6)}L${n1(b[0])},${n1(b[1] - 2.6)}" stroke="${shade(c, 0.25)}" stroke-width="2" stroke-linecap="round" stroke-opacity=".8"/>`
      + `<ellipse cx="${n1(b[0])}" cy="${n1(b[1])}" rx="4.4" ry="4.8" fill="${shade(c, -0.08)}" stroke="${LINE}" stroke-width=".55"/><path d="M${n1(b[0] - 1.6)},${n1(b[1])}a1.7,1.9 0 1 1 2,1.4" fill="none" stroke="${shade(c, -0.35)}" stroke-width=".45"/>`;
  }
  // Bele tkanin w barwach neutralnych, dwie na dole i jedna na wierzchu.
  function bolts(D, x, y) {
    const cols = ['#d9c7a4', '#b7c2a2', '#e2b8ac'];
    return blot(D, x + 0.32, y + 0.3, 20, 8, 0.18) + bolt(D, x, y, 0, cols[0]) + bolt(D, x, y + 0.3, 0, cols[1]) + bolt(D, x + 0.04, y + 0.15, 8.6, cols[2], 0.56);
  }
  // Wieża ze szpulek (trzy, jedna na drugiej).
  function spoolTower(D, x, y) {
    return blot(D, x, y, 10, 4.2, 0.2) + spool(D, x, y, 0, 1, '#b7c2a2') + spool(D, x, y, 11, 0.92, '#e2b8ac') + spool(D, x, y, 21.2, 0.84, '#7d5c7a');
  }
  // Ścinki papieru i tkanin (zamiast hałd urobku): miękka kupka w barwach tektury, kremu i kilku próbek.
  function scraps(D, x, y, k = 1, seed = 1) {
    const [cx, cy] = D.I(x, y);
    const n1 = D.n1;
    const cols = [CARD, CARDL, PAPER, '#e2b8ac', '#b7c2a2', KRAFT, LINEN, '#d9c7a4'];
    let s = `<ellipse cx="${n1(cx - 3 * k * D.mx)}" cy="${n1(cy + 1)}" rx="${n1(16 * k)}" ry="${n1(5.6 * k)}" fill="rgba(80,60,90,.18)"/>`;
    for (let i = 0; i < 11; i++) {
      const a = hash(seed + i, 1.3) * Math.PI * 2;
      const r = hash(i, seed) * 11 * k;
      const px = cx + Math.cos(a) * r;
      const py = cy - 1.5 + Math.sin(a) * r * 0.42 - (1 - r / (11 * k)) * 5 * k;
      const w2 = (2.4 + hash(seed, i + 3) * 2.6) * k;
      const rot = hash(seed + 3, i) * 180;
      s += `<rect x="${n1(px - w2)}" y="${n1(py - w2 * 0.45)}" width="${n1(w2 * 2)}" height="${n1(w2 * 0.9)}" rx=".4" transform="rotate(${f1(rot)} ${n1(px)} ${n1(py)})" fill="${cols[(i + seed) % cols.length]}" stroke="${LINE}" stroke-width=".4"/>`;
    }
    return s;
  }
  // Słoik kleju z pędzlem i nożyczki (lewy narożnik placu, nisko).
  function gluePot(D, x, y) {
    const n1 = D.n1;
    let s = blot(D, x, y, 11, 4.6, 0.2) + D.cyl(x, y, 0.13, 11, '#e9e1d0', 0, { t: '#f3edd9', lw: 0.8 });
    const [cx, cy] = D.I(x, y, 11);
    s += `<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="4.4" ry="2.1" fill="#f7f2e4" stroke="${SEP}" stroke-width=".4"/>`;
    s += pencil(D, [x + 0.02, y - 0.02, 9], [x - 0.08, y + 0.12, 26], { w: 2, c: '#c9a271', er: '#d9c7a4' });
    // nożyczki zamknięte, leżące obok
    const [sx, sy] = D.I(x + 0.36 * 1, y + 0.18, 0.6);
    s += `<g transform="translate(${n1(sx)},${n1(sy)}) scale(${D.mx},1)"><path d="M-9,-1.4 L4,-.4 L4,.6 L-9,1 Z" fill="#c8ccd0" stroke="${LINE}" stroke-width=".5"/><path d="M-9,-.4 L4,0" stroke="#eef1f4" stroke-width=".4"/>`
      + `<ellipse cx="6.8" cy="-1.6" rx="2.8" ry="1.7" fill="none" stroke="${CORAL}" stroke-width="1.3"/><ellipse cx="6.4" cy="1.6" rx="2.8" ry="1.7" fill="none" stroke="${CORAL}" stroke-width="1.3"/><circle cx="3.6" cy=".1" r=".8" fill="${BRASSD}"/></g>`;
    return s;
  }
  // Płaska taca z orzecha pełna guzików (po dwie dziurki), w barwach neutralnych i odrobinie koralu.
  function buttonTray(D, x, y) {
    const n1 = D.n1;
    let s = blot(D, x + 0.2, y + 0.13, 13, 5, 0.18) + D.prism(x, y, 0.42, 0.26, 3.4, WAL, 0, { lw: 0.6, ao: false, t: '#8f6342' });
    const cols = ['#efe6d6', CORAL, '#a9b496', '#6b7480', '#d1a031', '#7d5c7a', '#efe6d6', '#c9a675'];
    for (let i = 0; i < 9; i++) {
      const [bx, by] = D.I(x + 0.06 + (i % 3) * 0.13 + hash(i, 2) * 0.03, y + 0.05 + Math.floor(i / 3) * 0.075, 3.6);
      s += `<ellipse cx="${n1(bx)}" cy="${n1(by)}" rx="2.3" ry="1.25" fill="${cols[i % cols.length]}" stroke="${LINE}" stroke-width=".35"/><path d="M${n1(bx - 0.6)},${n1(by)}h.2M${n1(bx + 0.5)},${n1(by)}h.2" stroke="${LINE}" stroke-width=".5" stroke-opacity=".6"/>`;
    }
    return s;
  }
  // Linijki i ołówki ułożone w stos na dwóch gumkach.
  function rulerStack(D, x, y) {
    let s = blot(D, x + 0.45, y + 0.24, 26, 8, 0.18);
    s += D.prism(x + 0.12, y, 0.1, 0.46, 3, ERASER, 0, { lw: 0.5, ao: false }) + D.prism(x + 0.7, y, 0.1, 0.46, 3, ERASER, 0, { lw: 0.5, ao: false });
    s += ruler(D, [x, y + 0.03, 3], [x + 0.92, y + 0.03, 3], 0.14, 1.8) + ruler(D, [x, y + 0.2, 3], [x + 0.92, y + 0.2, 3], 0.14, 1.8, { c: '#dcc59a' });
    s += pencil(D, [x + 0.95, y + 0.18, 6.6], [x + 0.02, y + 0.18, 6.6], { w: 2.2 }) + pencil(D, [x + 0.9, y + 0.32, 6.6], [x + 0.08, y + 0.32, 6.6], { w: 2.2, c: '#c9a271' });
    return s;
  }
  // Stół planów z pudełka zapałek (do 16 px): na wierzchu przypięty plan z sepiowym rysunkiem i koralowym znakiem,
  // naparstek jako przycisk do papieru i ołówek; z boku pudełka draska.
  function planTable(D) {
    const { prism, Q, I, n1 } = D;
    const x = 4.46;
    const y = 4.58;
    const w = 0.6;
    const d = 0.36;
    const h = 10;
    let s = blot(D, x + w / 2, y + d / 2, 22, 8, 0.2);
    s += W(prism(x, y, w, d, h, KRAFT, 0, { lw: 0.9 }), 3);
    s += Q([[x + 0.05, y + d, 3.2], [x + w - 0.05, y + d, 3.2], [x + w - 0.05, y + d, 7], [x + 0.05, y + d, 7]], '#7a5a3e', ' opacity=".85"');
    const z = h + 0.3;
    s += Q([[x + 0.05, y + 0.04, z], [x + w - 0.06, y + 0.03, z], [x + w - 0.04, y + d - 0.04, z], [x + 0.06, y + d - 0.03, z]], PAPER, ` stroke="${SEP2}" stroke-width=".4"`);
    const ink = ` stroke="${SEP}" stroke-width=".5"`;
    s += Q([[x + 0.14, y + 0.09, z], [x + 0.4, y + 0.09, z], [x + 0.4, y + 0.27, z], [x + 0.14, y + 0.27, z]], 'none', ink)
      + Q([[x + 0.14, y + 0.09, z], [x + 0.24, y + 0.09, z], [x + 0.24, y + 0.18, z], [x + 0.14, y + 0.18, z]], 'none', ink);
    const [mx2, my2] = I(x + 0.33, y + 0.2, z);
    s += `<circle cx="${n1(mx2)}" cy="${n1(my2)}" r="1.5" fill="none" stroke="${CORAL}" stroke-width=".8"/>`;
    // szpilka z koralową główką w rogu planu, naparstek-przycisk i ołówek
    const [px, py] = I(x + 0.1, y + 0.07, z);
    s += `<path d="M${n1(px)},${n1(py)}V${n1(py - 4)}" stroke="${STEEL}" stroke-width=".7"/><circle cx="${n1(px)}" cy="${n1(py - 4.6)}" r="1.4" fill="url(#nst-pin)" stroke="${LINE}" stroke-width=".3"/>`;
    s += D.cyl(x + 0.5, y + 0.26, 0.06, 3.6, BRASS, z, { lw: 0.5, t: BRASSL });
    s += pencil(D, [x + 0.48, y + 0.06, z + 1], [x + 0.2, y + 0.3, z + 1], { w: 1.8 });
    return s;
  }
  // Proporzec drużyny na wysokiej szpilce krawieckiej za stołem planów (ok. 48 px): stalowy trzpień, koralowa
  // szklana główka, płat w kolorze drużyny z ząbkowanym brzegiem, fastrygą i przyszytym guzikiem (cloth).
  function standard(D, color) {
    const n1 = D.n1;
    const [bx, by] = D.I(4.45, 4.45, 0);
    const H = 48;
    const fw = 22;
    const fh = 18;
    const dark = shade(color, -0.42);
    const cloth = `M0,0 L${fw},0 L${pp(pinked([fw, 0], [fw, fh], 1.6, -0.9))} L${pp(pinked([fw, fh], [0, fh], 1.6, -0.9))} Z`;
    return `<ellipse cx="${n1(bx - 3 * D.mx)}" cy="${n1(by + 0.6)}" rx="6" ry="2.2" fill="rgba(80,60,90,.24)"/><ellipse cx="${n1(bx)}" cy="${n1(by)}" rx="2.4" ry="1.1" fill="#7c826b"/>`
      + `<path d="M${n1(bx)},${n1(by)}V${n1(by - H)}" stroke="${LINE}" stroke-width="3"/><path d="M${n1(bx)},${n1(by)}V${n1(by - H)}" stroke="${STEEL}" stroke-width="2"/><path d="M${n1(bx + 0.5)},${n1(by - 1)}V${n1(by - H + 1)}" stroke="#ece8de" stroke-width=".5"/>`
      + `<g transform="translate(${n1(bx)},${n1(by - H + 4)})"><g class="cloth"><path d="${cloth}" fill="${color}" stroke="${dark}" stroke-width=".7" stroke-linejoin="round"/><path d="${cloth}" fill="url(#nst-fold)"/>`
      + stitch([[2.2, 2.2], [fw - 2.6, 2.2], [fw - 2.6, fh - 2.8], [2.2, fh - 2.8]], '#fbf3e2', 0.7)
      // przyszyty guzik w rogu płata — ten sam rysunek co na fladze projektanta (art.js, A.npButton): wypukły, z rantem
      // w ciemnym kolorze drużyny i czterema drobnymi dziurkami, bez nici na krzyż (krzyżyk w kółku czytał się jak „zamknij”)
      + (D.A.npButton ? D.A.npButton(fw * 0.7, fh * 0.64, 2.3, dark) : '')
      + `<path d="M0,-1V3M0,${fh - 3}V${fh + 1}" stroke="${STEEL}" stroke-width="2"/></g></g>`
      + `<circle cx="${n1(bx)}" cy="${n1(by - H - 2.4)}" r="3.2" fill="url(#nst-pin)" stroke="#9c4a39" stroke-width=".5"/><circle cx="${n1(bx + 1)}" cy="${n1(by - H - 3.4)}" r=".9" fill="#ffe8de" fill-opacity=".9"/>`;
  }
  // Kurz przy pracy: puszek papieru i nitek (miękkie kłęby z gradientu, bez filtrów; CSS @keyframes dust).
  function dust(D, x, y, k = 1) {
    const [sx, sy] = D.I(x, y);
    let c = '';
    for (const [dx, dy, r, t] of [[-3, 0, 5.6, 0], [3.4, -1.2, 6.2, 0.6], [0, 1.4, 5, 1.2], [-5, -2.2, 5.8, 1.8]]) {
      c += `<circle cx="${dx}" cy="${dy}" r="${D.n1(r * k)}" style="fill:url(#nst-fluff);animation-delay:${t}s"/>`;
    }
    return `<g transform="translate(${D.n1(sx)},${D.n1(sy)})"><g class="dust">${c}</g></g>`;
  }

  S.decor = (x0, y0, p, color, busy, A, opts) => {
    A = A || window.Art;
    const K = kit(A, x0, y0, p);
    const mode = opts && opts.crane !== undefined ? opts.crane : 'right';
    const D = mode === 'left' ? flipKit(K, A, x0, y0) : K;
    const uid = `${x0}_${y0}`.replace(/[^\w]/g, '_');
    const type = opts && opts.type;
    const st = type ? S[type] : null;
    const [fx, fy, fw, fd] = (st && st.foot) || [0, 0, 4, 4];
    const early = p < 0.3;
    // tył: mata, kreda przy obrysie (na początku), cienie budowli i żurawia — wszystko płaskie
    const back = mat(K) + (early ? chalkFoot(K, fx, fy, fw, fd) : '') + castOf(K, type, p) + (mode ? craneShadow(D) : '');
    // przód, od tyłu do przodu: arkusze za żurawiem, żuraw, arkusze przed nim, ścinki, klej z nożyczkami, taca z guzikami, linijki,
    // bele tkanin, szpulki, proporzec, stół planów, kurz
    const front = sheets(D, 4.12, -0.12, 0.34, 0.22, 2, 3) + (mode ? crane(D, p, busy, uid, type) : '')
      + sheets(D, 4.1, 0.46, 0.4, 0.28, 4, 5)
      + scraps(D, 5.06, 2.05, early ? 1.3 : 0.95, 3) + gluePot(D, 0.42, 4.72) + buttonTray(D, 1.02, 5.0) + scraps(D, 2.02, 5.06, early ? 1.2 : 0.9, 7)
      + rulerStack(D, 2.95, 4.8) + bolts(D, 4.66, 3.1) + spoolTower(D, 4.6, 3.92)
      + standard(D, color) + planTable(D)
      + (busy ? dust(D, 4.6, 1.08) + dust(D, 1.05, 4.62, 0.9) : '');
    return { back, front };
  };

  // ======================================================================
  //  DZIAŁKA PLANOWANA (WYKRÓJ) — wolne miejsce pod przyszłą budowę
  // ======================================================================
  // Pusta działka size×size pól z tylnym narożnikiem w (x0, y0): szpilki krawieckie z główkami ze szkła (kremowe
  // i mosiężne) w narożnikach i na bokach, nitka zwisająca między nimi (z cieniem na podłodze), przerywany obrys
  // kredą krawiecką na podłodze (kawałek gruntu), mały skład (złożone arkusze tektury, dwie szpulki, zamknięte
  // nożyczki) i przy przednim narożniku metka z papieru pakowego na szpilce z rysunkiem planu ołówkiem i koralową
  // strzałką (bez napisów). Wszystko niskie (do ok. 30 px), bez barw drużyn.
  function threadLine(K, a, b, h = 9, sag = 2.4) {
    const pa = K.I(a[0], a[1], h);
    const pb = K.I(b[0], b[1], h);
    const len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
    const dip = sag * Math.min(1.6, len / 60);
    const c = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 + 2 * dip];
    const n1 = K.n1;
    const d = (dx, dy) => `M${n1(pa[0] + dx)},${n1(pa[1] + dy)} Q${n1(c[0] + dx)},${n1(c[1] + dy)} ${n1(pb[0] + dx)},${n1(pb[1] + dy)}`;
    return `<path d="${d(-0.8 * h, h)}" fill="none" stroke="rgba(74,52,38,.18)" stroke-width=".9"/>`
      + `<path d="${d(0, 0.45)}" fill="none" stroke="rgba(74,52,38,.4)" stroke-width="1.2"/><path d="${d(0, 0)}" fill="none" stroke="#f3ead6" stroke-width=".8"/>`;
  }
  function lotPile(K, x, y) {
    let s = blot(K, x + 0.45, y + 0.3, 28, 9, 0.18);
    // dwa płaskie arkusze tektury i jeden złożony na pół (daszek)
    s += K.prism(x, y, 0.62, 0.44, 2, CARD, 0, { lw: 0.6, ao: false }) + K.prism(x + 0.04, y + 0.03, 0.56, 0.4, 2, shade(CARD, 0.06), 2, { lw: 0.6, ao: false });
    s += K.Q([[x + 0.08, y + 0.08, 4], [x + 0.5, y + 0.08, 4], [x + 0.5, y + 0.2, 12], [x + 0.08, y + 0.2, 12]], shade(CARD, 0.1), ` stroke="${LINE}" stroke-width=".6" stroke-linejoin="round"`)
      + K.Q([[x + 0.08, y + 0.2, 12], [x + 0.5, y + 0.2, 12], [x + 0.5, y + 0.34, 4], [x + 0.08, y + 0.34, 4]], shade(CARD, -0.16), ` stroke="${LINE}" stroke-width=".6" stroke-linejoin="round"`)
      + K.Q([[x + 0.5, y + 0.08, 4], [x + 0.5, y + 0.2, 12], [x + 0.5, y + 0.34, 4]], shade(CARD, -0.05), ` stroke="${LINE}" stroke-width=".6" stroke-linejoin="round"`);
    // dwie szpulki (jedna stoi, jedna leży na boku) i zamknięte nożyczki
    s += spool(K, x + 0.82, y + 0.12, 0, 0.9, '#b7c2a2');
    const a = K.I(x + 0.72, y + 0.5, 4.2);
    const b = K.I(x + 0.96, y + 0.5, 4.2);
    const n1 = K.n1;
    s += `<path d="M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}" stroke="${LINE}" stroke-width="8.4"/><path d="M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}" stroke="#e2b8ac" stroke-width="7"/>`
      + `<ellipse cx="${n1(b[0])}" cy="${n1(b[1])}" rx="2.6" ry="4.8" fill="${WAL}" stroke="${LINE}" stroke-width=".5"/><ellipse cx="${n1(a[0])}" cy="${n1(a[1])}" rx="2.6" ry="4.8" fill="${WALD}"/>`;
    const [sx, sy] = K.I(x + 0.3, y + 0.62, 0.6);
    s += `<g transform="translate(${n1(sx)},${n1(sy)}) rotate(-14)"><path d="M-9,-1.4 L4,-.4 L4,.6 L-9,1 Z" fill="#c8ccd0" stroke="${LINE}" stroke-width=".5"/><ellipse cx="6.8" cy="-1.6" rx="2.8" ry="1.7" fill="none" stroke="${SEP2}" stroke-width="1.3"/><ellipse cx="6.4" cy="1.6" rx="2.8" ry="1.7" fill="none" stroke="${SEP2}" stroke-width="1.3"/></g>`;
    return s;
  }
  // Metka z papieru pakowego na szpilce: plan domu ołówkiem i koralowa strzałka wejścia (bez napisów).
  function lotTag(K, x, y) {
    const n1 = K.n1;
    const [bx, by] = K.I(x, y, 0);
    const X = (v) => n1(bx + v);
    const Y = (v) => n1(by + v);
    return `<ellipse cx="${X(-4)}" cy="${Y(0.5)}" rx="8" ry="2.2" fill="rgba(80,60,90,.22)"/>`
      + `<path d="M${X(0)},${Y(0)}V${Y(-27)}" stroke="${LINE}" stroke-width="1.6"/><path d="M${X(0)},${Y(0)}V${Y(-27)}" stroke="${STEEL}" stroke-width=".9"/>`
      + `<path d="M${X(-11)},${Y(-27)} L${X(9)},${Y(-29.5)} L${X(10.5)},${Y(-16.5)} L${X(-9.5)},${Y(-14)} Z" fill="${KRAFT}" stroke="${LINE}" stroke-width=".8" stroke-linejoin="round"/>`
      + `<path d="M${X(-10)},${Y(-26.2)} L${X(8.6)},${Y(-28.5)}" stroke="#e2c99e" stroke-width=".8"/>`
      + `<circle cx="${X(-7.6)}" cy="${Y(-21)}" r="1.3" fill="#f6efe2" stroke="${SEP}" stroke-width=".4"/><path d="M${X(-7.6)},${Y(-21)} Q${X(-10)},${Y(-12)} ${X(-6)},${Y(-6)}" fill="none" stroke="#efe6d4" stroke-width=".6"/>`
      + `<path d="M${X(-4)},${Y(-25)} L${X(5)},${Y(-26.2)} L${X(5.8)},${Y(-19.5)} L${X(-3.2)},${Y(-18.4)} Z M${X(-4)},${Y(-21.6)} L${X(0.4)},${Y(-22.2)} L${X(0.9)},${Y(-18.8)}" fill="none" stroke="${GRAPH}" stroke-width=".55" stroke-linejoin="round"/>`
      + `<path d="M${X(7.2)},${Y(-18.6)} L${X(8.6)},${Y(-21.6)} L${X(6.6)},${Y(-24)}" fill="none" stroke="${CORAL}" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<circle cx="${X(0)}" cy="${Y(-28.4)}" r="2" fill="url(#nst-pin)" stroke="${LINE}" stroke-width=".4"/>`;
  }
  S.lot = (x0, y0, size, A) => {
    A = A || window.Art;
    const K = kit(A, x0, y0, 1);
    const m = 0.14;
    const e = size - m;
    const h = 9;
    const B = [m, m];
    const R = [e, m];
    const F = [e, e];
    const Lc = [m, e];
    // na bokach szpilki pośrednie co ok. 3 pola
    const side = (a, b) => {
      const n = Math.max(1, Math.round(size / 3));
      const pts = [];
      for (let i = 0; i <= n; i++) pts.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
      return pts;
    };
    const lines = (pts) => pts.slice(1).map((q, i) => threadLine(K, pts[i], q, h, 2.2)).join('');
    const heads = ['url(#nst-pinc)', 'url(#nst-pinb)'];
    const mids = (pts) => pts.slice(1, -1).map((q, i) => pin(K, q[0], q[1], 11, heads[(i + 1) % 2], 1.9)).join('');
    const back1 = side(B, R);
    const back2 = side(B, Lc);
    const front1 = side(R, F);
    const front2 = side(Lc, F);
    // obrys kredą krawiecką na podłodze (przerywany)
    let s = chalk(K, [[m + 0.18, m + 0.18, 0], [e - 0.18, m + 0.18, 0], [e - 0.18, e - 0.18, 0], [m + 0.18, e - 0.18, 0]], true, '5 3.5');
    s += pin(K, B[0], B[1], 13, heads[0]) + lines(back1) + lines(back2) + mids(back1) + mids(back2);
    s += pin(K, R[0], R[1], 13, heads[1]) + pin(K, Lc[0], Lc[1], 13, heads[1]);
    const c = size / 2;
    s += lotPile(K, c - 0.7, c - 0.45);
    s += lines(front1) + lines(front2) + mids(front1) + mids(front2) + pin(K, F[0], F[1], 13, heads[0]);
    s += lotTag(K, e - 0.62, e - 0.18);
    return s;
  };
})();

// ---------- nap-sceneria-a: malowany karton Domku z kartonu (materiał npm-card z places/kit.js) ----------
// Na każdą płaszczyznę tektury (ściany z otworami, klapy dachu, wieżyczka) kładziemy drugą ścieżkę z nakładką
// włókien i fali kartonu; kolor i światło zostają z rysunku. Bez obrazu (albo przed wczytaniem) rysunek bez zmian.
(() => {
  const S = window.Structures;
  const A = window.Art;
  const NK = window.NapKit;
  if (!S?.fort || !A?.shade || !NK?.hasMat) return;
  const CARD = '#d1a970';
  const tones = new Set(['#e6c896', ...[0.1, 0.06, 0.05, 0, -0.04, -0.05, -0.06, -0.1, -0.13, -0.2, -0.25].map((t) => A.shade(CARD, t).toLowerCase())]);
  const WALL = /<path d="([^"]+)" fill="url\(#nst-ao\)" fill-rule="evenodd"\/>/g;
  const FLAT = /<path d="([^"]+)" fill="(#[0-9a-fA-F]{6})"\/>/g;
  const draw = S.fort.draw;
  S.fort.draw = function (...a) {
    const s = draw.apply(this, a);
    if (typeof s !== 'string' || !NK.hasMat('card')) return s;
    return s.replace(WALL, (all, d) => `${all}<path d="${d}" fill="url(#npm-cardV)" fill-rule="evenodd"/>`)
      .replace(FLAT, (all, d, c) => (tones.has(c.toLowerCase()) ? `${all}<path d="${d}" fill="url(#npm-cardV)" opacity=".8"/>` : all));
  };
})();
