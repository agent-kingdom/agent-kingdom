'use strict';
// Skarbiec: dorycki skarbczyk "in antis" na stopniach (jak skarbiec Ateńczyków w Delfach), ściany pokryte inskrypcjami;
// na dziedzińcu amfory w drewnianej kołysce i w piasku, waga z brązu i skrzynie srebra.
(() => {
  const MARBLE = '#e2d3b6'; // ciepły poros lakoński (bez wybielonego marmuru)
  const STONE = '#ddd2bb'; // ściany skarbca
  const DARK = '#8f8270';
  const ROOF = '#a64b2a';
  const WOOD = '#8b5a2b';
  const WOOD_D = '#6b4421';
  const GOLD = '#d9b25d';
  const CLAY = ['#b5602f', '#a3532a', '#c06d3b', '#9a4e2a'];
  const U = 35.78;

  // Gradienty. Każdy kawałek dostaje własne <defs> z tym, czego używa — silnik wypieka kawałki osobno.
  const GRAD = {
    Col: '<linearGradient id="clsTreCol" x1="0" x2="1"><stop offset="0" stop-color="#a09480"/><stop offset=".3" stop-color="#d2c8b3"/><stop offset=".68" stop-color="#f6f1e7"/><stop offset="1" stop-color="#d9d0bd"/></linearGradient>',
    Brz: '<linearGradient id="clsTreBrz" x1="0" x2="1"><stop offset="0" stop-color="#5e3f17"/><stop offset=".5" stop-color="#b98a3c"/><stop offset=".78" stop-color="#ecc77d"/><stop offset="1" stop-color="#9a6a2a"/></linearGradient>',
    Roof: '<linearGradient id="clsTreRoof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2c4" stop-opacity=".16"/><stop offset=".55" stop-color="#ffe2c4" stop-opacity="0"/><stop offset="1" stop-color="#3a0e02" stop-opacity=".22"/></linearGradient>',
    // światło w szparze drzwi: od złota na posadzce ku ciemności u góry
    Gold: '<linearGradient id="clsTreGold" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe39a" stop-opacity=".95"/><stop offset=".45" stop-color="#e0a83e" stop-opacity=".55"/><stop offset="1" stop-color="#5e3f17" stop-opacity="0"/></linearGradient>',
    // brzusiec amfory: ciemny lewy bok, odblask z prawej
    Amp: '<linearGradient id="clsTreAmp" x1="0" x2="1"><stop offset="0" stop-color="#1e0c03" stop-opacity=".45"/><stop offset=".36" stop-color="#1e0c03" stop-opacity=".06"/><stop offset=".6" stop-color="#fff0d6" stop-opacity="0"/><stop offset=".76" stop-color="#fff0d6" stop-opacity=".24"/><stop offset=".92" stop-color="#fff0d6" stop-opacity=".04"/><stop offset="1" stop-color="#1e0c03" stop-opacity=".16"/></linearGradient>',
  };
  const defs = (...k) => `<defs>${k.map((n) => GRAD[n]).join('')}</defs>`;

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

  // Amfora transportowa w profilu: czubek w (0,0), szyjka do góry, wysokość 22 px.
  const AMPH = 'M-.8,0 L-1.2,-2.6 C-3.6,-5.4 -5.6,-9.6 -5.4,-12.6 C-5.2,-15 -3.6,-16.4 -1.9,-16.8 L-1.7,-20.4 L-2.5,-20.6 L-2.5,-21.8 L2.5,-21.8 L2.5,-20.6 L1.7,-20.4 L1.9,-16.8 C3.6,-16.4 5.2,-15 5.4,-12.6 C5.6,-9.6 3.6,-5.4 1.2,-2.6 L.8,0 Z';
  // sealed: gliniana zatyczka z czerwoną pieczęcią; inaczej ciemny wylot.
  const amph = (c, sealed = false) => {
    // malowana amfora (art.js, img/bld-amph*.webp): zapieczętowana z czarnym pasem; bez obrazu wektor
    const img = window.Art.akSprite?.(sealed ? 'amphS' : 'amph', [0, 0], sealed ? 23 : 22.5);
    if (img) return img;
    const d = shade(c, -0.45);
    return `<path d="M-1.8,-19.4 C-4.9,-19.9 -5.7,-17.2 -4.5,-15.3 M1.8,-19.4 C4.9,-19.9 5.7,-17.2 4.5,-15.3" fill="none" stroke="${d}" stroke-width="1.3"/>`
      + `<path d="${AMPH}" fill="${c}" stroke="${d}" stroke-width=".55"/><path d="${AMPH}" fill="url(#clsTreAmp)"/>`
      + '<path d="M-5.3,-11.4 Q0,-9.9 5.3,-11.4 M-4.9,-9.6 Q0,-8.2 4.9,-9.6" fill="none" stroke="#2a1a0c" stroke-width=".75" opacity=".55"/>'
      + '<path d="M3.3,-14.6 C4.2,-12 4.1,-8.4 2.7,-5.6" fill="none" stroke="#fff6e4" stroke-width=".9" opacity=".3"/>'
      + (sealed
        ? '<path d="M-3,-21.5 Q0,-25 3,-21.5 Z" fill="#cdbb98" stroke="#7d6a4c" stroke-width=".45"/><circle cx=".3" cy="-22.7" r="1.15" fill="#a3201b"/>'
        : '<ellipse cx="0" cy="-21.8" rx="2.5" ry=".9" fill="#2a160a"/>');
  };
  const shade = (hex, amt) => window.Art.shade(hex, amt);

  function draw(x0, y0, A) {
    const { poly, seg, n1, at } = A;
    const P = (x, y, h = 0) => A.iso(x0 + x, y0 + y, h);
    const fL = (Y, x1, x2, z1, z2) => A.faceL(y0 + Y, x0 + x1, x0 + x2, z1, z2);
    const fR = (X, y1, y2, z1, z2) => A.faceR(x0 + X, y0 + y1, y0 + y2, z1, z2);
    const topQ = (x1, y1, x2, y2, z) => A.topQ(x0 + x1, y0 + y1, x0 + x2, y0 + y2, z);
    const box = (x, y, w, d, h, c, z = 0) => A.box(x0 + x, y0 + y, w, d, h, c, z);
    const boxM = (x, y, w, d, h, c, z = 0, m = 'stone', t = null) => A.boxM(x0 + x, y0 + y, w, d, h, c, z, m, t);
    const sBox = (x, y, w, d, h, a) => A.shadowBox(x0 + x, y0 + y, w, d, h, a);
    const onL = (Y, x, z, inner) => { const [sx, sy] = P(x, Y, z); return `<g transform="matrix(.894,.447,0,1,${n1(sx)},${n1(sy)})">${inner}</g>`; };
    const onR = (X, y, z, inner) => { const [sx, sy] = P(X, y, z); return `<g transform="matrix(.894,-.447,0,1,${n1(sx)},${n1(sy)})">${inner}</g>`; };

    const doric = (gx, gy, z, h, r) => {
      const [x, y] = P(gx, gy, z);
      const rt = r * 0.8;
      const ra = r * 1.34;
      const hs = h - 8.5;
      const yt = y - hs;
      let s = `<ellipse cx="${n1(x - 2)}" cy="${n1(y + 0.5)}" rx="${n1(r * 1.5)}" ry="${n1(r * 0.55)}" fill="rgba(60,45,25,.24)"/>`;
      // malowany trzon i kapitel z porosu (art.js, img/bla-*); bez obrazu wektor niżej
      const painted = A.blaShaft?.('D', x, y, yt, r, rt);
      if (painted) return s + painted + A.blaCap('capD', x, yt + 0.6, ra * 2.15, h - hs + 0.6);
      s += `<path d="M${n1(x - r)},${n1(y)} Q${n1(x - r * 1.05)},${n1(y - hs * 0.45)} ${n1(x - rt)},${n1(yt)} L${n1(x + rt)},${n1(yt)} Q${n1(x + r * 1.05)},${n1(y - hs * 0.45)} ${n1(x + r)},${n1(y)} A${n1(r)},${n1(r * 0.48)} 0 0 1 ${n1(x - r)},${n1(y)} Z" fill="url(#clsTreCol)"/>`;
      for (const f of [-0.62, -0.22, 0.18, 0.56]) s += seg([x + f * r, y + r * 0.46 * Math.sqrt(1 - f * f)], [x + f * rt, yt], 'rgba(95,80,55,.26)', 0.5);
      s += seg([x - rt, yt + 2.2], [x + rt, yt + 2.2], 'rgba(95,80,55,.4)', 0.55);
      s += `<path d="M${n1(x - rt)},${n1(yt)} C${n1(x - ra)},${n1(yt - 0.5)} ${n1(x - ra)},${n1(yt - 3.2)} ${n1(x - ra)},${n1(yt - 4.3)} L${n1(x + ra)},${n1(yt - 4.3)} C${n1(x + ra)},${n1(yt - 3.2)} ${n1(x + ra)},${n1(yt - 0.5)} ${n1(x + rt)},${n1(yt)} Z" fill="url(#clsTreCol)"/>`;
      const q = (ra * 2.1) / 64;
      return s + box(gx - q / 2, gy - q / 2, q, q, 4.2, '#ece6d8', z + h - 4.2);
    };
    const palmette = (p, k, c) => at(p, `<g transform="scale(${k})"><path d="M0,0 C-1.6,-2.6 -5.6,-3.4 -6,-7.6 C-3.4,-7.2 -1.9,-5.8 -1,-4.4 C-2.1,-7.4 -1.7,-10.6 0,-12.8 C1.7,-10.6 2.1,-7.4 1,-4.4 C1.9,-5.8 3.4,-7.2 6,-7.6 C5.6,-3.4 1.6,-2.6 0,0 Z" fill="${c}" stroke="${shade(c, -0.4)}" stroke-width=".55"/></g>`);

    // Amfora stojąca na ziemi w punkcie (gx, gy, z); k = skala (1 = 22 px).
    const standing = (gx, gy, k, c, sealed, z = 0) => {
      const [x, y] = P(gx, gy, z);
      return `<ellipse cx="${n1(x - 1.5)}" cy="${n1(y + 0.4)}" rx="${n1(5.6 * k)}" ry="${n1(2 * k)}" fill="rgba(35,22,8,.3)"/>` + at([x, y], `<g transform="scale(${k})">${amph(c, sealed)}</g>`);
    };
    // Amfora leżąca wzdłuż osi x, szyjką ku +x (w prawo w dół ekranu); (gx, gy, z) = czubek na osi naczynia.
    // Bez odbicia lustrzanego: malowane światło z lewej trafia po obrocie na wierzch naczynia (z odbiciem było pod spodem).
    const lying = (gx, gy, z, k, c, sealed) => at(P(gx, gy, z), `<g transform="rotate(116.57) scale(${n1(k * 1.08 * 100) / 100},${k})">${amph(c, sealed)}</g>`);

    // Drewniana kołyska: dwa legary, kliny i paliki; na niej piramida leżących amfor (rzędy wzdłuż y, od dołu).
    const cradle = (xt, ya, rows) => {
      const k = 1.18;
      const L = (21.8 * k) / U; // długość amfory w polach
      const SP = 0.27;
      const ZA = [9, 20.5, 32];
      const yb = ya + (rows[0] - 1) * SP;
      let s = '';
      for (const gx of [xt + 0.14, xt + L - 0.2]) {
        s += box(gx - 0.035, ya - 0.17, 0.07, yb - ya + 0.34, 3.2, WOOD_D);
        for (const gy of [ya - 0.17, yb + 0.17]) if (gy < yb) s += seg(P(gx, gy, 0), P(gx - 0.02, gy, 24), WOOD_D, 1.8);
      }
      const list = [];
      rows.forEach((n, r) => {
        for (let i = 0; i < n; i++) {
          const gy = ya + (r * SP) / 2 + i * SP;
          list.push({ gy, z: ZA[r], c: CLAY[(i * 3 + r * 2) % 4], sealed: (i + r) % 3 === 1 });
        }
      });
      list.sort((a, b) => a.gy + a.z / 40 - (b.gy + b.z / 40));
      for (const o of list) s += lying(xt + (o.gy - ya) * 0.03, o.gy, o.z, k, o.c, o.sealed);
      // paliki z przodu stosu (przed amforami)
      for (const gx of [xt + 0.14, xt + L - 0.2]) s += seg(P(gx, yb + 0.17, 0), P(gx + 0.02, yb + 0.17, 25), '#5c3a17', 1.9) + seg(P(gx, yb + 0.17, 23), P(gx + 0.02, yb + 0.17, 25.5), '#8b5a2b', 1.9);
      return s;
    };
    // Grzęda z piasku w drewnianej ramie; amfory wbite czubkami w piasek, część zapieczętowana.
    const sandBed = (xa, ya, w, d, cols, rowsN) => {
      let s = box(xa, ya, w, d, 3, '#9a7650') + poly(topQ(xa + 0.04, ya + 0.04, xa + w - 0.04, ya + d - 0.04, 3), '#dcc596');
      for (let t = ya + 0.12; t < ya + d - 0.06; t += 0.13) s += seg(P(xa + 0.07, t, 3), P(xa + w - 0.07, t, 3), 'rgba(140,110,60,.35)', 0.5);
      const list = [];
      for (let r = 0; r < rowsN; r++) for (let c = 0; c < cols; c++) list.push([xa + ((c + 0.5) * w) / cols, ya + ((r + 0.5) * d) / rowsN, r * cols + c]);
      list.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
      for (const [gx, gy, i] of list) {
        const [x, y] = P(gx, gy, 3);
        s += at([x, y + 2.6], `<g transform="scale(.96)">${amph(CLAY[(i * 5 + 1) % 4], i === 1 || i === 4)}</g>`);
        s += `<ellipse cx="${n1(x)}" cy="${n1(y + 0.3)}" rx="3.6" ry="1.4" fill="#d6bd8a"/><path d="M${n1(x - 3.4)},${n1(y + 0.5)} Q${n1(x)},${n1(y + 1.9)} ${n1(x + 3.4)},${n1(y + 0.5)}" fill="none" stroke="rgba(120,90,45,.45)" stroke-width=".6"/>`;
      }
      return s;
    };
    // Rząd stojących amfor w drewnianym stojaku (wzdłuż osi x).
    const rack = (xa, xb, gy, n) => {
      let s = seg(P(xa - 0.05, gy - 0.1, 8), P(xb + 0.05, gy - 0.1, 8), WOOD_D, 1.6);
      for (let i = 0; i < n; i++) {
        const t = xa + ((xb - xa) * i) / (n - 1);
        s += standing(t, gy, 0.86, CLAY[(i * 3 + Math.round(gy * 7)) % 4], (i + Math.round(gy * 3)) % 4 === 0);
      }
      s += seg(P(xa - 0.05, gy + 0.1, 7), P(xb + 0.05, gy + 0.1, 7), WOOD, 1.8);
      for (const t of [xa - 0.05, xb + 0.05]) s += seg(P(t, gy + 0.1, 0), P(t, gy + 0.1, 9), WOOD_D, 1.6) + seg(P(t, gy - 0.1, 0), P(t, gy - 0.1, 9), WOOD_D, 1.4);
      return s;
    };
    // Waga z brązu na drewnianym słupie; belka z szalkami i osią kołysze się (klasa turn), gdy ktoś waży.
    const scale = (gx, gy) => {
      const [x, y] = P(gx, gy);
      let s = defs('Brz') + A.shadow([x - 6, y + 1], 15, 4.5) + A.boxM(x0 + gx - 0.17, y0 + gy - 0.17, 0.34, 0.34, 4, '#9c8a6a', 0, 'stone', 'pave');
      s += `<rect x="${n1(x - 1.6)}" y="${n1(y - 45)}" width="3.2" height="43" fill="${WOOD_D}"/><rect x="${n1(x)}" y="${n1(y - 45)}" width="1.6" height="43" fill="#a8703a"/>`;
      let beam = '<path d="M-15,.8 L15,-.8" stroke="#8a6125" stroke-width="2.2" stroke-linecap="round"/><path d="M-15,.1 L15,-1.5" stroke="#ecc77d" stroke-width=".7"/>'
        + '<path d="M-2.4,.4 L0,6.4 L2.4,.2" fill="none" stroke="#8a6125" stroke-width="1"/>';
      for (const [px, py, load] of [[-15, 0.8, 'w'], [15, -0.8, 'c']]) {
        beam += `<path d="M${px},${py} L${px - 6.5},${py + 19} M${px},${py} L${px + 6.5},${py + 19} M${px},${py} L${px + 1},${py + 20}" stroke="#7a5a2a" stroke-width=".6"/>`;
        beam += `<path d="M${px - 7.6},${py + 19} Q${px},${py + 25} ${px + 7.6},${py + 19} Z" fill="url(#clsTreBrz)" stroke="#5e3f17" stroke-width=".5"/><ellipse cx="${px}" cy="${py + 19}" rx="7.6" ry="1.9" fill="#a8792f"/>`;
        if (load === 'w') beam += `<rect x="${px - 4}" y="${py + 15}" width="3.2" height="4" fill="#6d6f78"/><rect x="${px}" y="${py + 16.4}" width="2.6" height="2.8" fill="#80838c"/><rect x="${px + 2.8}" y="${py + 17.4}" width="2" height="1.8" fill="#6d6f78"/>`;
        else beam += `<ellipse cx="${px - 2.4}" cy="${py + 18}" rx="2.6" ry="1.2" fill="#d9dde0" stroke="#8d949b" stroke-width=".4"/><ellipse cx="${px + 1.6}" cy="${py + 17.4}" rx="2.6" ry="1.2" fill="#e6e9eb" stroke="#8d949b" stroke-width=".4"/><ellipse cx="${px}" cy="${py + 16.2}" rx="2.6" ry="1.2" fill="#f0f2f3" stroke="#8d949b" stroke-width=".4"/>`;
      }
      // oś wagi w grupie belki: obraca się wokół własnego środka, więc stoi w miejscu
      beam += '<circle cx="0" cy="-1.5" r="2.2" fill="url(#clsTreBrz)"/>';
      return s + at([x, y - 43], `<g class="turn">${beam}</g>`);
    };
    // Skrzynia z otwartym wiekiem, pełna srebrnych monet i sztab.
    const chest = (gx, gy, w = 0.46, d = 0.32, open = true) => {
      const xa = gx - w / 2;
      const ya = gy - d / 2;
      // malowana skrzynia: otwarta ze srebrem albo zamknięta, okuta (img/bla-chestO/C)
      const img = A.blaSprite?.(open ? 'chestO' : 'chestC', P(gx, gy + d / 2 + 0.02), open ? 25 : 21);
      if (img) return img;
      let s = poly([P(xa, ya, 11), P(xa + w, ya, 11), P(xa + w, ya - 0.06, 24), P(xa, ya - 0.06, 24)], '#5c3a17') + poly([P(xa + 0.03, ya - 0.01, 12), P(xa + w - 0.03, ya - 0.01, 12), P(xa + w - 0.03, ya - 0.06, 22.5), P(xa + 0.03, ya - 0.06, 22.5)], '#7a4e24');
      s += A.boxM(x0 + xa, y0 + ya, w, d, 11, '#8b5a2b', 0, 'plank');
      s += poly(topQ(xa + 0.03, ya + 0.03, xa + w - 0.03, ya + d - 0.03, 11), '#3a2412');
      for (let i = 0; i < 9; i++) {
        const [cx, cy] = P(xa + 0.07 + (i % 3) * (w - 0.14) / 2, ya + 0.07 + Math.floor(i / 3) * (d - 0.14) / 2, 11.6 + (i % 2));
        s += `<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="2.4" ry="1.2" fill="${i % 2 ? '#e6e9eb' : '#cfd4d8'}" stroke="#8d949b" stroke-width=".4"/>`;
      }
      s += poly([P(xa + 0.1, ya + 0.08, 12.5), P(xa + 0.3, ya + 0.08, 12.5), P(xa + 0.3, ya + 0.16, 12.5), P(xa + 0.1, ya + 0.16, 12.5)], '#dfe3e6');
      for (const t of [0.12, w - 0.12]) s += seg(P(xa + t, ya + d, 0), P(xa + t, ya + d, 11), '#45464e', 1.1);
      return s + seg(P(xa + w, ya + 0.08, 0), P(xa + w, ya + 0.08, 11), '#45464e', 1) + seg(P(xa + w, ya + d - 0.08, 0), P(xa + w, ya + d - 0.08, 11), '#45464e', 1);
    };

    // ---------- wymiary ----------
    const ZS = 9; // stylobat (trzy stopnie)
    const CH = 66;
    const ZT = ZS + CH; // 75
    const ZF = ZT + 7; // fryz
    const ZC = ZF + 8; // gzyms
    const ZR = ZC + 3.5; // okap
    const RH = 21;
    const WX0 = 1.6; // ściany celli
    const WX1 = 4.4;
    const WY0 = 0.5;
    const FY = 3.45; // czoło ant
    const CY = 3.28; // linia kolumn
    const DY = 3.02; // ściana z drzwiami

    // rozstawienie dziedzińca
    const CR_X = 0.14; // kołyska amfor (czubki)
    const CR_Y = 4.12;
    const BED = [4.8, 0.98, 0.54, 0.84];
    const RACKS = [[1.55, 2.6, 4.0, 5], [1.42, 2.47, 4.32, 5], [4.85, 5.35, 2.5, 3], [4.78, 5.28, 2.82, 3]];
    const COL = [5.45, 0.3]; // kolumna wotywna
    // skrzynie i stolik poza korytarzami, którymi silnik prowadzi od drzwi (środki pól (4,4), (4,5), (5,4))
    const CHESTS = [[5.2, 5.45, 0.46, 0.32], [4.95, 4.15, 0.42, 0.3]];
    const TABLE = [4.3, 5.8];
    const SCALE = [3.74, 4.28];

    const pieces = [];

    // ---------- teren: wszystkie duże cienie leżą tu, pod obiektami ----------
    let g = sBox(1.25, 0.15, 3.5, 3.65, 120, 0.18);
    // ubita ziemia przy stosach i ścieżki noszących
    for (const [gx, gy, rx, ry] of [[1.6, 4.75, 1.2, 0.45], [5.5, 2.0, 0.42, 1.1], [3.5, 4.75, 0.5, 0.35]]) {
      const [x, y] = P(gx, gy);
      g += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1((rx + ry) * 32)}" ry="${n1((rx + ry) * 14)}" fill="rgba(120,92,52,.09)"/>`;
    }
    // płyty przed schodami
    // g-antyk-budowle: płyty w malowanym kamieniu (paveT) z cieniem przy krawędzi zamiast kremowych równoległoboków
    for (let i = 0; i < 4; i++) {
      const q = [P(1.75 + i * 0.62, 3.82), P(2.33 + i * 0.62, 3.82), P(2.33 + i * 0.62, 4.32), P(1.75 + i * 0.62, 4.32)];
      g += poly(q, i % 2 ? '#b5a383' : '#ab9878') + poly(q, 'url(#paveT)') + seg(q[3], q[2], 'rgba(50,34,16,.28)', 1);
    }
    g += sBox(CR_X - 0.02, CR_Y - 0.2, 0.84, 1.18, 34, 0.17);
    g += sBox(BED[0], BED[1], BED[2], BED[3], 22, 0.15);
    for (const [xa, xb, gy] of RACKS) g += sBox(xa - 0.05, gy - 0.12, xb - xa + 0.1, 0.24, 18, 0.16);
    g += sBox(COL[0] - 0.2, COL[1] - 0.2, 0.4, 0.4, 80, 0.18);
    for (const [gx, gy, w, d] of CHESTS) g += sBox(gx - w / 2, gy - d / 2, w, d, 12, 0.2);
    g += sBox(TABLE[0] - 0.24, TABLE[1] - 0.16, 0.48, 0.32, 12, 0.18);
    pieces.push({ ground: true, s: g });

    // ---------- skarbiec ----------
    let s = defs('Col', 'Brz', 'Roof', 'Gold', 'Amp');
    s += boxM(1.25, 0.15, 3.5, 3.65, 3, DARK, 0, 'stone');
    s += boxM(1.35, 0.25, 3.3, 3.45, 3, '#cfc3a8', 3, 'stone') + boxM(1.45, 0.35, 3.1, 3.25, 3, '#ddd3bd', 6, 'stone');
    s += poly(topQ(1.45, 0.35, 4.55, 3.6, ZS), 'url(#paveT)');
    // g-antyk-budowle: lica stopni krepidomy w tym samym kamieniu co ściany (bla-tInscr), dolne w cieniu
    if (A.blaHas?.('tInscr')) for (const [bx, by, bw, bd, z, dk] of [[1.25, 0.15, 3.5, 3.65, 0, 0.3], [1.35, 0.25, 3.3, 3.45, 3, 0.22], [1.45, 0.35, 3.1, 3.25, 6, 0.14]]) {
      s += A.blaWalls('tInscr', x0 + bx, y0 + by, bw, bd, 3, z, { tile: 53, shade: dk + 0.12, lit: dk });
    }
    // ściany celli: tylna część zamknięta, boczne ściany wysunięte jako anty
    s += box(WX0, WY0, WX1 - WX0, DY - WY0, CH, STONE, ZS);
    s += box(WX0, DY, 0.26, FY - DY, CH, STONE, ZS);
    // g-antyk-budowle: anty z tego samego kafla co ściana boczna (bla-tInscr), żeby budowla była z jednego kamienia
    const INS = A.blaHas?.('tInscr');
    s += A.blaWalls?.(INS ? 'tInscr' : 'tAshlar', x0 + WX0, y0 + DY, 0.26, FY - DY, CH, ZS, { tile: INS ? 53 : 28, shade: 0.24 }) || '';
    // ściana z drzwiami w cieniu przedsionka (malowany kamień w cieniu; bez kafla płaski)
    s += INS ? A.blaFace('tInscr', fL(DY, WX0 + 0.26, WX1 - 0.26, ZS, ZT), 'L', P(0, DY, ZS), 53, 0.46) : poly(fL(DY, WX0 + 0.26, WX1 - 0.26, ZS, ZT), shade(STONE, -0.34));
    s += poly(fL(DY, WX0 + 0.26, WX1 - 0.26, ZT - 18, ZT), 'rgba(30,20,8,.22)');
    {
      // spiżowe drzwi: lewe skrzydło otwarte do środka, prawe zamknięte; w otwartej połowie poblask złota.
      // Poblask (klasa glow) świeci nad wypieczoną bitmapą, więc leży tylko tam, gdzie nic go nie zasłania:
      // przed prawą kolumną (jej lewa krawędź wypada na ścianie przy x ≈ 2.69).
      const DX = 2.78;
      const DW = 0.62;
      const X0 = DX - DW / 2 - 0.08;
      s += onL(DY, X0, ZS, (() => {
        const w = (DW + 0.16) * U;
        const wi = DW * U;
        const o = 0.08 * U;
        const xg = (2.66 - X0) * U; // koniec widocznej szpary
        const xR = o + wi / 2 + 0.5; // prawe skrzydło
        const ww = wi / 2 - 1;
        // malowane spiżowe wrota, lewe skrzydło uchylone na złoty blask (img/bla-doorTr2); poblask (glow) zostaje
        const img = A.blaRect?.('doorTr2', -2, -54.5, w + 4, 54.5);
        if (img) return img + `<path d="M${n1(o + 2.2)},-43.6 L${n1(xg)},-44 L${n1(xg)},-6.4 L${n1(o + 2.2)},-6.4 Z" fill="url(#clsTreGold)" opacity=".55" class="glow"/>`;
        let d = `<rect x="0" y="-50" width="${n1(w)}" height="50" fill="#e4dbc6"/><rect x="-2" y="-54.5" width="${n1(w + 4)}" height="4.5" fill="#efe9dc"/>`;
        d += `<rect x="${n1(o)}" y="-45" width="${n1(wi)}" height="45" fill="#1e140a"/>`;
        d += `<path d="M${n1(o)},-45 L${n1(o + 2.2)},-43.6 L${n1(o + 2.2)},-1 L${n1(o)},0 Z" fill="#5e3f17"/>`;
        d += `<path d="M${n1(o + 2.6)},-1.4 l2.6,-2.6 l2.6,2.6 Z M${n1(o + 4.6)},-2 l2.2,-3.4 l2.2,3.4 Z" fill="#e9c46a" opacity=".9"/><path d="M${n1(o + 2.8)},-.6 h5.4" stroke="#c9a24a" stroke-width="1.1"/>`;
        d += `<path d="M${n1(o + 2.2)},-43.6 L${n1(xg)},-44 L${n1(xg)},-6.4 L${n1(o + 2.2)},-6.4 Z" fill="url(#clsTreGold)" class="glow"/>`;
        d += `<rect x="${n1(xR)}" y="-44" width="${n1(ww)}" height="44" fill="url(#clsTreBrz)"/>`;
        for (const zz of [-40, -27, -14]) d += `<rect x="${n1(xR + 1.4)}" y="${zz}" width="${n1(ww - 2.8)}" height="10" fill="none" stroke="#6e4a1c" stroke-width=".7"/>`;
        for (const zz of [-35, -22, -9]) for (const xx of [xR + 2.6, xR + ww - 2.6]) d += `<circle cx="${n1(xx)}" cy="${zz}" r=".8" fill="#ecc77d"/>`;
        return d + `<circle cx="${n1(xR + 2.2)}" cy="-24" r="1.6" fill="none" stroke="#5e3f17" stroke-width=".9"/>`;
      })());
    }
    // ściana boczna (od strony +x): ortostaty i rzędy inskrypcji — zapisane rekordy
    s += poly(fR(WX1, WY0, FY, ZS, ZS + 13), shade(STONE, -0.13));
    // g-antyk-budowle: cokół ortostatów z tego samego kamienia, ciemniejszy (bez płaskiego szarego pasa)
    if (INS) s += onR(WX1, FY, ZS, A.blaBand('tInscr', 0, -13, (FY - WY0) * U, 13, { tile: 53, phase: 90, dark: 0.16 }));
    for (let t = WY0 + 0.42; t < FY - 0.1; t += 0.42) s += seg(P(WX1, t, ZS), P(WX1, t, ZS + 13), 'rgba(70,50,25,.3)', 0.6);
    s += seg(P(WX1, WY0, ZS + 13), P(WX1, FY, ZS + 13), 'rgba(70,50,25,.35)', 0.7);
    s += poly(fR(WX1, WY0, FY, ZS + 13, ZT), 'url(#stoneR)');
    // malowane ciosy gęsto zapisane inskrypcjami (kafel img/bla-tInscr), z cieniem pod gzymsem; bez kafla kreski niżej
    const ins = A.blaBand?.('tInscr', 0, -(ZT - ZS - 13), (FY - WY0) * U, ZT - ZS - 13);
    if (ins) s += onR(WX1, FY, ZS + 13, ins) + poly(fR(WX1, WY0, FY, ZT - 10, ZT), 'rgba(30,20,8,.22)') + poly(fR(WX1, WY0, FY, ZS, ZS + 5), 'rgba(40,25,10,.16)');
    for (let r = 0; r < (ins ? 0 : 9); r++) {
      const z = ZS + 18 + r * 5.2;
      let t = WY0 + 0.12;
      let k = r * 5;
      while (t < FY - 0.15) {
        const len = 0.05 + ((k * 37) % 11) / 100;
        s += seg(P(WX1 + 0.01, t, z), P(WX1 + 0.01, Math.min(t + len, FY - 0.12), z), 'rgba(80,55,28,.55)', 0.75);
        t += len + 0.035;
        k++;
      }
    }
    // anta po prawej (czoło i kapitel), kolumny między antami, anta po lewej
    s += box(WX1 - 0.26, DY, 0.26, FY - DY, CH, STONE, ZS);
    s += A.blaWalls?.(INS ? 'tInscr' : 'tAshlar', x0 + WX1 - 0.26, y0 + DY, 0.26, FY - DY, CH, ZS, { tile: INS ? 53 : 28, shade: 0.24 }) || '';
    s += poly(fL(FY, WX1 - 0.26, WX1, ZS, ZS + 13), shade(STONE, -0.3));
    s += doric(2.4, CY, ZS, CH, 5.6) + doric(3.12, CY, ZS, CH, 5.6);
    s += poly(fL(FY, WX0, WX0 + 0.26, ZS, ZS + 13), shade(STONE, -0.3));
    for (const xa of [WX0, WX1 - 0.26]) s += box(xa - 0.02, FY - 0.04, 0.3, 0.06, 4, '#efe9dc', ZT - 4);
    s += seg(P(WX1, DY, ZT - 4), P(WX1, FY, ZT - 4), 'rgba(90,70,40,.45)', 0.6);

    // belkowanie: architraw, fryz z tryglifami i metopami (z płaskorzeźbami), gzyms
    const EX0 = WX0 - 0.02;
    const EX1 = WX1 + 0.02;
    const EY0 = WY0 - 0.02;
    const EY1 = FY + 0.02;
    s += box(EX0, EY0, EX1 - EX0, EY1 - EY0, 7, MARBLE, ZT);
    s += seg(P(EX0, EY1, ZT + 5.8), P(EX1, EY1, ZT + 5.8), 'rgba(90,70,40,.45)', 0.6) + seg(P(EX1, EY0, ZT + 5.8), P(EX1, EY1, ZT + 5.8), 'rgba(120,95,60,.45)', 0.6);
    s += box(EX0, EY0, EX1 - EX0, EY1 - EY0, 8, '#e2dac9', ZF);
    const TW = 0.11;
    const trigL = [EX0 + TW / 2, 2.04, 2.4, 2.76, 3.12, 3.48, 3.84, EX1 - TW / 2];
    const frieze = A.blaHas?.('tDoric');
    if (frieze) {
      // malowany fryz dorycki (tryglify, metopy z tarczami lambdy) na obu licach
      s += onL(EY1, EX0, ZF, A.blaBand('tDoric', 0, -8, (EX1 - EX0) * U, 8, { dark: 0.14 })) + onR(EX1, EY1, ZF, A.blaBand('tDoric', 0, -8, (EY1 - EY0) * U, 8));
    }
    if (!frieze) trigL.forEach((c, i) => {
      s += poly(fL(EY1, c - TW / 2, c + TW / 2, ZF, ZF + 8), '#474d55') + seg(P(c, EY1, ZF + 0.8), P(c, EY1, ZF + 7.2), '#30353c', 0.6);
      const nx = trigL[i + 1];
      if (nx) {
        const m = (c + nx) / 2;
        s += onL(EY1, m, ZF + 7.5, `<path d="M-2.6,0 L-1.4,-4.6 L-2.4,-6.4 L-.6,-6.4 L.6,-3 L2.6,0 Z" fill="#cfc6b2" opacity=".85"/>`);
      }
    });
    for (let c = EY0 + TW / 2; !frieze && c < EY1; c += 0.36) s += poly(fR(EX1, c - TW / 2, c + TW / 2, ZF, ZF + 8), '#59606a') + seg(P(EX1, c, ZF + 0.8), P(EX1, c, ZF + 7.2), '#3c424b', 0.6);
    s += box(EX0 - 0.06, EY0 - 0.06, EX1 - EX0 + 0.12, EY1 - EY0 + 0.12, 3.5, '#efe9dc', ZC);
    if (frieze) s += onL(EY1 + 0.06, EX0 - 0.06, ZC, A.blaBand('tCornice', 0, -3.5, (EX1 - EX0 + 0.12) * U, 3.5, { dark: 0.16 })) + onR(EX1 + 0.06, EY1 + 0.06, ZC, A.blaBand('tCornice', 0, -3.5, (EY1 - EY0 + 0.12) * U, 3.5));
    s += poly(fR(EX1, EY0, EY1, ZC - 2, ZC), 'rgba(40,28,12,.22)') + poly(fL(EY1, EX0, EX1, ZC - 2, ZC), 'rgba(40,28,12,.25)');

    // dach: kalenica wzdłuż y, szczyt nad fasadą
    const RX0 = EX0 - 0.06;
    const RY0 = EY0 - 0.06;
    const RW = EX1 - EX0 + 0.12;
    const RD = EY1 - EY0 + 0.12;
    const O = 0.04;
    s += A.gableY(x0 + RX0, y0 + RY0, RW, RD, ZR, RH, ROOF, MARBLE, O);
    {
      const xm = RX0 + RW / 2;
      const xa = RX0 - O;
      const xb = RX0 + RW + O;
      const ya = RY0 - O;
      const yb = RY0 + RD + O;
      s += poly([P(xm, ya, ZR + RH), P(xm, yb, ZR + RH), P(xb, yb, ZR), P(xb, ya, ZR)], 'url(#clsTreRoof)');
      for (let t = ya + 0.1; t < yb - 0.05; t += 0.17) {
        s += seg(P(xm, t, ZR + RH), P(xb, t, ZR), 'rgba(255,205,170,.2)', 1.2) + seg(P(xm, t + 0.035, ZR + RH), P(xb, t + 0.035, ZR), 'rgba(60,16,4,.28)', 0.7);
        s += seg(P(xm, t, ZR + RH), P(xa, t, ZR), 'rgba(255,215,180,.2)', 1.1);
      }
      s += seg(P(xm, ya, ZR + RH + 1), P(xm, yb, ZR + RH + 1), shade(ROOF, -0.25), 3) + seg(P(xm, ya, ZR + RH + 1.8), P(xm, yb, ZR + RH + 1.8), shade(ROOF, 0.12), 1.1);
      for (let t = ya + 0.16; t < yb - 0.1; t += 0.29) s += A.blaSprite?.('antefix', P(xb, t, ZR + 0.6), 6.2) || at(P(xb, t, ZR), '<path d="M-1.8,.6 L-1.8,-1.8 C-2,-3.8 -.9,-5 0,-5.6 C.9,-5 2,-3.8 1.8,-1.8 L1.8,.6 Z" fill="#e7dfcd" stroke="#9c8f74" stroke-width=".5"/>');
      // tympanon: malowana płaskorzeźba (spór o trójnóg delficki, dary), img/bla-tyTreasury; bez obrazu wektor
      const tyL = (xb - xa) * U;
      const ty = A.blaShape?.('tyTreasury', `M0,0 H${n1(tyL)} L${n1(tyL / 2)},${-RH} Z`);
      if (ty) s += onL(yb, xa, ZR, ty + `<path d="M0,0 H${n1(tyL)} L${n1(tyL / 2)},${-RH} Z" fill="rgba(36,22,8,.12)"/>`);
      else {
      s += poly([P(xa + 0.16, yb, ZR + 2.2), P(xb - 0.16, yb, ZR + 2.2), P(xm, yb, ZR + RH - 3.6)], '#7f8b93');
      s += poly([P(xa, yb, ZR), P(xm, yb, ZR + RH), P(xm, yb, ZR + RH - 3.6), P(xa + 0.16, yb, ZR + 2.2)], '#e6dfcf');
      s += poly([P(xb, yb, ZR), P(xm, yb, ZR + RH), P(xm, yb, ZR + RH - 3.6), P(xb - 0.16, yb, ZR + 2.2)], '#ddd5c3');
      s += poly([P(xa, yb, ZR), P(xb, yb, ZR), P(xb, yb, ZR + 2.2), P(xa, yb, ZR + 2.2)], '#e2dbcc');
      const fig = (dx, f) => `<g transform="translate(${dx},0) scale(${f * 0.44},.44)">${figOnly(A.warrior({ palette: 'marble', shield: '#e7e0d1', tool: '' }))}</g>`;
      s += onL(yb, xm, ZR + 2.2, `<path d="M-4,0 L-1.6,-7 M4,0 L1.6,-7 M0,0 L0,-7" stroke="${GOLD}" stroke-width="1"/><path d="M-5,-7 Q0,-3.6 5,-7 Z" fill="${GOLD}" stroke="#8a6125" stroke-width=".4"/><path d="M-4,-8.6 C-4.4,-10.6 -2.6,-11.6 -2,-9.6 M4,-8.6 C4.4,-10.6 2.6,-11.6 2,-9.6" fill="none" stroke="${GOLD}" stroke-width=".8"/>`
        + fig(-12, 1) + fig(12, -1));
      }
      const ap = P(xm, yb, ZR + RH);
      s += (A.blaSprite?.('acro', [ap[0], ap[1] + 1.5], 14) || palmette(ap, 0.95, GOLD)) + (A.blaSprite?.('acroA', P(xa, yb, ZR + 1), 10) || palmette(P(xa, yb, ZR), 0.6, GOLD))
        + (A.blaSprite?.('acroB', P(xb, yb, ZR + 1), 10) || palmette(P(xb, yb, ZR), 0.6, GOLD));
    }
    pieces.push({ d: x0 + 3 + y0 + 1.9, s });

    // ---------- dziedziniec: amfory, waga, skrzynie ----------
    // Długie stojaki sortujemy po lewym (tylnym) końcu, żeby noszący przed nimi był rysowany na wierzchu.
    pieces.push({ d: x0 + 0.5 + y0 + 4.1, s: defs('Amp') + cradle(CR_X, CR_Y, [4, 3, 2]) });
    for (const [xa, xb, gy, n] of RACKS) pieces.push({ d: x0 + xa + y0 + gy, s: defs('Amp') + rack(xa, xb, gy, n) });
    pieces.push({ d: x0 + BED[0] + 0.15 + y0 + BED[1] + 0.2, s: defs('Amp') + sandBed(...BED, 2, 3) });
    pieces.push({ d: x0 + SCALE[0] + y0 + SCALE[1], s: scale(...SCALE) });
    {
      // trójnóg wotywny z brązu obok kolumny (img/bla-tripod)
      const tri = A.blaSprite?.('tripod', P(5.74, 0.76), 30, { shadow: 7 });
      if (tri) pieces.push({ d: x0 + 5.74 + y0 + 0.76, s: tri });
      // kolumna wotywna ze sfinksem (jak sfinks Naksyjczyków w Delfach)
      const [gx, gy] = COL;
      let c = defs('Col') + box(gx - 0.2, gy - 0.2, 0.4, 0.4, 5, '#b8ad96') + box(gx - 0.14, gy - 0.14, 0.28, 0.28, 3, '#d9ccb0', 5);
      const [x, y] = P(gx, gy, 8);
      const vot = A.blaShaft?.('I', x, y, y - 57.4, 4.4, 3.6);
      if (vot) c += vot + A.blaCap('capI', x, y - 56.6, 17, 6.2);
      else {
      c += `<path d="M${n1(x - 4.4)},${n1(y)} L${n1(x - 3.6)},${n1(y - 58)} L${n1(x + 3.6)},${n1(y - 58)} L${n1(x + 4.4)},${n1(y)} Z" fill="url(#clsTreCol)"/>`;
      for (const f of [-0.5, 0, 0.5]) c += seg([x + f * 4.4, y], [x + f * 3.6, y - 58], 'rgba(95,80,55,.24)', 0.5);
      c += `<path d="M${n1(x - 7.4)},${n1(y - 62)} H${n1(x + 7.4)} V${n1(y - 59.4)} Q${n1(x)},${n1(y - 56)} ${n1(x - 7.4)},${n1(y - 59.4)} Z" fill="#efe9dc"/><circle cx="${n1(x - 6)}" cy="${n1(y - 59.6)}" r="1.8" fill="#e4dccb" stroke="#a89c84" stroke-width=".5"/><circle cx="${n1(x + 6)}" cy="${n1(y - 59.6)}" r="1.8" fill="#f1ece1" stroke="#a89c84" stroke-width=".5"/>`;
      }
      c += box(gx - 0.12, gy - 0.12, 0.24, 0.24, 2.5, '#e9e2d2', 70.5);
      c += at([x, y - 65], '<path d="M-7,0 L-6.4,-6 C-6,-8.4 -3,-9 -1,-8 L3.4,-8.6 L4,-14 C4.4,-17 7.6,-17.6 8.6,-15 L8.4,-11.6 L6.6,-8.4 L7.4,0 Z" fill="#e2dccd"/>'
        + '<path d="M-6.4,-6 C-9,-10 -12,-14 -9,-19 C-7,-15 -4.6,-11 -1,-8 Z" fill="#cfc6b2"/><path d="M-4.4,-8.4 C-6,-12 -7.4,-15 -6,-18" fill="none" stroke="#b8ae98" stroke-width=".6"/>'
        + '<circle cx="6.6" cy="-14.8" r=".6" fill="#7f7563"/><path d="M4.6,0 V-5 M6.8,0 V-5" stroke="#bdb4a0" stroke-width="1.2"/>');
      pieces.push({ d: x0 + gx + y0 + gy, s: c });
    }
    CHESTS.forEach(([gx, gy, w, d], i) => pieces.push({ d: x0 + gx + y0 + gy, s: chest(gx, gy, w, d, i === 0) }));
    {
      // stolik rachmistrza: woskowe tabliczki z zapisami i rylec
      const [gx, gy] = TABLE;
      let t = '';
      for (const [dx, dy] of [[-0.2, -0.12], [0.2, -0.12], [-0.2, 0.12], [0.2, 0.12]]) t += box(gx + dx - 0.025, gy + dy - 0.025, 0.05, 0.05, 10, WOOD_D);
      t += box(gx - 0.24, gy - 0.16, 0.48, 0.32, 2, WOOD, 10);
      t += poly(topQ(gx - 0.18, gy - 0.1, gx - 0.02, gy + 0.1, 12.1), '#6b4421') + poly(topQ(gx - 0.165, gy - 0.085, gx - 0.035, gy + 0.085, 12.2), '#d6ad57');
      t += poly(topQ(gx + 0.02, gy - 0.1, gx + 0.18, gy + 0.1, 12.1), '#6b4421') + poly(topQ(gx + 0.035, gy - 0.085, gx + 0.165, gy + 0.085, 12.2), '#d6ad57');
      for (const k of [-0.05, 0, 0.05]) t += seg(P(gx - 0.15, gy + k, 12.3), P(gx - 0.05, gy + k, 12.3), '#7a5a2c', 0.5) + seg(P(gx + 0.05, gy + k, 12.3), P(gx + 0.15, gy + k, 12.3), '#7a5a2c', 0.5);
      t += seg(P(gx + 0.06, gy + 0.16, 12.5), P(gx + 0.22, gy + 0.02, 12.5), '#2a1a0c', 0.8);
      pieces.push({ d: x0 + gx + y0 + gy, s: t });
    }
    pieces.push({ d: x0 + 0.5 + y0 + 5.6, s: defs('Amp') + standing(0.5, 5.6, 1.05, '#9a4e2a', true) + standing(0.76, 5.76, 0.95, '#b5602f', false) });
    return A.blaWarm ? A.blaWarm(pieces) : pieces;
  }

  (window.Places = window.Places || {}).treasury = {
    name: 'Skarbiec',
    sub: 'bazy danych',
    plot: [6, 6],
    ground: [{ rect: [0, 3, 6, 3], type: 'paved' }, { rect: [5, 0, 1, 3], type: 'dirt' }],
    block: [[1, 0, 4, 4], [0, 4, 1, 1], [5, 0, 1, 1]],
    door: [3, 5],
    // dwóch nosi amfory między stosami, trzeci waży przy wadze; trzeci zaczyna od przodu pętli, żeby nie iść przez stylobat
    spots: [
      { x: 1.5, y: 4.74, face: 1, act: 'treasury', loop: [[1.5, 4.74], [2.55, 4.88]] },
      { x: 3.42, y: 4.64, face: 1, act: 'treasury', role: 'scale' }, // ważący przy wadze (rig/clips/treasury.js)
      { x: 5.62, y: 3.15, face: -1, act: 'treasury', loop: [[5.62, 3.15], [5.6, 1.4]] },
    ],
    sign: [3.0, 1.9, 142],
    draw,
  };
})();
