'use strict';
// Pałac Króla: dorycka hala na kamiennym akropolu, nad portykiem taras z balustradą i cofnięte piętro (sala tronowa
// z oknami, tron pod purpurą, szczyt z tarczą lambdy); szerokie schody z lwami, sztandary i koksowniki u stóp schodów.
(() => {
  const MARBLE = '#e2d3b6'; // ciepły poros lakoński (bez wybielonego marmuru)
  const LIME = '#cdb88f';
  const WALL = '#b3a487'; // mur akropolu
  const DARK = '#8f8270';
  const ROOF = '#a64b2a';
  const CRIMSON = '#8f1a17';
  const GOLD = '#d9b25d';
  const U = 35.78; // długość jednego pola wzdłuż osi w px (do rysunku na ścianach)

  // Gradienty: walec oświetlony z prawej u góry, brąz, dach, poświata ognia.
  // Każdy kawałek dostaje własne <defs> z tym, czego używa — silnik wypieka kawałki osobno.
  const GRAD = {
    Col: '<linearGradient id="clsPalCol" x1="0" x2="1"><stop offset="0" stop-color="#a09480"/><stop offset=".3" stop-color="#d2c8b3"/><stop offset=".68" stop-color="#f6f1e7"/><stop offset="1" stop-color="#d9d0bd"/></linearGradient>',
    Brz: '<linearGradient id="clsPalBrz" x1="0" x2="1"><stop offset="0" stop-color="#5e3f17"/><stop offset=".5" stop-color="#b98a3c"/><stop offset=".78" stop-color="#ecc77d"/><stop offset="1" stop-color="#9a6a2a"/></linearGradient>',
    Roof: '<linearGradient id="clsPalRoof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2c4" stop-opacity=".16"/><stop offset=".55" stop-color="#ffe2c4" stop-opacity="0"/><stop offset="1" stop-color="#3a0e02" stop-opacity=".22"/></linearGradient>',
    Fire: '<radialGradient id="clsPalFire"><stop offset="0" stop-color="#ffcf73" stop-opacity=".55"/><stop offset=".5" stop-color="#f08a2e" stop-opacity=".22"/><stop offset="1" stop-color="#f07a22" stop-opacity="0"/></radialGradient>',
  };
  const defs = (...k) => `<defs>${k.map((n) => GRAD[n]).join('')}</defs>`;

  // Z rysunku wojownika bierzemy tylko postać (bez cienia i dodatków silnika) — na posągi i płaskorzeźby.
  const figOnly = (svg) => {
    const i = svg.indexOf('<g class="fig">');
    if (i < 0) return svg;
    const re = /<g[\s>]|<\/g>/g;
    re.lastIndex = i;
    let depth = 0;
    let m;
    while ((m = re.exec(svg))) {
      depth += m[0] === '</g>' ? -1 : 1;
      if (depth === 0) return svg.slice(i, m.index + 4);
    }
    return svg.slice(i);
  };

  function draw(x0, y0, A) {
    const { poly, seg, n1, shade, at } = A;
    // Malowana tarcza z brązu (art.js, img/bld-shieldB.webp) o środku (cx, cy) i promieniu r z rytą lambdą; bez obrazu wektor.
    const LAMBDA = (cx, cy, r, w) => `<path d="M${n1(cx - r * 0.42)},${n1(cy + r * 0.5)} L${n1(cx)},${n1(cy - r * 0.56)} L${n1(cx + r * 0.42)},${n1(cy + r * 0.5)}" fill="none" stroke="${CRIMSON}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" opacity=".88"/>`;
    const shield = (cx, cy, r, w, vec) => {
      const img = A.akSprite?.('shieldB', [cx, cy + r * 1.04], r * 2.08);
      return img ? img + (w ? LAMBDA(cx, cy, r, w) : '') : vec;
    };
    const P = (x, y, h = 0) => A.iso(x0 + x, y0 + y, h);
    const fL = (Y, x1, x2, z1, z2) => A.faceL(y0 + Y, x0 + x1, x0 + x2, z1, z2);
    const fR = (X, y1, y2, z1, z2) => A.faceR(x0 + X, y0 + y1, y0 + y2, z1, z2);
    const topQ = (x1, y1, x2, y2, z) => A.topQ(x0 + x1, y0 + y1, x0 + x2, y0 + y2, z);
    const box = (x, y, w, d, h, c, z = 0) => A.box(x0 + x, y0 + y, w, d, h, c, z);
    const boxM = (x, y, w, d, h, c, z = 0, m = 'stone', t = null) => A.boxM(x0 + x, y0 + y, w, d, h, c, z, m, t);
    // Rysunek 2D na płaszczyźnie ściany prawej (x = X) albo lewej (y = Y): 1 jednostka = 1 px długości, oś y w dół.
    // onR: początek w punkcie (X, y) i rysunek biegnie ku mniejszym y; onL: początek w (x, Y) i biegnie ku większym x.
    const onR = (X, y, z, inner) => { const [sx, sy] = P(X, y, z); return `<g transform="matrix(.894,-.447,0,1,${n1(sx)},${n1(sy)})">${inner}</g>`; };
    const onL = (Y, x, z, inner) => { const [sx, sy] = P(x, Y, z); return `<g transform="matrix(.894,.447,0,1,${n1(sx)},${n1(sy)})">${inner}</g>`; };

    // Kolumna dorycka: trzon z entazą i kanelurami, szyjka, echinus, abakus jako mała bryła.
    const doric = (gx, gy, z, h, r) => {
      const [x, y] = P(gx, gy, z);
      const rt = r * 0.8;
      const ra = r * 1.34;
      const hs = h - 9;
      const yt = y - hs;
      let s = `<ellipse cx="${n1(x - 2)}" cy="${n1(y + 0.6)}" rx="${n1(r * 1.5)}" ry="${n1(r * 0.55)}" fill="rgba(60,45,25,.25)"/>`;
      // malowany trzon z kanelurami i kapitel z porosu (art.js, img/bla-*); bez obrazu wektor niżej
      const painted = A.blaShaft?.('D', x, y, yt, r, rt);
      // g-antyk-budowle: kapitel szerszy (echinus z abakusem wyraźnie wystaje poza trzon)
      if (painted) return s + painted + A.blaCap('capD', x, yt + 0.6, ra * 2.5, h - hs + 1.6);
      s += `<path d="M${n1(x - r)},${n1(y)} Q${n1(x - r * 1.05)},${n1(y - hs * 0.45)} ${n1(x - rt)},${n1(yt)} L${n1(x + rt)},${n1(yt)} Q${n1(x + r * 1.05)},${n1(y - hs * 0.45)} ${n1(x + r)},${n1(y)} A${n1(r)},${n1(r * 0.48)} 0 0 1 ${n1(x - r)},${n1(y)} Z" fill="url(#clsPalCol)"/>`;
      for (const f of [-0.66, -0.3, 0.06, 0.42, 0.76]) s += seg([x + f * r, y + r * 0.46 * Math.sqrt(1 - f * f)], [x + f * rt, yt], 'rgba(95,80,55,.26)', 0.55);
      s += seg([x - rt, yt + 2.4], [x + rt, yt + 2.4], 'rgba(95,80,55,.4)', 0.6);
      s += `<path d="M${n1(x - rt)},${n1(yt)} C${n1(x - ra)},${n1(yt - 0.5)} ${n1(x - ra)},${n1(yt - 3.4)} ${n1(x - ra)},${n1(yt - 4.6)} L${n1(x + ra)},${n1(yt - 4.6)} C${n1(x + ra)},${n1(yt - 3.4)} ${n1(x + ra)},${n1(yt - 0.5)} ${n1(x + rt)},${n1(yt)} Z" fill="url(#clsPalCol)"/>`;
      const q = (ra * 2.1) / 64;
      return s + box(gx - q / 2, gy - q / 2, q, q, 4.4, '#ece6d8', z + h - 4.4);
    };

    // Palmeta (akroterion, antefiks): wachlarz liści nad punktem p.
    const palmette = (p, k, c) => at(p, `<g transform="scale(${k})"><path d="M0,0 C-1.6,-2.6 -5.6,-3.4 -6,-7.6 C-3.4,-7.2 -1.9,-5.8 -1,-4.4 C-2.1,-7.4 -1.7,-10.6 0,-12.8 C1.7,-10.6 2.1,-7.4 1,-4.4 C1.9,-5.8 3.4,-7.2 6,-7.6 C5.6,-3.4 1.6,-2.6 0,0 Z" fill="${c}" stroke="${shade(c, -0.4)}" stroke-width=".55"/><path d="M0,-1.5 V-10" stroke="${shade(c, -0.3)}" stroke-width=".5"/></g>`);

    // Lew siedzący z brązu (jak lew z Cheronei), zwrócony ku przybyszom; p = środek podstawy.
    const lion = (p, k = 1) => at(p, `<g transform="scale(${k})">`
      + '<path d="M-11,-1.2 C-15.6,-1.4 -17,-6.4 -14.6,-9.6" fill="none" stroke="#6e4a1c" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="-14.4" cy="-10.2" rx="1.5" ry="2" fill="#5e3f17"/>'
      + '<path d="M2.6,-12.6 L2.8,0 L5.8,0 L5.8,-11.8 Z" fill="#7c5a24"/>'
      + '<path d="M-12.4,0 C-13.6,-5 -12.6,-10.4 -8.6,-12.6 C-5,-14.6 0,-14.4 3.6,-12.8 L6,-2 L5,0 Z" fill="url(#clsPalBrz)"/>'
      + '<path d="M-10.4,-1.4 C-11.2,-5.2 -9.8,-9.4 -5.8,-10.8 C-7.6,-8 -8,-4.6 -7.2,-1.4 Z" fill="#e6c27a" opacity=".55"/>'
      + '<path d="M-13,0 L-3.4,0 L-4,-2.6 L-12.2,-2.6 Z" fill="#7c5a24"/>'
      + '<path d="M6,-11.6 L6.4,0 L9.8,0 L9.4,-11.6 Z" fill="#c99a45"/><path d="M8.4,-11 L8.8,-.4" stroke="#ecc77d" stroke-width=".9"/>'
      + '<path d="M5.6,0 H10.6 V-1.7 H5.6 Z" fill="#9a6a2a"/>'
      + '<path d="M0.6,-11.4 C-1.6,-15.6 -.6,-21.6 2.6,-24.6 L2,-26.6 L4.8,-26 C6.4,-28 9.6,-28.6 12,-27.4 L14.4,-28.4 L14.4,-25.8 C16.4,-23.8 16.6,-20.6 15.6,-17.6 L17,-15.8 L14.4,-15.4 C12.8,-12.6 9.8,-10.6 6.6,-10.2 L5.6,-8.6 L4.2,-10.4 C2.8,-10.4 1.6,-10.8 .6,-11.4 Z" fill="#8a6125"/>'
      + '<path d="M4.4,-12 C3,-16 4.2,-21.4 8,-23.6 C6.4,-20.4 6.4,-16.4 7.6,-12.4 Z" fill="#b98a3c" opacity=".8"/>'
      + '<path d="M10.2,-23.8 C12.8,-25 15.8,-23.8 17.4,-21.4 L18.4,-18.4 C17,-17 14.2,-16.6 11.8,-17.2 C10.4,-18.8 9.8,-21.4 10.2,-23.8 Z" fill="url(#clsPalBrz)"/>'
      + '<path d="M15.4,-20.4 L18.2,-19.6" stroke="#5e3f17" stroke-width=".7"/><circle cx="13.6" cy="-21.6" r=".75" fill="#3a2610"/><path d="M14.6,-17.6 L17.6,-17.9" stroke="#5e3f17" stroke-width=".6"/>'
      + '</g>');

    // Trójnóg z brązową misą i ogniem; p = środek podstawy na ziemi.
    const brazier = (p) => {
      const [x, y] = p;
      let s = A.shadow([x - 6, y + 1], 13, 4.2);
      s += `<circle cx="${n1(x)}" cy="${n1(y - 33)}" r="24" fill="url(#clsPalFire)"/>`;
      // malowany trójnóg z brązu (img/bla-brazier); ogień i dym zostają wektorem (animacje)
      const tri = A.blaSprite?.('brazier', [x, y + 1.5], 31);
      if (tri) return s + tri + `<ellipse cx="${n1(x)}" cy="${n1(y - 26.6)}" rx="8.6" ry="2.2" fill="#f08a2e" class="glow"/>` + A.fire([x - 3, y - 27], 1.05) + A.fire([x + 3.4, y - 27], 0.9) + A.fire([x, y - 27.5], 1.5) + A.smoke([x + 1, y - 50]);
      s += seg([x - 8.5, y + 0.6], [x - 3.6, y - 23], '#5e3f17', 1.8) + seg([x + 8.5, y + 0.6], [x + 3.6, y - 23], '#8a6125', 1.8) + seg([x + 0.8, y + 3], [x + 0.4, y - 22], '#74511d', 1.8);
      s += `<ellipse cx="${n1(x)}" cy="${n1(y - 10)}" rx="5.4" ry="1.8" fill="none" stroke="#8a6125" stroke-width="1.1"/>`;
      s += `<circle cx="${n1(x - 8.7)}" cy="${n1(y + 0.6)}" r="1.5" fill="#6e4a1c"/><circle cx="${n1(x + 8.7)}" cy="${n1(y + 0.6)}" r="1.5" fill="#8a6125"/><circle cx="${n1(x + 0.8)}" cy="${n1(y + 3)}" r="1.5" fill="#74511d"/>`;
      s += `<path d="M${n1(x - 11.5)},${n1(y - 27)} C${n1(x - 10)},${n1(y - 19)} ${n1(x + 10)},${n1(y - 19)} ${n1(x + 11.5)},${n1(y - 27)} Z" fill="url(#clsPalBrz)" stroke="#5e3f17" stroke-width=".6"/>`;
      s += `<ellipse cx="${n1(x)}" cy="${n1(y - 27)}" rx="11.5" ry="3.3" fill="#7a2a0e" stroke="#e6bf6e" stroke-width="1"/>`;
      s += `<ellipse cx="${n1(x)}" cy="${n1(y - 27.3)}" rx="8.6" ry="2.2" fill="#f08a2e" class="glow"/>`;
      return s + A.fire([x - 3, y - 27], 1.05) + A.fire([x + 3.4, y - 27], 0.9) + A.fire([x, y - 27.5], 1.5) + A.smoke([x + 1, y - 50]);
    };

    // Krater z brązu na cokole balustrady.
    const urn = (p) => at(p, '<path d="M-1.7,0 H1.7 L1.1,-1.7 C3.9,-2.6 4.8,-5.2 4.5,-7.6 H-4.5 C-4.8,-5.2 -3.9,-2.6 -1.1,-1.7 Z" fill="url(#clsPalBrz)" stroke="#5e3f17" stroke-width=".45"/>'
      + '<ellipse cx="0" cy="-7.6" rx="4.8" ry="1.4" fill="#6e4a1c" stroke="#e6c27a" stroke-width=".55"/><path d="M-4.4,-6.4 C-6.2,-6.6 -6.4,-4.2 -4.2,-4 M4.4,-6.4 C6.2,-6.6 6.4,-4.2 4.2,-4" fill="none" stroke="#8a6125" stroke-width=".8"/>');

    // Okno piętra (rysunek na ścianie): obramienie, ciemny otwór z kratą, parapet i daszek.
    const win = (w, h, lit) => {
      const fr = lit ? '#f1ebdf' : '#d6ccb6';
      return `<path d="M-2.8,${-h - 1.6} H${w + 2.8} L${w + 1.4},${-h - 4.4} H-1.4 Z" fill="${fr}"/>`
        + `<rect x="-1.5" y="${-h - 1.6}" width="${w + 3}" height="${h + 1.6}" fill="${fr}"/>`
        + `<rect x="0" y="${-h}" width="${w}" height="${h}" fill="#2b1d12"/>`
        + `<rect x="0" y="${-h}" width="${w}" height="${n1(h * 0.35)}" fill="rgba(0,0,0,.25)"/>`
        + `<path d="M${n1(w / 2)},${-h} V0 M0,${n1(-h * 0.56)} H${w}" stroke="#7a5230" stroke-width=".9"/>`
        + `<rect x="-2.6" y="0" width="${w + 5.2}" height="1.7" fill="${fr}"/>`;
    };
    // Pilaster joński na ścianie: trzon z bazą i kapitelem z wolutami (rysunek na ścianie, h w px).
    const pil = (h, lit) => {
      // malowany pilaster: płaski trzon z kanelurami i kapitel joński (img/bla-shaftI, capI); w cieniu przyciemniony
      const ps = A.blaRect?.('shaftI', -2.1, -h + 2.2, 4.2, h - 2.2);
      if (ps) return ps + A.blaRect('capI', -3.6, -h, 7.2, 3.4) + (lit ? '' : `<rect x="-3.6" y="${-h}" width="7.2" height="${h}" fill="rgba(36,22,8,.16)"/>`);
      const c = lit ? '#f3eee3' : '#d8cfba';
      const d = lit ? 'rgba(110,90,60,.35)' : 'rgba(60,45,25,.35)';
      return `<rect x="-1.9" y="${-h}" width="3.8" height="${h}" fill="${c}"/><path d="M1.9,${-h + 3} V-1.6" stroke="${d}" stroke-width=".7"/>`
        + `<rect x="-2.8" y="-1.8" width="5.6" height="1.8" fill="${c}"/><rect x="-3.4" y="${-h}" width="6.8" height="1.4" fill="${c}"/>`
        + `<circle cx="-2.5" cy="${-h + 2.6}" r="1.25" fill="${c}" stroke="${d}" stroke-width=".5"/><circle cx="2.5" cy="${-h + 2.6}" r="1.25" fill="${c}" stroke="${d}" stroke-width=".5"/>`;
    };

    // ---------- wymiary ----------
    const PH = 20; // akropol
    const CB = PH + 9; // stylobat
    const CH = 84; // kolumna
    const CT = CB + CH;
    const ZF = CT + 9; // fryz
    const ZC = ZF + 10; // gzyms
    const ZT = ZC + 4; // taras na dachu portyku
    const UX0 = 0.85; // piętro: sala tronowa, cofnięta od krawędzi tarasu
    const UX1 = 3.5;
    const UY0 = 1.15;
    const UY1 = 4.85;
    const UZ = ZT + 34; // wieniec ścian piętra
    const ZR = UZ + 7; // okap dachu piętra
    const RH = 22; // wysokość szczytu
    const COLS_Y = [0.75, 1.6, 2.45, 3.55, 4.4, 5.25]; // front (x = 4.0), środkowe przęsło szersze
    const COLS_X = [4.0, 3.12, 2.24, 1.36, 0.48]; // bok (y = 5.25)
    const FX = 4.0;
    const SY = 5.25;
    const RC = 6.3; // promień kolumny w px

    const pieces = [];

    // ---------- teren: cienie, posadzka dziedzińca, poświata ognia ----------
    let g = defs('Fire');
    g += A.shadowBox(x0 + 0.06, y0 + 0.33, 4.36, 5.34, 150, 0.17);
    g += A.shadowBox(x0, y0, 4.85, 6, PH, 0.22);
    g += A.shadowBox(x0 + 4.85, y0 + 0.2, 1.05, 5.6, 10, 0.16);
    // wielkie płyty dziedzińca i pas z ciemnego kamienia wzdłuż stóp schodów
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 6; j++) {
        const gx = 5.95 + i * 0.5;
        const gy = 0.1 + j * 0.966;
        g += poly([P(gx + 0.02, gy + 0.03), P(gx + 0.48, gy + 0.03), P(gx + 0.48, gy + 0.94), P(gx + 0.02, gy + 0.94)], (i + j) % 2 ? '#d8ccb1' : '#cfc2a5');
      }
    }
    g += poly([P(5.85, 0.15), P(5.97, 0.15), P(5.97, 5.85), P(5.85, 5.85)], '#9d8f75');
    // purpurowy chodnik ciągnie się przez dziedziniec — na nim klęczą proszący
    // malowany chodnik z wełny z meandrem (kafel img/bla-tCarpet) położony w rzucie pola, wzdłuż osi x
    const carpet = A.blaBand?.('tCarpet', 0, 0, 1.15 * U, 0.9 * U);
    if (carpet) { const [cx, cy] = P(5.85, 2.55); g += `<g transform="matrix(.894,.447,-.894,.447,${n1(cx)},${n1(cy)})">${carpet}</g>`; }
    else {
    g += poly([P(5.85, 2.55), P(7, 2.55), P(7, 3.45), P(5.85, 3.45)], shade(CRIMSON, 0.04));
    g += poly([P(5.85, 2.62), P(7, 2.62), P(7, 2.66), P(5.85, 2.66)], GOLD) + poly([P(5.85, 3.34), P(7, 3.34), P(7, 3.38), P(5.85, 3.38)], GOLD);
    }
    for (const [gx, gy] of [[5.93, 0.2], [5.93, 5.8]]) {
      const [x, y] = P(gx, gy);
      g += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="34" ry="15" fill="url(#clsPalFire)" opacity=".7"/>`;
    }
    pieces.push({ ground: true, s: g });

    // ---------- akropol, schody, hala ----------
    let s = defs('Col', 'Brz', 'Roof');
    // mur oporowy z cokołem i gzymsem
    s += boxM(-0.05, -0.05, 4.95, 6.1, 5, DARK, 0, 'stone');
    s += boxM(0, 0, 4.85, 6, PH - 8, WALL, 5, 'stone');
    // malowany mur poligonalny akropolu (kafel img/bla-tPoly), lewe lico w cieniu
    s += A.blaWalls?.('tPoly', x0, y0, 4.85, 6, PH - 8, 5, { tile: 44, shade: 0.24 }) || '';
    // boniowanie i pilastry muru od strony widza
    s += seg(P(0, 6, 9), P(4.85, 6, 9), 'rgba(60,40,18,.28)', 0.8) + seg(P(0, 6, 13), P(4.85, 6, 13), 'rgba(60,40,18,.28)', 0.8);
    s += seg(P(0, 6, 9.6), P(4.85, 6, 9.6), 'rgba(255,240,210,.12)', 0.6) + seg(P(0, 6, 13.6), P(4.85, 6, 13.6), 'rgba(255,240,210,.12)', 0.6);
    for (const t of [0.55, 1.75, 2.95, 4.15]) s += box(t, 6, 0.16, 0.07, PH - 8, WALL, 5);
    s += box(-0.04, -0.04, 4.93, 6.08, 3, '#c9bb9c', PH - 3);
    s += poly(topQ(0, 0, 4.85, 6, PH), 'url(#paveT)');
    // cień hali na tarasie po lewej stronie
    s += poly([P(0, 5.65, PH), P(4.42, 5.65, PH), P(4.1, 6, PH), P(0, 6, PH)], 'rgba(40,28,12,.2)');

    // policzek schodów z prawej (z tyłu), schody, chodnik purpurowy
    const cheek = (ya, yb) => {
      const z1 = PH + 3;
      const z2 = 6;
      return poly([P(4.85, ya, z1), P(5.9, ya, z2), P(5.9, yb, z2), P(4.85, yb, z1)], shade(LIME, 0.06))
        + poly([P(4.85, yb, 0), P(5.9, yb, 0), P(5.9, yb, z2), P(4.85, yb, z1)], shade(LIME, -0.26))
        + poly(fR(5.9, ya, yb, 0, z2), shade(LIME, -0.1))
        + poly([P(4.85, yb, 0), P(5.9, yb, 0), P(5.9, yb, z2), P(4.85, yb, z1)], 'url(#stoneL)');
    };
    s += cheek(0.2, 0.5);
    const N = 7;
    s += A.stairs(x0 + 4.85, y0 + 0.5, 1.0, 5.0, N, PH, '#d6cab0', 'x');
    for (let i = 0; i < N; i++) {
      const xa = 4.85 + i / N;
      const xb = xa + 1 / N;
      const hz = PH - (i * PH) / N;
      const hn = PH - ((i + 1) * PH) / N;
      s += poly(topQ(xa, 2.55, xb, 3.45, hz), shade(CRIMSON, 0.08)) + poly(fR(xb, 2.55, 3.45, hn, hz), shade(CRIMSON, -0.12));
      s += seg(P(xa, 2.62, hz), P(xb, 2.62, hz), GOLD, 0.6) + seg(P(xa, 3.38, hz), P(xb, 3.38, hz), GOLD, 0.6);
    }
    s += cheek(5.5, 5.8);

    // stopnie krepidomy
    // stopnie krepidomy z fakturą kamienia (malowany materiał, jak mury)
    s += boxM(0.06, 0.33, 4.36, 5.34, 3, '#d3c7ab', PH, 'stone');
    s += boxM(0.16, 0.43, 4.16, 5.14, 3, '#dcd1b8', PH + 3, 'stone');
    s += boxM(0.26, 0.53, 3.96, 4.94, 3, '#e4dbc6', PH + 6, 'stone');
    // chodnik przez taras i stopnie aż do drzwi
    s += poly(topQ(4.42, 2.55, 4.85, 3.45, PH), shade(CRIMSON, 0.08));
    for (const [xa, xb, z] of [[4.32, 4.42, PH + 3], [4.22, 4.32, PH + 6], [3.45, 4.22, PH + 9]]) {
      s += poly(topQ(xa, 2.55, xb, 3.45, z), shade(CRIMSON, 0.08)) + poly(fR(xb, 2.55, 3.45, z - 3, z), shade(CRIMSON, -0.12));
    }

    // naos: ciemne ściany w cieniu portyku, spiżowe drzwi, tarcze na boku
    const NX0 = 0.95;
    const NX1 = 3.45;
    const NY0 = 1.25;
    const NY1 = 4.7;
    s += box(NX0, NY0, NX1 - NX0, NY1 - NY0, CH, '#c4b9a1', CB);
    // ciosy z porosu na ścianach naosu (kafel img/bla-tAshlar), w cieniu portyku
    s += A.blaWalls?.('tAshlar', x0 + NX0, y0 + NY0, NX1 - NX0, NY1 - NY0, CH, CB, { tile: 30, shade: 0.3, lit: 0.12 }) || '';
    s += poly(fR(NX1, NY0, NY1, CB, CT), 'url(#stoneR)') + poly(fL(NY1, NX0, NX1, CB, CT), 'url(#stoneL)');
    s += poly(fR(NX1, NY0, NY1, CB + 52, CT), 'rgba(40,28,12,.18)') + poly(fL(NY1, NX0, NX1, CB + 40, CT), 'rgba(40,28,12,.2)');
    // drzwi (wysokie, dwuskrzydłe, z brązu) w osi środkowego przęsła
    const DY = 2.72;
    const DW = 0.86;
    s += onR(NX1, DY + DW / 2 + 0.12, CB, (() => {
      const w = (DW + 0.24) * U;
      const wi = DW * U;
      const o = 0.12 * U;
      // malowane spiżowe wrota w kamiennej ramie (img/bla-doorBronze)
      const img = A.blaRect?.('doorBronze', -3, -72, w + 6, 72);
      if (img) return img;
      let d = `<rect x="0" y="-66" width="${n1(w)}" height="66" fill="#e2d9c4"/><rect x="-2" y="-71" width="${n1(w + 4)}" height="5.5" fill="#ece5d6"/>`;
      d += `<rect x="${n1(o)}" y="-60" width="${n1(wi)}" height="60" fill="#2a1a0e"/>`;
      for (const k of [0, 1]) {
        const xL = o + k * (wi / 2) + 0.8;
        const ww = wi / 2 - 1.6;
        d += `<rect x="${n1(xL)}" y="-58.6" width="${n1(ww)}" height="58.6" fill="url(#clsPalBrz)"/>`;
        for (const zz of [-52, -36, -20]) d += `<rect x="${n1(xL + 1.6)}" y="${zz}" width="${n1(ww - 3.2)}" height="12" fill="none" stroke="#6e4a1c" stroke-width=".8"/>`;
        d += `<circle cx="${n1(xL + (k ? 2.6 : ww - 2.6))}" cy="-30" r="1.9" fill="none" stroke="#5e3f17" stroke-width="1"/>`;
      }
      return d;
    })());
    // tarcze zdobyczne na ścianie bocznej naosu
    for (const t of [1.25, 2.13, 3.01]) {
      s += onL(NY1, t - 0.44, CB + 50, shield(0.44 * U, 0, 8, 1.5, `<ellipse cx="${n1(0.44 * U)}" cy="0" rx="8" ry="8" fill="url(#clsPalBrz)" stroke="#6e4a1c" stroke-width=".8"/><path d="M${n1(0.44 * U - 3.2)},4 L${n1(0.44 * U)},-4.2 L${n1(0.44 * U + 3.2)},4" fill="none" stroke="${CRIMSON}" stroke-width="1.6" stroke-linejoin="round"/>`));
    }

    // półcień pod stropem portyków (posadzka między naosem a kolumnami)
    s += poly(topQ(NX1, NY0 - 0.6, 4.22, 5.47, CB), 'rgba(40,28,12,.13)') + poly(topQ(NX0 - 0.6, NY1, NX1, 5.47, CB), 'rgba(40,28,12,.16)');
    // kolumny frontu i boku z sztandarami między nimi (od tyłu do przodu)
    const items = [];
    for (const gy of COLS_Y) items.push({ d: FX + gy, s: doric(FX, gy, CB, CH, RC) });
    for (const gx of COLS_X.slice(1)) items.push({ d: gx + SY, s: doric(gx, SY, CB, CH, RC) });
    const banner = (X, ya, yb, zt, len) => {
      const w = (yb - ya) * U;
      // malowany sztandar z wełny z lambdą na złoconym drążku (img/bla-banner)
      const img = A.blaRect?.('banner', -2.4, -3, w + 4.8, len - 2);
      if (img) return onR(X, yb, zt, img);
      const b = `<rect x="-1.6" y="-1.6" width="${n1(w + 3.2)}" height="2.4" rx="1" fill="${GOLD}"/>`
        + `<path d="M0,0 H${n1(w)} V${len - 7} L${n1(w / 2)},${len} L0,${len - 7} Z" fill="${CRIMSON}"/>`
        // malowane płótno (akm-canvas z art.js: splot i szwy) na purpurze; bez obrazu wzór nie istnieje i nic nie rysuje
        + `<path d="M0,0 H${n1(w)} V${len - 7} L${n1(w / 2)},${len} L0,${len - 7} Z" fill="url(#akm-canvas)" opacity=".9"/>`
        + `<path d="M0,0 H${n1(w * 0.3)} V${len - 4.6} L0,${len - 7} Z" fill="rgba(40,8,6,.28)"/>`
        + `<path d="M1.6,2 H${n1(w - 1.6)} V${len - 8} L${n1(w / 2)},${len - 2.6} L1.6,${len - 8} Z" fill="none" stroke="${GOLD}" stroke-width=".8"/>`
        + `<path d="M${n1(w * 0.24)},${n1(len * 0.36)} L${n1(w / 2)},${n1(len * 0.16)} L${n1(w * 0.76)},${n1(len * 0.36)}" fill="none" stroke="${GOLD}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
        + `<circle cx="${n1(w / 2)}" cy="${len + 1.4}" r="1.3" fill="${GOLD}"/>`;
      return onR(X, yb, zt, b);
    };
    for (const [ya, yb] of [[0.98, 1.37], [1.83, 2.22], [3.78, 4.17], [4.63, 5.02]]) items.push({ d: FX + (ya + yb) / 2, s: banner(FX, ya, yb, CT - 1, 62) });
    s += items.sort((a, b) => a.d - b.d).map((o) => o.s).join('');

    // belkowanie: architraw z tarczami, fryz z tryglifami, gzyms z cieniem
    const EX0 = 0.3;
    const EX1 = 4.18;
    const EY0 = 0.57;
    const EY1 = 5.43;
    s += boxM(EX0, EY0, EX1 - EX0, EY1 - EY0, 9, MARBLE, CT, 'stone');
    s += seg(P(EX1, EY0, CT + 7.6), P(EX1, EY1, CT + 7.6), 'rgba(120,95,60,.5)', 0.7) + seg(P(EX0, EY1, CT + 7.6), P(EX1, EY1, CT + 7.6), 'rgba(90,70,40,.5)', 0.7);
    s += box(EX0, EY0, EX1 - EX0, EY1 - EY0, 10, '#e4dccb', ZF);
    // malowany fryz dorycki (tryglify, metopy z tarczami lambdy) i gzyms z kostkami; bez kafli wektor niżej
    const frieze = A.blaHas?.('tDoric');
    if (frieze) {
      s += onR(EX1, EY1, ZF, A.blaBand('tDoric', 0, -10, (EY1 - EY0) * U, 10)) + onL(EY1, EX0, ZF, A.blaBand('tDoric', 0, -10, (EX1 - EX0) * U, 10, { dark: 0.14 }));
    }
    const TW = 0.12;
    const trig = frieze ? [] : [EY0 + TW / 2];
    for (let i = 0; i < (frieze ? 0 : COLS_Y.length); i++) {
      if (i > 0) trig.push((COLS_Y[i - 1] + COLS_Y[i]) / 2);
      if (i > 0 && i < COLS_Y.length - 1) trig.push(COLS_Y[i]);
    }
    if (!frieze) trig.push(EY1 - TW / 2);
    for (const c of trig) {
      s += poly(fR(EX1, c - TW / 2, c + TW / 2, ZF, ZF + 10), '#59606a');
      s += seg(P(EX1, c - TW / 6, ZF + 1), P(EX1, c - TW / 6, ZF + 9), '#3c424b', 0.7) + seg(P(EX1, c + TW / 6, ZF + 1), P(EX1, c + TW / 6, ZF + 9), '#3c424b', 0.7);
      s += poly(fR(EX1, c - TW / 2, c + TW / 2, ZF - 1.6, ZF - 0.4), '#7c8088');
    }
    const trigX = frieze ? [] : [EX1 - TW / 2];
    for (let i = 0; i < (frieze ? 0 : COLS_X.length); i++) {
      if (i > 0) trigX.push((COLS_X[i - 1] + COLS_X[i]) / 2);
      if (i > 0 && i < COLS_X.length - 1) trigX.push(COLS_X[i]);
    }
    if (!frieze) trigX.push(EX0 + TW / 2);
    for (const c of trigX) {
      s += poly(fL(EY1, c - TW / 2, c + TW / 2, ZF, ZF + 10), '#474d55');
      s += seg(P(c - TW / 6, EY1, ZF + 1), P(c - TW / 6, EY1, ZF + 9), '#30353c', 0.7) + seg(P(c + TW / 6, EY1, ZF + 1), P(c + TW / 6, EY1, ZF + 9), '#30353c', 0.7);
      s += poly(fL(EY1, c - TW / 2, c + TW / 2, ZF - 1.6, ZF - 0.4), '#6a6e76');
    }
    // tarcze z brązu na architrawie boku; g-antyk-budowle: przy malowanym fryzie (tarcze w metopach) bez nich —
    // nad kapitelami czytały się jak złote kule
    for (const gx of frieze ? [] : COLS_X) {
      const [x, y] = P(gx, EY1, CT + 4.2);
      s += shield(x, y, 3.5, 0, `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="3.4" ry="3.6" fill="url(#clsPalBrz)" stroke="#6e4a1c" stroke-width=".5"/>`);
    }
    s += box(EX0 - 0.07, EY0 - 0.07, EX1 - EX0 + 0.14, EY1 - EY0 + 0.14, 4, '#efe9dc', ZC);
    s += onR(EX1 + 0.07, EY1 + 0.07, ZC, A.blaBand?.('tCornice', 0, -4, (EY1 - EY0 + 0.14) * U, 4) || '') + onL(EY1 + 0.07, EX0 - 0.07, ZC, A.blaBand?.('tCornice', 0, -4, (EX1 - EX0 + 0.14) * U, 4, { dark: 0.16 }) || '');
    s += poly(fR(EX1, EY0, EY1, ZC - 2.5, ZC), 'rgba(40,28,12,.22)') + poly(fL(EY1, EX0, EX1, ZC - 2.5, ZC), 'rgba(40,28,12,.25)');

    // ---------- taras na dachu portyku: posadzka i balustrada ----------
    const XB = EX0 - 0.07; // krawędzie tarasu
    const XE = EX1 + 0.07;
    const YA = EY0 - 0.07;
    const YE = EY1 + 0.07;
    s += poly(topQ(XB, YA, XE, YE, ZT), '#e3dbca') + poly(topQ(XB, YA, XE, YE, ZT), 'url(#paveT)');
    // balustrada: dolny pręt, tralki, poręcz; wzdłuż y na krawędzi x = X albo wzdłuż x na krawędzi y = Y
    const balX = (X, ya, yb) => {
      // malowana balustrada z porosu (kafel img/bla-tBalus) na licu, z wierzchem poręczy jako bryłą
      const pb = A.blaBand?.('tBalus', 0, -8.8, (yb - ya) * U, 8.8);
      if (pb) return onR(X - 0.035, yb, ZT, pb) + box(X - 0.08, ya, 0.09, yb - ya, 1.2, '#e8dcc2', ZT + 7.6);
      let b = box(X - 0.07, ya, 0.07, yb - ya, 1.8, '#d6cdb8', ZT);
      for (let t = ya + 0.08; t < yb - 0.03; t += 0.12) b += seg(P(X - 0.035, t, ZT + 1.8), P(X - 0.035, t, ZT + 7), '#ece6d8', 1.6) + seg(P(X - 0.035, t - 0.025, ZT + 2), P(X - 0.035, t - 0.025, ZT + 6.8), 'rgba(110,90,60,.4)', 0.5);
      return b + box(X - 0.08, ya, 0.09, yb - ya, 1.8, '#f2ece1', ZT + 7);
    };
    const balY = (Y, xa, xb) => {
      const pb = A.blaBand?.('tBalus', 0, -8.8, (xb - xa) * U, 8.8, { dark: 0.16 });
      if (pb) return onL(Y - 0.035, xa, ZT, pb) + box(xa, Y - 0.08, xb - xa, 0.09, 1.2, '#e4d8bd', ZT + 7.6);
      let b = box(xa, Y - 0.07, xb - xa, 0.07, 1.8, '#d6cdb8', ZT);
      for (let t = xa + 0.08; t < xb - 0.03; t += 0.12) b += seg(P(t, Y - 0.035, ZT + 1.8), P(t, Y - 0.035, ZT + 7), '#d9d1bf', 1.6) + seg(P(t + 0.025, Y - 0.035, ZT + 2), P(t + 0.025, Y - 0.035, ZT + 6.8), 'rgba(60,45,25,.35)', 0.5);
      return b + box(xa, Y - 0.08, xb - xa, 0.09, 1.8, '#ede6d8', ZT + 7);
    };
    const post = (gx, gy) => box(gx - 0.08, gy - 0.08, 0.16, 0.16, 11, '#e9e2d3', ZT) + box(gx - 0.1, gy - 0.1, 0.2, 0.2, 1.6, '#f3eee4', ZT + 11);
    // tylne krawędzie (prawie całe za piętrem)
    s += balY(YA + 0.07, XB, XE) + balX(XB + 0.07, YA, YE);
    s += post(XB + 0.04, YA + 0.04);
    // cień piętra na tarasie (słońce z prawej u góry)
    s += poly([P(UX0, UY1, ZT), P(UX1, UY1, ZT), P(UX1 - 0.32, UY1 + 0.38, ZT), P(UX0 - 0.32, UY1 + 0.38, ZT)], 'rgba(40,28,12,.17)');
    s += poly([P(UX0 - 0.32, UY0 + 0.32, ZT), P(UX0, UY0, ZT), P(UX0, UY1, ZT), P(UX0 - 0.32, UY1 + 0.32, ZT)], 'rgba(40,28,12,.12)');

    // ---------- piętro: sala tronowa z pilastrami i oknami ----------
    const UW = UX1 - UX0;
    const UD = UY1 - UY0;
    s += boxM(UX0, UY0, UW, UD, UZ - ZT, '#e2d6bd', ZT, 'stone');
    s += A.blaWalls?.('tAshlar', x0 + UX0, y0 + UY0, UW, UD, UZ - ZT, ZT, { tile: 26, shade: 0.2 }) || '';
    s += poly(fR(UX1, UY0, UY1, UZ - 6, UZ), 'rgba(40,28,12,.12)') + poly(fL(UY1, UX0, UX1, UZ - 6, UZ), 'rgba(40,28,12,.14)');
    // ściana frontowa (x = UX1): pięć przęseł, w środkowym purpurowa zasłona za tronem
    const BY = [UY0, UY0 + UD * 0.2, UY0 + UD * 0.4, UY0 + UD * 0.6, UY0 + UD * 0.8, UY1];
    // Malowane okna: wąskie, wysoko osadzone otwory z okiennicami (img/bla-winShut), w wolnych przęsłach tarcze.
    const akWin = A.blaHas?.('winShut');
    for (let i = 0; i < 5; i++) {
      const yc = (BY[i] + BY[i + 1]) / 2;
      if (i === 2) continue;
      const w = 9;
      if (!akWin) s += onR(UX1, yc + w / 2 / U, ZT + 9, win(w, 16, true));
      else if (i === 0 || i === 4) s += onR(UX1, yc + 5.5 / U, ZT + 7, A.blaRect('winShut', 0, -20, 11, 20));
      else s += onR(UX1, yc, ZT + 19, shield(0, 0, 6.4, 1.4, ''));
    }
    {
      // zasłona honorowa: purpura z obwódką i złotą lambdą, zawieszona na drążku
      const ya = 2.66;
      const yb = 3.34;
      const w = (yb - ya) * U;
      s += onR(UX1, yb, UZ - 3, `<rect x="-1" y="0" width="${n1(w + 2)}" height="1.6" fill="#8a6125"/>`
        + `<path d="M0,1.6 H${n1(w)} V30 Q${n1(w * 0.75)},31.6 ${n1(w / 2)},30 Q${n1(w * 0.25)},31.6 0,30 Z" fill="${CRIMSON}"/>`
        + `<path d="M${n1(w * 0.2)},1.6 V30.6 M${n1(w * 0.45)},1.6 V30.6 M${n1(w * 0.72)},1.6 V30.6" stroke="rgba(40,8,6,.3)" stroke-width="1.2"/>`
        + `<path d="M1.6,3 H${n1(w - 1.6)} V28.6 H1.6 Z" fill="none" stroke="${GOLD}" stroke-width=".8"/>`
        + `<path d="M${n1(w / 2 - 4.6)},18 L${n1(w / 2)},7.4 L${n1(w / 2 + 4.6)},18" fill="none" stroke="${GOLD}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>`);
    }
    for (const y of BY) s += onR(UX1, y, ZT, pil(UZ - ZT, true));
    // ściana boczna (y = UY1): cztery przęsła z oknami
    const BX = [UX0, UX0 + UW * 0.25, UX0 + UW * 0.5, UX0 + UW * 0.75, UX1];
    for (let i = 0; i < 4; i++) {
      const xc = (BX[i] + BX[i + 1]) / 2;
      const w = 9;
      if (!akWin) s += onL(UY1, xc - w / 2 / U, ZT + 9, win(w, 16, false));
      else if (i === 1 || i === 2) s += onL(UY1, xc - 5.5 / U, ZT + 7, A.blaRect('winShut', 0, -20, 11, 20) + '<rect x="0" y="-20" width="11" height="20" fill="rgba(36,22,8,.16)"/>');
      else s += onL(UY1, xc, ZT + 19, shield(0, 0, 6.4, 1.4, ''));
    }
    for (const x of BX) s += onL(UY1, x, ZT, pil(UZ - ZT, false));
    // belkowanie jońskie piętra: architraw z fasciami, gzyms z ząbkami
    s += box(UX0 - 0.03, UY0 - 0.03, UW + 0.06, UD + 0.06, 4, MARBLE, UZ);
    s += seg(P(UX1 + 0.03, UY0 - 0.03, UZ + 1.8), P(UX1 + 0.03, UY1 + 0.03, UZ + 1.8), 'rgba(120,95,60,.45)', 0.6) + seg(P(UX0 - 0.03, UY1 + 0.03, UZ + 1.8), P(UX1 + 0.03, UY1 + 0.03, UZ + 1.8), 'rgba(90,70,40,.45)', 0.6);
    const upBand = A.blaHas?.('tMeander');
    if (upBand) {
      s += onR(UX1 + 0.03, UY1 + 0.03, UZ, A.blaBand('tMeander', 0, -4, (UD + 0.06) * U, 4)) + onL(UY1 + 0.03, UX0 - 0.03, UZ, A.blaBand('tMeander', 0, -4, (UW + 0.06) * U, 4, { dark: 0.16 }));
    } else {
      for (let t = UY0 + 0.02; t < UY1 - 0.02; t += 0.1) s += poly(fR(UX1 + 0.05, t, t + 0.05, UZ + 4.4, UZ + 5.8), '#b3a891');
      for (let t = UX0 + 0.02; t < UX1 - 0.02; t += 0.1) s += poly(fL(UY1 + 0.05, t, t + 0.05, UZ + 4.4, UZ + 5.8), '#9f947d');
    }
    s += box(UX0 - 0.06, UY0 - 0.06, UW + 0.12, UD + 0.12, 3, '#efe9dc', UZ + 4);
    if (upBand) s += onR(UX1 + 0.06, UY1 + 0.06, UZ + 4, A.blaBand('tCornice', 0, -3, (UD + 0.12) * U, 3)) + onL(UY1 + 0.06, UX0 - 0.06, UZ + 4, A.blaBand('tCornice', 0, -3, (UW + 0.12) * U, 3, { dark: 0.16 }));
    s += poly(fR(UX1 + 0.06, UY0 - 0.06, UY1 + 0.06, UZ + 4, UZ + 5.4), 'rgba(40,28,12,.18)');

    // dach piętra z dachówką, szczyt z tympanonem, antefiksy i akroteria
    const RX0 = UX0 - 0.06;
    const RY0 = UY0 - 0.06;
    const RW = UW + 0.12;
    const RD = UD + 0.12;
    const O = 0.05;
    s += A.gableX(x0 + RX0, y0 + RY0, RW, RD, ZR, RH, ROOF, MARBLE, O);
    const ym = RY0 + RD / 2;
    const ya = RY0 - O;
    const yb = RY0 + RD + O;
    {
      const xa = RX0 - O;
      const xb = RX0 + RW + O;
      s += poly([P(xa, ym, ZR + RH), P(xb, ym, ZR + RH), P(xb, yb, ZR), P(xa, yb, ZR)], 'url(#clsPalRoof)');
      s += poly([P(xa, ya, ZR), P(xb, ya, ZR), P(xb, ym, ZR + RH), P(xa, ym, ZR + RH)], 'url(#clsPalRoof)');
      // rzędy kalypterów (dachówek krytych) od kalenicy do okapu
      for (let t = xa + 0.1; t < xb - 0.05; t += 0.17) {
        s += seg(P(t, ym, ZR + RH), P(t, yb, ZR), 'rgba(255,205,170,.2)', 1.3) + seg(P(t + 0.035, ym, ZR + RH), P(t + 0.035, yb, ZR), 'rgba(60,16,4,.3)', 0.7);
        s += seg(P(t, ym, ZR + RH), P(t, ya, ZR), 'rgba(255,215,180,.22)', 1.2) + seg(P(t + 0.035, ym, ZR + RH), P(t + 0.035, ya, ZR), 'rgba(70,20,6,.22)', 0.7);
      }
      // gąsiory na kalenicy
      s += seg(P(xa, ym, ZR + RH + 1), P(xb, ym, ZR + RH + 1), shade(ROOF, -0.25), 3.2) + seg(P(xa, ym, ZR + RH + 1.8), P(xb, ym, ZR + RH + 1.8), shade(ROOF, 0.12), 1.2);
      // antefiksy na okapie boku: stojące płytki z palmetą
      for (let t = RX0 + 0.14; t < RX0 + RW - 0.05; t += 0.27) {
        s += A.blaSprite?.('antefix', P(t, yb, ZR + 0.6), 6.6) || at(P(t, yb, ZR), '<path d="M-1.9,.6 L-1.9,-2 C-2.1,-4 -.9,-5.4 0,-6 C.9,-5.4 2.1,-4 1.9,-2 L1.9,.6 Z" fill="#e7dfcd" stroke="#9c8f74" stroke-width=".5"/><path d="M0,-.6 V-4.4 M-1,-1.2 L0,-3.2 L1,-1.2" fill="none" stroke="#b07a52" stroke-width=".45"/>');
      }
    }
    const XP = RX0 + RW + O;
    const apex = P(XP, ym, ZR + RH);
    // tympanon: malowana płaskorzeźba z porosu (Dioskurowie przy tarczy z lambdą, img/bla-tyPalace) na całym szczycie
    const tyL = (yb - ya) * U;
    const ty = A.blaShape?.('tyPalace', `M0,0 H${n1(tyL)} L${n1(tyL / 2)},${-RH} Z`);
    if (ty) s += onR(XP, yb, ZR, ty);
    else {
    s += poly([P(XP, ya + 0.22, ZR + 2.4), P(XP, yb - 0.22, ZR + 2.4), P(XP, ym, ZR + RH - 4)], '#7f8b93');
    s += poly([P(XP, ya, ZR), P(XP, ym, ZR + RH), P(XP, ym, ZR + RH - 4), P(XP, ya + 0.22, ZR + 2.4)], '#f2ede2');
    s += poly([P(XP, yb, ZR), P(XP, ym, ZR + RH), P(XP, ym, ZR + RH - 4), P(XP, yb - 0.22, ZR + 2.4)], '#e6dfcf');
    s += poly([P(XP, ya, ZR), P(XP, yb, ZR), P(XP, yb, ZR + 2.4), P(XP, ya, ZR + 2.4)], '#e9e3d5');
    {
      // w tympanonie: tarcza z lambdą, po bokach marmurowi hoplici (płaskorzeźba) i porzucone tarcze w narożach
      const rel = (dx, k, f) => `<g transform="translate(${dx},0) scale(${f * k},${k})">${figOnly(A.warrior({ palette: 'marble', shield: '#e9e3d6', tool: '<line x1=".3" y1="-12" x2=".3" y2="14" stroke="#e4ddcf" stroke-width="1.3"/>' }))}</g>`;
      s += onR(XP, ym, ZR + 2.4, shield(0, -7.4, 7, 1.7, `<ellipse cx="0" cy="-7.4" rx="7" ry="6.8" fill="url(#clsPalBrz)" stroke="#6e4a1c" stroke-width=".8"/><path d="M-3,-3.4 L0,-11.2 L3,-3.4" fill="none" stroke="${CRIMSON}" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/>`)
        + rel(15, 0.4, -1) + rel(-15, 0.4, 1) + rel(28, 0.28, -1) + rel(-28, 0.28, 1)
        + '<ellipse cx="42" cy="-1.6" rx="3.6" ry="1.6" fill="#ddd6c6"/><ellipse cx="-42" cy="-1.6" rx="3.6" ry="1.6" fill="#d6cfbf"/>');
    }
    }
    // akroteria: malowane palmety z terakoty (img/bla-acro*), bez obrazów złote wektorowe
    s += A.blaSprite?.('acro', [apex[0], apex[1] + 1.5], 15) || palmette(apex, 1.05, GOLD);
    s += A.blaSprite?.('acroB', P(XP, ya, ZR + 1), 11) || palmette(P(XP, ya, ZR), 0.7, GOLD);
    s += A.blaSprite?.('acroA', P(XP, yb, ZR + 1), 11) || palmette(P(XP, yb, ZR), 0.7, GOLD);

    // ---------- tron Króla na tarasie, przed zasłoną: podest, tron, podnóżek, baldachim ----------
    {
      const TX = UX1;
      s += box(TX, 2.6, 0.5, 0.8, 2.6, '#d9cfb9', ZT) + poly(topQ(TX + 0.03, 2.66, TX + 0.47, 3.34, ZT + 2.6), shade(CRIMSON, 0.06));
      s += poly(topQ(TX + 0.03, 2.7, TX + 0.47, 2.73, ZT + 2.62), GOLD) + poly(topQ(TX + 0.03, 3.27, TX + 0.47, 3.3, ZT + 2.62), GOLD);
      const zb = ZT + 2.6;
      // malowany tron z rzeźbionego drewna i brązu z purpurową poduszką i podnóżkiem (img/bla-throne); bez obrazu bryły
      const throne = A.blaSprite?.('throne', P(TX + 0.24, 3.04, zb), 31, { flip: true });
      if (throne) s += throne;
      else {
      s += box(TX + 0.05, 2.8, 0.06, 0.4, 22, '#b98a3c', zb); // oparcie
      s += at(P(TX + 0.08, 3.0, zb + 22), '<path d="M-5.6,0 C-5.6,-3 -2.6,-4.6 0,-6.6 C2.6,-4.6 5.6,-3 5.6,0 Z" fill="#d9b25d" stroke="#8a6125" stroke-width=".5"/><circle cx="0" cy="-2.6" r="1.3" fill="#8f1a17"/>');
      s += box(TX + 0.11, 2.8, 0.24, 0.05, 12, '#a87c35', zb); // dalsza poręcz
      s += box(TX + 0.11, 2.85, 0.24, 0.3, 7, '#c99a45', zb); // siedzisko
      s += box(TX + 0.12, 2.87, 0.22, 0.26, 2.2, CRIMSON, zb + 7) + poly(topQ(TX + 0.12, 2.87, TX + 0.34, 3.13, zb + 9.2), shade(CRIMSON, 0.12));
      s += box(TX + 0.11, 3.15, 0.24, 0.05, 12, '#c99a45', zb); // bliższa poręcz
      s += at(P(TX + 0.35, 3.175, zb + 12), '<circle r="1.6" fill="#e6c27a" stroke="#8a6125" stroke-width=".4"/>') + at(P(TX + 0.35, 2.825, zb + 12), '<circle r="1.5" fill="#c99a45" stroke="#8a6125" stroke-width=".4"/>');
      s += box(TX + 0.36, 2.9, 0.08, 0.2, 2.4, '#b98a3c', zb); // podnóżek
      }
      // baldachim: purpurowy daszek ze złotą frędzlą nad tronem
      const ZB = UZ - 4;
      const bx = TX + 0.26;
      s += poly([P(TX, 2.64, ZB + 2), P(bx, 2.64, ZB), P(bx, 3.36, ZB), P(TX, 3.36, ZB + 2)], shade(CRIMSON, 0.1));
      s += onR(bx, 3.36, ZB, (() => {
        const w = 0.72 * U;
        let v = `<path d="M0,0 H${n1(w)} V3.2`;
        for (let i = 6; i >= 1; i--) v += ` Q${n1((w * (i - 0.5)) / 6)},6.2 ${n1((w * (i - 1)) / 6)},3.2`;
        return `${v} Z" fill="${CRIMSON}"/><path d="M0,.8 H${n1(w)}" stroke="${GOLD}" stroke-width=".9"/>`;
      })());
      const ws = 0.26 * U;
      s += onL(3.36, TX, ZB + 2, `<path d="M0,0 L${n1(ws)},2 V5.2 Q${n1(ws / 2)},7.6 0,3.2 Z" fill="${shade(CRIMSON, -0.22)}"/><path d="M0,.8 L${n1(ws)},2.8" stroke="${shade(GOLD, -0.2)}" stroke-width=".8"/>`);
    }

    // ogród na tarasie: cyprysy w donicach w przednich narożach
    for (const [gx, gy] of [[3.93, 0.82], [3.52, 5.2], [1.05, 5.18]]) {
      const [x, y] = P(gx, gy, ZT);
      const cy = A.blaSprite?.('cypress', [x, y + 0.6], 33);
      if (cy) { s += `<ellipse cx="${n1(x - 2)}" cy="${n1(y + 0.6)}" rx="7" ry="2.6" fill="rgba(40,28,12,.22)"/>` + cy; continue; }
      s += `<ellipse cx="${n1(x - 2)}" cy="${n1(y + 0.6)}" rx="7" ry="2.6" fill="rgba(40,28,12,.22)"/>`
        + at([x, y], '<path d="M-4.2,-6.4 L-3.2,0 H3.2 L4.2,-6.4 Z" fill="#a8562f"/><path d="M.6,-6.4 L1.2,0 H3.2 L4.2,-6.4 Z" fill="#c26a3c"/><rect x="-4.8" y="-7.6" width="9.6" height="1.6" rx=".6" fill="#c47a4a"/>'
          + '<path d="M0,-30 C4.4,-24 4.6,-14 .6,-7.4 H-.6 C-4.6,-14 -4.4,-24 0,-30 Z" fill="#2c4b2e"/><path d="M0,-30 C-4.4,-24 -4.6,-14 -.8,-7.6 C-1.8,-15 -1.6,-23 0,-30 Z" fill="#3e6a40"/>');
    }

    // przednie krawędzie tarasu: balustrada i cokoły z kraterami
    s += balX(XE, YA + 0.08, YE - 0.08) + balY(YE, XB + 0.08, XE - 0.08);
    for (const [gx, gy] of [[XE - 0.04, YA + 0.04], [XB + 0.04, YE - 0.04], [XE - 0.04, YE - 0.04]]) s += post(gx, gy) + (A.akSprite?.('krater', P(gx, gy, ZT + 12.4), 10) || urn(P(gx, gy, ZT + 12.6)));

    // lwy na cokołach u szczytu schodów
    for (const gy of [0.35, 5.65]) {
      s += boxM(4.5, gy - 0.22, 0.4, 0.44, 13, '#a99a7d', PH, 'stone') + box(4.46, gy - 0.26, 0.48, 0.52, 2.5, '#d9ccb0', PH + 13);
      // malowany lew z brązu (art.js, img/bld-lion*.webp), bez obrazu wektor
      s += A.akSprite?.('lionR', P(4.7, gy, PH + 15), 38) || lion(P(4.7, gy, PH + 15.5), 1.22);
    }
    pieces.push({ d: x0 + 2.5 + y0 + 3, s });

    // ---------- koksowniki u stóp schodów ----------
    for (const [gx, gy] of [[5.93, 0.2], [5.93, 5.8]]) {
      const base = box(gx - 0.2, gy - 0.2, 0.4, 0.4, 4, '#bfb194');
      pieces.push({ d: x0 + gx + y0 + gy, s: defs('Brz', 'Fire') + base + brazier(P(gx, gy, 4)) });
    }
    // skała akropolu wychodząca spod muru i cyprysy po lewej stronie
    // stos zdobycznych tarcz i hełmów między cyprysami u stóp akropolu (img/bla-trophy)
    const tro = A.blaSprite?.('trophy', P(2.02, 6.42), 22, { shadow: 9 });
    if (tro) pieces.push({ d: x0 + 2.02 + y0 + 6.42, s: tro });
    pieces.push({ d: x0 + 0.2 + y0 + 6.15, s: A.rock(x0 + 0.25, y0 + 6.2, 1.5) + A.rock(x0 - 0.15, y0 + 5.8, 1.1) + A.bush(x0 + 0.85, y0 + 6.35, 0.9) });
    pieces.push({ d: x0 + 1.6 + y0 + 6.55, s: A.cypress(x0 + 1.6, y0 + 6.55, 1.15) });
    pieces.push({ d: x0 + 2.45 + y0 + 6.6, s: A.cypress(x0 + 2.45, y0 + 6.6, 0.95) });
    return A.blaWarm ? A.blaWarm(pieces) : pieces;
  }

  (window.Places = window.Places || {}).palace = {
    name: 'Pałac Króla',
    sub: 'czekają na Twój rozkaz',
    plot: [7, 7],
    ground: [{ rect: [5, 0, 2, 7], type: 'paved' }, { rect: [3, 6, 2, 1], type: 'paved' }, { rect: [0, 6, 3, 1], type: 'grass' }],
    block: [[0, 0, 5, 6], [5, 0, 1, 6], [0, 6, 3, 1]],
    door: [6, 6],
    // klęczący przed schodami, twarzą do pałacu; najpierw środek (na chodniku), potem na boki co pole
    spots: [
      { x: 6.35, y: 3.0, face: -1, act: 'palace' },
      { x: 6.35, y: 2.0, face: -1, act: 'palace' },
      { x: 6.35, y: 4.0, face: -1, act: 'palace' },
      { x: 6.5, y: 1.12, face: -1, act: 'palace' },
      { x: 6.5, y: 4.88, face: -1, act: 'palace' },
    ],
    sign: [2.2, 3.0, 234],
    draw,
  };
})();
