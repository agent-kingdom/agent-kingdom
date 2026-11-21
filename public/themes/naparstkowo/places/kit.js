'use strict';
// Naparstkowo: wspólny zestaw rysunkowy miejsc pracy (window.NapKit) — paleta z art bible (rozdz. 3), akwarela
// (filtr tylko dla części wypiekanych), bryły z sepiową kreską, walce, cienie, dywaniki i drobiazgi (donice, szpulki,
// guziki, książki, kosze, paczki, stoliki, szpilki, okienka, iskierki). Plik stoi pierwszy w grupie places
// (themes/catalog.js), a każde miejsce bierze zestaw już przy wczytaniu (const K = window.NapKit). Osobno od miejsc,
// żeby błąd w jednym z nich nie psuł pozostałych; gdyby zawiódł sam zestaw, silnik stawia na działkach zapasowe
// domy rdzenia (core/app.js, fallbackPlace), a reszta mapy działa.
(() => {
  // ---------- paleta (art bible, rozdz. 3) ----------
  const C = {
    ink: '#4a3426', // obrys głównych brył: musi przetrwać zmniejszenie do całej mapy
    line: '#6b4a33', // sepiowa kreska
    line2: '#8a6a4f', // drobny rysunek wnętrza
    paper: '#f8f2e6', paperS: '#efe5d2', linen: '#e9ddc6', linenS: '#cbb89b', linenL: '#f6efe2',
    boucle: '#efe6d6', boucleS: '#d9c9ae', boucleL: '#fbf6ec', nub: '#cdb998',
    trav: '#e5d7bc', travS: '#cdb894', travL: '#efe4cd', pit: '#b9a37f', grout: '#c9b592',
    oak: '#d2b994', walnut: '#7a5235', walnutS: '#5a3a24', walnutL: '#9a6c47', grain: '#4a2f1c',
    jute: '#c8ae86', juteS: '#a88d66', juteL: '#dcc7a3', card: '#c79a62', cardS: '#a07444', cardL: '#ddb57f',
    kraft: '#c9a675', kraftS: '#a7845a', kraftL: '#dcbf93', twine: '#8a6a4f',
    enamel: '#ece2cf', enamelS: '#cfc2a8', enamelL: '#f8f1e2',
    brass: '#c99a45', brassS: '#8a6125', brassL: '#f0cd86', brassD: '#5e3f17', spec: '#fff3c4',
    steel: '#9a968d', steelS: '#6f6b63', steelL: '#ece8de',
    terra: '#c27a50', terraS: '#9c5a38', terraL: '#dc9564', terraR: '#d48a5e', soil: '#5b4031',
    leaf: '#4f6b3e', leafS: '#34482a', leafL: '#7b9a5c', vein: '#a9bf86',
    olive: '#8a9a6e', oliveS: '#5f6e48', oliveL: '#b8c49a', bark: '#7a5e44',
    sans: '#3f5a36', sansS: '#2c4026', sansL: '#6f8a52', sansE: '#d9d29a',
    succ: '#9fb3a6', succS: '#73897c', succL: '#c9d6cb', succT: '#d9a3a0',
    coral: '#f48270', rasp: '#c3549d', violet: '#7f549e', violetD: '#593c78', violetL: '#8e60b0', navy: '#282f55',
    blush: '#e9c4b8', sage: '#b7c2a2', oat: '#e6d8bf', plum: '#7d5c7a', slate: '#4a4f6a', rose: '#d9a9a0', mauve: '#8c7a9a',
    warm: '#ffe9b8', bulb: '#fff1c8',
  };
  const SHADOW = '90,68,98'; // cienie rzucone: szaro-fioletowe, nigdy czarne
  const CONTACT = '70,50,80';

  // Akwarela (art bible 2.1): drżący brzeg plamy, wykwity laserunku, granulacja i ciemniejszy brzeg (pigment zbiera
  // się na krawędzi). Tylko na częściach wypiekanych, nigdy na animowanych. Każde miejsce ma własne ziarno (inne plamy).
  // o.gran: siła granulacji (gładka emalia i szkło mniej, tkaniny i kamień więcej), o.bloom: siła wykwitów.
  const wash = (id, seed = 7, o = {}) => `<filter id="${id}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">`
    + `<feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="${seed}" result="wob"/>`
    + '<feDisplacementMap in="SourceGraphic" in2="wob" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="src"/>'
    + `<feTurbulence type="fractalNoise" baseFrequency=".014" numOctaves="2" seed="${seed + 3}" result="bl"/>`
    + `<feColorMatrix in="bl" type="matrix" values="0 0 0 0 .32  0 0 0 0 .22  0 0 0 0 .26  -1 0 0 0 ${o.bloom ?? 0.58}" result="blc"/>`
    + '<feComposite in="blc" in2="src" operator="in" result="bloom"/>'
    + `<feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves="2" seed="${seed + 5}" result="gn"/>`
    + `<feColorMatrix in="gn" type="matrix" values="0 0 0 0 .3  0 0 0 0 .22  0 0 0 0 .2  0 0 ${-2 * (o.gran ?? 0.25)} 0 ${o.gran ?? 0.25}" result="gc"/>`
    + '<feComposite in="gc" in2="src" operator="in" result="gran"/>'
    + '<feMorphology in="src" operator="erode" radius="1.1" result="er"/>'
    + '<feComposite in="src" in2="er" operator="out" result="rim"/>'
    + '<feGaussianBlur in="rim" stdDeviation=".7" result="rimb"/>'
    + '<feColorMatrix in="rimb" type="matrix" values="0 0 0 0 .30  0 0 0 0 .19  0 0 0 0 .16  0 0 0 .42 0" result="rimc"/>'
    + '<feComposite in="rimc" in2="src" operator="in" result="edge"/>'
    + '<feMerge><feMergeNode in="src"/><feMergeNode in="bloom"/><feMergeNode in="gran"/><feMergeNode in="edge"/></feMerge></filter>';

  // Wspólne gradienty (objectBoundingBox, więc jeden pasuje do każdego kształtu). Każde miejsce dokłada je do swojego
  // pierwszego kawałka: strona podglądu ma wtedy wszystko, a na mapie pierwsza kopia wygrywa (treść ta sama).
  const DEFS = '<defs>'
    + '<linearGradient id="nap-kit-cy" x1="0" x2="1"><stop offset="0" stop-color="#3a2448" stop-opacity=".34"/><stop offset=".45" stop-color="#3a2448" stop-opacity=".08"/><stop offset=".78" stop-color="#fff6e6" stop-opacity=".2"/><stop offset="1" stop-color="#3a2448" stop-opacity=".06"/></linearGradient>'
    + '<linearGradient id="nap-kit-ao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2448" stop-opacity="0"/><stop offset=".6" stop-color="#3a2448" stop-opacity=".05"/><stop offset="1" stop-color="#3a2448" stop-opacity=".28"/></linearGradient>'
    + '<linearGradient id="nap-kit-lit" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d6" stop-opacity=".26"/><stop offset=".7" stop-color="#fff3d6" stop-opacity="0"/></linearGradient>'
    + '<radialGradient id="nap-kit-glow"><stop offset="0" stop-color="#fff1c8" stop-opacity=".9"/><stop offset=".45" stop-color="#ffe9b8" stop-opacity=".38"/><stop offset="1" stop-color="#ffe9b8" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="nap-kit-pool"><stop offset="0" stop-color="#ffe9b8" stop-opacity=".42"/><stop offset=".6" stop-color="#ffe9b8" stop-opacity=".16"/><stop offset="1" stop-color="#ffe9b8" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="nap-kit-win" cx=".56" cy=".42" r=".72"><stop offset="0" stop-color="#fff8e0"/><stop offset=".55" stop-color="#fbd488"/><stop offset="1" stop-color="#d68c44"/></radialGradient>'
    + '<linearGradient id="nap-kit-brass" x1="0" x2="1"><stop offset="0" stop-color="#5e3f17"/><stop offset=".42" stop-color="#b98a3c"/><stop offset=".74" stop-color="#f0cd86"/><stop offset="1" stop-color="#8a6125"/></linearGradient>'
    + '<linearGradient id="nap-kit-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6dc" stop-opacity=".22"/><stop offset=".55" stop-color="#fff6dc" stop-opacity="0"/><stop offset="1" stop-color="#1f2a18" stop-opacity=".22"/></linearGradient>'
    + '</defs>';

  // Prosty, powtarzalny generator liczb (ziarno → ten sam rysunek przy każdym wczytaniu).
  const rng = (seed) => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Pomocnicze rysunki związane z działką: współrzędne lokalne (x, y w polach od tylnego narożnika działki, z w px).
  function kit(x0, y0, A) {
    const { n1, shade } = A;
    const P = (x, y, z = 0) => A.iso(x0 + x, y0 + y, z);
    const D = (x, y) => x0 + x + y0 + y;
    const pts = (a) => A.pts(a);
    const poly = (a, fill, extra = '') => A.poly(a, fill, extra);
    const seg = (a, b, stroke, w = 0.8, extra = '') => A.seg(a, b, stroke, w, extra);
    const fL = (Y, x1, x2, z1, z2) => A.faceL(y0 + Y, x0 + x1, x0 + x2, z1, z2);
    const fR = (X, y1, y2, z1, z2) => A.faceR(x0 + X, y0 + y1, y0 + y2, z1, z2);
    const quad = (x, y, w, d, z = 0) => [P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)];
    // Rysunek 2D na płaszczyźnie: 1 jednostka = 1 px długości wzdłuż osi, oś y rysunku w dół (ściany) albo w +y (podłoga).
    // onR: ściana prawa x = X od punktu (X, y) ku mniejszym y; onL: ściana lewa y = Y od (x, Y) ku większym x;
    // onT: płaszczyzna pozioma na wysokości z, oś x rysunku wzdłuż +x, oś y wzdłuż +y.
    const mat = (m, p, inner) => `<g transform="matrix(${m},${n1(p[0])},${n1(p[1])})">${inner}</g>`;
    const onR = (X, y, z, inner) => mat('.894,-.447,0,1', P(X, y, z), inner);
    const onL = (Y, x, z, inner) => mat('.894,.447,0,1', P(x, Y, z), inner);
    const onT = (x, y, z, inner) => mat('.894,.447,-.894,.447', P(x, y, z), inner);
    const U = 35.78; // długość pola wzdłuż osi w px
    const ell = ([x, y], rx, ry, fill, extra = '') => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${fill}"${extra}/>`;
    const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
    const stroke = (c, w) => ` stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
    const line = (a, c = C.line, w = 0.8, extra = '') => `<polyline points="${pts(a)}" fill="none"${stroke(c, w)}${extra}/>`;

    // Graniastosłup: wypukły wielokąt w rzucie (punkty lokalne [x, y]) podniesiony o h px od wysokości z.
    // Widoczne ściany boczne cieniowane wg kierunku (ściana ku +x jaśniejsza, ku +y w cieniu), wierzch najjaśniejszy,
    // sepiowa kreska po sylwetce (o.lw) i po krawędziach wierzchu (o.iw). o.top / o.side: własne wypełnienia.
    function prism(plan, h, c, z = 0, o = {}) {
      const n = plan.length;
      const cx = plan.reduce((s, p) => s + p[0], 0) / n;
      const cy = plan.reduce((s, p) => s + p[1], 0) / n;
      const vis = [];
      let sides = '';
      for (let i = 0; i < n; i++) {
        const a = plan[i];
        const b = plan[(i + 1) % n];
        let nx = b[1] - a[1];
        let ny = a[0] - b[0];
        const len = Math.hypot(nx, ny) || 1;
        nx /= len;
        ny /= len;
        if (nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
        vis[i] = h > 0 && nx + ny > 0.02;
        if (!vis[i]) continue;
        const amt = -0.175 + 0.12 * (nx - ny) / Math.SQRT2;
        sides += poly([P(a[0], a[1], z + h), P(b[0], b[1], z + h), P(b[0], b[1], z), P(a[0], a[1], z)], o.side ? o.side(nx, ny) : shade(c, amt));
      }
      const T = plan.map(([x, y]) => P(x, y, z + h));
      let s = sides + poly(T, o.top || shade(c, o.topAmt ?? 0.08));
      if (o.ao !== false && h >= 8) {
        for (let i = 0; i < n; i++) if (vis[i]) { const a = plan[i]; const b = plan[(i + 1) % n]; s += poly([P(a[0], a[1], z + h), P(b[0], b[1], z + h), P(b[0], b[1], z), P(a[0], a[1], z)], 'url(#nap-kit-ao)'); }
      }
      if (o.lw === 0) return s;
      const lw = o.lw ?? 0.9;
      const iw = o.iw ?? 0.5;
      const ink = o.ink || C.line;
      let sil = '';
      let inner = '';
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const a = plan[i];
        const b = plan[j];
        if (vis[i]) {
          sil += `M${pts([P(a[0], a[1], z)])}L${pts([P(b[0], b[1], z)])}`;
          inner += `M${pts([T[i]])}L${pts([T[j]])}`;
          if (!vis[(i + n - 1) % n]) sil += `M${pts([T[i]])}L${pts([P(a[0], a[1], z)])}`;
          if (!vis[j]) sil += `M${pts([T[j]])}L${pts([P(b[0], b[1], z)])}`;
        } else sil += `M${pts([T[i]])}L${pts([T[j]])}`;
      }
      if (h > 0) s += `<path d="${inner}" fill="none"${stroke(ink, iw)}/>`;
      return s + `<path d="${sil}" fill="none"${stroke(ink, lw)}/>`;
    }
    // Prostokąt w rzucie z zaokrąglonymi narożami (r w polach, n odcinków na naroże).
    const rrect = (x, y, w, d, r = 0, n = 4) => {
      if (r <= 0) return [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
      const out = [];
      const corners = [[x + w - r, y + r, -90], [x + w - r, y + d - r, 0], [x + r, y + d - r, 90], [x + r, y + r, 180]];
      for (const [cx, cy, a0] of corners) {
        for (let k = 0; k <= n; k++) {
          const a = ((a0 + (90 * k) / n) * Math.PI) / 180;
          out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
        }
      }
      return out;
    };
    const box = (x, y, w, d, h, c, z = 0, o = {}) => prism(rrect(x, y, w, d), h, c, z, o);
    const slab = (x, y, w, d, h, c, z = 0, r = 0.2, o = {}) => prism(rrect(x, y, w, d, Math.min(r, w / 2, d / 2)), h, c, z, o);
    // Wielokąt w rzucie jako koło / wycinek koła (a0..a1 w stopniach, 0 = +x).
    const arcPlan = (x, y, r, a0 = 0, a1 = 360, n = 20) => {
      const out = [];
      const full = Math.abs(a1 - a0) >= 360;
      const m = full ? n : n + 1;
      for (let k = 0; k < m; k++) {
        const a = ((a0 + ((a1 - a0) * k) / n) * Math.PI) / 180;
        out.push([x + r * Math.cos(a), y + r * Math.sin(a)]);
      }
      if (!full) out.push([x, y]);
      return out;
    };

    // Walec stojący: środek podstawy (x, y) na wysokości z, promień r w polach, wysokość h px. Ściana z gradientem
    // walca (lewa w cieniu, prawa w świetle), wierzch jaśniejszy, kreska po sylwetce.
    function cyl(x, y, r, h, c, z = 0, o = {}) {
      const [cx, cy] = P(x, y, z);
      const rx = r * 45.25;
      const ry = r * 22.63;
      const top = cy - h;
      const side = `M${n1(cx - rx)},${n1(top)} V${n1(cy)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy)} V${n1(top)} Z`;
      let s = h > 0 ? path(side, o.side || shade(c, -0.06)) + (o.shade === false ? '' : path(side, 'url(#nap-kit-cy)')) : '';
      if (o.bands) for (const [za, zb, col] of o.bands) s += path(`M${n1(cx - rx)},${n1(cy - zb)} V${n1(cy - za)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy - za)} V${n1(cy - zb)} A${n1(rx)},${n1(ry)} 0 0 1 ${n1(cx - rx)},${n1(cy - zb)} Z`, col);
      if (o.bands && o.shade !== false) s += path(side, 'url(#nap-kit-cy)', ' opacity=".6"');
      s += ell([cx, top], rx, ry, o.top || shade(c, 0.1));
      if (o.lw === 0) return s;
      const ink = o.ink || C.line;
      const lw = o.lw ?? 0.9;
      s += h > 0 ? `<path d="M${n1(cx - rx)},${n1(top)} V${n1(cy)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy)} V${n1(top)}" fill="none"${stroke(ink, lw)}/>` : '';
      return s + ell([cx, top], rx, ry, 'none', stroke(ink, o.iw ?? (h > 0 ? 0.6 : lw)));
    }
    // Ścięty stożek (donica, słój, szpulka nici): promień dolny rb, górny rt.
    function cone(x, y, rb, rt, h, c, z = 0, o = {}) {
      const [cx, cy] = P(x, y, z);
      const bx = rb * 45.25;
      const by = rb * 22.63;
      const tx = rt * 45.25;
      const ty = rt * 22.63;
      const top = cy - h;
      const side = `M${n1(cx - tx)},${n1(top)} L${n1(cx - bx)},${n1(cy)} A${n1(bx)},${n1(by)} 0 0 0 ${n1(cx + bx)},${n1(cy)} L${n1(cx + tx)},${n1(top)} A${n1(tx)},${n1(ty)} 0 0 1 ${n1(cx - tx)},${n1(top)} Z`;
      let s = path(side, o.side || shade(c, -0.06)) + (o.shade === false ? '' : path(side, 'url(#nap-kit-cy)'));
      if (o.open) s += ell([cx, top], tx, ty, o.top || shade(c, -0.3));
      else s += ell([cx, top], tx, ty, o.top || shade(c, 0.1));
      if (o.lw === 0) return s;
      const ink = o.ink || C.line;
      return s + `<path d="M${n1(cx - tx)},${n1(top)} L${n1(cx - bx)},${n1(cy)} A${n1(bx)},${n1(by)} 0 0 0 ${n1(cx + bx)},${n1(cy)} L${n1(cx + tx)},${n1(top)}" fill="none"${stroke(ink, o.lw ?? 0.8)}/>`
        + ell([cx, top], tx, ty, 'none', stroke(ink, o.iw ?? 0.6));
    }

    // Cienie: rzucony w lewo (słońce z prawej u góry), szaro-fioletowy laserunek; kontaktowy pod przedmiotem.
    const castLen = (h) => Math.min(2.8, h / 40);
    const cast = (x, y, w, d, h, a = 0.2) => {
      const s = castLen(h);
      return poly([P(x, y), P(x + w, y), P(x + w, y + d), P(x + w - s, y + d + s), P(x - s, y + d + s), P(x - s, y + s)], `rgba(${SHADOW},${a})`);
    };
    const castC = (x, y, r, h, a = 0.2, z = 0) => {
      const [cx, cy] = P(x, y, z);
      const rx = r * 45.25;
      const ry = r * 22.63;
      const sx = castLen(h) * 64;
      return path(`M${n1(cx - sx)},${n1(cy - ry)} H${n1(cx)} A${n1(rx)},${n1(ry)} 0 0 1 ${n1(cx)},${n1(cy + ry)} H${n1(cx - sx)} A${n1(rx)},${n1(ry)} 0 0 1 ${n1(cx - sx)},${n1(cy - ry)} Z`, `rgba(${SHADOW},${a})`);
    };
    const ao = (x, y, rx, ry, a = 0.3, z = 0) => ell(P(x, y, z), rx, ry, `rgba(${CONTACT},${a})`);
    // Miękki cień rośliny albo okrągłego przedmiotu na podłodze: elipsa przesunięta w lewo (k = wielkość).
    const plantShadow = (x, y, k = 1, a = 0.16, z = 0) => { const [cx, cy] = P(x, y, z); return ell([cx - 14 * k, cy + 1], 22 * k, 8 * k, `rgba(${SHADOW},${a})`); };

    // Dywanik leżący płasko (kawałek ziemi): tło, obwódka, pasy wzdłuż osi ('x' albo 'y'), frędzle na krótkich bokach.
    function rug(x, y, w, d, o = {}) {
      const z = o.z || 0;
      let s = poly([P(x - 0.06, y + 0.06, z), P(x + w - 0.06, y + 0.06, z), P(x + w - 0.06, y + d + 0.06, z), P(x - 0.06, y + d + 0.06, z)], `rgba(${SHADOW},.16)`);
      s += poly(quad(x, y, w, d, z + 1), o.border || o.c);
      const b = o.bw ?? 0.07;
      s += poly(quad(x + b, y + b, w - 2 * b, d - 2 * b, z + 1), o.c);
      if (o.stripes) {
        const along = o.along || 'y';
        const span = along === 'y' ? w - 2 * b : d - 2 * b;
        const list = o.stripes;
        const gap = o.gap ?? 0.03;
        const sw = (span - gap * (list.length + 1)) / list.length;
        list.forEach((col, i) => {
          const t = b + gap + i * (sw + gap);
          s += along === 'y' ? poly(quad(x + t, y + b + 0.05, sw, d - 2 * b - 0.1, z + 1), col) : poly(quad(x + b + 0.05, y + t, w - 2 * b - 0.1, sw, z + 1), col);
        });
      }
      // grubość dywanika na widocznych bokach
      s += poly([P(x, y + d, z + 1), P(x + w, y + d, z + 1), P(x + w, y + d, z), P(x, y + d, z)], shade(o.border || o.c, -0.25));
      s += poly([P(x + w, y, z + 1), P(x + w, y + d, z + 1), P(x + w, y + d, z), P(x + w, y, z)], shade(o.border || o.c, -0.12));
      if (o.fringe !== false) {
        const fc = o.fringe || C.linenL;
        let f = '';
        const along = o.along || 'y';
        if (along === 'y') {
          for (let t = x + 0.05; t < x + w - 0.02; t += 0.07) f += `M${pts([P(t, y, z + 1)])}L${pts([P(t, y - 0.12, z + 0.5)])}M${pts([P(t, y + d, z + 1)])}L${pts([P(t, y + d + 0.12, z)])}`;
        } else {
          for (let t = y + 0.05; t < y + d - 0.02; t += 0.07) f += `M${pts([P(x, t, z + 1)])}L${pts([P(x - 0.12, t, z + 0.5)])}M${pts([P(x + w, t, z + 1)])}L${pts([P(x + w + 0.12, t, z)])}`;
        }
        s += `<path d="${f}" fill="none"${stroke(fc, 0.7)}/>`;
      }
      return s + poly(quad(x, y, w, d, z + 1), 'none', stroke(o.ink || C.line2, 0.5));
    }

    // ---------- drobiazgi ----------
    // Liść o kształcie łódki (dla roślin): długość l, szerokość w, obrót rot (stopnie, 0 = w górę), w punkcie p.
    const blade = (p, l, w, rot, fill, o = {}) => {
      const d = `M0,0 C${n1(w)},${n1(-l * 0.25)} ${n1(w * 0.9)},${n1(-l * 0.75)} 0,${n1(-l)} C${n1(-w * 0.9)},${n1(-l * 0.75)} ${n1(-w)},${n1(-l * 0.25)} 0,0 Z`;
      let s = `<path d="${d}" fill="${fill}"/>`;
      if (o.sheen !== false) s += `<path d="${d}" fill="url(#nap-kit-leaf)"/>`;
      if (o.vein) s += `<path d="M0,${n1(-l * 0.08)} L0,${n1(-l * 0.9)}" stroke="${o.vein}" stroke-width="${o.vw || 0.6}" fill="none"/>`;
      if (o.edge) s += `<path d="${d}" fill="none" stroke="${o.edge}" stroke-width="${o.ew || 0.5}"/>`;
      return `<g transform="translate(${n1(p[0])},${n1(p[1])}) rotate(${n1(rot)})">${s}</g>`;
    };
    // Liść monstery: szeroka blaszka z wcięciami od brzegu (bez dziur, czytelna z daleka).
    const monLeaf = (p, l, w, rot, fill) => {
      const R = [];
      const L = [];
      const cuts = [0.3, 0.5, 0.7];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        let hw = w * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.7);
        const cut = cuts.some((c) => Math.abs(t - c) < 0.035);
        if (cut) hw *= 0.45;
        R.push([hw, -l * t]);
        L.push([-hw * 0.96, -l * t]);
      }
      const d = `M0,0 ${R.map(([x, y]) => `L${n1(x)},${n1(y)}`).join(' ')} ${L.reverse().map(([x, y]) => `L${n1(x)},${n1(y)}`).join(' ')} Z`;
      return `<g transform="translate(${n1(p[0])},${n1(p[1])}) rotate(${n1(rot)})"><path d="${d}" fill="${fill}"/><path d="${d}" fill="url(#nap-kit-leaf)"/>`
        + `<path d="M0,-1 Q${n1(w * 0.12)},${n1(-l * 0.5)} 0,${n1(-l * 0.95)}" fill="none" stroke="${C.vein}" stroke-width=".7"/>`
        + `<path d="${d}" fill="none" stroke="${C.leafS}" stroke-width=".5" stroke-opacity=".8"/></g>`;
    };
    // Donica: ścięty stożek z obręczą i ziemią. kind: 'terra' (terakota) | 'cream' (ceramika) | 'basket' (wiklina).
    function potBase(x, y, r, h, kind = 'terra', z = 0) {
      const col = kind === 'cream' ? C.enamel : kind === 'basket' ? C.jute : C.terra;
      let s = cone(x, y, r * 0.78, r, h, col, z, { lw: 0.7, top: C.soil });
      const [cx, cy] = P(x, y, z + h);
      const rx = r * 45.25 * 1.06;
      const ry = r * 22.63 * 1.06;
      if (kind === 'basket') {
        for (let k = 1; k < 4; k++) s += `<path d="M${n1(cx - rx * 0.95)},${n1(cy + (h * k) / 4)} A${n1(rx * 0.92)},${n1(ry)} 0 0 0 ${n1(cx + rx * 0.95)},${n1(cy + (h * k) / 4)}" fill="none" stroke="${C.juteS}" stroke-width=".7"/>`;
      }
      // obręcz
      s += `<path d="M${n1(cx - rx)},${n1(cy)} v2.6 A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy + 2.6)} v-2.6 A${n1(rx)},${n1(ry)} 0 0 1 ${n1(cx - rx)},${n1(cy)} Z" fill="${kind === 'cream' ? C.enamelL : kind === 'basket' ? C.juteL : C.terraR}" stroke="${C.line}" stroke-width=".5"/>`;
      s += ell([cx, cy], rx * 0.84, ry * 0.8, C.soil);
      return s;
    }
    // Roślina w donicy (stopa w (x, y)), k = skala; rodzaje jak w art bible 6.
    function pot(x, y, kind = 'monstera', k = 1, z = 0, seed = 1) {
      const R = rng(seed * 97 + 13);
      let s = ao(x, y, 15 * k, 6 * k, 0.26, z);
      if (kind === 'sansevieria') {
        const r = 0.2 * k;
        const ph = 20 * k;
        s += potBase(x, y, r, ph, 'cream', z);
        const [cx, cy] = P(x, y, z + ph);
        const list = [[-5, 40, -13], [4, 52, 7], [-1, 58, -3], [7, 38, 18], [-7, 30, -24], [2, 44, 12], [-3, 47, -9]];
        for (const [dx, l, rot] of list) {
          s += blade([cx + dx * k * 0.6, cy + 1], l * k, 3.6 * k, rot, [C.sans, C.sansS, C.sansL][Math.floor(R() * 3)], { edge: C.sansE, ew: 0.6, vein: 'rgba(217,210,154,.55)', vw: 0.5 });
        }
      } else if (kind === 'monstera') {
        const r = 0.26 * k;
        const ph = 18 * k;
        s += potBase(x, y, r, ph, 'terra', z);
        const [cx, cy] = P(x, y, z + ph);
        const leaves = [[-46, 26, 13, C.leafS], [40, 27, 14, C.leaf], [-18, 32, 15, C.leaf], [16, 34, 15, C.leafL], [-70, 20, 11, C.leaf], [66, 21, 11, C.leafS], [0, 30, 14, C.leafL]];
        for (const [rot, l, w, col] of leaves) {
          const a = (rot * Math.PI) / 180;
          const st = [cx + Math.sin(a) * l * 0.55 * k, cy - Math.cos(a) * l * 0.55 * k];
          s += `<path d="M${n1(cx)},${n1(cy)} Q${n1(cx + Math.sin(a) * l * 0.2 * k)},${n1(cy - l * 0.45 * k)} ${n1(st[0])},${n1(st[1])}" fill="none" stroke="${C.leafS}" stroke-width="${n1(1.1 * k)}"/>`;
          s += monLeaf(st, l * k, w * 0.78 * k, rot * 0.9, col);
        }
      } else if (kind === 'olive') {
        const r = 0.22 * k;
        const ph = 16 * k;
        s += potBase(x, y, r, ph, 'terra', z);
        const [cx, cy] = P(x, y, z + ph);
        s += `<path d="M${n1(cx)},${n1(cy)} C${n1(cx - 3 * k)},${n1(cy - 10 * k)} ${n1(cx + 4 * k)},${n1(cy - 18 * k)} ${n1(cx)},${n1(cy - 30 * k)}" fill="none" stroke="${C.bark}" stroke-width="${n1(2.2 * k)}"/>`;
        const clumps = [[-8, -36, 11], [7, -40, 12], [0, -50, 10], [-2, -31, 8]];
        for (const [dx, dy, rr] of clumps) {
          for (let i = 0; i < 9; i++) {
            const a = R() * Math.PI * 2;
            const rad = R() * rr * k;
            const p = [cx + dx * k + Math.cos(a) * rad, cy + dy * k + Math.sin(a) * rad * 0.8];
            s += blade(p, 7 * k, 1.8 * k, R() * 360, [C.olive, C.oliveS, C.oliveL][Math.floor(R() * 3)], { sheen: false });
          }
        }
      } else if (kind === 'succulents') {
        const r = 0.3 * k;
        const ph = 7 * k;
        s += cone(x, y, r * 0.8, r, ph, C.enamel, z, { lw: 0.7, top: C.soil });
        const [cx, cy] = P(x, y, z + ph);
        for (const [dx, dy, rr] of [[-6, -1, 5.5], [5, 0, 6], [0, -3, 4.5]]) {
          const c0 = [cx + dx * k, cy + dy * k];
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 360 + R() * 20;
            s += blade(c0, rr * 1.4 * k, 1.9 * k, a, i % 2 ? C.succ : C.succS, { sheen: false, edge: C.succT, ew: 0.4 });
          }
          s += blade(c0, rr * 0.9 * k, 1.5 * k, 0, C.succL, { sheen: false });
        }
      } else if (kind === 'fern') {
        const r = 0.22 * k;
        const ph = 15 * k;
        s += potBase(x, y, r, ph, 'basket', z);
        const [cx, cy] = P(x, y, z + ph);
        for (const rot of [-70, -40, -14, 12, 38, 66, -100, 96]) {
          const a = (rot * Math.PI) / 180;
          const L = 26 * k;
          const end = [cx + Math.sin(a) * L, cy - Math.cos(a) * L * 0.75 + Math.abs(Math.sin(a)) * 10 * k];
          const mid = [cx + Math.sin(a) * L * 0.5, cy - Math.cos(a) * L * 0.8 - 4 * k];
          s += `<path d="M${n1(cx)},${n1(cy)} Q${n1(mid[0])},${n1(mid[1])} ${n1(end[0])},${n1(end[1])}" fill="none" stroke="${C.leafS}" stroke-width=".8"/>`;
          for (let i = 1; i < 6; i++) {
            const t = i / 6;
            const q = [(1 - t) * (1 - t) * cx + 2 * (1 - t) * t * mid[0] + t * t * end[0], (1 - t) * (1 - t) * cy + 2 * (1 - t) * t * mid[1] + t * t * end[1]];
            s += blade(q, 5 * k * (1 - t * 0.5), 1.6 * k, rot - 50, C.leafL, { sheen: false }) + blade(q, 5 * k * (1 - t * 0.5), 1.6 * k, rot + 50, C.leaf, { sheen: false });
          }
        }
      }
      return s;
    }
    // Szpulka nici stojąca: orzechowe kołnierze i nić w kolorze col (z prążkami nawoju).
    function spool(x, y, k = 1, col = C.rasp, z = 0) {
      const r = 0.16 * k;
      const h = 13 * k;
      let s = ao(x, y, 9 * k, 3.6 * k, 0.28, z);
      s += cyl(x, y, r * 1.18, 2 * k, C.walnutL, z, { lw: 0.6 });
      s += cyl(x, y, r, h - 4 * k, col, z + 2 * k, { lw: 0.6 });
      const [cx, cy] = P(x, y, z + 2 * k);
      const rx = r * 45.25;
      for (let t = 1.5; t < h - 4 * k; t += 1.6) s += `<path d="M${n1(cx - rx)},${n1(cy - t)} A${n1(rx)},${n1(rx / 2)} 0 0 0 ${n1(cx + rx)},${n1(cy - t)}" fill="none" stroke="${shade(col, -0.3)}" stroke-width=".35" opacity=".7"/>`;
      s += cyl(x, y, r * 1.18, 2 * k, C.walnutL, z + h - 2 * k, { lw: 0.6 });
      return s + ell(P(x, y, z + h), r * 45.25 * 0.32, r * 22.63 * 0.32, C.walnutS);
    }
    // Guzik leżący płasko (rx px), cztery dziurki.
    const button = (p, rx, col, z = 0) => {
      const [x, y] = p;
      const ry = rx * 0.5;
      return ell([x - rx * 0.12, y + 0.8], rx, ry, `rgba(${CONTACT},.25)`) + ell([x, y - z], rx, ry, col, stroke(shade(col, -0.45), 0.5))
        + ell([x, y - z - 0.4], rx * 0.74, ry * 0.74, 'none', stroke(shade(col, -0.25), 0.45))
        + [[-0.26, -0.2], [0.26, -0.2], [-0.26, 0.2], [0.26, 0.2]].map(([dx, dy]) => ell([x + dx * rx, y - z + dy * rx], rx * 0.1, rx * 0.06, shade(col, -0.5))).join('');
    };
    // Stos książek (płasko): lista [kolor okładki, grubość px]; strony kremowe na bokach.
    function books(x, y, w, d, list, z = 0, o = {}) {
      let s = '';
      let zz = z;
      list.forEach(([col, th], i) => {
        const dx = (o.jitter ?? 0.04) * ((i % 3) - 1);
        s += box(x + dx, y - dx * 0.6, w, d, th, col, zz, { lw: 0.6, iw: 0.35, ao: false });
        // blok stron (krem) na lewej ścianie i znak na grzbiecie
        if (th >= 3) s += poly(fL(y - dx * 0.6 + d, x + dx + 0.04, x + dx + w - 0.03, zz + 0.8, zz + th - 0.8), C.paper) + poly(fR(x + dx + w, y - dx * 0.6 + 0.04, y - dx * 0.6 + d - 0.04, zz + th * 0.42, zz + th * 0.58), shade(col, 0.3));
        zz += th;
      });
      return s;
    }
    // Kosz wiklinowy (walec z przeplotem).
    function basket(x, y, r, h, z = 0, o = {}) {
      let s = ao(x, y, r * 50, r * 22, 0.28, z) + cyl(x, y, r, h, o.c || C.jute, z, { lw: 0.8 });
      const [cx, cy] = P(x, y, z);
      const rx = r * 45.25;
      const ry = r * 22.63;
      for (let t = 2.5; t < h - 1; t += 2.6) s += `<path d="M${n1(cx - rx)},${n1(cy - t)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy - t)}" fill="none" stroke="${C.juteS}" stroke-width=".7"/>`;
      for (let a = 200; a < 340; a += 18) {
        const ax = cx + rx * Math.cos((a * Math.PI) / 180);
        const ay = cy - ry * Math.sin((a * Math.PI) / 180);
        s += `<path d="M${n1(ax)},${n1(ay - h + 1)} V${n1(ay - 1)}" stroke="${C.juteS}" stroke-width=".5" stroke-opacity=".7"/>`;
      }
      return s + `<path d="M${n1(cx - rx)},${n1(cy - h)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy - h)}" fill="none" stroke="${C.juteL}" stroke-width="1.6"/>`;
    }
    // Paczka z papieru pakowego, przewiązana sznurkiem (opcjonalnie lakowa pieczęć).
    function parcel(x, y, w, d, h, z = 0, o = {}) {
      const col = o.c || C.kraft;
      let s = box(x, y, w, d, h, col, z, { lw: 0.7, iw: 0.4, ao: false });
      const tw = o.twine || C.twine;
      // sznurek na krzyż: wierzch i dwie widoczne ściany
      s += seg(P(x + w / 2, y, z + h), P(x + w / 2, y + d, z + h), tw, 0.6) + seg(P(x, y + d / 2, z + h), P(x + w, y + d / 2, z + h), tw, 0.6);
      s += seg(P(x + w / 2, y + d, z + h), P(x + w / 2, y + d, z), tw, 0.6) + seg(P(x + w, y + d / 2, z + h), P(x + w, y + d / 2, z), tw, 0.6);
      if (o.seal) s += ell(P(x + w / 2, y + d / 2, z + h), 2.2, 1.2, o.seal, stroke(shade(o.seal, -0.35), 0.4));
      return s;
    }
    // Okrągły stolik z orzecha na trzech nóżkach; zwraca też wysokość blatu.
    function table(x, y, r, h, z = 0, o = {}) {
      const col = o.c || C.walnut;
      let s = ao(x, y, r * 46, r * 21, 0.28, z);
      const legs = [[-0.7, 0.45], [0.75, 0.3], [0.05, -0.85]];
      for (const [dx, dy] of legs) s += seg(P(x + dx * r * 0.7, y + dy * r * 0.7, z + h - 3), P(x + dx * r * 0.85, y + dy * r * 0.85, z), shade(col, -0.3), 1.4);
      return s + cyl(x, y, r, 2.6, col, z + h - 2.6, { lw: 0.7 });
    }
    // Szpilka krawiecka: stalowy trzon i szklana główka.
    const pin = (p, h, head = C.coral, w = 0.7) => seg(p, [p[0], p[1] - h], C.steelS, w) + seg([p[0] + 0.25, p[1] - 0.5], [p[0] + 0.25, p[1] - h + 1], C.steelL, 0.3)
      + `<circle cx="${n1(p[0])}" cy="${n1(p[1] - h)}" r="${n1(w * 2.4)}" fill="${head}" stroke="${shade(head, -0.4)}" stroke-width=".4"/><circle cx="${n1(p[0] + w * 0.6)}" cy="${n1(p[1] - h - w * 0.7)}" r="${n1(w * 0.7)}" fill="#fff8ea" fill-opacity=".8"/>`;
    // Okno z ciepłym światłem: okrągłe (rx, ry) albo łukowe; rama z orzecha, szprosy na krzyż.
    const roundWin = ([x, y], rx, ry = rx, frame = C.walnut) => ell([x, y], rx + 2, ry + 2, frame, stroke(C.ink, 0.7)) + ell([x, y], rx, ry, 'url(#nap-kit-win)')
      + `<path d="M${n1(x - rx)},${n1(y)} H${n1(x + rx)} M${n1(x)},${n1(y - ry)} V${n1(y + ry)}" stroke="${frame}" stroke-width="1.3"/>`
      + ell([x - rx * 0.35, y - ry * 0.4], rx * 0.22, ry * 0.18, '#fffbea', ' opacity=".7"');
    // Iskierki (mosiężne błyski) do miejsc, w których ktoś pracuje: grupa „sparks” z kropkami „spark sN”.
    const sparks = ([x, y], col = '#ffe9a8', r = 1.1) => `<g class="sparks">${[0, 1, 2, 3].map((i) => `<circle class="spark s${i + 1}" cx="${n1(x + [0, 1.5, -1.2, 0.6][i])}" cy="${n1(y + [0, -0.8, -0.4, 0.6][i])}" r="${r}" style="fill:${col}"/>`).join('')}</g>`;

    return {
      C, n1, shade, P, D, U, pts, poly, seg, fL, fR, quad, onR, onL, onT, ell, path, stroke, line,
      prism, rrect, box, slab, arcPlan, cyl, cone, cast, castC, ao, plantShadow, rug, blade, monLeaf, potBase, pot, spool, button,
      books, basket, parcel, table, pin, roundWin, sparks, rng,
    };
  }

  window.NapKit = { C, SHADOW, CONTACT, wash, DEFS, rng, kit };
})();

// ---------- nap-sceneria-a: malowane materiały i duszki miejsc (img/nsa-*.webp) ----------
// Materiały (orzech, bukle, len, emalia, karton, trawertyn, mosiądz, juta) to nakładki RGBA z samym detalem: ciemne
// i jasne piksele z alfą na barwie bryły, więc kolor i światło zostają z kodu. Każde miejsce może je wziąć opcją
// o.mat ('walnut' | 'boucle' | 'linen' | 'enamel' | 'card' | 'trav' | 'brass' | 'jute') w prism/box/slab/cyl
// (o.matA: krycie nakładki, domyślnie 1); na każdym widocznym licu bryły kładziemy drugi wielokąt z wzorem npm-<mat>
// L|R (ściany, skos ±26,565°), T (wierzch) albo V (ściana walca), pod kreską. Duszki (malowane bohaterskie przedmioty)
// to wzory nsp-<nazwa> na prostokącie: NapKit.sprite(nazwa, stopa, wysokość, o) albo '' (wtedy wołający rysuje wektor).
// Wypiek rysuje SVG w <img>, a taki obraz nie pobiera plików, więc obrazy czytamy raz do data URI i wkładamy do wzorów
// na początku Art.DEFS i #defs. Silnik czeka na nie w Textures.prepare (najwyżej 4 s); bez plików zostaje wektor.
(() => {
  const NK = window.NapKit;
  const A = window.Art;
  if (!NK || !NK.kit || !A || !window.fetch) return;
  const root = window.KISBoot?.root || document.baseURI;
  const n1 = (v) => Math.round(v * 10) / 10;
  // bok kafla materiału w px mapy (wypiek ma 3 px obrazu na 1 px mapy)
  const MATS = { walnut: 64, boucle: 30, linen: 26, enamel: 110, card: 56, trav: 120, brass: 48, jute: 30 };
  // duszki: [szerokość, wysokość] pliku (proporcja)
  const SPR = { egg: [431, 531], tw: [760, 622], drw0: [72, 66], drw1: [72, 66], drw2: [72, 66], drw3: [72, 66], ar0: [559, 686], ar1: [509, 524], jar: [120, 220], desk: [113, 120], books: [150, 233], ink: [96, 126], cup: [60, 131], tray: [192, 127], lamp: [80, 324], bell: [70, 101], stool: [100, 91], pouf: [112, 90], rack: [140, 283], pin: [90, 111], sbox: [77, 88], bask: [78, 83], alamp: [102, 344], stand: [70, 90], poufo: [90, 79], poufs: [90, 79] };
  const uri = {};
  // żywy #defs dostaje blob URL (data URI tylko w Art.DEFS dla wypieku: bez megabajtów tekstu w DOM)
  const live = {};
  const read = (file, key) => fetch(new URL(`themes/naparstkowo/img/${file}.webp`, root))
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((b) => new Promise((ok, no) => { live[key] = URL.createObjectURL(b); const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(b); }))
    .then((u) => { uri[key] = u; }, (e) => console.warn('[naparstkowo] malowany obraz', file, e));
  const SIDE = { L: 'skewY(26.565)', R: 'skewY(-26.565)', T: 'matrix(.894,.447,-.894,.447,0,0)' };
  function defs(src = uri) {
    let s = '';
    for (const [m, w] of Object.entries(MATS)) {
      if (!uri[`m-${m}`]) continue;
      s += `<pattern id="npm-${m}V" patternUnits="userSpaceOnUse" width="${w}" height="${w}"><image href="${src[`m-${m}`]}" width="${w}" height="${w}" preserveAspectRatio="none"/></pattern>`;
      for (const [k, t] of Object.entries(SIDE)) s += `<pattern id="npm-${m}${k}" href="#npm-${m}V" patternTransform="${t}"/>`;
    }
    for (const k of Object.keys(SPR)) {
      if (uri[`s-${k}`]) s += `<pattern id="nsp-${k}" patternContentUnits="objectBoundingBox" width="1" height="1"><image href="${src[`s-${k}`]}" width="1" height="1" preserveAspectRatio="none"/></pattern>`;
    }
    return s;
  }
  NK.nsaReady = Promise.all([...Object.keys(MATS).map((m) => read(`nsa-m-${m}`, `m-${m}`)), ...Object.keys(SPR).map((k) => read(`nsa-s-${k}`, `s-${k}`))]).then(() => {
    const s = defs();
    if (!s) return;
    A.DEFS = s + A.DEFS;
    document.getElementById('defs')?.insertAdjacentHTML('afterbegin', defs(live));
  });
  NK.hasMat = (m) => !!uri[`m-${m}`];
  NK.hasSprite = (k) => !!uri[`s-${k}`];
  // Duszek stojący stopą w punkcie p (px mapy), wysokość h px. o: { flip, ax (0..1, zaczepienie w poziomie), ay (0..1,
  // 1 = spód), w (szerokość px zamiast proporcji pliku), extra (atrybuty prostokąta) }.
  NK.sprite = (name, p, h, o = {}) => {
    if (!uri[`s-${name}`]) return '';
    const [iw, ih] = SPR[name];
    const w = o.w ?? (h * iw) / ih;
    const ax = o.ax ?? 0.5;
    const ay = o.ay ?? 1;
    const tr = `translate(${n1(p[0])},${n1(p[1])})${o.flip ? ' scale(-1,1)' : ''}`;
    return `<rect transform="${tr}" x="${n1(-w * ax)}" y="${n1(-h * ay)}" width="${n1(w)}" height="${n1(h)}" fill="url(#nsp-${name})"${o.extra || ''}/>`;
  };

  // Duszek w prostokącie (x, y, w, h w px mapy), np. obraz zrobiony z obrysu wektora o znanym prostokącie.
  NK.spriteRect = (name, x, y, w, h, extra = '') => (uri[`s-${name}`] ? `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="url(#nsp-${name})"${extra}/>` : '');

  // Nakładki materiału kładziemy przed kreską bryły (pierwszy element z fill="none"), żeby sepiowy obrys został czysty.
  const split = (s) => {
    const i = s.indexOf(' fill="none"');
    if (i < 0) return [s, ''];
    const j = s.lastIndexOf('<', i);
    return [s.slice(0, j), s.slice(j)];
  };
  const wrapOp = (o, m) => `<g${o.matA != null && o.matA !== 1 ? ` opacity="${o.matA}"` : ''}>${m}</g>`;
  const base = NK.kit;
  NK.kit = function (x0, y0, A2) {
    const k = base(x0, y0, A2);
    const { P } = k;
    const prism0 = k.prism;
    const box0 = k.box;
    const slab0 = k.slab;
    const cyl0 = k.cyl;
    k.prism = (plan, h, c, z = 0, o = {}) => {
      const s = prism0(plan, h, c, z, o);
      if (!o.mat || !uri[`m-${o.mat}`]) return s;
      const n = plan.length;
      const cx = plan.reduce((t, p) => t + p[0], 0) / n;
      const cy = plan.reduce((t, p) => t + p[1], 0) / n;
      let m = '';
      for (let i = 0; i < n && h > 0; i++) {
        const a = plan[i];
        const b = plan[(i + 1) % n];
        let nx = b[1] - a[1];
        let ny = a[0] - b[0];
        if (nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
        if (nx + ny <= 0.02 * Math.hypot(nx, ny)) continue;
        m += k.poly([P(a[0], a[1], z + h), P(b[0], b[1], z + h), P(b[0], b[1], z), P(a[0], a[1], z)], `url(#npm-${o.mat}${nx > ny ? 'R' : 'L'})`);
      }
      if (o.matTop !== false) m += k.poly(plan.map(([x, y]) => P(x, y, z + h)), `url(#npm-${o.mat}T)`);
      const [f, l] = split(s);
      return f + wrapOp(o, m) + l;
    };
    k.box = (x, y, w, d, h, c, z = 0, o = {}) => (o.mat ? k.prism(k.rrect(x, y, w, d), h, c, z, o) : box0(x, y, w, d, h, c, z, o));
    k.slab = (x, y, w, d, h, c, z = 0, r = 0.2, o = {}) => (o.mat ? k.prism(k.rrect(x, y, w, d, Math.min(r, w / 2, d / 2)), h, c, z, o) : slab0(x, y, w, d, h, c, z, r, o));
    k.cyl = (x, y, r, h, c, z = 0, o = {}) => {
      const s = cyl0(x, y, r, h, c, z, o);
      if (!o.mat || !uri[`m-${o.mat}`]) return s;
      const [px, py] = P(x, y, z);
      const rx = r * 45.25;
      const ry = r * 22.63;
      const top = py - h;
      let m = h > 0 ? `<path d="M${n1(px - rx)},${n1(top)} V${n1(py)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(px + rx)},${n1(py)} V${n1(top)} Z" fill="url(#npm-${o.mat}V)"/>` : '';
      if (o.matTop !== false) m += `<ellipse cx="${n1(px)}" cy="${n1(top)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="url(#npm-${o.mat}T)"/>`;
      const [f, l] = split(s);
      return f + wrapOp(o, m) + l;
    };
    // Dowolny kształt (ścieżka d) wypełniony materiałem: side 'L' | 'R' | 'T' | 'V'.
    k.matPath = (d, mat, side = 'V', extra = '') => (uri[`m-${mat}`] ? `<path d="${d}" fill="url(#npm-${mat}${side})"${extra}/>` : '');
    k.matPoly = (a, mat, side = 'V', extra = '') => (uri[`m-${mat}`] ? k.poly(a, `url(#npm-${mat}${side})`, extra) : '');
    return k;
  };

  // Silnik czeka na faktury (Textures.prepare) przed rysowaniem świata i wypiekiem: dokładamy nasze obrazy.
  const T = window.Textures;
  if (T?.prepare) {
    const api = Object.assign({}, T);
    const wait = () => Promise.race([NK.nsaReady, new Promise((ok) => setTimeout(ok, 4000))]);
    Object.defineProperty(api, 'prepare', { value: (...a) => Promise.all([T.prepare(...a), wait()]).then((r) => r[0]) });
    window.Textures = api;
  }
})();

// ---------- nap-sceneria-b: malowane przedmioty miejsc forge, painter, harbor, boats, camp, drill (img/nsb-*.webp) ----------
// Każdy duszek to cały przedmiot (maszyna ze stołem, kanapa, słój…) namalowany na wektorze tego samego kawałka i
// docięty do jego sylwetki, więc leży dokładnie tam, gdzie wektor: prostokąt [x, y, w, h] w px mapy względem
// A.iso(x0, y0) działki (gęstość pliku 3 px na px mapy, jak wypiek). Części animowane (koła, płomienie, łódki
// w kołysaniu…) zostają wektorem nad duszkiem, cienie rzucone też. NapKit.nsb(id, A, x0, y0) → <rect> albo ''
// (bez pliku: wołający rysuje wektor). Obrazy jako data URI we wzorach nsb-<id> (wypiek nie pobiera plików);
// silnik czeka na nie w Textures.prepare (najwyżej 4 s).
(() => {
  const NK = window.NapKit;
  const A = window.Art;
  if (!NK || !A || !window.fetch) return;
  const root = window.KISBoot?.root || document.baseURI;
  const n1 = (v) => Math.round(v * 10) / 10;
  const SPR = {
    // nsb:start
    'boats-b1': [21.4, 137.7, 61.9, 48.9],
    'boats-b2': [66.7, 160.9, 61.9, 48.9],
    'boats-b3': [113.7, 184.1, 61.9, 49.0],
    'boats-bollard': [163.9, 183.9, 57.3, 45.4],
    'boats-house': [-7.6, -33.0, 95.7, 110.0],
    'boats-pier': [25.5, 69.9, 198.7, 161.1],
    'boats-rotor': [-34.3, -34.1, 67.8, 68.7],
    'boats-slip': [93.1, 51.9, 68.1, 74.6],
    'boats-table': [-115.7, 32.6, 72.0, 53.7],
    'camp-blankets': [-96.7, 11.9, 32.6, 52.4],
    'camp-candles': [115.0, 39.3, 24.3, 43.1],
    'camp-cushions': [-83.3, 62.6, 37.7, 29.1],
    'camp-lantern': [-3.3, 52.7, 28.6, 59.6],
    'camp-pouf': [-14.4, 155.4, 28.6, 26.0],
    'camp-rug': [-155.3, 50.0, 267.0, 138.0],
    'camp-sofa': [-46.4, -32.1, 154.7, 113.9], // oparcie niżej o 15% (v5: zasłaniało skrzaty za kanapą)
    'camp-yarn': [-150.1, 37.6, 44.0, 62.6],
    'drill-back': [-6.0, -73.5, 213.6, 189.5],
    'drill-left1': [-70.9, -50.4, 48.0, 109.8],
    'drill-left2': [-166.8, -2.6, 48.6, 109.8],
    'drill-mirror': [136.5, 12.5, 34.8, 121.3],
    'drill-rack': [46.8, 15.3, 92.3, 104.2],
    'drill-rail': [-15.5, -24.8, 62.7, 97.3],
    'drill-rug': [-151.3, 53.3, 289.3, 148.7],
    'drill-stool': [-138.0, 73.3, 22.0, 42.3],
    'forge-basket': [-106.7, 26.6, 47.4, 48.4],
    'forge-bench': [-48.0, 131.7, 63.9, 50.7],
    'forge-bolts': [111.7, 44.4, 29.3, 72.9],
    'forge-iron': [-183.4, 64.7, 40.9, 37.7],
    'forge-rug': [-146.0, 77.3, 143.3, 74.7],
    'forge-shelf': [108.5, -0.2, 79.3, 100.5],
    'forge-table': [-86.5, -74.9, 199.3, 176.4],
    'forge-tr1': [-115.7, 81.0, 25.4, 30.9],
    'forge-tr2': [-42.0, 90.9, 24.9, 30.3],
    'forge-tr3': [11.0, 98.9, 28.4, 23.6],
    'forge-wheel': [-16.9, -17.0, 33.8, 34.0],
    'harbor-barge': [66.8, 140.7, 225.3, 138.7],
    'harbor-cart': [-12.2, 106.0, 99.8, 50.0],
    'harbor-crane': [115.2, -14.8, 29.6, 102.2],
    'harbor-jib': [-6.6, -4.1, 60.4, 8.5],
    'harbor-load': [-0.6, -0.5, 19.3, 20.3],
    'harbor-pier': [31.0, 95.6, 288.8, 149.8],
    'harbor-roll': [-118.0, 38.9, 43.3, 37.1],
    'harbor-scale': [-110.0, 67.3, 26.2, 38.9],
    'harbor-table': [-53.6, -71.8, 171.2, 157.0],
    'harbor-tower': [266.2, 133.0, 34.4, 90.4],
    'painter-books': [-113.7, 28.7, 40.1, 42.3],
    'painter-box': [-82.2, -85.0, 162.8, 176.6],
    'painter-ea1': [-112.0, 64.4, 29.3, 58.4],
    'painter-ea2': [-32.1, 70.9, 28.0, 61.3],
    'painter-ea3': [20.7, 88.4, 29.7, 59.3],
    'painter-jar': [51.4, -68.2, 72.8, 171.2],
    'painter-roll': [-178.0, 74.0, 31.9, 30.4],
    'painter-tube': [-32.0, 163.4, 42.3, 11.0],
    // nsb:end
  };
  const uri = {};
  const live = {}; // blob URL dla żywego #defs (jak wyżej)
  const read = (id) => fetch(new URL(`themes/naparstkowo/img/nsb-${id}.webp`, root))
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((b) => new Promise((ok, no) => { live[id] = URL.createObjectURL(b); const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(b); }))
    .then((u) => { uri[id] = u; }, (e) => console.warn('[naparstkowo] malowany przedmiot', id, e));
  NK.nsbReady = Promise.all(Object.keys(SPR).map(read)).then(() => {
    const pat = (src) => Object.keys(SPR).filter((id) => uri[id]).map((id) => `<pattern id="nsb-${id}" patternContentUnits="objectBoundingBox" width="1" height="1"><image href="${src[id]}" width="1" height="1" preserveAspectRatio="none"/></pattern>`).join('');
    const s = pat(uri);
    if (!s) return;
    A.DEFS = s + A.DEFS;
    document.getElementById('defs')?.insertAdjacentHTML('afterbegin', pat(live));
  });
  // K.LOCAL: rzut zerowy dla części w układzie własnej grupy (koło, wirnik, wysięgnik w grupach spin/turn)
  NK.LOCAL = { iso: () => [0, 0] };
  NK.nsb = (id, A2, x0, y0, extra = '') => {
    if (!uri[id]) return '';
    const [ox, oy] = A2.iso(x0, y0);
    const [x, y, w, h] = SPR[id];
    return `<rect x="${n1(ox + x)}" y="${n1(oy + y)}" width="${w}" height="${h}" fill="url(#nsb-${id})"${extra}/>`;
  };
  // Podmiana kawałka: z wektora vec zostają definicje i cienie (rzucone i kontaktowe, bo duszek ich nie ma), na nich
  // duszek, nad nim top (części animowane, które wołający trzyma osobno). Bez pliku: vec + top bez zmian.
  const SH = /<defs>[\s\S]*?<\/defs>|<(?:polygon|ellipse|path)\b[^>]*\bfill="rgba\((?:90,68,98|70,50,80|60,70,90),[^"]*"[^>]*\/>/g;
  NK.nsbSwap = (id, A2, x0, y0, vec, top = '') => {
    const s = NK.nsb(id, A2, x0, y0);
    return s ? (vec.match(SH) || []).join('') + s + top : vec + top;
  };
  const T = window.Textures;
  if (T?.prepare) {
    const api = Object.assign({}, T);
    const wait = () => Promise.race([NK.nsbReady, new Promise((ok) => setTimeout(ok, 4000))]);
    Object.defineProperty(api, 'prepare', { value: (...a) => Promise.all([T.prepare(...a), wait()]).then((r) => r[0]) });
    window.Textures = api;
  }
})();
