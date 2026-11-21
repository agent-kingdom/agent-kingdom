'use strict';
// Naparstkowo: Biblioteka Wzorników (miejsce „archive”). Wieża z ułożonych płasko wzorników tkanin (fałdy, strzępione
// brzegi, okienka między warstwami, balkon przy zakładce z fioletowej wstążki, drabinka), z przodu niższy stos
// i rząd stojących albumów grzbietami ku dziedzińcowi. Czytelnicy przeglądają otwarte wzorniki na stojakach.
(() => {
  const K = window.NapKit;
  const { C } = K;
  // Kolory wzorników (art bible 8.4): len, pudrowy róż, granat łupkowy, śliwka, szałwia, owies.
  const SW = ['#e9ddc6', '#d9a9a0', '#4a4f6a', '#7d5c7a', '#a9b496', '#e6d8bf', '#c98f8f', '#8c7a9a'];
  const GRAD = `<defs>${K.wash('nap-archive-w', 13)}</defs>`;
  // malowana wieża i niższy stos z albumami (img/nsa-s-ar0/ar1.webp, z tego wektora): prostokąty względem narożnika działki
  const AR_BOX = [[-86.7, -139.2, 186.2, 228.5], [-179.9, -38.4, 169.8, 174.7]];

  function draw(x0, y0, A) {
    const k = K.kit(x0, y0, A);
    const { P, D, n1, shade, poly, seg, fR, ell, stroke } = k;
    const pieces = [];

    // Warstwa wzornika leżąca płasko: tkanina z fałdami i strzępionym dolnym brzegiem na widocznych ścianach.
    const layer = (x, y, w, d, h, col, z) => {
      // zaokrąglone narożniki: miękko złożona tkanina zamiast deski
      let s = k.slab(x, y, w, d, h, col, z, 0.16, { lw: 0.8, iw: 0.4, ink: C.line, ao: false, mat: 'linen' });
      const dark = shade(col, -0.32);
      const lite = shade(col, 0.22);
      // fałdy: cienkie jasne linie wzdłuż warstwy
      for (let t = 0.3; t < 1; t += 0.36) {
        const zz = z + h * t;
        s += seg(P(x + 0.04, y + d, zz), P(x + w - 0.03, y + d, zz), lite, 0.5) + seg(P(x + w, y + 0.04, zz), P(x + w, y + d - 0.03, zz), lite, 0.5);
      }
      // strzępiony brzeg: krótkie nitki zwisające spod warstwy
      let f = '';
      for (let t = x + 0.05; t < x + w - 0.02; t += 0.085) { const p = P(t, y + d, z + 0.6); f += `M${n1(p[0])},${n1(p[1])}l${n1(-0.4 + ((t * 37) % 1) * 0.8)},2.2`; }
      for (let t = y + 0.05; t < y + d - 0.02; t += 0.085) { const p = P(x + w, t, z + 0.6); f += `M${n1(p[0])},${n1(p[1])}l${n1(-0.4 + ((t * 53) % 1) * 0.8)},2.2`; }
      return s + `<path d="${f}" fill="none" stroke="${dark}" stroke-width=".55" stroke-opacity=".8"/>`;
    };
    // Okienko między warstwami na ścianie prawej (x = X) albo lewej (y = Y): ciepłe światło, rama z orzecha, okiennice.
    const winR = (X, y, z, w = 9, h = 11) => k.onR(X, y, z, `<rect x="-2.5" y="${-h - 1.5}" width="${w + 5}" height="${h + 3}" fill="${C.walnutL}" stroke="${C.ink}" stroke-width=".5"/>`
      + `<rect x="0" y="${-h}" width="${w}" height="${h}" fill="url(#nap-kit-win)"/><path d="M${w / 2},${-h} V0 M0,${-h / 2} H${w}" stroke="${C.walnut}" stroke-width="1"/>`
      + `<rect x="-5.5" y="${-h - 0.5}" width="3" height="${h + 1}" fill="${C.walnut}"/><rect x="${w + 2.5}" y="${-h - 0.5}" width="3" height="${h + 1}" fill="${C.walnut}"/>`);
    const winL = (Y, x, z, w = 8, h = 10) => k.onL(Y, x, z, `<rect x="-2" y="${-h - 1.5}" width="${w + 4}" height="${h + 3}" fill="${C.walnut}" stroke="${C.ink}" stroke-width=".5"/>`
      + `<rect x="0" y="${-h}" width="${w}" height="${h}" fill="url(#nap-kit-win)"/><path d="M${w / 2},${-h} V0 M0,${-h / 2} H${w}" stroke="${C.walnutS}" stroke-width="1"/>`);

    // ---------- ziemia: cienie, okrągły dywanik do czytania, cienie rekwizytów ----------
    let g = k.cast(0, 0.05, 2.95, 2.7, 60, 0.18) + k.cast(0, 3.05, 2.95, 2.9, 40, 0.16);
    g += k.rug(3.45, 1.55, 1.2, 2.9, { c: '#c9cfb4', border: C.linenL, stripes: ['#b7c2a2', '#d8dcc6', '#b7c2a2'], along: 'y', bw: 0.09, gap: 0.05 });
    g += k.plantShadow(3.22, 5.74, 1) + k.plantShadow(5.7, 1.3, 0.9) + k.plantShadow(5.6, 0.62, 0.7);
    pieces.push({ ground: true, s: g });

    // ---------- wieża wzorników (tył działki) ----------
    let s = K.DEFS + GRAD;
    let tower = '';
    {
      const R = k.rng(5);
      let z = 0;
      const H = [14, 10, 12, 9, 13, 11, 10, 12, 9, 14, 11, 12];
      H.forEach((h, i) => {
        const j = (R() - 0.5) * 0.16;
        const jy = (R() - 0.5) * 0.14;
        tower += layer(0.08 + j, 0.12 + jy, 2.78, 2.48, h, SW[(i * 3 + 1) % SW.length], z);
        z += h;
      });
      tower += layer(0.02, 0.06, 2.9, 2.6, 5, C.linen, z);
    }
    s += `<g filter="url(#nap-archive-w)">${tower}</g>`;
    // dach: lniana okładka z ząbkowanym brzegiem i przeszyciem, na niej skrzynka z roślinami i doniczka z oliwką
    {
      const ZT = 142;
      s += k.box(0.12, 0.14, 2.7, 2.42, 0.6, C.linenL, ZT - 0.6, { lw: 0.6, iw: 0.3, top: '#f3ead8', mat: 'linen' });
      s += `<path d="M${k.pts([P(0.3, 0.32, ZT), P(2.64, 0.32, ZT), P(2.64, 2.38, ZT), P(0.3, 2.38, ZT)])}Z" fill="none" stroke="${C.linenS}" stroke-width=".7" stroke-dasharray="2.2 1.6"/>`;
      // (niskie rzeczy z prawej strony dachu: tylny lewy narożnik wieży sąsiaduje z budowami na zachodzie)
      s += k.box(1.45, 0.32, 1.3, 0.34, 7, C.walnut, ZT, { lw: 0.7, iw: 0.35, mat: 'walnut' }) + k.pot(1.8, 0.49, 'succulents', 0.55, ZT + 7, 9) + k.pot(2.4, 0.49, 'fern', 0.42, ZT + 3, 10);
      s += k.spool(1.95, 1.9, 0.75, C.coral, ZT) + k.pot(0.75, 1.95, 'succulents', 0.6, ZT, 11);
    }
    // okienka między warstwami (od strony dziedzińca i od lewej)
    s += winR(2.86, 0.92, 32) + winR(2.86, 2.12, 66) + winR(2.86, 0.86, 112, 8, 10);
    s += winL(2.6, 0.55, 46) + winL(2.6, 1.7, 98, 7, 9);
    // zakładka z fioletowej wstążki spływająca z wierzchu po ścianie i balkon na niej
    {
      const zt = 140;
      s += k.onR(2.88, 1.62, zt, '<path d="M0,0 H9 V58 L4.5,53 L0,58 Z" fill="#7f549e" stroke="#593c78" stroke-width=".6"/><path d="M2,0 V56" stroke="#a07bbd" stroke-width=".8"/>');
      // balkon: deska z orzecha na wspornikach, barierka z tralek, doniczka
      const zb = 92;
      s += k.box(2.88, 0.98, 0.34, 0.56, 2.4, C.walnut, zb, { lw: 0.7, iw: 0.35, mat: 'walnut' });
      s += seg(P(2.88, 1.05, zb - 6), P(3.18, 1.05, zb), C.walnutS, 1) + seg(P(2.88, 1.48, zb - 6), P(3.18, 1.48, zb), C.walnutS, 1);
      let rail = '';
      for (let t = 1.02; t < 1.55; t += 0.1) rail += `M${k.pts([P(3.2, t, zb + 2.4)])}L${k.pts([P(3.2, t, zb + 10)])}`;
      s += `<path d="${rail}" stroke="${C.walnutS}" stroke-width=".9"/>` + seg(P(3.2, 0.99, zb + 10), P(3.2, 1.55, zb + 10), C.walnutL, 1.6) + seg(P(2.9, 0.99, zb + 10), P(3.2, 0.99, zb + 10), C.walnutL, 1.4);
      s += k.pot(3.04, 1.2, 'fern', 0.5, zb + 2.4, 4);
    }
    // drabinka oparta o wieżę od strony dziedzińca
    {
      const foot = [P(3.32, 0.32), P(3.32, 0.62)];
      const top = [P(2.92, 0.32, 104), P(2.92, 0.62, 104)];
      let l = seg(foot[0], top[0], C.walnutL, 1.6) + seg(foot[1], top[1], C.walnut, 1.6);
      for (let t = 0.08; t < 1; t += 0.11) {
        const a = [foot[0][0] + (top[0][0] - foot[0][0]) * t, foot[0][1] + (top[0][1] - foot[0][1]) * t];
        const b = [foot[1][0] + (top[1][0] - foot[1][0]) * t, foot[1][1] + (top[1][1] - foot[1][1]) * t];
        l += seg(a, b, C.walnutS, 1);
      }
      s += l;
    }
    const [ox, oy] = P(0, 0);
    const painted = (i) => (K.hasSprite?.(`ar${i}`) ? K.DEFS + GRAD + K.spriteRect(`ar${i}`, ox + AR_BOX[i][0], oy + AR_BOX[i][1], AR_BOX[i][2], AR_BOX[i][3]) : '');
    pieces.push({ d: D(1.5, 1.4), s: painted(0) || s });

    // ---------- przód: niższy stos i rząd stojących albumów (grzbiety ku dziedzińcowi) ----------
    {
      let f = '';
      let z = 0;
      const R = k.rng(19);
      for (const [h, ci] of [[13, 2], [11, 5], [12, 1], [10, 4], [13, 3], [11, 0], [12, 6], [10, 5]]) {
        const j = (R() - 0.5) * 0.12;
        f += layer(0.1 + j, 3.15 + j * 0.5, 1.55, 2.7, h, SW[ci], z);
        z += h;
      }
      let up = '';
      // stojące albumy: okładka (lewa ściana), grzbiet z mosiężnymi opaskami (prawa), strony na wierzchu
      const BK = [['#6b4428', 3.1, 0.42, 78], [C.enamel, 3.54, 0.36, 66], ['#a9b496', 3.92, 0.46, 84], ['#4a4f6a', 4.4, 0.4, 72], [C.walnut, 4.82, 0.34, 60], ['#7d5c7a', 5.18, 0.44, 76]];
      for (const [col, y, t, h] of BK) {
        up += k.box(1.78, y, 1.12, t, h, col, 0, { lw: 0.9, iw: 0.45, ink: C.ink, top: C.paper, mat: 'linen', matTop: false });
        for (const zz of [h * 0.18, h * 0.8]) up += poly(fR(2.9, y + 0.03, y + t - 0.03, zz, zz + 2.2), C.brass);
        up += poly(fR(2.9, y + t * 0.3, y + t * 0.7, h * 0.48, h * 0.6), shade(col, 0.35));
      }
      s = `<g filter="url(#nap-archive-w)">${f}</g>${up}`;
      // na niższym stosie: koszyk z kłębkami włóczki
      s += k.basket(0.75, 4.3, 0.26, 9, z) + [[0.66, 4.22, C.rose], [0.86, 4.28, C.sage], [0.74, 4.42, C.mauve]].map(([x, y, c]) => k.ell(P(x, y, z + 11), 5, 4.2, c, k.stroke(shade(c, -0.35), 0.5))).join('');
      pieces.push({ d: D(1.6, 4.5), s: painted(1) || s });
    }

    // ---------- dziedziniec: stojaki z otwartymi wzornikami, pufy z czasopismem, lampa do czytania, rośliny ----------
    // Stojak (jak sztaluga, ok. 22 px) z otwartym wzornikiem: dwie strony z czterema próbkami tkanin.
    const stand = (gx, gy, f) => {
      const [x, y] = P(gx, gy);
      let t = k.ao(gx, gy, 8, 3, 0.3);
      // malowany stojak z otwartym wzornikiem (img/nsa-s-stand.webp)
      if (K.hasSprite?.('stand')) return t + K.sprite('stand', [x, y + 3], 27.7, { flip: f < 0 });
      t += seg([x - 5 * f, y + 1], [x - 1 * f, y - 20], C.walnutS, 1.3) + seg([x + 4 * f, y + 1.5], [x + 1 * f, y - 20], C.walnut, 1.3) + seg([x + 1, y + 2], [x, y - 14], C.walnutS, 1.1);
      const page = (sx) => `<g transform="translate(${n1(x)},${n1(y - 21)}) scale(${f},1) skewY(${-14 * sx})"><rect x="${sx < 0 ? -11 : 0}" y="-1" width="11" height="13" rx="1" fill="${C.paper}" stroke="${C.line}" stroke-width=".5"/>`
        + [0, 1, 2, 3].map((i) => `<rect x="${(sx < 0 ? -10 : 1) + (i % 2) * 5}" y="${0.5 + Math.floor(i / 2) * 6}" width="4.2" height="5" fill="${SW[(i + (sx < 0 ? 1 : 4)) % SW.length]}"/>`).join('') + '</g>';
      t += page(-1) + page(1) + `<path d="M${n1(x)},${n1(y - 22)} V${n1(y - 9)}" stroke="${C.line}" stroke-width=".6"/>`;
      return t;
    };
    for (const [gx, gy, f] of [[3.96, 1.4, 1], [4.04, 2.06, -1], [3.96, 4.1, 1], [3.94, 4.72, -1]]) pieces.push({ d: D(gx, gy), s: stand(gx, gy, f) });
    // puf z dzianiny z otwartym czasopismem
    const pouf = (gx, gy, col) => {
      // malowany puf (owsiany albo szałwiowy, img/nsa-s-pouf*.webp) z czasopismem
      const pn = col === C.oat ? 'poufo' : 'poufs';
      if (K.hasSprite?.(pn)) { const [px, py] = P(gx, gy); return k.ao(gx, gy, 17, 7, 0.28) + K.spriteRect(pn, px - 12.9, py - 16.3, 25.8, 22.6); }
      let t = k.ao(gx, gy, 17, 7, 0.28) + k.cyl(gx, gy, 0.28, 10, col, 0, { lw: 0.8, mat: 'boucle' });
      const [cx, cy] = P(gx, gy, 10);
      for (let i = 0; i < 5; i++) t += `<path d="M${n1(cx - 11 + i * 5.5)},${n1(cy + 1)} q1,4 0,8" fill="none" stroke="${shade(col, -0.2)}" stroke-width=".7"/>`;
      return t + k.onT(gx - 0.18, gy - 0.12, 10.3, `<path d="M0,0 L7,1 L7,9 L0,8 Z M7,1 L14,0 L14,8 L7,9 Z" fill="${C.paper}" stroke="${C.line2}" stroke-width=".45"/><rect x="1.5" y="2" width="4" height="3.5" fill="${C.rose}"/><path d="M9,2.5 h4 M9,4.5 h4 M9,6.5 h3" stroke="${C.line2}" stroke-width=".35"/>`);
    };
    pieces.push({ d: D(5.0, 0.32), s: pouf(5.0, 0.32, C.oat) });
    pieces.push({ d: D(4.72, 5.5), s: pouf(4.72, 5.5, '#b7c2a2') });
    // mosiężna lampa do czytania z kremowym kloszem (h ok. 110), ramię ku czytelnikom
    {
      const [bx, by] = P(5.62, 0.62);
      let t = k.ao(5.62, 0.62, 11, 4.5, 0.3) + k.cyl(5.62, 0.62, 0.17, 2.5, C.brass, 0, { lw: 0.6, mat: 'brass' });
      const top = [bx, by - 98];
      const head = P(5.2, 0.62, 104);
      t += `<path d="M${n1(bx)},${n1(by - 2)} V${n1(top[1])}" stroke="${C.brassS}" stroke-width="2"/><path d="M${n1(bx + 0.6)},${n1(by - 3)} V${n1(top[1] + 1)}" stroke="${C.brassL}" stroke-width=".6"/>`;
      t += `<path d="M${n1(top[0])},${n1(top[1])} Q${n1(top[0] - 4)},${n1(top[1] - 8)} ${n1(head[0])},${n1(head[1])}" fill="none" stroke="${C.brassS}" stroke-width="1.8"/>`;
      t += ell([head[0], head[1] + 14], 22, 12, 'url(#nap-kit-glow)');
      t += `<path d="M${n1(head[0] - 8)},${n1(head[1] + 9)} L${n1(head[0] - 4)},${n1(head[1] - 1)} L${n1(head[0] + 4)},${n1(head[1] - 1)} L${n1(head[0] + 8)},${n1(head[1] + 9)} Z" fill="${C.linenL}" stroke="${C.ink}" stroke-width=".8"/>`;
      t += ell([head[0], head[1] + 9], 8, 2.4, C.bulb, stroke(C.line, 0.5));
      // malowana lampa (img/nsa-s-alamp.webp): prostokąt względem stopy
      pieces.push({ d: D(5.62, 0.62), s: K.hasSprite?.('alamp') ? k.ao(5.62, 0.62, 11, 4.5, 0.3) + K.spriteRect('alamp', bx - 25.6, by - 110.9, 33.3, 114.7) : t });
    }
    pieces.push({ d: D(3.22, 5.74), s: k.pot(3.22, 5.74, 'olive', 1.05, 0, 6) });
    pieces.push({ d: D(5.7, 1.3), s: k.pot(5.7, 1.3, 'fern', 0.95, 0, 7) });
    return pieces;
  }

  (window.Places = window.Places || {}).archive = {
    name: 'Biblioteka Wzorników',
    sub: 'czytanie i szukanie',
    plot: [6, 6],
    ground: [{ rect: [3, 0, 3, 6], type: 'paved' }],
    block: [[0, 0, 3, 6], [5, 0, 1, 1]],
    door: [5, 3],
    // czytelnicy przy stojakach ze wzornikami (stojak przed nimi, lekko z tyłu)
    spots: [
      { x: 4.32, y: 1.08, face: -1, act: 'archive' },
      { x: 3.72, y: 2.42, face: 1, act: 'archive' },
      { x: 4.32, y: 3.78, face: -1, act: 'archive' },
      { x: 3.62, y: 5.08, face: 1, act: 'archive' },
    ],
    sign: [1.5, 3.0, 160],
    draw,
  };
})();
