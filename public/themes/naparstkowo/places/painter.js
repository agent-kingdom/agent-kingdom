'use strict';
// Naparstkowo: Pracownia (miejsce „painter”, grafika i UI). Wielkie otwarte pudełko akwarel z dwunastoma kostkami
// farb i podniesionym wieczkiem z mieszalnikami, szklany słój z wodą do płukania pełen pędzli i ołówków, sztalugi
// z moodboardem, szkicem wnętrza i makietą interfejsu. Nad dziedzińcem unosi się koralowy szkic fotela, rysowany
// w powietrzu ołówkiem-różdżką (świeci mocniej, gdy ktoś rysuje).
(() => {
  const K = window.NapKit;
  const { C } = K;
  const TIN = '#5a5156'; // emalia pudełka: ciepła śliwkowa szarość
  const PANS = ['#f48270', '#c3549d', '#7f549e', '#593c78', '#d1a031', '#a9b496', '#6b84a3', '#7a5235', '#b35a32', '#efe6d6', '#d9a9a0', '#7c8a45'];
  const GRAD = `<defs>${K.wash('nap-painter-w', 53, { gran: 0.12 })}`
    + '<radialGradient id="nap-painter-halo"><stop offset="0" stop-color="#fff8f0" stop-opacity=".62"/><stop offset=".55" stop-color="#ffe2d6" stop-opacity=".3"/><stop offset="1" stop-color="#ffc3b2" stop-opacity="0"/></radialGradient></defs>';
  // Stanowiska: sztaluga obok, nieco z tyłu, obraz zwrócony do rysującego.
  const SPOTS = [
    { x: 1.65, y: 5.35, face: 1, act: 'painter', art: 'mood' },
    { x: 3.15, y: 4.35, face: 1, act: 'painter', art: 'room' },
    { x: 5.2, y: 3.35, face: -1, act: 'painter', art: 'ui' },
  ];

  function draw(x0, y0, A) {
    const k = K.kit(x0, y0, A);
    const { P, D, n1, shade, poly, seg, ell, stroke } = k;
    const pieces = [];
    // malowany przedmiot zamiast wektora (places/kit.js, blok nap-sceneria-b); bez pliku zostaje wektor
    const spr = (id, vec, top = '') => (K.nsbSwap ? K.nsbSwap(id, A, x0, y0, vec, top) : vec + top);

    // ---------- ziemia: plamy rozlanej farby, cienie ----------
    {
      let g = k.cast(0.15, 0.6, 2.7, 2.15, 30, 0.16) + k.castC(4.0, 1.25, 0.8, 70, 0.12);
      const R = k.rng(61);
      for (const [x, y, c, r] of [[2.4, 4.6, '#f48270', 9], [4.2, 4.9, '#7f549e', 7], [1.2, 4.1, '#a9b496', 8], [3.9, 2.9, '#c3549d', 6], [2.0, 3.7, '#6b84a3', 5]]) {
        const p = P(x, y);
        g += ell(p, r * 1.6, r * 0.7, c, ' opacity=".16"') + ell([p[0] + r * 0.5, p[1] + 0.5], r * 0.7, r * 0.3, c, ' opacity=".22"');
        for (let i = 0; i < 3; i++) g += ell([p[0] + (R() - 0.5) * r * 4, p[1] + (R() - 0.5) * r], 1.2, 0.6, c, ' opacity=".35"');
      }
      g += k.plantShadow(0.5, 3.45, 0.7) + k.plantShadow(0.52, 5.42, 0.8) + k.plantShadow(5.4, 5.5, 0.7);
      pieces.push({ ground: true, s: g });
    }

    // ---------- otwarte pudełko akwarel ----------
    {
      let s = K.DEFS + GRAD;
      const XA = 0.15;
      const XB = 2.85;
      const YA = 0.6;
      const YB = 2.75;
      const H = 20;
      // wieczko podniesione z tyłu: zewnętrze emaliowane (widać brzeg), wnętrze białe z mieszalnikami i plamami farby
      const LH = 74;
      const lid = `<rect x="0" y="0" width="${n1((XB - XA) * k.U)}" height="${LH}" rx="4" fill="#fbf8f1" stroke="${C.ink}" stroke-width="1.2"/>`
        + [0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<ellipse cx="${n1(14 + c * 23)}" cy="${n1(14 + r * 22)}" rx="9" ry="7" fill="#efe9de" stroke="#d8cfc0" stroke-width=".7"/>`).join('')).join('')
        + `<ellipse cx="22" cy="20" rx="8" ry="5" fill="#f48270" fill-opacity=".42"/><ellipse cx="60" cy="38" rx="9" ry="6" fill="#7f549e" fill-opacity=".34"/><ellipse cx="40" cy="58" rx="10" ry="5" fill="#a9b496" fill-opacity=".4"/><ellipse cx="77" cy="16" rx="7" ry="5" fill="#c3549d" fill-opacity=".3"/>`
        + `<path d="M8,64 Q30,54 52,66 T92,60" fill="none" stroke="#6b84a3" stroke-width="2.4" stroke-opacity=".25"/>`;
      s += poly([P(XA - 0.04, YA - 0.08, H), P(XB + 0.04, YA - 0.08, H), P(XB + 0.04, YA - 0.2, H + LH), P(XA - 0.04, YA - 0.2, H + LH)], shade(TIN, -0.1), stroke(C.ink, 1.2));
      s += k.onL(YA - 0.06, XA, H + LH, `<g transform="skewY(0)">${lid}</g>`);
      // korpus pudełka i biała wkładka z kostkami farb
      const tin = k.slab(XA, YA, XB - XA, YB - YA, H, TIN, 0, 0.12, { lw: 1.3, iw: 0.5, ink: C.ink, top: '#f8f4ec' });
      s += `<g filter="url(#nap-painter-w)">${tin}</g>`;
      PANS.forEach((col, i) => {
        const r = Math.floor(i / 6);
        const c = i % 6;
        const x = XA + 0.16 + c * 0.42;
        const y = YA + 0.25 + r * 0.82;
        s += poly(k.quad(x, y, 0.36, 0.66, H), '#e7e0d4', stroke('#cfc5b5', 0.5));
        s += poly(k.quad(x + 0.04, y + 0.05, 0.28, 0.56, H + 0.3), col);
        s += ell(P(x + 0.2, y + 0.24, H + 0.5), 4, 2, 'rgba(255,255,255,.28)');
      });
      // pędzel oparty o brzeg pudełka
      s += seg(P(1.2, YB - 0.05, H + 2), P(2.4, YB - 0.4, H + 4), C.walnutL, 2) + seg(P(1.2, YB - 0.05, H + 2), P(1.05, YB + 0.02, H + 1.5), '#c3549d', 2.6);
      pieces.push({ d: D(1.5, 1.6), s: spr('painter-box', s) });
    }

    // ---------- szklany słój z wodą do płukania, pełen pędzli i ołówków ----------
    {
      const [gx, gy] = [4.0, 1.25];
      const r = 0.78;
      const h = 78;
      const [cx, cy] = P(gx, gy);
      const rx = r * 45.25;
      const ry = r * 22.63;
      let s = k.ao(gx, gy, rx * 1.05, ry * 1.05, 0.28);
      // pędzle i ołówki za szkłem (wystają nad słój, w lewo i do tyłu)
      const sticks = [[-24, 132, -10, C.walnutL, '#7f549e'], [-12, 146, -5, '#d1a031', C.rose], [-2, 126, -2, C.paper, '#f48270'], [8, 138, 4, C.walnut, C.slate], [16, 118, 8, '#7a5235', '#a9b496'], [-18, 112, -14, '#d1a031', C.rose], [4, 104, 1, C.enamel, '#593c78']];
      let back = '';
      for (const [dx, top, lean, col, tip] of sticks) {
        const a = [cx + dx * 0.7, cy - 20];
        const b = [cx + dx + lean, cy - top];
        back += `<path d="M${n1(a[0])},${n1(a[1])} L${n1(b[0])},${n1(b[1])}" stroke="${C.ink}" stroke-width="3.4" stroke-linecap="round"/><path d="M${n1(a[0])},${n1(a[1])} L${n1(b[0])},${n1(b[1])}" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`;
        back += `<path d="M${n1(b[0])},${n1(b[1])} l${n1(lean * 0.06)},-5" stroke="${tip}" stroke-width="2.8" stroke-linecap="round"/>`;
        back += `<path d="M${n1(a[0] + (b[0] - a[0]) * 0.55)},${n1(a[1] + (b[1] - a[1]) * 0.55)} l${n1((b[0] - a[0]) * 0.06)},${n1((b[1] - a[1]) * 0.06)}" stroke="${C.brass}" stroke-width="2.8"/>`;
      }
      s += back;
      // szkło i woda (blady fiolet), odbicia światła
      const side = `M${n1(cx - rx)},${n1(cy - h)} V${n1(cy)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy)} V${n1(cy - h)} Z`;
      s += `<path d="${side}" fill="rgba(226,236,232,.35)"/>`;
      const wl = h * 0.58;
      s += `<path d="M${n1(cx - rx)},${n1(cy - wl)} V${n1(cy)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy)} V${n1(cy - wl)} A${n1(rx)},${n1(ry)} 0 0 1 ${n1(cx - rx)},${n1(cy - wl)} Z" fill="rgba(178,152,206,.45)"/>`;
      s += ell([cx, cy - wl], rx, ry, 'rgba(206,188,226,.6)', stroke('rgba(255,255,255,.6)', 0.6));
      s += ell([cx - rx * 0.3, cy - wl * 0.45], rx * 0.3, ry * 0.5, '#c3549d', ' opacity=".16"') + ell([cx + rx * 0.25, cy - wl * 0.25], rx * 0.25, ry * 0.4, '#f48270', ' opacity=".14"');
      s += `<path d="${side}" fill="url(#nap-kit-cy)" fill-opacity=".45"/>`;
      s += `<path d="M${n1(cx + rx * 0.5)},${n1(cy - h + 6)} V${n1(cy - 4)}" stroke="#fffdf6" stroke-width="2.4" stroke-opacity=".6"/><path d="M${n1(cx - rx * 0.7)},${n1(cy - h + 10)} V${n1(cy - 10)}" stroke="#fffdf6" stroke-width="1" stroke-opacity=".4"/>`;
      s += `<path d="M${n1(cx - rx)},${n1(cy - h)} V${n1(cy)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(cx + rx)},${n1(cy)} V${n1(cy - h)}" fill="none"${stroke(C.ink, 1.3)}/>`;
      s += ell([cx, cy - h], rx, ry, 'none', stroke(C.ink, 1)) + ell([cx, cy - h], rx * 0.92, ry * 0.92, 'none', stroke('rgba(255,255,255,.7)', 1.2));
      pieces.push({ d: D(gx, gy), s: spr('painter-jar', s) });
    }

    // ---------- koralowy szkic fotela w powietrzu (świeci mocniej, gdy ktoś rysuje) ----------
    {
      const [hx, hy] = P(3.1, 2.75, 76);
      const L = '#f48270';
      const chair = 'M-15,6 C-17,-2 -16,-12 -10,-15 C-4,-18 4,-18 10,-15 C16,-12 17,-2 15,6 '
        + 'M-15,6 C-19,6 -21,1 -19,-4 C-18,-7 -14,-7 -13,-4 M15,6 C19,6 21,1 19,-4 C18,-7 14,-7 13,-4 '
        + 'M-13,-4 C-8,-1 8,-1 13,-4 M-17,4 C-6,9 6,9 17,4 M-18,6 L-18,10 C-6,14 6,14 18,10 L18,6 '
        + 'M-14,12 L-15,18 M14,12 L15,18 M-4,14 L-4,19 M5,14 L5,19';
      let s = `<g class="glow"><ellipse cx="${n1(hx)}" cy="${n1(hy)}" rx="46" ry="40" fill="url(#nap-painter-halo)"/>`;
      s += `<g transform="translate(${n1(hx)},${n1(hy)}) scale(1.35)"><path d="${chair}" fill="none" stroke="#fff3ea" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".55"/><path d="${chair}" fill="none" stroke="${L}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`;
      for (const [x, y, r] of [[-22, -12, 1], [20, -16, 0.8], [24, 2, 1.1], [-25, 6, 0.9], [-8, -22, 0.8], [10, -24, 1], [0, 22, 0.8], [-18, 18, 0.7], [27, -6, 0.6]]) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd2c2"/>`;
      // smuga od ołówka rysującego (zawija się ku stanowisku)
      s += '<path d="M14,19 C20,26 30,28 34,36" fill="none" stroke="#f48270" stroke-width=".8" stroke-dasharray="2 2" stroke-opacity=".7"/></g></g>';
      pieces.push({ d: D(3.1, 2.75), s });
    }

    // ---------- sztalugi z tablicami (moodboard, szkic wnętrza, makieta interfejsu) ----------
    const board = (art) => {
      const W = 26;
      const H = 22;
      let b = `<rect x="-1.5" y="-1.5" width="${W + 3}" height="${H + 3}" rx="1" fill="${C.walnut}"/><rect x="0" y="0" width="${W}" height="${H}" fill="${C.paper}" stroke="${C.line}" stroke-width=".5"/>`;
      if (art === 'mood') {
        b += `<rect x="2" y="2" width="6" height="7" fill="#f48270"/><rect x="9" y="3" width="6" height="6" fill="#7f549e"/><rect x="2" y="11" width="6" height="6" fill="#a9b496"/><rect x="9" y="11" width="6" height="7" fill="#e6d8bf" stroke="#cdb998" stroke-width=".4"/>`;
        b += '<path d="M3.2,2.6 l3.6,0 M10,3.6 l3.6,0" stroke="#fffaf0" stroke-width=".4"/>';
        b += `<path d="M17,15 C16,10 18,7 21,7 C24,7 25,10 24,15 M16.5,15 H24.6 M17,15 v3 M24,15 v3 M16.8,11 h-1 v4 M24.4,11 h1 v4" fill="none" stroke="${C.line}" stroke-width=".6"/>`;
        for (const [x, y] of [[5, 2], [12, 3], [5, 11], [12, 11]]) b += `<circle cx="${x}" cy="${y}" r=".9" fill="${C.coral}"/>`;
      } else if (art === 'room') {
        b += `<path d="M2,18 L24,18 M2,18 L6,6 L20,6 L24,18" fill="none" stroke="${C.line}" stroke-width=".55"/><path d="M13,0 V5" stroke="${C.line}" stroke-width=".5"/><path d="M10,8 Q13,4 16,8 Z" fill="#f48270" stroke="${C.line}" stroke-width=".5"/>`;
        b += `<path d="M8,17 C7,13 9,11 12,11 C15,11 17,13 16,17 Z" fill="#7f549e" fill-opacity=".55"/><path d="M8,17 C7,13 9,11 12,11 C15,11 17,13 16,17 M7.4,17 h9.2" fill="none" stroke="${C.line}" stroke-width=".55"/>`;
        b += '<path d="M17,16 h5 v-4 h-5 Z" fill="none" stroke="#6b4a33" stroke-width=".5"/><path d="M2,20 h22" stroke="#a9b496" stroke-width="2.2" stroke-opacity=".5"/>';
      } else {
        b += `<rect x="2" y="2" width="22" height="4" rx="1.6" fill="#593c78"/><rect x="2" y="8" width="10" height="9" rx="1.6" fill="#f6efe2" stroke="#cdb998" stroke-width=".5"/><rect x="14" y="8" width="10" height="9" rx="1.6" fill="#7f549e"/>`;
        b += '<rect x="4" y="10" width="6" height="1.2" rx=".6" fill="#cdb998"/><rect x="4" y="12.6" width="4" height="1.2" rx=".6" fill="#cdb998"/><rect x="16" y="10" width="6" height="1.2" rx=".6" fill="#efe6d6"/>';
        b += '<rect x="3" y="18.6" width="8" height="2.2" rx="1.1" fill="#f48270"/><rect x="13" y="18.6" width="8" height="2.2" rx="1.1" fill="none" stroke="#c3549d" stroke-width=".6"/>';
      }
      return b;
    };
    const easel = (gx, gy, art, face) => {
      let s = k.ao(gx, gy, 14, 5, 0.28);
      const [x, y] = P(gx, gy);
      // trójnóg z orzecha
      s += seg([x - 8, y + 2], [x - 1, y - 43], C.walnut, 1.7) + seg([x + 7, y + 2], [x + 1, y - 43], C.walnutL, 1.7) + seg([x + 1, y + 4], [x, y - 30], C.walnutS, 1.4);
      s += seg([x - 6, y - 12], [x + 6, y - 12], C.walnutS, 1.6);
      // tablica zwrócona do rysującego: w płaszczyźnie y (dla patrzących w prawo) albo x (dla patrzących w lewo)
      s += face > 0 ? k.onL(gy + 0.05, gx - 0.36, 42, board(art)) : k.onR(gx + 0.05, gy + 0.36, 42, board(art));
      // paleta i kubek z ołówkami u stóp
      s += k.onT(gx + 0.12, gy + 0.05, 0.6, `<path d="M0,0 C6,-3 14,-1 14,4 C14,9 6,10 3,8 C1,7 2,5 0,5 C-2,5 -2,1 0,0 Z" fill="${C.walnutL}" stroke="${C.line}" stroke-width=".45"/><circle cx="5" cy="1.4" r="1.2" fill="#f48270"/><circle cx="9" cy="2" r="1.2" fill="#7f549e"/><circle cx="10.4" cy="5.4" r="1.2" fill="#a9b496"/><circle cx="6" cy="6" r="1.1" fill="#d1a031"/>`);
      const cp = [gx - 0.22, gy + 0.14];
      s += k.cyl(cp[0], cp[1], 0.07, 7, C.terra, 0, { lw: 0.5 });
      const [px, py] = P(cp[0], cp[1], 7);
      for (const [dx, h, c] of [[-1.4, 7, '#d1a031'], [0.4, 9, C.coral], [1.6, 6, C.sage]]) s += seg([px + dx, py], [px + dx * 1.6, py - h], c, 1.1);
      return s;
    };
    SPOTS.forEach((sp, i) => {
      const ex = sp.face > 0 ? sp.x + 0.32 : sp.x - 0.36;
      const ey = sp.face > 0 ? sp.y - 0.36 : sp.y + 0.32;
      pieces.push({ d: D(ex, ey), s: spr(`painter-ea${i + 1}`, easel(ex, ey, sp.art, sp.face)) });
    });

    // ---------- pozostałe pola: stos szkicowników, rolka papieru i kubek, tubka farby (w przednim rogu tylko niskie) ----------
    pieces.push({ d: D(0.5, 3.45), s: spr('painter-books', k.ao(0.5, 3.45, 16, 6, 0.28) + k.books(0.22, 3.2, 0.56, 0.46, [[C.kraft, 5], [C.paper, 4], [C.slate, 5], [C.blush, 4], [C.sage, 5], [C.paper, 3]], 0, { jitter: 0.06 })) });
    {
      // rolka papieru leżąca wzdłuż y i kubek z ołówkami
      let t = k.ao(0.52, 5.42, 20, 7, 0.26);
      const a = P(0.45, 5.05, 7);
      const b = P(0.45, 5.8, 7);
      t += `<path d="M${n1(a[0])},${n1(a[1])} L${n1(b[0])},${n1(b[1])}" stroke="${C.ink}" stroke-width="15" stroke-linecap="butt"/><path d="M${n1(a[0])},${n1(a[1])} L${n1(b[0])},${n1(b[1])}" stroke="${C.paper}" stroke-width="13"/><path d="M${n1(a[0])},${n1(a[1] - 3.5)} L${n1(b[0])},${n1(b[1] - 3.5)}" stroke="#fffdf8" stroke-width="2.4"/>`;
      t += k.onL(5.8, 0.45 - 0.2, 14, `<circle cx="7" cy="7" r="6.6" fill="${C.paperS}" stroke="${C.ink}" stroke-width=".8"/><circle cx="7" cy="7" r="2.2" fill="${C.kraft}" stroke="${C.line}" stroke-width=".5"/><path d="M7,7 m-4.2,0 a4.2,4.2 0 1 0 8.4,0" fill="none" stroke="#e3d8c3" stroke-width=".6"/>`);
      t += k.cyl(0.85, 5.62, 0.1, 11, C.brass, 0, { lw: 0.6, top: '#3a2e2a' });
      const [px, py] = P(0.85, 5.62, 11);
      for (const [dx, h, c] of [[-2, 12, '#d1a031'], [0, 16, '#7f549e'], [2, 10, C.coral]]) t += seg([px + dx, py], [px + dx * 1.5, py - h], c, 1.4);
      pieces.push({ d: D(0.52, 5.42), s: spr('painter-roll', t) });
    }
    {
      // wielka tubka farby z pustą etykietą
      let t = k.ao(5.4, 5.5, 18, 6, 0.26);
      const [cx, cy] = P(5.4, 5.5, 4);
      t += `<path d="M${n1(cx - 16)},${n1(cy - 2)} L${n1(cx + 6)},${n1(cy - 6)} L${n1(cx + 10)},${n1(cy - 3)} L${n1(cx + 10)},${n1(cy + 2)} L${n1(cx + 6)},${n1(cy + 4)} L${n1(cx - 16)},${n1(cy + 3)} Z" fill="#e8e3da" stroke="${C.ink}" stroke-width=".8"/>`;
      t += `<path d="M${n1(cx - 10)},${n1(cy - 2.6)} L${n1(cx + 2)},${n1(cy - 4.8)} L${n1(cx + 2)},${n1(cy + 2.4)} L${n1(cx - 10)},${n1(cy + 2.2)} Z" fill="${C.paper}" stroke="${C.line2}" stroke-width=".4"/><path d="M${n1(cx - 16)},${n1(cy - 2)} L${n1(cx - 19)},${n1(cy - 1)} L${n1(cx - 19)},${n1(cy + 2.4)} L${n1(cx - 16)},${n1(cy + 3)} Z" fill="#c3549d"/>`;
      t += `<path d="M${n1(cx + 10)},${n1(cy - 3)} l4,0 l0,5 l-4,0" fill="${C.brass}" stroke="${C.brassD}" stroke-width=".5"/><path d="M${n1(cx - 21)},${n1(cy)} q-3,2 -6,1" fill="none" stroke="#c3549d" stroke-width="2.2" stroke-linecap="round"/>`;
      pieces.push({ d: D(5.4, 5.5), s: spr('painter-tube', t) });
    }
    return pieces;
  }

  (window.Places = window.Places || {}).painter = {
    name: 'Pracownia',
    sub: 'grafika i UI',
    plot: [6, 6],
    // kolejność ma znaczenie: silnik maluje prostokąty po kolei (ostatni wygrywa), więc najpierw całe podwórze, potem posadzka
    ground: [{ rect: [0, 0, 6, 6], type: 'dirt' }, { rect: [0, 2, 3, 2], type: 'paved' }],
    block: [[0, 0, 3, 3], [3, 0, 2, 3], [0, 3, 1, 1], [3, 3, 2, 1], [1, 4, 1, 1], [0, 5, 1, 1], [5, 5, 1, 1]],
    door: [5, 0],
    spots: SPOTS.map(({ x, y, face, act }) => ({ x, y, face, act })),
    sign: [1.6, 1.4, 128],
    draw,
  };
})();
