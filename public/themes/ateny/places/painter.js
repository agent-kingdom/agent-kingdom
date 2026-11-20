'use strict';
// Ateny: Pracownia waz (painter) — warsztat garncarza i malarza waz w Kerameikosie, ok. 410 p.n.e. Dom z cegły
// suszonej pod tynkiem z czerwonym cokołem, ganek in antis na drewnianych słupach (szczyt od podwórza), pod nim
// półki z suszącymi się naczyniami z surowej gliny; obok gliniana kopuła pieca garncarskiego z kanałem palenia.
// Malarze malują na podwórzu przy obrotowych stojakach: krater czerwonofigurowy, biała lekyta, malowany pinaks na
// sztaludze. Geometria (działka, nawierzchnie, pola zablokowane, drzwi, stanowiska, kotwica tabliczki) jest 1:1
// z Pracowni malarza Antyku; zmieniają się rysunek, nazwa i wysokość tabliczki (.ai/ateny/BIBLIA.md §2.0, §2.6).
// Rysuje na zestawie window.AtKit (places/kit.js); bez niego zostaje moduł Antyku. Definicje SVG: at-pnt-.
(() => {
  const AK = window.AtKit;
  const ART = window.Art;
  if (!AK || !ART || typeof AK.plot !== 'function') return;
  const { C } = AK;
  const SH = AK.SH;
  const n1 = ART.n1;

  // ---------- definicje (raz w A.DEFS; przedrostek at-pnt-) ----------
  const lin = (id, stops, attrs = 'x1="0" x2="1"') => `<linearGradient id="${id}" ${attrs}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
  const DEFS = ''
    // kopuła pieca: wypalona glina, światło z prawej u góry
    + '<radialGradient id="at-pnt-kiln" cx=".68" cy=".3" r=".86"><stop offset="0" stop-color="#cf9e72"/><stop offset=".3" stop-color="#b6845a"/><stop offset=".68" stop-color="#8e5f3c"/><stop offset="1" stop-color="#5e3d26"/></radialGradient>'
    + lin('at-pnt-soot', [[0, '#1c120b', 0.62], [0.5, '#1c120b', 0.22], [1, '#1c120b', 0]], 'x1="0" y1="0" x2="0" y2="1"')
    + lin('at-pnt-wall', [[0, '#5e3d26'], [0.5, '#8a5c3a'], [1, '#a87650']])
    + '<radialGradient id="at-pnt-hot" cx=".5" cy=".7" r=".62"><stop offset="0" stop-color="#fff1b0"/><stop offset=".34" stop-color="#ffb247"/><stop offset=".7" stop-color="#df5f1c" stop-opacity=".9"/><stop offset="1" stop-color="#8a2a08" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="at-pnt-halo"><stop offset="0" stop-color="#ffc56a" stop-opacity=".4"/><stop offset=".55" stop-color="#f08a2e" stop-opacity=".13"/><stop offset="1" stop-color="#f07a22" stop-opacity="0"/></radialGradient>'
    // biała angoba lekyty: lekki cień z lewej
    + lin('at-pnt-slip', [[0, '#b9ad94'], [0.3, '#ddd2bb'], [0.66, '#f6f0e2'], [0.86, '#efe7d6'], [1, '#cfc4ad']])
    // czarny połysk naczynia: czerń z wąskim odblaskiem
    + lin('at-pnt-gl', [[0, '#0e0a07'], [0.42, '#1e1712'], [0.7, '#4a4038'], [0.78, '#2a221c'], [1, '#120d09']])
    + lin('at-pnt-wood', [[0, '#4a2e16'], [0.5, '#7d5228'], [0.8, '#a06a36'], [1, '#6b4421']])
    // cień pod dachem ganku: tylna ściana ciemnieje ku okapowi
    + lin('at-pnt-shd', [[0, '#1e140a', 0.03], [0.55, '#1e140a', 0.12], [1, '#1e140a', 0.3]], 'x1="0" y1="1" x2="0" y2="0"');

  // ---------- rysunek miejsca ----------
  const WH = 74; // okap domu (px), ze stopą z kamienia
  // Stanowiska malarzy: stojak obok, nieco z tyłu, malowana rzecz zwrócona do widza.
  const SPOTS = [
    { x: 1.65, y: 5.35, face: 1, act: 'painter', art: 'krater' },
    { x: 3.15, y: 4.35, face: 1, act: 'painter', art: 'lekythos' },
    { x: 5.2, y: 3.35, face: -1, act: 'painter', art: 'pinax' },
  ];

  function draw(x0, y0, A) {
    const K = AK.plot(A, x0, y0);
    const { P, poly, seg, shade } = K;
    const pieces = [];
    const add = (gx, gy, s) => pieces.push(K.piece(gx, gy, s));
    const ell = K.ell;
    const path = K.path;
    const st = (c, w, extra = '') => ` fill="none" stroke="${c}" stroke-width="${w}"${extra}`;
    const raw = (type, k = 1, extra = {}) => `<g transform="scale(${n1(k * 100) / 100})">${AK.vaseSVG(type, { c: C.clayRaw, ...extra })}</g>`;

    // ===================== teren =====================
    let g = '';
    g += K.sh(0.25, 0.25, 2.7, 2.41, 60, 0.2);
    // płyty z wapienia na ganku i przed domem (pole bruku [0,2,3,2])
    g += AK.slabs(K, 0.02, 2.05, 2.96, 1.93, { c: '#c4b89e', size: 0.48, along: 'x', vary: 0.05 });
    // cień kopuły pieca w lewo
    {
      const [x, y] = P(4.4, 0.62);
      g += `<path d="M${n1(x + 10)},${n1(y - 12)} C${n1(x - 30)},${n1(y - 16)} ${n1(x - 66)},${n1(y - 8)} ${n1(x - 76)},${n1(y + 2)} C${n1(x - 64)},${n1(y + 14)} ${n1(x - 22)},${n1(y + 17)} ${n1(x + 16)},${n1(y + 11)} Z" fill="rgba(${SH},.19)"/>`;
    }
    // ścieżka od bramy wzdłuż pieca na podwórze, wydeptane miejsca przy stojakach
    for (const [gx, gy, r] of [[5.5, 0.6, 0.45], [5.5, 1.6, 0.5], [5.45, 2.6, 0.5], [5.0, 3.9, 0.5], [3.9, 4.7, 0.55], [2.6, 5.2, 0.5]]) g += ell(P(gx, gy), r * 45, r * 20, 'rgba(226,206,166,.2)');
    for (const [gx, gy, r] of [[1.85, 5.15, 0.55], [3.35, 4.15, 0.5], [5.0, 3.5, 0.5]]) g += ell(P(gx, gy), r * 45, r * 21, 'rgba(90,64,40,.12)');
    // kapki farb przy stojakach: czarny połysk, miltos, biała angoba
    for (const [gx, gy, c, r] of [[2.12, 5.12, '#1e1712', 1.3], [2.0, 5.26, '#a5482a', 1], [3.62, 4.12, '#e9dfc8', 1.2], [3.55, 4.26, '#1e1712', 0.8], [4.66, 3.82, '#a5482a', 1.2], [4.82, 3.96, '#1e1712', 1], [4.56, 3.68, '#e9dfc8', 0.8]]) g += ell(P(gx, gy), r * 1.8, r * 0.9, c, ' opacity=".6"');
    // rozbryzgi gliny przy kole i przy basenie, skorupki na ziemi
    for (const [gx, gy] of [[0.86, 3.86], [1.08, 3.7], [0.7, 4.1], [0.96, 5.1], [0.3, 4.9], [1.18, 5.62]]) g += ell(P(gx, gy), 2, 1, 'rgba(150,110,80,.35)');
    for (const [gx, gy, c] of [[4.7, 5.2, C.clay], [4.9, 5.05, '#1e1712'], [5.2, 4.82, C.clay], [2.6, 4.6, '#1e1712']]) g += poly([P(gx, gy), P(gx + 0.05, gy - 0.03), P(gx + 0.07, gy + 0.03)], c);
    // cień kontaktowy u stóp domu
    g += seg(P(0.25, 2.05), P(2.95, 2.05), `rgba(${SH},.3)`, 3) + seg(P(2.95, 0.25), P(2.95, 2.66), `rgba(${SH},.26)`, 3);
    pieces.push(K.ground(g));

    // ===================== dom pracowni z gankiem in antis =====================
    let s = '';
    s += AK.wall(K, 0.25, 0.25, 2.7, 1.8, WH, 'mudbrick', { seed: 23 });
    // anty: boczne ściany wysunięte do lica ganku
    s += AK.wall(K, 0.25, 2.05, 0.2, 0.61, WH, 'mudbrick', { seed: 29 });
    s += AK.wall(K, 2.75, 2.05, 0.2, 0.61, WH, 'mudbrick', { seed: 31 });
    // okienka wysoko w ścianie bocznej (od pieca)
    for (const [ya, yb] of [[0.55, 0.77], [1.35, 1.57]]) s += AK.win(K, 'R', 2.95, ya, yb, 54, 10, { shut: ya < 1 ? 'half' : 'open' });
    // drzwi do warsztatu otwarte: w półmroku półki z naczyniami
    s += AK.door(K, 'L', 2.05, 1.24, 1.92, 0, 50, { open: 1, frame: '#6e5134' });
    {
      let d = '';
      for (const [u, v, k, t] of [[4, -1.5, 0.6, 'pithos'], [10.5, -1.5, 0.75, 'attic'], [15.2, -1.5, 0.7, 'hydria'], [6.4, -24, 0.55, 'krater'], [12.6, -24, 0.6, 'attic'], [17.8, -24, 0.5, 'oinochoe']]) d += `<g transform="translate(${u},${v}) scale(${k})" opacity=".5">${AK.vaseSVG(t, { c: '#5a4636' })}</g>`;
      d += '<path d="M2,-23.4 H22.6" stroke="#3a2a1c" stroke-width="1.4" opacity=".7"/>';
      s += K.onL(2.051, 1.24, 0, d);
    }
    // półki na ścianie pod gankiem: naczynia z surowej gliny schną przed wypałem
    {
      const shelf = (xa, xb, z) => poly(K.fL(2.052, xa, xb, z - 1.6, z), shade(C.wood, -0.12)) + K.box(xa, 2.05, xb - xa, 0.12, 1.4, C.wood, z - 1.4)
        + K.seg(K.P(xa + 0.06, 2.07, z - 1.6), K.P(xa + 0.06, 2.07, z - 6), C.woodD, 1) + K.seg(K.P(xb - 0.06, 2.07, z - 1.6), K.P(xb - 0.06, 2.07, z - 6), C.woodD, 1);
      const on = (gx, z, type, k) => K.at(K.P(gx, 2.13, z), raw(type, k));
      s += shelf(0.47, 1.18, 18) + shelf(0.47, 1.18, 34);
      s += on(0.58, 18, 'oinochoe', 0.9) + on(0.73, 18, 'lekythos', 1.1) + on(0.88, 18, 'krater', 0.62) + on(1.06, 18, 'oinochoe', 0.8);
      s += on(0.6, 34, 'kylix', 1) + on(0.78, 34, 'hydria', 0.62) + on(0.98, 34, 'kylix', 1) + on(1.1, 34, 'lekythos', 0.9);
      s += shelf(2.0, 2.72, 18) + shelf(2.0, 2.72, 34);
      s += on(2.12, 18, 'attic', 0.58) + on(2.32, 18, 'hydria', 0.62) + on(2.5, 18, 'oinochoe', 0.9) + on(2.64, 18, 'lekythos', 1);
      s += on(2.12, 34, 'krater', 0.56) + on(2.32, 34, 'kylix', 1) + on(2.5, 34, 'kylix', 0.9) + on(2.64, 34, 'oinochoe', 0.8);
      // wieniec na kołku przy drzwiach i sandały przy progu
      s += K.onL(2.052, 1.97, 44, `<circle cx="1.2" cy="-.6" r=".5" fill="#24170c"/><circle cx="1.2" cy="2.4" r="2.3"${st('#4e6a3a', 1.1)}/><circle cx="1.2" cy="2.4" r="2.3"${st('#7a9658', 0.4, ' stroke-dasharray=".7 .9"')}/>`);
      const [sx, sy] = P(1.15, 2.4);
      s += `<path d="M${n1(sx - 3.6)},${n1(sy)} q1.4,-1.3 3,-.5 q-.6,1.3 -3,.5 Z M${n1(sx - 0.4)},${n1(sy + 1)} q1.4,-1.3 3,-.5 q-.6,1.3 -3,.5 Z" fill="#6b4a2e"/>`;
    }
    // duże naczynia schną na płytach ganku
    s += K.at(P(0.62, 2.4), raw('pithos', 0.62)) + K.at(P(2.42, 2.42), raw('attic', 0.82));
    // cień pod dachem ganku na tylnej ścianie
    s += poly(K.fL(2.053, 0.45, 2.75, 0, 52), 'url(#at-pnt-shd)') + poly(K.fL(2.053, 0.45, 2.75, 0, 52), `rgba(${SH},.05)`);
    // dach z dachówki nad domem i gankiem, szczyt od podwórza (+y); słupy i belka ganku
    for (const gx of [1.1, 1.98]) s += AK.post(K, gx, 2.58, 0, WH - 3, { axis: 'y', r: 1.9 });
    s += K.box(0.25, 2.53, 2.7, 0.13, 3, C.woodD, WH - 3);
    const R = { x0: 0.25, y0: 0.25, x1: 2.95, y1: 2.66 };
    s += AK.roof(K, R, WH, 'y', { wall: C.plaster });
    // szyld na szczycie: malowany pinaks z czarną amforą (bez napisu)
    {
      const ap = AK.pedApex(K, 'y', R, WH);
      const c = [ap.apex[0] - 0.4, ap.apex[1] + 7.8];
      s += `<path d="M${n1(c[0])},${n1(c[1] - 3.6)} L${n1(c[0] - 3.4)},${n1(c[1] - 1.4)} M${n1(c[0])},${n1(c[1] - 3.6)} L${n1(c[0] + 3.4)},${n1(c[1] - 1.4)}"${st('#4a3a28', 0.35)}/><circle cx="${n1(c[0])}" cy="${n1(c[1] - 3.8)}" r=".5" fill="#2a1a0c"/>`;
      s += `<rect x="${n1(c[0] - 4.2)}" y="${n1(c[1] - 1.4)}" width="8.4" height="6" fill="#e3d6b6" stroke="#5a4028" stroke-width=".5"/>`;
      s += K.at([c[0], c[1] + 4], `<g transform="scale(.22)">${AK.vaseSVG('panathenaic')}</g>`);
    }
    add(1.6, 1.5, s);

    // ===================== piec garncarski: gliniana kopuła z kanałem palenia od +y =====================
    {
      const KX = 4.4;
      const KY = 0.62;
      const [x, y] = P(KX, KY);
      const rx = 24.9;
      const ry = 12.4;
      const HK = 50;
      let f = '';
      // podsypka z ziemi i kamieni wokół stopy
      f += ell([x, y + 1.6], rx + 4, ry + 2.4, '#8a7a62') + ell([x, y + 1], rx + 2, ry + 1.4, '#9a8a70');
      // kopuła
      const dome = `M${n1(x - rx)},${n1(y)} C${n1(x - rx)},${n1(y - HK * 0.62)} ${n1(x - rx * 0.56)},${n1(y - HK)} ${n1(x)},${n1(y - HK)} C${n1(x + rx * 0.56)},${n1(y - HK)} ${n1(x + rx)},${n1(y - HK * 0.62)} ${n1(x + rx)},${n1(y)} A${n1(rx)},${n1(ry)} 0 0 1 ${n1(x - rx)},${n1(y)} Z`;
      f += path(dome, 'url(#at-pnt-kiln)', ' stroke="#4a2e1a" stroke-width=".5"');
      // warstwy polepy (pierścienie na kopule) i pęknięcia
      for (const [t, w] of [[0.16, 0.99], [0.33, 0.95], [0.5, 0.86], [0.66, 0.72], [0.8, 0.54]]) {
        const zz = HK * t;
        const r2 = rx * w;
        f += `<path d="M${n1(x - r2)},${n1(y - zz)} A${n1(r2)},${n1(r2 * 0.5)} 0 0 0 ${n1(x + r2)},${n1(y - zz)}"${st('rgba(60,34,18,.3)', 0.7)}/><path d="M${n1(x - r2 + 0.6)},${n1(y - zz - 1)} A${n1(r2 - 0.6)},${n1(r2 * 0.5 - 0.3)} 0 0 0 ${n1(x + r2 - 0.6)},${n1(y - zz - 1)}"${st('rgba(255,228,190,.12)', 0.6)}/>`;
      }
      f += `<path d="M${n1(x + 8)},${n1(y - 30)} l1.4,4 -1,3 1.2,4 M${n1(x - 13)},${n1(y - 22)} l-.8,3.4 1,2.6 M${n1(x + 15)},${n1(y - 12)} l.6,3.6"${st('rgba(40,22,10,.45)', 0.45, ' stroke-linejoin="round"')}/>`;
      // zamurowany otwór wsadowy (świeża glina, jaśniejsza łata) na lewym boku
      f += `<path d="M${n1(x - 19)},${n1(y - 4)} L${n1(x - 19.6)},${n1(y - 20)} Q${n1(x - 14)},${n1(y - 29)} ${n1(x - 7.6)},${n1(y - 24)} L${n1(x - 7)},${n1(y + 6)} Q${n1(x - 13)},${n1(y + 4.6)} ${n1(x - 19)},${n1(y - 4)} Z" fill="rgba(200,160,118,.55)" stroke="rgba(90,58,34,.45)" stroke-width=".5"/>`;
      f += `<path d="M${n1(x - 17.6)},${n1(y - 12)} Q${n1(x - 13)},${n1(y - 11.6)} ${n1(x - 8)},${n1(y - 9)} M${n1(x - 18)},${n1(y - 19)} Q${n1(x - 13)},${n1(y - 19.6)} ${n1(x - 8.4)},${n1(y - 17)}"${st('rgba(110,74,44,.4)', 0.5)}/>`;
      // sadza wokół wylotu
      f += `<path d="M${n1(x - 13)},${n1(y - HK + 7)} C${n1(x - 9)},${n1(y - HK - 1)} ${n1(x + 9)},${n1(y - HK - 1)} ${n1(x + 13)},${n1(y - HK + 7)} Q${n1(x)},${n1(y - HK + 13)} ${n1(x - 13)},${n1(y - HK + 7)} Z" fill="url(#at-pnt-soot)"/>`;
      // wylot dymu: gliniany pierścień
      f += ell([x, y - HK + 0.6], 7.4, 3.4, '#7a5236', ' stroke="#3a2416" stroke-width=".45"') + ell([x, y - HK + 0.2], 5.2, 2.3, '#1e1009');
      // wziernik (otworek do oglądania wypału)
      const wk = [x + 12.4, y - 21];
      f += ell(wk, 2.2, 1.7, '#5e3a22') + ell(wk, 1.4, 1, '#1a0c06');
      // kanał palenia od +y: niskie, sklepione przedpiecie, w jego wylocie żar
      {
        const xa = 4.22;
        const xb = 4.58;
        const ya = 1.04;
        const yb = 1.8;
        const hh = 12;
        // ściana boczna (od +x) i sklepienie
        f += poly(K.fR(xb, ya, yb, 0, hh), 'url(#at-pnt-wall)') + poly(K.fR(xb, ya, yb, 0, hh), 'rgba(60,40,24,.25)');
        for (let i = 0; i < 4; i++) f += K.seg(K.P(xb, ya + 0.1 + i * 0.2, 1), K.P(xb, ya + 0.1 + i * 0.2, hh - 1), 'rgba(50,30,16,.3)', 0.5);
        const vz = (t) => hh + 4 * Math.sin(Math.PI * t);
        ['#9a6c46', '#ae8058', '#c2946a', '#c89c72'].forEach((col, i) => {
          const t1 = i / 4;
          const t2 = (i + 1) / 4;
          const xa1 = xa + (xb - xa) * t1;
          const xb1 = xa + (xb - xa) * t2;
          f += poly([K.P(xa1, ya, vz(t1)), K.P(xb1, ya, vz(t2)), K.P(xb1, yb, vz(t2)), K.P(xa1, yb, vz(t1))], col);
        });
        f += K.seg(K.P(xb, ya, hh), K.P(xb, yb, hh), 'rgba(50,30,16,.35)', 0.6);
        // czoło z wargą i czeluścią
        const W = (xb - xa) * K.U;
        const face = `<path d="M-1,0 L-1,${-hh} Q${n1(W / 2)},${-hh - 8} ${n1(W + 1)},${-hh} L${n1(W + 1)},0 Z" fill="#9a6a44" stroke="#4a2e1a" stroke-width=".45"/>`
          + `<path d="M${n1(W * 0.17)},0 L${n1(W * 0.17)},-6.6 Q${n1(W / 2)},-11.6 ${n1(W * 0.83)},-6.6 L${n1(W * 0.83)},0 Z" fill="#160a04"/>`
          + [[0.3, -1.2, '#ffcf6a'], [0.45, -2, '#ff9a3a'], [0.6, -1.3, '#ffe08a'], [0.72, -2.1, '#ff9a3a']].map(([u, v, c]) => `<ellipse cx="${n1(W * u)}" cy="${v}" rx="1.2" ry=".8" fill="${c}"/>`).join('');
        f += K.onL(yb, xa, 0, face);
        // żar w kanale (żywy, na końcu kawałka)
        f += K.onL(yb + 0.002, xa, 0, `<path class="glow" d="M${n1(W * 0.19)},-.2 L${n1(W * 0.19)},-6.4 Q${n1(W / 2)},-11.2 ${n1(W * 0.81)},-6.4 L${n1(W * 0.81)},-.2 Z" fill="url(#at-pnt-hot)"/>`);
        const m = K.P((xa + xb) / 2, yb, 2);
        f += `<ellipse class="glow" cx="${n1(m[0])}" cy="${n1(m[1] + 3)}" rx="15" ry="6" fill="url(#at-pnt-halo)"/>`;
      }
      f += `<ellipse class="glow" cx="${n1(wk[0])}" cy="${n1(wk[1])}" rx="1.3" ry=".9" fill="#ffb247"/>`;
      f += `<ellipse class="glow" cx="${n1(x)}" cy="${n1(y - HK + 0.4)}" rx="4.6" ry="1.9" fill="url(#at-pnt-hot)"/>`;
      f += A.smoke([x + 0.4, y - HK - 2]);
      add(KX, KY + 0.6, f);
    }
    // chrust w wiązkach i polana obok kanału palenia
    {
      const [x, y] = P(3.66, 1.86);
      let c = ell([x - 3, y + 1], 13, 4.4, `rgba(${SH},.26)`);
      for (let i = 0; i < 3; i++) {
        const bx = x - 7 + i * 6.2;
        const by = y - i * 1.6;
        let tw = '';
        for (let k = -2; k <= 2; k++) tw += `M${n1(bx - 7)},${n1(by - 4 + k * 0.9)} L${n1(bx + 7)},${n1(by - 7.4 + k * 0.9)} `;
        c += `<path d="${tw}"${st(i % 2 ? '#8a6a42' : '#a07c4c', 0.9, ' stroke-linecap="round"')}/>`;
        c += `<path d="M${n1(bx - 1)},${n1(by - 7.6)} L${n1(bx - 0.4)},${n1(by - 3.4)}"${st('#5a4228', 1.1)}/>`;
      }
      add(3.66, 1.86, c);
      let w = ell(P(4.66, 2.5), 13, 4.5, `rgba(${SH},.24)`);
      for (let r = 0; r < 2; r++) {
        for (let k = 0; k < 3 - r; k++) {
          const gy = 2.34 + k * 0.17 + r * 0.085;
          const p = P(4.66, gy, 3 + r * 5);
          w += `<rect x="${n1(p[0] - 6)}" y="${n1(p[1] - 2.5)}" width="12" height="5" rx="2.5" fill="${(k + r) % 2 ? '#7a5230' : '#6b4626'}" transform="rotate(-26.6 ${n1(p[0])} ${n1(p[1])})"/>`;
          w += ell(P(4.66 + 0.13, gy, 3 + r * 5), 2.4, 2.1, '#c79a62', ' stroke="#7a5230" stroke-width=".5"');
        }
      }
      add(4.66, 2.5, w);
    }

    // ===================== koło garncarskie z rozpoczętym naczyniem [0,3,1,1] =====================
    {
      const gx = 0.5;
      const gy = 3.42;
      const [x, y] = P(gx, gy);
      let c = ell([x - 3, y + 0.8], 13, 4.4, `rgba(${SH},.26)`);
      // ciężka tarcza na osi, osadzona w podstawie z kamienia
      c += path(`M${n1(x - 3.2)},${n1(y)} L${n1(x - 2.6)},${n1(y - 8)} L${n1(x + 2.6)},${n1(y - 8)} L${n1(x + 3.2)},${n1(y)} Z`, '#8f8574');
      c += `<path d="M${n1(x - 9.6)},${n1(y - 8)} A9.6,4.6 0 0 0 ${n1(x + 9.6)},${n1(y - 8)} L${n1(x + 9.6)},${n1(y - 10.4)} A9.6,4.6 0 0 1 ${n1(x - 9.6)},${n1(y - 10.4)} Z" fill="url(#at-pnt-wood)"/>`;
      c += ell([x, y - 10.4], 9.6, 4.6, '#a87a4c', ' stroke="#5e3d1f" stroke-width=".45"') + ell([x, y - 10.4], 6.4, 3, 'none', ' stroke="rgba(94,61,31,.4)" stroke-width=".4"');
      c += ell([x + 0.2, y - 10.3], 3.8, 1.7, 'rgba(150,112,82,.6)');
      // naczynie w toczeniu: mokra glina bez uch (ucha dokleja się po podsuszeniu), ślady palców na ściankach
      {
        const vx = x + 0.2;
        const vy = y - 10.6;
        const body = `M${n1(vx - 2.6)},${n1(vy)} C${n1(vx - 4.6)},${n1(vy - 2.4)} ${n1(vx - 5)},${n1(vy - 6.6)} ${n1(vx - 3.6)},${n1(vy - 9.4)} C${n1(vx - 2.8)},${n1(vy - 11)} ${n1(vx - 2.2)},${n1(vy - 12)} ${n1(vx - 2.4)},${n1(vy - 13.4)} L${n1(vx + 2.4)},${n1(vy - 13.4)} C${n1(vx + 2.2)},${n1(vy - 12)} ${n1(vx + 2.8)},${n1(vy - 11)} ${n1(vx + 3.6)},${n1(vy - 9.4)} C${n1(vx + 5)},${n1(vy - 6.6)} ${n1(vx + 4.6)},${n1(vy - 2.4)} ${n1(vx + 2.6)},${n1(vy)} Z`;
        c += path(body, '#9c7656', ' stroke="#5e4430" stroke-width=".4"') + path(body, 'url(#at-kit-vase)');
        c += `<path d="M${n1(vx - 4.4)},${n1(vy - 4)} Q${n1(vx)},${n1(vy - 3.2)} ${n1(vx + 4.4)},${n1(vy - 4)} M${n1(vx - 4.6)},${n1(vy - 6.6)} Q${n1(vx)},${n1(vy - 5.8)} ${n1(vx + 4.6)},${n1(vy - 6.6)}"${st('rgba(70,46,28,.4)', 0.4)}/>`;
        c += ell([vx, vy - 13.4], 2.4, 0.9, '#5e4430') + ell([vx + 0.2, vy - 13.5], 1.6, 0.5, '#3a2a1e');
        c += `<path d="M${n1(vx + 2.6)},${n1(vy - 11.8)} Q${n1(vx + 4.2)},${n1(vy - 8.6)} ${n1(vx + 3.6)},${n1(vy - 3.4)}"${st('rgba(255,236,206,.35)', 0.6)}/>`;
      }
      // niski taboret garncarza i miska z wodą
      c += AK.diphros(K, 0.86, 3.16, { cushion: false, h: 7 });
      const [bx, by] = P(0.2, 3.82);
      c += ell([bx - 1.2, by + 0.6], 5, 1.8, `rgba(${SH},.26)`) + path(`M${n1(bx - 4)},${n1(by - 3)} Q${n1(bx)},${n1(by + 2.4)} ${n1(bx + 4)},${n1(by - 3)} Z`, '#8a5a3a') + ell([bx, by - 3], 4, 1.5, '#9a8a74') + ell([bx + 0.4, by - 3.1], 2.8, 0.9, '#7f9a9a');
      add(gx, gy, c);
    }

    // ===================== półka z gotowymi wazami [3,3,2,1] (za stojakami) =====================
    {
      const xa = 3.1;
      const xb = 3.94;
      const ya = 3.12;
      const yb = 3.32;
      let c = K.sh(xa, ya, xb - xa, yb - ya, 34, 0.16);
      const leg = (gx, gy) => K.box(gx - 0.025, gy - 0.025, 0.05, 0.05, 31, C.woodD);
      c += leg(xa + 0.04, ya + 0.04) + leg(xb - 0.04, ya + 0.04);
      for (const z of [10, 22]) c += K.box(xa, ya, xb - xa, yb - ya, 1.8, C.wood, z);
      const on = (gx, z, type, k, o = {}) => K.at(K.P(gx, (ya + yb) / 2, z + 1.8), `<g transform="scale(${n1(k * 100) / 100})">${AK.vaseSVG(type, o)}</g>`);
      c += on(3.22, 10, 'attic', 0.5, { c: C.clay }) + on(3.4, 10, 'panathenaic', 0.48) + on(3.58, 10, 'hydria', 0.62) + on(3.78, 10, 'lekythos', 1.05);
      c += on(3.2, 22, 'kylix', 0.95) + on(3.36, 22, 'oinochoe', 0.85) + on(3.55, 22, 'krater', 0.5) + on(3.74, 22, 'lekythos', 1, { white: true }) + on(3.86, 22, 'kylix', 0.85);
      c += leg(xa + 0.04, yb - 0.04) + leg(xb - 0.04, yb - 0.04);
      add((xa + xb) / 2, yb, c);
    }

    // ===================== stojaki obrotowe i sztaluga z malowaną robotą =====================
    // Obraz zwrócony do widza; malowana część zajmuje ok. 22–40 px wysokości ok. 20–27 px przed stopami malarza,
    // tam gdzie przesuwa się koniec pędzla architekta i rzemieślnika (A1, PROSBY).
    const bowls = (gx, gy) => {
      // miseczki farb na deseczce przy stopie stojaka (jak paleta w Antyku): czarny połysk, miltos, biała angoba
      const [x, y] = P(gx, gy, 1.2);
      let b = ell([x - 1.6, y + 1.4], 7.4, 2.4, `rgba(${SH},.24)`);
      b += `<path d="M${n1(x - 6.6)},${n1(y + 0.6)} L${n1(x - 1)},${n1(y - 2.2)} L${n1(x + 6.6)},${n1(y + 0.6)} L${n1(x + 1)},${n1(y + 3.4)} Z" fill="#8b5a2b" stroke="#4a2e16" stroke-width=".35"/><path d="M${n1(x - 6.6)},${n1(y + 0.6)} L${n1(x + 1)},${n1(y + 3.4)} L${n1(x + 6.6)},${n1(y + 0.6)} L${n1(x + 6.6)},${n1(y + 1.8)} L${n1(x + 1)},${n1(y + 4.6)} L${n1(x - 6.6)},${n1(y + 1.8)} Z" fill="#5e3d1f"/>`;
      for (const [dx, dy, c] of [[-3.2, -0.6, '#1e1712'], [0.4, -1.4, '#a5482a'], [3.2, -0.2, '#e9dfc8']]) b += path(`M${n1(x + dx - 1.8)},${n1(y + dy - 1)} Q${n1(x + dx)},${n1(y + dy + 1.2)} ${n1(x + dx + 1.8)},${n1(y + dy - 1)} Z`, '#c4703a', ' stroke="#6a3a1c" stroke-width=".3"') + ell([x + dx, y + dy - 1], 1.8, 0.6, c);
      return b;
    };
    const turntable = (x, y, r, h) => {
      // trójnóg z belką, okrągły blat obrotowy na czopie
      let t = ell([x - 3, y + 0.6], 10, 3.4, `rgba(${SH},.28)`);
      for (const [dx, dy] of [[-6.4, 1.6], [6.2, 1.8], [0.6, 3.6]]) t += seg([x, y - 7], [x + dx, y + dy], '#5e3d1f', 1.3) + ell([x + dx, y + dy], 1, 0.5, '#3e2812');
      t += `<rect x="${n1(x - 1.2)}" y="${n1(y - h + 2)}" width="2.4" height="${n1(h - 4)}" fill="url(#at-pnt-wood)"/>`;
      t += `<path d="M${n1(x - r)},${n1(y - h)} A${n1(r)},${n1(r * 0.48)} 0 0 0 ${n1(x + r)},${n1(y - h)} L${n1(x + r)},${n1(y - h - 1.8)} A${n1(r)},${n1(r * 0.48)} 0 0 1 ${n1(x - r)},${n1(y - h - 1.8)} Z" fill="#6b4421"/>`;
      t += ell([x, y - h - 1.8], r, r * 0.48, '#9a6a3c', ' stroke="#4a2e16" stroke-width=".4"');
      return t;
    };
    // krater czerwonofigurowy w robocie: z lewej tło już w czarnym połysku, z prawej postacie dopiero w szkicu
    const krater = (x, y, h) => {
      let k = '';
      const zb = y - h - 1.8; // stopa naczynia na blacie stojaka
      k += `<path d="M${n1(x - 3.6)},${n1(zb)} L${n1(x - 3.2)},${n1(zb - 1.6)} L${n1(x - 1.6)},${n1(zb - 2.4)} L${n1(x + 1.6)},${n1(zb - 2.4)} L${n1(x + 3.2)},${n1(zb - 1.6)} L${n1(x + 3.6)},${n1(zb)} Z" fill="#1e1712"/>`;
      // czasza (krater kielichowy) od stopy do wylewu
      const body = `M${n1(x - 2.2)},${n1(zb - 2.4)} C${n1(x - 5)},${n1(zb - 4.4)} ${n1(x - 7.2)},${n1(zb - 7)} ${n1(x - 8)},${n1(zb - 10.4)} L${n1(x - 9.4)},${n1(zb - 17.6)} L${n1(x + 9.4)},${n1(zb - 17.6)} L${n1(x + 8)},${n1(zb - 10.4)} C${n1(x + 7.2)},${n1(zb - 7)} ${n1(x + 5)},${n1(zb - 4.4)} ${n1(x + 2.2)},${n1(zb - 2.4)} Z`;
      k += path(body, C.clay);
      // tło malowane czarnym połyskiem do połowy (praca w toku), postacie zostają w kolorze gliny
      k += `<path d="M${n1(x - 2.2)},${n1(zb - 2.4)} C${n1(x - 5)},${n1(zb - 4.4)} ${n1(x - 7.2)},${n1(zb - 7)} ${n1(x - 8)},${n1(zb - 10.4)} L${n1(x - 9.4)},${n1(zb - 17.6)} L${n1(x + 1.2)},${n1(zb - 17.6)} L${n1(x + 0.6)},${n1(zb - 9)} L${n1(x + 1.4)},${n1(zb - 2.4)} Z" fill="#1e1712"/>`;
      k += K.at([x - 4.6, zb - 6.2], AK.fig('walk', 9.4, { c: C.clay, relief: false }));
      k += K.at([x - 0.9, zb - 6.2], AK.fig('stand', 9.2, { c: C.clay, relief: false }));
      // szkic węglem na prawej połowie (kontury postaci)
      k += K.at([x + 4.4, zb - 6.2], `<g fill="none" stroke="#5a3418" stroke-width=".35" opacity=".85"><path d="M-.6,-7.8 C-.1,-8.2 .6,-8 .7,-7.5 L.9,-5.4 L1.6,-.2 L.9,0 L.1,-3.6 L-.9,0 L-1.6,-.2 L-.9,-4.6 L-1.2,-6.3 Z"/><circle cx="0" cy="-8.6" r=".7"/></g>`);
      // pasy: meander pod wylewem (płowy z czarnym wzorem) i linia pod polem postaci
      k += `<path d="M${n1(x - 9.2)},${n1(zb - 16.2)} L${n1(x + 9.2)},${n1(zb - 16.2)} L${n1(x + 9.4)},${n1(zb - 17.6)} L${n1(x - 9.4)},${n1(zb - 17.6)} Z" fill="${C.clay}"/>`;
      let mz = '';
      for (let u = -8.6; u < 8.4; u += 1.7) mz += `M${n1(x + u)},${n1(zb - 16.4)} V${n1(zb - 17.4)} H${n1(x + u + 1.1)} V${n1(zb - 16.8)} H${n1(x + u + 0.5)}`;
      k += `<path d="${mz}"${st('#1e1712', 0.3)}/>`;
      k += `<path d="M${n1(x - 7.6)},${n1(zb - 5.6)} L${n1(x + 7.6)},${n1(zb - 5.6)}"${st('#1e1712', 0.5)}/>`;
      // ucha nisko na czaszy, wylew z grubą wargą, odblask połysku
      k += `<path d="M${n1(x - 7.4)},${n1(zb - 7.2)} C${n1(x - 10.6)},${n1(zb - 8)} ${n1(x - 10.6)},${n1(zb - 4.6)} ${n1(x - 6.8)},${n1(zb - 5.2)} M${n1(x + 7.4)},${n1(zb - 7.2)} C${n1(x + 10.6)},${n1(zb - 8)} ${n1(x + 10.6)},${n1(zb - 4.6)} ${n1(x + 6.8)},${n1(zb - 5.2)}"${st('#1e1712', 1.1, ' stroke-linecap="round"')}/>`;
      k += path(body, 'url(#at-kit-glaze)');
      k += ell([x, zb - 17.6], 9.4, 2.8, '#1e1712', ' stroke="#4a3c30" stroke-width=".45"') + ell([x, zb - 17.6], 7.6, 2, '#120c08');
      return k;
    };
    // biała lekyta: brzusiec w białej angobie z cienkim rysunkiem (postać przy steli), czarne ramię i szyja
    const lekythos = (x, y, h) => {
      const zb = y - h - 1.8;
      let k = `<path d="M${n1(x - 2.8)},${n1(zb)} L${n1(x - 2.4)},${n1(zb - 1.6)} L${n1(x + 2.4)},${n1(zb - 1.6)} L${n1(x + 2.8)},${n1(zb)} Z" fill="#1e1712"/>`;
      const body = `M${n1(x - 2)},${n1(zb - 1.6)} C${n1(x - 3.8)},${n1(zb - 2.4)} ${n1(x - 4.2)},${n1(zb - 4)} ${n1(x - 4.2)},${n1(zb - 6)} L${n1(x - 4.2)},${n1(zb - 15.4)} L${n1(x + 4.2)},${n1(zb - 15.4)} L${n1(x + 4.2)},${n1(zb - 6)} C${n1(x + 4.2)},${n1(zb - 4)} ${n1(x + 3.8)},${n1(zb - 2.4)} ${n1(x + 2)},${n1(zb - 1.6)} Z`;
      k += path(body, 'url(#at-pnt-slip)', ' stroke="#8a7e66" stroke-width=".35"');
      // cienki rysunek konturowy: stela z wstęgą i siedząca postać bez twarzy
      k += `<g fill="none" stroke="#5a4636" stroke-width=".32" stroke-linecap="round" stroke-linejoin="round"><path d="M${n1(x + 0.6)},${n1(zb - 3.2)} V${n1(zb - 12.4)} L${n1(x + 1.6)},${n1(zb - 13.4)} L${n1(x + 2.6)},${n1(zb - 12.4)} V${n1(zb - 3.2)} Z"/><path d="M${n1(x - 2.8)},${n1(zb - 3.2)} L${n1(x - 2.6)},${n1(zb - 6.6)} L${n1(x - 1)},${n1(zb - 6.8)} L${n1(x - 0.6)},${n1(zb - 3.4)} M${n1(x - 2.4)},${n1(zb - 6.8)} L${n1(x - 2.2)},${n1(zb - 10)} M${n1(x - 2.2)},${n1(zb - 10.9)} m-.7,0 a.7,.7 0 1 0 1.4,0 a.7,.7 0 1 0 -1.4,0"/></g>`;
      k += `<path d="M${n1(x + 0.6)},${n1(zb - 10.4)} q1,.8 2,0"${st('#a5482a', 0.4)}/>`;
      k += `<path d="M${n1(x - 4.2)},${n1(zb - 3.4)} H${n1(x + 4.2)} M${n1(x - 4.2)},${n1(zb - 14.6)} H${n1(x + 4.2)}"${st('#7a5a3a', 0.35)}/>`;
      // ramię, szyja, wylew i ucho w czarnym połysku
      k += `<path d="M${n1(x - 4.2)},${n1(zb - 15.4)} C${n1(x - 3.8)},${n1(zb - 17)} ${n1(x - 1.6)},${n1(zb - 17.4)} ${n1(x - 1.1)},${n1(zb - 17.6)} L${n1(x - 1.1)},${n1(zb - 20.4)} L${n1(x - 1.9)},${n1(zb - 20.8)} L${n1(x - 1.9)},${n1(zb - 22.2)} L${n1(x + 1.9)},${n1(zb - 22.2)} L${n1(x + 1.9)},${n1(zb - 20.8)} L${n1(x + 1.1)},${n1(zb - 20.4)} L${n1(x + 1.1)},${n1(zb - 17.6)} C${n1(x + 1.6)},${n1(zb - 17.4)} ${n1(x + 3.8)},${n1(zb - 17)} ${n1(x + 4.2)},${n1(zb - 15.4)} Z" fill="url(#at-pnt-gl)"/>`;
      k += `<path d="M${n1(x + 1.1)},${n1(zb - 19.6)} C${n1(x + 3.4)},${n1(zb - 20)} ${n1(x + 3.8)},${n1(zb - 18.2)} ${n1(x + 3)},${n1(zb - 16.6)}"${st('#1e1712', 0.8, ' stroke-linecap="round"')}/>`;
      // promienie (języki) na ramieniu w płowej glinie
      k += `<path d="M${n1(x - 2.8)},${n1(zb - 16)} l.5,-.9 M${n1(x - 1.4)},${n1(zb - 16.4)} l.3,-.9 M${n1(x)},${n1(zb - 16.5)} v-.9 M${n1(x + 1.4)},${n1(zb - 16.4)} l-.3,-.9 M${n1(x + 2.8)},${n1(zb - 16)} l-.5,-.9"${st(C.clay, 0.4)}/>`;
      k += path(body, 'url(#at-kit-vase)', ' opacity=".5"');
      return k;
    };
    // sztaluga z malowanym pinaksem: okręt na morzu (deska w białej angobie)
    const easel = (x, y) => {
      let e = ell([x - 3, y + 0.6], 12, 4, `rgba(${SH},.28)`);
      e += seg([x + 0.6, y - 3], [x - 0.4, y - 44], '#5e3d1f', 1.4);
      e += seg([x - 8, y + 0.6], [x - 1.6, y - 45], C.wood, 1.7) + seg([x + 8, y + 0.6], [x + 1.6, y - 45], C.wood, 1.7);
      const pw = 24;
      const ph = 19;
      const px = x - pw / 2;
      const py = y - 40.6;
      const pin = `<rect width="${pw}" height="${ph}" fill="#ece4d2"/>`
        + `<path d="M0,12.2 Q6,11.4 12,12.2 T24,12.2 V${ph} H0 Z" fill="#5f8494"/><path d="M0,14.4 Q6,13.6 12,14.4 T24,14.4 M0,16.8 Q6,16 12,16.8 T24,16.8" fill="none" stroke="#9fbcc4" stroke-width=".5"/>`
        // okręt: czarny kadłub z okiem, lniany żagiel w kratę na rei, maszt, wiosła
        + '<g transform="translate(1,1.6)">' + '<path d="M3.4,9.6 L18.2,9.6 Q19.6,9.2 20.4,7.6 L20.8,7.8 Q20.2,10.6 18.6,11.2 L4.6,11.2 Q3,10.8 2.2,9 L2.6,8.8 Z" fill="#1e1712"/>'
        + '<path d="M2.2,9 Q1.4,7.4 2.2,6.2" fill="none" stroke="#1e1712" stroke-width=".7" stroke-linecap="round"/>'
        + '<circle cx="18.4" cy="9.9" r=".42" fill="#ece4d2"/><path d="M11,9.6 V2.4" stroke="#3a2a1c" stroke-width=".55"/>'
        + '<path d="M6.6,3 H15.4 L15,7.8 H7 Z" fill="#e8dcc0" stroke="#5a4636" stroke-width=".35"/><path d="M8.6,3 V7.8 M10.4,3 V7.8 M12.2,3 V7.8 M14,3 V7.8 M6.8,5.4 H15.2" stroke="#8a7454" stroke-width=".25"/>'
        + '<path d="M6,11.2 L5,12.8 M8.4,11.2 L7.4,12.8 M10.8,11.2 L9.8,12.8 M13.2,11.2 L12.2,12.8 M15.6,11.2 L14.6,12.8" stroke="#1e1712" stroke-width=".4"/></g>'
        + `<rect width="${pw}" height="${ph}" fill="none" stroke="#6b4a2a" stroke-width="1.1"/>`;
      e += K.at([px, py], pin);
      e += `<rect x="${n1(x - 14)}" y="${n1(y - 21.8)}" width="28" height="2.4" fill="${C.woodD}"/>` + seg([x - 2, y - 43], [x + 2, y - 43], C.woodD, 1.3);
      return e;
    };
    SPOTS.forEach((sp) => {
      // kontakt pędzla: lekyta nieco dalej od malarza niż krater (smukłe naczynie)
      const off = sp.art === 'lekythos' ? [0.35, -0.39] : [0.32, -0.36];
      const ex = sp.face > 0 ? sp.x + off[0] : sp.x - 0.36;
      const ey = sp.face > 0 ? sp.y + off[1] : sp.y + 0.32;
      const [x, y] = P(ex, ey);
      let c = '';
      if (sp.art === 'pinax') {
        c += bowls(ex - 0.16, ey + 0.16);
        c += easel(x, y);
      } else {
        c += bowls(ex + 0.16, ey - 0.16);
        const th = sp.art === 'krater' ? 21 : 19.6; // blat stojaka: naczynie od ok. 21–23 px w górę
        c += turntable(x, y, sp.art === 'krater' ? 7.6 : 5.8, th);
        c += sp.art === 'krater' ? krater(x, y, th) : lekythos(x, y, th);
      }
      add(ex, ey, c);
    });

    // ===================== basen do szlamowania gliny [0,5,1,1] =====================
    {
      const xa = 0.14;
      const ya = 5.18;
      const w = 0.72;
      const d = 0.56;
      let c = K.sh(xa, ya, w, d, 8, 0.16);
      c += K.boxM(xa, ya, w, d, 5, '#b9ad94', 0, 'plaster');
      c += poly(K.topQ(xa + 0.06, ya + 0.06, xa + w - 0.06, ya + d - 0.06, 5), '#7a5a42');
      c += poly(K.topQ(xa + 0.08, ya + 0.08, xa + w - 0.08, ya + d - 0.08, 5), '#9a7454') + poly([K.P(xa + 0.3, ya + 0.12, 5), K.P(xa + w - 0.12, ya + 0.12, 5), K.P(xa + w - 0.12, ya + 0.3, 5)], 'rgba(255,236,200,.18)');
      // wiosło do mieszania oparte o brzeg i grudy surowej gliny obok
      c += seg(K.P(xa + 0.2, ya + 0.3, 5), K.P(xa + w + 0.08, ya + 0.12, 11), '#7a5530', 1.2) + ell(K.P(xa + 0.24, ya + 0.31, 5.2), 2.4, 1, '#7a5530');
      for (const [gx, gy, r] of [[0.92, 5.86, 3.6], [0.74, 5.9, 2.8], [0.88, 5.7, 2.4]]) {
        const [x, y] = P(gx, gy);
        c += path(`M${n1(x - r)},${n1(y)} Q${n1(x - r * 0.8)},${n1(y - r * 1.2)} ${n1(x)},${n1(y - r * 1.3)} Q${n1(x + r * 0.9)},${n1(y - r * 1.1)} ${n1(x + r)},${n1(y)} Q${n1(x)},${n1(y + r * 0.5)} ${n1(x - r)},${n1(y)} Z`, '#a07a58', ' stroke="#5e4430" stroke-width=".35"');
      }
      add(0.5, 5.5, c);
    }
    // ===================== stos skorup i zbity dzban [5,5,1,1] =====================
    {
      const [x, y] = P(5.5, 5.5);
      let c = ell([x - 2, y + 1], 12, 4, `rgba(${SH},.22)`);
      const shard = (dx, dy, a, cA, cB) => `<path d="M${n1(x + dx - 2.6)},${n1(y + dy)} L${n1(x + dx - 0.6)},${n1(y + dy - 2.2)} L${n1(x + dx + 2.4)},${n1(y + dy - 1.4)} L${n1(x + dx + 1.8)},${n1(y + dy + 0.6)} Z" fill="${cA}" stroke="${cB}" stroke-width=".35" transform="rotate(${a} ${n1(x + dx)} ${n1(y + dy)})"/>`;
      for (const [dx, dy, a, cA] of [[-7, -1, 12, C.clay], [-4, -3, -20, '#1e1712'], [-1, -1.6, 30, C.clay], [3, -2.8, -8, '#1e1712'], [5.6, -0.6, 22, C.clay], [-5, 0.8, 4, '#2a201a'], [1.4, 0.6, -30, C.clay], [-2, -4.6, 18, C.clay], [2, -5, -14, '#1e1712']]) c += shard(dx, dy, a, cA, '#4a2c18');
      // zbity dzban leży na boku, z wyłamanym kawałkiem brzuśca
      c += K.at([x + 1.6, y - 4.4], `<g transform="rotate(-74) scale(.95)">${AK.vaseSVG('oinochoe')}<path d="M-1.6,-3.4 L.4,-4.8 L1.6,-2.6 L-.4,-1.8 Z" fill="#5a3a24"/></g>`);
      add(5.5, 5.5, c);
    }
    return pieces;
  }

  try {
    for (const k of ['plot', 'wall', 'roof', 'door', 'win', 'post', 'slabs', 'vaseSVG', 'fig', 'diphros', 'pedApex']) {
      if (typeof AK[k] !== 'function') throw new Error(`brak AtKit.${k}`);
    }
    if (!/id="at-pnt-kiln"/.test(ART.DEFS || '')) ART.DEFS = (ART.DEFS || '') + DEFS;
    // próbny rysunek (poniżej 1 ms): gdy zestaw rzuca w trakcie rysowania, zostaje moduł Antyku
    const probe = draw(0, 0, ART);
    if (!Array.isArray(probe) || !probe.length || probe.some((q) => !q || typeof q.s !== 'string')) throw new Error('pusty rysunek');
    // wyjątek w rysunku na mapie: raz do konsoli, a w tym miejscu zostaje rysunek Antyku
    const base = (window.Places || {}).painter;
    let failed = false;
    const safeDraw = (x0, y0, A) => {
      try {
        return draw(x0, y0, A);
      } catch (e) {
        if (!failed) console.error('[ateny] Pracownia waz: błąd rysunku, zostaje rysunek Antyku', e);
        failed = true;
        return base && typeof base.draw === 'function' ? base.draw(x0, y0, A) : [];
      }
    };
    (window.Places = window.Places || {}).painter = {
      name: 'Pracownia waz',
      sub: 'grafika i UI',
      plot: [6, 6],
      // kolejność ma znaczenie: silnik maluje prostokąty po kolei (ostatni wygrywa) — najpierw podwórze, potem bruk
      ground: [{ rect: [0, 0, 6, 6], type: 'dirt' }, { rect: [0, 2, 3, 2], type: 'paved' }],
      block: [[0, 0, 3, 3], [3, 0, 2, 3], [0, 3, 1, 1], [3, 3, 2, 1], [1, 4, 1, 1], [0, 5, 1, 1], [5, 5, 1, 1]],
      door: [5, 0],
      spots: SPOTS.map(({ x, y, face, act }) => ({ x, y, face, act })),
      sign: [1.6, 1.4, 104],
      draw: safeDraw,
    };
  } catch (e) {
    console.warn('[ateny] Pracownia waz: zestaw miejsc niekompletny — zostaje Pracownia malarza Antyku', e);
  }
})();
