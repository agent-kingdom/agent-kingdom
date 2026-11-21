'use strict';
// Naparstkowo: Pasmanteria (miejsce „treasury”, bazy danych). Orzechowa szafa z setką szufladek (rekordy) z mosiężnymi
// gałkami i przypiętymi próbkami; dwie szuflady wysunięte jak tarasy z barierką i kwiatami, z jednej sypią się guziki.
// Na szafie szklane słoje pełne guzików, z boku stojak ze szpulkami i drabinka. Na dziedzińcu skrzaty segregują
// guziki w tackach i ważą je na mosiężnej wadze.
(() => {
  const K = window.NapKit;
  const { C } = K;
  const WOOD = '#85603f'; // orzech szafy (odrobinę jaśniejszy niż meble, żeby nie był najciemniejszą plamą miasta)
  const BTN = ['#f48270', '#c3549d', '#7f549e', '#e6d8bf', '#7a5235', '#4a4f6a', '#a9b496', '#d1a031', '#efe6d6', '#c98f8f'];
  const GRAD = `<defs>${K.wash('nap-treasury-w', 21)}</defs>`;

  function draw(x0, y0, A) {
    const k = K.kit(x0, y0, A);
    const { P, D, U, n1, shade, poly, seg, fL, fR, ell, stroke } = k;
    const pieces = [];
    // malowane drobiazgi (img/nsa-s-*.webp, z tych wektorów): prostokąt względem tylnego narożnika działki; '' bez obrazu
    const [ox, oy] = P(0, 0);
    const spr = (name, b, under = '') => (K.hasSprite?.(name) ? under + K.spriteRect(name, ox + b[0], oy + b[1], b[2], b[3]) : '');

    // ---------- wymiary szafy ----------
    const XA = 1.08;
    const XB = 4.94;
    const YA = 0.06;
    const YB = 3.92;
    const ZP = 6; // cokół
    const ZT = 112; // wierzch korpusu
    const ZC = ZT + 6; // gzyms
    const COLS = 6;
    const ROWS = 5;

    // Siatka szufladek na ścianie (2D: szerokość w px, wysokość h px od góry): front, gałka, pusta tabliczka, próbka.
    const drawers = (w, h, face, seed, skip = []) => {
      const R = k.rng(seed);
      const g = 2.2;
      const cw = (w - g * (COLS + 1)) / COLS;
      const ch = (h - g * (ROWS + 1)) / ROWS;
      let s = `<rect x="0" y="0" width="${n1(w)}" height="${n1(h)}" fill="${shade(face, -0.25)}"/>`;
      const grainOv = K.hasMat?.('walnut') ? `<rect x="0" y="0" width="${n1(w)}" height="${n1(h)}" fill="url(#npm-walnutV)"/>` : '';
      // malowane fronty szufladek (img/nsa-s-drw*.webp: orzech, mosiężna ramka i gałka); bez nich wektor
      const painted = K.hasSprite?.('drw0');
      let orn = '';
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const x = g + c * (cw + g);
          const y = g + r * (ch + g);
          if (skip.some(([sr, sc]) => sr === r && sc === c)) { s += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(cw)}" height="${n1(ch)}" fill="${shade(face, -0.45)}"/>`; continue; }
          const v = Math.floor(R() * 4);
          if (painted) orn += `<rect x="${n1(x - 0.3)}" y="${n1(y - 0.3)}" width="${n1(cw + 0.6)}" height="${n1(ch + 0.6)}" fill="url(#nsp-drw${K.hasSprite(`drw${v}`) ? v : 0})"/>`;
          else {
            s += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(cw)}" height="${n1(ch)}" fill="${shade(face, 0.05 + R() * 0.05)}"/>`;
            orn += `<path d="M${n1(x)},${n1(y + ch)} H${n1(x + cw)} V${n1(y)}" fill="none" stroke="${shade(face, -0.3)}" stroke-width=".6"/>`;
            orn += `<rect x="${n1(x + cw / 2 - 3.2)}" y="${n1(y + 2.2)}" width="6.4" height="3.6" fill="#efe4cd" stroke="${C.brassS}" stroke-width=".5"/>`;
            orn += `<circle cx="${n1(x + cw / 2)}" cy="${n1(y + ch * 0.62)}" r="1.5" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".4"/>`;
          }
          // próbka przypięta do szufladki: guzik albo pętelka nici
          const col = BTN[Math.floor(R() * BTN.length)];
          if (R() < 0.55) orn += `<circle cx="${n1(x + cw - 3.4)}" cy="${n1(y + ch - 3.2)}" r="1.6" fill="${col}" stroke="${shade(col, -0.4)}" stroke-width=".35"/>`;
          else orn += `<path d="M${n1(x + 3)},${n1(y + ch - 2)} q1.6,-3.4 3.2,0" fill="none" stroke="${col}" stroke-width=".9"/>`;
        }
      }
      s += (painted ? '' : grainOv) + orn;
      return s;
    };
    // Komórka siatki w polach / px (do wysuniętych szuflad).
    const cellX = (c, w) => { const g = 2.2; const cw = (w - g * (COLS + 1)) / COLS; return [(g + c * (cw + g)) / U, (g + c * (cw + g) + cw) / U]; };
    const cellZ = (r, h) => { const g = 2.2; const ch = (h - g * (ROWS + 1)) / ROWS; return [ZT - (g + r * (ch + g) + ch), ZT - (g + r * (ch + g))]; };
    const WL = (XB - XA) * U;
    const WR = (YB - YA) * U;
    const HF = ZT - ZP;

    // ---------- ziemia: cienie szafy i rekwizytów ----------
    let g = k.cast(XA, YA, XB - XA, YB - YA, 70, 0.14);
    g += k.plantShadow(5.5, 0.5, 1.1) + k.plantShadow(0.5, 4.5, 0.6) + k.plantShadow(0.6, 5.62, 0.6) + k.plantShadow(5.2, 5.45, 0.6);
    // guziki rozsypane spod szuflady po prawej
    {
      const R = k.rng(77);
      for (let i = 0; i < 9; i++) g += k.button(P(5.1 + R() * 0.32, 3.15 + R() * 0.5), 1.8 + R() * 1.2, BTN[i % BTN.length]);
    }
    pieces.push({ ground: true, s: g });

    // ---------- szafa ----------
    let s = K.DEFS + GRAD;
    let body = k.box(XA - 0.04, YA - 0.04, XB - XA + 0.08, YB - YA + 0.08, ZP, C.walnutS, 0, { lw: 1.2, iw: 0.5, ink: C.ink, mat: 'walnut' });
    body += k.box(XA, YA, XB - XA, YB - YA, ZT - ZP, WOOD, ZP, { lw: 1.4, iw: 0.6, ink: C.ink, mat: 'walnut' });
    s += `<g filter="url(#nap-treasury-w)">${body}</g>`;
    // szufladki na obu widocznych ścianach (dwie komórki z przodu puste: z nich wysunięto szuflady-tarasy)
    s += k.onL(YB, XA, ZT, drawers(WL, HF, shade(WOOD, -0.16), 3, [[1, 1], [3, 4]]));
    s += k.onR(XB, YB, ZT, drawers(WR, HF, shade(WOOD, 0), 4, [[4, 1]]));
    s += poly(fL(YB, XA, XB, ZP, ZT), 'url(#nap-kit-ao)') + poly(fR(XB, YA, YB, ZP, ZT), 'url(#nap-kit-lit)');
    // gzyms z orzecha i słoje z guzikami na wierzchu
    s += k.slab(XA - 0.12, YA - 0.12, XB - XA + 0.24, YB - YA + 0.24, 6, C.walnutL, ZT, 0.08, { lw: 1.2, iw: 0.5, ink: C.ink, mat: 'walnut' });
    s += k.rug(XA + 0.35, YA + 1.2, 3.1, 1.2, { c: '#d9cdb4', border: C.linenS, z: ZC, along: 'x', fringe: C.linen, bw: 0.08, stripes: ['#cfc2a6', '#e3d8c2', '#cfc2a6'] });
    const jar = (x, y, r, h, seed) => {
      const R = k.rng(seed);
      const [cx, cy] = P(x, y, ZC);
      // malowany słój z guzikami (img/nsa-s-jar.webp): szerokość z promienia, spód na brzegu dna
      if (K.hasSprite?.('jar')) return k.ao(x, y, r * 50, r * 25, 0.3, ZC) + K.sprite('jar', [cx, cy + r * 22.63], r * 83 / 0.545, { flip: seed % 2 === 0 });
      const rx = r * 45.25;
      const ry = r * 22.63;
      let t = k.ao(x, y, rx * 1.1, ry * 1.1, 0.3, ZC);
      t += `<path d="M${n1(cx - rx)},${n1(cy - h)} V${n1(cy)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy)} V${n1(cy - h)} Z" fill="rgba(214,232,226,.55)"/>`;
      for (let i = 0; i < 26; i++) {
        const a = R() * 2 - 1;
        const zz = R() * h * 0.72;
        const col = BTN[Math.floor(R() * BTN.length)];
        t += `<ellipse cx="${n1(cx + a * rx * 0.8)}" cy="${n1(cy - zz + Math.sqrt(1 - a * a) * ry * 0.6)}" rx="2.4" ry="1.4" fill="${col}" stroke="${shade(col, -0.4)}" stroke-width=".3"/>`;
      }
      t += `<path d="M${n1(cx - rx)},${n1(cy - h)} V${n1(cy)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy)} V${n1(cy - h)} Z" fill="url(#nap-kit-cy)" opacity=".5"/>`;
      t += `<path d="M${n1(cx + rx * 0.45)},${n1(cy - h + 3)} V${n1(cy - 3)}" stroke="#fffdf4" stroke-width="1.6" stroke-opacity=".75"/>`;
      t += `<path d="M${n1(cx - rx)},${n1(cy - h)} V${n1(cy)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy)} V${n1(cy - h)}" fill="none"${stroke(C.ink, 0.9)}/>`;
      t += k.cyl(x, y, r * 0.84, 3, C.brass, ZC + h, { lw: 0.7 }) + k.cyl(x, y, r * 0.5, 2.5, C.brassL, ZC + h + 3, { lw: 0.6 });
      return `<g data-nsa="jar${seed}">${t}</g>`;
    };
    s += jar(1.75, 0.7, 0.34, 30, 5) + jar(2.75, 0.62, 0.3, 26, 6) + jar(3.75, 0.72, 0.36, 33, 7);
    s += k.pot(4.35, 1.8, 'succulents', 0.7, ZC, 12) + k.spool(1.6, 2.2, 0.9, C.coral, ZC) + k.spool(1.92, 2.45, 0.8, C.violet, ZC);
    // drabinka biblioteczna oparta o prawą ścianę
    {
      const ya = 1.22;
      const yb = 1.52;
      const f0 = P(5.24, ya);
      const f1 = P(5.24, yb);
      const t0 = P(XB + 0.02, ya, 100);
      const t1 = P(XB + 0.02, yb, 100);
      s += seg(f0, t0, C.walnutL, 1.7) + seg(f1, t1, C.walnut, 1.7);
      for (let t = 0.08; t < 1; t += 0.1) s += seg([f0[0] + (t0[0] - f0[0]) * t, f0[1] + (t0[1] - f0[1]) * t], [f1[0] + (t1[0] - f1[0]) * t, f1[1] + (t1[1] - f1[1]) * t], C.walnutS, 1.1);
      s += seg(P(XB + 0.03, 1.0, 104), P(XB + 0.03, 3.6, 104), C.brassS, 1.2);
    }
    pieces.push({ d: D(3, 1.9), s });

    // ---------- szuflady-tarasy wysunięte z przedniej ściany (barierka, skrzynka z kwiatami) ----------
    const terrace = (c, r, depth) => {
      const [xa, xb] = cellX(c, WL).map((v) => XA + v);
      const [za, zb] = cellZ(r, HF);
      let t = k.box(xa, YB, xb - xa, depth, zb - za, shade(WOOD, 0.08), za, { lw: 0.9, iw: 0.45, ink: C.ink, top: '#5a3a24', mat: 'walnut', matTop: false });
      // front szuflady: malowany (jak w szafie) albo wektor
      if (K.hasSprite?.('drw2')) t += k.onL(YB + depth, xa, zb, `<rect x="0" y="0" width="${n1((xb - xa) * U)}" height="${n1(zb - za)}" fill="url(#nsp-drw2)"/>`);
      else t += k.onL(YB + depth, xa, zb, `<rect x="${n1((xb - xa) * U / 2 - 3.2)}" y="2.4" width="6.4" height="3.6" fill="#efe4cd" stroke="${C.brassS}" stroke-width=".5"/><circle cx="${n1((xb - xa) * U / 2)}" cy="${n1((zb - za) * 0.62)}" r="1.5" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".4"/>`);
      // w środku: kremowy filc, skrzynka z kwiatkami i barierka z tralek
      t += poly(k.quad(xa + 0.04, YB + 0.03, xb - xa - 0.08, depth - 0.06, zb - 1), C.boucle);
      const [fx, fy] = P(xa + 0.22, YB + depth * 0.4, zb);
      t += `<path d="M${n1(fx - 7)},${n1(fy)} h12 l-1,4 h-10 Z" fill="${C.terra}" stroke="${C.line}" stroke-width=".5"/>`;
      for (let i = 0; i < 6; i++) t += `<circle cx="${n1(fx - 6 + i * 2.2)}" cy="${n1(fy - 1.4 - (i % 2) * 1.6)}" r="1.4" fill="${[C.leafL, C.blush, C.leaf, C.coral, C.leafL, C.boucleL][i]}"/>`;
      let rail = '';
      for (let x = xa + 0.05; x < xb - 0.02; x += 0.09) rail += `M${k.pts([P(x, YB + depth - 0.02, zb)])}L${k.pts([P(x, YB + depth - 0.02, zb + 7)])}`;
      t += `<path d="${rail}" stroke="${C.walnutS}" stroke-width=".8"/>` + seg(P(xa, YB + depth - 0.02, zb + 7), P(xb, YB + depth - 0.02, zb + 7), C.walnutL, 1.3);
      return t;
    };
    pieces.push({ d: D(1.9, 4.05), s: terrace(1, 1, 0.42) });
    pieces.push({ d: D(4.1, 4.05), s: terrace(4, 3, 0.36) });
    // szuflada po prawej wysunięta odrobinę: z niej sypią się guziki
    {
      const [ya, yb] = cellX(1, WR).map((v) => YB - v).sort((a, b) => a - b);
      const [za, zb] = cellZ(4, HF);
      let t = k.box(XB, ya, 0.22, yb - ya, zb - za, shade(WOOD, 0.1), za, { lw: 0.9, iw: 0.4, ink: C.ink, top: '#5a3a24', mat: 'walnut', matTop: false });
      const R = k.rng(4);
      for (let i = 0; i < 7; i++) t += k.button(P(XB + 0.1 + R() * 0.1, ya + 0.08 + R() * (yb - ya - 0.16), zb + 1), 1.7 + R(), BTN[(i + 3) % BTN.length]);
      t += k.button(P(XB + 0.26, (ya + yb) / 2, zb - 6), 2.2, C.coral) + k.button(P(XB + 0.3, (ya + yb) / 2 + 0.12, zb - 14), 2, C.violet);
      pieces.push({ d: D(XB + 0.1, (ya + yb) / 2), s: t });
    }

    // ---------- stojak ze szpulkami nici (tylny narożnik po prawej) ----------
    {
      const T = ['#e6d8bf', '#b7c2a2', '#e9c4b8', '#7d5c7a', '#6b7480', '#d1a031', '#c3549d', '#a9b496', '#f48270', '#efe6d6', '#8c7a9a', '#4a4f6a', '#c98f8f', '#7f549e', '#d9a9a0'];
      let t = k.box(5.06, 0.3, 0.88, 0.1, 66, C.walnut, 0, { lw: 1, iw: 0.45, ink: C.ink, mat: 'walnut' });
      t += k.box(5.0, 0.22, 1.0, 0.36, 3, C.walnutS, 0, { lw: 0.7 });
      [10, 30, 50].forEach((z, row) => {
        t += k.box(5.06, 0.4, 0.88, 0.2, 2, C.walnutL, z, { lw: 0.6, iw: 0.3 });
        for (let i = 0; i < 5; i++) t += k.spool(5.16 + i * 0.17, 0.5, 0.62, T[row * 5 + i], z + 2);
      });
      t += k.cyl(5.5, 0.32, 0.04, 6, C.brass, 66, { lw: 0.4 });
      pieces.push({ d: D(5.5, 0.45), s: spr('rack', [142.1, 19.8, 42.2, 85.5]) || t });
    }
    // ---------- poduszka na szpilki (malinowa, z mosiężną podstawką) ----------
    {
      const [cx, cy] = P(0.5, 4.5);
      let t = k.ao(0.5, 4.5, 16, 7, 0.3) + k.cyl(0.5, 4.5, 0.3, 4, C.brass, 0, { lw: 0.8, mat: 'brass' });
      const ball = `M${n1(cx - 13)},${n1(cy - 6)} C${n1(cx - 14)},${n1(cy - 24)} ${n1(cx + 14)},${n1(cy - 24)} ${n1(cx + 13)},${n1(cy - 6)} C${n1(cx + 8)},${n1(cy - 1)} ${n1(cx - 8)},${n1(cy - 1)} ${n1(cx - 13)},${n1(cy - 6)} Z`;
      t += `<path d="${ball}" fill="${C.rasp}"/>${k.matPath(ball, 'linen')}<path d="${ball}" fill="url(#nap-kit-cy)"/>`;
      for (const dx of [-7, 0, 7]) t += `<path d="M${n1(cx + dx * 0.4)},${n1(cy - 20)} Q${n1(cx + dx * 1.5)},${n1(cy - 12)} ${n1(cx + dx)},${n1(cy - 3)}" fill="none" stroke="${shade(C.rasp, -0.35)}" stroke-width=".7"/>`;
      t += `<path d="${ball}" fill="none"${stroke(C.ink, 1)}/>`;
      for (const [dx, dy, h, col] of [[-6, -16, 9, C.coral], [-1, -19, 10, '#efe6d6'], [5, -17, 8, C.violet], [9, -12, 7, C.coral], [-10, -11, 7, '#d1a031'], [2, -12, 9, '#7f549e']]) t += k.pin([cx + dx, cy + dy], h, col, 0.55);
      pieces.push({ d: D(0.5, 4.5), s: spr('pin', [-141.4, 45.8, 26.8, 33], k.ao(0.5, 4.5, 16, 7, 0.3)) || t });
    }

    // ---------- dziedziniec: tacki do segregowania guzików, waga, kosz, skrzynka szpulek, stolik z kartoteką ----------
    const tray = (x, y, w, d, z, seed) => {
      const R = k.rng(seed);
      let t = k.box(x, y, w, d, 4, C.walnutL, z, { lw: 0.8, iw: 0.4, ink: C.ink, top: '#5a3a24', mat: 'walnut', matTop: false });
      t += poly(k.quad(x + 0.04, y + 0.04, w - 0.08, d - 0.08, z + 3.4), C.boucle);
      const n = Math.max(2, Math.round(w / 0.2));
      for (let i = 0; i < n; i++) {
        const col = BTN[(Math.floor(R() * 4) + i * 3) % BTN.length];
        for (let j = 0; j < 2; j++) t += k.button(P(x + 0.1 + (i * (w - 0.2)) / Math.max(1, n - 1), y + 0.1 + j * (d - 0.2), z + 3.6), 1.9, col);
      }
      return t;
    };
    // przy pętli noszących z lewej: dwie tacki na niskich nóżkach przed szafą
    {
      let t = '';
      for (const xa of [1.42, 2.06]) {
        t += k.ao(xa + 0.28, 4.22, 18, 6, 0.26);
        for (const [dx, dy] of [[0.05, 0.05], [0.5, 0.05], [0.05, 0.3], [0.5, 0.3]]) t += seg(P(xa + dx, 4.05 + dy, 8), P(xa + dx, 4.05 + dy), C.walnutS, 1.2);
        t += tray(xa, 4.05, 0.56, 0.36, 8, 30 + xa * 10);
      }
      pieces.push({ d: D(2.0, 4.2), s: t });
    }
    // przy pętli z prawej: tacka na stołku
    {
      let t = k.ao(5.1, 2.7, 16, 6, 0.26);
      for (const [dx, dy] of [[0.05, 0.05], [0.42, 0.05], [0.05, 0.4], [0.42, 0.4]]) t += seg(P(4.86 + dx, 2.47 + dy, 12), P(4.86 + dx, 2.47 + dy), C.walnutS, 1.2);
      t += tray(4.86, 2.47, 0.47, 0.45, 12, 44);
      pieces.push({ d: D(5.1, 2.7), s: t });
    }
    // mosiężna waga z guzikami na szalkach; belka z szalkami kołysze się (turn), gdy ktoś waży. data-np-prop="scale":
    // gdy skrzat ze stanowiska scale waży, lalka chowa tę belkę i rysuje ją sama (oś B = [21,76; −27,64] px od stóp)
    {
      const [gx, gy] = [3.74, 4.28];
      const [bx, by] = P(gx, gy);
      let t = k.ao(gx, gy, 14, 5, 0.3) + k.cyl(gx, gy, 0.22, 3, C.walnut, 0, { lw: 0.7 }) + k.cyl(gx, gy, 0.12, 2, C.brass, 3, { lw: 0.5 });
      t += `<path d="M${n1(bx)},${n1(by - 5)} V${n1(by - 26)}" stroke="${C.brassS}" stroke-width="2.2"/><path d="M${n1(bx + 0.5)},${n1(by - 5)} V${n1(by - 25)}" stroke="${C.brassL}" stroke-width=".6"/>`;
      const pan = (dx) => `<path d="M${dx},0 L${dx - 4},12 M${dx},0 L${dx + 4},12" stroke="${C.brassS}" stroke-width=".5"/>`
        + `<path d="M${dx - 6},12 Q${dx},16.5 ${dx + 6},12 Z" fill="url(#nap-kit-brass)" stroke="${C.brassD}" stroke-width=".5"/>`
        + `<ellipse cx="${dx}" cy="12" rx="6" ry="1.6" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".4"/>`
        + `<circle cx="${dx - 1.8}" cy="10.8" r="1.6" fill="${dx < 0 ? C.coral : C.violet}"/><circle cx="${dx + 1.6}" cy="11" r="1.5" fill="${dx < 0 ? '#e6d8bf' : C.rasp}"/>`;
      t += `<g transform="translate(${n1(bx)},${n1(by - 27)})"><g class="turn" data-np-prop="scale"><path d="M-12,0 H12" stroke="${C.brassS}" stroke-width="1.8" stroke-linecap="round"/><circle r="1.8" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".5"/>${pan(-11)}${pan(11)}</g></g>`;
      pieces.push({ d: D(gx, gy), s: t });
    }
    // wiklinowy kosz z kłębkami (z prawej, z przodu) i skrzynka szpulek przy szafie
    {
      let t = k.basket(5.2, 5.45, 0.26, 11);
      for (const [dx, dy, c] of [[-0.08, -0.06, C.sage], [0.08, -0.04, C.blush], [0, 0.08, C.mauve]]) t += ell(P(5.2 + dx, 5.45 + dy, 13), 5.2, 4.4, c, stroke(shade(c, -0.35), 0.5));
      pieces.push({ d: D(5.2, 5.45), s: spr('bask', [-19.75, 151.4, 23.5, 24.9], k.ao(5.2, 5.45, 13, 5.7, 0.28)) || t });
      let b = k.box(4.76, 3.98, 0.42, 0.32, 9, C.card, 0, { lw: 0.8, iw: 0.4, ink: C.ink, top: '#8c6a42', mat: 'card' });
      for (let i = 0; i < 3; i++) b += k.spool(4.86 + i * 0.12, 4.12, 0.55, [C.coral, '#e6d8bf', C.violet][i], 9);
      pieces.push({ d: D(4.95, 4.15), s: spr('sbox', [14.95, 125.2, 23.2, 26.5]) || b });
    }
    {
      // stolik z kartoteką: pudełko kart z przekładkami (rekordy) i ołówek
      let t = k.table(4.3, 5.8, 0.2, 14);
      t += k.box(4.2, 5.72, 0.22, 0.16, 6, C.enamel, 14, { lw: 0.6, iw: 0.3, top: '#d8ccb4' });
      for (let i = 0; i < 4; i++) t += seg(P(4.23 + i * 0.05, 5.73, 21), P(4.23 + i * 0.05, 5.87, 21), [C.coral, C.paper, C.violet, C.paper][i], 0.9);
      t += seg(P(4.34, 5.86, 14.5), P(4.46, 5.74, 14.5), '#d1a031', 1.2);
      pieces.push({ d: D(4.3, 5.8), s: t });
    }
    // dwa wielkie drewniane guziki oparte o siebie (lewy przód) — tak skrzaty noszą guziki do segregowania
    {
      let t = '';
      for (const [x, y, col, r] of [[0.42, 5.55, C.walnut, 9.5], [0.7, 5.72, '#b9874f', 8.5]]) {
        const disc = `<circle cx="0" cy="${-r}" r="${r}" fill="${col}" stroke="${C.ink}" stroke-width=".8"/><circle cx="0" cy="${-r}" r="${n1(r * 0.72)}" fill="none" stroke="${shade(col, -0.3)}" stroke-width=".6"/>`
          + [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].map(([dx, dy]) => `<circle cx="${n1(dx * r)}" cy="${n1(-r + dy * r)}" r="${n1(r * 0.1)}" fill="${shade(col, -0.5)}"/>`).join('');
        t += k.ao(x, y, r * 1.2, r * 0.42, 0.28) + k.onL(y, x - r / U / 2, 0, `<g transform="translate(${n1(r / 2)},0) rotate(-6)">${disc}</g>`);
      }
      pieces.push({ d: D(0.6, 5.65), s: t });
    }
    return pieces;
  }

  (window.Places = window.Places || {}).treasury = {
    name: 'Pasmanteria',
    sub: 'bazy danych',
    plot: [6, 6],
    ground: [{ rect: [0, 3, 6, 3], type: 'paved' }, { rect: [5, 0, 1, 3], type: 'dirt' }],
    block: [[1, 0, 4, 4], [0, 4, 1, 1], [5, 0, 1, 1]],
    door: [3, 5],
    // dwóch nosi guziki między tackami, trzeci waży je na wadze; trzeci zaczyna od przodu pętli (przy tacce)
    spots: [
      // role (CONTRACT §4.3): carrier to postój nosiciela na końcu pętli, scale to ważący przy wadze
      { x: 1.5, y: 4.74, face: 1, act: 'treasury', role: 'carrier', loop: [[1.5, 4.74], [2.55, 4.88]] },
      { x: 3.42, y: 4.64, face: 1, act: 'treasury', role: 'scale' },
      { x: 5.62, y: 3.15, face: -1, act: 'treasury', role: 'carrier', loop: [[5.62, 3.15], [5.6, 1.4]] },
    ],
    sign: [3.0, 1.9, 150],
    draw,
  };
})();
