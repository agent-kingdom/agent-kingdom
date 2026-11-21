'use strict';
// Kuźnia: kamienny warsztat z ciężkim dachem i żarzącym się paleniskiem; kowale kują na dziedzińcu.
// Malowane (art.js, img/blb-*.webp): gliniany piec kopułowy z krótkim wywietrznikiem zamiast ceglanego komina,
// miech, kowadła na pniakach, węgiel, ruda, polana, sztaby, stojak z narzędziami, tarcze; bez obrazów wektor.
(() => {
  const WALL = '#b8a98b'; // wapień ścian
  const PLINTH = '#8f8270'; // ciemny kamień cokołu
  const TRIM = '#d9ccb0'; // jasny kamień obramień
  const ROOF = '#94472a'; // dachówka przyciemniona sadzą
  const BRICK = '#9a583c';
  const WOOD = '#8b5a2b';
  const WOOD_D = '#6b4421';
  const IRON = '#45464e';
  const BRONZE = '#c99a45';

  function draw(x0, y0, A) {
    const { poly, seg, n1, shade } = A;
    const P = (x, y, h = 0) => A.iso(x0 + x, y0 + y, h);
    const fL = (Y, x1, x2, z1, z2) => A.faceL(y0 + Y, x0 + x1, x0 + x2, z1, z2);
    const fR = (X, y1, y2, z1, z2) => A.faceR(x0 + X, y0 + y1, y0 + y2, z1, z2);
    const box = (x, y, w, d, h, c, z = 0) => A.box(x0 + x, y0 + y, w, d, h, c, z);
    const boxM = (x, y, w, d, h, c, z = 0, m = 'stone', t = null) => A.boxM(x0 + x, y0 + y, w, d, h, c, z, m, t);
    const xy = (p) => `${n1(p[0])},${n1(p[1])}`;
    const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
    const line = (pts, stroke, w = 1, extra = '') => `<polyline points="${pts.map(xy).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
    const ell = (p, rx, ry, fill, extra = '') => `<ellipse cx="${n1(p[0])}" cy="${n1(p[1])}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${fill}"${extra}/>`;

    // Łuk w ścianie lewej (płaszczyzna y = Y): podstawa na z1, wezgłowie na zs, strzałka R px.
    const archL = (Y, x1, x2, z1, zs, R, n = 12) => {
      const c = (x1 + x2) / 2;
      const r = (x2 - x1) / 2;
      const a = [P(x1, Y, z1), P(x2, Y, z1)];
      for (let i = 0; i <= n; i++) a.push(P(c + r * Math.cos((Math.PI * i) / n), Y, zs + R * Math.sin((Math.PI * i) / n)));
      return a;
    };
    // Okrąg w płaszczyźnie ściany prawej (x = X) — tarcze, okulus.
    const discR = (X, yc, zc, r) => {
      const a = [];
      for (let i = 0; i < 24; i++) {
        const t = (i / 24) * Math.PI * 2;
        a.push(P(X, yc + r * Math.cos(t), zc + r * 39 * Math.sin(t)));
      }
      return a;
    };
    // Walec pionowy (beczka, pniak): środek podstawy, promień w polach, wysokość w px.
    const cyl = (gx, gy, r, h, c, z = 0) => {
      const [x, y] = P(gx, gy, z);
      const rx = r * 45;
      const ry = rx / 2;
      return path(`M${n1(x - rx)},${n1(y - h)}L${n1(x - rx)},${n1(y)}A${n1(rx)},${n1(ry)} 0 0 0 ${n1(x + rx)},${n1(y)}L${n1(x + rx)},${n1(y - h)}Z`, shade(c, -0.24))
        + path(`M${n1(x - rx * 0.15)},${n1(y - h)}L${n1(x - rx * 0.15)},${n1(y + ry * 0.99)}A${n1(rx)},${n1(ry)} 0 0 0 ${n1(x + rx)},${n1(y)}L${n1(x + rx)},${n1(y - h)}Z`, shade(c, -0.06))
        + ell([x, y - h], rx, ry, shade(c, 0.1));
    };
    const hoop = (gx, gy, r, z, c = IRON, w = 1.2) => {
      const [x, y] = P(gx, gy, z);
      const rx = r * 45;
      return `<path d="M${n1(x - rx)},${n1(y)}A${n1(rx)},${n1(rx / 2)} 0 0 0 ${n1(x + rx)},${n1(y)}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
    };
    // Hełm koryncki z grzebieniem (widok z boku), p = punkt pod hełmem, k = skala.
    const helmet = (p, k = 1, crest = '#8f1a17') => A.at(p, `<g transform="scale(${k})"><path d="M-6,-11 C-9,-20 -3,-24 3,-22 C7,-20 8,-15 6,-10 L4,-1 L1.5,-1 L1.5,-7 L-1,-7 L-3,-1 L-6,-1 Z" fill="url(#gBronze)" stroke="#6e4a1c" stroke-width=".6"/><path d="M-7.5,-17 C-6,-28 7,-29 10,-19 C6,-23 -2,-24 -7.5,-17 Z" fill="${crest}"/></g>`);

    const pieces = [];
    const add = (gx, gy, s) => pieces.push({ d: x0 + gx + y0 + gy, s });

    // ---------- teren: wydeptana ziemia, bruk przy drzwiach ----------
    // Cienie budynków daje miękki cień bloków wypalony w płótnie terenu (core); twardy wielokąt SVG zostawiał ostrą krawędź.
    let g = '';
    // wydeptane, okopcone placki wokół kowadeł
    for (const [gx, gy, r] of [[1.45, 4.95, 0.72], [2.95, 4.05, 0.7], [4.35, 3.2, 0.62]]) {
      const [x, y] = P(gx, gy);
      g += ell([x, y], r * 45, r * 21, 'rgba(70,52,34,.16)') + ell([x + 4, y + 1], r * 26, r * 12, 'rgba(60,44,30,.14)');
    }
    // okruchy węgla przy pryzmie
    for (const [gx, gy] of [[1.2, 3.55], [1.35, 3.7], [0.95, 3.75], [1.5, 3.5], [1.1, 3.95], [2.2, 3.9], [2.45, 4.25]]) g += ell(P(gx, gy), 1.4, 0.8, 'rgba(32,26,22,.5)');
    // wydeptana ścieżka od bramy (pole 5,4) na podwórze i do kowadeł
    for (const [gx, gy, r] of [[5.5, 4.5, 0.5], [4.6, 4.45, 0.55], [3.6, 4.6, 0.55], [2.6, 5.2, 0.5], [4.7, 3.75, 0.4]]) g += ell(P(gx, gy), r * 45, r * 20, 'rgba(225,205,165,.22)');
    // płyty kamienne przed drzwiami
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) {
        const gx = 3.95 + i * 0.5;
        const gy = 0.95 + j * 0.42;
        g += poly([P(gx + 0.03, gy + 0.03), P(gx + 0.47, gy + 0.03), P(gx + 0.47, gy + 0.39), P(gx + 0.03, gy + 0.39)], (i + j) % 2 ? '#bcae94' : '#b3a589');
      }
    }
    // cień kontaktowy u stóp murów
    g += seg(P(0.25, 2.85), P(3.75, 2.85), 'rgba(30,20,10,.35)', 3) + seg(P(3.75, 0.25), P(3.75, 2.85), 'rgba(30,20,10,.3)', 3);
    g += seg(P(2.2, 3.6), P(3.5, 3.6), 'rgba(30,20,10,.35)', 3) + seg(P(3.5, 2.85), P(3.5, 3.6), 'rgba(30,20,10,.3)', 3);
    pieces.push({ ground: true, s: g });

    // ---------- budynek kuźni ----------
    let s = boxM(0.25, 0.25, 3.5, 2.6, 8, PLINTH, 0, 'stone');
    s += boxM(0.35, 0.35, 3.3, 2.4, 60, WALL, 8, 'stone');
    // g-antyk-budowle: malowane ciosy porosu (bla-tAshlar) i sadza nad piecem; bez kafla dawne narożniki z wektora
    const PW = A.blaHas?.('tAshlar');
    if (PW) {
      s += A.blaFace('tAshlar', fL(2.75, 0.35, 3.65, 8, 68), 'L', P(0, 2.75, 0), 32, 0.22) + A.blaFace('tAshlar', fR(3.65, 0.35, 2.75, 8, 68), 'R', P(3.65, 0, 0), 32, 0.03);
      s += poly(fL(2.75, 2.1, 3.65, 8, 68), 'rgba(34,22,12,.16)') + poly(fL(2.75, 2.5, 3.65, 30, 68), 'rgba(34,22,12,.14)') + poly(fR(3.65, 2.35, 2.75, 40, 68), 'rgba(34,22,12,.12)');
    }
    // zabrudzony dół ścian (błoto i sadza)
    s += poly(fL(2.75, 0.35, 3.65, 8, 14), 'rgba(60,42,26,.14)') + poly(fL(2.75, 0.35, 3.65, 14, 20), 'rgba(60,42,26,.07)');
    s += poly(fR(3.65, 0.35, 2.75, 8, 14), 'rgba(60,42,26,.12)') + poly(fR(3.65, 0.35, 2.75, 14, 20), 'rgba(60,42,26,.06)');
    // narożniki z ciosów
    for (let k = 0; k < (PW ? 0 : 9); k++) {
      const z = 8 + k * (60 / 9);
      const z2 = z + 60 / 9;
      const q = k % 2 ? 0.2 : 0.32;
      const st = ' stroke="rgba(60,40,18,.28)" stroke-width=".5"';
      s += poly(fL(2.75, 0.35, 0.35 + q, z, z2), shade(WALL, -0.17), st) + poly(fL(2.75, 3.65 - q, 3.65, z, z2), shade(WALL, -0.17), st);
      s += poly(fR(3.65, 2.75 - q, 2.75, z, z2), shade(WALL, 0.01), st) + poly(fR(3.65, 0.35, 0.35 + q, z, z2), shade(WALL, 0.01), st);
    }
    // okna od frontu (krata, w środku blask ognia)
    const winL = (xa, xb, za, zb) => poly(fL(2.75, xa - 0.06, xb + 0.06, za - 3, zb + 3), TRIM)
      + poly(fL(2.75, xa, xb, za, zb), '#2a1a10')
      + poly(fL(2.75, xa, xb, za, za + (zb - za) * 0.55), '#c8642a', ' class="glow"')
      + [0.33, 0.66].map((t) => seg(P(xa + (xb - xa) * t, 2.75, za), P(xa + (xb - xa) * t, 2.75, zb), IRON, 1)).join('')
      + poly(fL(2.75, xa - 0.08, xb + 0.08, za - 5, za - 3), shade(TRIM, -0.1));
    s += winL(0.62, 0.98, 42, 56) + winL(1.52, 1.88, 42, 56);
    // deska z narzędziami pod oknami: obcęgi i młoty (malowany stojak w płaszczyźnie ściany; bez obrazu wektor)
    if (A.blbHas?.('tools')) s += A.blbWall('tools', P(1.2, 2.78, 22), 30, 'L');
    else s += poly(fL(2.76, 0.45, 1.95, 19, 34), shade(WOOD, -0.08)) + poly(fL(2.76, 0.45, 1.95, 32, 34), shade(WOOD, -0.25));
    if (!A.blbHas?.('tools')) for (const [t, kind] of [[0.56, 'tongs'], [0.74, 'hammer'], [0.92, 'tongs'], [1.1, 'sledge'], [1.3, 'tongs'], [1.48, 'hammer'], [1.66, 'tongs'], [1.82, 'hammer']]) {
      const p = P(t, 2.78, 31);
      s += `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r=".9" fill="#2b1d12"/>`;
      if (kind === 'tongs') s += line([[p[0] - 0.4, p[1]], [p[0] + 1.5, p[1] + 9], [p[0] + 0.5, p[1] + 16]], '#2f3036', 1.1) + line([[p[0] + 0.4, p[1]], [p[0] - 0.9, p[1] + 9], [p[0] - 1.7, p[1] + 16]], '#3c3d44', 1.1);
      else s += seg(p, [p[0], p[1] + 12.5], '#6b4a2a', 1.4) + `<rect x="${n1(p[0] - (kind === 'sledge' ? 3.6 : 2.8))}" y="${n1(p[1] + 11.5)}" width="${kind === 'sledge' ? 7.2 : 5.6}" height="${kind === 'sledge' ? 4 : 3.2}" rx=".6" fill="${IRON}"/>`;
    }
    // drzwi w szczycie (od strony drogi): futryna, nadproże, skrzydło uchylone na żar wewnątrz
    s += A.stairs(x0 + 3.75, y0 + 1.02, 0.36, 1.06, 2, 8, '#a99b80', 'x');
    s += poly(fR(3.65, 1.04, 2.06, 8, 61), TRIM);
    s += poly(fR(3.65, 1.13, 1.97, 8, 55), '#24170e');
    s += poly(fR(3.65, 1.15, 1.52, 8, 32), '#b8541f', ' class="glow"');
    s += poly(fR(3.66, 1.55, 1.97, 8, 55), WOOD);
    for (const t of [0.1, 0.21, 0.32]) s += seg(P(3.66, 1.55 + t, 8), P(3.66, 1.55 + t, 55), shade(WOOD, -0.3), 0.6);
    for (const z of [16, 32, 47]) s += seg(P(3.66, 1.57, z), P(3.66, 1.95, z), IRON, 1.4);
    s += `<circle cx="${n1(P(3.66, 1.62, 31)[0])}" cy="${n1(P(3.66, 1.62, 31)[1])}" r="1.4" fill="none" stroke="${IRON}" stroke-width=".9"/>`;
    // okienka w ścianie szczytowej
    const winR = (ya, yb, za, zb) => poly(fR(3.65, ya - 0.06, yb + 0.06, za - 3, zb + 3), TRIM)
      + poly(fR(3.65, ya, yb, za, zb), '#2a1a10')
      + poly(fR(3.65, ya, yb, za, za + (zb - za) * 0.5), '#a9521f', ' class="glow"')
      + seg(P(3.65, (ya + yb) / 2, za), P(3.65, (ya + yb) / 2, zb), IRON, 1)
      + poly(fR(3.65, ya - 0.08, yb + 0.08, za - 5, za - 3), shade(TRIM, -0.06));
    s += winR(0.52, 0.82, 36, 51) + winR(2.25, 2.55, 36, 51);
    // gzyms pod okapem
    s += box(0.3, 0.3, 3.4, 2.5, 4, '#cdbf9f', 68);
    // ciężki dach z dachówki
    const RZ = 72;
    const RH = 36;
    s += A.gableX(x0 + 0.3, y0 + 0.3, 3.4, 2.5, RZ, RH, ROOF, WALL, 0.18);
    {
      // osmolone dachówki wokół komina (płaszczyzna przedniej połaci)
      const zr = (y) => RZ + ((2.98 - y) / (2.98 - 1.55)) * RH;
      s += poly([P(2.15, 2.98, zr(2.98)), P(3.55, 2.98, zr(2.98)), P(3.4, 2.2, zr(2.2)), P(2.85, 1.85, zr(1.85)), P(2.3, 2.25, zr(2.25))], 'rgba(30,22,18,.2)');
      s += poly([P(2.4, 2.98, zr(2.98)), P(3.3, 2.98, zr(2.98)), P(3.15, 2.45, zr(2.45)), P(2.6, 2.45, zr(2.45))], 'rgba(30,22,18,.14)');
    }
    const r1 = P(0.12, 1.55, RZ + RH);
    const r2 = P(3.88, 1.55, RZ + RH);
    const gb = P(3.88, 0.12, RZ);
    const gc = P(3.88, 2.98, RZ);
    // gzyms szczytu (geison) i tympanon z godłem kuźni: skrzyżowany młot i obcęgi
    s += line([gb, r2, gc], TRIM, 2.6) + seg(gb, gc, shade(TRIM, -0.08), 2.4);
    {
      const c = P(3.88, 1.55, RZ + 13);
      // malowany terakotowy medalion z młotem i obcęgami (art.js, img/blb-medT.webp); bez obrazu wektor
      if (A.blbHas?.('medT')) s += A.blbWall('medT', c, 19, 'R');
      else {
      s += ell(c, 9.5, 8.5, shade(WALL, -0.32));
      s += seg([c[0] - 6, c[1] + 5], [c[0] + 5, c[1] - 6], '#6b4a2a', 1.8) + `<rect x="${n1(c[0] + 2)}" y="${n1(c[1] - 9)}" width="7" height="4" rx=".8" fill="${BRONZE}" transform="rotate(45 ${n1(c[0] + 5)} ${n1(c[1] - 7)})"/>`;
      s += line([[c[0] + 6, c[1] + 5], [c[0] - 2, c[1] - 3], [c[0] - 6, c[1] - 6]], BRONZE, 1.4) + line([[c[0] + 4, c[1] + 6], [c[0] - 3, c[1] - 2], [c[0] - 4.5, c[1] - 7]], shade(BRONZE, -0.2), 1.4);
      }
    }
    // gąsiory na kalenicy (bez malowanego rzędu z art.js)
    if (!A.blbHas?.('ridge')) for (let i = 0; i <= 14; i++) {
      const p = [r1[0] + ((r2[0] - r1[0]) * i) / 14, r1[1] + ((r2[1] - r1[1]) * i) / 14];
      s += `<circle cx="${n1(p[0])}" cy="${n1(p[1] - 0.6)}" r="2.1" fill="${shade(ROOF, -0.1)}"/>`;
    }
    s += seg(r1, r2, shade(ROOF, -0.22), 2.2);
    // antefiksy na okapie i akroterion na szczycie
    const palm = (p, k) => path(`M${n1(p[0] - 2.2 * k)},${n1(p[1] + 0.5)}Q${n1(p[0] - 2.6 * k)},${n1(p[1] - 4.5 * k)} ${n1(p[0])},${n1(p[1] - 5.5 * k)}Q${n1(p[0] + 2.6 * k)},${n1(p[1] - 4.5 * k)} ${n1(p[0] + 2.2 * k)},${n1(p[1] + 0.5)}Z`, '#d2b48a', ' stroke="#7a3b20" stroke-width=".5"');
    // g-antyk-budowle: terakotowe antefiksy i akroterion z arkusza bla-* zamiast kremowych „zębów”
    if (A.blaHas?.('antefix')) {
      for (let i = 0; i <= 12; i++) { const q = P(0.12 + i * 0.313, 2.98, RZ); s += A.blaSprite('antefix', [q[0], q[1] + 1], 7); }
      s += A.blaSprite('acro', [r2[0], r2[1] + 1.5], 13) + A.blaSprite('antefix', [gb[0], gb[1] + 1], 8.5) + A.blaSprite('antefix', [gc[0], gc[1] + 1], 8.5);
    } else {
      for (let i = 0; i <= 12; i++) s += palm(P(0.12 + i * 0.313, 2.98, RZ), 1);
      s += palm(r2, 1.9) + palm(gb, 1.2) + palm(gc, 1.2);
    }
    // daszek nad drzwiami na dwóch zastrzałach
    for (const t of [1.0, 2.1]) s += seg(P(3.66, t, 50), P(3.98, t, 62), WOOD_D, 2) + seg(P(3.66, t, 62), P(3.98, t, 62), WOOD_D, 1.6);
    s += poly([P(3.66, 0.94, 68), P(4.02, 0.94, 61), P(4.02, 2.16, 61), P(3.66, 2.16, 68)], shade(ROOF, -0.04));
    s += poly([P(3.66, 0.94, 68), P(4.02, 0.94, 61), P(4.02, 2.16, 61), P(3.66, 2.16, 68)], 'url(#tileR)');
    s += poly([P(4.02, 0.94, 61), P(4.02, 2.16, 61), P(4.02, 2.16, 59), P(4.02, 0.94, 59)], shade(ROOF, -0.3));
    s += poly([P(3.66, 2.16, 68), P(4.02, 2.16, 61), P(4.02, 2.16, 59), P(3.66, 2.16, 66)], shade(ROOF, -0.4));
    // wywietrznik na kalenicy (odprowadza żar z kuźni)
    {
      const vx = 2.75;
      const vw = 0.5;
      s += boxM(vx, 1.3, vw, 0.5, 12, WALL, RZ + RH - 8, 'stone');
      s += poly(fR(vx + vw, 1.38, 1.72, RZ + RH - 4, RZ + RH + 2), '#2a1a10') + poly(fL(1.8, vx + 0.08, vx + vw - 0.08, RZ + RH - 4, RZ + RH + 2), '#2a1a10');
      s += A.gableX(x0 + vx, y0 + 1.3, vw, 0.5, RZ + RH + 4, 8, ROOF, WALL, 0.08);
    }
    add(2.0, 1.55, A.blaWarm ? A.blaWarm([{ s }])[0].s : s); // g-antyk-budowle: ciepły poros zamiast szarości

    // ---------- palenisko z miechem ----------
    // Malowany niski piec kopułowy z gliny na kamiennej podstawie (jak w Atenach, bez cegły i bez wysokiego komina):
    // otwór z żarem ku dziedzińcowi, koryto do hartowania z przodu, krótki gliniany wywietrznik z daszkiem.
    if (A.blbHas?.('kiln')) {
      const KH = 96;
      const KW = (KH * 305) / 380;
      const f = P(2.98, 3.62);
      let k = A.shadowBox(x0 + 2.2, y0 + 2.8, 1.3, 0.85, 40, 0.2);
      k += A.blb('kiln', f, KH);
      // żar w otworze (ta sama klasa glow co okna: pulsuje tylko przy pracy)
      const gx = f[0] - KW / 2 + KW * 0.72;
      const gy = f[1] - KH + KH * 0.6;
      k += '<defs><radialGradient id="blbKilnGlow"><stop offset="0" stop-color="#ffd884" stop-opacity=".95"/><stop offset=".55" stop-color="#ff8a2a" stop-opacity=".5"/><stop offset="1" stop-color="#ff6a1a" stop-opacity="0"/></radialGradient></defs>';
      k += ell([gx, gy + KH * 0.02], KW * 0.13, KH * 0.1, 'url(#blbKilnGlow)', ' class="glow"');
      k += A.smoke([f[0] - KW / 2 + KW * 0.5, f[1] - KH + 2]);
      // miech na ramie po prawej, dyszą do pieca
      if (A.blbHas('bellows')) k += A.blb('bellows', P(3.88, 3.36), 28, { shadow: 10 });
      // koszyk z rudą przy piecu
      if (A.blbHas('ore')) k += A.blb('ore', P(2.12, 3.78), 15, { shadow: 6 });
      add(2.85, 3.15, k);
    } else {
    s = boxM(2.2, 2.72, 1.3, 0.88, 6, PLINTH, 0, 'stone');
    s += boxM(2.25, 2.75, 1.2, 0.8, 36, BRICK, 6, 'brick');
    s += box(2.2, 2.72, 1.3, 0.88, 4, '#c4b596', 42);
    // okap zwężający się ku kominowi
    const hb = [[2.3, 2.78], [3.4, 2.78], [3.4, 3.52], [2.3, 3.52]];
    const ht = [[2.58, 2.9], [3.16, 2.9], [3.16, 3.38], [2.58, 3.38]];
    const hoodL = [P(hb[3][0], hb[3][1], 46), P(hb[2][0], hb[2][1], 46), P(ht[2][0], ht[2][1], 64), P(ht[3][0], ht[3][1], 64)];
    const hoodR = [P(hb[1][0], hb[1][1], 46), P(hb[2][0], hb[2][1], 46), P(ht[2][0], ht[2][1], 64), P(ht[1][0], ht[1][1], 64)];
    s += poly(hoodL, shade(BRICK, -0.2)) + poly(hoodL, 'url(#brickL)') + poly(hoodR, shade(BRICK, -0.04)) + poly(hoodR, 'url(#brickR)');
    // smukły komin z koroną z kamienia
    s += boxM(2.58, 2.9, 0.58, 0.48, 118, BRICK, 64, 'brick');
    s += poly(fL(3.38, 2.58, 3.16, 150, 182), 'rgba(28,20,16,.3)') + poly(fR(3.16, 2.9, 3.38, 150, 182), 'rgba(28,20,16,.24)');
    s += box(2.53, 2.85, 0.68, 0.58, 4, '#a39478', 176) + box(2.5, 2.82, 0.74, 0.64, 5, PLINTH, 180);
    s += box(2.64, 2.96, 0.46, 0.36, 2, '#24170e', 185);
    s += A.smoke(P(2.87, 3.14, 190));
    // paszcza paleniska: kamienny łuk z klińcami, czeluść, żar
    s += poly(archL(3.55, 2.4, 3.3, 6, 22, 16), TRIM, ' stroke="rgba(60,40,18,.35)" stroke-width=".6"');
    for (let i = 1; i < 7; i++) {
      const t = (Math.PI * i) / 7;
      s += seg(P(2.85 + 0.35 * Math.cos(t), 3.55, 22 + 11 * Math.sin(t)), P(2.85 + 0.45 * Math.cos(t), 3.55, 22 + 16 * Math.sin(t)), 'rgba(60,40,18,.45)', 0.6);
    }
    s += poly(archL(3.55, 2.5, 3.2, 8, 22, 11), '#1e120b');
    s += poly(archL(3.55, 2.53, 3.17, 8, 21, 9.5), 'url(#gGlow)', ' class="glow"');
    for (const [t, z, c] of [[2.62, 10, '#ffcf6a'], [2.74, 9, '#ff9a3a'], [2.86, 10.5, '#ffe08a'], [2.98, 9, '#ff9a3a'], [3.08, 10, '#ffcf6a']]) s += ell(P(t, 3.55, z), 2.2, 1.3, c);
    // kamienne koryto z wodą do hartowania pod paszczą
    s += boxM(2.42, 3.58, 0.86, 0.26, 7, '#a99b80', 0, 'stone');
    s += poly([P(2.47, 3.62, 7), P(3.23, 3.62, 7), P(3.23, 3.8, 7), P(2.47, 3.8, 7)], '#4d7f93');
    s += seg(P(2.6, 3.7, 7), P(2.95, 3.7, 7), '#a9cfd9', 0.8, ' opacity=".8"');
    // miech: profil gruszkowy z mieszkiem, dysza w boku paleniska, dźwignia
    const by = 3.3;
    const bz = 12;
    const prof = (z) => [P(3.47, by, bz + 1.5 + z * 0.15), P(3.62, by, bz - 3 + z * 0.1), P(3.95, by, bz - 5), P(4.08, by, bz - 1), P(4.08, by, bz + 2 + z), P(3.95, by, bz + 5 + z), P(3.62, by, bz + 4 + z * 0.4)];
    s += seg(P(3.7, by, 0), P(3.7, by, bz - 3.5), WOOD_D, 2) + seg(P(4.0, by, 0), P(4.0, by, bz - 4.5), WOOD_D, 2);
    s += poly(prof(5), '#6e4528', ' stroke="#3e2614" stroke-width=".7"');
    for (const t of [0.35, 0.55, 0.75]) s += seg(P(3.62 + t * 0.46, by, bz - 3 + t * 1), P(3.62 + t * 0.46, by, bz + 4 + t * 3.5), '#4e2f19', 0.7);
    s += line([P(3.62, by, bz - 3), P(3.95, by, bz - 5), P(4.08, by, bz - 1)], WOOD, 2);
    s += line([P(3.62, by, bz + 6), P(3.95, by, bz + 10), P(4.08, by, bz + 7)], WOOD, 2);
    s += seg(P(3.5, by, bz + 1.5), P(3.4, by, bz + 1.5), BRONZE, 2.4);
    s += seg(P(4.04, by, bz + 8), P(4.3, by, bz + 22), WOOD_D, 1.8) + `<circle cx="${n1(P(4.3, by, bz + 22)[0])}" cy="${n1(P(4.3, by, bz + 22)[1])}" r="1.6" fill="${WOOD_D}"/>`;
    {
      const p = P(2.85, 3.72, 9);
      s += `<g transform="translate(${n1(p[0])},${n1(p[1])}) scale(.42)">${A.smoke([0, 0])}</g>`;
    }
    add(2.85, 3.15, s);
    }

    // ---------- dziedziniec ----------
    // kowadła na pniakach, na każdym inna robota (rozgrzany miecz, grot, hełm)
    const anvil = (gx, gy, work, flip) => {
      const [x, y] = P(gx, gy);
      let a = A.blb?.('anvil', [x, y + 2.5], 19, { shadow: 7 }) || '';
      if (!a) {
        a = path(`M${n1(x - 6.5)},${n1(y + 0.5)}Q${n1(x - 5)},${n1(y - 2)} ${n1(x - 4.5)},${n1(y - 1)}L${n1(x + 4.5)},${n1(y - 1)}Q${n1(x + 5)},${n1(y - 2)} ${n1(x + 6.5)},${n1(y + 0.5)}Z`, '#5a3d22');
        a += A.anvil(x0 + gx, y0 + gy);
      }
      a += seg([x - 3, y - 2.5], [x - 2.6, y - 6.5], 'rgba(40,24,10,.45)', 0.6) + seg([x + 1.5, y - 1.5], [x + 1.8, y - 6], 'rgba(40,24,10,.45)', 0.6);
      if (work === 'sword') a += path(`M${n1(x - 7)},${n1(y - 15.3)}L${n1(x + 5)},${n1(y - 15.6)}L${n1(x + 7.5)},${n1(y - 15)}L${n1(x + 5)},${n1(y - 14.4)}L${n1(x - 7)},${n1(y - 14.6)}Z`, '#ff8a3a') + seg([x - 10, y - 15], [x - 7, y - 15], '#3a2a1c', 1.6);
      if (work === 'spear') a += path(`M${n1(x - 3)},${n1(y - 15.2)}L${n1(x + 3)},${n1(y - 16.4)}L${n1(x + 7)},${n1(y - 15)}L${n1(x + 3)},${n1(y - 14.4)}Z`, '#ff7a2a');
      if (work === 'helmet') a += path(`M${n1(x - 5)},${n1(y - 14.5)}C${n1(x - 5.5)},${n1(y - 22)} ${n1(x + 4.5)},${n1(y - 23)} ${n1(x + 5)},${n1(y - 16.5)}L${n1(x + 5)},${n1(y - 14.5)}L${n1(x + 2.5)},${n1(y - 14.5)}L${n1(x + 2.5)},${n1(y - 17)}L${n1(x + 0.5)},${n1(y - 17)}L${n1(x - 1)},${n1(y - 14.5)}Z`, 'url(#gBronze)', ' stroke="#7a5420" stroke-width=".5"');
      return flip ? `<g transform="translate(${n1(2 * x)},0) scale(-1,1)">${a}</g>` : a;
    };
    for (const sp of SPOTS) {
      const ax = sp.face > 0 ? sp.x + 0.32 : sp.x - 0.36;
      const ay = sp.face > 0 ? sp.y - 0.36 : sp.y + 0.32;
      add(ax, ay, anvil(ax, ay, sp.work, sp.face < 0));
    }

    // pryzma węgla drzewnego przy murze (malowana z koszem; bez obrazu wektor)
    if (A.blbHas?.('coal')) add(0.95, 3.35, A.blb('coal', P(0.78, 3.55), 22, { shadow: 16 }));
    else {
      const [x, y] = P(0.95, 3.35);
      let c = A.shadow([x - 3, y], 18, 6.5);
      c += path(`M${n1(x - 19)},${n1(y + 1)}Q${n1(x - 13)},${n1(y - 12)} ${n1(x - 2)},${n1(y - 14)}Q${n1(x + 10)},${n1(y - 12)} ${n1(x + 18)},${n1(y + 2)}Q${n1(x)},${n1(y + 8)} ${n1(x - 19)},${n1(y + 1)}Z`, '#2c2622');
      c += path(`M${n1(x - 2)},${n1(y - 14)}Q${n1(x + 10)},${n1(y - 12)} ${n1(x + 18)},${n1(y + 2)}Q${n1(x + 9)},${n1(y + 6)} ${n1(x + 2)},${n1(y + 6)}Q${n1(x + 4)},${n1(y - 5)} ${n1(x - 2)},${n1(y - 14)}Z`, '#3b342e');
      for (const [dx, dy] of [[-10, -4], [-5, -10], [3, -8], [9, -2], [-13, 0], [0, -3], [12, 1], [-6, 2], [5, 3]]) c += `<path d="M${n1(x + dx - 1.6)},${n1(y + dy)}l1.6,-1.4l1.8,1l-.6,1.5z" fill="#5d564f"/>`;
      // kosz z węglem obok
      const [bx, bw] = P(0.3, 3.75);
      c += A.shadow([bx, bw], 8, 3.5) + path(`M${n1(bx - 6.5)},${n1(bw - 11)}L${n1(bx - 5)},${n1(bw)}Q${n1(bx)},${n1(bw + 2.6)} ${n1(bx + 5)},${n1(bw)}L${n1(bx + 6.5)},${n1(bw - 11)}Z`, '#9b7a45');
      for (let k = -4.5; k <= 4.5; k += 2.25) c += seg([bx + k, bw - 10.5], [bx + k * 0.8, bw + 1], '#6e5428', 0.6);
      c += seg([bx - 6, bw - 5.5], [bx + 6, bw - 5.5], '#6e5428', 0.7) + ell([bx, bw - 11], 6.5, 2.8, '#2c2622');
      add(0.95, 3.35, c);
    }
    // beczka na deszczówkę przy narożniku
    {
      const bx = 0.12;
      const by = 3.05;
      let c = A.blb?.('barrel2', P(bx, by + 0.08), 24, { shadow: 9 }) || '';
      if (!c) {
        c = A.shadow(P(bx, by), 10, 4.5) + cyl(bx, by, 0.2, 22, '#7a5230');
        for (const z of [3, 11, 19]) c += hoop(bx, by, 0.2, z);
        const top = P(bx, by, 22);
        c += ell(top, 7.4, 3.4, '#4d7f93') + ell([top[0] + 1.5, top[1] - 0.6], 3.4, 1.1, '#a9cfd9', ' opacity=".7"');
      }
      add(bx, by, c);
    }
    // gotowe tarcze oparte o ścianę szczytową
    {
      let c = '';
      const shield = (yc, zc, dev) => {
        let q = poly(discR(3.73, yc, zc, 0.33), '#7a5420') + poly(discR(3.74, yc, zc, 0.29), 'url(#gBronze)');
        if (dev === 'lambda') q += line([P(3.75, yc + 0.12, zc - 6), P(3.75, yc, zc + 6), P(3.75, yc - 0.12, zc - 6)], '#5a3a14', 1.8);
        if (dev === 'ring') q += poly(discR(3.75, yc, zc, 0.12), 'none', ' stroke="#7a5420" stroke-width="1.4"');
        return q;
      };
      if (A.blbHas?.('aspis1')) c += A.blbWall('aspis5', P(3.74, 0.56, 13), 16, 'R') + A.blbWall('aspis1', P(3.75, 0.82, 12.5), 16, 'R');
      else c += shield(0.58, 13.5, 'ring') + shield(0.8, 13, 'lambda');
      add(3.85, 0.75, c);
    }
    // stojak z gotowymi włóczniami pod tylną granicą podwórza
    if (A.blbHas?.('srack')) add(4.75, 0.3, A.blb('srack', P(4.84, 0.42), 62, { shadow: 16 }));
    else {
      const Y = 0.3;
      let c = A.shadowBox(x0 + 4.15, y0 + Y - 0.05, 1.2, 0.1, 20, 0.16);
      c += box(4.18, Y - 0.05, 0.1, 0.1, 30, WOOD_D) + box(5.22, Y - 0.05, 0.1, 0.1, 30, WOOD_D);
      c += box(4.12, Y - 0.04, 1.26, 0.08, 3, WOOD, 26);
      for (let k = 0; k < 6; k++) {
        const t = 4.32 + k * 0.17;
        const tip = P(t + 0.02, Y - 0.02, 64 + (k % 3) * 3);
        c += seg(P(t - 0.02, Y + 0.24, 0), tip, k % 2 ? '#6b4a2a' : '#7a5532', 1.4) + poly([[tip[0], tip[1] - 7], [tip[0] + 1.9, tip[1] + 0.6], [tip[0] - 1.5, tip[1] + 0.8]], BRONZE);
      }
      add(4.75, Y, c);
    }
    // stojak z gotową zbroją: hełm koryncki na krzyżaku z pancerzem
    if (A.blbHas?.('armour')) {
      add(4.42, 0.85, A.blb('armour', P(4.42, 0.9), 46, { shadow: 9 }));
      if (A.blbHas('greaves')) add(5.3, 1.8, A.blb('greaves', P(5.3, 1.85), 14, { shadow: 9 }));
    } else {
      const gx = 4.42;
      const gy = 0.85;
      const b = P(gx, gy);
      let c = A.shadow(b, 9, 3.6) + box(gx - 0.12, gy - 0.12, 0.24, 0.24, 3, WOOD_D, 0) + seg(b, [b[0], b[1] - 40], WOOD_D, 2);
      c += seg([b[0] - 9, b[1] - 30], [b[0] + 9, b[1] - 30], WOOD_D, 1.8);
      c += path(`M${n1(b[0] - 8)},${n1(b[1] - 31)}Q${n1(b[0])},${n1(b[1] - 35)} ${n1(b[0] + 8)},${n1(b[1] - 31)}L${n1(b[0] + 6.5)},${n1(b[1] - 16)}Q${n1(b[0])},${n1(b[1] - 13)} ${n1(b[0] - 6.5)},${n1(b[1] - 16)}Z`, 'url(#gBronze)', ' stroke="#6e4a1c" stroke-width=".6"');
      c += path(`M${n1(b[0] - 3.5)},${n1(b[1] - 27)}Q${n1(b[0])},${n1(b[1] - 25)} ${n1(b[0] + 3.5)},${n1(b[1] - 27)}M${n1(b[0] - 3)},${n1(b[1] - 21)}Q${n1(b[0])},${n1(b[1] - 19.5)} ${n1(b[0] + 3)},${n1(b[1] - 21)}M${n1(b[0])},${n1(b[1] - 30)}V${n1(b[1] - 15)}`, 'none', ' stroke="#7a5420" stroke-width=".7"');
      for (let k = -6; k <= 6; k += 2.4) c += `<rect x="${n1(b[0] + k - 1)}" y="${n1(b[1] - 16)}" width="2" height="5" fill="#a07a3c"/>`;
      c += helmet([b[0] + 0.5, b[1] - 32], 0.85);
      add(gx, gy, c);
    }
    // skrzynia z grotami i sztaby żelaza w prawym rogu
    {
      let c = A.blb?.('scrate', P(5.67, 0.86), 15, { shadow: 9 }) || A.box(x0 + 5.42, y0 + 0.55, 0.5, 0.36, 12, WOOD) + seg(P(5.42, 0.91, 6), P(5.92, 0.91, 6), IRON, 1.1) + seg(P(5.92, 0.55, 6), P(5.92, 0.91, 6), IRON, 1.1);
      if (!A.blbHas?.('scrate')) for (let k = 0; k < 3; k++) {
        const p = P(5.5 + k * 0.14, 0.73, 13);
        c += poly([[p[0] - 1.6, p[1] + 1], [p[0], p[1] - 5], [p[0] + 1.6, p[1] + 1]], '#7d7f88');
      }
      if (A.blbHas?.('bars')) c += A.blb('bars', P(5.7, 1.32), 13, { shadow: 9 });
      else {
        for (let k = 0; k < 3; k++) c += A.box(x0 + 5.45, y0 + 1.1 + k * 0.12, 0.44, 0.09, 3, k % 2 ? '#55565e' : '#61626a', 0);
        for (let k = 0; k < 2; k++) c += A.box(x0 + 5.49, y0 + 1.16 + k * 0.12, 0.44, 0.09, 3, '#5a5b63', 3);
      }
      add(5.65, 1.0, c);
    }
    // osełka na kole w przednim rogu podwórza, przy bramie (z dala od dróg do kowadeł)
    {
      const gx = 5.38;
      const gy = 5.45;
      let c = A.blb?.('grind', P(gx, gy + 0.1), 27, { shadow: 13 }) || '';
      if (!c) {
        c = A.shadow(P(gx, gy), 15, 5.5) + box(gx - 0.45, gy - 0.12, 0.9, 0.24, 4, WOOD, 0);
        c += seg(P(gx - 0.3, gy, 4), P(gx - 0.3, gy, 20), WOOD_D, 2.4) + seg(P(gx + 0.3, gy, 4), P(gx + 0.3, gy, 20), WOOD_D, 2.4);
        c += A.wheel(x0 + gx, y0 + gy, 20, 0.34, '#a29a88');
        c += seg(P(gx - 0.36, gy, 20), P(gx + 0.48, gy, 20), WOOD_D, 1.8) + seg(P(gx + 0.48, gy, 20), P(gx + 0.48, gy, 12), WOOD_D, 1.6);
      }
      c += A.amphora(x0 + gx - 0.52, y0 + gy + 0.2, 0.8, '#9a4e2a');
      add(gx, gy, c);
    }
    // stos polan i pniak z siekierą
    {
      let c = A.shadow(P(0.55, 5.65), 18, 5);
      if (A.blbHas?.('logs')) c += A.blb('logs', P(0.5, 5.78), 21);
      else for (let r = 0; r < 3; r++) {
        for (let k = 0; k < 4 - r; k++) {
          const gx = 0.22 + k * 0.17 + r * 0.085;
          const p = P(gx, 5.62, 3 + r * 5.2);
          c += `<rect x="${n1(p[0] - 6.5)}" y="${n1(p[1] - 2.7)}" width="13" height="5.4" rx="2.6" fill="${(k + r) % 2 ? '#7a5230' : '#6b4626'}" transform="rotate(26.6 ${n1(p[0])} ${n1(p[1])})"/>`;
          c += ell(P(gx + 0.12, 5.62, 3 + r * 5.2), 2.2, 2.6, '#c79a62', ' stroke="#7a5230" stroke-width=".5"');
        }
      }
      if (A.blbHas?.('stump')) c += A.blb('stump', P(1.15, 5.8), 17, { shadow: 6 });
      else {
      c += cyl(1.15, 5.75, 0.13, 7, '#7a5230') + ell(P(1.15, 5.75, 7), 5.4, 2.6, '#c79a62');
      const ax = P(1.15, 5.75, 7);
      c += seg([ax[0] + 1, ax[1]], [ax[0] + 7, ax[1] - 11], '#6b4a2a', 1.4) + path(`M${n1(ax[0] - 1)},${n1(ax[1] + 0.5)}L${n1(ax[0] + 3)},${n1(ax[1] - 3)}L${n1(ax[0] + 2)},${n1(ax[1] + 1)}Z`, IRON);
      }
      add(0.7, 5.65, c);
    }
    // dachówka kuźni zwietrzała i okopcona (art.js: data-akw -> akm-tileW)
    if (A.blbWeather) for (const p of pieces) p.s = A.blbWeather(p.s);
    return pieces;
  }

  // Stanowiska kowali: każdy patrzy na swoje kowadło (kowadło nieco za nim, żeby kowal był z przodu).
  const SPOTS = [
    { x: 1.3, y: 5.2, face: 1, act: 'forge', work: 'sword' },
    { x: 2.75, y: 4.35, face: 1, act: 'forge', work: 'spear' },
    { x: 4.62, y: 3.0, face: -1, act: 'forge', work: 'helmet' },
  ];

  (window.Places = window.Places || {}).forge = {
    name: 'Kuźnia',
    sub: 'pisanie kodu',
    plot: [6, 6],
    // kolejność ma znaczenie: silnik maluje prostokąty po kolei (ostatni wygrywa), więc najpierw całe podwórze, potem bruk
    ground: [{ rect: [0, 0, 6, 6], type: 'dirt' }, { rect: [4, 1, 2, 2], type: 'paved' }],
    block: [[0, 0, 4, 3], [2, 3, 2, 1], [0, 3, 2, 1], [4, 0, 2, 1], [5, 1, 1, 1], [1, 4, 1, 1], [4, 5, 2, 1], [0, 5, 1, 1]],
    door: [5, 4],
    // Rola stanowiska (data-role na postaci): przy hełmie klepie kopułę, przy mieczu i włóczni klepie ostrze.
    spots: SPOTS.map(({ x, y, face, act, work }) => ({ x, y, face, act, role: work === 'helmet' ? 'helmet' : 'blade' })),
    sign: [3.2, 0.9, 138],
    draw,
  };
})();
