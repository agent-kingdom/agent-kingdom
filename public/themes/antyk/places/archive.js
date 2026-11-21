'use strict';
// Biblioteka: dwupiętrowa stoa ze ścianami przegródek pełnych zwojów; czytelnicy przy pulpitach na dziedzińcu.
(() => {
  const MARBLE = '#e2d3b6'; // ciepły poros lakoński (bez wybielonego marmuru)
  const LIME = '#cdb88f';
  const PLASTER = '#e6dbc3';
  const DARK = '#8f8270';
  const ROOF = '#b4633b';
  const WOOD = '#8b5a2b';
  const WOOD_D = '#6b4421';
  const GOLD = '#d9b25d';
  const U = 35.78; // długość pola wzdłuż osi w px (rysunek na ścianach)

  // Gradienty. Każdy kawałek dostaje własne <defs> z tym, czego używa — silnik wypieka kawałki osobno.
  const GRAD = {
    Col: '<linearGradient id="clsArcCol" x1="0" x2="1"><stop offset="0" stop-color="#a09480"/><stop offset=".3" stop-color="#d2c8b3"/><stop offset=".68" stop-color="#f6f1e7"/><stop offset="1" stop-color="#d9d0bd"/></linearGradient>',
    Roof: '<linearGradient id="clsArcRoof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2c4" stop-opacity=".16"/><stop offset=".55" stop-color="#ffe2c4" stop-opacity="0"/><stop offset="1" stop-color="#3a0e02" stop-opacity=".22"/></linearGradient>',
    Pot: '<linearGradient id="clsArcPot" x1="0" x2="1"><stop offset="0" stop-color="#7a3a1a"/><stop offset=".6" stop-color="#b8653a"/><stop offset="1" stop-color="#9a4e2a"/></linearGradient>',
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
    const P = (x, y, h = 0) => A.iso(x0 + x, y0 + y, h);
    const fL = (Y, x1, x2, z1, z2) => A.faceL(y0 + Y, x0 + x1, x0 + x2, z1, z2);
    const fR = (X, y1, y2, z1, z2) => A.faceR(x0 + X, y0 + y1, y0 + y2, z1, z2);
    const topQ = (x1, y1, x2, y2, z) => A.topQ(x0 + x1, y0 + y1, x0 + x2, y0 + y2, z);
    const box = (x, y, w, d, h, c, z = 0) => A.box(x0 + x, y0 + y, w, d, h, c, z);
    const boxM = (x, y, w, d, h, c, z = 0, m = 'stone', t = null) => A.boxM(x0 + x, y0 + y, w, d, h, c, z, m, t);
    // Rysunek 2D na płaszczyźnie ściany prawej (x = X) albo lewej (y = Y): 1 jednostka = 1 px długości, oś y w dół.
    const onR = (X, y, z, inner) => { const [sx, sy] = P(X, y, z); return `<g transform="matrix(.894,-.447,0,1,${n1(sx)},${n1(sy)})">${inner}</g>`; };
    const onL = (Y, x, z, inner) => { const [sx, sy] = P(x, Y, z); return `<g transform="matrix(.894,.447,0,1,${n1(sx)},${n1(sy)})">${inner}</g>`; };

    // Kolumna dorycka (parter): trzon z entazą i kanelurami, echinus, abakus.
    const doric = (gx, gy, z, h, r) => {
      const [x, y] = P(gx, gy, z);
      const rt = r * 0.8;
      const ra = r * 1.34;
      const hs = h - 8;
      const yt = y - hs;
      let s = `<ellipse cx="${n1(x - 2)}" cy="${n1(y + 0.5)}" rx="${n1(r * 1.5)}" ry="${n1(r * 0.55)}" fill="rgba(60,45,25,.22)"/>`;
      // malowany trzon i kapitel z porosu (art.js, img/bla-*); bez obrazu wektor niżej
      const painted = A.blaShaft?.('D', x, y, yt, r, rt);
      if (painted) return s + painted + A.blaCap('capD', x, yt + 0.6, ra * 2.15, h - hs + 0.6);
      s += `<path d="M${n1(x - r)},${n1(y)} Q${n1(x - r * 1.05)},${n1(y - hs * 0.45)} ${n1(x - rt)},${n1(yt)} L${n1(x + rt)},${n1(yt)} Q${n1(x + r * 1.05)},${n1(y - hs * 0.45)} ${n1(x + r)},${n1(y)} A${n1(r)},${n1(r * 0.48)} 0 0 1 ${n1(x - r)},${n1(y)} Z" fill="url(#clsArcCol)"/>`;
      for (const f of [-0.6, -0.2, 0.2, 0.6]) s += seg([x + f * r, y + r * 0.46 * Math.sqrt(1 - f * f)], [x + f * rt, yt], 'rgba(95,80,55,.26)', 0.5);
      s += `<path d="M${n1(x - rt)},${n1(yt)} C${n1(x - ra)},${n1(yt - 0.5)} ${n1(x - ra)},${n1(yt - 3)} ${n1(x - ra)},${n1(yt - 4)} L${n1(x + ra)},${n1(yt - 4)} C${n1(x + ra)},${n1(yt - 3)} ${n1(x + ra)},${n1(yt - 0.5)} ${n1(x + rt)},${n1(yt)} Z" fill="url(#clsArcCol)"/>`;
      const q = (ra * 2.1) / 64;
      return s + box(gx - q / 2, gy - q / 2, q, q, 4, '#ece6d8', z + h - 4);
    };
    // Kolumna jońska (piętro): baza z torusem, smukły trzon, kapitel z wolutami.
    const ionic = (gx, gy, z, h, r) => {
      const [x, y] = P(gx, gy, z);
      const yt = y - h + 5;
      let s = `<ellipse cx="${n1(x)}" cy="${n1(y - 1)}" rx="${n1(r * 1.45)}" ry="${n1(r * 0.62)}" fill="#cfc6b2"/><ellipse cx="${n1(x)}" cy="${n1(y - 2.4)}" rx="${n1(r * 1.25)}" ry="${n1(r * 0.52)}" fill="#e8e1d2"/>`;
      const painted = A.blaShaft?.('I', x, y - 2.4, yt, r, r * 0.86);
      // g-antyk-budowle: kapitel joński większy i niżej, żeby nie chował się pod belkowaniem piętra
      if (painted) return s + painted + A.blaCap('capI', x, yt + 2.4, r * 4.3, 8);
      s += `<path d="M${n1(x - r)},${n1(y - 2.4)} L${n1(x - r * 0.86)},${n1(yt)} L${n1(x + r * 0.86)},${n1(yt)} L${n1(x + r)},${n1(y - 2.4)} Z" fill="url(#clsArcCol)"/>`;
      for (const f of [-0.5, 0, 0.5]) s += seg([x + f * r, y - 2.4], [x + f * r * 0.86, yt], 'rgba(95,80,55,.24)', 0.5);
      const w = r * 1.75;
      s += `<path d="M${n1(x - w)},${n1(yt - 4.4)} H${n1(x + w)} V${n1(yt - 2.4)} Q${n1(x)},${n1(yt + 0.8)} ${n1(x - w)},${n1(yt - 2.4)} Z" fill="#efe9dc"/>`;
      s += `<circle cx="${n1(x - w + 1.4)}" cy="${n1(yt - 1.6)}" r="1.9" fill="#e4dccb" stroke="#a89c84" stroke-width=".6"/><circle cx="${n1(x + w - 1.4)}" cy="${n1(yt - 1.6)}" r="1.9" fill="#f1ece1" stroke="#a89c84" stroke-width=".6"/>`;
      return s + `<rect x="${n1(x - w * 0.9)}" y="${n1(yt - 5.6)}" width="${n1(w * 1.8)}" height="1.4" fill="#f4efe6"/>`;
    };
    const palmette = (p, k, c) => at(p, `<g transform="scale(${k})"><path d="M0,0 C-1.6,-2.6 -5.6,-3.4 -6,-7.6 C-3.4,-7.2 -1.9,-5.8 -1,-4.4 C-2.1,-7.4 -1.7,-10.6 0,-12.8 C1.7,-10.6 2.1,-7.4 1,-4.4 C1.9,-5.8 3.4,-7.2 6,-7.6 C5.6,-3.4 1.6,-2.6 0,0 Z" fill="${c}" stroke="${shade(c, -0.4)}" stroke-width=".55"/></g>`);

    // Ściana przegródek na zwoje (ściana prawa x = X): drewniana rama, ciemne wnęki, końce zwojów, gdzieniegdzie etykiety.
    const cubbies = (X, ya, yb, za, rows, rh) => {
      let s = poly(fR(X, ya - 0.05, yb + 0.05, za - 2, za + rows * rh + 1), WOOD_D);
      // malowana ściana przegródek ze zwojami (kafel img/bla-tShelf*, 3 albo 2 rzędy); bez kafla wektor niżej
      const tile = rows === 2 ? 'tShelf2' : 'tShelf';
      if (A.blaHas?.(tile)) return s + onR(X, yb, za, A.blaBand(tile, 0, -rows * rh, (yb - ya) * U, rows * rh));
      const n = Math.round((yb - ya) / 0.3);
      const cw = (yb - ya) / n;
      for (let r = 0; r < rows; r++) {
        for (let k = 0; k < n; k++) {
          const y1 = ya + k * cw + 0.025;
          const y2 = ya + (k + 1) * cw - 0.025;
          const z1 = za + r * rh;
          const z2 = z1 + rh - 1.6;
          s += poly(fR(X, y1, y2, z1, z2), '#2b1b0e');
          const h = (k * 7 + r * 3) % 5;
          const ends = [[0.25, 0.3], [0.65, 0.3], [0.45, 0.68], [0.82, 0.68], [0.12, 0.7]].slice(0, 3 + (h % 3));
          for (const [u, v] of ends) {
            const [cx, cy] = P(X, y2 - u * (y2 - y1), z1 + v * (z2 - z1) - 0.4);
            const c = (k + r + Math.round(u * 10)) % 4 === 0 ? '#d4b880' : '#efe1bd';
            s += `<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="1.55" ry="1.75" fill="${c}" stroke="#8a6b3c" stroke-width=".4"/>`;
          }
          if (h === 2) {
            const [tx, ty] = P(X, y2 - 0.45 * (y2 - y1), z1 + 0.3 * (z2 - z1));
            s += `<rect x="${n1(tx - 1)}" y="${n1(ty)}" width="2" height="2.6" fill="#b3261e" opacity=".85"/>`;
          }
        }
      }
      return s;
    };

    // Pulpit z rozwiniętym zwojem; f = 1 gdy czytelnik stoi po prawej (blat pochylony ku niemu).
    const lectern = (gx, gy, f) => {
      const [x, y] = P(gx, gy);
      // malowany pulpit ze zwojem (img/bla-lectern), blat ku czytelnikowi
      const img = A.blaSprite?.('lectern', [x, y + 1], 30, { flip: f < 0 });
      if (img) return A.shadow([x - 4, y + 0.5], 9, 3.2) + img;
      return A.shadow([x - 4, y + 0.5], 9, 3.2)
        + at([x, y], `<g transform="scale(${f},1)">`
          + `<path d="M-6,1.2 L5.4,-1 M-4.6,-1.6 L4.8,1.8" stroke="${WOOD_D}" stroke-width="2" stroke-linecap="round"/>`
          + `<path d="M-1.6,0 L-1.3,-20 L1.3,-20 L1.6,0 Z" fill="${WOOD_D}"/><path d="M0,0 L.1,-20 L1.3,-20 L1.6,0 Z" fill="#a8703a"/>`
          + `<ellipse cx="0" cy="-10" rx="2.2" ry="1" fill="${WOOD}"/><ellipse cx="0" cy="-19.6" rx="2.4" ry="1.1" fill="${WOOD}"/>`
          + `<path d="M-9.4,-28 L8.4,-21.4 L8.4,-18.6 L-9.4,-25.2 Z" fill="#5a3a1c"/><path d="M-9.4,-28 L8.4,-21.4 L7,-20.4 L-10.6,-27 Z" fill="${WOOD}"/>`
          + '<path d="M-8,-28.4 L7,-22.8 L7,-21 L-8,-26.6 Z" fill="url(#gParch)" stroke="#9a7a48" stroke-width=".45"/>'
          + '<path d="M-5.6,-26.6 L3.6,-23.2 M-5.6,-25.4 L2,-22.6 M-1.6,-25.6 L4.6,-23.3" stroke="#7a5a2c" stroke-width=".45"/>'
          + '<ellipse cx="-8.2" cy="-27.6" rx="1.5" ry="2.2" fill="#d4bb86" stroke="#7a5a2c" stroke-width=".45"/><ellipse cx="7.2" cy="-21.9" rx="1.5" ry="2.2" fill="#d4bb86" stroke="#7a5a2c" stroke-width=".45"/>'
          + '<circle cx="-8.2" cy="-30" r=".8" fill="#5a3a1c"/><circle cx="7.2" cy="-24.3" r=".8" fill="#5a3a1c"/>'
          + '</g>');
    };
    // Kapsa: skórzany kubeł ze zwojami.
    const capsa = (gx, gy) => {
      const [x, y] = P(gx, gy);
      let s = A.shadow([x - 2, y], 6.5, 2.5);
      const img = A.blaSprite?.('capsa', [x, y + 1.2], 16);
      if (img) return s + img;
      for (const [dx, a, h] of [[-2, -14, 7], [0.4, 4, 8.5], [2.4, 16, 6.5], [-0.6, -4, 6]]) {
        s += at([x + dx, y - 8], `<g transform="rotate(${a})"><rect x="-1" y="${-h}" width="2" height="${h}" fill="#efe1bd" stroke="#9a7a48" stroke-width=".35"/><ellipse cx="0" cy="${-h}" rx="1" ry=".55" fill="#d4bb86"/></g>`);
      }
      s += `<path d="M${n1(x - 4.4)},${n1(y - 9)} L${n1(x - 4.4)},${n1(y)} A4.4,2 0 0 0 ${n1(x + 4.4)},${n1(y)} L${n1(x + 4.4)},${n1(y - 9)} Z" fill="#7a4e2a"/>`;
      s += `<path d="M${n1(x - 1)},${n1(y - 9)} L${n1(x - 1)},${n1(y + 1.9)} A4.4,2 0 0 0 ${n1(x + 4.4)},${n1(y)} L${n1(x + 4.4)},${n1(y - 9)} Z" fill="#94633a"/>`;
      s += seg([x - 4.4, y - 2.6], [x + 4.4, y - 2.6], '#4a2e14', 0.8) + seg([x - 4.4, y - 7.4], [x + 4.4, y - 7.4], '#4a2e14', 0.8);
      return s + `<path d="M${n1(x - 4.4)},${n1(y - 9)} A4.4,2 0 0 0 ${n1(x + 4.4)},${n1(y - 9)}" fill="none" stroke="#5a3a1c" stroke-width=".9"/>`;
    };
    // Donica z wawrzynem.
    const laurel = (gx, gy, k = 1) => {
      const [x, y] = P(gx, gy);
      const img = A.blaSprite?.('laurel', [x, y + 1], 31 * k);
      if (img) return A.shadow([x - 4, y + 1], 11 * k, 4 * k) + img;
      return defs('Pot') + A.shadow([x - 4, y + 1], 11 * k, 4 * k)
        + at([x, y], `<g transform="scale(${k})"><path d="M-6.5,-12 C-8.5,-6 -6,-1 -3.6,0 L3.6,0 C6,-1 8.5,-6 6.5,-12 Z" fill="url(#clsArcPot)"/><rect x="-7.4" y="-13.6" width="14.8" height="2.4" rx="1" fill="#c47a4a"/><path d="M-6.8,-8 H6.8" stroke="#5e2a10" stroke-width=".7"/>`
          + '<circle cx="-4" cy="-19" r="6" fill="#3f5a32"/><circle cx="4.2" cy="-20" r="6.2" fill="#4c6b3a"/><circle cx="0" cy="-26" r="6.6" fill="#5a7b44"/><circle cx="1.6" cy="-29" r="3.2" fill="#6f8f52"/><circle cx="-2.6" cy="-22" r="2.4" fill="#6f8f52" opacity=".8"/>'
          + '</g>');
    };
    // Herma z popiersiem filozofa na czworokątnym filarze.
    const herm = (gx, gy) => {
      // malowana herma filozofa (img/bla-hermPh) na kamiennym cokole
      const img = A.blaSprite?.('hermPh', P(gx, gy, 0.5), 40);
      if (img) return box(gx - 0.16, gy - 0.16, 0.32, 0.32, 1, '#b8ad96') + img;
      let s = box(gx - 0.16, gy - 0.16, 0.32, 0.32, 5, '#b8ad96') + box(gx - 0.1, gy - 0.1, 0.2, 0.2, 30, '#e7e0d0', 5);
      const [hx, hy] = P(gx, gy, 35);
      s += at([hx, hy], '<path d="M-6,0 C-6,-4 -4,-6 0,-6.4 C4,-6 6,-4 6,0 Z" fill="#ddd5c3"/>'
        + '<path d="M-3.4,-5 C-4.2,-9 -3.6,-13.4 0,-14.4 C3.8,-14.4 4.8,-10.6 4.2,-7 C4,-4.6 2.4,-3.4 .4,-3.2 C-1.6,-3.2 -3,-3.8 -3.4,-5 Z" fill="#ece6d8"/>'
        + '<path d="M-3.6,-8.6 C-3.4,-5 -1.6,-2.6 .6,-2.6 C2.8,-2.6 4.2,-4.6 4.2,-7.6 C2.6,-6.4 -1.6,-6.4 -3.6,-8.6 Z" fill="#cfc6b2"/>'
        + '<path d="M-3.8,-10.6 C-4.4,-14 -1.6,-15.6 .8,-15.4 C3.4,-15.2 5,-13.6 4.6,-10.6 C3.4,-12.6 -1.8,-12.6 -3.8,-10.6 Z" fill="#c9bfa8"/>'
        + '<path d="M2,-9.8 h1.4" stroke="#8a806c" stroke-width=".7"/>');
      return s;
    };
    // Ławka z marmuru na lwich łapach (wzdłuż osi x).
    // ławka z porosu na lwich łapach (img/bla-bench), wzdłuż osi x; bez obrazu bryły
    const bench = (gx, gy, w) => A.blaSprite?.('bench', P(gx + w / 2, gy + 0.2), 15, { w: w * 32 + 10 }) || box(gx, gy, 0.06, 0.24, 8.4, '#bfb59f') + box(gx + w - 0.06, gy, 0.06, 0.24, 8.4, '#bfb59f') + box(gx - 0.04, gy - 0.03, w + 0.08, 0.3, 2.6, '#e4dccb', 8.4);

    // ---------- wymiary ----------
    const ZS = 7; // stylobat
    const H1 = 52; // kolumny parteru
    const Z1 = ZS + H1; // 59
    const ZU = Z1 + 11; // podłoga piętra
    const H2 = 38; // kolumny piętra
    const Z2 = ZU + H2; // 108
    const ZR = Z2 + 10; // okap
    const RH = 20;
    const CX = 2.68; // linia kolumn
    const WX = 2.22; // ściana z przegródkami (płytki portyk, żeby było ją widać spod belkowania)
    const COLS = [0.62, 1.365, 2.11, 2.855, 3.6, 4.345, 5.09];

    const pieces = [];

    // ---------- teren ----------
    // Cień stoi: miękki cień bloków z płótna terenu (core) — twardy wielokąt SVG sięgał 2,8 pola z ostrą krawędzią.
    let g = '';
    // płyty dziedzińca: jaśniejszy chodnik wzdłuż stoi i ścieżka do bramy
    for (let j = 0; j < 12; j++) {
      const gy = 0.1 + j * 0.483;
      g += poly([P(3.08, gy + 0.02), P(3.5, gy + 0.02), P(3.5, gy + 0.46), P(3.08, gy + 0.46)], j % 2 ? '#d9cdb2' : '#d1c4a8');
    }
    for (let i = 0; i < 4; i++) g += poly([P(3.55 + i * 0.6, 2.98), P(4.1 + i * 0.6, 2.98), P(4.1 + i * 0.6, 3.98), P(3.55 + i * 0.6, 3.98)], i % 2 ? '#d6cab0' : '#cdbfa2');
    // okrągła mozaika pośrodku dziedzińca: meander z kamyków i rozeta
    {
      // malowana mozaika z kamyków (img/bla-mosaic) położona w rzucie pola: koło o promieniu 0,62 pola
      const R0 = 0.62;
      const sc = (2 * R0) / 100;
      const [mx, my] = P(5.25 - R0, 3.45 - R0);
      const mos = A.blaRect?.('mosaic', 0, 0, 100, 100);
      if (mos) g += `<g transform="matrix(${n1(32 * sc * 1000) / 1000},${n1(16 * sc * 1000) / 1000},${n1(-32 * sc * 1000) / 1000},${n1(16 * sc * 1000) / 1000},${n1(mx)},${n1(my)})">${mos}</g>`;
      const ring = (r) => { const a = []; for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; a.push(P(5.25 + r * Math.cos(t), 3.45 + r * Math.sin(t))); } return a; };
      if (!mos) g += poly(ring(0.62), '#7c6f5c') + poly(ring(0.57), '#e3d6b8') + poly(ring(0.5), '#a85a32') + poly(ring(0.44), '#e9dfc6') + poly(ring(0.3), '#c9a35c') + poly(ring(0.25), '#efe6d0');
      for (let i = 0; i < (mos ? 0 : 8); i++) {
        const t = (i / 8) * Math.PI * 2;
        g += poly([P(5.25, 3.45), P(5.25 + 0.22 * Math.cos(t - 0.25), 3.45 + 0.22 * Math.sin(t - 0.25)), P(5.25 + 0.22 * Math.cos(t + 0.25), 3.45 + 0.22 * Math.sin(t + 0.25))], i % 2 ? '#5f6a72' : '#a85a32');
      }
      for (let i = 0; i < (mos ? 0 : 20); i++) {
        const t = (i / 20) * Math.PI * 2;
        const [x, y] = P(5.25 + 0.535 * Math.cos(t), 3.45 + 0.535 * Math.sin(t));
        g += `<rect x="${n1(x - 1.6)}" y="${n1(y - 0.8)}" width="3.2" height="1.6" fill="#5f6a72"/>`;
      }
    }
    // cienie rekwizytów (na ziemi, pod wszystkim): herma i ławki
    g += A.shadowBox(x0 + 5.29, y0 + 0.82, 0.32, 0.32, 30, 0.15);
    for (const [bx, by, bw] of [[5.01, 0.22, 0.93], [4.68, 5.47, 0.88]]) g += A.shadowBox(x0 + bx, y0 + by, bw, 0.3, 11, 0.16);
    pieces.push({ ground: true, s: g });

    // ---------- stoa ----------
    let s = defs('Col', 'Roof');
    s += boxM(0.1, 0.1, 2.95, 5.8, 2.5, DARK, 0, 'stone');
    s += boxM(0.15, 0.15, 2.84, 5.7, 2.5, '#cfc3a8', 2.5, 'stone') + boxM(0.2, 0.2, 2.72, 5.6, 2, '#ddd3bd', 5, 'stone');
    s += poly(topQ(0.2, 0.2, 2.92, 5.8, ZS), 'url(#paveT)');
    // parter: ściana tylna z przegródkami, ściana szczytowa po prawej (z tyłu)
    s += box(0.2, 0.2, WX - 0.2, 5.6, H1, PLASTER, ZS);
    s += box(0.2, 0.2, 2.7, 0.24, H1, '#d9ccb0', ZS) + poly(fR(2.9, 0.2, 0.44, ZS, Z1), 'url(#stoneR)');
    s += cubbies(WX, 0.5, 5.4, ZS + 2.5, 3, 10.4);
    // cień w portyku: na posadzce i u góry ściany
    s += poly(topQ(WX, 0.44, CX + 0.2, 5.45, ZS), 'rgba(40,28,12,.16)');
    s += poly(fR(WX, 0.44, 5.45, Z1 - 24, Z1), 'rgba(30,20,8,.3)') + poly(fR(WX, 0.44, 5.45, ZS, Z1 - 24), 'rgba(30,20,8,.1)');
    s += COLS.map((gy) => doric(CX, gy, ZS, H1, 5.2)).join('');
    // ściana szczytowa od strony widza: nisza z posągiem Ateny
    s += boxM(0.2, 5.45, 2.72, 0.35, H1, LIME, ZS, 'stone');
    // ciosy z porosu na ścianie szczytowej (kafel img/bla-tAshlar)
    s += A.blaWalls?.('tAshlar', x0 + 0.2, y0 + 5.45, 2.72, 0.35, H1, ZS, { tile: 28, shade: 0.18 }) || '';
    s += onL(5.8, 1.1, ZS, (() => {
      const w = 0.9 * U;
      const st = figOnly(A.warrior({ palette: 'marble', shield: '#e7e0d1', tool: '<line x1=".3" y1="-16" x2=".3" y2="18" stroke="#e4ddcf" stroke-width="1.3"/>' }));
      return `<rect x="-3" y="-47" width="${n1(w + 6)}" height="47" fill="#e8dfca"/>`
        + `<path d="M0,0 V-34 A${n1(w / 2)},${n1(w / 2)} 0 0 1 ${n1(w)},-34 V0 Z" fill="#6f6553"/>`
        + `<path d="M0,0 V-34 A${n1(w / 2)},${n1(w / 2)} 0 0 1 ${n1(w * 0.3)},-${n1(34 + w * 0.46)} L${n1(w * 0.3)},0 Z" fill="rgba(25,16,6,.3)"/>`
        + `<rect x="${n1(w / 2 - 6)}" y="-5" width="12" height="5" fill="#d8cfbb"/>`
        // malowany posąg z brązu (img/bld-statue.webp) zamiast płaskiej sylwetki z marmuru; bez obrazu wektor
        + (A.akSprite?.('statue', [w / 2, -5], 38, { flip: true }) || `<g transform="translate(${n1(w / 2)},-5) scale(-1.05,1.05)">${st}</g>`);
    })());
    // belkowanie parteru (fryz z tryglifami) = krawędź podłogi piętra
    const EX1 = 2.86;
    s += box(0.2, 0.2, EX1 - 0.2, 5.6, 5, MARBLE, Z1);
    s += box(0.2, 0.2, EX1 - 0.2, 5.6, 5, '#e2dac9', Z1 + 5);
    const TW = 0.1;
    const trig = [0.26];
    COLS.forEach((c, i) => { trig.push(c); if (i < COLS.length - 1) trig.push((c + COLS[i + 1]) / 2); });
    trig.push(5.74);
    if (A.blaHas?.('tDoric')) {
      // malowany fryz dorycki (tryglify i metopy z tarczami lambdy)
      s += onR(EX1, 5.8, Z1 + 5, A.blaBand('tDoric', 0, -5, 5.6 * U, 5)) + onL(5.8, 0.2, Z1 + 5, A.blaBand('tDoric', 0, -5, (EX1 - 0.2) * U, 5, { dark: 0.14 }));
    } else {
      for (const c of trig) s += poly(fR(EX1, c - TW / 2, c + TW / 2, Z1 + 5, Z1 + 10), '#59606a') + seg(P(EX1, c, Z1 + 5.5), P(EX1, c, Z1 + 9.5), '#3c424b', 0.6);
      for (const c of [0.35, 0.9, 1.45, 2.0, 2.55]) s += poly(fL(5.8, c - TW / 2, c + TW / 2, Z1 + 5, Z1 + 10), '#474d55');
    }
    s += box(0.15, 0.15, EX1 - 0.1, 5.7, 1.6, '#efe9dc', Z1 + 10) + poly(fR(EX1, 0.2, 5.8, Z1 + 8.4, Z1 + 10), 'rgba(40,28,12,.2)');
    // piętro: ściana z przegródkami, balustrada, kolumny jońskie, ściany szczytowe
    s += box(0.2, 0.2, WX - 0.2, 5.6, H2, PLASTER, ZU);
    s += box(0.2, 0.2, 2.66, 0.24, H2, '#d9ccb0', ZU);
    s += cubbies(WX, 0.5, 5.4, ZU + 1.5, 2, 9.4);
    s += poly(topQ(WX, 0.44, EX1, 5.45, ZU), 'rgba(40,28,12,.12)');
    s += poly(fR(WX, 0.44, 5.45, Z2 - 22, Z2), 'rgba(30,20,8,.3)') + poly(fR(WX, 0.44, 5.45, ZU, Z2 - 22), 'rgba(30,20,8,.1)');
    // malowana krata stoi z porosu (kafel img/bla-tLattice); bez kafla bryła z kreskami
    const lat = A.blaBand?.('tLattice', 0, -9, 5.0 * U, 9);
    // g-antyk-budowle: krata mocniej (druga warstwa z mnożeniem pogłębia spoiny) i cień pod poręczą
    if (lat) s += onR(CX, 5.45, ZU, lat + `<g style="mix-blend-mode:multiply" opacity=".75">${A.blaBand('tLattice', 0, -9, 5.0 * U, 9)}</g><rect x="0" y="-8.6" width="${n1(5.0 * U)}" height="1.8" fill="rgba(30,18,6,.32)"/>`) + box(CX - 0.05, 0.45, 0.1, 5.0, 1.2, '#e6d9bf', ZU + 8);
    else s += box(CX - 0.05, 0.45, 0.1, 5.0, 9, '#e6dece', ZU);
    for (let t = 0.55; !lat && t < 5.4; t += 0.25) s += seg(P(CX + 0.05, t, ZU + 1), P(CX + 0.05, t + 0.2, ZU + 8), 'rgba(110,90,60,.45)', 0.6) + seg(P(CX + 0.05, t + 0.2, ZU + 1), P(CX + 0.05, t, ZU + 8), 'rgba(110,90,60,.45)', 0.6);
    s += COLS.map((gy) => ionic(CX, gy, ZU, H2, 4.3)).join('');
    s += boxM(0.2, 5.45, 2.66, 0.35, H2, LIME, ZU, 'stone');
    s += A.blaWalls?.('tAshlar', x0 + 0.2, y0 + 5.45, 2.66, 0.35, H2, ZU, { tile: 28, shade: 0.18 }) || '';
    // okno z kratą w szczycie piętra
    const ocu = A.blaRect?.('oculus', 0, -22, 22, 22);
    if (ocu) s += onL(5.8, 1.55 - 11 / U, ZU + 9, ocu + '<rect x="0" y="-22" width="22" height="22" rx="11" fill="rgba(36,22,8,.14)"/>');
    else {
      s += poly(fL(5.8, 1.2, 1.9, ZU + 9, ZU + 31), '#e8dfca') + poly(fL(5.8, 1.28, 1.82, ZU + 11, ZU + 29), '#3a2a1a');
      for (const t of [0.2, 0.4, 0.6, 0.8]) s += seg(P(1.28 + t * 0.54, 5.8, ZU + 11), P(1.28 + t * 0.54, 5.8, ZU + 29), WOOD, 0.8);
      s += seg(P(1.28, 5.8, ZU + 20), P(1.82, 5.8, ZU + 20), WOOD, 0.8);
    }
    // głębia ściany szczytowej: cień pod belkowaniem i ciemniejszy cokół
    s += poly(fL(5.8, 0.2, 2.86, Z2 - 7, Z2), 'rgba(30,20,8,.2)') + poly(fL(5.8, 0.2, 2.92, ZS, ZS + 7), 'rgba(40,25,10,.16)');
    // belkowanie jońskie: architraw z fasciami, fryz, gzyms z kostkami
    s += box(0.2, 0.2, EX1 - 0.2, 5.6, 5, MARBLE, Z2);
    s += seg(P(EX1, 0.2, Z2 + 1.7), P(EX1, 5.8, Z2 + 1.7), 'rgba(120,95,60,.4)', 0.6) + seg(P(EX1, 0.2, Z2 + 3.4), P(EX1, 5.8, Z2 + 3.4), 'rgba(120,95,60,.4)', 0.6);
    s += seg(P(0.2, 5.8, Z2 + 1.7), P(EX1, 5.8, Z2 + 1.7), 'rgba(90,70,40,.4)', 0.6) + seg(P(0.2, 5.8, Z2 + 3.4), P(EX1, 5.8, Z2 + 3.4), 'rgba(90,70,40,.4)', 0.6);
    s += box(0.2, 0.2, EX1 - 0.2, 5.6, 3.4, '#e6dfcf', Z2 + 5);
    const ion = A.blaHas?.('tMeander');
    if (ion) s += onR(EX1, 5.8, Z2 + 5, A.blaBand('tMeander', 0, -3.4, 5.6 * U, 3.4)) + onL(5.8, 0.2, Z2 + 5, A.blaBand('tMeander', 0, -3.4, (EX1 - 0.2) * U, 3.4, { dark: 0.14 }));
    else {
      for (let t = 0.26; t < 5.78; t += 0.12) s += poly(fR(EX1 + 0.02, t, t + 0.06, Z2 + 8.4, Z2 + 9.6), '#b3a891');
      for (let t = 0.26; t < 2.84; t += 0.12) s += poly(fL(5.82, t, t + 0.06, Z2 + 8.4, Z2 + 9.6), '#9f947d');
    }
    s += box(0.14, 0.14, EX1 - 0.08, 5.72, 1.8, '#efe9dc', Z2 + 8.4);
    if (ion) s += onR(EX1 + 0.06, 5.86, Z2 + 8.4, A.blaBand('tCornice', 0, -1.8, 5.72 * U, 1.8)) + onL(5.86, 0.14, Z2 + 8.4, A.blaBand('tCornice', 0, -1.8, (EX1 - 0.08) * U, 1.8, { dark: 0.16 }));
    s += poly(fR(EX1, 0.2, 5.8, Z2 + 6.8, Z2 + 8.4), 'rgba(40,28,12,.18)');

    // dach z dachówką, kalenica wzdłuż y, szczyt od strony widza
    const RX0 = 0.12;
    const RY0 = 0.12;
    const RW = EX1 - 0.04;
    const RD = 5.76;
    const O = 0.05;
    s += A.gableY(x0 + RX0, y0 + RY0, RW, RD, ZR, RH, ROOF, MARBLE, O);
    {
      const xm = RX0 + RW / 2;
      const xa = RX0 - O;
      const xb = RX0 + RW + O;
      const ya = RY0 - O;
      const yb = RY0 + RD + O;
      s += poly([P(xm, ya, ZR + RH), P(xm, yb, ZR + RH), P(xb, yb, ZR), P(xb, ya, ZR)], 'url(#clsArcRoof)');
      for (let t = ya + 0.1; t < yb - 0.05; t += 0.17) {
        s += seg(P(xm, t, ZR + RH), P(xb, t, ZR), 'rgba(255,205,170,.2)', 1.2) + seg(P(xm, t + 0.035, ZR + RH), P(xb, t + 0.035, ZR), 'rgba(60,16,4,.28)', 0.7);
        s += seg(P(xm, t, ZR + RH), P(xa, t, ZR), 'rgba(255,215,180,.2)', 1.1);
      }
      s += seg(P(xm, ya, ZR + RH + 1), P(xm, yb, ZR + RH + 1), shade(ROOF, -0.25), 3) + seg(P(xm, ya, ZR + RH + 1.8), P(xm, yb, ZR + RH + 1.8), shade(ROOF, 0.12), 1.1);
      // antefiksy wzdłuż okapu nad kolumnadą
      for (let t = ya + 0.16; t < yb - 0.1; t += 0.29) s += A.blaSprite?.('antefix', P(xb, t, ZR + 0.6), 6.2) || at(P(xb, t, ZR), '<path d="M-1.8,.6 L-1.8,-1.8 C-2,-3.8 -.9,-5 0,-5.6 C.9,-5 2,-3.8 1.8,-1.8 L1.8,.6 Z" fill="#e7dfcd" stroke="#9c8f74" stroke-width=".5"/>');
      // tympanon: malowane tło, sowa Ateny w wieńcu
      const YP = yb;
      // malowana płaskorzeźba: sowa na zwojach w wieńcu, czytelnicy (img/bla-tyArchive) na całym szczycie
      const tyL = (xb - xa) * U;
      const ty = A.blaShape?.('tyArchive', `M0,0 H${n1(tyL)} L${n1(tyL / 2)},${-RH} Z`);
      if (ty) s += onL(YP, xa, ZR, ty + `<path d="M0,0 H${n1(tyL)} L${n1(tyL / 2)},${-RH} Z" fill="rgba(36,22,8,.12)"/>`);
      else {
      s += poly([P(xa + 0.16, YP, ZR + 2.2), P(xb - 0.16, YP, ZR + 2.2), P(xm, YP, ZR + RH - 3.6)], '#7f8b93');
      s += poly([P(xa, YP, ZR), P(xm, YP, ZR + RH), P(xm, YP, ZR + RH - 3.6), P(xa + 0.16, YP, ZR + 2.2)], '#e6dfcf');
      s += poly([P(xb, YP, ZR), P(xm, YP, ZR + RH), P(xm, YP, ZR + RH - 3.6), P(xb - 0.16, YP, ZR + 2.2)], '#ddd5c3');
      s += poly([P(xa, YP, ZR), P(xb, YP, ZR), P(xb, YP, ZR + 2.2), P(xa, YP, ZR + 2.2)], '#e2dbcc');
      // malowany medalion z sową w wieńcu (art.js, img/pa-owl.webp); bez obrazu wektor
      s += onL(YP, xm, ZR + 2.2, A.akSprite?.('owl', [0, -0.6], 13) || (`<path d="M-13,-1 C-11,-8 -6,-12 0,-12.6 C6,-12 11,-8 13,-1" fill="none" stroke="${GOLD}" stroke-width="1.4"/>`
        + '<path d="M-3.6,-1 C-4.6,-4 -4,-8.6 -2.6,-10 L-2.8,-12 L-1.2,-10.8 C-.4,-11 .4,-11 1.2,-10.8 L2.8,-12 L2.6,-10 C4,-8.6 4.6,-4 3.6,-1 Z" fill="#ece6d8"/>'
        + '<circle cx="-1.3" cy="-8.4" r="1.1" fill="#7f8b93"/><circle cx="1.3" cy="-8.4" r="1.1" fill="#7f8b93"/><path d="M0,-7.6 L0,-6.4" stroke="#b07a52" stroke-width=".8"/>'));
      }
      // akroteria z terakoty (img/bla-acro*), bez obrazów złote palmety
      const ap = P(xm, YP, ZR + RH);
      s += A.blaSprite?.('acro', [ap[0], ap[1] + 1.5], 14) || palmette(P(xm, YP, ZR + RH), 0.95, GOLD);
      s += A.blaSprite?.('acroA', P(xa, YP, ZR + 1), 10) || palmette(P(xa, YP, ZR), 0.62, GOLD);
      s += A.blaSprite?.('acroB', P(xb, YP, ZR + 1), 10) || palmette(P(xb, YP, ZR), 0.62, GOLD);
    }
    pieces.push({ d: x0 + 1.5 + y0 + 3, s });

    // ---------- dziedziniec ----------
    // zwój zostawiony na ławce
    const benchScroll = (gx, gy) => { const [x, y] = P(gx, gy, 11); return `<rect x="${n1(x - 4)}" y="${n1(y - 2.2)}" width="8" height="2.6" rx="1.2" fill="#efe1bd" stroke="#9a7a48" stroke-width=".4"/><ellipse cx="${n1(x + 4)}" cy="${n1(y - 0.9)}" rx=".9" ry="1.3" fill="#d4bb86"/>`; };
    // pulpity (przed czytelnikami, lekko z tyłu), kapsy ze zwojami, ławki, herma filozofa, wawrzyny.
    // Pas x 4.4–5.6 zostaje wolny: tamtędy silnik prowadzi od drzwi przez środki pól.
    for (const [gx, gy, f] of [[3.96, 1.4, 1], [4.04, 2.06, -1], [3.96, 4.1, 1], [3.94, 4.72, -1]]) pieces.push({ d: x0 + gx + y0 + gy, s: lectern(gx, gy, f) });
    pieces.push({ d: x0 + 3.62 + y0 + 1.75, s: capsa(3.62, 1.75) });
    pieces.push({ d: x0 + 5.35 + y0 + 1.75, s: capsa(5.35, 1.75) + capsa(5.55, 1.95) });
    pieces.push({ d: x0 + 3.58 + y0 + 5.72, s: capsa(3.58, 5.72) });
    // stela z inskrypcją w narożu dziedzińca (img/bla-stele)
    const ste = A.blaSprite?.('stele', P(5.78, 0.42), 30, { shadow: 6 });
    if (ste) pieces.push({ d: x0 + 5.78 + y0 + 0.42, s: ste });
    pieces.push({ d: x0 + 5.05 + y0 + 0.62, s: bench(5.05, 0.25, 0.85) + benchScroll(5.25, 0.38) + herm(5.45, 0.98) });
    pieces.push({ d: x0 + 4.72 + y0 + 5.62, s: bench(4.72, 5.5, 0.8) + benchScroll(5.1, 5.62) });
    pieces.push({ d: x0 + 3.22 + y0 + 5.74, s: laurel(3.22, 5.74, 1.05) });
    pieces.push({ d: x0 + 5.7 + y0 + 1.25, s: laurel(5.7, 1.25, 0.95) });
    return A.blaWarm ? A.blaWarm(pieces) : pieces;
  }

  (window.Places = window.Places || {}).archive = {
    name: 'Biblioteka',
    sub: 'czytanie i szukanie',
    plot: [6, 6],
    ground: [{ rect: [3, 0, 3, 6], type: 'paved' }],
    block: [[0, 0, 3, 6], [5, 0, 1, 1]],
    door: [5, 3],
    // czytelnicy przy pulpitach (pulpit przed nimi, lekko z tyłu)
    spots: [
      { x: 4.32, y: 1.08, face: -1, act: 'archive' },
      { x: 3.72, y: 2.42, face: 1, act: 'archive' },
      { x: 4.32, y: 3.78, face: -1, act: 'archive' },
      { x: 3.62, y: 5.08, face: 1, act: 'archive' },
    ],
    sign: [1.5, 3.0, 168],
    draw,
  };
})();
