'use strict';
// Naparstkowo, tło: ściany pokoju za tylnymi krawędziami mapy — lewa (gx = −24) oświetlona, z oprawionym znakiem KIS,
// prawa (gy = −24) w cieniu, z dwoma wysokimi oknami i lnianymi firanami; cokół, okluzja w kącie i przy cokole, smugi
// światła z okien na lewej ścianie. Ku górze ekranu ściany bledną w ciepłą mgiełkę (sufitu nie rysujemy). Warstwa
// rejestru pokoju (umowa: room/kit.js): svg(iso, K) → tekst SVG, pod meblami.
//
// Zdjęcia (images; wpisuje je bake.mjs --obraz=<id> --publish, TLO-DECYZJA.md §5 „Ściany i okna”):
//   tynk — bezszwowy kafel tynku 512² na 1 m ściany, wzór SVG w płaszczyźnie każdej ściany (patternTransform MX, MY);
//   okno — zdjęcie frontalne okna z firanami i karniszem; drugie okno to to samo zdjęcie odbite (u → 37 − u);
//   rama — zdjęcie frontalne pustej ramy z orzecha z passe-partout; pasy KIS rysuje kod.
// Światło i powietrze to nakładki SVG nad zdjęciami: cień prawej ściany, światło okien na lewej, okluzja w kącie,
// przy cokole i przy firanach, poświata szyb, smugi (≤ 6% krycia, tylko na ścianie) i mgiełka ku górze. Pod każdym
// zdjęciem leży jego rysunek zastępczy (rysunek SVG sprzed zdjęć, odrobinę mniejszy, żeby nie wystawał spod zdjęcia):
// bez pliku (404) albo zanim obraz dojdzie widać okna i ramę z rysunku na gładkiej ścianie (to samo światło, bez
// faktury tynku). Same wielokąty z gradientami, bez filtrów i masek (tanie przy przesuwaniu widoku).
//
// Macierze zdjęć (photo.png → (u, v) ściany) są z prep.py (.ai/naparstkowo/tlo/przyjete/<id>/prep.json, blok
// sciana.photoNaUV) — po nowym zdjęciu okna albo ramy trzeba je tu przepisać razem z rozmiarem photo.png.
NapBoard.roomAdd({
  id: 'walls',
  layer: 'walls',
  svg(iso, K) {
    const P = K.pts;
    const W = K.WALL; // ściany: gx = −24 (lewa) i gy = −24 (prawa)
    const H = K.WALL_H;
    const imgs = this && Array.isArray(this.images) ? this.images : [];
    const has = (id) => imgs.some((im) => im && im.id === id);
    // Punkty ścian: lewa — stałe gx = W + d, u = gy; prawa — stałe gy = W + d, u = gx; v — wysokość w px.
    const Lp = (u, v, d = 0) => iso(W + d, u, v);
    const Rp = (u, v, d = 0) => iso(u, W + d, v);
    const quad = (pt, u0, u1, v0, v1, d = 0) => P([pt(u0, v0, d), pt(u1, v0, d), pt(u1, v1, d), pt(u0, v1, d)]);
    const poly = (pt, list, d = 0) => P(list.map(([u, v]) => pt(u, v, d)));
    const MX = K.mx(W, 0); // (u, v) lewej ściany → świat
    const MY = K.my(W, 0); // (u, v) prawej ściany → świat
    const FLOOR = 'matrix(32 16 -32 16 0 0)'; // (gx, gy) podłogi → świat
    const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
    // gradienty w płaszczyźnie ściany albo podłogi (tr — macierz płaszczyzny; współrzędne w jej jednostkach)
    const lin = (id, tr, [x1, y1, x2, y2], list) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse"${tr ? ` gradientTransform="${tr}"` : ''} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
    const rad = (id, tr, list) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" gradientTransform="${tr}" cx="0" cy="0" r="1">${stops(list)}</radialGradient>`;
    const FADE = 'style="opacity:0;transition:opacity .6s ease-out"'; // obraz zdjęcia do czasu wczytania (ładowacz)

    const BASE = '#e7dbc6'; // tynk w świetle (średnia barwa kafla tynku)
    const HAZE = '#f6eee0'; // powietrze pokoju ku górze
    const SHADE = '#786973'; // szaro-fioletowy cień (look.js)
    const SHADE_A = 0.2; // cień prawej ściany (z oknami)
    const AO = '#5a4450'; // okluzja
    const LIGHT = '#fff8ec'; // ciepłe światło okien
    const LEN_L = 90; // lewa ściana: u = gy od W do 90
    const LEN_R = 70; // prawa ściana: u = gx od W do 70

    let d = '<defs>';
    let s = '';
    // ---------- 1. tynk: podstawa (barwa kafla) i kafel ----------
    s += `<polygon points="${quad(Lp, W, LEN_L, 0, H)}" fill="${BASE}"/>`;
    s += `<polygon points="${quad(Rp, W, LEN_R, 0, H)}" fill="${BASE}"/>`;
    if (has('tynk')) {
      // 1 m ściany = 17 pól wzdłuż ściany × 667 px wysokości; obraz odwrócony w pionie (v rośnie ku górze)
      const TU = 17;
      const TV = 667;
      // Kafel kończy się na v 3000: wyżej ściana i tak tonie w mgiełce (mniej zamalowanej powierzchni przy ruchu widoku).
      // Cień prawej ściany leży w jej wzorze, nad kaflem: jeden raz w kaflu wzoru zamiast drugiego wielokąta na całą
      // ścianę (bez kafla wzór ma sam cień, więc wygląd zostaje ten sam).
      const tile = `<image data-nbg="tynk" href="${K.BLANK}" width="${TU}" height="${TV}" preserveAspectRatio="none" transform="matrix(1 0 0 -1 0 ${TV})" ${FADE}/>`;
      d += `<pattern id="nbg-tynk-l" patternUnits="userSpaceOnUse" width="${TU}" height="${TV}" patternTransform="${MX}">${tile}</pattern>`;
      d += `<pattern id="nbg-tynk-r" patternUnits="userSpaceOnUse" width="${TU}" height="${TV}" patternTransform="${MY}">${tile}<rect width="${TU}" height="${TV}" fill="${SHADE}" fill-opacity="${SHADE_A}"/></pattern>`;
      s += `<polygon points="${quad(Lp, W, LEN_L, 0, 3000)}" fill="url(#nbg-tynk-l)"/>`;
      s += `<polygon points="${quad(Rp, W, LEN_R, 0, 3000)}" fill="url(#nbg-tynk-r)"/>`;
      // nad v 3000 (bez kafla) cień prawej ściany zwykłym wielokątem
      s += `<polygon points="${quad(Rp, W, LEN_R, 3000, H)}" fill="${SHADE}" fill-opacity="${SHADE_A}"/>`;
    } else s += `<polygon points="${quad(Rp, W, LEN_R, 0, H)}" fill="${SHADE}" fill-opacity="${SHADE_A}"/>`;

    // ---------- 2. światło na ścianach ----------
    // (prawa ściana, z oknami, nie dostaje światła z okien: jej równy, miękki cień SHADE_A jest w punkcie 1)
    // lewa ściana: najjaśniej naprzeciw okien (u ≈ −10…6), dalej ku przodowi pokoju gaśnie
    d += lin('nbg-wl-light', MX, [W, 0, 50, 0], [[0, LIGHT, 0.03], [0.19, LIGHT, 0.09], [0.41, LIGHT, 0.09], [0.68, LIGHT, 0.04], [1, LIGHT, 0]]);
    s += `<polygon points="${quad(Lp, W, 50, 0, 3000)}" fill="url(#nbg-wl-light)"/>`;
    // smugi światła z okien na lewej ścianie: miękkie pasy, góra i dół opadają ku przodowi (światło z prawej u góry)
    for (const [u0, u1, vb, vt] of [[4, 13, 520, 2500], [17, 27, 600, 2400]]) {
      const k = 60; // px opadania na pole
      const dv = (u) => -k * (u - u0);
      d += lin(`nbg-shaft-${u0}`, MX, [u0, 0, u1, 0], [[0, LIGHT, 0], [0.5, LIGHT, 0.05], [1, LIGHT, 0]]);
      s += `<polygon points="${poly(Lp, [[u0, Math.max(0, vb + dv(u0))], [u1, Math.max(0, vb + dv(u1))], [u1, vt + dv(u1)], [u0, vt + dv(u0)]], 0.02)}" fill="url(#nbg-shaft-${u0})"/>`;
    }
    // okluzja w kącie (obie ściany)
    d += lin('nbg-ao-kl', MX, [W, 0, W + 3, 0], [[0, AO, 0.15], [0.33, AO, 0.07], [1, AO, 0]]);
    d += lin('nbg-ao-kr', MY, [W, 0, W + 3, 0], [[0, AO, 0.17], [0.33, AO, 0.08], [1, AO, 0]]);
    s += `<polygon points="${quad(Lp, W, W + 3, 0, H)}" fill="url(#nbg-ao-kl)"/>`;
    s += `<polygon points="${quad(Rp, W, W + 3, 0, H)}" fill="url(#nbg-ao-kr)"/>`;

    // ---------- 3. cokół i styk z podłogą ----------
    // okluzja na podłodze przy ścianach (1,5 pola), w kącie się sumuje
    d += lin('nbg-ao-fl', FLOOR, [W, 0, W + 1.5, 0], [[0, AO, 0.16], [0.4, AO, 0.06], [1, AO, 0]]);
    d += lin('nbg-ao-fr', FLOOR, [0, W, 0, W + 1.5], [[0, AO, 0.18], [0.4, AO, 0.07], [1, AO, 0]]);
    s += `<polygon points="${P([iso(W, W), iso(W, LEN_L), iso(W + 1.5, LEN_L), iso(W + 1.5, W)])}" fill="url(#nbg-ao-fl)"/>`;
    s += `<polygon points="${P([iso(W, W), iso(LEN_R, W), iso(LEN_R, W + 1.5), iso(W, W + 1.5)])}" fill="url(#nbg-ao-fr)"/>`;
    // cień nad cokołem na ścianie
    d += lin('nbg-ao-cl', MX, [0, 44, 0, 84], [[0, AO, 0.13], [1, AO, 0]]);
    d += lin('nbg-ao-cr', MY, [0, 44, 0, 84], [[0, AO, 0.13], [1, AO, 0]]);
    s += `<polygon points="${quad(Lp, W, LEN_L, 44, 84)}" fill="url(#nbg-ao-cl)"/>`;
    s += `<polygon points="${quad(Rp, W, LEN_R, 44, 84)}" fill="url(#nbg-ao-cr)"/>`;
    // lico cokołu (lewe w świetle, prawe w cieniu) i jasna faza na górze
    d += lin('nbg-sk-l', MX, [0, 0, 0, 40], [[0, '#e3d9c7', 1], [1, '#f0e9db', 1]]);
    d += lin('nbg-sk-r', MY, [0, 0, 0, 40], [[0, '#d2c6b2', 1], [1, '#ddd3c0', 1]]);
    s += `<polygon points="${quad(Lp, W, LEN_L, 0, 40)}" fill="url(#nbg-sk-l)"/>`;
    s += `<polygon points="${quad(Rp, W, LEN_R, 0, 40)}" fill="url(#nbg-sk-r)"/>`;
    s += `<polygon points="${quad(Lp, W, LEN_L, 40, 44)}" fill="#faf6ee"/>`;
    s += `<polygon points="${quad(Rp, W, LEN_R, 40, 44)}" fill="#e8e0cf"/>`;
    s += `<path d="M${P([Lp(LEN_L, 0)])}L${P([Lp(W, 0)])}L${P([Rp(LEN_R, 0)])}" fill="none" stroke="rgba(74,56,66,.3)" stroke-width="1.2"/>`;
    s += `<path d="M${P([Lp(LEN_L, 44)])}L${P([Lp(W, 44)])}L${P([Rp(LEN_R, 44)])}" fill="none" stroke="rgba(94,65,44,.16)" stroke-width="1"/>`;

    // ---------- 4. okna na prawej ścianie ----------
    // Okno 1 to u 4…15 (szyba 4,3…14,7, z 200…2200); okno 2 — to samo zdjęcie odbite: u → 37 − u.
    // Rysunek zastępczy w układzie okna 1, wsunięty pod obrys zdjęcia (pomiar 20.10: firany, karnisz).
    const WIN_PH = { w: 396, h: 1461, m: '0.0383921 0 0 -1.5962159 1.893323 2362.3698651' };
    d += '<linearGradient id="nbg-glass" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fbf3e2"/><stop offset=".5" stop-color="#fffaf0"/><stop offset="1" stop-color="#fffdf7"/></linearGradient>';
    d += '<linearGradient id="nbg-cur" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4e7d0"/><stop offset=".3" stop-color="#fdf6e8"/><stop offset=".55" stop-color="#f1e3ca"/><stop offset=".8" stop-color="#fdf6e8"/><stop offset="1" stop-color="#efe0c6"/></linearGradient>';
    for (const [i, mir] of [[0, false], [1, true]]) {
      const U = (u) => (mir ? 37 - u : u);
      const pts = (list, dd = 0) => poly(Rp, list.map(([u, v]) => [U(u), v]), dd);
      // okluzja na ścianie przy zewnętrznych brzegach firan i pod dolną ramą okna (między firanami, v < 98)
      const aoL = `nbg-ao-w${i}l`;
      const aoR = `nbg-ao-w${i}r`;
      d += lin(aoL, MY, [U(2.7), 0, U(2.0), 0], [[0, AO, 0.11], [1, AO, 0]]);
      d += lin(aoR, MY, [U(16.3), 0, U(17.0), 0], [[0, AO, 0.11], [1, AO, 0]]);
      s += `<polygon points="${pts([[2.0, 50], [2.7, 50], [3.0, 2316], [2.3, 2316]])}" fill="url(#${aoL})"/>`;
      s += `<polygon points="${pts([[16.3, 50], [17.0, 50], [16.6, 2316], [15.9, 2316]])}" fill="url(#${aoR})"/>`;
      d += lin(`nbg-ao-w${i}s`, MY, [0, 98, 0, 60], [[0, AO, 0.1], [1, AO, 0]]);
      s += `<polygon points="${pts([[6.7, 60], [12.3, 60], [12.3, 98], [6.7, 98]])}" fill="url(#nbg-ao-w${i}s)"/>`;
      // cień pod karniszem
      d += lin(`nbg-ao-w${i}k`, MY, [0, 2338, 0, 2310], [[0, AO, 0.12], [1, AO, 0]]);
      s += `<polygon points="${pts([[2.4, 2310], [16.6, 2310], [16.6, 2338], [2.4, 2338]])}" fill="url(#nbg-ao-w${i}k)"/>`;
      // rysunek zastępczy: rama, szyba, szprosy, firany, karnisz
      s += `<polygon points="${pts([[3.6, 170], [15.4, 170], [15.4, 2240], [3.6, 2240]])}" fill="#fbf7ee" stroke="rgba(94,65,44,.2)" stroke-width="1.5"/>`;
      s += `<polygon points="${pts([[4.3, 200], [14.7, 200], [14.7, 2200], [4.3, 2200]])}" fill="url(#nbg-glass)"/>`;
      let bars = `M${P([Rp(U(9.5), 200)])}L${P([Rp(U(9.5), 2200)])}`;
      for (let z = 600; z < 2200; z += 400) bars += `M${P([Rp(U(4.3), z)])}L${P([Rp(U(14.7), z)])}`;
      s += `<path d="${bars}" stroke="#f3ecdf" stroke-width="16" fill="none"/><path d="${bars}" stroke="rgba(94,65,44,.14)" stroke-width="1.2" fill="none"/>`;
      for (const [t0, t1, b0, b1] of [[3.0, 6.6, 2.66, 6.7], [12.4, 15.9, 12.3, 16.34]]) {
        s += `<polygon points="${pts([[t0, 2312], [t1, 2312], [b1, 56], [b0, 56]])}" fill="url(#nbg-cur)" opacity=".92"/>`;
        let folds = '';
        for (let k = 1; k < 5; k++) {
          const t = k / 5;
          folds += `M${P([Rp(U(t0 + (t1 - t0) * t), 2300)])}L${P([Rp(U(b0 + (b1 - b0) * t + 0.12 * (k % 2 ? 1 : -1)), 66)])}`;
        }
        s += `<path d="${folds}" stroke="rgba(214,196,164,.55)" stroke-width="3" fill="none"/>`;
      }
      s += `<polygon points="${pts([[2.4, 2339], [16.6, 2339], [16.6, 2347], [2.4, 2347]])}" fill="#c99a45"/>`;
      // zdjęcie okna (w płaszczyźnie ściany, nad rysunkiem zastępczym)
      if (has('okno')) {
        s += `<image data-nbg="okno" href="${K.BLANK}" width="${WIN_PH.w}" height="${WIN_PH.h}" preserveAspectRatio="none" transform="${MY}${mir ? ' matrix(-1 0 0 1 37 0)' : ''} matrix(${WIN_PH.m})" ${FADE}/>`;
      }
      // poświata jasnej szyby (na firanach i ścianie tuż obok)
      d += rad(`nbg-bloom-${i}`, `${MY} matrix(8.5 0 0 1350 ${U(9.5)} 1200)`, [[0, LIGHT, 0.14], [0.55, LIGHT, 0.12], [0.8, LIGHT, 0.05], [1, LIGHT, 0]]);
      s += `<polygon points="${pts([[1.0, 0], [18.0, 0], [18.0, 2550], [1.0, 2550]])}" fill="url(#nbg-bloom-${i})"/>`;
    }

    // ---------- 5. obraz z motywem KIS na lewej ścianie ----------
    // Zdjęcie i wzorzec: rama 4…11 pola, 190…540 px, 0,1 pola przed ścianą; okno passe-partout ze zdjęcia u 4,97…10,05,
    // v 266…467. Na ścianie cały obraz leży o 2 pola bliżej kąta (u 2…9): głębszy regał (x0 −15,6) zasłaniał lewą połowę
    // ramy, a dalej w prawo wchodzą pióropusze pampasu z komody.
    const FU = -2;
    const FV = 0;
    const FR_PH = { w: 767, h: 952, m: '-0.0093321 0 0 -0.3731624 11.0829637 542.5484871' };
    const Fq = (u0, u1, v0, v1, dd = 0) => quad(Lp, u0 + FU, u1 + FU, v0 + FV, v1 + FV, dd);
    // miękki cień ramy na ścianie: od okien (z prawej u góry) w lewo i w dół
    for (const [e, ev] of [[0.26, 13], [0.13, 6], [0, 0]]) {
      s += `<polygon points="${Fq(4.05 + 0.2 - e, 10.95 + 0.2 + e, 192 - 12 - ev, 538 - 12 + ev)}" fill="${AO}" fill-opacity=".07"/>`;
    }
    s += `<polygon points="${Fq(4.05, 10.95, 192, 538, 0.1)}" fill="#7a5235" stroke="rgba(60,40,26,.4)" stroke-width="1.5"/>`;
    s += `<polygon points="${Fq(4.5, 10.5, 212, 518, 0.12)}" fill="#f6efe2"/>`;
    if (has('rama')) {
      s += `<image data-nbg="rama" href="${K.BLANK}" width="${FR_PH.w}" height="${FR_PH.h}" preserveAspectRatio="none" transform="${K.mx(W + 0.1, 0)} translate(${FU} ${FV}) matrix(${FR_PH.m})" ${FADE}/>`;
    }
    {
      // kwadrat z trzech pasów KIS przechylony o ok. 8° (u = gy, v = wysokość), barwy jak po wspólnej krzywej zdjęć
      // (akcenty KIS przez barwy.json; po zmianie krzywej przelicz: node .ai/naparstkowo/tlo/narzedzia/pasy.mjs)
      const cu = 7.51 + FU;
      const cv = 366.4 + FV;
      const side = 3.6; // pola (u); w pionie 3.6 · 36 px
      const rot = (8 * Math.PI) / 180;
      const pt = (du, dv) => {
        const u = du * Math.cos(rot) - (dv / 36) * Math.sin(rot);
        const v = du * Math.sin(rot) * 36 + dv * Math.cos(rot);
        return Lp(cu + u, cv + v, 0.14);
      };
      const bands = ['#db9586', '#b67396', '#8e6f96'];
      const hs = (side * 36) / 2;
      for (let k = 0; k < 3; k++) {
        const v0 = hs - (k * 2 * hs) / 3 - 3;
        const v1 = hs - ((k + 1) * 2 * hs) / 3 + 3;
        s += `<polygon points="${P([pt(-side / 2, v0), pt(side / 2, v0), pt(side / 2, v1), pt(-side / 2, v1)])}" fill="${bands[k]}" opacity=".92"/>`;
      }
      // szkło ramy: delikatny skośny refleks od okien
      d += lin('nbg-glare', K.mx(W + 0.16, 0), [4.5 + FU, 518 + FV, 10.5 + FU, 212 + FV], [[0, LIGHT, 0], [0.3, LIGHT, 0.06], [0.4, LIGHT, 0.015], [0.47, LIGHT, 0.045], [0.56, LIGHT, 0], [1, LIGHT, 0]]);
      s += `<polygon points="${Fq(4.5, 10.5, 212, 518, 0.16)}" fill="url(#nbg-glare)"/>`;
    }

    // ---------- 6. mgiełka pokoju ----------
    // z odległością (ku górze ekranu) i z wysokością na ścianie (górny brzeg ścian znika w powietrzu)
    d += lin('nbg-hz', null, [0, 700, 0, -4200], [[0, HAZE, 0], [0.204, HAZE, 0.06], [0.408, HAZE, 0.22], [0.612, HAZE, 0.45], [0.816, HAZE, 0.7], [1, HAZE, 0.9]]);
    d += lin('nbg-hzv-l', MX, [0, 1800, 0, H], [[0, HAZE, 0], [0.5, HAZE, 0.35], [1, HAZE, 1]]);
    d += lin('nbg-hzv-r', MY, [0, 1800, 0, H], [[0, HAZE, 0], [0.5, HAZE, 0.35], [1, HAZE, 1]]);
    for (const [pt, len, side] of [[Lp, LEN_L, 'l'], [Rp, LEN_R, 'r']]) {
      s += `<polygon points="${quad(pt, W, len, 0, H)}" fill="url(#nbg-hz)"/>`;
      s += `<polygon points="${quad(pt, W, len, 1800, H)}" fill="url(#nbg-hzv-${side})"/>`;
    }
    s = `${d}</defs>${s}`;
    return s;
  },
  // photo:start
  images: [{ id: 'okno', file: 'themes/naparstkowo/room/okno.e4af57cd.webp', v: 'e4af57cd' }, { id: 'rama', file: 'themes/naparstkowo/room/rama.7b82c80f.webp', v: '7b82c80f' }, { id: 'tynk', file: 'themes/naparstkowo/room/tynk.870d4cdd.webp', v: '870d4cdd' }],
  // photo:end
});
