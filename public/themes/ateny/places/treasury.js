'use strict';
// Ateny: Mennica — kwadratowy budynek z porosu z pasem marmurowych ortostatów, z doryckim gankiem in antis od +y,
// dachem z dachówki z otworem dymnym nad piecami (bez komina), spiżowymi drzwiami z ryglem i stelami z rachunkami;
// na placu waga belkowa (na szalkach sztabki srebra i odważniki z brązu), skrzynie okute żelazem, stół menniczy
// z kowadełkiem, stemplem, młotkiem i misą sów, paleta srebra z Laurionu, półki z koszami monet, kolumna wotywna
// z sową z brązu, pryzma węgla drzewnego i basen wyłożony zaprawą. Bito tu monety z brązu; srebro na placu to
// umowność gry (skarbiec, waga i spis to baza danych). Biblia: .ai/ateny/BIBLIA.md §2.3. Geometria (działka, bloki,
// drzwi, stanowiska, tabliczka) 1:1 z antyk/places/treasury.js. Bez zestawu window.AtKit zostaje moduł Antyku.
(() => {
  const AK = window.AtKit;
  const ART = window.Art;
  if (!AK || !ART || typeof AK.plot !== 'function') return;
  const BASE = (window.Places || {}).treasury; // moduł Antyku: zapas, gdyby rysunek Aten zawiódł
  const { C } = AK;
  const { n1, shade } = ART;
  const SH = AK.SH;

  // Srebro (chłodna szarość z jasnym wierzchem i ciemnym bokiem: metal, nie biel), krążki z brązu, węgiel, wiklina,
  // worki ze skóry i lnu.
  const SILVER = '#a7adb3';
  const SILVER_L = '#d3d8dc';
  const SILVER_D = '#646c74';
  const BRONZE_FLAN = '#b07a3a';
  const COAL = ['#2b2622', '#3a332d', '#24201c', '#4a423a'];
  const WICKER = '#b48a52';
  const SACKS = ['#7a5634', '#6b4a2e', '#cdbf9e', '#8a6a44', '#bfae8a'];

  // ---------- wymiary budynku ----------
  const ZS = 9; // stylobat (trzy stopnie po 3 px)
  const CH = 70; // kolumny ganku i ściany celli
  const CR = CH / 11; // promień trzonu (dorycka ok. 5.5 dolnej średnicy)
  const ZT = ZS + CH; // 79: góra kapiteli
  const EH = 21; // belkowanie (0.3 × CH)
  const ZE = ZT + EH; // 100: okap dachu
  const WX0 = 1.6; // ściany celli (jak skarbczyk Antyku)
  const WX1 = 4.4;
  const WY0 = 0.5;
  const DY = 3.02; // ściana z drzwiami
  const FY = 3.45; // czoło ant
  const CY = 3.28; // oś kolumn ganku
  const AW = 0.26; // szerokość anty
  const COLS = [2.577, 3.423]; // dwie kolumny między antami, trzy równe przęsła
  const DOOR = [2.67, 3.33];

  // ---------- rozstawienie placu (pozycje i obrysy z Antyku) ----------
  const PALLET = [0.16, 3.96, 0.78, 1.1]; // paleta srebra w miejscu kołyski amfor (x 0.14…, y 4.12)
  const SHELVES = [[1.55, 2.6, 4.0, 12], [1.42, 2.47, 4.32, 6], [4.85, 5.35, 2.5, 12], [4.78, 5.28, 2.82, 6]]; // [xa, xb, y, wysokość półki]
  const HEAP = [4.8, 0.98, 0.54, 0.84]; // pryzma węgla w miejscu grzędy z amforami
  const BASIN = [5.08, 0.56, 0.44, 0.36]; // basen w ziemi, za pryzmą
  const VCOL = [5.45, 0.3]; // kolumna wotywna
  const CHESTS = [[5.2, 5.45, 0.46, 0.32], [4.95, 4.15, 0.42, 0.3]];
  const TABLE = [4.3, 5.8];
  const SCALE = [3.74, 4.28];
  const OPAION = [3.62, 0.86];

  // Worek (2D, dno w 0,0, ok. 11 px przy k = 1): brzuchaty, ściągnięty sznurkiem pod szyjką.
  const SACK = 'M-4.6,-0.4 C-5.5,-3.6 -4.9,-7.1 -2.3,-8.5 L-1.5,-9.3 L-2,-10.7 Q0,-11.5 2,-10.7 L1.5,-9.3 L2.3,-8.5 C4.9,-7.1 5.5,-3.6 4.6,-0.4 Q0,1 -4.6,-0.4 Z';
  const sack2d = (c, k = 1, rot = 0) => `<g transform="rotate(${rot}) scale(${k})"><path d="${SACK}" fill="${c}" stroke="${shade(c, -0.45)}" stroke-width=".45"/><path d="${SACK}" fill="url(#at-kit-vase)"/>`
    + `<path d="M-1.7,-9.2 Q0,-8.6 1.7,-9.2" fill="none" stroke="#3a2614" stroke-width=".75"/><path d="M-2.8,-6.2 Q-1.1,-5 0.7,-5.8 M1.6,-3.2 Q2.8,-2.4 3.2,-1.2" fill="none" stroke="${shade(c, -0.32)}" stroke-width=".42"/></g>`;
  // Płaski kosz z wikliny z kopczykiem monet (dno w 0,0, ok. 6 px przy k = 1): plecionka w skośne pasma,
  // gruba krawędź, monety jako krążki z ciemnym rantem i jasnym wierzchem.
  const COIN_HEAP = [[-2.5, -5.3], [-1.1, -5.9], [0.4, -5.5], [1.9, -5.8], [2.9, -5.1], [-1.8, -4.6], [-0.3, -4.7], [1.2, -4.8], [-0.6, -6.5], [1, -6.6], [0.2, -7.1]];
  const basket2d = (k = 1, coin = 'silver') => {
    const top = coin === 'bronze' ? '#c98d4a' : SILVER_L;
    const mid = coin === 'bronze' ? '#9a6430' : '#a9b0b6';
    const rim = coin === 'bronze' ? '#6e4419' : SILVER_D;
    let s = `<path d="M-3.7,0 L-4.9,-3.9 L4.9,-3.9 L3.7,0 Q0,1.2 -3.7,0 Z" fill="${WICKER}" stroke="#6b4a26" stroke-width=".4"/>`;
    s += '<path d="M-3.3,-.4 L-2.2,-3.6 M-1.6,-.1 L-.5,-3.7 M.1,0 L1.2,-3.7 M1.8,-.1 L2.9,-3.6 M3.3,-.6 L4.2,-3.4" fill="none" stroke="#8a6438" stroke-width=".42"/>';
    s += '<path d="M-3.7,0 L-4.9,-3.9 L4.9,-3.9 L3.7,0 Q0,1.2 -3.7,0 Z" fill="url(#at-kit-vase)"/>';
    s += `<path d="M-4.7,-4.2 Q-3.6,-7.4 0,-7.6 Q3.6,-7.4 4.7,-4.2 Z" fill="${mid}"/>`;
    s += `<g fill="${top}" stroke="${rim}" stroke-width=".3">${COIN_HEAP.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx=".95" ry=".55"/>`).join('')}</g>`;
    s += '<ellipse cx="0" cy="-3.9" rx="4.9" ry="1.15" fill="none" stroke="#7a5630" stroke-width=".9"/>';
    return k === 1 ? s : `<g transform="scale(${k})">${s}</g>`;
  };
  // Sztaba srebra jako bryła: jasny wierzch, ciemny bok od cienia, średni od słońca, błysk na krawędzi.
  const bar = (K, x, y, w, d, h, z, t = 0) => {
    const { P, poly, seg } = K;
    const top = shade(SILVER_L, -0.04 - t);
    let s = poly(K.fL(y + d, x, x + w, z, z + h), shade(SILVER, -0.28 - t)) + poly(K.fR(x + w, y, y + d, z, z + h), shade(SILVER, -0.06 - t));
    s += poly(K.topQ(x, y, x + w, y + d, z + h), top);
    return s + seg(P(x, y + d, z + h), P(x + w, y + d, z + h), 'rgba(255,255,255,.75)', 0.4) + seg(P(x + w, y + d, z + h), P(x + w, y, z + h), 'rgba(255,255,255,.55)', 0.35);
  };
  // Placek srebra (okrągła sztabka): ciemny rant, jasny wierzch z łukiem połysku.
  const cake = (x, y, rx = 3.5) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(rx * 0.45)}" fill="${SILVER_D}"/>`
    + `<ellipse cx="${n1(x)}" cy="${n1(y - 0.65)}" rx="${n1(rx * 0.94)}" ry="${n1(rx * 0.4)}" fill="${SILVER}"/>`
    + `<path d="M${n1(x - rx * 0.5)},${n1(y - 0.9)} Q${n1(x)},${n1(y - 1.75)} ${n1(x + rx * 0.62)},${n1(y - 0.95)}" fill="none" stroke="${SILVER_L}" stroke-width=".55"/>`;
  // Sowa z brązu (posążek na kolumnie wotywnej): tułów z profilu w prawo, głowa en face (BIBLIA §8.6), stopy w 0,0.
  const OWL_BODY = 'M-1.9,-2.2 C-3.9,-1.2 -4.6,1.6 -4,3.9 L-6.4,6.9 L-2.7,6.1 C-1.4,6.9 0.9,7.1 2.3,6.3 C3.9,5.3 4.5,2.7 3.9,0.4 C3.5,-1.2 2.7,-2.2 1.7,-2.6 Z';
  const OWL_HEAD = 'M-2.1,-4.3 C-2.1,-6.5 -0.6,-7.4 1,-7.4 C2.6,-7.4 4.1,-6.5 4.1,-4.3 C4.1,-2.6 2.8,-1.4 1,-1.4 C-0.8,-1.4 -2.1,-2.6 -2.1,-4.3 Z';
  const bronzeOwl = (k) => `<g transform="scale(${k}) translate(0,-7.9)">`
    + `<path d="${OWL_BODY}" fill="url(#at-kit-brz)" stroke="#4a3010" stroke-width=".45"/><path d="${OWL_HEAD}" fill="url(#at-kit-brz)" stroke="#4a3010" stroke-width=".45"/>`
    + '<path d="M-2.9,-.2 C-2.5,2 -1.9,3.9 -.6,5.4" fill="none" stroke="#5e3f17" stroke-width=".6"/>'
    + '<circle cx="-.25" cy="-4.5" r="1.15" fill="#e9dcb8"/><circle cx="2.25" cy="-4.5" r="1.15" fill="#f3e9cc"/><circle cx="-.1" cy="-4.5" r=".5" fill="#2a1a0c"/><circle cx="2.4" cy="-4.5" r=".5" fill="#2a1a0c"/>'
    + '<path d="M.55,-3.3 L1.45,-3.3 L1,-2.3 Z" fill="#5e3f17"/><path d="M.4,6.7 V7.9 M1.9,6.5 V7.7" stroke="#5e3f17" stroke-width=".8" stroke-linecap="round"/>'
    + '<path d="M2.8,-6.6 C3.6,-5.8 3.9,-4.6 3.7,-3.4 M3.2,1 C3.6,2.4 3.4,3.8 2.8,4.8" fill="none" stroke="#ecc77d" stroke-width=".45" opacity=".8"/></g>';

  function draw(x0, y0, A) {
    const K = AK.plot(A, x0, y0);
    const { P, poly, seg } = K;
    const pieces = [];
    const add = (gx, gy, s) => pieces.push(K.piece(gx, gy, s));

    // ---------- teren: długie cienie, płyty przed schodami, ubita ziemia, basen ----------
    {
      let g = K.sh(1.25, 0.15, 3.5, 3.65, 120, 0.18);
      // pas płyt z wapienia przed stopniami (posadzka placu pod spodem jest z bruku)
      g += AK.slabs(K, 1.32, 3.8, 3.36, 0.52, { c: '#cbc0a7', size: 0.42, along: 'x', vary: 0.05 });
      // wydeptana ziemia przy palecie, przy wadze i wzdłuż drogi noszącego po pasie ziemi
      for (const [gx, gy, rx, ry] of [[1.6, 4.75, 1.2, 0.45], [5.5, 2.0, 0.42, 1.1], [3.5, 4.75, 0.5, 0.35]]) {
        const [x, y] = P(gx, gy);
        g += K.ell([x, y], (rx + ry) * 32, (rx + ry) * 14, 'rgba(120,92,52,.09)');
      }
      // pył węglowy wokół pryzmy
      {
        const [x, y] = P(HEAP[0] + HEAP[2] / 2, HEAP[1] + HEAP[3] / 2);
        g += K.ell([x, y + 1], 26, 11, 'rgba(36,30,26,.16)') + K.ell([x + 6, y + 4], 12, 5, 'rgba(36,30,26,.12)');
      }
      // basen wyłożony zaprawą: wpuszczony w ziemię, z krawężnikiem i wodą
      {
        const [bx, by, bw, bd] = BASIN;
        g += poly(K.topQ(bx - 0.04, by - 0.04, bx + bw + 0.04, by + bd + 0.04, 0), '#b9b2a2', ' stroke="rgba(70,60,45,.45)" stroke-width=".6"');
        g += poly(K.topQ(bx + 0.03, by + 0.03, bx + bw - 0.03, by + bd - 0.03, 0), '#8f8a7e');
        // ścianki wnętrza (widać tylną i lewą), woda niżej krawędzi
        g += poly([P(bx + 0.03, by + 0.03), P(bx + bw - 0.03, by + 0.03), P(bx + bw - 0.03, by + 0.03, -3), P(bx + 0.03, by + 0.03, -3)], '#a39c8e');
        g += poly([P(bx + 0.03, by + 0.03), P(bx + 0.03, by + bd - 0.03), P(bx + 0.03, by + bd - 0.03, -3), P(bx + 0.03, by + 0.03, -3)], '#9a9385');
        g += poly(K.topQ(bx + 0.05, by + 0.05, bx + bw - 0.03, by + bd - 0.03, -3), 'url(#at-kit-water)');
        const [wx, wy] = P(bx + bw * 0.62, by + bd * 0.4, -3);
        g += K.ell([wx, wy], 5, 1.1, 'rgba(255,255,255,.35)');
      }
      // cienie rzeczy na placu (w lewo, miękkie)
      g += K.sh(PALLET[0], PALLET[1], PALLET[2], PALLET[3], 30, 0.17);
      for (const [xa, xb, gy, h] of SHELVES) g += K.sh(xa - 0.05, gy - 0.1, xb - xa + 0.1, 0.2, h + 7, 0.15);
      g += K.sh(HEAP[0] + 0.04, HEAP[1] + 0.06, HEAP[2] - 0.08, HEAP[3] - 0.12, 18, 0.13);
      g += K.sh(VCOL[0] - 0.2, VCOL[1] - 0.2, 0.4, 0.4, 80, 0.18);
      for (const [gx, gy, w, d] of CHESTS) g += K.sh(gx - w / 2, gy - d / 2, w, d, 12, 0.2);
      g += K.sh(SCALE[0] - 0.15, SCALE[1] - 0.15, 0.3, 0.3, 46, 0.16);
      pieces.push(K.ground(g));
    }

    // ---------- Mennica ----------
    {
      let s = AK.krepis(K, 1.25, 0.15, 3.5, 3.65, 3, ZS, C.hym, { top: '#c2c5c2' });
      // cella: poros na stopce z hymettyjskiego, pas marmurowych ortostatów
      s += AK.wall(K, WX0, WY0, WX1 - WX0, DY - WY0, CH, 'ashlar', { z: ZS });
      // małe okna wysoko w ścianie bocznej (światło i przewiew dla pieców)
      for (const y of [1.0, 1.95]) s += AK.win(K, 'R', WX1, y, y + 0.22, ZS + 50, 11, { shut: 'open' });
      // ganek: ściana z drzwiami w cieniu dachu, ciemniej pod stropem; posadzka ganku w cieniu
      s += poly(K.fL(DY + 0.002, WX0 + AW, WX1 - AW, ZS, ZT), `rgba(${SH},.24)`) + poly(K.fL(DY + 0.003, WX0 + AW, WX1 - AW, ZT - 26, ZT), `rgba(${SH},.16)`) + poly(K.fL(DY + 0.004, WX0 + AW, WX1 - AW, ZT - 10, ZT), `rgba(${SH},.14)`);
      s += AK.door(K, 'L', DY + 0.005, DOOR[0], DOOR[1], ZS, 48, { mat: 'bronze', bolt: true, consoles: true });
      s += poly(K.topQ(WX0 + AW, DY, WX1 - AW, FY - 0.02, ZS), `rgba(${SH},.16)`);
      // sandały przy progu (ślad życia)
      for (const [dx, dy] of [[2.86, 3.14], [2.94, 3.2]]) s += poly(K.topQ(dx, dy, dx + 0.09, dy + 0.035, ZS + 0.2), '#6b4a2e');
      // anty: wysunięte końce ścian bocznych z tego samego porosu z ortostatami, z marmurowym kapitelem;
      // kolejność: anta tylna (lewa), kolumny, anta przednia (prawa)
      const anta = (xa) => {
        let a = AK.wall(K, xa, DY, AW, FY - DY, CH - 3, 'ashlar', { z: ZS });
        const zc = ZS + CH - 3;
        a += K.box(xa - 0.025, DY - 0.01, AW + 0.05, FY - DY + 0.035, 3, C.marbleL, zc);
        const pl = `M${n1(P(xa - 0.025, FY + 0.027, zc + 1.4)[0])},${n1(P(xa - 0.025, FY + 0.027, zc + 1.4)[1])}L${n1(P(xa + AW + 0.025, FY + 0.027, zc + 1.4)[0])},${n1(P(xa + AW + 0.025, FY + 0.027, zc + 1.4)[1])}L${n1(P(xa + AW + 0.027, DY - 0.01, zc + 1.4)[0])},${n1(P(xa + AW + 0.027, DY - 0.01, zc + 1.4)[1])}`;
        return a + `<path d="${pl}" fill="none" stroke="${C.red}" stroke-width=".8" stroke-dasharray="1.1 1.1" opacity=".78"/><path d="${pl}" fill="none" stroke="${C.blue}" stroke-width=".8" stroke-dasharray="1.1 1.1" stroke-dashoffset="1.1" opacity=".78"/>`;
      };
      s += anta(WX0);
      for (const gx of COLS) s += AK.doric(K, gx, CY, ZS, CH, CR);
      s += anta(WX1 - AW);
      // stele z rachunkami po bokach wejścia, na stylobacie przed antami
      s += AK.stele(K, 1.73, 3.55, 34, { z: ZS, face: 'y' }) + AK.stele(K, 4.27, 3.55, 32, { z: ZS, face: 'y', crown: 'pediment' });
      // belkowanie dorycke i dach z frontonem od +y (fronton bez rzeźb: budynek użytkowy)
      const R = { x0: WX0 - 0.02, y0: WY0 - 0.02, x1: WX1 + 0.02, y1: CY + AK.capDepth('doric', CR) };
      s += AK.entablature(K, R, ZT, 'doric', { cols: { x: [WX0 + AW / 2, ...COLS, WX1 - AW / 2] }, colH: CH });
      s += AK.roof(K, R, ZE, 'y', { ped: { fig: 'none' } });
      // otwór dymny z glinianym kapturkiem przy tylnej krawędzi dachu; dym z pieców (rusza się przy pracy)
      const oz = AK.roofZ(R, 'y', ZE, OPAION[0], OPAION[1]);
      s += AK.opaion(K, OPAION[0], OPAION[1], oz);
      s += A.smoke(P(OPAION[0], OPAION[1], oz + 5));
      add(3, 1.9, s);
    }

    // ---------- paleta srebra z Laurionu: sztaby na krzyż, placki srebra, worki ----------
    {
      const [px, py, pw, pd] = PALLET;
      let s = K.box(px, py, pw, pd, 3, C.woodD);
      for (const f of [0.25, 0.5, 0.75]) s += seg(P(px + pw * f, py + pd, 0.4), P(px + pw * f, py + pd, 2.6), 'rgba(30,16,6,.45)', 0.5);
      // stos sztab: warstwy na przemian wzdłuż x i y
      const sx = px + 0.1;
      const sy = py + 0.08;
      const sw = 0.36;
      const sd = 0.36;
      const BH = 2.3;
      for (let i = 0; i < 7; i++) {
        const z = 3 + i * BH;
        for (let j = 0; j < 3; j++) {
          const t = ((i * 3 + j) % 4) * 0.025;
          if (i % 2 === 0) s += bar(K, sx, sy + 0.025 + (j * (sd - 0.05)) / 2.6, sw, 0.075, BH, z, t);
          else s += bar(K, sx + 0.025 + (j * (sw - 0.05)) / 2.6, sy, 0.075, sd, BH, z, t);
        }
      }
      const zt = 3 + 7 * BH;
      // dwa worki na stosie i placki srebra obok stosu
      s += K.at(P(sx + 0.12, sy + 0.16, zt), sack2d(SACKS[2], 0.82, -8));
      s += K.at(P(sx + 0.27, sy + 0.24, zt), sack2d(SACKS[0], 0.74, 10));
      {
        const [cx, cy] = P(px + 0.6, py + 0.3, 3);
        for (let i = 0; i < 4; i++) s += cake(cx + (i % 2) * 0.4, cy - i * 1.55, 3.6);
        const [dx, dy] = P(px + 0.66, py + 0.56, 3);
        for (let i = 0; i < 2; i++) s += cake(dx - (i % 2) * 0.3, dy - i * 1.55, 3.4);
      }
      // worki z przodu palety, oparte o stos
      for (const [gx, gy, c, k, r] of [[0.32, 4.62, SACKS[1], 1, -6], [0.55, 4.76, SACKS[3], 0.94, 5], [0.78, 4.86, SACKS[4], 0.86, -3], [0.36, 4.92, SACKS[0], 0.9, 8]]) {
        s += K.at(P(gx, gy, 3), sack2d(c, k, r));
      }
      add(0.5, 4.1, s);
    }

    // ---------- półki z koszami monet (w miejscach stojaków Antyku) ----------
    const shelf = (xa, xb, gy, h) => {
      let s = '';
      const d = 0.2;
      const ya = gy - d / 2;
      for (const gx of [xa + 0.04, xb - 0.04]) for (const yy of [ya + 0.03, ya + d - 0.03]) s += K.box(gx - 0.02, yy - 0.02, 0.04, 0.04, h, shade(C.wood, -0.2));
      s += K.box(xa, ya, xb - xa, d, 1.6, C.wood, h);
      s += seg(P(xa, ya + d, h + 0.8), P(xb, ya + d, h + 0.8), 'rgba(40,22,8,.35)', 0.45);
      const n = Math.max(2, Math.round((xb - xa) / 0.27));
      for (let i = 0; i < n; i++) {
        const gx = xa + ((i + 0.5) * (xb - xa)) / n;
        const coin = (i + Math.round(gy * 10)) % 4 === 3 ? 'bronze' : 'silver';
        s += K.at(P(gx, gy, h + 1.6), basket2d(0.92 + ((i * 7 + Math.round(gy * 3)) % 3) * 0.05, coin));
      }
      return s;
    };
    // długie półki sortujemy po lewym (tylnym) końcu, żeby noszący przed nimi był rysowany na wierzchu
    for (const [xa, xb, gy, h] of SHELVES) add(xa, gy, shelf(xa, xb, gy, h));

    // ---------- pryzma węgla drzewnego na pasie ziemi ----------
    {
      const [hx, hy, hw, hd] = HEAP;
      const [cx, cy] = P(hx + hw / 2, hy + hd / 2);
      let s = `<path d="M${n1(cx - 22)},${n1(cy + 4)} C${n1(cx - 18)},${n1(cy - 8)} ${n1(cx - 8)},${n1(cy - 17)} ${n1(cx + 1)},${n1(cy - 17.5)} C${n1(cx + 10)},${n1(cy - 16)} ${n1(cx + 19)},${n1(cy - 6)} ${n1(cx + 22)},${n1(cy + 2)} Q${n1(cx + 2)},${n1(cy + 12)} ${n1(cx - 22)},${n1(cy + 4)} Z" fill="${COAL[0]}"/>`;
      // bryłki: ciemne wieloboki z matowym połyskiem od prawej
      let lumps = '';
      let hi = '';
      for (let i = 0; i < 26; i++) {
        const a = AK.hash(i, 3.7);
        const b = AK.hash(i, 9.1);
        const t = (a - 0.5) * 2;
        const lx = cx + t * 19 * (1 - b * 0.55);
        const ly = cy + 3 - b * 18 * (1 - Math.abs(t) * 0.6) + Math.abs(t) * 2;
        const r = 1.6 + AK.hash(i, 1.3) * 1.5;
        lumps += `M${n1(lx - r)},${n1(ly)} L${n1(lx - r * 0.3)},${n1(ly - r * 0.8)} L${n1(lx + r * 0.8)},${n1(ly - r * 0.5)} L${n1(lx + r)},${n1(ly + r * 0.3)} L${n1(lx + r * 0.1)},${n1(ly + r * 0.7)} Z`;
        if (t > -0.3) hi += `M${n1(lx - r * 0.2)},${n1(ly - r * 0.7)} L${n1(lx + r * 0.7)},${n1(ly - r * 0.45)}`;
      }
      s += `<path d="${lumps}" fill="${COAL[1]}" stroke="${COAL[2]}" stroke-width=".35"/>`;
      s += `<path d="${hi}" fill="none" stroke="#6d6458" stroke-width=".5" opacity=".7"/>`;
      s += `<path d="M${n1(cx - 22)},${n1(cy + 4)} C${n1(cx - 18)},${n1(cy - 8)} ${n1(cx - 8)},${n1(cy - 17)} ${n1(cx + 1)},${n1(cy - 17.5)} C${n1(cx + 10)},${n1(cy - 16)} ${n1(cx + 19)},${n1(cy - 6)} ${n1(cx + 22)},${n1(cy + 2)} Q${n1(cx + 2)},${n1(cy + 12)} ${n1(cx - 22)},${n1(cy + 4)} Z" fill="url(#at-kit-vase)" opacity=".6"/>`;
      // kosz na węgiel przy pryzmie i łopata wbita w pryzmę
      s += K.at(P(hx + hw - 0.05, hy + hd + 0.02), `<g transform="scale(1.05)"><path d="M-3.4,0 L-4.4,-6.4 L4.4,-6.4 L3.4,0 Q0,1.1 -3.4,0 Z" fill="${WICKER}" stroke="#6b4a26" stroke-width=".4"/><path d="M-3.8,-3.1 Q0,-2.2 3.8,-3.1" fill="none" stroke="#7a5630" stroke-width=".45"/><path d="M-3.4,0 L-4.4,-6.4 L4.4,-6.4 L3.4,0 Q0,1.1 -3.4,0 Z" fill="url(#at-kit-vase)"/><ellipse cx="0" cy="-6.4" rx="4.4" ry="1.5" fill="${COAL[0]}" stroke="#6b4a26" stroke-width=".45"/><path d="M-2.6,-6.6 l1,-1 1,.8 M.4,-6.9 l1.1,-.9 .9,.9 M-1,-5.9 l.9,-.6 .7,.5" fill="none" stroke="${COAL[3]}" stroke-width=".6"/></g>`);
      s += seg([cx + 6, cy - 12], [cx + 15, cy - 30], '#7a5636', 1.1) + `<path d="M${n1(cx + 3.6)},${n1(cy - 7.6)} L${n1(cx + 7.4)},${n1(cy - 9.6)} L${n1(cx + 8.2)},${n1(cy - 13)} L${n1(cx + 4.6)},${n1(cy - 11.6)} Z" fill="${C.iron}" stroke="#2c2d31" stroke-width=".35"/>`;
      add(hx + 0.15, hy + 0.2, s);
    }

    // ---------- kolumna wotywna z sową z brązu ----------
    {
      const [gx, gy] = VCOL;
      let c = K.box(gx - 0.2, gy - 0.2, 0.4, 0.4, 4, C.hym) + K.box(gx - 0.14, gy - 0.14, 0.28, 0.28, 3, C.marble, 4);
      c += AK.ionic(K, gx, gy, 7, 58, 3.4, { face: 'y', gold: true });
      // płytka pod posążkiem i sowa
      c += K.box(gx - 0.06, gy - 0.06, 0.12, 0.12, 2, '#7a5420', 65);
      c += K.at(P(gx, gy, 67), bronzeOwl(0.82));
      add(gx, gy, c);
    }

    // ---------- skrzynie okute żelazem, z odchylonym wiekiem, pełne srebra ----------
    const chest = (gx, gy, w, d) => {
      const xa = gx - w / 2;
      const ya = gy - d / 2;
      const H = 11;
      // wieko odchylone do tyłu, z okuciem
      let s = poly([P(xa, ya, H), P(xa + w, ya, H), P(xa + w, ya - 0.07, H + 12.5), P(xa, ya - 0.07, H + 12.5)], '#5c3a17');
      s += poly([P(xa + 0.03, ya - 0.005, H + 1), P(xa + w - 0.03, ya - 0.005, H + 1), P(xa + w - 0.03, ya - 0.065, H + 11.5), P(xa + 0.03, ya - 0.065, H + 11.5)], '#7a4e24');
      for (const t of [0.1, w - 0.1]) s += seg(P(xa + t, ya - 0.005, H + 0.6), P(xa + t, ya - 0.068, H + 12.3), C.iron, 1.1);
      s += K.boxM(xa, ya, w, d, H, C.wood, 0, 'plank');
      s += poly(K.topQ(xa + 0.03, ya + 0.03, xa + w - 0.03, ya + d - 0.03, H), '#2e1c0e');
      // srebro w środku: placki i monety
      for (let i = 0; i < 9; i++) {
        const [cx, cy] = P(xa + 0.08 + ((i % 3) * (w - 0.16)) / 2, ya + 0.07 + (Math.floor(i / 3) * (d - 0.14)) / 2, H + 0.6 + (i % 2) * 0.8);
        s += K.ell([cx, cy], 2.4, 1.15, i % 2 ? SILVER_L : SILVER, ` stroke="${SILVER_D}" stroke-width=".4"`);
      }
      s += poly([P(xa + 0.1, ya + 0.08, H + 1.4), P(xa + 0.3, ya + 0.08, H + 1.4), P(xa + 0.3, ya + 0.15, H + 1.4), P(xa + 0.1, ya + 0.15, H + 1.4)], SILVER_L);
      // okucia: pionowe taśmy na obu widocznych ścianach, taśma pozioma u dołu, narożniki, skobel zamka
      for (const t of [0.1, w - 0.1]) s += seg(P(xa + t, ya + d, 0.3), P(xa + t, ya + d, H), C.iron, 1.1);
      for (const t of [0.08, d - 0.08]) s += seg(P(xa + w, ya + t, 0.3), P(xa + w, ya + t, H), shade(C.iron, 0.12), 1);
      s += seg(P(xa, ya + d, 2.2), P(xa + w, ya + d, 2.2), shade(C.iron, -0.1), 0.8) + seg(P(xa + w, ya + d, 2.2), P(xa + w, ya, 2.2), C.iron, 0.8);
      const [hx, hy] = P(xa + w / 2, ya + d, H - 4);
      return s + `<rect x="${n1(hx - 1.1)}" y="${n1(hy - 0.4)}" width="2.2" height="3" rx=".5" fill="${C.iron}" stroke="#2c2d31" stroke-width=".3"/>`;
    };
    for (const [gx, gy, w, d] of CHESTS) add(gx, gy, chest(gx, gy, w, d));

    // ---------- stół menniczy: kowadełko z matrycą, stempel, młotek, misa sów, krążki z brązu ----------
    {
      const [gx, gy] = TABLE;
      const h = 13;
      let t = AK.table(K, gx, gy, { axis: 'x', len: 0.5, dep: 0.3, h });
      // kowadełko: żelazny klocek w drewnianym pniaku na blacie, w nim matryca (krążek z brązu)
      t += K.box(gx - 0.17, gy - 0.07, 0.11, 0.11, 2.2, C.woodD, h) + K.box(gx - 0.155, gy - 0.055, 0.08, 0.08, 1.6, C.iron, h + 2.2);
      t += K.ell(P(gx - 0.115, gy - 0.015, h + 3.85), 1.3, 0.6, '#b98a3c', ' stroke="#5e3f17" stroke-width=".25"');
      // stempel (górna matryca) leżący obok, młotek z drewnianym trzonkiem
      t += seg(P(gx - 0.04, gy - 0.09, h + 0.7), P(gx + 0.08, gy - 0.12, h + 0.7), C.iron, 1.5) + seg(P(gx + 0.08, gy - 0.12, h + 0.7), P(gx + 0.1, gy - 0.125, h + 0.7), '#b98a3c', 1.5);
      t += seg(P(gx - 0.06, gy + 0.1, h + 0.6), P(gx + 0.1, gy + 0.03, h + 0.6), '#7a5636', 1) + K.box(gx - 0.09, gy + 0.08, 0.06, 0.04, 1.6, C.iron, h);
      // misa w czarnym połysku z sowami (srebrne monety jako jasne kropki)
      const [bx, by] = P(gx + 0.13, gy + 0.02, h);
      t += `<path d="M${n1(bx - 4.2)},${n1(by - 2.2)} Q${n1(bx - 3.6)},${n1(by + 1.2)} ${n1(bx)},${n1(by + 1.3)} Q${n1(bx + 3.6)},${n1(by + 1.2)} ${n1(bx + 4.2)},${n1(by - 2.2)} Z" fill="${C.glaze}"/>`;
      t += K.ell([bx, by - 2.2], 4.2, 1.6, '#3a2e24') + K.ell([bx, by - 2.1], 3.5, 1.2, '#aeb5bb');
      t += `<g fill="${SILVER_L}">${[[-2, -2.4], [-0.8, -2.8], [0.6, -2.3], [1.9, -2.6], [-1.3, -1.7], [0.2, -1.6], [1.4, -1.9]].map(([dx, dy]) => `<circle cx="${n1(bx + dx)}" cy="${n1(by + dy)}" r=".6"/>`).join('')}</g>`;
      t += `<path d="M${n1(bx + 2.6)},${n1(by - 0.6)} Q${n1(bx + 3.4)},${n1(by - 1.4)} ${n1(bx + 3.7)},${n1(by - 2.1)}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".5"/>`;
      // krążki z brązu przy kowadełku (tu bito monety z brązu)
      for (const [dx, dy] of [[-0.02, 0.06], [0.02, 0.09], [-0.06, 0.1]]) t += K.ell(P(gx + dx, gy + dy, h + 0.4), 1.05, 0.5, BRONZE_FLAN, ' stroke="#6e4a1c" stroke-width=".25"');
      add(gx, gy, t);
    }

    // ---------- waga belkowa: na lewej szalce sztabki srebra, na prawej odważniki z brązu ----------
    {
      const [gx, gy] = SCALE;
      const [x, y] = P(gx, gy);
      const ZP = 46; // oś belki
      let s = K.box(gx - 0.15, gy - 0.15, 0.3, 0.3, 4, C.hym) + K.box(gx - 0.11, gy - 0.11, 0.22, 0.22, 1.5, '#c2c5c2', 4);
      // drewniany słup z jarzmem u góry
      s += K.box(gx - 0.035, gy - 0.035, 0.07, 0.07, ZP - 5.5, C.wood, 5.5);
      s += K.box(gx - 0.06, gy - 0.05, 0.12, 0.1, 2.4, C.woodD, ZP + 0.6);
      s += `<path d="M${n1(x - 2.4)},${n1(y - ZP - 3)} L${n1(x - 2.4)},${n1(y - ZP + 0.6)} M${n1(x + 2.4)},${n1(y - ZP - 3)} L${n1(x + 2.4)},${n1(y - ZP + 0.6)}" stroke="#4e3014" stroke-width="1.1"/>`;
      // belka z brązu, szalki na trzech sznurach (ok. 33 px pod belką, lewa przy dłoni ważącego)
      const L = 16;
      const drop = 33;
      let beam = `<path d="M${-L},.8 L${L},-.8" stroke="#7a5420" stroke-width="2.2" stroke-linecap="round"/><path d="M${-L},.1 L${L},-1.5" stroke="#ecc77d" stroke-width=".7"/>`;
      beam += '<path d="M-2.2,.5 L0,5.6 L2.2,.3" fill="none" stroke="#7a5420" stroke-width=".9"/>';
      for (const [px, py, load] of [[-L, 0.8, 'silver'], [L, -0.8, 'weights']]) {
        const pb = py + drop;
        beam += `<path d="M${px},${py} L${px - 5.6},${n1(pb)} M${px},${py} L${px + 5.6},${n1(pb)} M${px},${py} L${px + 0.8},${n1(pb + 0.9)}" stroke="#6e5a3a" stroke-width=".55"/>`;
        beam += `<path d="M${px - 6.4},${n1(pb)} Q${px},${n1(pb + 5)} ${px + 6.4},${n1(pb)} Z" fill="url(#at-kit-brz)" stroke="#5e3f17" stroke-width=".5"/><ellipse cx="${px}" cy="${n1(pb)}" rx="6.4" ry="1.7" fill="#a8792f"/>`;
        if (load === 'silver') {
          beam += `<rect x="${px - 4}" y="${n1(pb - 2.4)}" width="4.6" height="1.7" fill="${SILVER}" stroke="${SILVER_D}" stroke-width=".35"/><rect x="${px - 1.6}" y="${n1(pb - 3.8)}" width="4.4" height="1.6" fill="${SILVER_L}" stroke="${SILVER_D}" stroke-width=".35"/><rect x="${px + 1.2}" y="${n1(pb - 2.1)}" width="3.4" height="1.5" fill="#dfe3e6" stroke="${SILVER_D}" stroke-width=".35"/>`;
        } else {
          // odważniki: kwadratowe płytki z brązu z reliefem (astragal, żółw), bez napisów
          beam += `<rect x="${px - 4.6}" y="${n1(pb - 3.2)}" width="3.8" height="2.9" fill="#b98a3c" stroke="#5e3f17" stroke-width=".35"/><path d="M${px - 3.9},${n1(pb - 1.8)} q.7,-.9 1.2,0 q.5,.9 1.2,0" fill="none" stroke="#5e3f17" stroke-width=".35"/>`;
          beam += `<rect x="${px - 0.4}" y="${n1(pb - 2.6)}" width="3" height="2.3" fill="#c99a45" stroke="#5e3f17" stroke-width=".35"/><ellipse cx="${px + 1.1}" cy="${n1(pb - 1.45)}" rx=".8" ry=".55" fill="none" stroke="#5e3f17" stroke-width=".3"/>`;
          beam += `<rect x="${px + 2.9}" y="${n1(pb - 1.9)}" width="2" height="1.6" fill="#a8792f" stroke="#5e3f17" stroke-width=".3"/>`;
        }
      }
      beam += '<circle cx="0" cy="-1.5" r="1.9" fill="url(#at-kit-brz)" stroke="#5e3f17" stroke-width=".3"/>';
      s += K.at([x, y - ZP], `<g class="turn">${beam}</g>`);
      add(gx, gy, s);
    }

    // ---------- dzbany w rogu podwórza (ślad życia) ----------
    add(0.5, 5.6, AK.amphora(K, 0.5, 5.6, 1.04, 'attic', { sealed: true }) + AK.amphora(K, 0.78, 5.78, 1.18, 'hydria'));
    return pieces;
  }

  // Rysunek Aten, a gdyby zawiódł — moduł Antyku na tej samej działce (błąd zostaje w konsoli).
  function safeDraw(x0, y0, A) {
    try {
      return draw(x0, y0, A);
    } catch (e) {
      console.error('[ateny] Mennica: rysunek zawiódł, zostaje rysunek Antyku', e);
      if (BASE && typeof BASE.draw === 'function') return BASE.draw(x0, y0, A);
      throw e;
    }
  }

  try {
    if (typeof AK.krepis !== 'function' || typeof AK.roof !== 'function') return;
    // próbny rysunek (ok. 1 ms): gdy zestaw albo rysunek rzuca, moduł się nie rejestruje i zostaje Antyk
    draw(0, 0, ART);
    (window.Places = window.Places || {}).treasury = {
      name: 'Mennica',
      sub: 'bazy danych',
      plot: [6, 6],
      ground: [{ rect: [0, 3, 6, 3], type: 'paved' }, { rect: [5, 0, 1, 3], type: 'dirt' }],
      block: [[1, 0, 4, 4], [0, 4, 1, 1], [5, 0, 1, 1]],
      door: [3, 5],
      // dwóch nosi worki z srebrem (pętle), trzeci waży przy wadze; trzeci zaczyna od przodu pętli
      spots: [
        { x: 1.5, y: 4.74, face: 1, act: 'treasury', loop: [[1.5, 4.74], [2.55, 4.88]] },
        { x: 3.42, y: 4.64, face: 1, act: 'treasury' },
        { x: 5.62, y: 3.15, face: -1, act: 'treasury', loop: [[5.62, 3.15], [5.6, 1.4]] },
      ],
      sign: [3.0, 1.9, 140],
      draw: safeDraw,
    };
  } catch (e) {
    console.warn('[ateny] Mennica niedostępna — zostaje Skarbiec Antyku', e);
  }
})();
