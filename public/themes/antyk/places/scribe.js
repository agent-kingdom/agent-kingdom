'use strict';
// Pisarnia: niski joński portyk pisarzy wzdłuż tylnej krawędzi (malowana ściana, stojaki tabliczek, wielka bielona tablica ogłoszeń),
// przed nim dziedziniec z pulpitami, sznur z suszącymi się arkuszami papirusu i herma Hermesa przy wejściu.
(() => {
  const MARBLE = '#e2d3b6'; // ciepły poros lakoński (bez wybielonego marmuru)
  const LIME = '#cdb88f';
  const STEP = '#cfc3a8';
  const OCHRE = '#9a5139'; // czerwona ochra ściany portyku (w cieniu)
  const DADO = '#5c2a1d'; // ciemny malowany cokół
  const ROOF = '#a8573a';
  const WOOD = '#8b5a2b';
  const WOOD_D = '#6b4421';
  const BLUE = '#6e3a2a'; // ciemna ochra fryzu i tympanonu (Sparta bez błękitu egipskiego)
  const CRIMSON = '#8f1a17';
  const GOLD = '#d9b25d';
  const WAX = '#d6ad57';
  const PAPER = '#f0e8d2';
  const INK = 'rgba(52,36,22,.62)';

  // Trzon kolumny oświetlony z prawej (gCol z art.js jest jasny z lewej, więc nie pasuje do reszty miasta).
  const DEFS = '<defs>'
    + '<linearGradient id="clsScrCol" x1="0" x2="1"><stop offset="0" stop-color="#a09480"/><stop offset=".3" stop-color="#d2c8b3"/><stop offset=".68" stop-color="#f6f1e7"/><stop offset="1" stop-color="#d9d0bd"/></linearGradient>'
    + '</defs>';

  // Wymiary portyku (współrzędne działki).
  const KX0 = 0.3; // krepida: tył i lewy bok
  const KX1 = 5.7; // krepida: prawy bok (dolny stopień)
  const KY0 = 0.3;
  const KY1 = 2.35; // krepida: przód (dolny stopień)
  const ZS = 12; // stylobat (trzy stopnie po 4 px)
  const HY0 = 0.45; // tył sali za portykiem
  const HY1 = 1.35; // lico sali = tylna ściana portyku
  const AX0 = 0.45; // anta po lewej
  const AX1 = 0.75;
  const EX0 = 5.1; // ściana szczytowa po prawej
  const EX1 = 5.4;
  const CY = 1.9; // oś kolumnady
  const FY = 2.05; // lico belkowania
  const ZC = 70; // górna krawędź kapiteli
  const ZA = 76; // architraw
  const ZF = 82; // fryz
  const ZE = 85; // gzyms i okap
  const RH = 19; // wysokość dachu
  const COLS = [1.475, 2.2, 2.925, 3.65, 4.375];
  const SEG = [0.3, 2.1, 3.9, 5.75]; // odcinki głębi wzdłuż x

  // Stanowiska skrybów: pulpit z prawej, lekko z tyłu (skryba jest rysowany przed nim).
  const SPOTS = [
    { x: 1.05, y: 3.35, face: 1, act: 'scribe' },
    { x: 2.45, y: 3.1, face: 1, act: 'scribe' },
    { x: 3.85, y: 3.25, face: 1, act: 'scribe' },
    { x: 5.2, y: 3.05, face: 1, act: 'scribe' },
  ];

  function draw(x0, y0, A) {
    const { poly, seg, n1, shade, at } = A;
    const P = (x, y, h = 0) => A.iso(x0 + x, y0 + y, h);
    const fL = (Y, x1, x2, z1, z2) => A.faceL(y0 + Y, x0 + x1, x0 + x2, z1, z2);
    const fR = (X, y1, y2, z1, z2) => A.faceR(x0 + X, y0 + y1, y0 + y2, z1, z2);
    const topQ = (x1, y1, x2, y2, z) => A.topQ(x0 + x1, y0 + y1, x0 + x2, y0 + y2, z);
    const box = (x, y, w, d, h, c, z = 0) => A.box(x0 + x, y0 + y, w, d, h, c, z);
    const boxM = (x, y, w, d, h, c, z = 0, m = 'stone', t = null) => A.boxM(x0 + x, y0 + y, w, d, h, c, z, m, t);
    // Rysunek 2D na płaszczyźnie ściany lewej (y = Y, oś u wzdłuż +x) albo prawej (x = X, oś u wzdłuż −y); 1 jednostka = 1 px, v w dół.
    const onL = (Y, x, z, inner) => { const [sx, sy] = P(x, Y, z); return `<g transform="matrix(.894,.447,0,1,${n1(sx)},${n1(sy)})">${inner}</g>`; };
    const onR = (X, y, z, inner) => { const [sx, sy] = P(X, y, z); return `<g transform="matrix(.894,-.447,0,1,${n1(sx)},${n1(sy)})">${inner}</g>`; };
    const U = 35.78; // długość pola wzdłuż ściany w px
    const xy = (p) => `${n1(p[0])},${n1(p[1])}`;
    const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
    const line = (pts, stroke, w = 1, extra = '') => `<polyline points="${pts.map(xy).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
    const ell = (p, rx, ry, fill, extra = '') => `<ellipse cx="${n1(p[0])}" cy="${n1(p[1])}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${fill}"${extra}/>`;
    const circ = (p, r, fill, extra = '') => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${n1(r)}" fill="${fill}"${extra}/>`;
    const palmette = (p, k, c) => at(p, `<g transform="scale(${k})"><path d="M0,0 C-1.6,-2.6 -5.6,-3.4 -6,-7.6 C-3.4,-7.2 -1.9,-5.8 -1,-4.4 C-2.1,-7.4 -1.7,-10.6 0,-12.8 C1.7,-10.6 2.1,-7.4 1,-4.4 C1.9,-5.8 3.4,-7.2 6,-7.6 C5.6,-3.4 1.6,-2.6 0,0 Z" fill="${c}" stroke="${shade(c, -0.4)}" stroke-width=".55"/></g>`);
    // Wiersze pisma: n linijek o różnej długości (deterministycznie), w układzie płaszczyzny ściany.
    const writing = (u0, v0, w, n, dv, seed, col = INK, sw = 0.75) => {
      let s = '';
      for (let i = 0; i < n; i++) {
        const len = w * (0.55 + (((seed + i) * 37) % 9) / 20);
        s += `<path d="M${n1(u0)},${n1(v0 + i * dv)}h${n1(len)}" stroke="${col}" stroke-width="${sw}"/>`;
      }
      return s;
    };

    const pieces = [];
    const add = (gx, gy, s) => pieces.push({ d: x0 + gx + y0 + gy, s });

    // ---------- teren ----------
    {
      let g = A.shadowBox(x0 + KX0, y0 + KY0, KX1 - KX0, KY1 - KY0, 60, 0.14);
      // cień kontaktowy u stóp krepidy
      g += seg(P(KX0, KY1), P(KX1, KY1), 'rgba(30,20,10,.32)', 3) + seg(P(KX1, KY0), P(KX1, KY1), 'rgba(30,20,10,.26)', 3);
      // ścieżka z płyt od wejścia do schodów portyku
      for (let i = 0; i < 6; i++) {
        const gy = 5.62 - i * 0.5;
        const gx = 3.42 - i * 0.1;
        g += poly([P(gx - 0.24, gy - 0.22), P(gx + 0.24, gy - 0.22), P(gx + 0.24, gy + 0.22), P(gx - 0.24, gy + 0.22)], i % 2 ? '#d8ccb2' : '#cdbfa3', ' stroke="rgba(120,100,70,.35)" stroke-width=".6"');
      }
      // wytarte płyty przy pulpitach i plamy atramentu
      for (const sp of SPOTS) {
        g += ell(P(sp.x + 0.12, sp.y - 0.1), 22, 9, 'rgba(120,98,66,.12)');
        g += ell(P(sp.x + 0.4, sp.y - 0.12), 1.8, 0.9, 'rgba(30,22,16,.45)') + ell(P(sp.x + 0.47, sp.y - 0.2), 1, 0.5, 'rgba(30,22,16,.4)');
      }
      // cień sznura z papirusami
      g += seg(P(0.25, 3.7), P(0.25, 5.55), 'rgba(40,28,12,.16)', 4);
      pieces.push({ ground: true, s: g });
    }

    // ---------- krepida i stylobat (niski kawałek, rysowany przed wszystkim) ----------
    {
      let s = DEFS;
      for (let i = 0; i < 3; i++) {
        const xb = KX1 - i * 0.1;
        const yb = KY1 - i * 0.1;
        s += i ? boxM(KX0, KY0, xb - KX0, yb - KY0, 4, i === 2 ? '#d8cdb4' : STEP, i * 4, 'stone') : boxM(KX0, KY0, xb - KX0, yb - KY0, 4, shade(STEP, -0.08), 0, 'stone');
      }
      s += poly(topQ(KX0, KY0, KX1 - 0.2, KY1 - 0.2, ZS), 'url(#paveT)');
      // posadzka portyku w cieniu dachu
      s += poly(topQ(AX1, HY1, EX0, FY, ZS), 'rgba(40,24,12,.2)');
      pieces.push({ d: x0 + y0 + 2.25, s });
    }

    // ---------- kolumna jońska ----------
    // Baza z torusem, żłobiony trzon (światło z prawej), kapitel z wolutami w płaszczyźnie kolumnady.
    const ionic = (gx, gy, z, h) => {
      const [x, y] = P(gx, gy, z);
      const r = 4.6;
      let c = ell([x - 2.5, y + 0.6], r * 1.9, r * 0.62, 'rgba(30,18,8,.28)');
      c += ell([x, y - 0.8], r * 1.5, r * 0.62, '#bdb29b') + ell([x, y - 2.2], r * 1.32, r * 0.55, '#e9e2d3') + ell([x, y - 3.4], r * 1.12, r * 0.45, '#d9d0bd');
      const yb = y - 3.4;
      const yt = y - h + 7;
      // malowany trzon z kanelurami i kapitel z wolutami (art.js, img/bla-*); bez obrazu wektor niżej
      const painted = A.blaShaft?.('I', x, yb, yt, r, r * 0.86);
      if (painted) return c + painted + A.blaCap('capI', x, yt + 1.2, r * 4.6, 8.4) + box(gx - 0.17, gy - 0.12, 0.34, 0.26, 2.2, '#f3eee3', z + h - 2.2);
      c += path(`M${n1(x - r)},${n1(yb)} L${n1(x - r * 0.86)},${n1(yt)} L${n1(x + r * 0.86)},${n1(yt)} L${n1(x + r)},${n1(yb)} Z`, 'url(#clsScrCol)');
      for (const f of [-0.62, -0.25, 0.12, 0.48]) c += seg([x + f * r, yb - 1], [x + f * r * 0.86, yt + 1.2], 'rgba(95,80,55,.3)', 0.55);
      c += ell([x, yt + 0.4], r * 0.95, r * 0.36, '#ddd4c1');
      // kapitel: echinus, poduszka z wolutami, abakus
      c += onL(gy + 0.1, gx, z + h - 7.2, '<path d="M-6,0 Q0,2.4 6,0 L6,-2 L-6,-2 Z" fill="#d6cdb9"/>'
        + '<path d="M-5,-.6 h2 M-1,-.6 h2 M3,-.6 h2" stroke="#a89a7c" stroke-width=".6"/>'
        + '<path d="M-10.5,-2 H10.5 V-4.8 H-10.5 Z" fill="#e6dfcf"/><path d="M-10.5,-3.4 H10.5" stroke="#b4a88e" stroke-width=".45"/>'
        + '<circle cx="-9.2" cy="-2.2" r="3" fill="#ece6d8" stroke="#9f9175" stroke-width=".6"/><circle cx="-9.2" cy="-2.2" r="1.5" fill="none" stroke="#9f9175" stroke-width=".5"/><circle cx="-9.2" cy="-2.2" r=".55" fill="#8f8270"/>'
        + '<circle cx="9.2" cy="-2.2" r="3" fill="#f4efe4" stroke="#9f9175" stroke-width=".6"/><circle cx="9.2" cy="-2.2" r="1.5" fill="none" stroke="#9f9175" stroke-width=".5"/><circle cx="9.2" cy="-2.2" r=".55" fill="#8f8270"/>');
      c += box(gx - 0.17, gy - 0.12, 0.34, 0.26, 2.2, '#f3eee3', z + h - 2.2);
      return c;
    };

    // ---------- tylna ściana portyku: elementy na licu sali ----------
    // Stojak z tabliczkami woskowymi na ścianie.
    const rack = (xa, xb) => {
      const Y = HY1 + 0.015;
      // malowany stojak z tabliczkami woskowymi (img/bla-rackTab), nieco szerszy niż wektor, w proporcji obrazu
      const wr = (xb - xa + 0.24) * U;
      const img = A.blaRect?.('rackTab', 0, -wr * 0.97, wr, wr * 0.97);
      if (img) return poly(fL(Y, xa - 0.12, xb + 0.12, ZS + 4, ZS + 6 + wr * 0.97), 'rgba(20,10,4,.2)') + onL(Y + 0.01, xa - 0.12, ZS + 6, img);
      let s = poly(fL(Y, xa, xb, ZS + 1, ZS + 36), 'rgba(20,10,4,.22)');
      for (const t of [xa, xb - 0.05]) s += poly(fL(Y + 0.01, t, t + 0.05, ZS, ZS + 37), WOOD_D);
      for (let r = 0; r < 3; r++) {
        const z = ZS + 3 + r * 11;
        s += poly(fL(Y + 0.012, xa, xb, z, z + 1.6), shade(WOOD, -0.18));
        // tabliczki stojące na półce: drewniana rama i żółty wosk, czasem otwarty dyptyk
        let t = xa + 0.07;
        let k = r * 3;
        while (t < xb - 0.12) {
          const w = (k % 4 === 1) ? 0.15 : 0.085;
          const hgt = 7 + ((k * 5) % 3);
          s += poly(fL(Y + 0.014, t, t + w, z + 1.6, z + 1.6 + hgt), '#6b4524');
          s += poly(fL(Y + 0.016, t + 0.012, t + w - 0.012, z + 2.6, z + 0.6 + hgt), k % 3 === 2 ? '#b98f45' : WAX);
          if (w > 0.1) s += seg(P(t + w / 2, Y + 0.016, z + 2.4), P(t + w / 2, Y + 0.016, z + 1 + hgt), '#5a3a1c', 0.6);
          t += w + 0.025;
          k++;
        }
      }
      s += poly(fL(Y + 0.012, xa - 0.02, xb + 0.02, ZS + 36, ZS + 38), shade(WOOD, -0.05));
      return s;
    };
    // Drzwi do sali: kamienna futryna, ciemne wnętrze, uchylone skrzydło.
    const doorway = (xa, xb) => {
      const Y = HY1 + 0.012;
      // malowane wąskie drzwi z porosu, skrzydło uchylone (img/bla-doorNar)
      const img = A.blaRect?.('doorNar', 0, -48, (xb - xa + 0.06) * U, 48);
      if (img) return poly(fL(Y, xa - 0.05, xb + 0.05, ZS, ZS + 3), 'rgba(20,10,4,.2)') + onL(Y + 0.004, xa - 0.03, ZS, img);
      let s = poly(fL(Y, xa - 0.05, xb + 0.05, ZS, ZS + 44), '#cbbfa6');
      s += poly(fL(Y + 0.002, xa, xb, ZS, ZS + 40), '#211409');
      s += poly(fL(Y + 0.004, xa + 0.04, xa + 0.13, ZS, ZS + 38), '#3a2614');
      s += poly(fL(Y + 0.006, xb - 0.15, xb, ZS, ZS + 40), WOOD) + seg(P(xb - 0.075, Y + 0.008, ZS + 2), P(xb - 0.075, Y + 0.008, ZS + 38), shade(WOOD, -0.3), 0.6);
      for (const z of [ZS + 9, ZS + 30]) s += seg(P(xb - 0.14, Y + 0.008, z), P(xb - 0.01, Y + 0.008, z), '#45464e', 1);
      s += poly(fL(Y + 0.006, xa - 0.08, xb + 0.08, ZS + 44, ZS + 47), '#ddd3bd');
      return s;
    };
    // Mała bielona tablica z ogłoszeniami na ścianie portyku.
    const board = (xa, xb, za, zb, seed) => {
      const Y = HY1 + 0.014;
      // malowana bielona tablica z pismem (img/bla-board)
      const img = A.blaRect?.('board', 0, -(zb - za), (xb - xa) * U, zb - za);
      if (img) return poly(fL(Y, xa + 0.04, xb + 0.06, za - 1.5, zb), 'rgba(20,10,4,.18)') + onL(Y + 0.004, xa, za, img);
      let s = poly(fL(Y, xa - 0.04, xb + 0.04, za - 1.5, zb + 1.5), WOOD_D);
      s += poly(fL(Y + 0.002, xa, xb, za, zb), '#d9d1bd');
      const w = (xb - xa) * U;
      s += onL(Y + 0.004, xa, zb, `<path d="M3,3.4h${n1(w * 0.55)}" stroke="${CRIMSON}" stroke-width="1"/>` + writing(3, 6.6, w - 7, Math.floor((zb - za - 8) / 2.6), 2.6, seed, 'rgba(52,36,22,.55)', 0.6));
      return s;
    };
    // Przypięte arkusze papirusu.
    const sheets = (xa, n, seed) => {
      const Y = HY1 + 0.014;
      let s = '';
      for (let i = 0; i < n; i++) {
        const u = xa + i * 0.17;
        const z = ZS + 18 + ((seed + i * 7) % 3) * 4;
        const img = A.blaRect?.(`sheet${1 + ((seed + i) % 4)}`, 0, -8.6, 6.6, 8.6);
        if (img) { s += onL(Y, u, z + 10, `<g transform="rotate(${((seed + i) % 3) - 1.2})">${img}</g>`); continue; }
        s += onL(Y, u, z + 12, `<g transform="rotate(${((seed + i) % 3) - 1.2})"><rect x="0" y="0" width="5.4" height="11" fill="#d8cdb2"/>${writing(0.8, 2, 3.8, 4, 2.2, seed + i, 'rgba(52,36,22,.5)', 0.5)}<circle cx="2.7" cy=".8" r=".6" fill="#45464e"/></g>`);
      }
      return s;
    };
    const WALL = [
      { x: 1.2, draw: () => rack(0.93, 1.52) },
      { x: 1.85, draw: () => doorway(1.68, 2.03) },
      { x: 2.6, draw: () => (A.blaHas?.('board') ? board(2.12, 2.98, ZS + 16, ZS + 35, 3) : board(2.36, 2.88, ZS + 14, ZS + 34, 3)) },
      { x: 3.25, draw: () => sheets(3.02, 4, 2) + board(3.18, 3.5, ZS + 9, ZS + 15, 8) },
      { x: 4.2, draw: () => doorway(4.02, 4.37) },
      { x: 4.75, draw: () => rack(4.52, 5.05) },
    ];
    const backWall = (wa, wb) => {
      const Y = HY1;
      let s = poly(fL(Y, wa, wb, ZS, ZC), OCHRE);
      s += poly(fL(Y, wa, wb, ZS, ZS + 7), DADO) + poly(fL(Y, wa, wb, ZS + 7, ZS + 8.2), '#cdb88f');
      s += poly(fL(Y, wa, wb, ZC - 8, ZC), shade(OCHRE, -0.25)) + poly(fL(Y, wa, wb, ZC - 9.2, ZC - 8), '#cdb88f');
      for (const f of WALL) if (f.x >= wa && f.x < wb) s += f.draw();
      // cień belkowania i dachu, gęstniejący ku górze, oraz cień kontaktowy przy posadzce
      s += poly(fL(Y + 0.02, wa, wb, 34, 41), 'rgba(24,12,5,.1)') + poly(fL(Y + 0.02, wa, wb, 41, 47), 'rgba(24,12,5,.18)') + poly(fL(Y + 0.02, wa, wb, 47, ZC), 'rgba(24,12,5,.27)');
      s += poly(fL(Y + 0.02, wa, wb, ZS, ZS + 3), 'rgba(20,10,4,.22)');
      return s;
    };

    // ---------- anta po lewej: tabliczki zawieszone na kołkach ----------
    const leftAnta = () => {
      let s = boxM(AX0, HY1, AX1 - AX0, FY - HY1, ZC - ZS, LIME, ZS, 'stone');
      s += A.blaWalls?.('tAshlar', x0 + AX0, y0 + HY1, AX1 - AX0, FY - HY1, ZC - ZS, ZS, { tile: 26 }) || '';
      s += poly(fL(FY, AX0, AX1, ZS, ZC), shade(MARBLE, -0.24)) + poly(fL(FY, AX0, AX1, ZS, ZS + 6), shade(MARBLE, -0.32));
      s += box(AX0 - 0.03, FY - 0.06, AX1 - AX0 + 0.06, 0.09, 4, '#efe9dc', ZC - 4);
      // na wewnętrznym licu (oświetlonym): malowane pole i trzy tabliczki na sznurkach
      s += poly(fR(AX1 + 0.005, HY1 + 0.08, FY - 0.08, ZS + 8, ZS + 50), '#a8664a') + poly(fR(AX1 + 0.006, HY1 + 0.08, FY - 0.08, ZS + 8, ZS + 14), '#6e3424');
      for (const [yy, z, w] of [[1.55, 40, 0.13], [1.72, 34, 0.15], [1.88, 41, 0.11]]) {
        s += seg(P(AX1 + 0.01, yy, ZS + 50), P(AX1 + 0.01, yy, z + 9), '#3a2a1a', 0.5) + circ(P(AX1 + 0.01, yy, ZS + 50), 0.9, '#45464e');
        s += poly(fR(AX1 + 0.012, yy - w / 2, yy + w / 2, z - 9, z + 9), '#6b4524') + poly(fR(AX1 + 0.014, yy - w / 2 + 0.015, yy + w / 2 - 0.015, z - 7.6, z + 7.6), WAX);
        s += line([P(AX1 + 0.016, yy - w / 3, z + 4), P(AX1 + 0.016, yy + w / 4, z + 4)], 'rgba(70,40,10,.5)', 0.5) + line([P(AX1 + 0.016, yy - w / 3, z + 1), P(AX1 + 0.016, yy + w / 5, z + 1)], 'rgba(70,40,10,.5)', 0.5);
      }
      return s;
    };

    // ---------- ściana szczytowa po prawej: wielka bielona tablica ogłoszeń (leukoma) ----------
    const endWall = () => {
      let s = boxM(EX0, HY0, EX1 - EX0, FY - HY0, ZC - ZS, LIME, ZS, 'stone');
      s += A.blaWalls?.('tAshlar', x0 + EX0, y0 + HY0, EX1 - EX0, FY - HY0, ZC - ZS, ZS, { tile: 26 }) || '';
      s += poly(fL(FY, EX0, EX1, ZS, ZC), shade(MARBLE, -0.24)) + poly(fL(FY, EX0, EX1, ZS, ZS + 6), shade(MARBLE, -0.32));
      s += box(EX0 - 0.03, FY - 0.06, EX1 - EX0 + 0.06, 0.09, 4, '#efe9dc', ZC - 4);
      s += poly(fR(EX1, HY0, FY, ZS, ZS + 7), 'rgba(70,52,30,.16)');
      // tablica: rama, bielone pole, nagłówek czerwienią, dwie kolumny pisma, pieczęć i przypięte tabliczki
      const ya = 0.6;
      const yb = 1.9;
      const za = 23;
      const zb = 58;
      const w = (yb - ya) * U;
      const h = zb - za;
      const big = A.blaRect?.('board', -1.8, -2, w + 3.6, h + 4);
      if (big) s += onR(EX1 + 0.015, yb, zb, big);
      else {
      s += poly(fR(EX1 + 0.005, ya - 0.05, yb + 0.05, za - 2, zb + 2), WOOD_D);
      s += poly(fR(EX1 + 0.01, ya, yb, za, zb), '#f3eee2');
      let t = `<path d="M${n1(w * 0.18)},4.4h${n1(w * 0.64)}" stroke="${CRIMSON}" stroke-width="1.6"/><path d="M${n1(w * 0.3)},7.4h${n1(w * 0.4)}" stroke="${CRIMSON}" stroke-width=".8"/>`;
      t += writing(3.5, 11, w / 2 - 6, 9, 2.45, 1) + writing(w / 2 + 2, 11, w / 2 - 6, 7, 2.45, 5);
      t += `<path d="M${n1(w / 2 + 2)},${n1(h - 6.5)}h${n1(w * 0.22)}" stroke="${CRIMSON}" stroke-width=".9"/>`;
      t += `<circle cx="${n1(w - 6)}" cy="${n1(h - 6)}" r="2.6" fill="${CRIMSON}"/><circle cx="${n1(w - 6)}" cy="${n1(h - 6)}" r="1.3" fill="none" stroke="#e8b9a8" stroke-width=".5"/>`;
      t += `<path d="M${n1(w / 2)},9.5V${n1(h - 3)}" stroke="rgba(120,100,70,.35)" stroke-width=".5"/>`;
      s += onR(EX1 + 0.015, yb, zb, t);
      }
      for (const [yy, zz] of [[1.75, za + 3], [0.78, za + 5]]) s += poly(fR(EX1 + 0.02, yy - 0.07, yy + 0.07, zz - 5, zz + 5), '#6b4524') + poly(fR(EX1 + 0.022, yy - 0.055, yy + 0.055, zz - 4, zz + 4), WAX);
      // daszek z dachówki nad tablicą na dwóch wspornikach
      for (const yy of [ya + 0.05, yb - 0.05]) s += seg(P(EX1, yy, zb + 2), P(EX1 + 0.17, yy, zb + 6), WOOD_D, 1.6);
      const hood = [P(EX1, ya - 0.12, zb + 10), P(EX1, yb + 0.12, zb + 10), P(EX1 + 0.22, yb + 0.12, zb + 5), P(EX1 + 0.22, ya - 0.12, zb + 5)];
      s += poly(hood, shade(ROOF, 0.02)) + poly(hood, 'url(#tileR)');
      s += poly(fR(EX1 + 0.22, ya - 0.12, yb + 0.12, zb + 3.6, zb + 5), shade(ROOF, -0.32));
      s += poly([P(EX1, yb + 0.12, zb + 10), P(EX1 + 0.22, yb + 0.12, zb + 5), P(EX1 + 0.22, yb + 0.12, zb + 3.6), P(EX1, yb + 0.12, zb + 8.6)], shade(ROOF, -0.42));
      return s;
    };

    // ---------- belkowanie: architraw, malowany fryz z wolutowym ornamentem, gzyms z kostkami ----------
    const entab = (a, b, last) => {
      const yA = HY0 - 0.02;
      const xe = last ? EX1 + 0.02 : b;
      let s = box(a, yA, xe - a, FY - yA, 6, MARBLE, ZC);
      s += seg(P(a, FY, ZC + 3), P(xe, FY, ZC + 3), 'rgba(90,70,40,.38)', 0.6);
      s += box(a, yA, xe - a, FY - yA, 6, BLUE, ZA);
      // malowany fryz z meandrem i gzyms z kostkami (kafle img/bla-t*), faza od x — ciągłe przez odcinki
      if (A.blaHas?.('tMeander')) {
        s += onL(FY, a, ZA, A.blaBand('tMeander', 0, -6, (xe - a) * U, 6, { phase: -a * U, dark: 0.1 }));
        if (last) s += onR(xe, FY, ZA, A.blaBand('tMeander', 0, -6, (FY - yA) * U, 6));
        const xc = last ? EX1 + 0.06 : b;
        const a0 = a - (a < 0.5 ? 0.03 : 0);
        s += box(a0, yA - 0.03, xc - a0, FY - yA + 0.07, 3, '#f1ebdd', ZF);
        s += onL(FY + 0.04, a0, ZF, A.blaBand('tCornice', 0, -3, (xc - a0) * U, 3, { phase: -a0 * U, dark: 0.12 }));
        if (last) s += onR(xc, FY + 0.04, ZF, A.blaBand('tCornice', 0, -3, (FY - yA + 0.07) * U, 3));
        return s;
      }
      const wave = [];
      for (let t = a; t <= xe + 0.001; t += 0.02) wave.push(P(t, FY + 0.004, ZA + 3 + 1.5 * Math.sin(t * 39)));
      s += line(wave, '#e4d6b4', 0.8);
      for (let k = Math.ceil(a * 39 / (2 * Math.PI) - 0.25); ; k++) {
        const t = ((k + 0.25) * 2 * Math.PI) / 39;
        if (t > xe - 0.02) break;
        if (t >= a + 0.02) s += circ(P(t, FY + 0.004, ZA + 1.2), 0.75, GOLD);
      }
      if (last) {
        const w2 = [];
        for (let t = yA; t <= FY + 0.001; t += 0.02) w2.push(P(xe + 0.004, t, ZA + 3 + 1.5 * Math.sin(t * 39)));
        s += line(w2, '#efe3c4', 0.8);
        s += seg(P(xe, yA, ZC + 3), P(xe, FY, ZC + 3), 'rgba(110,90,60,.38)', 0.6);
      }
      // gzyms z kostkami (dentyle)
      const xc = last ? EX1 + 0.06 : b;
      s += box(a - (a < 0.5 ? 0.03 : 0), yA - 0.03, xc - a + (a < 0.5 ? 0.03 : 0), FY - yA + 0.07, 3, '#f1ebdd', ZF);
      for (let t = Math.ceil(a / 0.07) * 0.07; t < xc - 0.02; t += 0.07) s += poly(fL(FY + 0.03, t, t + 0.035, ZF - 1.8, ZF), shade(MARBLE, -0.22));
      if (last) for (let t = yA + 0.02; t < FY + 0.04; t += 0.07) s += poly(fR(xc, t, t + 0.035, ZF - 1.8, ZF), shade(MARBLE, -0.08));
      return s;
    };

    // ---------- portyk w trzech odcinkach głębi ----------
    for (let k = 0; k < 3; k++) {
      const a = SEG[k];
      const b = SEG[k + 1];
      let s = '';
      const wa = Math.max(a, AX1);
      const wb = Math.min(b, EX0);
      if (wb > wa) s += backWall(wa, wb);
      if (k === 0) s += leftAnta();
      // kosz z tabliczkami i ława przy ścianie, w głębi portyku
      if (k === 1) {
        s += box(2.95, HY1 + 0.05, 0.75, 0.2, 7, '#cfc3a8', ZS) + box(2.92, HY1 + 0.03, 0.81, 0.24, 2, '#e3d9c3', ZS + 7);
        s += poly(fL(HY1 + 0.25, 2.95, 3.7, ZS, ZS + 7), 'rgba(30,18,8,.12)');
        for (const t of [3.05, 3.18, 3.33]) s += poly([P(t, HY1 + 0.1, ZS + 9), P(t + 0.1, HY1 + 0.1, ZS + 9), P(t + 0.1, HY1 + 0.18, ZS + 9.5), P(t, HY1 + 0.18, ZS + 9.5)], t === 3.18 ? WAX : '#6b4524');
      }
      if (k === 2) {
        const [cx, cy] = P(4.75, HY1 + 0.35, ZS);
        s += ell([cx, cy], 5.4, 2.4, 'rgba(20,10,4,.25)') + `<rect x="${n1(cx - 4.4)}" y="${n1(cy - 9)}" width="8.8" height="9" fill="#7a4a2a"/>` + ell([cx, cy - 9], 4.4, 2, '#93603a');
        for (const dx of [-2.2, 0, 2.2]) s += circ([cx + dx, cy - 10.2], 1.3, '#efe1bd');
        s += seg([cx - 4.4, cy - 5], [cx + 4.4, cy - 5], GOLD, 0.8);
      }
      for (const cx of COLS) if (cx >= a && cx < b) s += ionic(cx, CY, ZS, ZC - ZS);
      if (k === 2) s += endWall();
      s += entab(Math.max(a, AX0 - 0.02), Math.min(b, EX1), k === 2);
      pieces.push({ d: x0 + a + y0 + 2.0, s });
    }

    // ---------- dach w jednym kawałku (gradient połaci liczy się po ramce wielokąta, więc odcinki dałyby szwy) ----------
    // Dach jest wyżej niż sztandary skrybów na dziedzińcu, więc może iść po całym portyku.
    {
      const RX0 = 0.42;
      const RW = 4.98;
      const RY0 = 0.42;
      const RD = 1.64;
      const O = 0.08;
      const XA = RX0 - O;
      const XB = RX0 + RW + O;
      const YA = RY0 - O;
      const YB = RY0 + RD + O;
      const YM = RY0 + RD / 2;
      let s = A.gableX(x0 + RX0, y0 + RY0, RW, RD, ZE, RH, ROOF, MARBLE, O);
      // smugi dachówek (rzędy od kalenicy do okapu) i gąsiory na kalenicy
      for (let t = XA + 0.12; t < XB - 0.05; t += 0.17) s += seg(P(t, YM, ZE + RH), P(t, YB, ZE), 'rgba(255,214,180,.16)', 1.1) + seg(P(t + 0.035, YM, ZE + RH), P(t + 0.035, YB, ZE), 'rgba(60,16,4,.22)', 0.6);
      for (let t = XA; t <= XB + 0.01; t += 0.18) s += `<circle cx="${n1(P(t, YM, ZE + RH)[0])}" cy="${n1(P(t, YM, ZE + RH)[1] - 0.6)}" r="2.1" fill="${shade(ROOF, -0.12)}"/>`;
      s += seg(P(XA, YM, ZE + RH + 0.8), P(XB, YM, ZE + RH + 0.8), shade(ROOF, -0.26), 2.2);
      // sima z czerwonym pasem i antefiksy wzdłuż okapu od dziedzińca
      s += seg(P(XA, YB, ZE - 0.6), P(XB, YB, ZE - 0.6), CRIMSON, 1.3);
      for (let t = XA + 0.16; t < XB - 0.08; t += 0.3) s += A.blaSprite?.('antefix', P(t, YB, ZE + 0.6), 6.6) || at(P(t, YB, ZE), '<path d="M-1.9,.6 L-1.9,-2 C-2.1,-4 -.9,-5.4 0,-6 C.9,-5.4 2.1,-4 1.9,-2 L1.9,.6 Z" fill="#ece4d2" stroke="#9c8f74" stroke-width=".5"/><path d="M0,-.6 V-4.2 M-1,-1.2 L0,-3 L1,-1.2" fill="none" stroke="#b07a52" stroke-width=".45"/>');
      // tympanon od strony ulicy: błękitne pole, gzyms skośny, kaduceusz Hermesa i dwie rozety
      {
        const half = (RD / 2 + O) * U;
        // malowany tympanon: kaduceusz Hermesa, rozety, zwój i tabliczka (img/bla-tyScribe)
        const ty = A.blaShape?.('tyScribe', `M${n1(-half)},0 H${n1(half)} L0,${-RH} Z`);
        let t = ty ? '' : `<path d="M${n1(-half + 4)},-1.6 L${n1(half - 4)},-1.6 L0,${n1(-RH + 3.4)} Z" fill="#5d7c93"/>`;
        t += `<path d="M${n1(-half)},0 L0,${-RH} L${n1(half)},0" fill="none" stroke="#f1ebdd" stroke-width="2.6" stroke-linejoin="round"/><path d="M${n1(-half)},.2 H${n1(half)}" stroke="#ebe3d1" stroke-width="2.4"/>`;
        t += `<path d="M${n1(-half + 1)},-1.5 L0,${-RH + 1.2} L${n1(half - 1)},-1.5" fill="none" stroke="${CRIMSON}" stroke-width=".7"/>`;
        // kaduceusz: laska, skrzydła, dwa węże splecione
        t += '<g transform="translate(0,-2)">'
          + '<path d="M0,0 V-13" stroke="#b98a3c" stroke-width="1.3"/>'
          + '<circle cx="0" cy="-13.6" r="1.3" fill="#ecc77d"/>'
          + '<path d="M0,-11.8 C-2.4,-14.4 -5.6,-14.6 -7.6,-13.2 C-5.6,-12.8 -3.4,-12.2 0,-11 Z" fill="#ecc77d" stroke="#8a6125" stroke-width=".35"/>'
          + '<path d="M0,-11.8 C2.4,-14.4 5.6,-14.6 7.6,-13.2 C5.6,-12.8 3.4,-12.2 0,-11 Z" fill="#d9b25d" stroke="#8a6125" stroke-width=".35"/>'
          + '<path d="M-.4,-1 C-3.4,-2.6 -3.4,-4.6 0,-5.6 C3.4,-6.6 3.4,-8.6 0,-9.6 C-2,-10.2 -2.4,-11 -1.4,-11.4" fill="none" stroke="#ecc77d" stroke-width="1"/>'
          + '<path d="M.4,-1 C3.4,-2.6 3.4,-4.6 0,-5.6 C-3.4,-6.6 -3.4,-8.6 0,-9.6 C2,-10.2 2.4,-11 1.4,-11.4" fill="none" stroke="#c99a45" stroke-width="1"/>'
          + '</g>';
        for (const dx of [-15, 15]) t += `<g transform="translate(${dx},-5.2)"><circle r="2.6" fill="#d9b25d"/><circle r="1" fill="#8a6125"/><path d="M0,-2.6 V2.6 M-2.6,0 H2.6" stroke="#8a6125" stroke-width=".35"/></g>`;
        s += onR(XB, YM, ZE, ty || t);
      }
      const ap = P(XB, YM, ZE + RH);
      const ap2 = P(XA, YM, ZE + RH);
      s += (A.blaSprite?.('acro', [ap[0], ap[1] + 1.5], 15) || palmette(ap, 1.15, GOLD)) + (A.blaSprite?.('acroB', P(XB, YA, ZE + 1), 11) || palmette(P(XB, YA, ZE), 0.75, GOLD))
        + (A.blaSprite?.('acroA', P(XB, YB, ZE + 1), 11) || palmette(P(XB, YB, ZE), 0.75, GOLD)) + (A.blaSprite?.('acro', [ap2[0], ap2[1] + 1.5], 12) || palmette(ap2, 0.9, GOLD));
      pieces.push({ d: x0 + y0 + 5.95, s });
    }

    // ---------- dziedziniec ----------
    // pulpit do pisania: skośny blat na czterech nogach, zwój albo tabliczka, kałamarz i trzcinka
    const desk = (gx, gy, i) => {
      const w = 0.24;
      const d = 0.16;
      let c = A.shadow(P(gx - 0.08, gy + 0.06), 12, 4.4);
      // malowany pulpit: zwój z kałamarzem albo otwarty dyptyk (img/bla-desk1/2)
      const img = A.blaSprite?.(i % 2 ? 'desk1' : 'desk2', P(gx, gy + 0.18), 27);
      if (img) return c + img;
      for (const [dx, dy] of [[-w, -d], [w, -d], [-w, d], [w, d]]) c += seg(P(gx + dx * 0.85, gy + dy * 0.85, 0), P(gx + dx * 0.85, gy + dy * 0.85, dy < 0 ? 24 : 19), WOOD_D, 1.5);
      c += seg(P(gx - w * 0.85, gy, 6), P(gx + w * 0.85, gy, 6), WOOD_D, 1);
      const top = [P(gx - w, gy - d, 25), P(gx + w, gy - d, 25), P(gx + w, gy + d, 19.5), P(gx - w, gy + d, 19.5)];
      c += poly([P(gx - w, gy + d, 19.5), P(gx + w, gy + d, 19.5), P(gx + w, gy + d, 18), P(gx - w, gy + d, 18)], shade(WOOD, -0.3));
      c += poly([P(gx + w, gy - d, 25), P(gx + w, gy + d, 19.5), P(gx + w, gy + d, 18), P(gx + w, gy - d, 23.5)], shade(WOOD, -0.15));
      c += poly(top, WOOD);
      if (i % 2) {
        // rozwinięty zwój
        c += poly([P(gx - 0.17, gy - 0.1, 24.6), P(gx + 0.17, gy - 0.1, 24.6), P(gx + 0.17, gy + 0.1, 21), P(gx - 0.17, gy + 0.1, 21)], 'url(#gParch)', ' stroke="#a88a58" stroke-width=".4"');
        for (const t of [-0.04, 0.0, 0.04]) c += seg(P(gx - 0.12, gy + t, 23 - t * 18), P(gx + 0.1, gy + t, 23 - t * 18), 'rgba(60,40,20,.45)', 0.5);
        c += ell(P(gx - 0.18, gy, 23), 1.6, 2.6, '#d4bb86') + ell(P(gx + 0.18, gy, 23), 1.6, 2.6, '#d4bb86');
      } else {
        // otwarta tabliczka woskowa (dyptyk)
        c += poly([P(gx - 0.19, gy - 0.11, 24.8), P(gx, gy - 0.11, 24.8), P(gx, gy + 0.11, 20.8), P(gx - 0.19, gy + 0.11, 20.8)], '#8a5a2c');
        c += poly([P(gx, gy - 0.11, 24.8), P(gx + 0.19, gy - 0.11, 24.8), P(gx + 0.19, gy + 0.11, 20.8), P(gx, gy + 0.11, 20.8)], '#8a5a2c');
        c += poly([P(gx - 0.17, gy - 0.09, 24.6), P(gx - 0.02, gy - 0.09, 24.6), P(gx - 0.02, gy + 0.09, 21.2), P(gx - 0.17, gy + 0.09, 21.2)], WAX);
        c += poly([P(gx + 0.02, gy - 0.09, 24.6), P(gx + 0.17, gy - 0.09, 24.6), P(gx + 0.17, gy + 0.09, 21.2), P(gx + 0.02, gy + 0.09, 21.2)], WAX);
        for (const t of [-0.04, 0.01, 0.05]) c += seg(P(gx - 0.15, gy + t, 22.9 - t * 18), P(gx - 0.05, gy + t, 22.9 - t * 18), 'rgba(70,40,10,.5)', 0.5);
      }
      const ink = P(gx + 0.17, gy - 0.13, 25);
      c += `<rect x="${n1(ink[0] - 1.8)}" y="${n1(ink[1] - 3.6)}" width="3.6" height="3.6" rx="1" fill="#2a2420"/>` + seg([ink[0] + 0.5, ink[1] - 3], [ink[0] + 3.5, ink[1] - 9], '#c9b58a', 0.8);
      return c;
    };
    // kapsa: skórzany kubeł na zwoje, stojący przy pulpicie
    const capsa = (gx, gy) => {
      const [x, y] = P(gx, gy);
      const img = A.blaSprite?.('capsa', [x, y + 1.2], 15);
      if (img) return A.shadow([x - 1, y], 5.4, 2.2) + img;
      let c = A.shadow([x - 1, y], 5.4, 2.2) + `<rect x="${n1(x - 3.6)}" y="${n1(y - 9)}" width="7.2" height="9" fill="#7a4a2a"/>` + ell([x, y], 3.6, 1.6, '#6b3f22') + ell([x, y - 9], 3.6, 1.6, '#93603a');
      for (const dx of [-1.6, 0.2, 1.8]) c += circ([x + dx, y - 10.2], 1.2, '#efe1bd', ' stroke="#a88a58" stroke-width=".3"');
      return c + seg([x - 3.6, y - 5], [x + 3.6, y - 5], GOLD, 0.8);
    };
    SPOTS.forEach((sp, i) => {
      const dx = sp.face > 0 ? sp.x + 0.32 : sp.x - 0.36;
      const dy = sp.face > 0 ? sp.y - 0.36 : sp.y + 0.32;
      add(dx, dy, desk(dx, dy, i));
    });
    add(1.72, 2.7, capsa(1.72, 2.7));
    add(4.52, 2.62, capsa(4.52, 2.62));

    // sznur z suszącymi się arkuszami papirusu (płaszczyzna x = 0.42, oświetlona)
    {
      const X = 0.42;
      const ya = 3.55;
      const yb = 5.42;
      const zr = (y) => 39 - 4.5 * Math.sin((Math.PI * (y - ya)) / (yb - ya));
      let c = '';
      const post = (y) => {
        const b = P(X, y);
        return A.shadow([b[0] - 2, b[1]], 4, 1.8) + seg(b, P(X, y, 43), WOOD_D, 2.2) + seg(P(X, y - 0.06, 46), P(X, y, 41), WOOD_D, 1.3) + seg(P(X, y + 0.06, 46), P(X, y, 41), WOOD_D, 1.3);
      };
      c += post(ya);
      const rope = [];
      for (let i = 0; i <= 14; i++) {
        const y = ya + ((yb - ya) * i) / 14;
        rope.push(P(X, y, zr(y)));
      }
      c += line(rope, '#8a7350', 0.7);
      for (let k = 0; k < 6; k++) {
        const s1 = ya + 0.13 + k * 0.28;
        const s2 = s1 + 0.21;
        const z1 = zr(s1) - 0.4;
        const z2 = zr(s2) - 0.4;
        const hgt = 14 + (k % 3);
        c += poly([P(X, s1, z1), P(X, s2, z2), P(X, s2, z2 - hgt), P(X, s1, z1 - hgt)], k % 3 === 1 ? '#e9dcbb' : PAPER, ' stroke="#b9a77e" stroke-width=".4"');
        if (k % 2 === 0) {
          for (let r = 0; r < 4; r++) {
            const f = 0.15 + ((k + r) % 3) * 0.08;
            c += seg(P(X, s1 + 0.03, z1 - 3 - r * 2.6), P(X, s2 - f * 0.2, z2 - 3 - r * 2.6), 'rgba(52,36,22,.5)', 0.5);
          }
        }
        c += seg(P(X, s1 + 0.03, z1 + 1), P(X, s1 + 0.03, z1 - 2), '#5a3b1c', 1) + seg(P(X, s2 - 0.03, z2 + 1), P(X, s2 - 0.03, z2 - 2), '#5a3b1c', 1);
      }
      c += post(yb);
      // kosz z czystymi arkuszami pod sznurem
      const [bx, by] = P(0.7, 5.1);
      c += A.shadow([bx - 2, by], 8, 3.2) + path(`M${n1(bx - 6.5)},${n1(by - 8)}L${n1(bx - 5)},${n1(by)}Q${n1(bx)},${n1(by + 2.4)} ${n1(bx + 5)},${n1(by)}L${n1(bx + 6.5)},${n1(by - 8)}Z`, '#a8864e');
      for (let k = -4.5; k <= 4.5; k += 2.25) c += seg([bx + k, by - 7.5], [bx + k * 0.8, by + 1], '#7a5f30', 0.6);
      c += ell([bx, by - 8], 6.5, 2.6, '#7a5f30') + poly([[bx - 5, by - 9], [bx + 3, by - 12], [bx + 6, by - 9.5], [bx - 2, by - 7]], PAPER, ' stroke="#b9a77e" stroke-width=".4"');
      pieces.push({ d: x0 + y0 + 4.5, s: c });
    }

    // herma Hermesa przy wejściu: czworoboczny filar z popiersiem, wieniec i czerwone wstęgi
    {
      const gx = 2.62;
      const gy = 5.58;
      let c = A.shadowBox(x0 + gx - 0.15, y0 + gy - 0.15, 0.3, 0.3, 36, 0.2);
      c += box(gx - 0.21, gy - 0.21, 0.42, 0.42, 4, shade(STEP, -0.1)) + box(gx - 0.16, gy - 0.16, 0.32, 0.32, 3, STEP, 4);
      const herm = A.blaSprite?.('herm', P(gx, gy, 7.5), 50);
      if (herm) add(gx, gy, c + herm);
      else {
      c += box(gx - 0.1, gy - 0.1, 0.2, 0.2, 37, MARBLE, 7);
      const h = P(gx, gy, 44);
      c += path(`M${n1(h[0] - 8)},${n1(h[1] + 2)}Q${n1(h[0] - 8)},${n1(h[1] - 4)} ${n1(h[0] - 3)},${n1(h[1] - 5)}L${n1(h[0] + 3)},${n1(h[1] - 5)}Q${n1(h[0] + 8)},${n1(h[1] - 4)} ${n1(h[0] + 8)},${n1(h[1] + 2)}Z`, '#e4dccb');
      c += path(`M${n1(h[0] + 1)},${n1(h[1] - 5)}Q${n1(h[0] + 8)},${n1(h[1] - 4)} ${n1(h[0] + 8)},${n1(h[1] + 2)}L${n1(h[0] + 1)},${n1(h[1] + 2)}Z`, '#d6cdb9');
      c += `<rect x="${n1(h[0] - 1.8)}" y="${n1(h[1] - 8)}" width="3.6" height="4" fill="#ddd4c1"/>`;
      c += ell([h[0], h[1] - 11.5], 4, 5, '#ebe4d4') + ell([h[0] + 1.3, h[1] - 11.5], 2.4, 4.6, '#e2d9c6');
      c += path(`M${n1(h[0] - 3.4)},${n1(h[1] - 10)}Q${n1(h[0] - 3)},${n1(h[1] - 3)} ${n1(h[0])},${n1(h[1] - 1.5)}Q${n1(h[0] + 3)},${n1(h[1] - 3)} ${n1(h[0] + 3.4)},${n1(h[1] - 10)}Q${n1(h[0])},${n1(h[1] - 7)} ${n1(h[0] - 3.4)},${n1(h[1] - 10)}Z`, '#cfc5b0');
      c += path(`M${n1(h[0] - 4.3)},${n1(h[1] - 11.5)}Q${n1(h[0] - 4.5)},${n1(h[1] - 17.5)} ${n1(h[0])},${n1(h[1] - 17)}Q${n1(h[0] + 4.5)},${n1(h[1] - 17.5)} ${n1(h[0] + 4.3)},${n1(h[1] - 11.5)}Q${n1(h[0])},${n1(h[1] - 14.5)} ${n1(h[0] - 4.3)},${n1(h[1] - 11.5)}Z`, '#cfc5b0');
      for (const dx of [-1.5, 1.5]) c += `<circle cx="${n1(h[0] + dx)}" cy="${n1(h[1] - 12)}" r=".55" fill="#8f8270"/>`;
      c += path(`M${n1(h[0] - 4.6)},${n1(h[1] - 14.8)}Q${n1(h[0])},${n1(h[1] - 17.6)} ${n1(h[0] + 4.6)},${n1(h[1] - 14.8)}`, 'none', ' stroke="#6d8a48" stroke-width="1.6"');
      const w = P(gx, gy + 0.1, 30);
      c += `<ellipse cx="${n1(w[0])}" cy="${n1(w[1])}" rx="4" ry="4.4" fill="none" stroke="#6d8a48" stroke-width="2"/>` + seg([w[0] - 1, w[1] + 4], [w[0] - 2.5, w[1] + 10], CRIMSON, 1.2) + seg([w[0] + 1, w[1] + 4], [w[0] + 2, w[1] + 10], CRIMSON, 1.2);
      add(gx, gy, c);
      }
    }

    // louterion: kamienna misa z wodą na grubej, żłobionej nodze, z cieniem pod misą
    {
      const gx = 5.5;
      const gy = 5.28;
      const [x, y] = P(gx, gy);
      let c = ell([x - 6, y + 1], 18, 6.6, 'rgba(35,25,10,.26)');
      // malowany louterion (img/bla-louter); fala na wodzie zostaje (ta sama animacja)
      const lou = A.blaSprite?.('louter', [x, y + 1], 32);
      if (lou) add(gx, gy, c + lou + `<path class="wave" d="M${n1(x - 8)},${n1(y - 27.4)}q4,-1.6 8,0t8,0"/>`);
      else {
      c += box(gx - 0.24, gy - 0.24, 0.48, 0.48, 4, '#bdb199') + box(gx - 0.18, gy - 0.18, 0.36, 0.36, 2.5, '#d3c8b0', 4);
      const yb = y - 6.5;
      const yt = y - 21;
      c += path(`M${n1(x - 5)},${n1(yb)} L${n1(x - 3.4)},${n1(yt)} L${n1(x + 3.4)},${n1(yt)} L${n1(x + 5)},${n1(yb)} Z`, 'url(#clsScrCol)');
      c += path(`M${n1(x - 5)},${n1(yb)} L${n1(x - 3.4)},${n1(yt)} L${n1(x + 3.4)},${n1(yt)} L${n1(x + 5)},${n1(yb)} Z`, 'rgba(60,45,25,.18)');
      for (const f of [-0.5, 0, 0.5]) c += seg([x + f * 5, yb], [x + f * 3.4, yt], 'rgba(80,65,45,.35)', 0.6);
      c += ell([x, yb], 5.6, 2.2, '#cfc4ad') + ell([x, yt + 1], 6, 2.4, 'rgba(40,28,12,.35)');
      c += path(`M${n1(x - 15.5)},${n1(y - 26)}Q${n1(x - 12)},${n1(y - 19.5)} ${n1(x)},${n1(y - 19.5)}Q${n1(x + 12)},${n1(y - 19.5)} ${n1(x + 15.5)},${n1(y - 26)}Z`, '#c9bea6');
      c += path(`M${n1(x + 2)},${n1(y - 19.6)}Q${n1(x + 12)},${n1(y - 19.8)} ${n1(x + 15.5)},${n1(y - 26)}L${n1(x + 6)},${n1(y - 24)}Z`, '#ddd3be');
      c += ell([x, y - 26], 15.5, 6.6, '#ebe4d4') + ell([x, y - 26], 13, 5.2, '#4f7e93') + ell([x + 3.5, y - 27.2], 5, 1.4, '#a9cfd9', ' opacity=".75"');
      c += `<path class="wave" d="M${n1(x - 8)},${n1(y - 25)}q4,-1.6 8,0t8,0"/>`;
      add(gx, gy, c);
      }
    }
    // donica z wawrzynem po prawej stronie wejścia
    {
      const gx = 4.98;
      const gy = 5.72;
      const [x, y] = P(gx, gy);
      let c = A.shadow([x - 2, y], 10, 4) + path(`M${n1(x - 6.5)},${n1(y - 13)}L${n1(x - 4.5)},${n1(y)}Q${n1(x)},${n1(y + 2)} ${n1(x + 4.5)},${n1(y)}L${n1(x + 6.5)},${n1(y - 13)}Z`, '#b5602f');
      c += ell([x, y - 13], 6.8, 2.6, '#9a4e2a') + seg([x - 6.2, y - 10], [x + 6.2, y - 10], '#2a1a0c', 1);
      c += `<circle cx="${n1(x - 4)}" cy="${n1(y - 19)}" r="5.5" fill="#5e7a3e"/><circle cx="${n1(x + 4)}" cy="${n1(y - 20)}" r="5.5" fill="#6d8a48"/><circle cx="${n1(x)}" cy="${n1(y - 25)}" r="6" fill="#7b9156"/><circle cx="${n1(x - 1.5)}" cy="${n1(y - 27)}" r="2.5" fill="#97ad6e"/>`;
      add(gx, gy, c);
    }
    return A.blaWarm ? A.blaWarm(pieces) : pieces;
  }

  (window.Places = window.Places || {}).scribe = {
    name: 'Pisarnia',
    sub: 'teksty i dokumenty',
    plot: [6, 6],
    ground: [{ rect: [0, 0, 6, 6], type: 'paved' }],
    block: [[0, 0, 6, 2], [1, 2, 2, 1], [4, 2, 2, 1], [0, 3, 1, 3], [2, 5, 1, 1], [4, 5, 2, 1]],
    door: [3, 5],
    // Rola stanowiska: na pulpitach 0 i 2 leży otwarty dyptyk (rylec z brązu), na 1 i 3 rozwinięty zwój (trzcinka).
    spots: SPOTS.map(({ x, y, face, act }, i) => ({ x, y, face, act, role: i % 2 ? 'papyrus' : 'wax' })),
    sign: [3.0, 1.24, 124],
    draw,
  };
})();
