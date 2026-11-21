'use strict';
// Przystań (git i wdrożenia): kamienne nabrzeże, magazyn, molo z żurawiem i trirema przycumowana przy molo.
// Wózek z amforami, bele, stojak z amforami, pachołki, stół zarządcy, deski, liny i szyld z kotwicą są malowane
// (art.js, img/blb-*.webp); bez obrazów wektor.
(() => {
  const WL = -10; // poziom wody pod nabrzeżem (px)
  const SHIP = { xs: 6.9, xe: 12.7, yc: 3.78, zg: 8 };
  // Połowa szerokości kadłuba triremy (ta sama funkcja co w A.trireme).
  const wG = (t) => 0.5 * Math.pow(Math.sin(Math.PI * Math.min(0.999, t * 0.96 + 0.02)), 0.55);

  (window.Places = window.Places || {}).harbor = {
    name: 'Przystań',
    sub: 'git i wdrożenia',
    plot: [6, 5],
    ground: [{ rect: [0, 0, 6, 5], type: 'quay' }],
    block: [[0, 0, 4, 2], [4, 0, 2, 1], [4, 1, 1, 1], [10, 2, 2, 1], [0, 3, 1, 2], [1, 4, 1, 1], [4, 3, 2, 2]],
    walk: [[6, 2, 6, 1]],
    water: [[6, 3, 8, 2]],
    door: [2, 4],
    spots: [
      { x: 2.05, y: 2.42, face: 1, act: 'harbor', loop: [[2.05, 2.42], [7.32, 2.7]] },
      { x: 3.35, y: 2.55, face: 1, act: 'harbor', loop: [[3.35, 2.55], [7.62, 2.62]] },
      { x: 3.9, y: 2.58, face: 1, act: 'harbor', loop: [[1.6, 2.48], [7.05, 2.78]] },
    ],
    sign: [2.0, 1.05, 112],

    draw(x0, y0, A) {
      const { poly, seg, shade, n1 } = A;
      // Pomocnicze w układzie działki (lokalne x, y).
      const P = (x, y, z = 0) => A.iso(x0 + x, y0 + y, z);
      const box = (x, y, w, d, h, c, z = 0) => A.box(x0 + x, y0 + y, w, d, h, c, z);
      const boxM = (x, y, w, d, h, c, z = 0, mat = 'stone', top = null) => A.boxM(x0 + x, y0 + y, w, d, h, c, z, mat, top);
      const fL = (Y, xa, xb, za, zb) => A.faceL(y0 + Y, x0 + xa, x0 + xb, za, zb);
      const fR = (X, ya, yb, za, zb) => A.faceR(x0 + X, y0 + ya, y0 + yb, za, zb);
      const sh = (x, y, w, d, h, a) => A.shadowBox(x0 + x, y0 + y, w, d, h, a);
      const D = (x, y) => x0 + x + y0 + y;
      const ell = ([x, y], rx, ry, fill, extra = '') => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${fill}"${extra}/>`;
      const pl = (a, stroke, w = 1, extra = '') => `<polyline points="${A.pts(a)}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
      const lift = (s, dz) => `<g transform="translate(0,${-dz})">${s}</g>`;
      const out = [];

      // ---------- ziemia: cienie, ściana nabrzeża, molo ----------
      let g = '';
      g += sh(0.15, 0.15, 3.8, 1.85, 100, 0.24);
      // Ściana nabrzeża schodząca do wody (od strony morza), z kamienną krawędzią.
      // g-antyk-budowle: lica nabrzeża i mola z malowanych ciosów porosu (bla-tAshlar), zacieki u wody, płyty z paveT
      const PQ = A.blaHas?.('tAshlar');
      const ashQ = (pts, side, o, dark) => A.blaFace('tAshlar', pts, side, o, 26, dark) + poly(pts, 'rgba(40,56,48,.12)');
      for (const [a, b] of [[0, 2], [3, 5]]) {
        g += poly(fR(6, a, b, WL, 0), '#8d8270') + (PQ ? ashQ(fR(6, a, b, WL, 0), 'R', P(6, 5, 0), 0.08) : poly(fR(6, a, b, WL, 0), 'url(#stoneR)'));
        g += poly(fR(6, a, b, -2.5, 0), PQ ? '#a99677' : '#c9bea6');
        g += poly(fR(6, a, b, WL, WL + 3), 'rgba(40,60,50,.35)');
      }
      // Schodki do wody przy północnym nabrzeżu.
      for (let i = 0; i < 4; i++) g += A.boxM(x0 + 5.55 + i * 0.12, y0 + 0.25, 0.12, 0.55, -2 - i * 2.2 - WL, PQ ? '#9a8869' : '#a89c84', WL, 'stone', PQ ? 'pave' : null);
      // Molo z kamiennych bloków.
      g += poly(fL(3, 6, 12, WL, 0), '#8a7f6d') + (PQ ? ashQ(fL(3, 6, 12, WL, 0), 'L', P(6, 3, 0), 0.2) : poly(fL(3, 6, 12, WL, 0), 'url(#stoneL)'));
      g += poly(fR(12, 2, 3, WL, 0), '#9c907c') + (PQ ? ashQ(fR(12, 2, 3, WL, 0), 'R', P(12, 3, 0), 0.04) : poly(fR(12, 2, 3, WL, 0), 'url(#stoneR)'));
      g += poly(fL(3, 6, 12, WL, WL + 3), 'rgba(40,60,50,.35)') + poly(fR(12, 2, 3, WL, WL + 3), 'rgba(40,60,50,.3)');
      g += poly([P(6, 2), P(12, 2), P(12, 3), P(6, 3)], PQ ? '#ad9d7f' : '#c2b69e') + (PQ ? poly([P(6, 2), P(12, 2), P(12, 3), P(6, 3)], 'url(#paveT)') : '');
      for (let x = 6; x < 12; x += 0.75) g += seg(P(x, 2), P(x, 3), 'rgba(80,66,45,.35)', 0.7);
      g += seg(P(6, 2.5), P(12, 2.5), 'rgba(80,66,45,.25)', 0.6);
      const EDGE = PQ ? '#b7a584' : '#d6cbb3';
      g += poly([P(6, 2.86), P(12, 2.86), P(12, 3), P(6, 3)], EDGE) + poly([P(11.86, 2), P(12, 2), P(12, 3), P(11.86, 3)], EDGE);
      g += poly([P(6, 2), P(12, 2), P(12, 2.12), P(6, 2.12)], PQ ? '#b2a080' : '#d1c6ae');
      // Cień statku na wodzie.
      g += poly([P(SHIP.xs + 0.2, 4.25, WL), P(SHIP.xe - 0.2, 4.1, WL), P(SHIP.xe - 0.5, 4.55, WL), P(SHIP.xs + 0.4, 4.7, WL)], 'rgba(20,40,50,.28)');
      // Cienie żurawia i stosów.
      g += sh(10.65, 2.1, 1.2, 0.8, 30, 0.2) + sh(4.05, 0.25, 1.0, 0.9, 46, 0.2) + sh(5.0, 0.15, 0.8, 0.8, 30, 0.18);
      // Zwój liny przy krawędzi nabrzeża.
      if (A.blbHas?.('rope2')) g += A.blb('rope2', P(5.35, 2.1), 9, { shadow: 7 });
      else g += ell(P(5.35, 2.05), 7, 3, 'none', ' stroke="#7b5a33" stroke-width="2"') + ell(P(5.35, 2.05), 3.6, 1.6, 'none', ' stroke="#7b5a33" stroke-width="1.6"');
      out.push({ ground: true, s: g });

      // ---------- magazyn: kamienny parter, drewniane piętro, dach z dachówką ----------
      {
        const xa = 0.25;
        const ya = 0.25;
        const w = 3.55;
        const d = 1.65;
        const STONE = '#cdb78e';
        const WOOD = '#9a6e43';
        const Ys = ya + d;
        const Xs = xa + w;
        let s = boxM(xa - 0.1, ya - 0.1, w + 0.2, d + 0.2, 6, '#a8987a', 0, 'stone');
        s += boxM(xa, ya, w, d, 36, STONE, 6, 'stone');
        // g-antyk-budowle: parter z malowanych ciosów porosu (jak Pałac); wtedy bez wektorowych narożników
        if (PQ) s += A.blaFace('tAshlar', fL(Ys, xa, Xs, 6, 42), 'L', P(0, Ys, 0), 30, 0.22) + A.blaFace('tAshlar', fR(Xs, ya, Ys, 6, 42), 'R', P(Xs, 0, 0), 30, 0.03);
        // Narożniki z jaśniejszych ciosów.
        for (let z = 6, k = 0; z < (PQ ? 0 : 42); z += 9, k++) {
          const a = k % 2 ? 0.14 : 0.24;
          const b = k % 2 ? 0.24 : 0.14;
          s += poly(fL(Ys, xa, xa + a, z + 0.6, z + 8.4), 'rgba(236,226,200,.3)');
          s += poly(fL(Ys, Xs - b, Xs, z + 0.6, z + 8.4), 'rgba(236,226,200,.3)') + poly(fR(Xs, Ys - a, Ys, z + 0.6, z + 8.4), 'rgba(236,226,200,.4)');
          s += poly(fR(Xs, ya, ya + b, z + 0.6, z + 8.4), 'rgba(236,226,200,.4)');
        }
        // Gzyms między kamieniem a drewnem.
        s += box(xa - 0.06, ya - 0.06, w + 0.12, d + 0.12, 4, '#e2d6bb', 42);
        // Drewniane piętro z ramą belek.
        const Yf = Ys - 0.02;
        const Xr = Xs - 0.02;
        s += boxM(xa + 0.02, ya + 0.02, w - 0.04, d - 0.04, 28, WOOD, 46, 'plank');
        for (let t = 0; t <= 1.0001; t += 1 / 6) s += seg(P(xa + 0.02 + t * (w - 0.04), Yf, 46), P(xa + 0.02 + t * (w - 0.04), Yf, 74), '#5a3b1c', 1.7);
        for (let t = 0; t <= 1.0001; t += 1 / 3) s += seg(P(Xr, ya + 0.02 + t * (d - 0.04), 46), P(Xr, ya + 0.02 + t * (d - 0.04), 74), '#5a3b1c', 1.7);
        s += seg(P(xa + 0.02, Yf, 47), P(Xr, Yf, 47), '#5a3b1c', 1.6) + seg(P(Xr, ya + 0.02, 47), P(Xr, Yf, 47), '#5a3b1c', 1.6);
        // Okienka z okiennicami (front i bok).
        for (const cx of [0.62, 1.2, 3.0]) {
          s += poly(fL(Yf, xa + cx - 0.12, xa + cx + 0.12, 52, 66), '#2f2116');
          s += poly(fL(Yf, xa + cx - 0.23, xa + cx - 0.12, 52, 66), '#7a5230') + poly(fL(Yf, xa + cx + 0.12, xa + cx + 0.23, 52, 66), '#7a5230');
          s += seg(P(xa + cx - 0.14, Yf, 51), P(xa + cx + 0.14, Yf, 51), '#e2d6bb', 1.2);
        }
        for (const t of [0.38, 1.12]) {
          s += poly(fR(Xr, ya + t, ya + t + 0.2, 52, 66), '#2f2116');
          s += poly(fR(Xr, ya + t - 0.1, ya + t, 52, 66), '#7a5230') + poly(fR(Xr, ya + t + 0.2, ya + t + 0.3, 52, 66), '#7a5230');
        }
        // Luk ładunkowy na piętrze, belka z bloczkiem i zawieszony worek.
        s += poly(fL(Yf, xa + 1.78, xa + 2.3, 47, 71), '#2a1c12');
        s += poly(fL(Yf, xa + 1.8, xa + 2.28, 47, 51), '#7a5230');
        s += box(xa + 1.98, Yf, 0.1, 0.46, 3, '#5a3b1c', 76);
        s += seg(P(xa + 2.03, Yf + 0.44, 76), P(xa + 2.03, Yf + 0.44, 60), '#4a3a2a', 0.9);
        s += ell(P(xa + 2.03, Yf + 0.44, 76), 1.9, 1.9, '#3d2a18');
        {
          const q = P(xa + 2.03, Yf + 0.44, 60);
          s += `<path d="M${n1(q[0] - 4.5)},${n1(q[1] + 1)} Q${n1(q[0] - 5.5)},${n1(q[1] + 9)} ${n1(q[0])},${n1(q[1] + 10)} Q${n1(q[0] + 5.5)},${n1(q[1] + 9)} ${n1(q[0] + 4.5)},${n1(q[1] + 1)} Z" fill="#d8c79d" stroke="#9c8a62" stroke-width=".7"/>`;
        }
        // Wielkie wrota w ciężkim portalu: kamienne węgary i drewniane nadproże z wystającymi końcami belek,
        // otwarte, z towarem w ciemnym wnętrzu; obok malowany szyld z kotwicą.
        s += poly(fL(Ys + 0.005, xa + 1.0, xa + 1.16, 6, 49), '#b3a283') + poly(fL(Ys + 0.005, xa + 1.0, xa + 1.16, 6, 49), 'url(#stoneL)');
        s += poly(fL(Ys + 0.005, xa + 2.04, xa + 2.2, 6, 49), '#b3a283') + poly(fL(Ys + 0.005, xa + 2.04, xa + 2.2, 6, 49), 'url(#stoneL)');
        for (const t of [1.0, 2.2]) s += seg(P(xa + t, Ys + 0.006, 6), P(xa + t, Ys + 0.006, 49), 'rgba(60,44,24,.45)', 0.8);
        s += poly(fL(Ys, xa + 1.15, xa + 2.05, 6, 49), '#22170e');
        s += poly(fL(Ys, xa + 1.15, xa + 2.05, 6, 16), '#3a2a1c');
        s += A.box(x0 + xa + 1.3, y0 + Ys - 0.32, 0.26, 0.24, 11, '#7a5a34', 6) + A.box(x0 + xa + 1.66, y0 + Ys - 0.34, 0.22, 0.22, 9, '#6b4c2c', 6);
        // nadproże: belka dębowa (czoło, spód w cieniu), końce belek wystają za węgary
        s += poly(fL(Ys + 0.04, xa + 0.88, xa + 2.32, 49, 55), '#6b4626') + poly(fL(Ys + 0.04, xa + 0.88, xa + 2.32, 49, 55), 'url(#plankL)');
        s += poly([P(xa + 0.88, Ys + 0.04, 55), P(xa + 2.32, Ys + 0.04, 55), P(xa + 2.32, Ys - 0.04, 55), P(xa + 0.88, Ys - 0.04, 55)], '#8a6038');
        s += seg(P(xa + 0.88, Ys + 0.04, 49), P(xa + 2.32, Ys + 0.04, 49), '#3a2412', 1.1);
        for (const t of [0.88, 2.32]) s += poly(fR(xa + t, Ys - 0.04, Ys + 0.04, 49, 55), '#4e321a');
        if (A.blbHas?.('sign')) s += A.blbWall('sign', P(xa + 2.62, Ys + 0.02, 40), 17, 'L');
        else {
          const c = P(xa + 1.6, Ys + 0.05, 52);
          s += `<path d="M${n1(c[0] - 4)},${n1(c[1] - 1)} Q${n1(c[0])},${n1(c[1] + 2.5)} ${n1(c[0] + 4)},${n1(c[1] - 1)} M${n1(c[0])},${n1(c[1] - 2.6)} V${n1(c[1] + 1.4)}" stroke="#c9b48a" stroke-width=".9" fill="none"/>`;
        }
        // Skrzydła wrót odchylone na ścianę.
        for (const [a, b] of [[0.7, 1.05], [2.15, 2.5]]) {
          s += poly(fL(Ys + 0.006, xa + a, xa + b, 6, 47), '#7a4f2a') + poly(fL(Ys + 0.006, xa + a, xa + b, 6, 47), 'url(#plankL)');
          s += seg(P(xa + a, Ys + 0.006, 13), P(xa + b, Ys + 0.006, 13), '#4a2e14', 1.2) + seg(P(xa + a, Ys + 0.006, 40), P(xa + b, Ys + 0.006, 40), '#4a2e14', 1.2);
          s += seg(P(xa + a, Ys + 0.006, 13), P(xa + b, Ys + 0.006, 40), '#4a2e14', 0.9);
        }
        // Wąskie okna w kamieniu i małe drzwi od strony morza.
        for (const t of [0.3, 1.32]) s += poly(fR(Xs, ya + t, ya + t + 0.08, 20, 34), '#2f2116');
        s += poly(fR(Xs, ya + 0.66, ya + 1.06, 6, 44), '#e2d6bb') + poly(fR(Xs, ya + 0.71, ya + 1.01, 6, 40), '#5c3d20') + poly(fR(Xs, ya + 0.71, ya + 1.01, 6, 40), 'url(#plankR)');
        // Dach dwuspadowy, szczyt od strony morza z deskami i okrągłym okienkiem.
        s += A.gableX(x0 + xa - 0.12, y0 + ya - 0.12, w + 0.24, d + 0.24, 74, 28, '#a64b2a', WOOD, 0.1);
        {
          const Xg = Xs + 0.22;
          s += poly([P(Xg, ya - 0.22, 74), P(Xg, Ys + 0.22, 74), P(Xg, ya + d / 2, 102)], 'url(#plankR)');
          s += seg(P(Xg, ya - 0.22, 74), P(Xg, Ys + 0.22, 74), '#5a3b1c', 1.6);
          s += ell(P(Xg, ya + d / 2, 87), 4.2, 4.6, '#2f2116', ' stroke="#5a3b1c" stroke-width="1.3"');
          // Antefiksy wzdłuż frontowego okapu i akroterion na szczycie.
          for (let t = 0.1; t < w + 0.2; t += 0.3) {
            const q = P(xa - 0.12 + t, Ys + 0.22, 74);
            s += poly([[q[0] - 2, q[1]], [q[0] + 2, q[1]], [q[0], q[1] - 4]], '#8c3c20');
          }
          const r = P(Xg, ya + d / 2, 102);
          s += `<path d="M${n1(r[0] - 4)},${n1(r[1])} Q${n1(r[0] - 4)},${n1(r[1] - 7)} ${n1(r[0])},${n1(r[1] - 8)} Q${n1(r[0] + 4)},${n1(r[1] - 7)} ${n1(r[0] + 4)},${n1(r[1])} Z" fill="#e2d6bb" stroke="#a8987a" stroke-width=".6"/>`;
        }
        out.push({ d: D(xa + w / 2, ya + d / 2), s: PQ && A.blaWarm ? A.blaWarm([{ s }])[0].s : s }); // g-antyk-budowle: ciepły poros
      }

      // ---------- skrzynie, amfory i worki przy magazynie ----------
      const crate = (x, y, s2 = 0.44, h = 15, z = 0, c = '#a8763f') => {
        let r = boxM(x, y, s2, s2, h, c, z, 'plank');
        r += A.poly(A.topQ(x0 + x, y0 + y, x0 + x + s2, y0 + y + s2, z + h), shade(c, 0.16));
        r += seg(P(x, y + s2, z + 1), P(x + s2, y + s2, z + h - 1), shade(c, -0.45), 0.8) + seg(P(x + s2, y, z + 1), P(x + s2, y + s2, z + h - 1), shade(c, -0.4), 0.8);
        return r;
      };
      {
        let s = '';
        if (A.blbHas?.('bales')) {
          s += A.blb('bales', P(4.38, 0.72), 30, { shadow: 12 });
          s += A.crate(x0 + 4.78, y0 + 0.62, 0.42) + A.crate(x0 + 4.72, y0 + 1.02, 0.44);
        } else {
          s += crate(4.1, 0.3) + crate(4.56, 0.3, 0.44, 15, 0, '#9a6a36') + crate(4.1, 0.76, 0.44, 15, 0, '#9a6a36') + crate(4.56, 0.76);
          s += crate(4.3, 0.5, 0.44, 15, 15, '#b07f48') + crate(4.33, 0.53, 0.38, 13, 30, '#9a6a36');
        }
        out.push({ d: D(4.6, 0.8), s });
        // Stojak z amforami (dwie kozły i belka).
        let r = A.blb?.('arack', P(5.42, 0.72), 24, { shadow: 14 }) || '';
        if (!r) {
        for (const y of [0.22, 0.88]) r += seg(P(5.05, y), P(5.4, y, 24), '#6b4421', 1.8) + seg(P(5.75, y), P(5.4, y, 24), '#6b4421', 1.8);
        r += seg(P(5.4, 0.2, 24), P(5.4, 0.9, 24), '#5a3b1c', 2);
        for (const [ax, ay, c] of [[5.2, 0.38, '#b5602f'], [5.52, 0.36, '#9a4e2a'], [5.22, 0.68, '#9a4e2a'], [5.55, 0.66, '#b5602f']]) r += A.amphora(x0 + ax, y0 + ay, 1.05, c);
        }
        out.push({ d: D(5.4, 0.62), s: r });
        // Worki z ziarnem pod ścianą.
        let w = '';
        for (const [sx, sy] of [[4.15, 1.45], [4.42, 1.6], [4.22, 1.75]]) {
          const q = P(sx, sy);
          const img = A.akSprite?.('sack', [q[0], q[1] + 1], 15, { shadow: 6 });
          if (img) { w += img; continue; }
          w += ell([q[0], q[1] - 5], 7, 5.5, '#d8c79d', ' stroke="#9c8a62" stroke-width=".7"') + seg([q[0] - 2, q[1] - 10], [q[0] + 2, q[1] - 10], '#9c8a62', 1.2);
        }
        out.push({ d: D(4.3, 1.65), s: w });
        // Towar czekający przy wrotach: po bokach, żeby nie zasłaniał tragarzy.
        out.push({ d: D(0.85, 2.2), s: crate(0.62, 1.98, 0.4, 14) + A.amphora(x0 + 1.05, y0 + 2.2, 0.95, '#a9562b') });
        out.push({ d: D(2.95, 2.12), s: crate(2.78, 1.95, 0.4, 14, 0, '#9a6a36') + crate(2.8, 1.97, 0.36, 12, 14) });
        out.push({ d: D(5.82, 1.6), s: bollard(5.82, 1.6) });
      }

      // ---------- przód nabrzeża: niskie rzeczy, które nie zasłaniają pracy ----------
      {
        // Wózek z amforami.
        let s = A.blb?.('cart', P(4.62, 3.95), 27, { shadow: 16 }) || '';
        if (!s) {
        s += A.wheel(x0 + 4.75, y0 + 3.47, 7, 0.2, '#5a3b1c');
        s += A.box(x0 + 4.25, y0 + 3.45, 1.0, 0.5, 3, '#7a5230', 7);
        s += A.box(x0 + 4.25, y0 + 3.45, 1.0, 0.05, 6, '#6b4421', 10) + A.box(x0 + 4.25, y0 + 3.9, 1.0, 0.05, 6, '#6b4421', 10);
        s += seg(P(4.25, 3.6, 9), P(3.8, 3.6, 3), '#6b4421', 1.8) + seg(P(4.25, 3.8, 9), P(3.8, 3.8, 3), '#6b4421', 1.8);
        for (const [ax, ay] of [[4.45, 3.6], [4.75, 3.6], [5.05, 3.6], [4.6, 3.8], [4.9, 3.8]]) s += lift(A.amphora(x0 + ax, y0 + ay, 0.85, '#a9562b').replace(/<ellipse[^>]*\/>/, ''), 10);
        s += A.wheel(x0 + 4.75, y0 + 3.97, 7, 0.2, '#6b4421');
        }
        out.push({ d: D(4.75, 3.7), s });
        // Amfory stojące przy krawędzi nabrzeża i pachołek.
        let r = '';
        for (const [ax, ay, k, c] of [[5.3, 4.35, 1, '#b5602f'], [5.58, 4.18, 0.95, '#9a4e2a'], [5.55, 4.5, 1.05, '#a9562b']]) r += A.amphora(x0 + ax, y0 + ay, k, c);
        out.push({ d: D(5.5, 4.35), s: r });
        out.push({ d: D(5.82, 3.4), s: bollard(5.82, 3.4) });
        out.push({ d: D(0.55, 3.4), s: barrel(0.5, 3.35) + barrel(0.78, 3.62) });
        // Stół zarządcy portu: tabliczka, waga i stołek — tu spisuje się ładunek.
        if (A.blbHas?.('table')) out.push({ d: D(1.05, 2.95), s: A.blb('table', P(1.0, 3.14), 28, { shadow: 14 }) });
        else {
          let r = A.shadow(P(1.05, 2.95), 14, 5);
          r += box(0.8, 2.78, 0.04, 0.04, 13, '#5a3b1c') + box(1.26, 2.78, 0.04, 0.04, 13, '#5a3b1c') + box(0.8, 3.08, 0.04, 0.04, 13, '#5a3b1c') + box(1.26, 3.08, 0.04, 0.04, 13, '#5a3b1c');
          r += boxM(0.76, 2.74, 0.58, 0.4, 2.5, '#8b5a2b', 13, 'plank', 'plank');
          r += A.poly(A.topQ(x0 + 0.86, y0 + 2.8, x0 + 1.06, y0 + 2.98, 15.6), '#d6ad57') + seg(P(0.88, 2.98, 15.6), P(1.06, 2.98, 15.6), '#8a5a2c', 1.4);
          const b = P(1.2, 2.92, 15.5);
          r += seg(b, [b[0], b[1] - 11], '#8a6125', 1.1) + seg([b[0] - 6, b[1] - 10], [b[0] + 6, b[1] - 10], '#8a6125', 1);
          r += `<path d="M${n1(b[0] - 8.5)},${n1(b[1] - 6)} Q${n1(b[0] - 6)},${n1(b[1] - 3.5)} ${n1(b[0] - 3.5)},${n1(b[1] - 6)} Z M${n1(b[0] + 3.5)},${n1(b[1] - 6)} Q${n1(b[0] + 6)},${n1(b[1] - 3.5)} ${n1(b[0] + 8.5)},${n1(b[1] - 6)} Z" fill="#c99a45"/>`;
          r += seg([b[0] - 6, b[1] - 10], [b[0] - 6, b[1] - 6], '#8a6125', 0.5) + seg([b[0] + 6, b[1] - 10], [b[0] + 6, b[1] - 6], '#8a6125', 0.5);
          r += boxM(0.52, 2.86, 0.2, 0.2, 9, '#7a5230', 0, 'plank');
          out.push({ d: D(1.05, 2.95), s: r });
        }
        // Stos desek na naprawy przy bramie (nisko, z lewej strony wejścia).
        if (A.blbHas?.('timber')) out.push({ d: D(1.4, 4.65), s: A.blb('timber', P(1.42, 4.92), 23, { shadow: 15 }) });
        else {
          let r = sh(1.0, 4.45, 0.85, 0.4, 10, 0.18);
          for (let k = 0; k < 4; k++) r += boxM(1.0 + (k % 2) * 0.04, 4.45 + 0.02 * k, 0.85, 0.36, 2.6, k % 2 ? '#a07a4f' : '#8f6a42', k * 2.6, 'plank');
          r += box(1.08, 4.45, 0.06, 0.38, 2, '#5a3b1c', 10.4) + box(1.68, 4.45, 0.06, 0.38, 2, '#5a3b1c', 10.4);
          out.push({ d: D(1.4, 4.65), s: r });
        }
        out.push({ d: D(0.55, 4.45), s: herm(0.55, 4.4) });
      }

      // ---------- molo: pachołki ----------
      for (const bx of [6.6, 8.9, 10.3]) out.push({ d: D(bx, 2.9), s: bollard(bx, 2.9) });

      // ---------- trirema przy molo (kołysze się) ----------
      {
        const { xs, xe, yc, zg } = SHIP;
        const L = xe - xs;
        const Xm = x0 + xs + L * 0.48;
        const Yc = y0 + yc;
        const S = (t, k, z) => A.iso(x0 + xs + t * L, Yc + wG(t) * k, z);
        let ship = A.trireme(x0 + xs, x0 + xe, Yc, WL, zg, 1, '#9e1f1f');
        // Pokład: deski, ładunek i luk — wstawione zaraz za płytą pokładu, przed masztem i burtą.
        let deck = '';
        const G2 = [];
        const G1 = [];
        for (let i = 0; i <= 14; i++) {
          G1.push(S(i / 14, 1, zg));
          G2.push(S(i / 14, -1, zg));
        }
        deck += poly([...G2, ...G1.slice().reverse()], 'url(#plankT)');
        deck += pl([S(0.04, 0, zg), S(0.96, 0, zg)], 'rgba(255,240,200,.25)', 3);
        for (const t of [0.14, 0.2, 0.26, 0.32, 0.64, 0.7, 0.76, 0.82]) deck += seg(S(t, -0.85, zg), S(t, 0.85, zg), 'rgba(70,40,15,.35)', 0.8);
        // Luk w pokładzie pod żurawiem.
        deck += poly([S(0.66, -0.35, zg), S(0.74, -0.35, zg), S(0.74, 0.35, zg), S(0.66, 0.35, zg)], '#3b2614');
        // Ładunek przy rufie: skrzynie i amfory.
        const cr = (t, k, c) => {
          const [gx, gy] = [x0 + xs + t * L, Yc + wG(t) * k];
          return A.box(gx - 0.17, gy - 0.17, 0.34, 0.34, 12, c, zg) + seg(A.iso(gx - 0.17, gy + 0.17, zg + 1), A.iso(gx + 0.17, gy + 0.17, zg + 11), shade(c, -0.45), 0.7);
        };
        deck += cr(0.25, -0.3, '#a8763f') + cr(0.3, 0.22, '#9a6a36');
        for (const [t, k, c] of [[0.36, -0.42, '#b5602f'], [0.39, -0.12, '#9a4e2a'], [0.37, 0.3, '#a9562b']]) {
          const [gx, gy] = [x0 + xs + t * L, Yc + wG(t) * k];
          deck += lift(A.amphora(gx, gy, 0.9, c), zg);
        }
        // Podest sternika na rufie.
        deck += poly([S(0.03, -0.9, zg + 4), S(0.1, -0.9, zg + 4), S(0.1, 0.9, zg + 4), S(0.03, 0.9, zg + 4)], '#9c7447');
        ship = ship.replace('fill="#b88a55"/>', `fill="#b88a55"/>${deck}`);
        let s = ship;
        // Sztag do dziobu.
        s += seg(A.iso(Xm, Yc, zg + 62), A.iso(x0 + xe - 0.4, Yc, zg + 6), '#3d2a18', 0.8);
        // Tarcze hoplitów zawieszone na burcie.
        const cols = ['#9e1f1f', '#c99a45', '#9e1f1f', '#e2d6bb', '#9e1f1f', '#c99a45', '#9e1f1f', '#e2d6bb'];
        for (let i = 0; i < 8; i++) {
          const t = 0.22 + i * 0.075;
          s += ell(S(t, 1, zg - 1), 4.2, 3.6, cols[i], ' stroke="#8a6125" stroke-width="1"');
        }
        // Wiosło sterowe przy rufie.
        s += seg(S(0.1, 0.85, zg + 14), A.iso(x0 + xs + 0.15, Yc + 0.78, WL - 2), '#5a3b1c', 2);
        s += poly([A.iso(x0 + xs + 0.2, Yc + 0.73, WL + 2), A.iso(x0 + xs + 0.1, Yc + 0.8, WL - 2), A.iso(x0 + xs + 0.22, Yc + 0.84, WL - 6), A.iso(x0 + xs + 0.3, Yc + 0.76, WL - 3)], '#6b4421');
        // Malowana trirema (art.js, img/blb-trireme.webp): taranem w punkcie dziobu na linii wody, rufa przy xs; zwykły
        // <image>, bo kołysząca się grupa zostaje w DOM poza wypiekiem. Bez obrazu — wektor A.trireme z pokładem.
        if (A.blbHas?.('trireme')) {
          const bow = A.iso(x0 + xe - 0.05, Yc + 0.05, WL + 1);
          const stern = A.iso(x0 + xs + 0.12, Yc, WL + 2);
          const k = (bow[0] - stern[0]) / (1316 - 380); // px arkusza: taran (1316, 918), rufa na wodzie (380, 455)
          const w = 1047 * k;
          const h = 823 * k;
          s = A.blbImage('trireme', bow[0] - w, bow[1] - h, w, h);
        }
        out.push({ d: D((xs + xe) / 2, yc), s: `<g class="bob">${s}</g>` });
        // Trap z molo na burtę i liny cumownicze.
        const ga = 7.3;
        const gb = 7.62;
        const tg = ((ga + gb) / 2 - xs) / L;
        const yg = yc - wG(tg) + 0.03;
        let t = '';
        const plank = [P(ga, 2.95, 0.5), P(gb, 2.95, 0.5), P(gb, yg, zg + 1), P(ga, yg, zg + 1)];
        t += poly([P(ga, yg, zg + 1), P(ga, yg, zg - 1.5), P(ga, 2.95, -1.5), P(ga, 2.95, 0.5)], '#5a3b1c');
        t += poly(plank, '#c7a370', ' stroke="#5a3b1c" stroke-width=".8" stroke-linejoin="round"');
        for (let k = 1; k < 5; k++) {
          const f = k / 5;
          const yy = 2.95 + f * (yg - 2.95);
          const zz = 0.5 + f * (zg + 0.5);
          t += seg(P(ga + 0.03, yy, zz + 0.5), P(gb - 0.03, yy, zz + 0.5), '#7a5230', 1.1);
        }
        // Poręcz z liny na dwóch słupkach.
        t += seg(P(gb, 2.97, 0.5), P(gb, 2.97, 15), '#5a3b1c', 1.3) + seg(P(gb, yg, zg + 1), P(gb, yg, zg + 15), '#5a3b1c', 1.3);
        t += `<path d="M${A.pts([P(gb, 2.97, 14)])} Q${A.pts([P(gb, (2.97 + yg) / 2, zg / 2 + 9)])} ${A.pts([P(gb, yg, zg + 14)])}" fill="none" stroke="#8a6b3c" stroke-width=".9"/>`;
        const rope = (a, b, sag) => {
          const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag];
          return `<path d="M${A.pts([a])} Q${A.pts([m])} ${A.pts([b])}" fill="none" stroke="#6b5233" stroke-width=".9"/>`;
        };
        t += rope(P(6.6, 2.9, 7), P(7.15, yc - 0.2, zg + 4), 7) + rope(P(10.3, 2.9, 7), P(11.6, yc - 0.32, zg + 4), 9);
        out.push({ d: D((xs + xe) / 2 + 0.02, yc), s: t });
      }

      // ---------- żuraw z kołem deptakowym na końcu mola ----------
      {
        const W2 = '#8b5a2b';
        const W3 = '#6b4421';
        let s = '';
        // Malowany żuraw (art.js, img/blb-crane.webp, odbity: kozioł wychyla się ku statkowi): bloczek na szczycie
        // kozła trafia w ten sam punkt co w wektorze, więc lina i ładunek (hoist) zostają bez zmian.
        const CR = A.blbHas?.('crane');
        if (CR) {
          const tp = P(10.95, 3.62, 106);
          const h = 88;
          const w = (h * 312) / 300;
          s += A.blb('crane', [tp[0] - (1 - 0.934) * w + w / 2, tp[1] - 0.147 * h + h], h, { flip: true, shadow: 0 });
        }
        // Podest z desek.
        if (!CR) s += boxM(10.62, 2.1, 1.3, 0.8, 4, '#7a5230', 0, 'plank', 'plank');
        // Koło deptakowe (oś wzdłuż y, koło w płaszczyźnie x–z), na końcu podestu.
        const cx = 11.48;
        const cz = 27;
        const rr = 0.5;
        const ring = (y) => {
          const a = [];
          for (let i = 0; i < 24; i++) {
            const ang = (i / 24) * Math.PI * 2;
            a.push(P(cx + rr * Math.cos(ang), y, cz + rr * 40 * Math.sin(ang)));
          }
          return a;
        };
        const back = ring(2.3);
        const front = ring(2.62);
        const tip = P(10.95, 3.62, 106);
        if (!CR) {
        // Kozły osi.
        for (const y of [2.22, 2.7]) s += seg(P(cx - 0.32, y, 4), P(cx, y, cz), W3, 2.4) + seg(P(cx + 0.32, y, 4), P(cx, y, cz), W3, 2.4);
        s += `<polygon points="${A.pts(back)}" fill="none" stroke="${shade(W2, -0.3)}" stroke-width="2.6"/>`;
        for (let i = 0; i < 24; i += 4) s += seg(back[i], back[(i + 12) % 24], shade(W3, -0.2), 1.2);
        for (let i = 0; i < 24; i += 1) s += seg(back[i], front[i], i % 2 ? '#7a5230' : '#94683a', 1.5);
        s += `<polygon points="${A.pts(front)}" fill="none" stroke="${W2}" stroke-width="2.8"/>`;
        for (let i = 0; i < 24; i += 4) s += seg(front[i], front[(i + 12) % 24], W3, 1.4);
        s += seg(P(cx, 2.22, cz), P(cx, 2.72, cz), '#45464e', 2.6);
        // Kozioł z dwóch belek wychylony nad pokład statku.
        s += seg(P(10.75, 2.82, 4), tip, '#7a5230', 3.6) + seg(P(11.2, 2.82, 4), tip, W2, 3.6);
        s += seg(P(10.79, 3.05, 34), P(11.17, 3.05, 34), W3, 2.2) + seg(P(10.84, 3.3, 66), P(11.08, 3.3, 66), W3, 2);
        // Odciąg do pachołka na molo i lina od bloczka do koła.
        s += seg(tip, P(10.68, 2.08, 3), '#4a3a2a', 0.9);
        s += seg(tip, P(cx - 0.12, 2.46, cz + 4), '#3d2a18', 0.9);
        s += ell(tip, 2.6, 2.6, '#5a3b1c');
        }
        // Lina i ładunek nad lukiem (rusza się, gdy ktoś pracuje).
        const zl = 34;
        const bot = P(10.95, 3.62, zl);
        s += seg(tip, [bot[0], bot[1] - 18], '#3d2a18', 1);
        let load = seg([bot[0], bot[1] - 20], [bot[0], bot[1]], '#3d2a18', 1);
        load += `<path d="M${n1(bot[0])},${n1(bot[1])} L${n1(bot[0] - 8)},${n1(bot[1] + 6)} M${n1(bot[0])},${n1(bot[1])} L${n1(bot[0] + 8)},${n1(bot[1] + 6)}" fill="none" stroke="#3d2a18" stroke-width=".8"/>`;
        load += `<path d="M${n1(bot[0] - 8)},${n1(bot[1] + 6)} Q${n1(bot[0] - 10)},${n1(bot[1] + 15)} ${n1(bot[0])},${n1(bot[1] + 17)} Q${n1(bot[0] + 10)},${n1(bot[1] + 15)} ${n1(bot[0] + 8)},${n1(bot[1] + 6)} Z" fill="#b5602f" stroke="#6e3417" stroke-width=".7"/>`;
        load += `<path d="M${n1(bot[0] - 8)},${n1(bot[1] + 6)} L${n1(bot[0] + 4)},${n1(bot[1] + 17)} M${n1(bot[0] + 8)},${n1(bot[1] + 6)} L${n1(bot[0] - 4)},${n1(bot[1] + 17)} M${n1(bot[0] - 9.5)},${n1(bot[1] + 11)} H${n1(bot[0] + 9.5)}" stroke="#3d2a18" stroke-width=".7" fill="none"/>`;
        s += `<g class="hoist">${load}</g>`;
        out.push({ d: D(11.3, 3.1), s });
      }

      // dachówka magazynu zwietrzała od soli (art.js: data-akw -> akm-tileW)
      if (A.blbWeather) for (const p of out) p.s = A.blbWeather(p.s);
      return out;

      // ---------- drobne rekwizyty ----------
      function bollard(x, y) {
        const q = P(x, y);
        const img = A.blb?.('bollard', [q[0], q[1] + 1], 10, { shadow: 4.2 });
        if (img) return img;
        return ell([q[0], q[1]], 4.2, 2, 'rgba(40,28,12,.25)')
          + `<rect x="${n1(q[0] - 2.8)}" y="${n1(q[1] - 8)}" width="5.6" height="8" fill="#6f665a"/><rect x="${n1(q[0] + 0.6)}" y="${n1(q[1] - 8)}" width="2.2" height="8" fill="#5c544a"/>`
          + ell([q[0], q[1] - 8], 3.6, 1.8, '#8f8574');
      }
      function barrel(x, y) {
        const q = P(x, y);
        const img = A.akSprite?.('barrel', [q[0], q[1] + 1.5], 19, { shadow: 6.5 });
        if (img) return img;
        return ell([q[0], q[1]], 6.5, 2.8, 'rgba(40,28,12,.25)')
          + `<path d="M${n1(q[0] - 5.4)},${n1(q[1])} Q${n1(q[0] - 6.8)},${n1(q[1] - 8)} ${n1(q[0] - 5.4)},${n1(q[1] - 16)} L${n1(q[0] + 5.4)},${n1(q[1] - 16)} Q${n1(q[0] + 6.8)},${n1(q[1] - 8)} ${n1(q[0] + 5.4)},${n1(q[1])} Z" fill="#8b5a2b"/>`
          + `<path d="M${n1(q[0] + 1)},${n1(q[1])} Q${n1(q[0] + 6.8)},${n1(q[1] - 8)} ${n1(q[0] + 1)},${n1(q[1] - 16)} L${n1(q[0] + 5.4)},${n1(q[1] - 16)} Q${n1(q[0] + 6.8)},${n1(q[1] - 8)} ${n1(q[0] + 5.4)},${n1(q[1])} Z" fill="#74491f"/>`
          + `<path d="M${n1(q[0] - 6.2)},${n1(q[1] - 4)} H${n1(q[0] + 6.2)} M${n1(q[0] - 6.2)},${n1(q[1] - 12)} H${n1(q[0] + 6.2)}" stroke="#45464e" stroke-width="1.2"/>`
          + ell([q[0], q[1] - 16], 5.4, 2.2, '#a87a48');
      }
      function herm(x, y) {
        // Herma Posejdona na kamiennym słupku, z trójzębem i wieńcem.
        const q = P(x, y);
        let s = A.shadow([q[0] - 6, q[1]], 9, 3.5);
        if (A.blbHas?.('pherm')) return s + A.blb('pherm', [q[0], q[1] + 2], 40);
        s += A.box(x0 + x - 0.2, y0 + y - 0.2, 0.4, 0.4, 5, '#b9ab8e');
        s += A.box(x0 + x - 0.13, y0 + y - 0.13, 0.26, 0.26, 28, '#d9ccb0', 5);
        const h = P(x, y, 33);
        s += `<circle cx="${n1(h[0])}" cy="${n1(h[1] - 5)}" r="5" fill="#ddd2bb"/><path d="M${n1(h[0] - 4)},${n1(h[1] - 3)} Q${n1(h[0])},${n1(h[1] + 4)} ${n1(h[0] + 4)},${n1(h[1] - 3)}" fill="#cfc3a8"/><path d="M${n1(h[0] - 5)},${n1(h[1] - 7)} Q${n1(h[0])},${n1(h[1] - 12)} ${n1(h[0] + 5)},${n1(h[1] - 7)}" fill="none" stroke="#bfb193" stroke-width="1.4"/>`;
        s += seg([h[0] + 7, h[1] + 4], [h[0] + 7, h[1] - 16], '#c99a45', 1.2) + `<path d="M${n1(h[0] + 4.5)},${n1(h[1] - 16)} V${n1(h[1] - 20)} M${n1(h[0] + 7)},${n1(h[1] - 16)} V${n1(h[1] - 21)} M${n1(h[0] + 9.5)},${n1(h[1] - 16)} V${n1(h[1] - 20)} M${n1(h[0] + 4.5)},${n1(h[1] - 16)} H${n1(h[0] + 9.5)}" stroke="#c99a45" stroke-width="1.1" fill="none"/>`;
        s += `<ellipse cx="${n1(q[0] - 1.5)}" cy="${n1(q[1] - 20)}" rx="5" ry="2" fill="none" stroke="#6d824a" stroke-width="1.6"/>`;
        return s;
      }
    },
  };
})();
