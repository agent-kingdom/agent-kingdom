'use strict';
// Rdzeń rysunków mapy izometrycznej, wspólny dla wszystkich stylów: rzut, bryły, ściany z fakturą, cienie, ogień
// i dym z kontraktu miejsc, klasy animacji (ANIM) i definicje SVG rdzenia (DEFS). Motyw dokłada do window.Art
// swoje rysunki (themes/<klucz>/art.js: postacie, narzędzia, łodzie, flagi, pomnik, przyroda) i swoje definicje.
// Układ współrzędnych: (gx, gy) to pola siatki, h to wysokość w pikselach.
window.Art = (() => {
  const TW = 64;
  const TH = 32;
  const iso = (gx, gy, h = 0) => [(gx - gy) * (TW / 2), (gx + gy) * (TH / 2) - h];
  const n1 = (v) => Math.round(v * 10) / 10;
  const pts = (a) => a.map(([x, y]) => `${n1(x)},${n1(y)}`).join(' ');
  const poly = (a, fill, extra = '') => `<polygon points="${pts(a)}" fill="${fill}"${extra}/>`;
  const seg = (a, b, stroke, w = 1.4, extra = '') =>
    `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
  const at = ([x, y], inner, extra = '') => `<g transform="translate(${n1(x)},${n1(y)})"${extra}>${inner}</g>`;
  const shadow = ([x, y], rx, ry = rx * 0.42) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="rgba(35,25,10,.28)"/>`;
  const part = (p, t, s) => (p >= t ? s : `<g class="ghost">${s}</g>`);

  function shade(hex, amt) {
    const v = parseInt(hex.slice(1), 16);
    const t = amt < 0 ? 0 : 255;
    const p = Math.abs(amt);
    const m = (c) => Math.round((t - c) * p + c);
    return `#${((1 << 24) | (m((v >> 16) & 255) << 16) | (m((v >> 8) & 255) << 8) | m(v & 255)).toString(16).slice(1)}`;
  }

  // ---------- bryły ----------
  function box(x0, y0, w, d, h, c, z = 0) {
    const t = (gx, gy) => iso(gx, gy, z + h);
    const b = (gx, gy) => iso(gx, gy, z);
    const L = [t(x0, y0 + d), t(x0 + w, y0 + d), b(x0 + w, y0 + d), b(x0, y0 + d)];
    const R = [t(x0 + w, y0), t(x0 + w, y0 + d), b(x0 + w, y0 + d), b(x0 + w, y0)];
    let s = poly(L, shade(c, -0.26)) + poly(R, shade(c, -0.09)) + poly([t(x0, y0), t(x0 + w, y0), t(x0 + w, y0 + d), t(x0, y0 + d)], shade(c, 0.1));
    // Światło i cień kontaktowy: ściany ciemnieją ku ziemi, prawa ściana łapie słońce.
    if (h >= 8) s += poly(L, 'url(#aoV)') + poly(R, 'url(#aoV)') + poly(R, 'url(#litR)');
    return s;
  }

  function merlons(x0, y0, w, d, z, c, n = 3) {
    const s = 0.2;
    const list = [];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      list.push([x0 + t * w - s / 2, y0], [x0, y0 + t * d - s / 2], [x0 + t * w - s / 2, y0 + d - s], [x0 + w - s, y0 + t * d - s / 2]);
    }
    return list.sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([gx, gy]) => box(gx, gy, s, s, 6, c, z)).join('');
  }

  // ---------- ściany, faktury, cienie ----------
  // Czworokąty na ścianach pionowych:
  //   faceL: ściana wzdłuż gx na y = Y (widoczna od lewej-dołu), od x1 do x2, wysokości z1..z2
  //   faceR: ściana wzdłuż gy na x = X (widoczna od prawej-dołu), od y1 do y2
  const faceL = (Y, x1, x2, z1, z2) => [iso(x1, Y, z1), iso(x2, Y, z1), iso(x2, Y, z2), iso(x1, Y, z2)];
  const faceR = (X, y1, y2, z1, z2) => [iso(X, y1, z1), iso(X, y2, z1), iso(X, y2, z2), iso(X, y1, z2)];
  const topQ = (x1, y1, x2, y2, z) => [iso(x1, y1, z), iso(x2, y1, z), iso(x2, y2, z), iso(x1, y2, z)];

  // Bryła z fakturą ścian (mat: stone | brick | plank | plaster) i opcjonalnie wierzchu (top: pave | plank).
  function boxM(x0, y0, w, d, h, c, z = 0, mat = 'stone', top = null) {
    let s = box(x0, y0, w, d, h, c, z);
    if (mat) s += poly(faceL(y0 + d, x0, x0 + w, z, z + h), `url(#${mat}L)`) + poly(faceR(x0 + w, y0, y0 + d, z, z + h), `url(#${mat}R)`);
    if (top) s += poly(topQ(x0, y0, x0 + w, y0 + d, z + h), `url(#${top}T)`);
    return s;
  }

  // Cień bryły o wysokości h na ziemi (słońce z prawej u góry, cień pada w lewo).
  function shadowBox(x0, y0, w, d, h, a = 0.22) {
    const s = Math.min(2.8, h / 40);
    return poly([iso(x0, y0), iso(x0 + w, y0), iso(x0 + w, y0 + d), iso(x0 + w - s, y0 + d + s), iso(x0 - s, y0 + d + s), iso(x0 - s, y0 + s)], `rgba(40,28,12,${a})`);
  }

  // Schody: n stopni o łącznej wysokości H, schodzące w stronę +gy (axis 'y') albo +gx (axis 'x').
  function stairs(x0, y0, w, d, n, H, c, axis = 'y', z = 0) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const h = H - (i * H) / n;
      s += axis === 'y'
        ? box(x0, y0 + (i * d) / n, w, d / n, h, c, z)
        : box(x0 + (i * w) / n, y0, w / n, d, h, c, z);
    }
    return s;
  }

  // Dach dwuspadowy z kalenicą wzdłuż gx; szczyt (tympanon) od strony +gx. Połacie z dachówką.
  function gableX(x0, y0, w, d, z, rh, roof, wall, o = 0.12, tiles = true) {
    const a = iso(x0 - o, y0 - o, z);
    const b = iso(x0 + w + o, y0 - o, z);
    const c = iso(x0 + w + o, y0 + d + o, z);
    const e = iso(x0 - o, y0 + d + o, z);
    const r1 = iso(x0 - o, y0 + d / 2, z + rh);
    const r2 = iso(x0 + w + o, y0 + d / 2, z + rh);
    let s = poly([a, b, r2, r1], shade(roof, 0.08)) + poly([b, c, r2], shade(wall, -0.12)) + poly([e, c, r2, r1], shade(roof, -0.16));
    if (tiles) s += poly([a, b, r2, r1], 'url(#tileL)') + poly([e, c, r2, r1], 'url(#tileL)');
    s += poly([e, c, r2, r1], 'url(#roofV)');
    return s + seg(r1, r2, shade(roof, -0.35), 1.3) + seg(e, c, shade(roof, -0.3), 1);
  }

  // Dach dwuspadowy z kalenicą wzdłuż gy; tympanon od strony +gy. Połacie z dachówką.
  function gableY(x0, y0, w, d, z, rh, roof, wall, o = 0.12, tiles = true) {
    const a = iso(x0 - o, y0 - o, z);
    const b = iso(x0 + w + o, y0 - o, z);
    const c = iso(x0 + w + o, y0 + d + o, z);
    const e = iso(x0 - o, y0 + d + o, z);
    const r1 = iso(x0 + w / 2, y0 - o, z + rh);
    const r2 = iso(x0 + w / 2, y0 + d + o, z + rh);
    let s = poly([a, e, r2, r1], shade(roof, 0.06)) + poly([b, c, r2, r1], shade(roof, -0.1)) + poly([e, c, r2], shade(wall, -0.22));
    if (tiles) s += poly([a, e, r2, r1], 'url(#tileR)') + poly([b, c, r2, r1], 'url(#tileR)');
    s += poly([b, c, r2, r1], 'url(#roofV)');
    return s + seg(r1, r2, shade(roof, -0.35), 1.3) + seg(b, c, shade(roof, -0.3), 1);
  }

  function pyramid(x0, y0, w, d, z, rh, c) {
    const A = iso(x0, y0, z);
    const B = iso(x0 + w, y0, z);
    const C = iso(x0 + w, y0 + d, z);
    const D = iso(x0, y0 + d, z);
    const top = iso(x0 + w / 2, y0 + d / 2, z + rh);
    return poly([A, B, top], shade(c, 0.12)) + poly([A, D, top], shade(c, 0.02)) + poly([D, C, top], shade(c, -0.2)) + poly([B, C, top], shade(c, -0.06));
  }

  function column(gx, gy, z, h, r = 0.09) {
    const [x, y] = iso(gx, gy, z);
    const rx = r * 45;
    const ry = rx * 0.5;
    return `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx * 1.3)}" ry="${n1(ry * 1.3)}" fill="#b9ae96"/>`
      + `<rect x="${n1(x - rx)}" y="${n1(y - h)}" width="${n1(rx * 2)}" height="${n1(h)}" fill="url(#gCol)"/>`
      + (rx > 2.5 ? `<path d="M${n1(x - rx * 0.4)},${n1(y - h + 2)}V${n1(y - 1)}M${n1(x + rx * 0.25)},${n1(y - h + 2)}V${n1(y - 1)}" stroke="rgba(125,110,85,.35)" stroke-width=".6"/>` : '')
      + `<rect x="${n1(x - rx * 1.4)}" y="${n1(y - h - 2.5)}" width="${n1(rx * 2.8)}" height="3" fill="#e7dfcd"/>`;
  }

  // Koło stojące w płaszczyźnie wzdłuż gx (widoczne z boku).
  function wheel(cx, cy, z, r, c) {
    const ring = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ring.push(iso(cx + r * Math.cos(a), cy, z + r * 36 * Math.sin(a)));
    }
    const mid = iso(cx, cy, z);
    let s = poly(ring, shade(c, -0.1), ` stroke="${shade(c, -0.45)}" stroke-width="2"`);
    for (let i = 0; i < 8; i += 2) s += seg(ring[i * 2], ring[(i * 2 + 8) % 16], shade(c, -0.35), 1.2);
    return s + `<circle cx="${n1(mid[0])}" cy="${n1(mid[1])}" r="2.2" fill="#4a4a50"/>`;
  }

  function fire(p, k = 1) {
    return at(p, `<g transform="scale(${k})"><path class="fl" d="M-4.5,0 C-5.5,-6 -1,-8 0,-16 C2,-10 5.5,-7 4.5,0 Z" fill="#e2672a"/><path class="fl f2" d="M-2.8,0 C-3.4,-4.5 -.6,-6.4 .4,-11 C1.7,-6.4 3.4,-4.4 2.8,0 Z" fill="#f6b13a"/><path class="fl f3" d="M-1.2,0 C-1.5,-2 -.1,-3.2 .3,-5.5 C1,-3.2 1.5,-2 1.2,0 Z" fill="#fff0b3"/></g>`);
  }

  // Dym: słup miękkich kłębów z gradientem promienistym (w-puff). Kłęby to elipsy wyższe niż szersze; wznoszą się
  // prawie pionowo, rosną i bledną, a wyżej odpływają lekko w prawo (animacja smoke w style.css, bez filtrów).
  // Dziesięć kłębów w równych odstępach czasu zachodzi na siebie i zlewa się w ciągły słup (wysokość kłębu
  // przy ziemi jest większa niż odstęp między kolejnymi); każdy startuje z lekkim rozrzutem.
  const PUFFS = [[0, 3.2, 6.4], [0.8, 3, 6.1], [-0.7, 3.4, 6.7], [0.5, 3.1, 6.3], [-0.9, 3.3, 6.5], [0.7, 3, 6.2], [-0.4, 3.4, 6.6], [0.9, 3.1, 6.3], [-0.6, 3.2, 6.4], [0.3, 3.3, 6.5]]
    .map(([cx, rx, ry], i) => `<ellipse class="puff p${i}" cx="${cx}" rx="${rx}" ry="${ry}"/>`).join('');
  function smoke(p) {
    return at(p, `<g class="smoke">${PUFFS}</g>`);
  }

  // Klasy animacji z kontraktu (public/themes/CONTRACT.md): części z tymi klasami zostają żywe w SVG nad wypieczoną
  // bitmapą (silnik: ANIM_SEL). Motyw dokłada własne przez KISThemes.register(klucz, { anim: [...] }).
  const ANIM = ['fl', 'cloth', 'smoke', 'glow', 'sparks', 'spark', 'wobble', 'hoist', 'turn', 'spin', 'sway', 'swing', 'bob', 'moored', 'dust', 'wave', 'paint', 'puff'];

  // Faktury: wzory pochylone tak, żeby linie biegły wzdłuż ścian w rzucie izometrycznym (±26.565°).
  const texture = (id, w, h, d, stroke, sw = 0.8) => ['L', 'R'].map((side) => `<pattern id="${id}${side}" patternUnits="userSpaceOnUse" width="${w}" height="${h}" patternTransform="skewY(${side === 'L' ? 26.565 : -26.565})"><path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}"/></pattern>`).join('');

  // Definicje rdzenia (identyfikatory bez zmian): faktury ścian i posadzek, światło brył, kolumny, żar (glow),
  // pergamin, drewno i brąz tabliczek (style.css) oraz kłąb dymu (w-puff, style.css). Definicje postaci dokłada motyw.
  const DEFS = `
    ${texture('stone', 24, 14, 'M0 7H24M0 14H24M6 0V7M18 7V14', 'rgba(60,40,18,.2)')}
    ${texture('brick', 12, 6, 'M0 3H12M0 6H12M3 0V3M9 3V6', 'rgba(80,32,10,.22)', 0.7)}
    ${texture('plank', 40, 5, 'M0 5H40M17 0V5', 'rgba(40,22,8,.3)', 0.7)}
    ${texture('plaster', 30, 22, 'M3 9h2M17 19h3M24 5h1M9 15h1', 'rgba(90,70,40,.16)', 0.8)}
    ${texture('tile', 10, 6, 'M0 6H10M5 0V3M0 3V6', 'rgba(70,20,5,.32)', 0.8)}
    <pattern id="paveT" patternUnits="userSpaceOnUse" width="32" height="16"><path d="M0 8L16 0L32 8L16 16Z" fill="none" stroke="rgba(60,45,25,.22)" stroke-width=".8"/></pattern>
    <pattern id="plankT" patternUnits="userSpaceOnUse" width="16" height="8"><path d="M0 0L16 8M-8 4L8 12M8 -4L24 4" fill="none" stroke="rgba(40,22,8,.28)" stroke-width=".7"/></pattern>
    <linearGradient id="aoV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".6" stop-color="#1a1006" stop-opacity=".05"/><stop offset="1" stop-color="#1a1006" stop-opacity=".34"/></linearGradient>
    <linearGradient id="litR" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d6" stop-opacity=".22"/><stop offset=".7" stop-color="#fff3d6" stop-opacity="0"/></linearGradient>
    <linearGradient id="roofV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0d2" stop-opacity=".14"/><stop offset="1" stop-color="#1a0e06" stop-opacity=".24"/></linearGradient>
    <linearGradient id="gCol" x1="0" x2="1"><stop offset="0" stop-color="#a09480"/><stop offset=".3" stop-color="#d2c8b3"/><stop offset=".68" stop-color="#f6f1e7"/><stop offset="1" stop-color="#d9d0bd"/></linearGradient>
    <linearGradient id="gParch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7ebd1"/><stop offset="1" stop-color="#e2cd9c"/></linearGradient>
    <linearGradient id="gBronze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6bf6e"/><stop offset=".5" stop-color="#b98a3c"/><stop offset="1" stop-color="#8a6122"/></linearGradient>
    <linearGradient id="gWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e4826"/><stop offset="1" stop-color="#4a2e16"/></linearGradient>
    <radialGradient id="gGlow"><stop offset="0" stop-color="#ffe08a"/><stop offset=".55" stop-color="#f07a22"/><stop offset="1" stop-color="#7a240a"/></radialGradient>
    <radialGradient id="w-puff"><stop offset="0" stop-color="#efebe2" stop-opacity=".9"/><stop offset=".42" stop-color="#ddd7cb" stop-opacity=".55"/><stop offset=".75" stop-color="#cdc6b8" stop-opacity=".18"/><stop offset="1" stop-color="#c8c2b4" stop-opacity="0"/></radialGradient>
  `;

  return {
    TW, TH, iso, n1, pts, poly, seg, at, shadow, part, shade,
    box, boxM, faceL, faceR, topQ, shadowBox, stairs, merlons, gableX, gableY, pyramid, column, wheel, fire, smoke,
    ANIM, DEFS,
  };
})();
