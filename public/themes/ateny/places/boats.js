'use strict';
// Ateny: Przystań gońców (sieć i przeglądarka) — hangar okrętowy (neosoikos, jak w Zei) w dwóch przęsłach
// z kamiennymi pochylniami do wody, sieci z korkowymi pływakami, maszt i reja na kozłach, pomost z desek na palach
// z trzema łodziami gońców i ogniem sygnałowym na kamiennym słupie. Z pomostu wypływa się na morze.
// Geometria 1:1 z antyk/places/boats.js (CONTRACT §4); rysunek na zestawie window.AtKit (places/kit.js), łodzie
// z ships.js (A.boatBack / A.boatFront: ta sama łódź przy pomoście i w rejsie). Biblia stylu: .ai/ateny/BIBLIA.md
// §2.10 i §4.5. Bez zestawu (albo bez potrzebnych funkcji) plik niczego nie rejestruje i zostaje moduł Antyku.
(() => {
  const AK = window.AtKit;
  const NEED = ['plot', 'wall', 'doric', 'roof', 'slabs', 'amphora'];
  if (!AK || NEED.some((k) => typeof AK[k] !== 'function') || !window.Art) return;
  const { C } = AK;
  const ART = window.Art;
  const { n1, shade } = ART;
  const ANTYK = (window.Places || {}).boats; // zapas: gdyby rysunek Aten rzucił wyjątkiem, rysuje Antyk
  const WL = -8; // poziom wody pod pomostem (px)
  // Przycumowane łodzie stoją od południa pomostu (przed nim, zawsze widoczne), dziobem ku otwartemu morzu,
  // tak samo jak łodzie w rejsie. Wsiada się z północnej krawędzi pomostu i stamtąd wypływa.
  const BOATS = [[6.15, 4.5], [7.6, 4.5], [9.05, 4.5]];
  const PAINT = ['#7f8f8c', '#b39e6e', '#8c5a48']; // wyblakłe farby górnego pasa burt, neutralne (nie kolory drużyn)
  const ROPE = '#6b5233';
  const OAR = '#7a5a36';
  // To samo wyrażenie co w boats.js Antyku i w figure.render: wycina wiosło w wodzie z przedniej burty łodzi.
  const OAR_RE = /<g transform="translate\(5,-6\)"><g class="oar">[\s\S]*?<\/g><\/g>/;
  const hull = (c) => String(ART.boatFront(c)).replace(OAR_RE, '');
  const back = (c, ripple = true) => (ripple ? String(ART.boatBack(c)) : String(ART.boatBack(c)).replace(/<ellipse class="ripple"[^>]*\/>/, ''));
  // Dwa wiosła złożone wzdłuż ławek (w układzie łodzi, przed daleką burtą): pióra przy dziobie, uchwyty przy rufie.
  const OARS_IN = `<path d="M-15.6,-7.9 L12.6,-9.5 M-13,-7.3 L14.6,-8.6" stroke="${OAR}" stroke-width="1.25" stroke-linecap="round"/>`
    + `<path d="M12.2,-9.3 l5.6,-.7 q.9,.5 .1,1.6 l-5.5,.4 Z M14.2,-8.4 l5.6,-.7 q.9,.5 .1,1.6 l-5.5,.4 Z" fill="${OAR}" stroke="#4f3a24" stroke-width=".3"/>`
    + '<path d="M-15.6,-8.25 L12.6,-9.85" stroke="rgba(255,236,200,.28)" stroke-width=".4"/>';

  const P2 = (q) => `${n1(q[0])},${n1(q[1])}`;
  const curve = (a, b, sag, stroke = ROPE, w = 0.9) => `<path d="M${P2(a)} Q${P2([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag])} ${P2(b)}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;

  // ---------- hangar okrętowy (neosoikos) ----------
  // Dwa przęsła wzdłuż x (pochylnia w każdym), tylny mur z porosu od lądu (x = XA) i mur od północy (y = YA),
  // rzędy kamiennych kolumn na liniach y = YM i y = YF niosą belki i dwa równoległe dachy dwuspadowe z dachówki,
  // szczytami ku morzu (+x) — szczyty otwarte. W przęśle od widza lekka łódź (akatos) na pochylni, w tylnym pusta
  // kołyska i zwinięty żagiel.
  const XA = 1.25;
  const XB = 4.45;
  const YA = 0.2;
  const YM = 1.05; // oś środkowej kolumnady
  const YF = 1.8; // oś przedniej kolumnady
  const Z0 = 2; // podstawa (kamienny cokół)
  const CH = 68; // kolumny
  const ZB = Z0 + CH; // spód belek
  const BH = 6; // belki na kolumnach
  const COLS = [1.95, 2.75, 3.55, 4.32];
  const RC = 4.2; // promień kolumny (px)
  // Pochylnia: środek y, połowa szerokości; wysokość posadzki od tyłu hangaru do wody.
  const SLIPS = [0.62, 1.42];
  const SW = 0.24;
  const slipZ = (x) => (x <= XB ? 4 - (3.4 * (x - XA)) / (XB - XA) : 0.6 - ((x - XB) / (5.75 - XB)) * (0.6 - (WL - 3)));

  function slipway(K, yc, xa, xb, o = {}) {
    // kamienna posadzka pochylni z krawężnikami i poprzeczne podkłady z drewna (smarowane łojem)
    const P = (x, y) => K.P(x, y, slipZ(x));
    const y0 = yc - SW;
    const y1 = yc + SW;
    let s = K.poly([P(xa, y0), P(xb, y0), P(xb, y1), P(xa, y1)], o.c || '#b9a986');
    s += K.poly([P(xa, y1), P(xb, y1), K.P(xb, y1, slipZ(xb) - 2.2), K.P(xa, y1, slipZ(xa) - 2.2)], '#8f7f60');
    let sl = '';
    for (let x = xa + 0.06; x < xb - 0.05; x += 0.15) sl += `M${P2(K.P(x, y0 + 0.03, slipZ(x) + 0.4))}L${P2(K.P(x, y1 - 0.03, slipZ(x) + 0.4))}`;
    s += `<path d="${sl}" stroke="#6b4a2a" stroke-width="1.9" stroke-linecap="round"/>`;
    s += `<path d="${sl}" stroke="rgba(255,236,200,.22)" stroke-width=".5" transform="translate(-.5,-.6)"/>`;
    for (const y of [y0 + 0.02, y1 - 0.02]) s += `<path d="M${P2(K.P(xa, y, slipZ(xa) + 1.2))}L${P2(K.P(xb, y, slipZ(xb) + 1.2))}" stroke="#a8987a" stroke-width="2.2" stroke-linecap="round"/>`;
    return s;
  }

  function shed(K, A) {
    let s = '';
    // posadzka hangaru i dwie pochylnie
    s += K.poly([K.P(XA, YA), K.P(XB, YA), K.P(XB, YF + 0.12), K.P(XA, YF + 0.12)], '#a79a7e');
    s += K.poly([K.P(XA, YA), K.P(XB, YA), K.P(XB, YF + 0.12), K.P(XA, YF + 0.12)], 'rgba(30,20,10,.36)');
    for (const y of SLIPS) s += slipway(K, y, XA + 0.12, XB);
    // tylny mur od lądu i mur od północy (oba z ciosów porosu)
    s += AK.wall(K, XA, YA, 0.14, YF + 0.1 - YA, ZB + BH - 2, 'ashlar', { z: 0, ortho: false, c: C.poros, ch: 8, blk: 24, seed: 23 });
    s += AK.wall(K, XA + 0.14, YA, XB - XA - 0.14, 0.12, ZB + BH - 2, 'ashlar', { z: 0, ortho: false, c: C.poros, ch: 8, blk: 24, seed: 29, faces: 'L' });
    // pod dachem ciemno: ściany w głębi przęseł dostają cień, najgłębszy pod belkami i przy ziemi
    s += K.poly(K.fR(XA + 0.141, YA, YF + 0.1, 0, ZB + BH - 2), 'rgba(24,16,8,.5)') + K.poly(K.fL(YA + 0.121, XA + 0.14, XB, 0, ZB + BH - 2), 'rgba(24,16,8,.46)');
    s += K.poly(K.fL(YA + 0.122, XA + 0.14, XB, ZB - 14, ZB + BH - 2), 'rgba(20,12,6,.3)') + K.poly(K.fR(XA + 0.142, YA, YF + 0.1, ZB - 14, ZB + BH - 2), 'rgba(20,12,6,.3)');
    s += K.poly(K.fL(YA + 0.122, XA + 0.14, XB, 0, 10), 'url(#aoV)');
    // tylne przęsło: pusta kołyska na pochylni i zwinięty żagiel z reją
    {
      const y = SLIPS[0];
      for (const x of [3.2, 4.0]) {
        const z = slipZ(x);
        for (const k of [-1, 1]) s += K.poly([K.P(x - 0.05, y + k * 0.22, z), K.P(x + 0.05, y + k * 0.22, z), K.P(x + 0.05, y + k * 0.06, z + 7), K.P(x - 0.05, y + k * 0.06, z + 7)], k > 0 ? '#7a5230' : '#5f3f22');
        s += K.box(x - 0.05, y - 0.24, 0.1, 0.48, 2, '#6b4421', z);
      }
      // żagiel zwinięty w wałek wzdłuż x, przewiązany linami, leży na podkładach
      const a = K.P(1.55, y + 0.05, 7);
      const b = K.P(2.95, y + 0.05, 7);
      s += `<path d="M${P2([a[0], a[1] - 3.6])} L${P2([b[0], b[1] - 3.6])} Q${P2([b[0] + 3, b[1]])} ${P2([b[0], b[1] + 3.6])} L${P2([a[0], a[1] + 3.6])} Q${P2([a[0] - 3, a[1]])} ${P2([a[0], a[1] - 3.6])} Z" fill="#ddd2b6" stroke="#9c8c6c" stroke-width=".55"/>`;
      s += `<path d="M${P2([a[0], a[1] - 1.2])} L${P2([b[0], b[1] - 1.2])}" stroke="rgba(150,130,96,.5)" stroke-width=".6"/>`;
      let tie = '';
      for (let t = 0.12; t < 0.95; t += 0.2) { const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; tie += `M${n1(q[0] - 0.6)},${n1(q[1] - 3.6)} L${n1(q[0] + 0.6)},${n1(q[1] + 3.6)}`; }
      s += `<path d="${tie}" stroke="${ROPE}" stroke-width=".8"/>`;
      s += K.seg(K.P(1.45, y - 0.12, 3.5), K.P(3.1, y - 0.12, 3.5), '#8b5a2b', 2.2) + K.seg(K.P(1.45, y - 0.2, 2.6), K.P(3.1, y - 0.2, 2.6), '#6b4421', 1.8);
    }
    // środkowa kolumnada na kamiennym progu między pochylniami (od tyłu do przodu: po x)
    s += K.box(XA + 0.14, YM - 0.13, XB - XA - 0.1, 0.26, Z0, '#bba987');
    for (const gx of COLS) s += AK.doric(K, gx, YM, Z0, CH, RC, { fill: 'url(#at-kit-poros)', flutes: false, abC: '#d6c49c' });
    // przednie przęsło: lekka łódź (akatos) na pochylni, dziobem ku morzu, na drewnianych podporach
    {
      const y = SLIPS[1];
      const k = 1.32;
      for (const x of [2.85, 3.75]) {
        const z = slipZ(x);
        s += K.box(x - 0.05, y - 0.24, 0.1, 0.48, 2, '#6b4421', z);
        s += K.poly([K.P(x - 0.05, y + 0.2, z + 2), K.P(x + 0.05, y + 0.2, z + 2), K.P(x + 0.05, y + 0.1, z + 6), K.P(x - 0.05, y + 0.1, z + 6)], '#7a5230');
      }
      const q = K.P(3.32, y + 0.04, slipZ(3.32) + 8);
      s += `<g transform="translate(${P2(q)}) skewY(26.565) scale(${k})">${back('#8a7a5e', false)}${hull('#8a7a5e')}</g>`;
      // podpory od strony widza (przed burtą)
      for (const x of [2.85, 3.75]) {
        const z = slipZ(x);
        s += K.poly([K.P(x - 0.05, y + 0.24, z + 2), K.P(x + 0.05, y + 0.24, z + 2), K.P(x + 0.05, y + 0.16, z + 7.5), K.P(x - 0.05, y + 0.16, z + 7.5)], '#8b5a2b');
      }
    }
    // przednia kolumnada na progu z porosu
    s += K.box(XA, YF - 0.13, XB - XA + 0.06, 0.26, Z0, '#c6b38c');
    for (const gx of COLS) s += AK.doric(K, gx, YF, Z0, CH, RC, { fill: 'url(#at-kit-poros)', flutes: false, abC: '#d6c49c' });
    // belki na kolumnach (kamienne nadproża) i dwa dachy szczytami ku morzu, szczyty otwarte
    const cd = AK.capDepth('doric', RC);
    s += K.box(XA, YM - cd, XB + cd - XA, 2 * cd, BH, '#d1c19c', ZB);
    s += K.box(XA, YF - cd, XB + cd - XA, 2 * cd, BH, '#d6c6a2', ZB);
    const RA = { x0: XA, y0: YA, x1: XB + cd, y1: YM };
    const RB = { x0: XA, y0: YM, x1: XB + cd, y1: YF + cd };
    s += AK.roof(K, RA, ZB + BH, 'x', { end: 'open', antefix: false });
    s += AK.roof(K, RB, ZB + BH, 'x', { end: 'open' });
    return s;
  }

  // ---------- ogień sygnałowy (fryktoria) na kamiennym słupie na końcu pomostu ----------
  function beacon(K, A) {
    const bx = 9.72;
    const by = 3.5;
    let s = K.shC(bx, by, 9, 0.26);
    s += K.box(bx - 0.27, by - 0.27, 0.54, 0.54, 4, '#a8987a');
    s += AK.wall(K, bx - 0.19, by - 0.19, 0.38, 0.38, 30, 'ashlar', { z: 4, ortho: false, base: 0, c: '#c6b48c', ch: 6, blk: 14, seed: 5 });
    s += K.box(bx - 0.24, by - 0.24, 0.48, 0.48, 3, '#d8c8a2', 34);
    // kosz z brązu na trzech nóżkach, w nim polana
    const t = K.P(bx, by, 37);
    s += `<path d="M${n1(t[0] - 4.4)},${n1(t[1])} L${n1(t[0] - 3.2)},${n1(t[1] - 3.6)} M${n1(t[0] + 4.4)},${n1(t[1])} L${n1(t[0] + 3.2)},${n1(t[1] - 3.6)} M${n1(t[0] + 0.4)},${n1(t[1] + 1.6)} L${n1(t[0] + 0.3)},${n1(t[1] - 3)}" stroke="#7a5420" stroke-width="1.2" stroke-linecap="round"/>`;
    s += `<path d="M${n1(t[0] - 8.4)},${n1(t[1] - 9)} L${n1(t[0] + 8.4)},${n1(t[1] - 9)} L${n1(t[0] + 5)},${n1(t[1] - 3)} Q${n1(t[0])},${n1(t[1] - 1.8)} ${n1(t[0] - 5)},${n1(t[1] - 3)} Z" fill="url(#at-kit-brz)" stroke="#5e3f17" stroke-width=".6"/>`;
    s += `<path d="M${n1(t[0] - 6.8)},${n1(t[1] - 6.6)} Q${n1(t[0])},${n1(t[1] - 4.8)} ${n1(t[0] + 6.8)},${n1(t[1] - 6.6)}" fill="none" stroke="#5e3f17" stroke-width=".5" opacity=".7"/>`;
    s += K.ell([t[0], t[1] - 9], 8.4, 2.7, '#3a2410');
    s += `<path d="M${n1(t[0] - 5.4)},${n1(t[1] - 9.6)} L${n1(t[0] + 3.4)},${n1(t[1] - 11)} M${n1(t[0] - 2.4)},${n1(t[1] - 11.2)} L${n1(t[0] + 5.6)},${n1(t[1] - 9)}" stroke="#4a2e14" stroke-width="2" stroke-linecap="round"/>`;
    s += `<ellipse class="glow" cx="${n1(t[0])}" cy="${n1(t[1] - 9.2)}" rx="7" ry="2.2" fill="url(#gGlow)"/>`;
    s += A.fire([t[0], t[1] - 9.5], 1.05);
    s += A.smoke([t[0] + 2, t[1] - 30]);
    return s;
  }

  function draw(x0, y0, A) {
    const K = AK.plot(A, x0, y0);
    const { poly, seg } = K;
    const out = [];

    // ---------- ziemia: cienie, pochylnie poza hangarem, pomost ----------
    let g = '';
    g += K.sh(1.12, 0.12, 3.45, 1.9, 84, 0.24);
    // pochylnie wychodzą z hangaru na plażę i schodzą pod wodę
    for (const y of SLIPS) {
      g += slipway(K, y, XB, 5.75);
      g += K.poly([K.P(5.05, y - SW, slipZ(5.05)), K.P(5.75, y - SW, slipZ(5.75)), K.P(5.75, y + SW, slipZ(5.75)), K.P(5.05, y + SW, slipZ(5.05))], 'rgba(40,74,86,.42)');
    }
    // pomost na palach
    {
      const xa = 5;
      const xb = 10;
      for (let x = xa + 0.3; x < xb; x += 0.75) {
        g += seg(K.P(x + 0.04, 3.04, -1), K.P(x + 0.04, 3.04, WL), '#3d2a18', 2.4) + seg(K.P(x, 3.97, -1), K.P(x, 3.97, WL - 1), '#4a3420', 3);
      }
      g += seg(K.P(xb - 0.04, 3.04, -1), K.P(xb - 0.04, 3.04, WL), '#3d2a18', 2.6) + seg(K.P(xb - 0.05, 3.96, -1), K.P(xb - 0.05, 3.96, WL - 1), '#4a3420', 3);
      g += poly(K.fL(4, xa, xb, -3, 0), '#5a3b1c') + poly(K.fR(xb, 3, 4, -3, 0), '#6b4421');
      g += poly([K.P(xa, 3), K.P(xb, 3), K.P(xb, 4), K.P(xa, 4)], '#a5804f');
      for (let x = xa + 0.12; x < xb; x += 0.25) g += seg(K.P(x, 3), K.P(x, 4), 'rgba(50,30,12,.4)', 0.7);
      for (const x of [6.5, 8.0]) g += seg(K.P(x, 3), K.P(x, 4), 'rgba(50,30,12,.6)', 1);
      g += seg(K.P(xa, 3.04), K.P(xb, 3.04), '#7a5a34', 1.4) + seg(K.P(xa, 3.96), K.P(xb, 3.96), '#7a5a34', 1.4);
      g += poly(K.fL(4, xa, xb, WL, WL + 2.5), 'rgba(40,60,50,.3)');
    }
    // kamienie przy brzegu i zwój liny na piasku
    if (typeof A.rock === 'function') for (const [x, y, k] of [[4.85, 2.25, 0.55], [4.9, 4.6, 0.6], [4.7, 2.7, 0.4], [4.88, 0.12, 0.45]]) g += A.rock(x0 + x, y0 + y, k);
    {
      const q = K.P(4.5, 3.55);
      g += K.ell(q, 6.5, 2.8, 'none', ` stroke="${ROPE}" stroke-width="2"`) + K.ell(q, 3.2, 1.4, 'none', ` stroke="${shade(ROPE, 0.1)}" stroke-width="1.5"`);
    }
    out.push(K.ground(g));

    // ---------- hangar okrętowy ----------
    out.push(K.piece(XA + (XB - XA) / 2, 1.05, shed(K, A)));

    // ---------- kołowrót przy pochylni przedniego przęsła (wyciąganie łodzi) ----------
    {
      let s = K.shC(4.75, 1.92, 6, 0.22);
      s += K.box(4.55, 1.85, 0.08, 0.08, 14, '#5a3b1c') + K.box(4.88, 1.85, 0.08, 0.08, 14, '#5a3b1c');
      s += seg(K.P(4.55, 1.89, 13), K.P(4.96, 1.89, 13), '#8b5a2b', 4.5);
      s += seg(K.P(4.6, 1.89, 15), K.P(4.9, 1.89, 15), 'rgba(255,236,200,.25)', 1);
      for (const [dy, dz] of [[0.22, 6], [-0.2, 5], [0.05, 11], [-0.04, -9]]) s += seg(K.P(4.98, 1.89, 13), K.P(4.98, 1.89 + dy, 13 + dz), '#6b4421', 1.5);
      s += seg(K.P(4.72, 1.89, 13), K.P(4.72, SLIPS[1] + 0.05, slipZ(4.72) + 2), '#8a7650', 0.8);
      out.push(K.piece(4.75, 1.95, s));
    }

    // ---------- przycumowane łodzie gońców (silnik chowa je, gdy ktoś wypływa) ----------
    // Skala jak łodzi w rejsie (1.45), żeby łódź nie rosła, gdy ktoś nią wypływa.
    BOATS.forEach(([bx, by], i) => {
      const [sx, sy] = K.P(bx, by, WL);
      const k = 1.45;
      let s = `<g class="moored m${i}"><g class="bob"><g transform="translate(${n1(sx)},${n1(sy)}) scale(${k})">${back(PAINT[i])}${OARS_IN}${hull(PAINT[i])}</g></g>`;
      // liny z rufy i dziobu do pachołków na południowej krawędzi pomostu
      s += curve([sx - 19.5 * k, sy - 6.6 * k], K.P(bx - 0.35, 3.93, 5), 3) + curve([sx + 19.6 * k, sy - 7.4 * k], K.P(bx + 0.62, 3.93, 5), 3);
      s += '</g>';
      out.push({ d: K.D(bx, by), s });
    });

    // ---------- pachołki na pomoście ----------
    for (const [x, y] of [[5.8, 3.93], [6.77, 3.93], [7.25, 3.93], [8.22, 3.93], [8.7, 3.93], [9.3, 3.93]]) {
      const q = K.P(x, y);
      out.push({ d: K.D(x, y) - 0.05, s: K.ell(q, 3.4, 1.6, 'rgba(30,20,8,.3)') + `<rect x="${n1(q[0] - 2)}" y="${n1(q[1] - 6.5)}" width="4" height="6.5" fill="#5a3b1c"/><rect x="${n1(q[0] + 0.5)}" y="${n1(q[1] - 6.5)}" width="1.5" height="6.5" fill="#6b4a2a"/>` + K.ell([q[0], q[1] - 6.5], 2, 1, '#8a6a44') });
    }

    // ---------- ogień sygnałowy ----------
    out.push({ d: K.D(9.72, 3.5) + 0.1, s: beacon(K, A) });

    // ---------- sieci z korkowymi pływakami suszące się na tyczkach ----------
    {
      const poles = [[0.3, 2.2], [1.0, 2.2], [1.7, 2.2]];
      let s = '';
      for (const [x, y] of poles) s += K.shC(x, y, 3, 0.24);
      for (const [x, y] of poles) s += seg(K.P(x, y), K.P(x, y, 34), '#6b4421', 2) + seg(K.P(x + 0.01, y, 1), K.P(x + 0.01, y, 33), 'rgba(255,236,200,.22)', 0.6);
      for (let i = 0; i < poles.length - 1; i++) {
        const a = K.P(poles[i][0], poles[i][1], 32);
        const b = K.P(poles[i + 1][0], poles[i + 1][1], 32);
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 9];
        s += `<path d="M${P2(a)} Q${P2(m)} ${P2(b)} L${n1(b[0])},${n1(b[1] + 17)} Q${n1(m[0])},${n1(m[1] + 13)} ${n1(a[0])},${n1(a[1] + 17)} Z" fill="rgba(150,128,90,.26)" stroke="#8a7650" stroke-width=".8"/>`;
        for (let k = 1; k < 8; k++) {
          const f = k / 8;
          const top = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + Math.sin(Math.PI * f) * 4.5];
          s += seg(top, [top[0], top[1] + 17 - Math.sin(Math.PI * f) * 1.5], 'rgba(110,90,60,.55)', 0.5);
        }
        for (const dz of [4, 8, 12]) s += `<path d="M${P2([a[0], a[1] + dz])} Q${n1(m[0])},${n1(m[1] + dz)} ${P2([b[0], b[1] + dz])}" fill="none" stroke="rgba(110,90,60,.55)" stroke-width=".5"/>`;
        // korkowe pływaki wzdłuż górnej liny, ołowiane ciężarki przy dolnej
        for (let k = 1; k < 6; k++) {
          const f = k / 6;
          const tq = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + Math.sin(Math.PI * f) * 4.5];
          s += K.ell([tq[0], tq[1] + 0.8], 1.9, 1.3, '#c4a06a', ' stroke="#8a6a3c" stroke-width=".35"');
          const bq = [a[0] + (b[0] - a[0]) * f, a[1] + 17 + (b[1] - a[1]) * f + Math.sin(Math.PI * f) * 3];
          s += K.circ(bq, 0.85, '#55565c');
        }
      }
      s += seg(K.P(0.3, 2.2, 33), K.P(1.7, 2.2, 33), '#7a5230', 1.3);
      out.push({ d: K.D(1.0, 2.2), s });
    }

    // ---------- maszt i reja na kozłach, stos wioseł; kociołek ze smołą ----------
    {
      let s = K.sh(0.12, 3.25, 1.8, 0.45, 14, 0.18);
      const trestle = (x, y, h) => seg(K.P(x - 0.02, y - 0.2), K.P(x, y, h), '#5a3b1c', 1.8) + seg(K.P(x - 0.02, y + 0.2), K.P(x, y, h), '#6b4421', 1.8) + seg(K.P(x - 0.12, y, h - 0.6), K.P(x + 0.12, y, h - 0.6), '#5a3b1c', 2);
      s += trestle(0.42, 3.42, 11) + trestle(1.55, 3.42, 11);
      // maszt: okrągły pień zwężony ku górze (od stopy w −x), reja z dwóch związanych drągów na nim
      const m0 = K.P(0.1, 3.42, 12.6);
      const m1 = K.P(1.92, 3.42, 12.6);
      s += `<path d="M${P2([m0[0], m0[1] - 2.2])} L${P2([m1[0], m1[1] - 1.4])} L${P2([m1[0], m1[1] + 1.4])} L${P2([m0[0], m0[1] + 2.2])} Z" fill="#8b5a2b" stroke="#4a2e14" stroke-width=".5"/>`;
      s += `<path d="M${P2([m0[0] + 1, m0[1] - 1.2])} L${P2([m1[0], m1[1] - 0.8])}" stroke="rgba(255,236,200,.3)" stroke-width=".7"/>`;
      s += `<rect x="${n1(m1[0] - 2.8)}" y="${n1(m1[1] - 2.6)}" width="3" height="5.2" fill="#4a2e14"/>`;
      s += seg(K.P(0.2, 3.36, 15.6), K.P(1.86, 3.36, 15.6), '#a07a4e', 1.6) + seg(K.P(0.3, 3.36, 16.8), K.P(1.95, 3.36, 16.8), '#8b6a40', 1.3);
      for (const x of [0.62, 1.05, 1.48]) s += seg(K.P(x, 3.36, 14.2), K.P(x + 0.02, 3.36, 18), '#4f3f2a', 0.9);
      // wiosła zapasowe leżą u stóp kozłów
      for (const [y, bl] of [[3.68, 1], [3.76, -1], [3.84, 1], [3.72, -1]]) {
        const z = y === 3.72 ? 2.4 : 1;
        const a = K.P(bl > 0 ? 0.2 : 1.86, y, z);
        const b = K.P(bl > 0 ? 1.4 : 0.66, y, z);
        const c = K.P(bl > 0 ? 1.86 : 0.2, y, z);
        s += `<path d="M${P2(a)}L${P2(b)}" stroke="${OAR}" stroke-width="1.4" stroke-linecap="round"/>`;
        s += `<path d="M${P2([b[0], b[1] - 1])} L${P2([c[0], c[1] - 1.6])} Q${P2([c[0] + bl * 1.2, c[1]])} ${P2([c[0], c[1] + 1.6])} L${P2([b[0], b[1] + 1])} Z" fill="#8a6a44" stroke="#4f3a24" stroke-width=".35"/>`;
      }
      out.push({ d: K.D(1.0, 3.6), s });
      // kociołek ze smołą na kamieniach, z pędzlem
      const k = K.P(2.0, 3.25);
      let p = K.ell(k, 5, 2, 'rgba(30,20,8,.3)');
      p += `<path d="M${n1(k[0] - 4.5)},${n1(k[1] - 8)} L${n1(k[0] + 4.5)},${n1(k[1] - 8)} L${n1(k[0] + 3.5)},${n1(k[1] - 1)} L${n1(k[0] - 3.5)},${n1(k[1] - 1)} Z" fill="#3a3a40"/>` + K.ell([k[0], k[1] - 8], 4.5, 1.6, '#151210');
      p += seg([k[0] + 1, k[1] - 8], [k[0] + 7, k[1] - 17], '#7a5230', 1.2) + K.ell([k[0] + 7.2, k[1] - 17.4], 1.4, 1, '#2a1d12');
      out.push({ d: K.D(2.0, 3.25), s: p });
    }

    // ---------- kosze na ryby, suszarnia ryb i kamienna kotwica ----------
    {
      let b = '';
      for (const [x, y] of [[4.25, 2.3], [4.5, 2.5]]) {
        const q = K.P(x, y);
        b += K.ell(q, 5.5, 2.3, 'rgba(30,20,8,.25)') + `<path d="M${n1(q[0] - 5)},${n1(q[1] - 9)} L${n1(q[0] + 5)},${n1(q[1] - 9)} L${n1(q[0] + 4)},${n1(q[1])} L${n1(q[0] - 4)},${n1(q[1])} Z" fill="#b39060"/>`
          + `<path d="M${n1(q[0] - 4.6)},${n1(q[1] - 6)} H${n1(q[0] + 4.6)} M${n1(q[0] - 4.3)},${n1(q[1] - 3)} H${n1(q[0] + 4.3)}" stroke="#7a5a34" stroke-width=".8"/>` + K.ell([q[0], q[1] - 9], 5, 1.8, '#8a6b3c');
      }
      out.push({ d: K.D(4.38, 2.4), s: b });
      let f = K.shC(2.6, 2.32, 9, 0.2);
      f += seg(K.P(2.2, 2.3), K.P(2.2, 2.3, 26), '#6b4421', 1.8) + seg(K.P(3.0, 2.3), K.P(3.0, 2.3, 26), '#6b4421', 1.8) + seg(K.P(2.15, 2.3, 25), K.P(3.05, 2.3, 25), '#7a5230', 1.6);
      for (let i = 0; i < 6; i++) {
        const q = K.P(2.3 + i * 0.12, 2.3, 24);
        f += seg(q, [q[0], q[1] + 2], '#6b5233', 0.6) + `<path d="M${n1(q[0])},${n1(q[1] + 2)} q-2,4 0,9 q2,-5 0,-9 Z M${n1(q[0] - 1.5)},${n1(q[1] + 12)} l1.5,-1.5 l1.5,1.5 Z" fill="${i % 2 ? '#b9b2a2' : '#a59d8b'}"/>`;
      }
      out.push({ d: K.D(2.6, 2.3), s: f });
      // kotwica z kamienia z otworem na linę (jak kotwice z wykopalisk)
      const an = K.P(0.5, 4.5);
      out.push({ d: K.D(0.5, 4.5), s: K.ell(an, 7, 2.6, 'rgba(30,20,8,.25)') + `<path d="M${n1(an[0] - 6)},${n1(an[1])} Q${n1(an[0] - 7)},${n1(an[1] - 10)} ${n1(an[0])},${n1(an[1] - 12)} Q${n1(an[0] + 7)},${n1(an[1] - 10)} ${n1(an[0] + 6)},${n1(an[1])} Z" fill="#a39a88"/><path d="M${n1(an[0] + 1)},${n1(an[1])} Q${n1(an[0] + 7)},${n1(an[1] - 10)} ${n1(an[0])},${n1(an[1] - 12)} Q${n1(an[0] + 6)},${n1(an[1] - 10)} ${n1(an[0] + 6)},${n1(an[1])} Z" fill="#8c8474"/>` + K.ell([an[0], an[1] - 7], 2, 2, '#5a5248') + `<path d="M${n1(an[0] + 1.6)},${n1(an[1] - 6.4)} Q${n1(an[0] + 6)},${n1(an[1] - 3)} ${n1(an[0] + 9)},${n1(an[1] - 0.4)}" fill="none" stroke="${ROPE}" stroke-width="1.1"/>` });
    }

    // ---------- wiosła oparte o przednią kolumnadę hangaru ----------
    {
      let s = '';
      for (const [x, lean] of [[3.62, 0.12], [3.79, 0.1], [3.97, 0.14]]) {
        const b = K.P(x, 2.05);
        const t = K.P(x - lean, 1.96, 44);
        s += seg(b, t, '#a07a4e', 1.5) + poly([[b[0] - 1.8, b[1]], [b[0] + 1.8, b[1]], [b[0] + 1.4, b[1] - 10], [b[0] - 1.4, b[1] - 10]], '#9a7650');
      }
      out.push({ d: K.D(3.8, 2.02), s });
    }
    return out;
  }

  try {
    (window.Places = window.Places || {}).boats = {
      name: 'Przystań gońców',
      sub: 'sieć i przeglądarka',
      plot: [5, 5],
      ground: [{ rect: [0, 0, 5, 5], type: 'sand' }],
      block: [[1, 0, 4, 2], [0, 2, 2, 1], [0, 3, 2, 1], [9, 3, 1, 1]],
      walk: [[5, 3, 5, 1]],
      water: [[5, 0, 7, 3], [5, 4, 6, 1]],
      door: [2, 4],
      spots: [
        { x: 5.7, y: 3.07, face: 1, act: 'harbor' },
        { x: 7.15, y: 3.07, face: 1, act: 'harbor' },
        { x: 8.6, y: 3.07, face: 1, act: 'harbor' },
      ],
      // Pętla po otwartym morzu na północ od pomostu, jak w Antyku (mieści się w pasie wody silnika).
      sail: [[10.6, 2.2], [11.95, 0.6], [11.95, -1.4], [10.6, -2.8], [8.6, -2.9], [7.7, -1.6], [7.8, 0.3], [9.2, 1.5]],
      sign: [2.8, 1.1, 105],
      draw(x0, y0, A) {
        try {
          return draw(x0, y0, A);
        } catch (e) {
          console.error('[ateny] Przystań gońców: błąd rysunku, zostaje Przystań łodzi Antyku', e);
          return ANTYK && typeof ANTYK.draw === 'function' ? ANTYK.draw(x0, y0, A) : [];
        }
      },
    };
  } catch (e) {
    console.warn('[ateny] Przystań gońców niedostępna — zostaje moduł Antyku', e);
  }
})();
