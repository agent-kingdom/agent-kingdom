'use strict';
// Ateny: Brązownia (forge) — warsztat brązownika u stóp Kolonos Agoraios, ok. 410 p.n.e. Wzorem jest Kyliks
// z Odlewnią (Berlin F 2294): gliniany piec szybowy z miechem, narzędzia i wota (maski, pinakesy) na ścianie,
// posąg składany z części. Hala z cegły suszonej pod tynkiem (kamienny cokół, ochrowy pas, smugi sadzy), od +y
// ganek na drewnianych słupach; brązownicy kują na podwórzu przy kowadłach na pniakach. Geometria (działka,
// nawierzchnie, pola zablokowane, drzwi, stanowiska, kotwica tabliczki) jest 1:1 z Kuźni Antyku; zmieniają się
// rysunek, nazwa i wysokość tabliczki (.ai/ateny/BIBLIA.md §2.0, §2.4). Rysuje na zestawie window.AtKit
// (places/kit.js); bez niego zostaje moduł Antyku. Definicje SVG mają przedrostek at-frg-.
(() => {
  const AK = window.AtKit;
  const ART = window.Art;
  if (!AK || !ART || typeof AK.plot !== 'function') return;
  const { C } = AK;
  const SH = AK.SH; // miękki brązowoszary cień: rgba(SH, a)

  // ---------- definicje (raz w A.DEFS; przedrostek at-frg-) ----------
  const lin = (id, stops, attrs = 'x1="0" x2="1"') => `<linearGradient id="${id}" ${attrs}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
  const UP = 'x1="0" y1="1" x2="0" y2="0"'; // od dołu do góry
  const DOWN = 'x1="0" y1="0" x2="0" y2="1"';
  const DEFS = ''
    // glina pieca: cień z lewej, światło z prawej, wypalona i okopcona
    + lin('at-frg-clay', [[0, '#553722'], [0.22, '#764d32'], [0.58, '#a5734d'], [0.8, '#b9895f'], [1, '#80553a']])
    + lin('at-frg-soot', [[0, '#1c120b', 0.78], [0.45, '#1c120b', 0.36], [1, '#1c120b', 0]], DOWN)
    + lin('at-frg-smudge', [[0, '#2a2018', 0.34], [0.55, '#2a2018', 0.12], [1, '#2a2018', 0]], UP)
    // cień pod gankiem: ściana ciemnieje ku okapowi
    + lin('at-frg-shd', [[0, '#1e140a', 0.03], [0.55, '#1e140a', 0.12], [1, '#1e140a', 0.3]], UP)
    + '<radialGradient id="at-frg-hot" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#fff1b0"/><stop offset=".32" stop-color="#ffb247"/><stop offset=".68" stop-color="#df5f1c" stop-opacity=".9"/><stop offset="1" stop-color="#8a2a08" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="at-frg-halo"><stop offset="0" stop-color="#ffc56a" stop-opacity=".42"/><stop offset=".55" stop-color="#f08a2e" stop-opacity=".14"/><stop offset="1" stop-color="#f07a22" stop-opacity="0"/></radialGradient>'
    + lin('at-frg-stump', [[0, '#3f2814'], [0.32, '#5e3d1f'], [0.68, '#83552c'], [0.88, '#98683c'], [1, '#674322']])
    + lin('at-frg-iron', [[0, '#2b2c31'], [0.4, '#45474e'], [0.76, '#6b6e76'], [1, '#3c3e44']])
    + lin('at-frg-lea', [[0, '#3a2616'], [0.38, '#57391f'], [0.74, '#87603c'], [1, '#5b3d22']])
    // brąz posągu, przyciemniany (nie zielony): V — światło z prawej, VD — dalsze kończyny, VR — wypukłości,
    // VV / VVD — kończyny poziome (z góry), VH — włosy; kopie barw pomnika agory, własne id
    + lin('at-frg-v', [[0, '#1a1108'], [0.32, '#382615'], [0.6, '#5c4024'], [0.8, '#8f6c3c'], [0.9, '#c9a466'], [1, '#7a5a32']])
    + lin('at-frg-vd', [[0, '#150e06'], [0.35, '#2c1f11'], [0.7, '#4a3420'], [0.92, '#7a5c34'], [1, '#5e4427']])
    + '<radialGradient id="at-frg-vr" cx=".7" cy=".26" r=".92"><stop offset="0" stop-color="#dcb97c"/><stop offset=".12" stop-color="#b08a52"/><stop offset=".4" stop-color="#6a4b2b"/><stop offset=".75" stop-color="#3a2915"/><stop offset="1" stop-color="#24180c"/></radialGradient>'
    + lin('at-frg-vv', [[0, '#c29d62'], [0.25, '#8a673a'], [0.6, '#4f3820'], [1, '#22170c']], DOWN)
    + lin('at-frg-vh', [[0, '#170f07'], [0.5, '#3c2b19'], [0.85, '#6e5230'], [1, '#5a4226']], 'x1="0" y1="0" x2="1" y2=".4"');

  // ---------- geometria postaci posągu (kanon 7 jak obywatele, stopy w 0,0, twarzą w prawo) ----------
  const n1 = ART.n1;
  const f2 = (q) => `${n1(q[0])},${n1(q[1])}`;
  // Gładka kończyna wzdłuż łamanej (krzywe Catmulla-Roma, zaokrąglone końce): ta sama technika co tube() posągów.
  function tube(pts, ws) {
    const L = [];
    const R = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l;
      const ny = (b[0] - a[0]) / l;
      L.push([p[0] + (nx * ws[i]) / 2, p[1] + (ny * ws[i]) / 2]);
      R.push([p[0] - (nx * ws[i]) / 2, p[1] - (ny * ws[i]) / 2]);
    });
    const curve = (q) => {
      let d = '';
      for (let i = 0; i < q.length - 1; i++) {
        const p0 = q[Math.max(0, i - 1)];
        const p1 = q[i];
        const p2 = q[i + 1];
        const p3 = q[Math.min(q.length - 1, i + 2)];
        d += ` C${f2([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${f2([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${f2(p2)}`;
      }
      return d;
    };
    const cap = (p, q, w, b) => {
      const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
      return ` Q${f2([p[0] + ((p[0] - q[0]) / l) * w * 0.8, p[1] + ((p[1] - q[1]) / l) * w * 0.8])} ${f2(b)}`;
    };
    const n = pts.length - 1;
    return `M${f2(L[0])}${curve(L)}${cap(pts[n], pts[n - 1], ws[n], R[n])}${curve(R.slice().reverse())}${cap(pts[0], pts[1], ws[0], L[0])} Z`;
  }
  const BV = 'url(#at-frg-v)';
  const BVD = 'url(#at-frg-vd)';
  const BVR = 'url(#at-frg-vr)';
  const BVV = 'url(#at-frg-vv)';
  const OL = ' stroke="#1e140a" stroke-width=".3" stroke-linejoin="round"';
  const crease = (d, w = 0.28, op = 0.7) => `<path d="${d}" fill="none" stroke="#1a1108" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  const lit = (d, w = 0.3, op = 0.7) => `<path d="${d}" fill="none" stroke="#e6c98e" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
  const shape = (d, fill = BV) => `<path d="${d}" fill="${fill}"${OL}/>`;
  const limb = (pts, ws, fill = BV) => shape(tube(pts, ws), fill);
  const rot = (deg, inner) => `<g transform="rotate(${deg} 0 -15.6)">${inner}</g>`; // tułów pochylony wokół bioder
  const footFlat = (ax, fill) => shape(`M${n1(ax - 1.2)},-.1 Q${n1(ax - 1.4)},-1.2 ${n1(ax - 0.5)},-1.7 L${n1(ax + 0.7)},-1.5 Q${n1(ax + 2.3)},-.9 ${n1(ax + 3.6)},-.45 Q${n1(ax + 4.1)},-.1 ${n1(ax + 3.8)},.15 L${n1(ax - 0.8)},.15 Q${n1(ax - 1.25)},.1 ${n1(ax - 1.2)},-.1 Z`, fill);
  const footPush = (tx, fill) => shape(`M${n1(tx - 4.4)},-2.2 Q${n1(tx - 4.3)},-3 ${n1(tx - 3.4)},-2.9 L${n1(tx - 2.4)},-2.4 Q${n1(tx - 0.8)},-1.4 ${n1(tx + 0.1)},-.45 Q${n1(tx + 0.4)},.1 ${n1(tx - 0.2)},.15 L${n1(tx - 1.2)},.1 Q${n1(tx - 2.4)},-.6 ${n1(tx - 3.8)},-1.5 Q${n1(tx - 4.5)},-1.8 ${n1(tx - 4.4)},-2.2 Z`, fill);
  // Tors nagi w ujęciu ¾ i fałda płaszcza na biodrach (rozstrzygnięcie orkiestratora: biodra okryte), jak na agorze.
  const TORSO = 'M-.6,-26 C-1.8,-25.6 -2.6,-24.9 -2.8,-23.8 C-3,-22.2 -2.6,-20.4 -2.05,-19 C-1.85,-18.2 -2.5,-17.2 -3,-16.4 C-3.2,-15.8 -3.15,-15.2 -3,-14.8 L3.9,-14.8 C4.3,-15.7 4.45,-16.5 4.2,-17.3 C3.85,-18.1 3.75,-19 4.3,-20.2 C4.9,-21.3 5.25,-22.5 4.95,-23.5 C4.55,-24.5 3.5,-25.4 2.6,-25.9 Z';
  const HIPS = 'M-3.2,-17.9 C-.8,-17.3 1.8,-16.8 4.1,-16.3 C4.6,-15.3 4.7,-14.4 4.5,-13.6 C4.1,-12.8 3.8,-12.1 3.3,-11.5 C2.7,-12.3 2.1,-12.7 1.4,-12.9 C0,-12.6 -2,-12.9 -3.7,-13.3 C-3.95,-14.9 -3.8,-16.6 -3.2,-17.9 Z';
  const HEAD = 'M1,-30.45 C2.3,-30.45 3.1,-29.85 3.3,-28.95 L3.95,-27.75 Q3.65,-27.45 3.3,-27.45 Q3.45,-27.15 3.3,-26.85 Q3.35,-26.45 3,-26.15 Q2.4,-25.7 1.6,-25.85 Q.4,-26 -.4,-26.8 Q-1.2,-27.6 -1.15,-28.5 C-1.1,-29.7 -.2,-30.45 1,-30.45 Z';
  const torso = () => shape(TORSO, BVR)
    + crease('M1.4,-21.4 Q3.2,-20.4 4.9,-21.5 M3,-20.6 L3.2,-15.8 M2,-19.2 Q3.1,-18.8 4.3,-19.3 M2.1,-17.4 Q3.1,-17.1 4,-17.5', 0.28, 0.65)
    + crease('M.6,-21.2 q.5,.5 .3,1.1 M.9,-19.8 q.5,.5 .3,1.1 M-1.9,-24 Q-1.2,-22.6 -1.7,-21', 0.26, 0.55)
    + lit('M4.7,-23.4 C5.1,-22.4 5,-21.6 4.7,-21 M4.2,-19.8 C4.3,-18.6 4.2,-17.6 4,-16.4', 0.3, 0.7)
    + lit('M2.4,-25.6 Q3.6,-25.1 4.3,-24.2', 0.28, 0.6);
  const hips = () => shape(HIPS)
    + crease('M3.4,-16.2 C2.4,-15 .6,-14.2 -1.8,-14 M2.5,-16.2 C1.3,-15.6 -.7,-15.5 -2.9,-15.7 M3.6,-15.5 C3.2,-14.3 2.9,-13.1 3.2,-12', 0.3, 0.7)
    + crease('M4.1,-14.5 C3.8,-13.6 3.7,-12.8 3.5,-12.2 M-.6,-13.2 C-1.6,-13.6 -2.6,-13.6 -3.5,-13.6', 0.26, 0.55)
    + limb([[-3.1, -17.6], [0.4, -17.05], [4, -16.25]], [0.95, 1.15, 0.95])
    + lit('M-2.6,-18 C-.2,-17.5 2,-17.1 3.8,-16.7 M4.25,-15.9 C4.55,-15 4.5,-14.2 4.25,-13.5 M2.1,-15 C1.2,-14.7 .2,-14.6 -.8,-14.6', 0.28, 0.6);
  // Loki głowy (rzędy pierścieni) i oko inkrustowane; głowa leży osobno na ziemi.
  const curls = () => {
    let d = '';
    for (const [x, y] of [[2.5, -29.75], [1.7, -29.95], [0.9, -29.95], [0.1, -29.7], [-0.6, -29.2], [-1.05, -28.4], [1.9, -30.6], [1, -30.75], [0.1, -30.55], [-0.7, -30.1], [-1.2, -29.4], [-1.25, -27.6]]) d += `M${n1(x + 0.3)},${n1(y)} a.3,.3 0 1 0 -.6,0 a.3,.3 0 1 0 .6,0 `;
    return crease(d, 0.22, 0.6);
  };
  const bronzeHead = () => shape(HEAD, BVR)
    + `<path d="M3.15,-29.35 C3.1,-30.55 2,-31.15 .8,-31.15 C-.7,-31.1 -1.7,-30 -1.65,-28.5 C-1.6,-27.6 -1.15,-27 -.6,-26.75 Q-.45,-27.5 0,-27.95 Q.35,-28.8 1.3,-29.15 Q2.3,-29.15 3.15,-29.35 Z" fill="url(#at-frg-vh)"/>`
    + `<path d="M3.15,-29.35 C3.1,-30.55 2,-31.15 .8,-31.15 C-.7,-31.1 -1.7,-30 -1.65,-28.5 C-1.6,-27.6 -1.15,-27 -.6,-26.75" fill="none"${OL}/>`
    + curls() + lit('M2.6,-30.5 Q1.6,-31.1 .4,-31', 0.3, 0.6)
    + `<ellipse cx=".35" cy="-28.05" rx=".4" ry=".62" fill="${BV}"${OL}/>`
    + '<ellipse cx="2.42" cy="-28.68" rx=".52" ry=".3" fill="#ece3cc"/><circle cx="2.68" cy="-28.68" r=".14" fill="#2a1c10"/>'
    + '<path d="M3.1,-27.04 L3.38,-27 M3.08,-26.74 L3.3,-26.7" stroke="#b5643a" stroke-width=".3" stroke-linecap="round"/>'
    // szyja ucięta: wpust do nasadzenia głowy na tułów
    + `<ellipse cx="1.05" cy="-25.55" rx="1.25" ry=".5" fill="#2a1b0e" stroke="#7a5a32" stroke-width=".3"/>`;

  // Nagi wojownik w kroku (typ jak na kyliksie z Odlewnią): dalsza noga w przód, bliższa z uniesioną piętą,
  // dalsze ramię wysunięte w przód, bliższe opuszczone w tył (pięść z otworem na rękojeść miecza, którego jeszcze
  // nie osadzono). Głowa jeszcze nienasadzona: szyja kończy się wpustem, głowa leży obok na ziemi.
  function warrior() {
    const L = 3;
    let s = '<ellipse cx="-.6" cy=".2" rx="7.6" ry="1.25" fill="rgba(18,12,6,.3)"/>';
    // dalsza noga w przód, stopa płasko
    s += limb([[-0.4, -15.6], [1.1, -12.3], [2.9, -8.9], [3.3, -5.3], [4.2, -1.3]], [4, 3.5, 2.5, 2.85, 1.5], BVD) + footFlat(4.2, BVD);
    s += crease('M1.8,-9.6 Q2.8,-10.3 3.9,-9.5', 0.28, 0.6);
    // dalsze ramię wysunięte w przód, dłoń otwarta (za tułowiem)
    s += rot(L, limb([[0.6, -23.9], [2.8, -23.1], [5, -22.6], [7.1, -22.5], [8.9, -22.6]], [2.9, 2.6, 2, 1.95, 1.4], 'url(#at-frg-vv)')
      + shape('M8.6,-23.3 Q10.2,-23.5 10.9,-23 Q11.1,-22.6 10.6,-22.3 L8.8,-21.9 Z', 'url(#at-frg-vv)')
      + crease('M5.1,-23.6 Q5.4,-22.7 5.1,-21.8', 0.24, 0.55));
    // bliższa noga cofnięta, pięta uniesiona
    s += limb([[0.9, -15.6], [-0.1, -12.2], [-1.6, -8.6], [-3, -5], [-4.2, -2]], [3.9, 3.4, 2.45, 2.75, 1.45]) + footPush(-0.8, BV);
    s += crease('M-.6,-9.4 Q-1.5,-8.5 -2.4,-8.8', 0.28, 0.65) + lit('M.2,-8.8 C-.6,-6.6 -1.4,-4.6 -2.4,-2.6 M2.2,-14.6 C1.6,-12.6 1,-11 .4,-9.6', 0.32, 0.65);
    // tors i fałda płaszcza na biodrach, zwisający koniec płaszcza przy dalszym biodrze
    s += shape('M-2.7,-16.9 C-3.8,-15.2 -4.2,-12.7 -4.1,-10.4 L-3.5,-10.9 L-3,-10.2 L-2.4,-10.8 L-1.9,-10.4 C-1.9,-12.6 -2,-14.8 -1.8,-16.6 Z', BVD)
      + crease('M-3.3,-14.6 C-3.6,-13 -3.6,-11.8 -3.5,-10.9 M-2.4,-14.4 C-2.5,-13 -2.5,-11.8 -2.4,-10.8', 0.26, 0.6);
    s += rot(L, torso());
    s += hips();
    // szyja z wpustem (głowa leży obok na ziemi)
    s += rot(L, limb([[0.7, -25.2], [0.9, -26], [1.05, -26.6]], [2.55, 2.3, 2.2])
      + '<ellipse cx="1.05" cy="-26.75" rx="1.15" ry=".46" fill="#2a1b0e" stroke="#9a7444" stroke-width=".3"/>'
      + lit('M2,-25.6 Q2.2,-26.1 2.1,-26.6', 0.26, 0.6));
    // bliższe ramię opuszczone w tył, pięść z otworem na rękojeść
    s += rot(L, limb([[1.5, -24.3], [1, -21.6], [0.3, -19], [-0.6, -16.8], [-1.4, -14.9]], [3.1, 2.7, 2.05, 2, 1.45])
      + lit('M2.9,-24 C2.6,-22 2,-20 1.2,-18.4 M.5,-17.6 C.1,-16.6 -.3,-15.8 -.8,-15', 0.3, 0.6)
      + '<ellipse cx="-1.75" cy="-14.25" rx="1.15" ry="1.02" fill="url(#at-frg-v)" stroke="#1e140a" stroke-width=".3"/>'
      + '<ellipse cx="-1.9" cy="-13.7" rx=".36" ry=".26" fill="#1a1006"/>');
    return s;
  }

  // ---------- rysunek miejsca ----------
  const WH = 86; // ściany hali z cokołem (px)
  const PZ = 62; // okap ganku od podwórza (płytki ganek: spod okapu widać ścianę do ok. 33 px)
  const SPOTS = [
    { x: 1.3, y: 5.2, face: 1, act: 'forge', work: 'hydria' },
    { x: 2.75, y: 4.35, face: 1, act: 'forge', work: 'helmet' },
    { x: 4.62, y: 3.0, face: -1, act: 'forge', work: 'shield' },
  ];

  function draw(x0, y0, A) {
    const K = AK.plot(A, x0, y0);
    const { P, poly, seg, shade } = K;
    const pieces = [];
    const add = (gx, gy, s) => pieces.push(K.piece(gx, gy, s));
    const ell = K.ell;
    const path = K.path;
    // Walec pionowy (piec, pniak, tygiel): podstawa w (x, y) ekranu, półosie rx × ry, wysokość h.
    const cyl = (x, y, rx, ry, h) => `M${n1(x - rx)},${n1(y - h)}L${n1(x - rx)},${n1(y)}A${n1(rx)},${n1(ry)} 0 0 0 ${n1(x + rx)},${n1(y)}L${n1(x + rx)},${n1(y - h)}A${n1(rx)},${n1(ry)} 0 0 0 ${n1(x - rx)},${n1(y - h)}Z`;
    const front = (x, y, rx, ry) => `M${n1(x - rx)},${n1(y)}A${n1(rx)},${n1(ry)} 0 0 0 ${n1(x + rx)},${n1(y)}`;
    const st = (c, w, extra = '') => ` fill="none" stroke="${c}" stroke-width="${w}"${extra}`;

    // ===================== teren (pod wszystkim) =====================
    let g = '';
    g += K.sh(0.25, 0.25, 3.5, 1.75, 62, 0.2) + K.sh(0.25, 2.0, 3.5, 0.72, 40, 0.14);
    // płyty z wapienia przed drzwiami hali (pole bruku [4,1,2,2])
    g += AK.slabs(K, 4.02, 1.02, 1.96, 1.96, { c: '#b7aa90', size: 0.5, along: 'y', vary: 0.06 });
    // ubita, okopcona ziemia wokół kowadeł i pieca; jaśniej wydeptana ścieżka od bramy
    for (const [gx, gy, r] of [[1.5, 4.95, 0.72], [2.98, 4.05, 0.7], [4.36, 3.22, 0.62], [2.75, 3.85, 0.66]]) {
      const [x, y] = P(gx, gy);
      g += ell([x, y], r * 45, r * 21, 'rgba(66,48,30,.16)') + ell([x + 4, y + 1], r * 26, r * 12, 'rgba(56,40,26,.13)');
    }
    for (const [gx, gy, r] of [[5.5, 4.5, 0.5], [4.6, 4.45, 0.55], [3.6, 4.6, 0.55], [2.6, 5.2, 0.5], [4.7, 3.75, 0.4], [4.6, 2.4, 0.42]]) g += ell(P(gx, gy), r * 45, r * 20, 'rgba(226,206,166,.2)');
    // cień pieca: walec rzuca miękki cień w lewo
    {
      const [x, y] = P(2.9, 3.33);
      g += `<path d="M${n1(x + 6)},${n1(y - 8)} C${n1(x - 20)},${n1(y - 11)} ${n1(x - 58)},${n1(y - 8)} ${n1(x - 70)},${n1(y)} C${n1(x - 60)},${n1(y + 9)} ${n1(x - 18)},${n1(y + 13)} ${n1(x + 10)},${n1(y + 8)} Z" fill="rgba(${SH},.19)"/>`;
    }
    // okruchy węgla przy pryzmie i pod piecem, krople brązu i grudki żużla przy paszczy
    for (const [gx, gy] of [[1.2, 3.62], [1.38, 3.74], [0.92, 3.8], [1.55, 3.55], [1.1, 4.0], [2.2, 3.92], [2.45, 4.22], [2.62, 3.86], [3.25, 3.86], [1.72, 3.92]]) g += ell(P(gx, gy), 1.4, 0.8, 'rgba(30,24,20,.52)');
    for (const [gx, gy, c] of [[2.66, 3.95, '#c99a45'], [2.82, 4.02, '#8a6125'], [3.0, 3.98, '#c99a45'], [2.55, 4.1, '#4a3a2c'], [3.14, 4.08, '#3a302a']]) g += ell(P(gx, gy), 1, 0.55, c);
    // cień kontaktowy u stóp ścian hali i pod słupami ganku
    g += seg(P(0.25, 2.0), P(3.75, 2.0), `rgba(${SH},.32)`, 3) + seg(P(3.75, 0.25), P(3.75, 2.0), `rgba(${SH},.28)`, 3);
    pieces.push(K.ground(g));

    // ===================== hala brązowni z gankiem =====================
    let s = '';
    s += AK.wall(K, 0.25, 0.25, 3.5, 1.75, WH, 'mudbrick', { dado: 'ochre', soot: true, seed: 41 });
    // tynk odpadł płatami: widać cegły suszone (przy tylnym narożu szczytu i na ścianie nad gankiem)
    const mudPatch = (side, at, a, b, z1, z2) => {
      const q = side === 'R' ? K.fR(at + 0.004, a, b, z1, z2) : K.fL(at + 0.004, a, b, z1, z2);
      let m = poly(q, side === 'R' ? '#9c7b52' : '#86683f');
      const rows = Math.round((z2 - z1) / 3.2);
      for (let r = 1; r < rows; r++) {
        const z = z1 + (r * (z2 - z1)) / rows;
        const p1 = side === 'R' ? P(at + 0.004, a, z) : P(a, at + 0.004, z);
        const p2 = side === 'R' ? P(at + 0.004, b, z) : P(b, at + 0.004, z);
        m += seg(p1, p2, 'rgba(60,40,20,.45)', 0.45);
      }
      return m + poly(q, 'none', ' stroke="rgba(235,226,207,.7)" stroke-width=".7"');
    };
    s += mudPatch('R', 3.75, 0.3, 0.52, 18, 30) + mudPatch('L', 2.0, 2.62, 2.92, 70, 77);
    // okienka wysoko w ścianie nad gankiem (światło i wywiew dymu z hali)
    for (const xa of [0.62, 1.44, 2.26, 3.08]) s += AK.win(K, 'L', 2.0, xa, xa + 0.22, 71, 9, { shut: 'open' });
    // szczyt hali od strony bruku: drzwi uchylone, w środku żar paleniska do wyżarzania
    s += K.box(3.75, 0.74, 0.17, 0.87, 2.4, '#a9a08c');
    s += AK.door(K, 'R', 3.75, 0.8, 1.55, 2.4, 50, { open: 0.6, frame: '#6e5134' });
    {
      // żar we wnętrzu: w ciemnym prześwicie uchylonego skrzydła, przy podłodze
      const W = 0.75 * K.U;
      const g2 = `<path class="glow" d="M${n1(W * 0.2)},-1 L${n1(W * 0.48)},-1 L${n1(W * 0.48)},-17 Q${n1(W * 0.34)},-22 ${n1(W * 0.2)},-15 Z" fill="url(#at-frg-hot)" opacity=".8"/>`;
      s += K.onR(3.751, 1.55, 2.4, g2);
    }
    for (const [ya, yb] of [[0.34, 0.56], [1.72, 1.92]]) s += AK.win(K, 'R', 3.75, ya, yb, 62, 10, { shut: ya < 1 ? 'half' : 'open' });
    // smugi sadzy nad drzwiami i okienkami
    s += poly(K.fR(3.752, 0.86, 1.5, 55, 74), 'url(#at-frg-smudge)') + poly(K.fR(3.752, 1.7, 1.94, 73, 84), 'url(#at-frg-smudge)');
    for (const xa of [0.62, 1.44, 2.26, 3.08]) s += poly(K.fL(2.002, xa - 0.02, xa + 0.24, 82, 86), 'rgba(40,30,22,.16)');
    s += poly(K.fL(2.002, 1.05, 2.25, 67, 86), 'url(#at-frg-smudge)');
    // drzwi z ganku do hali (otwarte na oścież)
    s += AK.door(K, 'L', 2.0, 0.46, 1.0, 0, 46, { open: 0.85, frame: '#6e5134' });

    // ściana pod gankiem: listwa z narzędziami i wota jak na kyliksie (widać je na prawo od pieca)
    {
      const IR = '#3a3c42';
      const IRL = '#787b83';
      const HW = '#6e4a2a';
      let t = `<rect x="0" y="0" width="44" height="2.1" fill="${C.woodD}"/><rect x="0" y="0" width="44" height=".6" fill="rgba(255,236,200,.22)"/>`;
      for (const u of [3, 8.6, 14, 20.6, 27.4, 36.2, 40.8]) t += `<circle cx="${u}" cy="2.7" r=".55" fill="#24170c"/>`;
      // ciężki młot do wyklepywania
      t += `<path d="M3,2.7 V13.4"${st(HW, 1.15, ' stroke-linecap="round"')}/><rect x=".5" y="12.3" width="5" height="2.7" rx=".5" fill="${IR}"/><path d="M.9,12.7 H5.1"${st(IRL, 0.4)}/>`;
      // cęgi kowalskie
      t += `<path d="M8.2,2.7 L9.7,10.6 L9,15.8 M9,2.7 L7.6,10.6 L8.2,15.8"${st(IR, 0.75, ' stroke-linecap="round" stroke-linejoin="round"')}/><circle cx="8.6" cy="5.2" r=".5" fill="${IRL}"/>`;
      // piła z prostym brzeszczotem (na dwóch kołkach), ząbki u dołu, rękojeść z prawej
      let teeth = 'M12.4,7';
      for (let u = 12.4; u < 20.4; u += 0.8) teeth += ` L${n1(u + 0.4)},7.8 L${n1(u + 0.8)},7`;
      t += `<path d="M12.2,4.6 H20.6 L20.8,7 H12.4 Z" fill="#8f9197" stroke="#4a4c52" stroke-width=".3"/><path d="${teeth}"${st('#55575d', 0.35)}/><rect x="20.4" y="3.8" width="2.6" height="3.9" rx=".8" fill="${HW}"/><path d="M14,3.1 L14,4.6 M20.6,3.1 L20.6,4.6"${st('#2a1a0e', 0.4)}/>`;
      // pilniki i tarnik
      t += `<rect x="26.9" y="2.9" width="1.1" height="9.4" rx=".3" fill="${IR}"/><path d="M27,4.4 h.9 M27,5.8 h.9 M27,7.2 h.9 M27,8.6 h.9 M27,10 h.9"${st(IRL, 0.3)}/><rect x="28.4" y="2.9" width=".8" height="7.6" rx=".3" fill="#55575d"/><rect x="28.25" y="2.6" width="1.1" height="1.6" rx=".3" fill="${HW}"/>`;
      // świder łukowy (łuk z cięciwą i wrzeciono)
      t += `<path d="M34.6,3 Q38.2,8.8 35.2,15.2"${st(HW, 0.95, ' stroke-linecap="round"')}/><path d="M34.7,3.2 L35.3,15"${st('#d6c69c', 0.3)}/><path d="M36.2,6.2 V13.6"${st(IR, 0.6)}/>`;
      // mały młotek do cyzelowania i punce
      t += `<path d="M40.8,2.7 V10.8"${st(HW, 0.85, ' stroke-linecap="round"')}/><rect x="39.4" y="10.1" width="2.9" height="1.7" rx=".4" fill="${IR}"/>`;
      t += `<path d="M24,3.4 V9.4 M25.1,3.4 V8.6"${st(IR, 0.55, ' stroke-linecap="round"')}/><path d="M23.4,3.2 H25.7"${st(HW, 0.9)}/>`;
      s += K.onL(2.002, 2.2, 22, t);
      // wota wyżej: pinakesy z postacią bez twarzy, maski brodate (jak na kyliksie), wieniec mirtowy na kołku
      let v = '';
      const nail = (u, y) => `<circle cx="${u}" cy="${y}" r=".5" fill="#24170c"/>`;
      const pinax = (u, w, h, figure) => `${nail(u + w / 2, -0.6)}<path d="M${n1(u + w / 2)},-.6 L${n1(u + 0.6)},1 M${n1(u + w / 2)},-.6 L${n1(u + w - 0.6)},1"${st('#5a4632', 0.3)}/>`
        + `<rect x="${u}" y="1" width="${w}" height="${h}" fill="#d9c9a4" stroke="#6b5232" stroke-width=".45"/>`
        + `<rect x="${n1(u + 0.6)}" y="1.6" width="${n1(w - 1.2)}" height="${n1(h - 1.2)}" fill="${figure === 'dark' ? '#e9dcc0' : '#2a2018'}"/>`
        + `<g transform="translate(${n1(u + w / 2)},${n1(1 + h - 0.8)})">${AK.fig(figure === 'dark' ? 'walk' : 'stand', h - 2, { c: figure === 'dark' ? '#2a2018' : C.clay, relief: false })}</g>`;
      const mask = (u) => `${nail(u, -0.6)}<path d="M${n1(u - 1.9)},1.2 C${n1(u - 2.2)},-.4 ${n1(u + 2.2)},-.4 ${n1(u + 1.9)},1.2 L${n1(u + 1.8)},3.4 C${n1(u + 1.6)},5.8 ${n1(u - 1.6)},5.8 ${n1(u - 1.8)},3.4 Z" fill="#b48a52" stroke="#5e4224" stroke-width=".4"/>`
        + `<path d="M${n1(u - 1.7)},3.4 C${n1(u - 1.2)},6.6 ${n1(u + 1.2)},6.6 ${n1(u + 1.7)},3.4 C${n1(u + 0.8)},4.2 ${n1(u - 0.8)},4.2 ${n1(u - 1.7)},3.4 Z" fill="#5e4224"/>`
        + `<ellipse cx="${n1(u - 0.75)}" cy="1.9" rx=".42" ry=".3" fill="#2a1a0c"/><ellipse cx="${n1(u + 0.75)}" cy="1.9" rx=".42" ry=".3" fill="#2a1a0c"/><path d="M${n1(u - 1.6)},.7 Q${n1(u)},-.1 ${n1(u + 1.6)},.7"${st('#e2c38a', 0.35, ' opacity=".7"')}/>`;
      v += pinax(0.6, 5.6, 4.6, 'light') + mask(9.4) + pinax(13, 6.2, 4.4, 'dark') + mask(23) + pinax(35.4, 5.2, 4.2, 'light');
      v += `${nail(27.2, -0.6)}<circle cx="27.2" cy="2.6" r="2.4"${st('#4e6a3a', 1.1)}/><circle cx="27.2" cy="2.6" r="2.4"${st('#7a9658', 0.4, ' stroke-dasharray=".7 .9"')}/><path d="M26.3,4.8 L25.8,7.4 M27.9,4.8 L28.4,7.2"${st('#8a4a32', 0.5)}/>`;
      s += K.onL(2.002, 2.22, 31.5, v);
      // brodata maska nad drzwiami hali od strony bruku (apotropaiczna, jak w warsztatach na wazach)
      s += K.onR(3.752, 1.27, 62, mask(3.3));
    }
    // cień pod dachem ganku na ścianie i na drzwiach
    s += poly(K.fL(2.003, 0.25, 3.75, 0, PZ - 2), 'url(#at-frg-shd)');
    // dach hali z dachówki (spadek ok. 14°), szczyt od strony bruku (+x)
    const RH = { x0: 0.25, y0: 0.25, x1: 3.75, y1: 2.0 };
    s += AK.roof(K, RH, WH, 'x', { wall: C.plaster });
    // okopcone dachówki nad piecem (dym bije w okap)
    {
      const z1 = AK.roofZ(RH, 'x', WH, 2.4, 2.06);
      const z2 = AK.roofZ(RH, 'x', WH, 2.4, 1.45);
      s += poly([P(1.1, 2.06, z1), P(2.5, 2.06, z1), P(2.25, 1.45, z2), P(1.35, 1.45, z2)], 'rgba(30,22,18,.15)');
    }
    // słupy ganku na kamiennych bazach, belka i dach pulpitowy opadający ku podwórzu
    for (const gx of [0.42, 2.04, 3.66]) s += AK.post(K, gx, 2.6, 0, PZ - 3, { axis: 'x', r: 1.8 });
    s += K.box(0.3, 2.55, 3.42, 0.1, 3, C.woodD, PZ - 3);
    for (const gx of [0.62, 1.1, 1.58, 2.24, 2.72, 3.2]) s += K.box(gx, 2.0, 0.05, 0.66, 1.6, shade(C.woodD, -0.1), PZ - 0.2);
    // dzban w cieniu przy słupie i sandały przy progu
    s += AK.amphora(K, 3.42, 2.5, 0.62, 'oinochoe');
    {
      const [sx, sy] = P(0.92, 2.3);
      s += `<path d="M${n1(sx - 3.6)},${n1(sy)} q1.4,-1.3 3,-.5 q-.6,1.3 -3,.5 Z M${n1(sx - 0.4)},${n1(sy + 1)} q1.4,-1.3 3,-.5 q-.6,1.3 -3,.5 Z" fill="#6b4a2e"/>`;
    }
    const RP = { x0: 0.25, y0: 2.06, x1: 3.75, y1: 2.66 };
    s += AK.roof(K, RP, PZ, 'x', { shed: true, end: 'none' });
    add(2.0, 1.5, s);

    // ===================== miech z dwóch skór koźlich na ramie, po prawej stronie pieca =====================
    {
      const [fx, fy] = P(2.9, 3.33);
      const BX = 3.5;
      const BY = 3.1;
      let b = K.sh(BX - 0.24, BY - 0.16, 0.48, 0.32, 10, 0.14);
      b += K.box(BX - 0.24, BY - 0.15, 0.48, 0.3, 3.2, C.woodD) + K.box(BX - 0.22, BY + 0.11, 0.44, 0.04, 6, shade(C.woodD, 0.08), 3.2);
      // gruszkowate worki z fałdami, drewniane klapy z otworem na dłoń, łapy skór od strony podwórza
      const bag = (gx, gy, k) => {
        const [x, y] = P(gx, gy, 3.2);
        return `<path d="M${n1(x - 6.2 * k)},${n1(y)} C${n1(x - 7.6 * k)},${n1(y - 5 * k)} ${n1(x - 4 * k)},${n1(y - 9.6 * k)} ${n1(x + 0.6 * k)},${n1(y - 9.4 * k)} C${n1(x + 5 * k)},${n1(y - 9 * k)} ${n1(x + 7 * k)},${n1(y - 4.4 * k)} ${n1(x + 6.4 * k)},${n1(y)} Q${n1(x)},${n1(y + 2.4 * k)} ${n1(x - 6.2 * k)},${n1(y)} Z" fill="url(#at-frg-lea)" stroke="#2c1d10" stroke-width=".45"/>`
          + `<path d="M${n1(x - 4 * k)},${n1(y - 2)} Q${n1(x - 2 * k)},${n1(y - 6 * k)} ${n1(x)},${n1(y - 7.6 * k)} M${n1(x + 1.4 * k)},${n1(y - 1.4)} Q${n1(x + 3 * k)},${n1(y - 5 * k)} ${n1(x + 4.6 * k)},${n1(y - 6 * k)}"${st('rgba(30,18,8,.55)', 0.45)}/>`
          + `<path d="M${n1(x + 3.2 * k)},${n1(y - 8.4 * k)} Q${n1(x + 4.4 * k)},${n1(y - 7.6 * k)} ${n1(x + 5.4 * k)},${n1(y - 5.4 * k)}"${st('rgba(236,206,156,.4)', 0.55)}/>`
          + `<path d="M${n1(x - 4.2 * k)},${n1(y - 8.6 * k)} L${n1(x + 3.6 * k)},${n1(y - 10.4 * k)}"${st(C.woodD, 1.5, ' stroke-linecap="round"')}/>`
          + `<path d="M${n1(x + 5.8 * k)},${n1(y - 6 * k)} l1.6,-1.8 M${n1(x + 6.3 * k)},${n1(y - 3 * k)} l1.8,-.6"${st('#4a3220', 0.9, ' stroke-linecap="round"')}/>`;
      };
      b += bag(BX + 0.1, BY - 0.08, 0.9) + bag(BX - 0.08, BY + 0.1, 0.95);
      // dysze z gliny od worków do otworu w prawym boku pieca
      const nz = [fx + 15.4, fy - 4.6];
      for (const [gx, gy] of [[BX - 0.06, BY - 0.12], [BX - 0.2, BY + 0.06]]) {
        const p = P(gx, gy, 6);
        b += seg(p, nz, '#7a5236', 2.1) + seg([p[0], p[1] - 0.6], [nz[0], nz[1] - 0.6], '#b08058', 0.7);
      }
      b += ell(nz, 1.9, 1.5, '#5e3a22');
      add(BX, BY, b);
    }

    // ===================== piec szybowy =====================
    {
      const [x, y] = P(2.9, 3.33);
      const rx = 17.6;
      const ry = 8.8;
      const H = 56; // trzon
      const ZT = 66; // nasada wylotu
      const ZO = 79; // wylot
      let f = '';
      // opaska z kamieni u stopy
      f += ell([x, y + 0.8], rx + 3.4, ry + 2, '#6f6758');
      for (let i = 0; i < 9; i++) {
        const t = Math.PI * (0.06 + (i / 8) * 0.88);
        const sx = x - Math.cos(t) * (rx + 1.6);
        const sy = y + 0.8 + Math.sin(t) * (ry + 1.1);
        f += ell([sx, sy], 2.6, 1.3, i % 2 ? '#9a917f' : '#8a8170', ' stroke="rgba(40,32,22,.35)" stroke-width=".35"');
      }
      // trzon z gliny w pierścieniach, lekko zwężony ku górze, na stopie z łamanego kamienia
      const rt = 14.8; // promień u góry trzonu
      const rAt = (z) => rx + ((rt - rx) * z) / H;
      const shaft = (z1, z2) => {
        const a = rAt(z1);
        const b = rAt(z2);
        return `M${n1(x - b)},${n1(y - z2)} L${n1(x - a)},${n1(y - z1)} A${n1(a)},${n1(a / 2)} 0 0 0 ${n1(x + a)},${n1(y - z1)} L${n1(x + b)},${n1(y - z2)} A${n1(b)},${n1(b / 2)} 0 0 0 ${n1(x - b)},${n1(y - z2)} Z`;
      };
      f += path(shaft(0, H), 'url(#at-frg-clay)');
      for (let r = 0; r < 2; r++) {
        for (let i = 0; i < 9; i++) {
          const t = Math.PI * (0.05 + ((i + r * 0.5) / 9) * 0.9);
          if (t > Math.PI * 0.96) continue;
          const k = Math.sin(t);
          const cx = x - Math.cos(t) * rx * 0.96;
          const cy = y + k * ry - 2 - r * 4;
          f += ell([cx, cy], 2.5 * (0.45 + 0.55 * k), 1.9, (i + r) % 3 ? '#8e8574' : '#a29884', ' stroke="rgba(36,28,18,.4)" stroke-width=".35"');
        }
      }
      for (const z of [6.2, 12.6, 19.4, 25.8, 32.6, 39.6, 46.2, 52.4]) {
        const r = rAt(z);
        f += `<path d="${front(x, y - z, r, r / 2)}"${st('rgba(50,28,14,.28)', 0.65)}/><path d="${front(x, y - z - 0.9, r, r / 2)}"${st('rgba(255,224,186,.11)', 0.5)}/>`;
      }
      // smugi palców w polepie, pęknięcia gliny i łaty świeżej polepy
      f += `<path d="M${n1(x - 8)},${n1(y - 8)} q-.4,6 .2,11 M${n1(x - 2)},${n1(y - 14)} q-.3,7 .3,13 M${n1(x + 5)},${n1(y - 6)} q.4,7 -.2,12 M${n1(x - 11)},${n1(y - 30)} q-.3,6 .2,10 M${n1(x + 1)},${n1(y - 40)} q.3,6 -.2,10"${st('rgba(60,34,18,.16)', 1.2, ' stroke-linecap="round"')}/>`;
      f += `<path d="M${n1(x + 6)},${n1(y - 30)} l1.2,4 -.8,3 1,4 M${n1(x - 9)},${n1(y - 44)} l-.6,3 1,2.6 M${n1(x + 11)},${n1(y - 12)} l.8,3.4"${st('rgba(40,22,10,.5)', 0.45, ' stroke-linejoin="round"')}/>`;
      f += ell([x + 9, y - 20], 3.2, 2.4, 'rgba(196,150,108,.5)') + ell([x - 4, y - 38], 2.6, 2, 'rgba(196,150,108,.4)');
      // sadza na górze trzonu
      f += path(shaft(28, H), 'url(#at-frg-soot)');
      // bark pieca zwężający się ku wylotowi
      const bark = `M${n1(x - rt)},${n1(y - H)} C${n1(x - rt)},${n1(y - H - 4.4)} ${n1(x - 8.4)},${n1(y - ZT + 1)} ${n1(x - 6.4)},${n1(y - ZT)} L${n1(x + 6.4)},${n1(y - ZT)} C${n1(x + 8.4)},${n1(y - ZT + 1)} ${n1(x + rt)},${n1(y - H - 4.4)} ${n1(x + rt)},${n1(y - H)} A${n1(rt)},${n1(rt / 2)} 0 0 1 ${n1(x - rt)},${n1(y - H)} Z`;
      f += path(bark, 'url(#at-frg-clay)') + path(bark, 'rgba(28,18,10,.42)');
      f += `<path d="${front(x, y - H, rt, rt / 2)}"${st('rgba(255,222,180,.16)', 0.8)}/>`;
      // krótki gliniany wylot z pogrubionym brzegiem
      f += path(cyl(x, y - ZT, 6.4, 3.1, ZO - ZT), 'url(#at-frg-clay)') + path(cyl(x, y - ZT, 6.4, 3.1, ZO - ZT), 'rgba(24,16,10,.5)');
      f += ell([x, y - ZO], 7, 3.4, '#6e4a32', ' stroke="#3a2416" stroke-width=".45"') + ell([x + 1, y - ZO - 0.4], 5.2, 1.6, 'rgba(255,214,170,.12)');
      f += ell([x, y - ZO + 0.2], 4.7, 2.2, '#1e1009');
      // otwór u podstawy od podwórza: gliniana warga, czarna czeluść, węgle
      const ox = x - 5.2;
      const oy = y + ry * Math.sqrt(1 - (5.2 / rx) ** 2) - 0.6;
      f += `<path d="M${n1(ox - 6.4)},${n1(oy + 0.8)} L${n1(ox - 6.2)},${n1(oy - 8)} Q${n1(ox - 6)},${n1(oy - 15.4)} ${n1(ox)},${n1(oy - 15.8)} Q${n1(ox + 6)},${n1(oy - 15.4)} ${n1(ox + 6.2)},${n1(oy - 8)} L${n1(ox + 6.4)},${n1(oy + 0.8)} Z" fill="#c09068" stroke="#5e3a22" stroke-width=".45"/>`;
      f += `<path d="M${n1(ox - 4.4)},${n1(oy + 0.4)} L${n1(ox - 4.3)},${n1(oy - 7.2)} Q${n1(ox - 4.1)},${n1(oy - 12.6)} ${n1(ox)},${n1(oy - 12.9)} Q${n1(ox + 4.1)},${n1(oy - 12.6)} ${n1(ox + 4.3)},${n1(oy - 7.2)} L${n1(ox + 4.4)},${n1(oy + 0.4)} Z" fill="#170b05"/>`;
      for (const [dx, dy, c] of [[-2.8, -1.4, '#ffcf6a'], [-1.2, -2.2, '#ff9a3a'], [0.4, -1.3, '#ffe08a'], [1.9, -2, '#ff9a3a'], [3, -1.1, '#ffcf6a'], [-0.4, -3.4, '#e86a24'], [1.2, -3.6, '#ffb347']]) f += ell([ox + dx, oy + dy], 1.4, 0.9, c);
      // pogrzebacz oparty o piec
      f += seg([x + 13, y + 5], [x + 17.4, y - 30], '#45474e', 1.1) + seg([x + 13, y + 5], [x + 10.6, y + 6.2], '#45474e', 1.1);
      // żywe na końcu: żar w otworze i w wylocie, poświata, iskry i dym (ruszają się, gdy ktoś pracuje)
      f += `<path class="glow" d="M${n1(ox - 4.2)},${n1(oy + 0.2)} L${n1(ox - 4.1)},${n1(oy - 7)} Q${n1(ox - 3.9)},${n1(oy - 12.3)} ${n1(ox)},${n1(oy - 12.6)} Q${n1(ox + 3.9)},${n1(oy - 12.3)} ${n1(ox + 4.1)},${n1(oy - 7)} L${n1(ox + 4.2)},${n1(oy + 0.2)} Z" fill="url(#at-frg-hot)"/>`;
      f += `<ellipse class="glow" cx="${n1(ox)}" cy="${n1(oy + 2)}" rx="14" ry="6" fill="url(#at-frg-halo)"/>`;
      f += `<ellipse class="glow" cx="${n1(x)}" cy="${n1(y - ZO + 0.3)}" rx="4.3" ry="1.9" fill="url(#at-frg-hot)"/>`;
      f += A.at([x, y - ZO - 1], '<g class="sparks"><circle class="spark" r="1"/><circle class="spark s2" r=".8"/><circle class="spark s3" r=".9"/><circle class="spark s4" r=".7"/></g>');
      f += A.smoke([x + 0.4, y - ZO - 3]);
      add(2.9, 3.33, f);
    }

    // ===================== kowadła na pniakach z robotą z brązu =====================
    // Wierzch roboty ok. 14.5–15.5 px nad ziemią i ok. 21 px przed stopami: tam trafia obuch młota (A1, PROSBY).
    // Pniak: rozszerzony u nasady (korzenie), kora w podłużnych bruzdach, na wierzchu słoje i pęknięcia.
    const stump = (x, y, rx, h) => {
      const ry = rx * 0.5;
      let t = `<path d="M${n1(x - rx)},${n1(y - h)} C${n1(x - rx)},${n1(y - h * 0.4)} ${n1(x - rx * 1.06)},${n1(y - 1.4)} ${n1(x - rx * 1.32)},${n1(y + 0.5)} Q${n1(x - rx * 0.5)},${n1(y + ry * 1.3)} ${n1(x)},${n1(y + ry * 1.08)} Q${n1(x + rx * 0.5)},${n1(y + ry * 1.3)} ${n1(x + rx * 1.28)},${n1(y + 0.4)} C${n1(x + rx * 1.05)},${n1(y - 1.4)} ${n1(x + rx)},${n1(y - h * 0.4)} ${n1(x + rx)},${n1(y - h)} A${n1(rx)},${n1(ry)} 0 0 0 ${n1(x - rx)},${n1(y - h)} Z" fill="url(#at-frg-stump)" stroke="#2e1c0c" stroke-width=".35"/>`;
      let bark = '';
      for (const [f, k] of [[-0.78, 0.8], [-0.42, 1], [-0.05, 0.9], [0.32, 1], [0.66, 0.85]]) {
        const bx = x + rx * f;
        const by = y - h + ry * Math.sqrt(1 - f * f) + 0.7;
        bark += `M${n1(bx)},${n1(by)} q${n1(0.5 + f * 0.3)},${n1(h * 0.3)} ${n1(f * 0.6)},${n1((h - 1) * k)}`;
      }
      t += `<path d="${bark}"${st('rgba(26,15,6,.5)', 0.45, ' stroke-linecap="round"')}/>`;
      t += `<path d="M${n1(x + rx * 0.82)},${n1(y - h + ry * 0.6)} q.3,${n1(h * 0.4)} -.1,${n1(h * 0.7)}"${st('rgba(236,200,150,.3)', 0.6)}/>`;
      t += ell([x, y - h], rx, ry, '#c29867', ' stroke="#6b4421" stroke-width=".4"');
      t += ell([x + 0.3, y - h + 0.1], rx * 0.64, ry * 0.62, 'none', ' stroke="rgba(110,70,36,.42)" stroke-width=".35"') + ell([x + 0.5, y - h + 0.15], rx * 0.3, ry * 0.3, 'none', ' stroke="rgba(110,70,36,.5)" stroke-width=".35"');
      t += `<path d="M${n1(x + 0.5)},${n1(y - h + 0.15)} L${n1(x - rx * 0.7)},${n1(y - h - ry * 0.3)} M${n1(x + 0.5)},${n1(y - h + 0.15)} L${n1(x + rx * 0.4)},${n1(y - h + ry * 0.8)}"${st('rgba(80,50,24,.55)', 0.35)}/>`;
      return t;
    };
    const anvil = (gx, gy, work) => {
      const [x, y] = P(gx, gy);
      let a = ell([x - 3, y + 0.6], 10, 3.6, `rgba(${SH},.3)`);
      const sh = work === 'shield' ? 8.6 : work === 'hydria' ? 6.6 : 7.6;
      const srx = work === 'shield' ? 6.4 : 5.6;
      a += stump(x, y, srx, sh);
      if (work === 'helmet') {
        // grzybek (kowadełko-stawka) wbity w pniak, na nim hełm attycki z policzkami, bez grzebienia i znaków
        a += `<path d="M${n1(x - 0.8)},${n1(y - sh)} L${n1(x - 0.8)},${n1(y - sh - 2.2)} L${n1(x + 0.8)},${n1(y - sh - 2.2)} L${n1(x + 0.8)},${n1(y - sh)} Z" fill="url(#at-frg-iron)"/>`;
        const hb = y - sh - 2;
        a += `<path d="M${n1(x - 5.4)},${n1(hb)} C${n1(x - 5.8)},${n1(hb - 4.2)} ${n1(x - 2.6)},${n1(hb - 6.2)} ${n1(x + 0.6)},${n1(hb - 6.1)} C${n1(x + 3.8)},${n1(hb - 6)} ${n1(x + 5.6)},${n1(hb - 3.8)} ${n1(x + 5.2)},${n1(hb - 1.6)} L${n1(x + 5.6)},${n1(hb - 1.2)} L${n1(x + 4.2)},${n1(hb + 1.6)} L${n1(x + 2.6)},${n1(hb + 1.8)} L${n1(x + 2.2)},${n1(hb - 0.4)} L${n1(x - 1)},${n1(hb - 0.4)} L${n1(x - 2.2)},${n1(hb + 0.5)} L${n1(x - 5.9)},${n1(hb + 0.9)} Z" fill="url(#at-kit-brz)" stroke="#6e4a1c" stroke-width=".45" stroke-linejoin="round"/>`;
        a += `<path d="M${n1(x - 4.6)},${n1(hb - 2.6)} C${n1(x - 2.4)},${n1(hb - 3.6)} ${n1(x + 2.4)},${n1(hb - 3.6)} ${n1(x + 5)},${n1(hb - 2)}"${st('#7a5420', 0.5)}/><path d="M${n1(x + 1)},${n1(hb - 5.3)} C${n1(x + 3)},${n1(hb - 5.2)} ${n1(x + 4.4)},${n1(hb - 4)} ${n1(x + 4.7)},${n1(hb - 2.8)}"${st('#f4d898', 0.55, ' stroke-linecap="round"')}/>`;
      } else if (work === 'hydria') {
        // worek z piaskiem na pniaku, na nim leżąca hydria z brązu (brzusiec do wyklepania)
        a += `<path d="M${n1(x - 5.4)},${n1(y - sh)} Q${n1(x)},${n1(y - sh - 3.2)} ${n1(x + 5.4)},${n1(y - sh)} Q${n1(x)},${n1(y - sh + 2)} ${n1(x - 5.4)},${n1(y - sh)} Z" fill="#9c8462" stroke="#5a4a32" stroke-width=".4"/>`;
        const hb = y - sh - 1.2;
        a += `<path d="M${n1(x - 6.4)},${n1(hb - 3.4)} C${n1(x - 6.6)},${n1(hb - 7.4)} ${n1(x - 2)},${n1(hb - 8.6)} ${n1(x + 1.4)},${n1(hb - 8)} C${n1(x + 3.4)},${n1(hb - 7.6)} ${n1(x + 4.6)},${n1(hb - 6.4)} ${n1(x + 5.2)},${n1(hb - 5.8)} L${n1(x + 7.8)},${n1(hb - 5.6)} L${n1(x + 7.8)},${n1(hb - 2)} L${n1(x + 5.2)},${n1(hb - 1.8)} C${n1(x + 4.4)},${n1(hb - 0.4)} ${n1(x + 2)},${n1(hb + 0.4)} ${n1(x - 1.4)},${n1(hb + 0.2)} C${n1(x - 4.8)},${n1(hb)} ${n1(x - 6.3)},${n1(hb - 1.4)} ${n1(x - 6.4)},${n1(hb - 3.4)} Z" fill="url(#at-kit-brz)" stroke="#6e4a1c" stroke-width=".45" stroke-linejoin="round"/>`;
        a += ell([x + 7.9, hb - 3.8], 0.9, 2, '#5e3f17') + `<path d="M${n1(x - 2)},${n1(hb - 8.3)} Q${n1(x - 0.6)},${n1(hb - 11.4)} ${n1(x + 1.8)},${n1(hb - 8.1)}"${st('#7a5420', 0.9, ' stroke-linecap="round"')}/>`;
        a += `<path d="M${n1(x - 4.8)},${n1(hb - 6.4)} C${n1(x - 2.6)},${n1(hb - 7.8)} ${n1(x + 0.6)},${n1(hb - 7.8)} ${n1(x + 3.2)},${n1(hb - 6.8)}"${st('#f4d898', 0.6, ' stroke-linecap="round"')}/><path d="M${n1(x - 1)},${n1(hb - 3.6)} q1,1 2.2,0"${st('#6e4a1c', 0.5)}/>`;
      } else {
        // okucie tarczy z brązu wypukłą stroną do góry: szerokie płaskie obrzeże i misa, ślady klepania, bez znaków
        const rz = y - sh - 0.4; // obrzeże
        const R = 11.6;
        a += `<path d="M${n1(x - R)},${n1(rz)} A${n1(R)},${n1(R * 0.47)} 0 0 0 ${n1(x + R)},${n1(rz)} L${n1(x + R)},${n1(rz - 1.1)} A${n1(R)},${n1(R * 0.47)} 0 0 1 ${n1(x - R)},${n1(rz - 1.1)} Z" fill="#6e4a1c"/>`;
        a += ell([x, rz - 1.1], R, R * 0.47, 'url(#at-kit-brz)', ' stroke="#5e3f17" stroke-width=".45"');
        // misa: kopuła wznosi się do ok. 14.8 px (tu trafia obuch)
        const r2 = 8.2;
        a += `<path d="M${n1(x - r2)},${n1(rz - 1.6)} C${n1(x - r2 * 0.9)},${n1(rz - 7)} ${n1(x + r2 * 0.9)},${n1(rz - 7)} ${n1(x + r2)},${n1(rz - 1.6)} A${n1(r2)},${n1(r2 * 0.47)} 0 0 1 ${n1(x - r2)},${n1(rz - 1.6)} Z" fill="url(#at-kit-brz)" stroke="#6e4a1c" stroke-width=".4"/>`;
        a += `<path d="M${n1(x - r2)},${n1(rz - 1.6)} A${n1(r2)},${n1(r2 * 0.47)} 0 0 0 ${n1(x + r2)},${n1(rz - 1.6)}"${st('#5e3f17', 0.5, ' opacity=".7"')}/>`;
        a += `<path d="M${n1(x + 1)},${n1(rz - 6.1)} C${n1(x + 4)},${n1(rz - 5.9)} ${n1(x + 6.4)},${n1(rz - 4.4)} ${n1(x + 7.4)},${n1(rz - 2.8)}"${st('#f6dc9e', 0.65, ' stroke-linecap="round"')}/>`;
        let marks = '';
        for (const [dx, dy] of [[-4.4, -2.6], [-2, -3.8], [0.8, -4.3], [3.4, -3.6], [-3.2, -1.2], [5.6, -2.2], [-6.4, 0.8], [8.6, -0.2], [2, 1.6]]) marks += `M${n1(x + dx - 0.6)},${n1(rz + dy)} q.6,-.4 1.2,0 `;
        a += `<path d="${marks}"${st('rgba(94,63,23,.55)', 0.35)}/>`;
      }
      return a;
    };
    for (const sp of SPOTS) {
      const ax = sp.face > 0 ? sp.x + 0.32 : sp.x - 0.36;
      const ay = sp.face > 0 ? sp.y - 0.36 : sp.y + 0.32;
      add(ax, ay, anvil(ax, ay, sp.work));
    }

    // Malowany rekwizyt (AT_IMG pr-*, jeden arkusz w rzucie mapy): szerokość w px mapy, dół obrazu w (cx, by).
    const prop = (key, cx, by, W) => {
      const im = window.AT_IMG?.[key];
      if (!im) return '';
      const H = (W * im[1]) / im[0];
      return `<image href="${im[2]}" x="${n1(cx - W / 2)}" y="${n1(by - H)}" width="${n1(W)}" height="${n1(H)}" preserveAspectRatio="none"/>`;
    };

    // ===================== pryzma węgla drzewnego i kosz =====================
    if (window.AT_IMG?.['pr-coal'] && window.AT_IMG?.['pr-basket']) {
      const [x, y] = P(0.95, 3.35);
      let c = ell([x - 4, y + 1], 19, 6.5, `rgba(${SH},.26)`) + prop('pr-coal', x - 1, y + 7.5, 34);
      const [bx, bw] = P(0.3, 3.78);
      c += ell([bx - 2, bw + 0.5], 8, 3.2, `rgba(${SH},.26)`) + prop('pr-basket', bx, bw + 3, 15);
      add(0.95, 3.35, c);
    } else {
      const [x, y] = P(0.95, 3.35);
      let c = ell([x - 4, y + 1], 19, 6.5, `rgba(${SH},.26)`);
      c += path(`M${n1(x - 19)},${n1(y + 1)} Q${n1(x - 13)},${n1(y - 12)} ${n1(x - 2)},${n1(y - 14)} Q${n1(x + 10)},${n1(y - 12)} ${n1(x + 18)},${n1(y + 2)} Q${n1(x)},${n1(y + 8)} ${n1(x - 19)},${n1(y + 1)} Z`, '#29241f');
      c += path(`M${n1(x - 2)},${n1(y - 14)} Q${n1(x + 10)},${n1(y - 12)} ${n1(x + 18)},${n1(y + 2)} Q${n1(x + 9)},${n1(y + 6)} ${n1(x + 2)},${n1(y + 6)} Q${n1(x + 4)},${n1(y - 5)} ${n1(x - 2)},${n1(y - 14)} Z`, '#3a342f');
      for (const [dx, dy] of [[-10, -4], [-5, -10], [3, -8], [9, -2], [-13, 0], [0, -3], [12, 1], [-6, 2], [5, 3], [-2, -12], [7, -6]]) c += `<path d="M${n1(x + dx - 1.6)},${n1(y + dy)}l1.6,-1.4l1.8,1l-.6,1.5z" fill="#5f5953"/>`;
      // drewniana łopatka wbita w pryzmę
      c += seg([x + 6, y - 6], [x + 15, y - 22], '#7a5530', 1.3) + path(`M${n1(x + 3.4)},${n1(y - 5.4)} L${n1(x + 8.4)},${n1(y - 7.6)} L${n1(x + 7.4)},${n1(y - 2.2)} L${n1(x + 3.8)},${n1(y - 1.6)} Z`, '#8b5a2b');
      // kosz z witek pełen węgla
      const [bx, bw] = P(0.3, 3.78);
      c += ell([bx - 2, bw + 0.5], 8, 3.2, `rgba(${SH},.26)`) + path(`M${n1(bx - 6.5)},${n1(bw - 11)}L${n1(bx - 5)},${n1(bw)}Q${n1(bx)},${n1(bw + 2.6)} ${n1(bx + 5)},${n1(bw)}L${n1(bx + 6.5)},${n1(bw - 11)}Z`, '#9b7a45');
      for (let k = -4.5; k <= 4.5; k += 2.25) c += seg([bx + k, bw - 10.5], [bx + k * 0.8, bw + 1], '#6e5428', 0.6);
      c += seg([bx - 6, bw - 5.5], [bx + 6, bw - 5.5], '#6e5428', 0.7) + ell([bx, bw - 11], 6.5, 2.8, '#2a2622') + ell([bx + 1.2, bw - 11.6], 3, 1, '#4a443e');
      add(0.95, 3.35, c);
    }
    // pithos z wodą do studzenia (zamiast beczki) i czerpak
    {
      let c = AK.amphora(K, 0.16, 3.02, 0.72, 'pithos');
      const [x, y] = P(0.16, 3.02);
      c += ell([x, y - 22], 4.4, 1.6, 'url(#at-kit-water)') + ell([x + 1.2, y - 22.3], 1.6, 0.4, 'rgba(255,255,255,.45)');
      c += seg([x + 2, y - 22], [x + 6.4, y - 30], '#7a5530', 0.9) + ell([x + 1.3, y - 21.6], 1.6, 0.8, '#7a5530');
      add(0.16, 3.02, c);
    }

    // ===================== posąg wojownika w składaniu (tylny prawy róg) =====================
    {
      const SX = 4.95;
      const SY = 0.5;
      let c = K.sh(4.66, 0.3, 0.6, 0.42, 26, 0.18);
      // rusztowanie: dwa drągi za posągiem, poprzeczka z linami
      const pL = [4.5, 0.82];
      const pR = [5.28, 0.06];
      const top = 70;
      for (const [gx, gy] of [pL, pR]) {
        const b = P(gx, gy);
        const t = P(gx, gy, top);
        c += ell([b[0] - 1, b[1] + 0.4], 2.4, 1, `rgba(${SH},.3)`) + seg(b, t, '#6b4a2a', 2.1) + seg([b[0] + 0.6, b[1]], [t[0] + 0.6, t[1]], '#9a6c3e', 0.6);
      }
      const cA = P(pL[0], pL[1], 54);
      const cB = P(pR[0], pR[1], 54);
      c += seg(cA, cB, '#6b4a2a', 1.8) + seg([cA[0], cA[1] - 0.6], [cB[0], cB[1] - 0.6], '#9a6c3e', 0.5);
      for (const p of [cA, cB]) c += `<path d="M${n1(p[0] - 1.6)},${n1(p[1] - 1)} l3.2,1.6 M${n1(p[0] - 1.6)},${n1(p[1] + 0.6)} l3.2,1.6"${st('#c8b48a', 0.6)}/>`;
      // niski podest z porosu, kliny pod stopami
      c += K.box(4.64, 0.28, 0.62, 0.44, 6, C.poros) + K.poly(K.topQ(4.66, 0.3, 5.24, 0.7, 6), 'rgba(255,250,236,.12)');
      // posąg z brązu w skali 2 (kanon 7)
      const b = P(SX, SY, 6);
      // malowany tułów bez głowy (AT_IMG['sta-torso'], szyja ok. 50 px nad podestem), wektor to zapas
      const timg = window.AT_IMG?.['sta-torso'];
      if (timg) {
        const H = 51;
        const W = (H * timg[0]) / timg[1];
        c += ell([b[0] - 1, b[1] + 0.4], 9, 1.6, 'rgba(18,12,6,.3)')
          + `<image href="${timg[2]}" x="${n1(b[0] + 0.5 - W / 2)}" y="${n1(b[1] + 0.8 - H)}" width="${n1(W)}" height="${H}" preserveAspectRatio="none"/>`;
      } else c += `<g transform="translate(${n1(b[0])},${n1(b[1])}) scale(2)">${warrior()}</g>`;
      // liny od poprzeczki do barków (posąg przywiązany do rusztowania)
      const sh1 = [b[0] - 2, b[1] - 47];
      c += `<path d="M${n1(cA[0] + 6)},${n1(cA[1] - 2)} Q${n1(sh1[0] - 4)},${n1(sh1[1] - 3)} ${n1(sh1[0])},${n1(sh1[1])}"${st('#c8b48a', 0.55)}/>`;
      add(SX, SY, c);
      // głowa leży obok na ziemi, na złożonym worku (jak na kyliksie)
      const [hx, hy] = P(5.58, 0.76);
      let h = ell([hx - 2, hy + 0.6], 9, 3, `rgba(${SH},.28)`);
      h += path(`M${n1(hx - 7)},${n1(hy)} Q${n1(hx - 6)},${n1(hy - 3)} ${n1(hx)},${n1(hy - 3.4)} Q${n1(hx + 6)},${n1(hy - 3)} ${n1(hx + 7)},${n1(hy)} Q${n1(hx)},${n1(hy + 3)} ${n1(hx - 7)},${n1(hy)} Z`, '#a8946c', ' stroke="#6a5a3e" stroke-width=".4"');
      const himg = window.AT_IMG?.['sta-head'];
      if (himg) {
        const HW = 15;
        const HH = (HW * himg[1]) / himg[0];
        h += `<image href="${himg[2]}" x="${n1(hx - HW / 2)}" y="${n1(hy - 1.2 - HH)}" width="${HW}" height="${n1(HH)}" preserveAspectRatio="none"/>`;
      } else h += `<g transform="translate(${n1(hx - 0.5)},${n1(hy - 1.6)}) rotate(-14) scale(2) translate(-1,25.7)">${bronzeHead()}</g>`;
      add(5.58, 0.76, h);
    }

    // ===================== skrzynia z miedzią i gotową robotą =====================
    {
      const gx = 5.32;
      const gy = 1.28;
      let c = K.sh(gx, gy, 0.52, 0.36, 14, 0.18);
      c += K.box(gx, gy, 0.52, 0.36, 10, C.wood) + K.poly(K.fL(gy + 0.36, gx, gx + 0.52, 4.5, 5.8), C.iron) + K.poly(K.fR(gx + 0.52, gy, gy + 0.36, 4.5, 5.8), shade(C.iron, 0.1));
      // placki miedzi (płasko-wypukłe) i sztabki cyny
      for (const [dx, dy] of [[0.12, 0.1], [0.28, 0.08], [0.18, 0.24]]) {
        const [x, y] = P(gx + dx, gy + dy, 10);
        c += path(`M${n1(x - 4)},${n1(y)} Q${n1(x)},${n1(y - 3.6)} ${n1(x + 4)},${n1(y)} Q${n1(x)},${n1(y + 1.6)} ${n1(x - 4)},${n1(y)} Z`, '#a8562e', ' stroke="#5e2a12" stroke-width=".4"') + `<path d="M${n1(x - 1.6)},${n1(y - 2)} Q${n1(x + 0.6)},${n1(y - 2.6)} ${n1(x + 2.4)},${n1(y - 1.4)}"${st('#e09a6a', 0.5)}/>`;
      }
      for (let k = 0; k < 2; k++) c += K.box(gx + 0.36 + k * 0.06, gy + 0.06, 0.04, 0.24, 2, '#a4a8ae', 10);
      // gotowa oinochoe z brązu obok skrzyni
      c += AK.amphora(K, gx + 0.72, gy + 0.2, 0.9, 'oinochoe', { c: '#b98a3c' });
      add(gx + 0.3, gy + 0.2, c);
    }

    // ===================== w przednim prawym rogu tylko niskie rzeczy: tygle, formy, sztaby =====================
    {
      let c = ell(P(4.95, 5.55), 34, 9, 'rgba(160,140,100,.28)');
      // tygle z grubej gliny z naciekami brązu, łyżka do lania
      for (const [gx, gy, k] of [[4.38, 5.42, 1.35], [4.64, 5.64, 1.1]]) {
        const [x, y] = P(gx, gy);
        c += ell([x - 1.4, y + 0.5], 4.6 * k, 1.8 * k, `rgba(${SH},.3)`);
        c += path(`M${n1(x - 3.6 * k)},${n1(y - 5.6 * k)} L${n1(x - 2.8 * k)},${n1(y)} Q${n1(x)},${n1(y + 1.4 * k)} ${n1(x + 2.8 * k)},${n1(y)} L${n1(x + 3.6 * k)},${n1(y - 5.6 * k)} Z`, '#8d6a50', ' stroke="#4a3626" stroke-width=".35"');
        c += ell([x, y - 5.6 * k], 3.6 * k, 1.4 * k, '#3a2a1e') + ell([x + 0.4, y - 5.7 * k], 2.4 * k, 0.8 * k, '#b98a3c') + `<path d="M${n1(x + 3.4 * k)},${n1(y - 5.2 * k)} q1.2,.4 1.4,2"${st('#a87a3a', 0.6)}/>`;
      }
      // dwuczęściowa forma z gliny (jedna połowa otwarta, wnęka posążka) i lejek wlewowy
      {
        const [x, y] = P(5.1, 5.46);
        c += ell([x - 2, y + 0.6], 7, 2.4, `rgba(${SH},.28)`);
        c += path(`M${n1(x - 6)},${n1(y - 1)} L${n1(x - 5.4)},${n1(y - 4.8)} L${n1(x + 0.2)},${n1(y - 6.6)} L${n1(x + 0.6)},${n1(y - 2.6)} Z`, '#b99a76', ' stroke="#6a5440" stroke-width=".4"');
        c += path(`M${n1(x - 4.2)},${n1(y - 2.4)} Q${n1(x - 3.4)},${n1(y - 5.4)} ${n1(x - 1.8)},${n1(y - 5.8)} Q${n1(x - 0.8)},${n1(y - 4.2)} ${n1(x - 1.4)},${n1(y - 2.6)} Z`, '#5a4432');
        c += path(`M${n1(x + 1.2)},${n1(y - 0.6)} L${n1(x + 1.6)},${n1(y - 4.6)} L${n1(x + 6.8)},${n1(y - 6.2)} L${n1(x + 6.4)},${n1(y - 2.2)} Z`, '#a98a66', ' stroke="#6a5440" stroke-width=".4"');
        c += path(`M${n1(x + 3.2)},${n1(y - 5.6)} L${n1(x + 5.6)},${n1(y - 6.4)} L${n1(x + 4.6)},${n1(y - 8.4)} Z`, '#c4a882', ' stroke="#6a5440" stroke-width=".35"');
      }
      // placki miedzi i sztabki cyny na ziemi
      for (const [gx, gy] of [[5.56, 5.32], [5.7, 5.5]]) {
        const [x, y] = P(gx, gy);
        c += path(`M${n1(x - 3.6)},${n1(y)} Q${n1(x)},${n1(y - 3)} ${n1(x + 3.6)},${n1(y)} Q${n1(x)},${n1(y + 1.4)} ${n1(x - 3.6)},${n1(y)} Z`, '#a8562e', ' stroke="#5e2a12" stroke-width=".4"');
      }
      for (let k = 0; k < 3; k++) c += K.box(5.34 + k * 0.05, 5.7 - k * 0.04, 0.3, 0.05, 1.6 + (k === 1 ? 1.6 : 0), k === 1 ? '#b4b8be' : '#9ea2a8');
      add(5.0, 5.5, c);
    }
    // ===================== stos polan i pniak z siekierą (lewy przedni róg) =====================
    if (window.AT_IMG?.['pr-logs'] && window.AT_IMG?.['pr-stump']) {
      const [lx, ly] = P(0.5, 5.65);
      let c = ell([lx, ly], 17, 5, `rgba(${SH},.24)`) + prop('pr-logs', lx + 1, ly + 6.5, 32);
      const [px, py] = P(0.86, 5.84);
      c += ell([px - 1.5, py + 0.6], 7, 2.6, `rgba(${SH},.26)`) + prop('pr-stump', px + 1.2, py + 3, 14);
      add(0.62, 5.68, c);
    } else {
      let c = ell(P(0.5, 5.65), 17, 5, `rgba(${SH},.24)`);
      for (let r = 0; r < 3; r++) {
        for (let k = 0; k < 4 - r; k++) {
          const gx = 0.2 + k * 0.17 + r * 0.085;
          const p = P(gx, 5.6, 3 + r * 5.2);
          c += `<rect x="${n1(p[0] - 6.5)}" y="${n1(p[1] - 2.7)}" width="13" height="5.4" rx="2.6" fill="${(k + r) % 2 ? '#7a5230' : '#6b4626'}" transform="rotate(26.6 ${n1(p[0])} ${n1(p[1])})"/>`;
          c += ell(P(gx + 0.12, 5.6, 3 + r * 5.2), 2.2, 2.6, '#c79a62', ' stroke="#7a5230" stroke-width=".5"');
        }
      }
      const [px, py] = P(0.86, 5.84);
      c += path(cyl(px, py, 5, 2.5, 6), 'url(#at-frg-stump)') + ell([px, py - 6], 5, 2.5, '#c79a62', ' stroke="#7a5230" stroke-width=".4"');
      c += seg([px + 1, py - 6], [px + 7, py - 17], '#6b4a2a', 1.4) + path(`M${n1(px - 1)},${n1(py - 5.5)}L${n1(px + 3)},${n1(py - 9)}L${n1(px + 2)},${n1(py - 5)}Z`, C.iron);
      add(0.62, 5.68, c);
    }
    return pieces;
  }

  try {
    for (const k of ['plot', 'wall', 'roof', 'roofZ', 'door', 'win', 'post', 'slabs', 'amphora', 'fig']) {
      if (typeof AK[k] !== 'function') throw new Error(`brak AtKit.${k}`);
    }
    if (!/id="at-frg-clay"/.test(ART.DEFS || '')) ART.DEFS = (ART.DEFS || '') + DEFS;
    // próbny rysunek (poniżej 1 ms): gdy zestaw rzuca w trakcie rysowania, zostaje moduł Antyku
    const probe = draw(0, 0, ART);
    if (!Array.isArray(probe) || !probe.length || probe.some((q) => !q || typeof q.s !== 'string')) throw new Error('pusty rysunek');
    // wyjątek w rysunku na mapie: raz do konsoli, a w tym miejscu zostaje rysunek Antyku
    const base = (window.Places || {}).forge;
    let failed = false;
    const safeDraw = (x0, y0, A) => {
      try {
        return draw(x0, y0, A);
      } catch (e) {
        if (!failed) console.error('[ateny] Brązownia: błąd rysunku, zostaje rysunek Antyku', e);
        failed = true;
        return base && typeof base.draw === 'function' ? base.draw(x0, y0, A) : [];
      }
    };
    (window.Places = window.Places || {}).forge = {
      name: 'Brązownia',
      sub: 'pisanie kodu',
      plot: [6, 6],
      // kolejność ma znaczenie: silnik maluje prostokąty po kolei (ostatni wygrywa) — najpierw podwórze, potem bruk
      ground: [{ rect: [0, 0, 6, 6], type: 'dirt' }, { rect: [4, 1, 2, 2], type: 'paved' }],
      block: [[0, 0, 4, 3], [2, 3, 2, 1], [0, 3, 2, 1], [4, 0, 2, 1], [5, 1, 1, 1], [1, 4, 1, 1], [4, 5, 2, 1], [0, 5, 1, 1]],
      door: [5, 4],
      spots: SPOTS.map(({ x, y, face, act }) => ({ x, y, face, act })),
      sign: [3.2, 0.9, 112],
      draw: safeDraw,
    };
  } catch (e) {
    console.warn('[ateny] Brązownia: zestaw miejsc niekompletny — zostaje Kuźnia Antyku', e);
  }
})();
