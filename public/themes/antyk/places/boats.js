'use strict';
// Przystań łodzi (sieć i przeglądarka): szopa na łodzie z pochylnią, sieci na tyczkach, drewniany pomost
// z trzema łodziami zwiadowców i ogniem sygnałowym na kamiennym słupie. Z pomostu wypływa się na morze.
// Łódź na kozłach, łódź na piasku, wiosła, liny, kosze, sieć, smoła, kotwica i kołowrót są malowane (art.js,
// img/blb-*.webp); przycumowane łodzie zostają wektorem (kołyszą się). Bez obrazów wektor.
(() => {
  const WL = -8; // poziom wody pod pomostem (px)
  // Przycumowane łodzie stoją od południa pomostu (przed nim, zawsze widoczne), dziobem ku otwartemu morzu,
  // tak samo jak łodzie w rejsie. Wsiada się z północnej krawędzi pomostu i stamtąd wypływa.
  const BOATS = [[6.15, 4.5], [7.6, 4.5], [9.05, 4.5]];
  const PAINT = ['#7f8f8c', '#b39e6e', '#8c5a48']; // wyblakłe farby burt, neutralne (nie kolory drużyn)

  (window.Places = window.Places || {}).boats = {
    name: 'Przystań łodzi',
    sub: 'sieć i przeglądarka',
    plot: [5, 5],
    ground: [{ rect: [0, 0, 5, 5], type: 'sand' }],
    block: [[1, 0, 4, 2], [0, 2, 2, 1], [0, 3, 2, 1], [9, 3, 1, 1], [0, 4, 1, 1]], // [0,4]: łódź na piasku
    walk: [[5, 3, 5, 1]],
    water: [[5, 0, 7, 3], [5, 4, 6, 1]],
    door: [2, 4],
    spots: [
      { x: 5.7, y: 3.07, face: 1, act: 'harbor' },
      { x: 7.15, y: 3.07, face: 1, act: 'harbor' },
      { x: 8.6, y: 3.07, face: 1, act: 'harbor' },
    ],
    // Pętla po otwartym morzu na północ od pomostu. Mieści się w pasie wody, którego pilnuje app.js
    // (lokalnie x 7.6–12.0, y −8…6), więc silnik jej nie ściska ani nie przesuwa. Cała leży po północnej
    // stronie pomostu, więc powrót do stanowiska nigdy go nie przecina.
    sail: [[10.6, 2.2], [11.95, 0.6], [11.95, -1.4], [10.6, -2.8], [8.6, -2.9], [7.7, -1.6], [7.8, 0.3], [9.2, 1.5]],
    sign: [2.8, 1.1, 100],

    draw(x0, y0, A) {
      const { poly, seg, n1 } = A;
      const P = (x, y, z = 0) => A.iso(x0 + x, y0 + y, z);
      const box = (x, y, w, d, h, c, z = 0) => A.box(x0 + x, y0 + y, w, d, h, c, z);
      const boxM = (x, y, w, d, h, c, z = 0, mat = 'stone', top = null) => A.boxM(x0 + x, y0 + y, w, d, h, c, z, mat, top);
      const fL = (Y, xa, xb, za, zb) => A.faceL(y0 + Y, x0 + xa, x0 + xb, za, zb);
      const fR = (X, ya, yb, za, zb) => A.faceR(x0 + X, y0 + ya, y0 + yb, za, zb);
      const sh = (x, y, w, d, h, a) => A.shadowBox(x0 + x, y0 + y, w, d, h, a);
      const D = (x, y) => x0 + x + y0 + y;
      const ell = ([x, y], rx, ry, fill, extra = '') => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${fill}"${extra}/>`;
      const curve = (a, b, sag, stroke = '#6b5233', w = 0.9) => {
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag];
        return `<path d="M${A.pts([a])} Q${A.pts([m])} ${A.pts([b])}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
      };
      // Wiosła złożone w łodzi i kadłub łodzi z art.js bez wiosła w wodzie (do łodzi przycumowanych).
      const oarsIn = '<line x1="-15" y1="-6.2" x2="13" y2="-8.4" stroke="#a87a48" stroke-width="1.3"/><line x1="-12" y1="-5.4" x2="15" y2="-7.4" stroke="#94683a" stroke-width="1.3"/><path d="M13,-8.4 l4.5,-.6 l.2,1.6 l-4.4,.4 Z M15,-7.4 l4.5,-.6 l.2,1.6 l-4.4,.4 Z" fill="#a87a48"/>';
      const hull = (color) => A.boatFront(color).replace(/<g transform="translate\(5,-6\)"><g class="oar">[\s\S]*?<\/g><\/g>/, '');
      const out = [];

      // ---------- ziemia: cienie, pochylnia, pomost ----------
      let g = '';
      g += sh(1.15, 0.2, 3.3, 1.85, 86, 0.24);
      // Pochylnia z szopy do wody: deski na dwóch belkach.
      {
        const xa = 4.4;
        const xb = 5.75;
        const zA = 8;
        const zB = WL - 3;
        const zAt = (x) => zA + ((x - xa) / (xb - xa)) * (zB - zA);
        g += poly([P(xa, 1.65, zA), P(xb, 1.65, zB), P(xb, 1.65, zB - 3), P(4.95, 1.65, -3), P(xa, 1.65, 0)], '#5a3b1c');
        g += poly([P(xa, 0.55, zA), P(xb, 0.55, zB), P(xb, 1.65, zB), P(xa, 1.65, zA)], '#a5804f');
        for (let x = xa + 0.08; x < xb; x += 0.14) g += seg(P(x, 0.55, zAt(x)), P(x, 1.65, zAt(x)), 'rgba(50,30,12,.45)', 0.7);
        for (const y of [0.7, 1.5]) g += seg(P(xa, y, zA + 1.4), P(xb, y, zB + 1.4), '#5a3b1c', 2.4);
        g += poly([P(5.1, 0.55, WL), P(xb, 0.55, WL), P(xb, 1.65, WL), P(5.1, 1.65, WL)], 'rgba(40,70,80,.3)');
      }
      // Pomost na palach.
      {
        const xa = 5;
        const xb = 10;
        for (let x = xa + 0.3; x < xb; x += 0.75) {
          g += seg(P(x + 0.04, 3.04, -1), P(x + 0.04, 3.04, WL), '#3d2a18', 2.4) + seg(P(x, 3.97, -1), P(x, 3.97, WL - 1), '#4a3420', 3);
        }
        g += seg(P(xb - 0.04, 3.04, -1), P(xb - 0.04, 3.04, WL), '#3d2a18', 2.6) + seg(P(xb - 0.05, 3.96, -1), P(xb - 0.05, 3.96, WL - 1), '#4a3420', 3);
        g += poly(fL(4, xa, xb, -3, 0), '#5a3b1c') + poly(fR(xb, 3, 4, -3, 0), '#6b4421');
        g += poly([P(xa, 3), P(xb, 3), P(xb, 4), P(xa, 4)], '#a5804f');
        for (let x = xa + 0.12; x < xb; x += 0.25) g += seg(P(x, 3), P(x, 4), 'rgba(50,30,12,.4)', 0.7);
        for (const x of [6.5, 8.0]) g += seg(P(x, 3), P(x, 4), 'rgba(50,30,12,.6)', 1);
        g += seg(P(xa, 3.04), P(xb, 3.04), '#7a5a34', 1.4) + seg(P(xa, 3.96), P(xb, 3.96), '#7a5a34', 1.4);
        g += poly(fL(4, xa, xb, WL, WL + 2.5), 'rgba(40,60,50,.3)');
      }
      // Kamienie przy brzegu i zwój liny na piasku.
      for (const [x, y, k] of [[4.85, 2.25, 0.55], [4.9, 4.6, 0.6], [4.7, 2.7, 0.4], [4.88, 0.25, 0.5]]) g += A.rock(x0 + x, y0 + y, k);
      if (A.blbHas?.('rope')) g += A.blb('rope', P(4.5, 3.6), 9, { shadow: 7 });
      else g += ell(P(4.5, 3.55), 6.5, 2.8, 'none', ' stroke="#7b5a33" stroke-width="2"') + ell(P(4.5, 3.55), 3.2, 1.4, 'none', ' stroke="#7b5a33" stroke-width="1.5"');
      out.push({ ground: true, s: g });

      // ---------- szopa na łodzie: kamienny parter z ciosów, drewniane piętro, dach z dachówką ----------
      {
        const xa = 1.2;
        const ya = 0.25;
        const w = 3.2;
        const d = 1.7;
        const WOOD = '#8f6a42';
        const STONE = '#cdbf9f';
        const Xs = xa + w;
        const Ys = ya + d;
        const ZS = 22; // góra kamiennego parteru
        const ZW = 56; // góra ścian (okap)
        let s = boxM(xa - 0.08, ya - 0.08, w + 0.16, d + 0.16, 6, '#b4a68a', 0, 'stone');
        s += boxM(xa, ya, w, d, ZS - 6, STONE, 6, 'stone');
        s += box(xa - 0.05, ya - 0.05, w + 0.1, d + 0.1, 3, '#e2d8c2', ZS);
        s += boxM(xa + 0.02, ya + 0.02, w - 0.04, d - 0.04, ZW - ZS - 3, WOOD, ZS + 3, 'plank');
        // Szkielet belek na ścianie frontowej i bocznej.
        const Yf = Ys - 0.02;
        for (const t of [0, 0.25, 0.5, 0.75, 1]) s += seg(P(xa + 0.02 + t * (w - 0.04), Yf, ZS + 3), P(xa + 0.02 + t * (w - 0.04), Yf, ZW), '#4a2e14', 2);
        s += seg(P(xa + 0.02, Yf, 40), P(Xs - 0.02, Yf, 40), '#5a3b1c', 1.4);
        // Okienka z okiennicami w drewnie.
        for (const cx of [0.4, 2.75]) {
          s += poly(fL(Yf, xa + cx - 0.13, xa + cx + 0.13, 43, 52), '#2b1d12');
          s += poly(fL(Yf + 0.005, xa + cx + 0.13, xa + cx + 0.26, 43, 52), '#6b4421');
        }
        // Wiosła zawieszone poziomo na kołkach i zwój liny.
        for (const [z, k] of [[30, 0], [35, 0.07]]) {
          s += seg(P(xa + 0.9 + k, Yf + 0.03, z), P(xa + 2.0 + k, Yf + 0.03, z), '#c9a46a', 1.7);
          s += poly([P(xa + 2.0 + k, Yf + 0.03, z + 1.8), P(xa + 2.35 + k, Yf + 0.03, z + 1.8), P(xa + 2.35 + k, Yf + 0.03, z - 1.8), P(xa + 2.0 + k, Yf + 0.03, z - 1.8)], '#c9a46a');
        }
        for (const t of [1.05, 1.9]) s += ell(P(xa + t, Yf + 0.03, 38), 1.3, 1.3, '#3d2a18');
        s += ell(P(xa + 1.0, Yf + 0.03, 48), 4.5, 4.5, 'none', ' stroke="#b39060" stroke-width="2"');
        // Wąskie szczeliny wentylacyjne w kamieniu.
        for (const cx of [0.6, 1.6, 2.6]) s += poly(fL(Ys, xa + cx - 0.04, xa + cx + 0.04, 11, 19), '#3a2a1c');
        // Otwarty szczyt od strony morza: kamienne anty z głowicami, belka nad wejściem, w środku dziób łodzi.
        s += poly(fR(Xs, ya + 0.16, Ys - 0.16, 6, ZW - 4), '#24180f');
        s += poly(fR(Xs, ya + 0.16, Ys - 0.16, 6, 13), '#3a2a1c');
        {
          const c = P(Xs, ya + d / 2, 6);
          // malowany dziób łodzi na pochylni (art.js, img/blb-boatF.webp), przyciemniony półmrokiem szopy
          if (A.blbHas?.('boatF')) s += A.blb('boatF', [c[0], c[1] + 1], 30) + poly(fR(Xs, ya + 0.16, Ys - 0.16, 6, ZW - 4), 'rgba(20,12,6,.28)');
          else s += `<path d="M${n1(c[0] - 10)},${n1(c[1] - 20)} Q${n1(c[0] - 9)},${n1(c[1] - 6)} ${n1(c[0])},${n1(c[1] - 3)} Q${n1(c[0] + 9)},${n1(c[1] - 6)} ${n1(c[0] + 10)},${n1(c[1] - 20)} Z" fill="#7a4e28" stroke="#4a2e14" stroke-width=".8"/>`;
          if (!A.blbHas?.('boatF')) s += `<path d="M${n1(c[0] - 10)},${n1(c[1] - 20)} L${n1(c[0] + 10)},${n1(c[1] - 20)} L${n1(c[0] + 9.6)},${n1(c[1] - 17.2)} L${n1(c[0] - 9.6)},${n1(c[1] - 17.2)} Z" fill="#b39e6e"/>`
            + `<path d="M${n1(c[0])},${n1(c[1] - 3)} L${n1(c[0])},${n1(c[1] - 27)} Q${n1(c[0] + 1)},${n1(c[1] - 31)} ${n1(c[0] + 4.5)},${n1(c[1] - 31)}" fill="none" stroke="#4a2e14" stroke-width="1.8" stroke-linecap="round"/>`;
        }
        for (const y of [ya - 0.02, Ys - 0.2]) {
          s += boxM(Xs - 0.06, y, 0.22, 0.22, ZW - 10, '#d6c9a8', 6, 'stone');
          s += box(Xs - 0.09, y - 0.03, 0.28, 0.28, 4, '#ebe4d4', ZW - 4);
        }
        s += box(Xs - 0.04, ya + 0.16, 0.12, d - 0.32, 4, '#5a3b1c', ZW - 6);
        s += A.gableX(x0 + xa - 0.12, y0 + ya - 0.12, w + 0.24, d + 0.24, ZW, 28, '#9c4a2a', WOOD, 0.1);
        // Deski w szczycie, malowane oko jak na dziobie i rzeźbiony delfin na kalenicy.
        {
          const Xg = Xs + 0.22;
          s += poly([P(Xg, ya - 0.22, ZW), P(Xg, Ys + 0.22, ZW), P(Xg, ya + d / 2, ZW + 28)], 'url(#plankR)');
          s += seg(P(Xg, ya - 0.22, ZW), P(Xg, Ys + 0.22, ZW), '#4a2e14', 1.8);
          const e = P(Xg, ya + d / 2, ZW + 10);
          // w szczycie terakotowy medalion z delfinem (malowany) zamiast wielkiego oka; bez obrazu małe oko
          if (A.blbHas?.('medD')) s += A.blbWall('medD', e, 13, 'R');
          else s += ell(e, 2.7, 1.6, '#efe3c6', ' stroke="#4a2e14" stroke-width=".6"') + ell(e, 1, 1, '#1d1712');
          const r = P(Xg, ya + d / 2, ZW + 28);
          s += `<path d="M${n1(r[0] - 2)},${n1(r[1])} C${n1(r[0] - 3)},${n1(r[1] - 8)} ${n1(r[0] + 6)},${n1(r[1] - 12)} ${n1(r[0] + 9)},${n1(r[1] - 6)} C${n1(r[0] + 6)},${n1(r[1] - 8)} ${n1(r[0] + 2)},${n1(r[1] - 6)} ${n1(r[0] + 2)},${n1(r[1])} Z" fill="#c99a45" stroke="#8a6125" stroke-width=".6"/>`;
          for (let t = 0.1; t < w + 0.2; t += 0.3) {
            const q = P(xa - 0.12 + t, Ys + 0.22, ZW);
            s += poly([[q[0] - 2, q[1]], [q[0] + 2, q[1]], [q[0], q[1] - 4]], '#7d3a20');
          }
        }
        out.push({ d: D(xa + w / 2, ya + d / 2), s });
      }

      // ---------- kołowrót przy pochylni ----------
      if (A.blbHas?.('winch')) {
        out.push({ d: D(4.75, 1.95), s: A.blb('winch', P(4.74, 2.02), 19, { shadow: 9 }) + seg(P(4.72, 1.89, 11), P(4.72, 1.4, 6), '#8a7650', 0.8) });
      } else {
        let s = A.shadow(P(4.7, 1.95), 7, 2.6);
        s += box(4.55, 1.85, 0.08, 0.08, 14, '#5a3b1c') + box(4.85, 1.85, 0.08, 0.08, 14, '#5a3b1c');
        s += seg(P(4.55, 1.89, 13), P(4.93, 1.89, 13), '#8b5a2b', 4.5);
        s += seg(P(4.75, 1.89, 13), P(4.75, 2.2, 19), '#6b4421', 1.6) + seg(P(4.75, 1.89, 13), P(4.75, 1.6, 7), '#6b4421', 1.6);
        s += seg(P(4.72, 1.89, 13), P(4.72, 1.4, 6), '#8a7650', 0.8);
        out.push({ d: D(4.75, 1.95), s });
      }

      // ---------- przycumowane łodzie zwiadowców (silnik chowa je, gdy ktoś wypływa) ----------
      // Skala jak łodzi w rejsie (HERO_SCALE 1.45), żeby łódź nie rosła, gdy ktoś nią wypływa.
      BOATS.forEach(([bx, by], i) => {
        const [sx, sy] = P(bx, by, WL);
        const K = 1.45;
        // Malowana łódź z klipu rejsu (img/prop-boat.webp, ta sama ramka co w rig/clips/sail.js), żeby łódź przycumowana
        // i wypływająca wyglądały tak samo; zwykły <image> (kołysze się, zostaje poza wypiekiem). Bez obrazu wektor.
        const body = A.blbHas?.('mboat') ? A.blbImage('mboat', -23.3, -17.9, 48, 17.34) + oarsIn : A.boatBack(PAINT[i]) + oarsIn + hull(PAINT[i]);
        let s = `<g class="moored m${i}"><g class="bob"><g transform="translate(${n1(sx)},${n1(sy)}) scale(${K})">${body}</g></g>`;
        // Liny z rufy i dziobu do pachołków na południowej krawędzi pomostu.
        s += curve([sx - 19 * K, sy - 6.5 * K], P(bx - 0.35, 3.93, 5), 3) + curve([sx + 19 * K, sy - 9.5 * K], P(bx + 0.62, 3.93, 5), 3);
        s += '</g>';
        out.push({ d: D(bx, by), s });
      });

      // ---------- pachołki na pomoście ----------
      for (const [x, y] of [[5.8, 3.93], [6.77, 3.93], [7.25, 3.93], [8.22, 3.93], [8.7, 3.93], [9.3, 3.93]]) {
        const q = P(x, y);
        out.push({ d: D(x, y) - 0.05, s: ell(q, 3.4, 1.6, 'rgba(30,20,8,.3)') + `<rect x="${n1(q[0] - 2)}" y="${n1(q[1] - 6.5)}" width="4" height="6.5" fill="#5a3b1c"/>` + ell([q[0], q[1] - 6.5], 2, 1, '#8a6a44') });
      }

      // ---------- ogień sygnałowy na kamiennym słupie (koniec pomostu) ----------
      {
        const bx = 9.72;
        const by = 3.5;
        let s = A.shadow(P(bx, by), 9, 3.5);
        // malowany słup z misą z brązu (art.js, img/blb-pillar.webp); ogień i dym zostają wektorem (ruszają się)
        if (A.blbHas?.('pillar')) {
          const PH = 52;
          s += A.blb('pillar', P(bx, by + 0.06), PH);
          const t = P(bx, by + 0.06, PH - 0.06 * PH);
          s += A.fire([t[0], t[1] + 1], 1.05) + A.smoke([t[0] + 2, t[1] - 20]);
          out.push({ d: D(bx, by) + 0.1, s });
        } else {
        s += boxM(bx - 0.25, by - 0.25, 0.5, 0.5, 6, '#9c907c', 0, 'stone');
        s += boxM(bx - 0.18, by - 0.18, 0.36, 0.36, 34, '#b9ab8e', 6, 'stone');
        s += box(bx - 0.23, by - 0.23, 0.46, 0.46, 3, '#cfc3a8', 40);
        const t = P(bx, by, 43);
        s += `<path d="M${n1(t[0] - 8)},${n1(t[1] - 5)} L${n1(t[0] + 8)},${n1(t[1] - 5)} L${n1(t[0] + 5)},${n1(t[1] + 1)} L${n1(t[0] - 5)},${n1(t[1] + 1)} Z" fill="url(#gBronze)" stroke="#6e4a1c" stroke-width=".7"/>`;
        s += ell([t[0], t[1] - 5], 8, 2.6, '#5a3d18');
        s += A.fire([t[0], t[1] - 5], 1.05);
        s += A.smoke([t[0] + 2, t[1] - 26]);
        out.push({ d: D(bx, by) + 0.1, s });
        }
      }

      // ---------- sieci rybackie suszące się na tyczkach ----------
      {
        const poles = [[0.3, 2.2], [1.0, 2.2], [1.7, 2.2]];
        let s = '';
        for (const [x, y] of poles) s += A.shadow(P(x, y), 4, 1.6);
        for (const [x, y] of poles) s += seg(P(x, y), P(x, y, 34), '#6b4421', 2);
        for (let i = 0; i < poles.length - 1; i++) {
          const a = P(poles[i][0], poles[i][1], 32);
          const b = P(poles[i + 1][0], poles[i + 1][1], 32);
          const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 9];
          s += `<path d="M${A.pts([a])} Q${A.pts([m])} ${A.pts([b])} L${n1(b[0])},${n1(b[1] + 16)} Q${n1(m[0])},${n1(m[1] + 12)} ${n1(a[0])},${n1(a[1] + 16)} Z" fill="rgba(150,128,90,.28)" stroke="#8a7650" stroke-width=".8"/>`;
          for (let k = 1; k < 7; k++) {
            const f = k / 7;
            const top = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + Math.sin(Math.PI * f) * 4.5];
            s += seg(top, [top[0], top[1] + 16 - Math.sin(Math.PI * f) * 1.5], 'rgba(110,90,60,.55)', 0.5);
          }
          for (const dz of [4, 8, 12]) s += `<path d="M${A.pts([[a[0], a[1] + dz]])} Q${n1(m[0])},${n1(m[1] + dz)} ${A.pts([[b[0], b[1] + dz]])}" fill="none" stroke="rgba(110,90,60,.55)" stroke-width=".5"/>`;
          // g-antyk-budowle: korkowe pływaki ciemne, z cieniem (były beżowe krążki)
          for (const [dx, dy] of [[-7, 13], [6, 13.5]]) s += ell([m[0] + dx + 0.4, m[1] + dy + 0.6], 1.9, 1.9, 'rgba(30,18,6,.35)') + ell([m[0] + dx, m[1] + dy], 1.8, 1.8, '#7a5634', ' stroke="#4a3018" stroke-width=".5"');
        }
        s += seg(P(0.3, 2.2, 33), P(1.7, 2.2, 33), '#7a5230', 1.3);
        out.push({ d: D(1.0, 2.2), s });
      }

      // ---------- łódź do góry dnem na kozłach (smołowanie) i kociołek ze smołą ----------
      if (A.blbHas?.('hullup')) {
        let s = sh(0.3, 3.35, 1.5, 0.5, 18, 0.18);
        s += A.blb('hullup', P(1.1, 3.8), 50, { ax: 0.5 }); // g-antyk-budowle: nowa łódź dnem do góry (klepki, stępka)
        out.push({ d: D(1.05, 3.6), s });
        if (A.blbHas('pitch')) out.push({ d: D(2.0, 3.25), s: A.blb('pitch', P(2.0, 3.3), 13, { shadow: 6 }) });
      } else {
        let s = sh(0.3, 3.35, 1.5, 0.5, 18, 0.18);
        for (const x of [0.6, 1.45]) s += seg(P(x, 3.4), P(x, 3.6, 11), '#5a3b1c', 1.8) + seg(P(x, 3.8), P(x, 3.6, 11), '#5a3b1c', 1.8) + seg(P(x, 3.42, 11), P(x, 3.78, 11), '#6b4421', 2);
        const [sx, sy] = P(1.02, 3.6, 12);
        s += `<g transform="translate(${n1(sx)},${n1(sy)}) skewY(26.565) scale(1.15,-1.15)">${hull('#6f4a2a')}</g>`;
        s += seg(P(0.4, 3.6, 25), P(1.65, 3.6, 25), '#2e1e12', 1.4);
        const k = P(2.0, 3.25);
        s += ell(k, 5, 2, 'rgba(30,20,8,.3)') + `<path d="M${n1(k[0] - 4.5)},${n1(k[1] - 8)} L${n1(k[0] + 4.5)},${n1(k[1] - 8)} L${n1(k[0] + 3.5)},${n1(k[1] - 1)} L${n1(k[0] - 3.5)},${n1(k[1] - 1)} Z" fill="#3a3a40"/>` + ell([k[0], k[1] - 8], 4.5, 1.6, '#151210');
        s += seg([k[0] + 1, k[1] - 8], [k[0] + 7, k[1] - 17], '#7a5230', 1.2);
        out.push({ d: D(1.05, 3.6), s });
      }

      // ---------- kosze na ryby, suszarnia ryb i kamienna kotwica ----------
      {
        let b = '';
        for (const [x, y] of [[4.25, 2.3], [4.5, 2.5]]) {
          const q = P(x, y);
          const img = A.blb?.('basket', [q[0], q[1] + 1], 12, { shadow: 5.5 });
          if (img) { b += img; continue; }
          b += ell(q, 5.5, 2.3, 'rgba(30,20,8,.25)') + `<path d="M${n1(q[0] - 5)},${n1(q[1] - 9)} L${n1(q[0] + 5)},${n1(q[1] - 9)} L${n1(q[0] + 4)},${n1(q[1])} L${n1(q[0] - 4)},${n1(q[1])} Z" fill="#b39060"/>`
            + `<path d="M${n1(q[0] - 4.6)},${n1(q[1] - 6)} H${n1(q[0] + 4.6)} M${n1(q[0] - 4.3)},${n1(q[1] - 3)} H${n1(q[0] + 4.3)}" stroke="#7a5a34" stroke-width=".8"/>` + ell([q[0], q[1] - 9], 5, 1.8, '#8a6b3c');
        }
        out.push({ d: D(4.38, 2.4), s: b });
        // Suszarnia ryb: rama z wiszącymi rybami.
        let f = A.shadow(P(2.6, 2.35), 12, 3);
        if (A.blbHas?.('fishes')) f += A.blb('fishes', P(2.6, 2.36), 27);
        else f += seg(P(2.2, 2.3), P(2.2, 2.3, 26), '#6b4421', 1.8) + seg(P(3.0, 2.3), P(3.0, 2.3, 26), '#6b4421', 1.8) + seg(P(2.15, 2.3, 25), P(3.05, 2.3, 25), '#7a5230', 1.6);
        if (!A.blbHas?.('fishes')) for (let i = 0; i < 6; i++) {
          const q = P(2.3 + i * 0.12, 2.3, 24);
          f += seg(q, [q[0], q[1] + 2], '#6b5233', 0.6) + `<path d="M${n1(q[0])},${n1(q[1] + 2)} q-2,4 0,9 q2,-5 0,-9 Z M${n1(q[0] - 1.5)},${n1(q[1] + 12)} l1.5,-1.5 l1.5,1.5 Z" fill="${i % 2 ? '#b9b2a2' : '#a59d8b'}"/>`;
        }
        out.push({ d: D(2.6, 2.3), s: f });
        const an = P(0.5, 4.5);
        if (A.blbHas?.('anchor')) {
          out.push({ d: D(0.5, 4.5), s: A.blb('beached', P(0.62, 4.62), 30, { shadow: 0 }) });
          out.push({ d: D(1.55, 4.0), s: A.blb('anchor', P(1.6, 4.02), 13, { shadow: 6 }) });
          if (A.blbHas('net')) out.push({ d: D(1.5, 2.62), s: A.blb('net', P(1.45, 2.7), 12) });
          if (A.blbHas('floats')) out.push({ d: D(2.1, 2.55), s: A.blb('floats', P(2.1, 2.6), 9, { shadow: 5 }) }); // g-antyk-budowle
        } else out.push({ d: D(0.5, 4.5), s: ell(an, 7, 2.6, 'rgba(30,20,8,.25)') + `<path d="M${n1(an[0] - 6)},${n1(an[1])} Q${n1(an[0] - 7)},${n1(an[1] - 10)} ${n1(an[0])},${n1(an[1] - 12)} Q${n1(an[0] + 7)},${n1(an[1] - 10)} ${n1(an[0] + 6)},${n1(an[1])} Z" fill="#a39a88"/><path d="M${n1(an[0] + 1)},${n1(an[1])} Q${n1(an[0] + 7)},${n1(an[1] - 10)} ${n1(an[0])},${n1(an[1] - 12)} Q${n1(an[0] + 6)},${n1(an[1] - 10)} ${n1(an[0] + 6)},${n1(an[1])} Z" fill="#8c8474"/>` + ell([an[0], an[1] - 7], 2, 2, '#5a5248') });
      }

      // ---------- wiosła oparte o ścianę szopy ----------
      if (A.blbHas?.('oars')) {
        out.push({ d: D(3.72, 2.0), s: A.blb('oars', P(3.72, 2.08), 46, { shadow: 6 }) });
      } else {
        let s = '';
        for (const [x, lean] of [[3.55, 0.12], [3.72, 0.1], [3.9, 0.14]]) {
          const b = P(x, 2.05);
          const t = P(x - lean, 1.95, 44);
          s += seg(b, t, '#b68a52', 1.5) + poly([[b[0] - 1.8, b[1]], [b[0] + 1.8, b[1]], [b[0] + 1.4, b[1] - 10], [b[0] - 1.4, b[1] - 10]], '#b68a52');
        }
        out.push({ d: D(3.72, 2.0), s });
      }

      // dachówka szopy zwietrzała (art.js: data-akw -> akm-tileW)
      if (A.blbWeather) for (const p of out) p.s = A.blbWeather(p.s);
      return out;
    },
  };
})();
