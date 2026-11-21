'use strict';
// Plac ćwiczeń (testy i buildy): palestra z piaszczystą areną, doryckie stoje wzdłuż dwóch tylnych krawędzi,
// brama w lewej stoi, kukły do pchnięć włócznią, stojaki z bronią, posąg z brązu, ławka i koryto z wodą.
// Tarcze na ścianach (matowe aspis: lambda, pokrowiec, wnętrze z porpaksem), ławka, koryto, herma, dysk, grabie,
// wałek i kosz z oliwą są malowane (art.js, img/blb-*.webp); bez obrazów wektor.
(() => {
  const LIME = '#d9ccb0';
  const MARBLE = '#ebe4d4';
  const STEP = '#c9bb9c';
  const ROOF = '#a64b2a';
  const COLH = 58; // wysokość trzonu kolumny
  const Z0 = 7; // poziom stylobatu
  const ZE = Z0 + COLH + 4; // spód belkowania
  const ZR = ZE + 15; // góra belkowania (okap dachu)
  const ZB = ZR + 14; // góra tylnej ściany (kalenica dachu pulpitowego)
  // Kukły: { stopa kukły } — robotnik patrzący w prawo stoi ok. (−0.36, +0.38) od kukły, w lewo (+0.38, −0.36).
  let pfN = 0; // g-antyk-budowle: licznik id wzorów lic (unikalne między rysowaniami)
  const DUMMIES = [[2.235, 4.31], [2.7, 2.59], [4.89, 2.28]];
  // Trzon kolumny oświetlony z prawej u góry (gCol z art.js ma światło z lewej). Każdy kawałek z kolumnami
  // niesie własną kopię, bo silnik wypieka kawałki osobno, tylko z globalnymi defs.
  const COLDEF = '<defs><linearGradient id="seaDrlCol" x1="0" x2="1"><stop offset="0" stop-color="#a09480"/><stop offset=".3" stop-color="#d2c8b3"/><stop offset=".68" stop-color="#f6f1e7"/><stop offset="1" stop-color="#d9d0bd"/></linearGradient></defs>';

  (window.Places = window.Places || {}).drill = {
    name: 'Plac ćwiczeń',
    sub: 'testy i buildy',
    plot: [7, 6],
    ground: [
      { rect: [1, 1, 6, 5], type: 'sand' },
      { rect: [0, 0, 7, 1], type: 'paved' },
      { rect: [0, 1, 1, 5], type: 'paved' },
    ],
    block: [[0, 0, 7, 1], [0, 1, 1, 2], [0, 4, 1, 2], [1, 1, 2, 1], [3, 1, 4, 1], [1, 5, 1, 1]],
    door: [0, 3],
    spots: [
      // Para sparingowa twarzą w twarz, zajmowana najpierw (jak w Atenach): dwóch hoplitów ćwiczy pchnięcia i othismos
      // (rig/clips/spar.js, para łączy się w core/rig.js). Samotny na stanowisku pary ćwiczy lekkoatletykę bez kukły.
      { x: 4.53, y: 5.47, face: 1, act: 'drill', role: 'spar-a' },
      { x: 5.19, y: 4.81, face: -1, act: 'drill', role: 'spar-b' },
      // Stanowiska przy kukłach: silnik prowadzi do środka pola stanowiska, a w polu (2,2) stoi kukła.
      { x: 2.34, y: 3.03, face: 1, act: 'drill', role: 'dummy' },
      { x: 4.53, y: 2.66, face: 1, act: 'drill', role: 'dummy' },
      { x: 1.875, y: 4.69, face: 1, act: 'drill', role: 'dummy' },
    ],
    sign: [3.2, 0.5, 112],

    draw(x0, y0, A) {
      const { poly, seg, shade, n1 } = A;
      const P = (x, y, z = 0) => A.iso(x0 + x, y0 + y, z);
      const box = (x, y, w, d, h, c, z = 0) => A.box(x0 + x, y0 + y, w, d, h, c, z);
      const boxM = (x, y, w, d, h, c, z = 0, mat = 'stone', top = null) => A.boxM(x0 + x, y0 + y, w, d, h, c, z, mat, top);
      const fL = (Y, xa, xb, za, zb) => A.faceL(y0 + Y, x0 + xa, x0 + xb, za, zb);
      const fR = (X, ya, yb, za, zb) => A.faceR(x0 + X, y0 + ya, y0 + yb, za, zb);
      const sh = (x, y, w, d, h, a) => A.shadowBox(x0 + x, y0 + y, w, d, h, a);
      const D = (x, y) => x0 + x + y0 + y;
      const ell = ([x, y], rx, ry, fill, extra = '') => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${fill}"${extra}/>`;
      // g-antyk-budowle: malowane lica z kafli bla-* (art.js). Wzór kafla k [szer., wys. pliku] położony skosem lica
      // ('L' — ściana wzdłuż x, 'R' — wzdłuż y), lewy górny róg kafla w punkcie o, wysokość kafla t px. '' bez pliku.
      const PH = A.blaHas?.('tAshlar') && A.blaHas('tDoric');
      const pface = (k, kh, pts, side, o, t, dark = 0) => {
        if (!A.blaHas?.(k)) return '';
        const q = t / kh;
        const r4 = (v) => Math.round(v * 1e4) / 1e4;
        const m = `${r4(0.894 * q)},${r4((side === 'L' ? 0.447 : -0.447) * q)}`;
        const id = `drlP${++pfN}`;
        return `<defs><pattern id="${id}" href="#blm-${k}" patternTransform="matrix(${m},0,${Math.round(q * 1e4) / 1e4},${n1(o[0])},${n1(o[1])})"/></defs>${poly(pts, `url(#${id})`)}`
          + (dark ? poly(pts, `rgba(36,22,8,${dark})`) : '');
      };
      // ciosy porosu od ziemi: L na ścianie y = Y, R na ścianie x = X
      const ashL = (Y, xa, xb, za, zb, dark = 0.2, pts) => pface('tAshlar', 96, pts || fL(Y, xa, xb, za, zb), 'L', P(0, Y, 0), 34, dark);
      const ashR = (X, ya, yb, za, zb, dark = 0, pts) => pface('tAshlar', 96, pts || fR(X, ya, yb, za, zb), 'R', P(X, 7, 0), 34, dark);
      // ciepły poros zamiast bieli (Art.blaWarm) dla kawałków stoi
      const warm = (str) => (A.blaWarm ? A.blaWarm([{ s: str }])[0].s : str);
      // Kolumna dorycka: malowany trzon z kanelurami i kapitel (echinus z abakusem, img/bla-shaftD, capD)
      const doricP = (x, y) => {
        const b = P(x, y, Z0);
        const yt = b[1] - (COLH - 4);
        const sh = A.blaShaft?.('D', b[0], b[1], yt, 4.6, 3.8);
        if (!sh) return '';
        return `<ellipse cx="${n1(b[0] - 1.5)}" cy="${n1(b[1] + 0.5)}" rx="6.5" ry="2.6" fill="rgba(60,45,25,.25)"/>${sh}${A.blaCap('capD', b[0], yt + 0.6, 15, 9.2)}`;
      };
      // Kolumna dorycka: trzon z art.js, poduszka (echinus) i płyta (abakus).
      const doric = (x, y) => {
        const pc = doricP(x, y);
        if (pc) return pc;
        let s = A.column(x0 + x, y0 + y, Z0, COLH, 0.1).replace('url(#gCol)', 'url(#seaDrlCol)');
        const t = P(x, y, Z0 + COLH);
        s += `<path d="M${n1(t[0] - 4.6)},${n1(t[1] + 0.5)} Q${n1(t[0] - 6.6)},${n1(t[1] - 2)} ${n1(t[0] - 6.4)},${n1(t[1] - 3)} L${n1(t[0] + 6.4)},${n1(t[1] - 3)} Q${n1(t[0] + 6.6)},${n1(t[1] - 2)} ${n1(t[0] + 4.6)},${n1(t[1] + 0.5)} Z" fill="#ddd3bf"/>`;
        s += `<rect x="${n1(t[0] - 7)}" y="${n1(t[1] - 6)}" width="14" height="3.2" fill="#efe8da"/><rect x="${n1(t[0] + 2)}" y="${n1(t[1] - 6)}" width="5" height="3.2" fill="#cfc5b0"/>`;
        return s;
      };
      // Tarcza z brązu powieszona na ścianie (elipsa w płaszczyźnie ściany).
      // Malowana aspis (art.js, img/bld-shield*.webp) w płaszczyźnie ściany; bez obrazu wektor.
      const AV = ['aspis1', 'aspis3', 'aspis5', 'aspis2', 'aspis4'];
      // g-antyk-budowle: na ciemniejszym murze z ciosów na zmianę jasny brąz, czerwone lico i aspis z lambdą
      const SH3 = ['shieldB', 'aspis1', 'shieldR'];
      const shieldImg = (c, skew, i) => (A.akHas?.('shieldB') && A.blbHas?.('aspis1')
        ? (i % 3 === 1 ? A.blbWall('aspis1', [c[0], c[1] - 1.5], 16, skew > 0 ? 'L' : 'R')
          : `<g transform="translate(${n1(c[0])},${n1(c[1])}) skewY(${skew})">${A.akSprite('' + SH3[i % 3], [0, 0], 14, { ay: 0.5 })}</g>`)
        : A.blbHas?.('aspis1') ? A.blbWall(AV[i % 5], [c[0], c[1] - 1.5], 16, skew > 0 ? 'L' : 'R')
        : A.akHas?.('shieldB') ? `<g transform="translate(${n1(c[0])},${n1(c[1])}) skewY(${skew})">${A.akSprite?.(i % 4 === 2 ? 'shieldR' : 'shieldB', [0, 0], 12.5, { ay: 0.5 })}</g>` : '');
      // malowane tarcze wiszą rzadziej (co drugie przęsło), żeby ściana nie wyglądała jak choinka
      const sparse = (a) => (A.blbHas?.('aspis1') ? a.filter((_, i) => i % 2 === 0) : a);
      let shieldN = 0;
      const shieldL = (Y, x, z) => {
        const c = P(x, Y, z);
        const img = shieldImg(c, 26.565, shieldN++);
        if (img) return img;
        return `<g transform="translate(${n1(c[0])},${n1(c[1])}) skewY(26.565)"><ellipse rx="6.2" ry="7" fill="#b98a3c" stroke="#7a5a24" stroke-width="1.2"/><ellipse rx="2" ry="2.3" fill="#e6bf6e"/></g>`;
      };
      const shieldR = (X, y, z) => {
        const c = P(X, y, z);
        const img = shieldImg(c, -26.565, shieldN++);
        if (img) return img;
        return `<g transform="translate(${n1(c[0])},${n1(c[1])}) skewY(-26.565)"><ellipse rx="6.2" ry="7" fill="#b98a3c" stroke="#7a5a24" stroke-width="1.2"/><ellipse rx="2" ry="2.3" fill="#e6bf6e"/></g>`;
      };
      const out = [];

      // ---------- ziemia: cienie stoi, ślady na piasku ----------
      let g = '';
      g += sh(0, 0, 7, 1.12, 52, 0.16) + sh(0, 1.12, 1.12, 4.88, ZB, 0.2);
      // Linia startowa z kamiennych płyt (balbis) i zagrabione koło przed kukłami.
      g += poly([P(6.35, 1.6 + 0.6), P(6.55, 1.6 + 0.6), P(6.55, 5.4), P(6.35, 5.4)], '#cfc2a2') + seg(P(6.45, 2.2), P(6.45, 5.4), 'rgba(110,90,60,.4)', 0.7);
      for (let y = 2.5; y < 5.4; y += 0.45) g += seg(P(6.35, y), P(6.55, y), 'rgba(110,90,60,.45)', 0.6);
      for (const [x, y] of [[2.34, 3.03], [4.53, 2.66], [1.875, 4.69], [4.86, 5.14]]) g += ell(P(x, y), 16, 7, 'rgba(150,120,70,.18)');
      // zagrabione pasy piasku wzdłuż osi x i rów do skoków przy linii startowej
      for (let y = 1.5; y < 5.8; y += 0.22) g += seg(P(3.3, y), P(5.9, y), y % 0.44 < 0.22 ? 'rgba(120,92,52,.1)' : 'rgba(255,240,205,.12)', 0.8);
      // skopany piasek rowu: miękka plama, ciemniejsza w środku
      g += ell(P(5.75, 3.5), 26, 11, 'rgba(120,88,48,.13)') + ell(P(5.78, 3.52), 16, 6.5, 'rgba(100,72,40,.14)');
      for (let k = 0; k < 9; k++) g += ell(P(3.1 + k * 0.33, 4.0 + (k % 2) * 0.12), 1.3, 0.6, 'rgba(90,66,36,.2)');
      // Niski krawężnik wzdłuż otwartych krawędzi areny — w warstwie ziemi, żeby nie przecinał nóg przechodniów.
      g += boxM(1.12, 5.9, 5.88, 0.1, 4, '#c9bb9c', 0, 'stone') + boxM(6.9, 1.12, 0.1, 4.78, 4, '#c9bb9c', 0, 'stone');
      out.push({ ground: true, s: g });

      // ---------- lewa stoja (wzdłuż x = 0) z bramą w środku ----------
      {
        let s = COLDEF;
        // Stylobat z dwoma stopniami ku arenie.
        s += boxM(0, 0, 1.12, 6, 3, STEP, 0, 'stone') + boxM(0, 0, 1.0, 6, 4, LIME, 3, 'stone', 'pave');
        // Tylna ściana (od wewnątrz widać jej prawą ścianę), z otworem bramy.
        for (const [ya, yb] of [[0, 3.0], [4.0, 6]]) s += boxM(0, ya, 0.2, yb - ya, ZB - Z0, '#cdbf9f', Z0, 'stone') + ashR(0.2, ya, yb, Z0, ZB, 0.14);
        // Tarcze, włócznie i ławka przy ścianie, widoczne między kolumnami.
        for (const y of sparse([1.6, 2.4, 4.6, 5.4])) s += shieldR(0.2, y, 27);
        for (const y of [1.25, 5.05]) s += seg(P(0.25, y, Z0), P(0.22, y - 0.12, 46), '#7a5532', 1.3) + poly([P(0.22, y - 0.12, 50), P(0.22, y - 0.08, 45), P(0.22, y - 0.17, 45)], '#c99a45');
        s += box(0.22, 1.85, 0.22, 0.85, 8, '#b5a888', Z0) + box(0.22, 4.25, 0.22, 0.85, 8, '#b5a888', Z0);
        // Kolumny (z przerwą na bramę).
        const cols = [1.4, 2.2, 4.8, 5.6];
        for (const y of cols) s += doric(0.82, y);
        // Brama: dwa filary i nadproże z małym frontonem.
        for (const y of [3.0, 3.88]) s += boxM(0.02, y, 0.18, 0.12, ZB - Z0, '#d6c9a8', Z0, 'stone') + ashR(0.2, y, y + 0.12, Z0, ZB, 0.05);
        // Belkowanie: architraw, fryz z tryglifami, gzyms (na całej długości, nad bramą też).
        s += box(0.6, 0, 0.45, 6, 6, '#e2d8c2', ZE);
        s += box(0.6, 0, 0.45, 6, 6, '#d8ccb2', ZE + 6);
        if (PH) {
          // malowany fryz: tryglify i tarcze w metopach (bla-tDoric), pod nim architraw z ciosów, gzyms z kostkami
          s += pface('tDoric', 40, fR(1.05, 0, 6, ZE + 4, ZE + 12), 'R', P(1.05, 6, ZE + 12), 8.4) + ashR(1.05, 0, 6, ZE, ZE + 4, 0.05);
          s += box(0.55, -0.04, 0.58, 6.04, 3, '#efe8da', ZR - 3) + pface('tCornice', 28, fR(1.13, -0.04, 6, ZR - 3, ZR), 'R', P(1.13, 6, ZR), 5.2);
        } else {
          for (let y = 0.12; y < 6; y += 0.4) s += poly(fR(1.05, y, y + 0.12, ZE + 6.5, ZE + 11.5), '#6f6650');
          s += seg(P(1.05, 0, ZE + 6), P(1.05, 6, ZE + 6), '#4f6f8a', 1.6);
          s += box(0.55, -0.04, 0.58, 6.04, 3, '#efe8da', ZR - 3);
        }
        // Dach pulpitowy opadający ku arenie, z dachówką.
        // Narożnik: oba dachy schodzą się w koszu wzdłuż przekątnej (0,0)–(1.14,1.14).
        // Połać zwrócona ku +x (na prawo w dół ekranu) — jak w A.gableY: −0.1 i cieniowanie roofV.
        const roofL = [P(-0.06, -0.06, ZB), P(-0.06, 6.05, ZB), P(1.14, 6.05, ZR), P(1.14, 1.14, ZR)];
        s += poly(roofL, shade(ROOF, -0.1)) + poly(roofL, 'url(#tileR)') + poly(roofL, 'url(#roofV)');
        s += seg(P(1.14, 1.14, ZR), P(1.14, 6.05, ZR), shade(ROOF, -0.35), 1.2);
        // Zamknięta ściana szczytowa na końcu (y = 6), z ciosami.
        s += boxM(0.2, 5.82, 0.82, 0.18, ZE - Z0, '#d6c9a8', Z0, 'stone') + ashL(6.0, 0.2, 1.02, Z0, ZE, 0.2) + ashR(1.02, 5.82, 6.0, Z0, ZE, 0);
        s += poly([P(0.2, 6.0, ZE), P(1.05, 6.0, ZE), P(1.05, 6.0, ZR), P(0.2, 6.0, ZB - 3)], '#e2d8c2');
        s += poly(fL(6.0, 0.36, 0.86, Z0 + 14, Z0 + 40), 'rgba(90,70,40,.12)');
        // szczyt z ciosów i tarcza na kołku (malowana) zamiast gołej kremowej płaszczyzny
        s += poly([P(0.2, 6.0, ZE), P(1.05, 6.0, ZE), P(1.05, 6.0, ZR), P(0.2, 6.0, ZB - 3)], 'url(#stoneL)');
        s += ashL(6.0, 0, 0, 0, 0, 0.2, [P(0.2, 6.0, ZE), P(1.05, 6.0, ZE), P(1.05, 6.0, ZR), P(0.2, 6.0, ZB - 3)]);
        s += seg(P(0.2, 6.0, ZE), P(1.05, 6.0, ZE), 'rgba(70,52,30,.35)', 1.2);
        if (A.blbHas?.('aspis2')) s += A.blbWall('aspis2', P(0.62, 6.01, Z0 + 33), 17, 'L');
        // Czoło dachu od strony areny (koniec y = 6) i antefiksy wzdłuż okapu.
        s += poly([P(-0.06, 6.05, ZB), P(1.14, 6.05, ZR), P(1.14, 6.05, ZR - 3), P(-0.06, 6.05, ZB - 3)], shade(ROOF, -0.3));
        for (let y = 1.35; y < 6; y += 0.3) {
          const q = P(1.14, y, ZR);
          s += poly([[q[0] - 1.8, q[1]], [q[0] + 1.8, q[1]], [q[0], q[1] - 3.6]], '#8c3c20');
        }
        // Fronton nad bramą wystający ponad dach.
        {
          const a = P(1.1, 2.95, ZR);
          const b = P(1.1, 3.95, ZR);
          const c = P(1.1, 3.45, ZR + 13);
          s += poly([a, b, c], '#e8dfcc') + `<polyline points="${A.pts([a, c, b])}" fill="none" stroke="#bfb193" stroke-width="1.2"/>`;
          s += ell(P(1.1, 3.45, ZR + 5), 2.4, 2.4, '#c99a45');
          s += A.poly([P(1.1, 2.95, ZR), P(1.1, 3.95, ZR), P(1.1, 3.95, ZR - 2), P(1.1, 2.95, ZR - 2)], '#cfc5b0');
        }
        out.push({ d: D(0.5, 3.0), s: warm(s) });
      }

      // ---------- tylna stoja (wzdłuż y = 0) ----------
      {
        let s = COLDEF;
        s += boxM(1.12, 0, 5.88, 1.12, 3, STEP, 0, 'stone') + boxM(1.0, 0, 6, 1.0, 4, LIME, 3, 'stone', 'pave');
        // Tylna ściana i zamknięty koniec (od prawej).
        s += boxM(0.2, 0, 6.8, 0.2, ZB - Z0, '#cdbf9f', Z0, 'stone') + ashL(0.2, 0.2, 7, Z0, ZB, 0.2);
        s += boxM(6.82, 0.2, 0.18, 0.82, ZE - Z0, '#d6c9a8', Z0, 'stone') + ashR(7, 0.2, 1.02, Z0, ZE, 0);
        for (const x of sparse([1.9, 2.7, 3.5, 4.3, 5.1, 5.9])) s += shieldL(0.2, x, 27);
        for (const x of [2.3, 4.7]) s += seg(P(x, 0.25, Z0), P(x - 0.12, 0.22, 46), '#7a5532', 1.3) + poly([P(x - 0.12, 0.22, 50), P(x - 0.08, 0.22, 45), P(x - 0.17, 0.22, 45)], '#c99a45');
        s += box(3.1, 0.22, 0.95, 0.22, 8, '#b5a888', Z0) + box(5.3, 0.22, 0.95, 0.22, 8, '#b5a888', Z0);
        const cols = [1.4, 2.2, 3.0, 3.8, 4.6, 5.4, 6.2];
        s += doric(0.82, 0.82);
        for (const x of cols) s += doric(x, 0.82);
        // Belkowanie z tryglifami.
        s += box(1.05, 0.6, 5.95, 0.45, 6, '#e2d8c2', ZE);
        s += box(1.05, 0.6, 5.95, 0.45, 6, '#d8ccb2', ZE + 6);
        if (PH) {
          // malowany fryz (bla-tDoric) na obu licach, architraw z ciosów, gzyms z kostkami (bla-tCornice)
          s += pface('tDoric', 40, fL(1.05, 1.05, 7, ZE + 4, ZE + 12), 'L', P(1.05, 1.05, ZE + 12), 8.4, 0.12) + ashL(1.05, 1.05, 7, ZE, ZE + 4, 0.16);
          s += pface('tDoric', 40, fR(7, 0.6, 1.05, ZE + 4, ZE + 12), 'R', P(7, 1.05, ZE + 12), 8.4) + ashR(7, 0.6, 1.05, ZE, ZE + 4, 0.04);
          s += box(1.0, 0.55, 6.04, 0.58, 3, '#efe8da', ZR - 3) + pface('tCornice', 28, fL(1.13, 1.0, 7.04, ZR - 3, ZR), 'L', P(1.0, 1.13, ZR), 5.2, 0.1);
        } else {
          for (let x = 1.15; x < 7; x += 0.4) s += poly(fL(1.05, x, x + 0.12, ZE + 6.5, ZE + 11.5), '#6f6650');
          for (let y = 0.65; y < 1.05; y += 0.4) s += poly(fR(7, y, y + 0.12, ZE + 6.5, ZE + 11.5), '#6f6650');
          s += seg(P(1.05, 1.05, ZE + 6), P(7, 1.05, ZE + 6), '#4f6f8a', 1.6) + seg(P(7, 0.6, ZE + 6), P(7, 1.05, ZE + 6), '#4f6f8a', 1.6);
          s += box(1.0, 0.55, 6.04, 0.58, 3, '#efe8da', ZR - 3);
        }
        // Dach pulpitowy.
        // Połać zwrócona ku +y (na lewo w dół ekranu) — jak w A.gableX: −0.16 i cieniowanie roofV.
        const roofB = [P(-0.06, -0.06, ZB), P(7.05, -0.06, ZB), P(7.05, 1.14, ZR), P(1.14, 1.14, ZR)];
        s += poly(roofB, shade(ROOF, -0.16)) + poly(roofB, 'url(#tileL)') + poly(roofB, 'url(#roofV)');
        s += seg(P(1.14, 1.14, ZR), P(7.05, 1.14, ZR), shade(ROOF, -0.35), 1.2);
        // Kosz dachu w narożniku.
        s += seg(P(-0.06, -0.06, ZB), P(1.14, 1.14, ZR), shade(ROOF, -0.4), 1.6);
        // Czoło dachu od prawej (koniec x = 7) i antefiksy.
        s += poly([P(7.05, -0.06, ZB), P(7.05, 1.14, ZR), P(7.05, 1.14, ZR - 3), P(7.05, -0.06, ZB - 3)], shade(ROOF, -0.18));
        s += poly([P(7.0, 0.2, ZE), P(7.0, 1.05, ZE), P(7.0, 1.05, ZR), P(7.0, 0.2, ZB - 3)], '#e2d8c2');
        s += ashR(7, 0, 0, 0, 0, 0, [P(7.0, 0.2, ZE), P(7.0, 1.05, ZE), P(7.0, 1.05, ZR), P(7.0, 0.2, ZB - 3)]);
        for (let x = 1.15; x < 7; x += 0.3) {
          const q = P(x, 1.14, ZR);
          s += poly([[q[0] - 1.8, q[1]], [q[0] + 1.8, q[1]], [q[0], q[1] - 3.6]], '#8c3c20');
        }
        // Akroterion na narożu.
        const r = P(7.05, -0.06, ZB);
        s += `<path d="M${n1(r[0] - 4)},${n1(r[1])} Q${n1(r[0] - 4)},${n1(r[1] - 7)} ${n1(r[0])},${n1(r[1] - 9)} Q${n1(r[0] + 4)},${n1(r[1] - 7)} ${n1(r[0] + 4)},${n1(r[1])} Z" fill="#e2d6bb" stroke="#a8987a" stroke-width=".6"/>`;
        out.push({ d: D(4.0, 0.5), s: warm(s) });
      }

      // ---------- posąg z brązu (doryforos) na cokole, w prawym tylnym rogu areny ----------
      {
        const [sx, sy] = [6.35, 1.62];
        let s = A.shadow(P(sx, sy), 16, 6);
        s += boxM(sx - 0.34, sy - 0.34, 0.68, 0.68, 6, '#b9ab8e', 0, 'stone');
        s += boxM(sx - 0.25, sy - 0.25, 0.5, 0.5, 22, MARBLE, 6, 'stone');
        s += box(sx - 0.3, sy - 0.3, 0.6, 0.6, 3, '#f1ebdf', 28);
        s += A.poly(A.faceL(y0 + sy + 0.25, x0 + sx - 0.15, x0 + sx + 0.15, 14, 20), '#c99a45');
        const top = P(sx, sy, 31);
        // Malowany brązowy hoplita (art.js); bez obrazu dawny wektor wojownika.
        s += A.akSprite?.('statue', [top[0] + 1, top[1] + 3], 74, { ax: 0.52 }) || `<g transform="translate(${n1(top[0])},${n1(top[1])}) scale(-1.75,1.75)">${A.warrior({ palette: 'bronze', shield: '#a8743a', tool: A.TOOLS.spear })}</g>`;
        out.push({ d: D(sx, sy), s });
      }

      // ---------- stojaki z bronią: włócznie, tarcze, hełm ----------
      const rackAt = (x, y, along) => {
        // along = 'x' — stojak równoległy do osi x; 'y' — do osi y.
        const dx = along === 'x' ? 0.42 : 0;
        const dy = along === 'y' ? 0.42 : 0;
        const a = [x - dx, y - dy];
        const b = [x + dx, y + dy];
        let s = A.shadow(P(x, y), 16, 5);
        // Malowany stojak z dorami, przed nim dwie aspis i hełm na słupku (art.js); bez obrazów wektor niżej.
        if (A.akHas?.('rack') && along === 'x') {
          const q = P(x, y);
          s += A.akSprite?.('rack', [q[0], q[1] + 4], 50);
          for (const [f, k, m] of [[0.26, 'shieldB', 'aspis3'], [0.7, 'shieldR', 'aspis1']]) {
            const c = P(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 0.14);
            s += A.blb?.(m, [c[0], c[1] + 1], 19, { shadow: 6 }) || A.akSprite?.(k, [c[0], c[1] + 1], 17, { shadow: 6 });
          }
          return s + A.akSprite?.('helmet', P(b[0] + 0.05, b[1] + 0.02, 15), 12);
        }
        for (const [px, py] of [a, b]) s += seg(P(px, py), P(px, py, 22), '#6b4421', 2.2);
        s += seg(P(a[0], a[1], 20), P(b[0], b[1], 20), '#7a5230', 2) + seg(P(a[0], a[1], 6), P(b[0], b[1], 6), '#7a5230', 1.8);
        for (let i = 0; i < 5; i++) {
          const f = 0.1 + i * 0.2;
          const bx = a[0] + (b[0] - a[0]) * f;
          const by = a[1] + (b[1] - a[1]) * f;
          const foot = P(bx + (along === 'x' ? 0 : 0.08), by + (along === 'x' ? 0.08 : 0));
          const tip = P(bx - (along === 'x' ? 0 : 0.06), by - (along === 'x' ? 0.06 : 0), 46);
          s += seg(foot, tip, '#8a6640', 1.2) + poly([[tip[0], tip[1] - 5], [tip[0] + 1.6, tip[1] + 0.5], [tip[0] - 1.6, tip[1] + 0.5]], '#c99a45');
        }
        // Tarcze oparte o stojak od przodu.
        for (const f of [0.28, 0.72]) {
          const c = P(a[0] + (b[0] - a[0]) * f + (along === 'y' ? 0.12 : 0), a[1] + (b[1] - a[1]) * f + (along === 'x' ? 0.12 : 0), 9);
          s += `<ellipse cx="${n1(c[0])}" cy="${n1(c[1])}" rx="7.6" ry="8.4" fill="url(#gBronze)" stroke="#6e4a1c" stroke-width="1.2"/><ellipse cx="${n1(c[0])}" cy="${n1(c[1])}" rx="3.2" ry="3.6" fill="none" stroke="#e6bf6e" stroke-width="1"/>`;
        }
        // Hełm koryncki na słupku.
        const h = P(b[0], b[1], 22);
        s += `<path d="M${n1(h[0] - 4.5)},${n1(h[1] + 1)} C${n1(h[0] - 5)},${n1(h[1] - 8)} ${n1(h[0] + 4.5)},${n1(h[1] - 9)} ${n1(h[0] + 5)},${n1(h[1] - 2)} L${n1(h[0] + 5)},${n1(h[1] + 2)} L${n1(h[0] + 2)},${n1(h[1] + 2)} L${n1(h[0] + 2)},${n1(h[1] - 1)} L${n1(h[0] - 1)},${n1(h[1] - 1)} L${n1(h[0] - 2)},${n1(h[1] + 2)} Z" fill="#c99a45" stroke="#8a6125" stroke-width=".6"/>`;
        s += `<path d="M${n1(h[0] - 6)},${n1(h[1] - 5)} C${n1(h[0] - 3)},${n1(h[1] - 13)} ${n1(h[0] + 5)},${n1(h[1] - 13)} ${n1(h[0] + 6.5)},${n1(h[1] - 6)}" fill="none" stroke="#8f1a17" stroke-width="2.4"/>`;
        return s;
      };
      out.push({ d: D(5.25, 1.45), s: rackAt(5.25, 1.45, 'x') });
      out.push({ d: D(1.85, 1.45), s: rackAt(1.85, 1.45, 'x') });

      // ---------- kamienna ławka pod tylną stoją ----------
      if (A.blbHas?.('bench')) {
        let s = A.blb('bench', P(3.92, 1.5), 19, { shadow: 16 });
        if (A.blbHas('obasket')) s += A.blb('obasket', P(4.62, 1.6), 11, { shadow: 6 });
        out.push({ d: D(3.85, 1.4), s });
      } else {
        let s = A.shadow(P(3.85, 1.4), 18, 5);
        for (const x of [3.45, 4.2]) s += boxM(x, 1.3, 0.16, 0.24, 8, '#b9ab8e', 0, 'stone');
        s += boxM(3.35, 1.27, 1.05, 0.3, 3, '#d9ccb0', 8, 'stone');
        // Ręcznik i strigil (skrobaczka) na ławce, aryballos z oliwą obok.
        s += poly(A.topQ(x0 + 3.6, y0 + 1.3, x0 + 3.9, y0 + 1.55, 11.2), '#efe3c6');
        s += `<path d="M${A.pts([P(4.05, 1.42, 11.5)])} q4,-3 7,0" fill="none" stroke="#c99a45" stroke-width="1.3"/>`;
        const ar = P(4.6, 1.55);
        s += ell(ar, 3.4, 1.4, 'rgba(30,20,8,.25)') + `<circle cx="${n1(ar[0])}" cy="${n1(ar[1] - 3.6)}" r="3.4" fill="#a9562b"/><rect x="${n1(ar[0] - 1)}" y="${n1(ar[1] - 9)}" width="2" height="2.6" fill="#a9562b"/>`;
        out.push({ d: D(3.85, 1.4), s });
      }

      // ---------- koryto z wodą przy bramie ----------
      if (A.blbHas?.('trough')) {
        out.push({ d: D(1.62, 5.5), s: A.blb('trough', P(1.7, 5.78), 21, { shadow: 13 }) });
      } else {
        let s = A.shadow(P(1.62, 5.5), 14, 5);
        s += boxM(1.3, 5.25, 0.62, 0.5, 11, '#bdb093', 0, 'stone');
        s += A.poly(A.topQ(x0 + 1.37, y0 + 5.32, x0 + 1.85, y0 + 5.68, 10.5), '#6f9fae');
        s += A.poly(A.topQ(x0 + 1.42, y0 + 5.37, x0 + 1.67, y0 + 5.49, 10.6), 'rgba(235,247,252,.45)');
        // Dzban przy korycie.
        const j = P(2.1, 5.72);
        s += ell(j, 3.6, 1.5, 'rgba(30,20,8,.25)') + `<path d="M${n1(j[0] - 2)},${n1(j[1] - 11)} L${n1(j[0] + 2)},${n1(j[1] - 11)} Q${n1(j[0] + 4.5)},${n1(j[1] - 6)} ${n1(j[0] + 2.5)},${n1(j[1])} L${n1(j[0] - 2.5)},${n1(j[1])} Q${n1(j[0] - 4.5)},${n1(j[1] - 6)} ${n1(j[0] - 2)},${n1(j[1] - 11)} Z" fill="#b5602f"/>`;
        out.push({ d: D(1.62, 5.5), s });
      }

      // ---------- herma Heraklesa (patron palestry) przy bramie, od strony areny ----------
      {
        const [hx, hy] = [1.12, 4.95];
        let s = A.shadow(P(hx, hy), 8, 3);
        if (A.blbHas?.('herm')) {
          out.push({ d: D(hx, hy), s: s + A.blb('herm', P(hx, hy + 0.04), 40) });
        } else {
        s += A.box(x0 + hx - 0.16, y0 + hy - 0.16, 0.32, 0.32, 4, '#b9ab8e');
        s += A.box(x0 + hx - 0.11, y0 + hy - 0.11, 0.22, 0.22, 26, '#e2d8c4', 4);
        const h = P(hx, hy, 30);
        s += `<circle cx="${n1(h[0])}" cy="${n1(h[1] - 4.5)}" r="4.6" fill="#e6dfcf"/><path d="M${n1(h[0] - 4.6)},${n1(h[1] - 6)} Q${n1(h[0])},${n1(h[1] - 13)} ${n1(h[0] + 4.6)},${n1(h[1] - 6)} L${n1(h[0] + 5)},${n1(h[1] - 1)} Q${n1(h[0])},${n1(h[1] - 5)} ${n1(h[0] - 5)},${n1(h[1] - 1)} Z" fill="#c8b98f"/>`;
        s += `<ellipse cx="${n1(h[0])}" cy="${n1(h[1] - 13)}" rx="4.4" ry="1.7" fill="none" stroke="#6d824a" stroke-width="1.5"/>`;
        out.push({ d: D(hx, hy), s });
        }
      }

      // ---------- kukły treningowe (kołyszą się przy uderzeniach) ----------
      DUMMIES.forEach(([dx, dy]) => {
        const [fx, fy] = P(dx, dy);
        const body = A.dummy(x0 + dx, y0 + dy);
        out.push({ d: D(dx, dy), s: `<g transform="translate(${n1(fx)},${n1(fy)})"><g class="wobble"><g transform="scale(1.35) translate(${n1(-fx)},${n1(-fy)})">${body}</g></g></g>` });
      });

      // ---------- drobiazgi na piasku: hantle do skoków, dysk ----------
      {
        let s = '';
        // hantle wektorowe tylko bez malowanego dysku (malowane: dysk, wałek i grabie)
        if (!A.blbHas?.('discus')) for (const [x, y] of [[6.05, 5.45], [6.17, 5.57]]) {
          const q = P(x, y);
          s += `<path d="M${n1(q[0] - 4)},${n1(q[1] - 1)} Q${n1(q[0])},${n1(q[1] - 5)} ${n1(q[0] + 4)},${n1(q[1] - 1)} L${n1(q[0] + 3)},${n1(q[1] + 1)} Q${n1(q[0])},${n1(q[1] - 1.5)} ${n1(q[0] - 3)},${n1(q[1] + 1)} Z" fill="#8f8270"/>`;
        }
        const dq = P(5.7, 5.6);
        if (A.blbHas?.('discus')) {
          s += A.blb('discus', [dq[0], dq[1] + 2], 6.5);
          s += A.blb('roller', P(6.45, 5.25), 16, { shadow: 8 }) + A.blb('rake', P(6.55, 4.6), 15);
        } else s += ell(dq, 4.6, 2.2, '#b98a3c', ' stroke="#7a5a24" stroke-width=".8"') + ell(dq, 1.4, 0.7, '#e6bf6e');
        out.push({ d: D(6.0, 5.5), s });
      }

      return out;
    },
  };
})();
