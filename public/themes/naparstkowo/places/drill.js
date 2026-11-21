'use strict';
// Naparstkowo: Przymierzalnia (miejsce „drill”, testy i buildy). Arena z kremowym dywanem z frędzlami, wzdłuż tylnych
// krawędzi składane parawany z lnu w orzechowych ramach (w lewym brama), mosiężny wieszak z próbkami tkanin, stojak
// z belami i wysokie owalne lustro. Skrzaty wpinają długie szpilki w tkaniny na manekinach krawieckich (chwieje się
// tylko manekin, w który ktoś wpina: rysuje go wtedy klip lalki), dwóch przymierza naprzeciw siebie.
(() => {
  const K = window.NapKit;
  const { C } = K;
  // Manekiny: [x, y stopy, tkanina, rola stanowiska]. Skrzat patrzący w prawo stoi dokładnie (−0.36, +0.38) od każdego
  // manekina (jedna geometria kontaktu dla klipu drill; stopa manekina to [23,68; −0,32] px od stóp skrzata).
  // Rola łączy manekina ze stanowiskiem: data-np-prop="<rola>" na żywej części, data-role="<rola>" na skrzacie.
  const FORMS = [[2.235, 4.31, '#d9a9a0', 'form-a'], [2.7, 2.65, '#a9b496', 'form-b'], [4.89, 2.28, '#8c7a9a', 'form-c']];
  const GRAD = `<defs>${K.wash('nap-drill-w', 61, { gran: 0.18 })}</defs>`;

  function draw(x0, y0, A) {
    const k = K.kit(x0, y0, A);
    const { P, D, n1, shade, poly, seg, ell, stroke } = k;
    const out = [];
    // malowany przedmiot zamiast wektora (places/kit.js, blok nap-sceneria-b); bez pliku zostaje wektor
    const spr = (id, vec, top = '') => (K.nsbSwap ? K.nsbSwap(id, A, x0, y0, vec, top) : vec + top);

    // Parawan składany: panele zygzakiem między punktami (lokalnie [x, y]), wysokość h; orzechowa rama, lniane płótno.
    const screen = (pts, h, stripes = []) => {
      let s = '';
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[i + 1];
        const q = [P(ax, ay, 3), P(bx, by, 3), P(bx, by, h), P(ax, ay, h)];
        // odcień panelu wg kierunku (w prawo jaśniej, w lewo ciemniej)
        const nx = by - ay;
        const ny = ax - bx;
        const lit = (nx - ny) / Math.hypot(nx, ny);
        const cloth = shade(C.linen, -0.1 + lit * 0.08);
        s += poly(q, cloth);
        if (stripes.includes(i)) {
          for (let t = 0.2; t < 0.9; t += 0.2) s += seg(P(ax + (bx - ax) * t, ay + (by - ay) * t, 6), P(ax + (bx - ax) * t, ay + (by - ay) * t, h - 3), '#a9b496', 1.2);
        }
        // fałdy płótna i rama
        s += seg(P(ax + (bx - ax) * 0.5, ay + (by - ay) * 0.5, 6), P(ax + (bx - ax) * 0.5, ay + (by - ay) * 0.5, h - 4), shade(cloth, -0.08), 0.6);
        s += poly(q, 'none', stroke(C.walnut, 1.8));
      }
      for (const [x, y] of pts) s += seg(P(x, y), P(x, y, h + 2), C.walnutS, 2.2) + `<circle cx="${n1(P(x, y, h + 3)[0])}" cy="${n1(P(x, y, h + 3)[1])}" r="1.4" fill="${C.walnutL}"/>`;
      // kreska górnej krawędzi (czytelna przy całej mapie)
      s += `<polyline points="${k.pts(pts.map(([x, y]) => P(x, y, h)))}" fill="none"${stroke(C.ink, 1.2)}/>`;
      return s;
    };

    // ---------- ziemia: cienie parawanów, dywan z frędzlami na arenie ----------
    {
      let g = k.cast(0.1, 0.25, 6.8, 0.55, 60, 0.14) + k.cast(0.25, 1.1, 0.55, 1.8, 50, 0.13) + k.cast(0.25, 4.1, 0.55, 1.8, 50, 0.13);
      g += k.rug(1.3, 2.18, 5.35, 3.66, { c: '#efe6d6', border: '#e0d3bd', bw: 0.16, fringe: C.linenL, along: 'x' });
      // drobny wzór kratki i ślady kredy krawieckiej na dywanie
      let d = '';
      for (let x = 1.9; x < 6.4; x += 0.6) d += `M${k.pts([P(x, 2.4, 1.2)])}L${k.pts([P(x, 5.6, 1.2)])}`;
      for (let y = 2.8; y < 5.6; y += 0.6) d += `M${k.pts([P(1.5, y, 1.2)])}L${k.pts([P(6.45, y, 1.2)])}`;
      g += `<path d="${d}" stroke="#e3d6c0" stroke-width=".7"/>`;
      g += `<path d="M${k.pts([P(3.4, 4.6, 1.3)])} L${k.pts([P(4.2, 4.3, 1.3)])} L${k.pts([P(4.6, 5.1, 1.3)])}" fill="none" stroke="#f48270" stroke-width=".8" stroke-dasharray="2 1.6" stroke-opacity=".7"/>`;
      g += k.plantShadow(1.5, 5.5, 0.7) + k.plantShadow(6.1, 5.5, 0.6) + k.plantShadow(6.35, 1.55, 0.8);
      out.push({ ground: true, s: spr('drill-rug', g) });
    }

    // ---------- parawany: tylna krawędź (dwa) ----------
    {
      let s = K.DEFS + GRAD;
      const zig = (xa, xb, n, ya, yb) => Array.from({ length: n + 1 }, (_, i) => [xa + ((xb - xa) * i) / n, i % 2 ? yb : ya]);
      const back = screen(zig(0.25, 3.3, 4, 0.36, 0.72), 78, [1]) + screen(zig(3.62, 6.78, 4, 0.36, 0.72), 74, [2]);
      s += `<g filter="url(#nap-drill-w)">${back}</g>`;
      // ubrania przewieszone przez parawan
      s += `<path d="M${k.pts([P(1.05, 0.62, 78)])} L${k.pts([P(1.5, 0.48, 78)])} L${k.pts([P(1.45, 0.5, 52)])} Q${k.pts([P(1.26, 0.56, 48)])} ${k.pts([P(1.08, 0.62, 56)])} Z" fill="#c98f8f" stroke="${shade('#c98f8f', -0.4)}" stroke-width=".6"/>`;
      s += `<path d="M${k.pts([P(4.6, 0.6, 74)])} L${k.pts([P(5.05, 0.45, 74)])} L${k.pts([P(5.02, 0.47, 58)])} L${k.pts([P(4.62, 0.6, 50)])} Z" fill="#7d5c7a" stroke="${shade('#7d5c7a', -0.4)}" stroke-width=".6"/>`;
      // długie parawany sortujemy po tylnym końcu: wszystko inne na działce stoi przed nimi
      out.push({ d: D(0.3, 0.4), s: spr('drill-back', s) });
    }
    // ---------- parawany: lewa krawędź (brama pomiędzy) ----------
    {
      const zig = (ya, yb, n) => Array.from({ length: n + 1 }, (_, i) => [i % 2 ? 0.72 : 0.36, ya + ((yb - ya) * i) / n]);
      out.push({ d: D(0.55, 2.0), s: spr('drill-left1', `<g filter="url(#nap-drill-w)">${screen(zig(1.15, 2.88, 3), 70, [1])}</g>`) });
      out.push({ d: D(0.55, 5.0), s: spr('drill-left2', `<g filter="url(#nap-drill-w)">${screen(zig(4.12, 5.86, 3), 70, [0])}</g>`) });
    }
    // ---------- mosiężny wieszak z przewieszonymi próbkami tkanin ----------
    {
      const Y = 1.5;
      let s = k.ao(1.2, Y, 6, 2.5, 0.3) + k.ao(2.8, Y, 6, 2.5, 0.3);
      s += seg(P(1.2, Y), P(1.2, Y, 66), C.brassS, 2) + seg(P(2.8, Y), P(2.8, Y, 66), C.brassS, 2) + seg(P(1.15, Y, 66), P(2.85, Y, 66), C.brass, 2.2);
      s += seg(P(1.2, Y - 0.15), P(1.2, Y + 0.15), C.brassS, 1.6) + seg(P(2.8, Y - 0.15), P(2.8, Y + 0.15), C.brassS, 1.6);
      [['#efe6d6', 1.35, 30], ['#a9b496', 1.62, 36], ['#d9a9a0', 1.9, 26], ['#d1a031', 2.18, 33], ['#8c7a9a', 2.45, 28]].forEach(([c, x, len]) => {
        const w = 0.22;
        const a = P(x, Y, 65);
        const b = P(x + w, Y, 65);
        s += `<path d="M${n1(a[0])},${n1(a[1])} L${n1(b[0])},${n1(b[1])} L${n1(b[0] - 0.6)},${n1(b[1] + len)} L${n1(b[0] - 3)},${n1(b[1] + len - 2)} L${n1(a[0] + 2)},${n1(a[1] + len + 1)} L${n1(a[0])},${n1(a[1] + len - 1)} Z" fill="${c}" stroke="${shade(c, -0.4)}" stroke-width=".55"/>`;
        s += `<path d="M${n1(a[0] + 2.5)},${n1(a[1] + 2)} V${n1(a[1] + len - 3)}" stroke="${shade(c, -0.15)}" stroke-width=".5"/>`;
        s += `<path d="M${n1(a[0] + 3)},${n1(a[1] - 1)} q-1,-3 1,-4 q2,1 .6,4" fill="none" stroke="${C.steel}" stroke-width=".6"/>`;
      });
      out.push({ d: D(2.0, Y), s: spr('drill-rail', s) });
    }
    // ---------- stojak z belami tkanin (sortowany po lewym, tylnym końcu) ----------
    {
      const BOLT = ['#e6d8bf', '#4a4f6a', '#d9a9a0', '#a9b496', '#efe6d6', '#c98f8f', '#d1a031', '#7d5c7a', '#e9c4b8'];
      let s = k.box(3.25, 1.32, 2.4, 0.44, 4, C.walnut, 0, { lw: 0.9, iw: 0.4, ink: C.ink });
      BOLT.forEach((c, i) => {
        const x = 3.42 + i * 0.26;
        const h = 44 + ((i * 7) % 4) * 6;
        s += k.cyl(x, 1.54, 0.12, h, c, 4, { lw: 0.7, ink: C.ink });
        const [cx, cy] = P(x, 1.54, 4 + h);
        s += `<path d="M${n1(cx)},${n1(cy)} m-3,0 a3,1.5 0 1 0 6,0 a1.8,.9 0 1 0 -3.6,0" fill="none" stroke="${shade(c, -0.35)}" stroke-width=".5"/>`;
      });
      out.push({ d: D(3.4, 1.4), s: spr('drill-rack', s) });
    }
    // ---------- wysokie owalne lustro w orzechowej ramie (tylny prawy róg areny) ----------
    {
      const [gx, gy] = [6.35, 1.55];
      let s = k.ao(gx, gy, 18, 6, 0.3);
      s += seg(P(gx - 0.25, gy - 0.05), P(gx, gy, 46), C.brassS, 1.8) + seg(P(gx + 0.22, gy + 0.08), P(gx, gy, 46), C.brass, 1.8) + seg(P(gx, gy + 0.25), P(gx, gy, 40), C.brassS, 1.4);
      const mirror = '<ellipse cx="0" cy="-38" rx="17" ry="38" fill="#7a5235" stroke="#4a3426" stroke-width="1.2"/>'
        + '<ellipse cx="0" cy="-38" rx="13.5" ry="34" fill="#dfe9e6"/>'
        + '<path d="M-10,-58 Q2,-66 11,-54 L11,-30 Q0,-36 -10,-26 Z" fill="#fdf6e8" fill-opacity=".75"/>'
        + '<path d="M-6,-60 L-6,-16 M4,-62 L4,-18" stroke="#efe6d6" stroke-width="2.4" stroke-opacity=".6"/>'
        + '<ellipse cx="0" cy="-38" rx="13.5" ry="34" fill="none" stroke="#c99a45" stroke-width="1"/>';
      s += k.onL(gy, gx - 0.48, 112, `<g transform="translate(17,76)">${mirror}</g>`);
      s += `<circle cx="${n1(P(gx - 0.48, gy, 74)[0])}" cy="${n1(P(gx - 0.48, gy, 74)[1])}" r="1.6" fill="${C.brassL}"/><circle cx="${n1(P(gx + 0.47, gy, 74)[0])}" cy="${n1(P(gx + 0.47, gy, 74)[1])}" r="1.6" fill="${C.brassL}"/>`;
      out.push({ d: D(gx, gy), s: spr('drill-mirror', s) });
    }
    // ---------- manekiny krawieckie (chwieje się ten, w który skrzat wpina szpilkę) ----------
    // Lniany korpus na trójnogu z orzecha, mosiężna nasadka, przypięta próbka tkaniny i kilka szpilek.
    const form = (fab) => {
      // v5: malowany manekin (rig/draw.js mannequinImg); bez niego wektor niżej
      const img = window.NpDraw?.mannequinImg?.(fab);
      if (img) return window.NpDraw.FORM_SHADOW + img;
      let b = '<ellipse cx="-2" cy="1" rx="11" ry="3.6" fill="rgba(70,50,80,.28)"/>';
      b += '<path d="M0,-12 L-7,1 M0,-12 L7,1.5 M0,-12 L1,3" stroke="#5a3a24" stroke-width="1.5" stroke-linecap="round"/>';
      b += '<path d="M0,-12 V-19" stroke="#c99a45" stroke-width="1.8"/>';
      const torso = 'M-7,-19 C-9,-24 -10,-30 -8,-35 C-7,-38 -9,-40 -6,-42 L6,-42 C9,-40 7,-38 8,-35 C10,-30 9,-24 7,-19 C3,-17 -3,-17 -7,-19 Z';
      b += `<path d="${torso}" fill="#e9ddc6"/><path d="${torso}" fill="url(#nap-kit-cy)"/>`;
      b += '<path d="M-6,-42 C-5,-45 5,-45 6,-42" fill="#c99a45" stroke="#8a6125" stroke-width=".5"/><rect x="-1.2" y="-48" width="2.4" height="4" fill="#c99a45"/><circle cy="-48.5" r="1.8" fill="#f0cd86" stroke="#8a6125" stroke-width=".4"/>';
      // przypięta próbka tkaniny: przewieszona z ramienia, z ząbkowanym dołem
      b += `<path d="M1,-41 C5,-40 8,-37 8.5,-33 L8,-22 L6.5,-23.5 L5,-22 L3.5,-23.5 L2,-22 L0.5,-23.5 L-1,-22 C-1.5,-28 -0.5,-36 1,-41 Z" fill="${fab}" stroke="${shade(fab, -0.4)}" stroke-width=".55"/>`;
      b += `<path d="${torso}" fill="none" stroke="#4a3426" stroke-width="1"/>`;
      b += '<path d="M-4,-34 l-1.5,-2.5 M-2,-28 l-1.5,-2.2 M3,-36 l1,-2.6" stroke="#6f6b63" stroke-width=".5"/><circle cx="-5.5" cy="-36.5" r=".9" fill="#f48270"/><circle cx="-3.5" cy="-30.2" r=".9" fill="#7f549e"/><circle cx="4" cy="-38.6" r=".9" fill="#f48270"/>';
      return b;
    };
    // Klasa wobble trzyma manekina żywego w SVG (nie trafia do wypieku), więc lalka może go schować (np-taken) i narysować
    // jako własny rekwizyt w rytmie dłoni. Wspólna reguła .loc.active .wobble chwiałaby wszystkimi trzema naraz:
    // animation-name w stylu wiersza wygrywa z nią i bez zmiennej --np-wob wynosi none. Kto chce poruszyć wolnym
    // manekinem, ustawia na nim (albo na przodku) --np-wob: wobble; czas i krzywą daje dalej wspólna reguła.
    FORMS.forEach(([fx, fy, fab, role]) => {
      const [sx, sy] = P(fx, fy);
      out.push({ d: D(fx, fy), s: `<g transform="translate(${n1(sx)},${n1(sy)})"><g class="wobble" data-np-prop="${role}" style="animation-name:var(--np-wob,none)"><g transform="scale(1.35)">${form(fab)}</g></g></g>` });
    });
    // ---------- stołek z wielką poduszką na szpilki i puszką szpilek (przy bramie, z przodu) ----------
    {
      const [gx, gy] = [1.52, 5.5];
      let s = k.ao(gx, gy, 14, 5, 0.3);
      for (const [dx, dy] of [[-0.15, -0.1], [0.15, -0.1], [0, 0.16]]) s += seg(P(gx + dx * 0.7, gy + dy * 0.7, 14), P(gx + dx, gy + dy), C.walnutS, 1.5);
      s += k.cyl(gx, gy, 0.22, 3, C.walnut, 14, { lw: 0.7 });
      const [cx, cy] = P(gx, gy, 17);
      const ball = `M${n1(cx - 10)},${n1(cy - 1)} C${n1(cx - 11)},${n1(cy - 15)} ${n1(cx + 11)},${n1(cy - 15)} ${n1(cx + 10)},${n1(cy - 1)} C${n1(cx + 6)},${n1(cy + 3)} ${n1(cx - 6)},${n1(cy + 3)} ${n1(cx - 10)},${n1(cy - 1)} Z`;
      s += `<path d="${ball}" fill="#f48270"/><path d="${ball}" fill="url(#nap-kit-cy)"/><path d="${ball}" fill="none" stroke="${C.ink}" stroke-width=".9"/>`;
      for (const [dx, dy, h, c] of [[-5, -10, 7, '#efe6d6'], [0, -12, 8, '#7f549e'], [5, -10, 7, '#c99a45'], [-2, -6, 6, '#c3549d']]) s += k.pin([cx + dx, cy + dy], h, c, 0.5);
      s += k.cyl(gx + 0.12, gy + 0.08, 0.07, 3, C.steel, 17, { lw: 0.4, top: C.steelL });
      out.push({ d: D(gx, gy), s: spr('drill-stool', s) });
    }
    // ---------- puf z miarką krawiecką (przedni prawy róg) i paproć przy bramie ----------
    {
      let s = k.ao(6.1, 5.5, 16, 6, 0.28) + k.cyl(6.1, 5.5, 0.26, 9, C.oat, 0, { lw: 0.8, ink: C.ink });
      const [cx, cy] = P(6.1, 5.5, 9);
      s += ell([cx, cy], 7, 3.4, '#efe3c0', stroke(C.line2, 0.5)) + ell([cx, cy], 4.4, 2.1, 'none', stroke('#d9c9a0', 0.6)) + ell([cx, cy], 2, 1, C.brass);
      s += `<path d="M${n1(cx + 7)},${n1(cy)} q6,6 1,12 q-3,4 2,7" fill="none" stroke="#efe3c0" stroke-width="2.4"/><path d="M${n1(cx + 7)},${n1(cy)} q6,6 1,12 q-3,4 2,7" fill="none" stroke="#e8705a" stroke-width=".5" stroke-dasharray=".6 2"/>`;
      out.push({ d: D(6.1, 5.5), s });
    }
    out.push({ d: D(1.1, 5.02), s: k.pot(1.1, 5.02, 'fern', 0.72, 0, 21) });
    return out;
  }

  (window.Places = window.Places || {}).drill = {
    name: 'Przymierzalnia',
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
      // Stanowisko w polu (2,3): silnik prowadzi do środka pola stanowiska, a w polu (2,2) stoi manekin.
      // Role (CONTRACT §4.3): manekin przed skrzatem (FORMS) i para przymierzająca (fit-a, fit-b).
      { x: 2.34, y: 3.03, face: 1, act: 'drill', role: 'form-b' },
      { x: 4.53, y: 2.66, face: 1, act: 'drill', role: 'form-c' },
      { x: 1.875, y: 4.69, face: 1, act: 'drill', role: 'form-a' },
      // Para przymierzająca naprzeciw siebie.
      { x: 4.53, y: 5.47, face: 1, act: 'drill', role: 'fit-a' },
      { x: 5.19, y: 4.81, face: -1, act: 'drill', role: 'fit-b' },
    ],
    sign: [3.2, 0.5, 112],
    draw,
  };
})();
