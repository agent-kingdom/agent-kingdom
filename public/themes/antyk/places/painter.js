'use strict';
// Pracownia malarza: tynkowany dom z pergolą obrośniętą winoroślą; malarze malują przy sztalugach na dziedzińcu.
// Regał z wazami, stół z pigmentami, blok marmuru z popiersiem, malowana kora, deski, wiadro i donica są malowane
// (art.js, img/blb-*.webp); bez obrazów wektor.
(() => {
  const PLASTER = '#d9c49c'; // g-antyk-budowle: ciepły wapienny tynk (było #e6dbc3, czytało się jak biel)
  const PLINTH = '#a39478';
  const TRIM = '#d9ccb0';
  const ROOF = '#b4633b';
  const WOOD = '#8b5a2b';
  const WOOD_D = '#6b4421';
  const SHUTTER = '#5d7d8c'; // okiennice malowane na szaroniebiesko
  const LEAF = ['#5e7a3e', '#6d8a48', '#7b9156', '#8aa163'];
  const GRAPE = '#5b3a5e';

  // Stanowiska malarzy: sztaluga obok, nieco z tyłu, obraz zwrócony do widza.
  const SPOTS = [
    { x: 1.65, y: 5.35, face: 1, act: 'painter', art: 'landscape' },
    { x: 3.15, y: 4.35, face: 1, act: 'painter', art: 'helmet' },
    { x: 5.2, y: 3.35, face: -1, act: 'painter', art: 'ui' },
  ];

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
    const circ = (p, r, fill, extra = '') => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${n1(r)}" fill="${fill}"${extra}/>`;

    const pieces = [];
    const add = (gx, gy, s) => pieces.push({ d: x0 + gx + y0 + gy, s });

    // ---------- teren: cień domu, plamy farby, płyty przed domem ----------
    let g = A.shadowBox(x0 + 0.3, y0 + 0.3, 2.6, 2.4, 60, 0.2);
    // g-antyk-budowle: przed wejściem jeden malowany bruk (paveT z art.js) zamiast kremowych płyt z wektora
    if (A.akHas?.('statue')) {
      const q = [P(0.32, 2.78), P(2.88, 2.78), P(2.88, 3.62), P(0.32, 3.62)];
      g += poly(q, '#a8987a') + poly(q, 'url(#paveT)') + seg(P(0.32, 3.62), P(2.88, 3.62), 'rgba(60,44,24,.3)', 1.2);
    } else for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 2; j++) {
        const gx = 0.35 + i * 0.5;
        const gy = 2.78 + j * 0.42;
        g += poly([P(gx + 0.03, gy + 0.03), P(gx + 0.47, gy + 0.03), P(gx + 0.47, gy + 0.39), P(gx + 0.03, gy + 0.39)], (i + j) % 2 ? '#d1c5ab' : '#c8bb9f');
      }
    }
    for (const [gx, gy, c, r] of [[1.9, 5.15, '#a3241f', 1.6], [2.05, 5.3, '#3b6f9a', 1.1], [3.4, 4.2, '#d9a43a', 1.5], [3.55, 4.35, '#a3241f', 0.9], [4.85, 3.55, '#3b6f9a', 1.4], [5.0, 3.75, '#6d8a48', 1], [4.7, 3.4, '#d9a43a', 0.9]]) g += ell(P(gx, gy), r * 1.8, r * 0.9, c, ' opacity=".55"');
    // marmurowe odłamki pod blokiem rzeźbiarza
    for (const [gx, gy] of [[0.75, 5.62], [1.0, 5.75], [0.95, 5.45], [0.3, 5.82], [0.62, 5.88]]) g += poly([P(gx, gy), P(gx + 0.05, gy - 0.03), P(gx + 0.07, gy + 0.03)], '#efe9dc');
    // cień kontaktowy u stóp domu
    g += seg(P(0.25, 2.75), P(2.95, 2.75), 'rgba(30,20,10,.32)', 3) + seg(P(2.95, 0.25), P(2.95, 2.75), 'rgba(30,20,10,.28)', 3);
    pieces.push({ ground: true, s: g });

    // ---------- dom pracowni ----------
    let s = boxM(0.25, 0.25, 2.7, 2.5, 6, PLINTH, 0, 'stone');
    s += boxM(0.32, 0.32, 2.56, 2.36, 64, PLASTER, 6, 'plaster');
    // zabrudzony dół tynku
    s += poly(fL(2.68, 0.32, 2.88, 6, 12), 'rgba(90,64,36,.13)') + poly(fL(2.68, 0.32, 2.88, 12, 17), 'rgba(90,64,36,.06)');
    s += poly(fR(2.88, 0.32, 2.68, 6, 12), 'rgba(90,64,36,.11)') + poly(fR(2.88, 0.32, 2.68, 12, 17), 'rgba(90,64,36,.05)');
    // malowany fryz z meandrem pod okapem
    s += poly(fL(2.68, 0.32, 2.88, 58, 64), '#8f3a22') + poly(fR(2.88, 0.32, 2.68, 58, 64), '#a3452a');
    for (let t = 0.36; t < 2.84; t += 0.16) s += line([P(t, 2.69, 59.2), P(t, 2.69, 62.8), P(t + 0.08, 2.69, 62.8), P(t + 0.08, 2.69, 60.6)], '#ecd9a8', 0.6);
    for (let t = 0.36; t < 2.64; t += 0.16) s += line([P(2.89, t, 59.2), P(2.89, t, 62.8), P(2.89, t + 0.08, 62.8), P(2.89, t + 0.08, 60.6)], '#ecd9a8', 0.6);
    // szeroko otwarte drzwi pracowni (dużo światła), w środku obrazy oparte o ścianę
    s += poly(fL(2.68, 1.05, 2.05, 6, 54), TRIM);
    s += poly(fL(2.68, 1.13, 1.97, 6, 50), '#3a2818');
    s += poly(fL(2.68, 1.13, 1.97, 6, 9), '#5a4430');
    // g-antyk-budowle: w głębi malowana sztaluga z obrazem i deski z płótnami (blb-*), w półmroku; bez obrazów wektor
    if (A.blbHas?.('easel2') && A.blbHas('panels')) s += A.blb('panels', P(1.3, 2.62, 7), 19) + A.blb('easel2', P(1.7, 2.62, 7), 35);
    else for (const [a, b, z, c] of [[1.2, 1.45, 33, '#9cc6d8'], [1.42, 1.66, 28, '#c4703a'], [1.62, 1.9, 37, '#e9dcbc']]) s += poly(fL(2.66, a, b, 9, z), c, ' stroke="#2a1a0c" stroke-width=".6"');
    // obrazy stoją w półmroku wnętrza (bez tego czytały się jak płaskie kolorowe prostokąty)
    s += poly(fL(2.665, 1.13, 1.97, 6, 50), 'rgba(24,14,6,.42)') + poly(fL(2.665, 1.13, 1.97, 36, 50), 'rgba(24,14,6,.3)');
    s += poly(fL(2.69, 0.86, 1.08, 6, 50), SHUTTER) + poly(fL(2.69, 2.02, 2.24, 6, 50), SHUTTER);
    for (const [a, b] of [[0.86, 1.08], [2.02, 2.24]]) for (const z of [12, 25, 38]) s += poly(fL(2.695, a + 0.03, b - 0.03, z, z + 9), shade(SHUTTER, -0.12));
    // g-antyk-budowle: deski okiennic (malowany kafel plankL) i ślady farby na tynku przy drzwiach
    for (const [a, b] of [[0.86, 1.08], [2.02, 2.24]]) s += poly(fL(2.695, a, b, 6, 50), 'url(#plankL)');
    for (const [a, z, c, w] of [[0.55, 20, '#a3241f', 0.1], [0.62, 31, '#3b6f9a', 0.07], [2.4, 16, '#d9a43a', 0.12], [2.52, 27, '#a3241f', 0.06], [0.48, 12, '#6d8a48', 0.08]]) {
      s += poly(fL(2.685, a, a + w, z, z + 4), c, ' opacity=".5"') + poly(fL(2.685, a + w * 0.4, a + w * 0.55, z - 5, z), c, ' opacity=".4"');
    }
    s += box(0.98, 2.62, 1.14, 0.12, 4, shade(TRIM, -0.04), 54);
    // okno od strony pergoli z okiennicami
    const winR = (ya, yb) => poly(fR(2.88, ya - 0.05, yb + 0.05, 26, 50), TRIM) + poly(fR(2.88, ya, yb, 28, 48), '#3a2818')
      + poly(fR(2.89, ya - 0.2, ya - 0.02, 28, 48), SHUTTER) + poly(fR(2.89, yb + 0.02, yb + 0.2, 28, 48), SHUTTER)
      + poly(fR(2.89, ya - 0.2, ya - 0.02, 28, 48), 'url(#plankR)') + poly(fR(2.89, yb + 0.02, yb + 0.2, 28, 48), 'url(#plankR)') + seg(P(2.88, (ya + yb) / 2, 28), P(2.88, (ya + yb) / 2, 48), WOOD_D, 0.8);
    s += winR(0.95, 1.35) + winR(1.8, 2.2);
    // dach dwuspadowy, szczyt nad drzwiami z okulusem
    s += A.gableY(x0 + 0.27, y0 + 0.27, 2.66, 2.46, 70, 32, ROOF, PLASTER, 0.14);
    const ap = P(1.6, 2.87, 102);
    s += line([P(0.13, 2.87, 70), ap, P(3.07, 2.87, 70)], TRIM, 2.2);
    {
      const c = P(1.6, 2.87, 82);
      s += ell(c, 6.4, 7.2, TRIM) + ell(c, 4.6, 5.4, '#3a2818') + seg([c[0] - 4.6, c[1]], [c[0] + 4.6, c[1]], WOOD_D, 0.8) + seg([c[0], c[1] - 5.4], [c[0], c[1] + 5.4], WOOD_D, 0.8);
    }
    for (let t = 0.25; t <= 2.75; t += 0.25) s += circ(P(1.6, t, 102), 2, shade(ROOF, -0.12));
    s += seg(P(1.6, 0.13, 102), P(1.6, 2.87, 102), shade(ROOF, -0.25), 2);
    // regał (etażerka) z malowanymi wazami przy ścianie frontowej
    const etagere = () => {
      const xa = 0.34;
      const xb = 0.86;
      const ya = 2.72;
      const yb = 2.96;
      let q = A.shadow(P((xa + xb) / 2 - 0.1, yb), 14, 4);
      for (const [gx, gy] of [[xa + 0.03, ya + 0.03], [xb - 0.03, ya + 0.03]]) q += seg(P(gx, gy, 0), P(gx, gy, 42), WOOD_D, 1.6);
      for (const z of [11, 26, 40]) q += box(xa, ya, xb - xa, yb - ya, 2, WOOD, z);
      const vase = (p, kind) => {
        const [x, y] = p;
        if (kind === 'amph') return path(`M${n1(x - 1.6)},${n1(y - 11)}L${n1(x + 1.6)},${n1(y - 11)}L${n1(x + 1.2)},${n1(y - 9.5)}Q${n1(x + 4)},${n1(y - 7)} ${n1(x + 3)},${n1(y - 3)}Q${n1(x + 2)},${n1(y)} ${n1(x)},${n1(y)}Q${n1(x - 2)},${n1(y)} ${n1(x - 3)},${n1(y - 3)}Q${n1(x - 4)},${n1(y - 7)} ${n1(x - 1.2)},${n1(y - 9.5)}Z`, '#c4703a', ' stroke="#2a1a0c" stroke-width=".5"') + `<rect x="${n1(x - 3.2)}" y="${n1(y - 7)}" width="6.4" height="2.6" fill="#1f1610"/>`;
        if (kind === 'krater') return path(`M${n1(x - 5)},${n1(y - 9)}L${n1(x + 5)},${n1(y - 9)}Q${n1(x + 3.5)},${n1(y - 3)} ${n1(x + 1.4)},${n1(y - 2)}L${n1(x + 2)},${n1(y)}L${n1(x - 2)},${n1(y)}L${n1(x - 1.4)},${n1(y - 2)}Q${n1(x - 3.5)},${n1(y - 3)} ${n1(x - 5)},${n1(y - 9)}Z`, '#1f1610') + `<rect x="${n1(x - 2.6)}" y="${n1(y - 7.6)}" width="5.2" height="3" fill="#c4703a"/>`;
        if (kind === 'lek') return path(`M${n1(x - 0.8)},${n1(y - 12)}L${n1(x + 0.8)},${n1(y - 12)}L${n1(x + 0.8)},${n1(y - 9)}Q${n1(x + 2.6)},${n1(y - 8.6)} ${n1(x + 2.4)},${n1(y - 6)}L${n1(x + 1.8)},${n1(y)}L${n1(x - 1.8)},${n1(y)}L${n1(x - 2.4)},${n1(y - 6)}Q${n1(x - 2.6)},${n1(y - 8.6)} ${n1(x - 0.8)},${n1(y - 9)}Z`, '#efe6d2', ' stroke="#2a1a0c" stroke-width=".5"');
        return path(`M${n1(x - 5)},${n1(y - 4)}L${n1(x + 5)},${n1(y - 4)}Q${n1(x + 3)},${n1(y - 1)} ${n1(x + 1)},${n1(y - 1)}L${n1(x + 1.5)},${n1(y)}L${n1(x - 1.5)},${n1(y)}L${n1(x - 1)},${n1(y - 1)}Q${n1(x - 3)},${n1(y - 1)} ${n1(x - 5)},${n1(y - 4)}Z`, '#1f1610') + seg([x - 4, y - 3.4], [x + 4, y - 3.4], '#c4703a', 0.7);
      };
      const on = (gx, z, kind, k = 1.2) => A.at(P(gx, 2.84, z), `<g transform="scale(${k})">${vase([0, 0], kind)}</g>`);
      q += on(0.45, 13, 'amph') + on(0.62, 13, 'lek') + on(0.77, 13, 'kylix', 1.1);
      q += on(0.5, 28, 'krater', 1.1) + on(0.72, 28, 'amph', 1.1);
      q += on(0.46, 42, 'lek', 1) + on(0.6, 42, 'kylix', 1) + on(0.76, 42, 'amph', 1);
      for (const [gx, gy] of [[xa + 0.03, yb - 0.03], [xb - 0.03, yb - 0.03]]) q += seg(P(gx, gy, 0), P(gx, gy, 42), WOOD_D, 1.6);
      return q;
    };
    add(0.6, 2.84, A.blb?.('shelf', P(0.64, 3.02), 44, { shadow: 12 }) || etagere());
    // szyld: mała malowana tabliczka na wysięgniku
    {
      const b = P(2.88, 2.45, 50);
      const e = P(3.2, 2.45, 50);
      s += seg(b, e, WOOD_D, 1.6) + seg(P(3.1, 2.45, 50), P(3.1, 2.45, 46), '#3a2a1a', 0.6);
      s += poly(fL(2.45, 2.98, 3.22, 34, 46), '#e9dcbc', ' stroke="#5a3b1c" stroke-width="1"');
      const c = P(3.1, 2.45, 40);
      if (A.blbHas?.('medP')) s += A.blbWall('medP', c, 11, 'L');
      else s += circ([c[0] - 2.5, c[1] - 1], 2, '#a3241f') + circ([c[0] + 1.5, c[1] - 2], 1.8, '#3b6f9a') + circ([c[0] + 0.5, c[1] + 2], 1.8, '#d9a43a');
    }
    add(1.6, 1.5, A.blaWarm ? A.blaWarm([{ s }])[0].s : s); // g-antyk-budowle: ciepły tynk zamiast bieli

    // ---------- pergola z winoroślą (z boku domu, nad wejściem od bramy) ----------
    {
      const PX = 2.88;
      const QX = 4.7;
      const PZ = 60;
      let c = '';
      // dwa narożne filary; od strony domu belki leżą na ścianie (przejście pod pergolą zostaje wolne)
      const piers = [[QX - 0.04, 0.42], [QX - 0.04, 2.58]];
      // pnie winorośli: przy przednim filarze i na narożu domu
      for (const [gx, gy] of [[QX + 0.04, 2.66], [2.97, 2.72]]) c += path(`M${xy(P(gx, gy, 0))}C${xy(P(gx + 0.05, gy, 18))} ${xy(P(gx - 0.08, gy, 34))} ${xy(P(gx, gy, PZ))}`, 'none', ' stroke="#5a3d22" stroke-width="2.2"');
      for (const [gx, gy] of piers) c += boxM(gx - 0.08, gy - 0.08, 0.16, 0.16, PZ, '#ece4d2', 0, 'plaster') + box(gx - 0.11, gy - 0.11, 0.22, 0.22, 3, TRIM, PZ - 3);
      // podciąg wzdłuż y na filarach, zastrzały, belki główne wzdłuż x i poprzeczne łaty
      const GX = QX - 0.04;
      c += seg(P(GX, 0.42, PZ - 15), P(GX, 0.82, PZ), WOOD_D, 1.8) + seg(P(GX, 2.58, PZ - 15), P(GX, 2.18, PZ), WOOD_D, 1.8) + seg(P(GX, 2.58, PZ - 15), P(GX - 0.42, 2.58, PZ), WOOD_D, 1.8);
      c += box(GX - 0.05, 0.3, 0.1, 2.4, 4, shade(WOOD, -0.08), PZ);
      for (const gy of [0.42, 1.5, 2.58]) c += box(PX, gy - 0.05, QX - PX + 0.12, 0.1, 4, WOOD, PZ);
      for (let t = PX + 0.2; t < QX; t += 0.3) c += box(t, 0.3, 0.06, 2.4, 2.5, WOOD_D, PZ + 4);
      // listowie: malowane kępy winorośli (art.js, img/pa-vine.webp) na łatach, zwisające pędy z gronami (pa-vineS);
      // bez obrazów wektor: kółka liści i gron
      const vine = A.akHas?.('vine') && A.akHas?.('vineS');
      if (vine) {
        for (const [gx, gy, f] of [[PX + 0.5, 0.85, false], [PX + 1.35, 0.8, true], [PX + 0.45, 1.95, true], [PX + 1.3, 2.05, false], [PX + 0.95, 1.4, false]]) {
          // kępa spłaszczona (szersza, niższa), żeby leżała na łatach jak listowie, a nie stała jak krzak
          const q = P(gx, gy, PZ + 5);
          c += `<g transform="translate(${xy(q)}) scale(1.2,.68)">${A.akSprite('vine', [0, 0], 40, { ay: 0.62, flip: f })}</g>`;
        }
        for (const [gx, len, f] of [[3.05, 12, false], [3.6, 14, true], [4.05, 9, false], [4.55, 13, true]]) {
          c += A.akSprite('vineS', P(gx, 2.66, PZ), len + 5, { ay: 0.05, flip: f });
        }
        for (const [gy, len] of [[1.15, 12], [1.85, 10]]) c += A.akSprite('vineS', P(QX + 0.05, gy, PZ), len + 4, { ay: 0.05 });
      } else {
        const leafAt = (gx, gy, r, i) => circ(P(gx, gy, PZ + 7), r, LEAF[i % 4]);
        let k = 0;
        for (let gx = PX + 0.15; gx < QX; gx += 0.28) {
          for (let gy = 0.35; gy < 2.7; gy += 0.3) {
            if ((k * 7) % 5 === 1) { k++; continue; }
            c += leafAt(gx + ((k * 13) % 7) * 0.02, gy + ((k * 5) % 3) * 0.04, 5 + (k % 3), k);
            k++;
          }
        }
        for (let gx = PX + 0.25; gx < QX; gx += 0.45) c += circ(P(gx, 0.5, PZ + 12), 4, LEAF[3], ' opacity=".8"');
        // zwisające pędy i grona na krawędzi od podwórza
        for (const [gx, len, grape] of [[3.05, 12, true], [3.35, 7, false], [3.6, 14, true], [4.05, 9, true], [4.35, 6, false], [4.55, 13, true]]) {
          const p = P(gx, 2.66, PZ);
          c += path(`M${xy(p)}Q${n1(p[0] - 2)},${n1(p[1] + len * 0.5)} ${n1(p[0] + 1)},${n1(p[1] + len)}`, 'none', ` stroke="${LEAF[1]}" stroke-width="1.6"`);
          c += circ([p[0] + 1, p[1] + len], 2.6, LEAF[2]);
          if (grape) for (const [dx, dy] of [[0, 2], [-1.4, 3.6], [1.4, 3.6], [0, 5], [-0.7, 6.4], [0.7, 6.4], [0, 7.8]]) c += circ([p[0] + 2 + dx, p[1] + len * 0.6 + dy], 1.25, GRAPE);
        }
        for (const [gy, len] of [[0.7, 8], [1.15, 12], [1.85, 10], [2.3, 7]]) {
          const p = P(QX + 0.05, gy, PZ);
          c += path(`M${xy(p)}Q${n1(p[0] + 2)},${n1(p[1] + len * 0.5)} ${n1(p[0] - 1)},${n1(p[1] + len)}`, 'none', ` stroke="${LEAF[1]}" stroke-width="1.5"`) + circ([p[0] - 1, p[1] + len], 2.4, LEAF[0]);
          if (len > 9) for (const [dx, dy] of [[0, 2], [-1.4, 3.6], [1.4, 3.6], [0, 5], [0, 6.4]]) c += circ([p[0] + 1 + dx, p[1] + len * 0.5 + dy], 1.2, GRAPE);
        }
      }
      add(3.8, 1.5, c);
    }
    // stół z farbami pod przednią krawędzią pergoli (z dala od dróg): garnki z pigmentem, moździerz, słój z pędzlami
    if (A.blbHas?.('ptable')) pieces.push({ d: x0 + 3.32 + y0 + 2.0 - 0.4, s: A.blb('ptable', P(3.34, 2.2), 26, { shadow: 15 }) });
    else {
      const gx = 3.32;
      const gy = 2.0;
      let c = A.shadow(P(gx, gy), 16, 6);
      for (const [dx, dy] of [[-0.32, -0.18], [0.32, -0.18], [-0.32, 0.18], [0.32, 0.18]]) c += seg(P(gx + dx, gy + dy, 0), P(gx + dx, gy + dy, 18), WOOD_D, 1.6);
      c += box(gx - 0.38, gy - 0.24, 0.76, 0.48, 3, WOOD, 18);
      const pots = [['#a3241f', -0.24, -0.1], ['#3b6f9a', -0.08, -0.12], ['#d9a43a', 0.08, -0.1], ['#6d8a48', -0.22, 0.1], ['#efe8d8', -0.05, 0.1], ['#2a2420', 0.24, -0.08]];
      for (const [col, dx, dy] of pots) {
        const [x, y] = P(gx + dx, gy + dy, 21);
        c += `<rect x="${n1(x - 2.6)}" y="${n1(y - 4.4)}" width="5.2" height="4.4" fill="#9a5a34"/>` + ell([x, y], 2.6, 1.2, '#7d4627') + ell([x, y - 4.4], 2.6, 1.2, col);
      }
      const m = P(gx + 0.17, gy + 0.12, 21);
      c += path(`M${n1(m[0] - 4)},${n1(m[1] - 4)}Q${n1(m[0])},${n1(m[1] + 3)} ${n1(m[0] + 4)},${n1(m[1] - 4)}Z`, '#bdb4a2') + seg([m[0] + 1, m[1] - 3], [m[0] + 5, m[1] - 8], '#8f8270', 1.6);
      const j = P(gx + 0.3, gy + 0.05, 21);
      c += `<rect x="${n1(j[0] - 2)}" y="${n1(j[1] - 5)}" width="4" height="5" fill="#c4703a"/>` + seg([j[0] - 1, j[1] - 5], [j[0] - 2.5, j[1] - 11], '#7a5230', 0.8) + seg([j[0] + 0.5, j[1] - 5], [j[0] + 1.5, j[1] - 12], '#7a5230', 0.8) + seg([j[0], j[1] - 5], [j[0], j[1] - 10], '#7a5230', 0.8);
      pieces.push({ d: x0 + gx + y0 + gy - 0.4, s: c });
    }

    // ---------- dziedziniec: sztalugi z obrazami ----------
    const PAINT = {
      landscape: '<rect width="24" height="19" fill="#a9cfe0"/><rect y="9" width="24" height="5" fill="#3d7a96"/><path d="M0,12 L5,6 L9,10 L14,4 L20,10 L24,8 L24,14 L0,14 Z" fill="#8a8a62"/><path d="M0,14 L24,14 L24,19 L0,19 Z" fill="#7b9156"/><path d="M15,12 L16,9 L19,9 L20,12 Z" fill="#efe8d8"/><path d="M14.8,9 L17.5,7.4 L20.2,9 Z" fill="#b4633b"/><circle cx="5" cy="3.6" r="2.2" fill="#f2c14e"/><path d="M2,17 Q4,15 6,17 M9,18 Q11,16 13,18" stroke="#5e7a3e" stroke-width="1" fill="none"/>',
      helmet: '<rect width="24" height="19" fill="#e9dcbc"/><rect x="1.5" y="1.5" width="21" height="16" fill="#1f1610"/><path d="M7,15 C5.5,6 13,3 17,7.5 C18.5,9.5 18.2,12 17.5,15 L15,15 L15,11.5 L12,11.5 L10.5,15 Z" fill="#c4703a"/><path d="M6,8.5 C7,1.8 16,1 19,6.5 C15.5,4.6 10,4.8 6,8.5 Z" fill="#a3241f"/><path d="M12.8,9.5 L15.6,9.5" stroke="#1f1610" stroke-width="1.1"/>',
      ui: '<rect width="24" height="19" fill="#f1ead8"/><rect x="1.2" y="1.2" width="21.6" height="3.2" fill="#3b5a75"/><circle cx="2.8" cy="2.8" r=".7" fill="#e7c26a"/><circle cx="4.8" cy="2.8" r=".7" fill="#e7c26a"/><rect x="1.2" y="5.2" width="5" height="12.6" fill="#d6c7a2"/><rect x="2" y="6.4" width="3.4" height="1" fill="#8a6b3c"/><rect x="2" y="8.4" width="3.4" height="1" fill="#8a6b3c"/><rect x="2" y="10.4" width="3.4" height="1" fill="#a3241f"/><rect x="7.2" y="5.6" width="7" height="5.4" fill="#ffffff" stroke="#b9a988" stroke-width=".4"/><rect x="15.2" y="5.6" width="7.4" height="5.4" fill="#ffffff" stroke="#b9a988" stroke-width=".4"/><rect x="8" y="6.6" width="4" height="1" fill="#3b6f9a"/><rect x="16" y="6.6" width="4" height="1" fill="#3b6f9a"/><rect x="8" y="8.6" width="5.4" height="1.6" fill="#7b9156"/><rect x="16" y="8.6" width="3" height="1.6" fill="#d9a43a"/><rect x="7.2" y="12" width="15.4" height="3.6" fill="#ffffff" stroke="#b9a988" stroke-width=".4"/><path d="M8,14.6 L11,13.4 L14,14.2 L17,12.8 L21.6,13.8" stroke="#a3241f" stroke-width=".8" fill="none"/><rect x="16.8" y="16.4" width="5.8" height="1.8" rx=".9" fill="#a3241f"/>',
    };
    // malowane sztalugi z gotowymi obrazami (pejzaż, hełm, szkic układu strony) i paleta przy nodze
    const EASEL = { landscape: 'easel1', helmet: 'easel2', ui: 'easel3' };
    const easel = (gx, gy, art) => {
      const [x, y] = P(gx, gy);
      if (A.blbHas?.(EASEL[art])) return A.blb(EASEL[art], [x, y + 2], 46, { shadow: 11 }) + A.blb('palette', [x + 11, y + 1.5], 6.5);
      let c = A.shadow([x, y], 11, 4.2);
      c += seg([x + 0.5, y - 3.5], [x - 0.5, y - 41], WOOD_D, 1.5);
      c += seg([x - 8, y + 0.5], [x - 1.8, y - 43], WOOD, 1.8) + seg([x + 8, y + 0.5], [x + 1.8, y - 43], WOOD, 1.8);
      c += A.at([x - 12, y - 38], `<g>${PAINT[art]}<rect width="24" height="19" fill="none" stroke="#5a3b1c" stroke-width="1.2"/></g>`);
      c += `<rect x="${n1(x - 13)}" y="${n1(y - 19.5)}" width="26" height="2.6" fill="${WOOD_D}"/>`;
      c += seg([x - 2, y - 40], [x + 2, y - 40], WOOD_D, 1.4);
      // paleta i garnuszek przy nodze
      c += ell([x + 10, y - 1], 4.5, 2.2, '#c79a62') + circ([x + 8.5, y - 1.6], 0.9, '#a3241f') + circ([x + 10.5, y - 2], 0.9, '#3b6f9a') + circ([x + 12, y - 0.8], 0.9, '#d9a43a');
      return c;
    };
    for (const sp of SPOTS) {
      const ex = sp.face > 0 ? sp.x + 0.32 : sp.x - 0.36;
      const ey = sp.face > 0 ? sp.y - 0.36 : sp.y + 0.32;
      add(ex, ey, easel(ex, ey, sp.art));
    }

    // blok marmuru na stojaku rzeźbiarza w przednim lewym rogu (z dala od dróg): góra wykuta w popiersie, dół jeszcze surowy
    if (A.blbHas?.('bust')) {
      add(0.52, 5.42, A.blb('bust', P(0.52, 5.62), 40, { shadow: 13 }));
    } else {
      const gx = 0.52;
      const gy = 5.42;
      let c = A.shadow(P(gx - 0.12, gy + 0.08), 17, 6.5);
      c += box(gx - 0.22, gy - 0.22, 0.44, 0.44, 3, WOOD_D);
      for (const [dx, dy] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) c += seg(P(gx + dx, gy + dy, 3), P(gx + dx * 0.7, gy + dy * 0.7, 18), WOOD_D, 1.8);
      c += box(gx - 0.12, gy - 0.12, 0.24, 0.24, 15, WOOD, 3);
      c += box(gx - 0.24, gy - 0.24, 0.48, 0.48, 3, WOOD, 18);
      // surowy blok z nierównymi krawędziami i śladami dłuta
      c += boxM(gx - 0.19, gy - 0.19, 0.38, 0.38, 11, '#e4ddcf', 21, null);
      for (const [a, z] of [[-0.12, 24], [0.0, 27], [0.11, 23.5], [-0.05, 22.5]]) c += seg(P(gx + a, gy + 0.19, z), P(gx + a + 0.05, gy + 0.19, z + 3), '#b8b0a0', 0.6);
      for (const [a, z] of [[-0.1, 25], [0.06, 28]]) c += seg(P(gx + 0.19, gy + a, z), P(gx + 0.19, gy + a + 0.05, z + 3), '#c9c1b1', 0.6);
      c += poly([P(gx - 0.19, gy + 0.19, 32), P(gx - 0.05, gy + 0.19, 34), P(gx + 0.08, gy + 0.19, 32.5), P(gx + 0.19, gy + 0.19, 33.5), P(gx + 0.19, gy - 0.19, 33), P(gx - 0.19, gy - 0.19, 32)], '#ece6da');
      const b = P(gx, gy, 33);
      c += path(`M${n1(b[0] - 8.5)},${n1(b[1] + 2)}Q${n1(b[0] - 8.5)},${n1(b[1] - 4)} ${n1(b[0] - 4)},${n1(b[1] - 5)}L${n1(b[0] + 4)},${n1(b[1] - 5)}Q${n1(b[0] + 8.5)},${n1(b[1] - 4)} ${n1(b[0] + 8.5)},${n1(b[1] + 2)}Z`, '#ebe4d6');
      c += path(`M${n1(b[0] + 1)},${n1(b[1] - 5)}L${n1(b[0] + 4)},${n1(b[1] - 5)}Q${n1(b[0] + 8.5)},${n1(b[1] - 4)} ${n1(b[0] + 8.5)},${n1(b[1] + 2)}L${n1(b[0] + 1)},${n1(b[1] + 2)}Z`, '#d9d1c1');
      c += `<rect x="${n1(b[0] - 1.8)}" y="${n1(b[1] - 8.5)}" width="3.6" height="4" fill="#e2dacb"/>`;
      c += ell([b[0], b[1] - 12.5], 4.2, 5.2, '#efe9dc') + ell([b[0] + 1.4, b[1] - 12.5], 2.5, 4.8, '#e1d9c9');
      c += path(`M${n1(b[0] - 4.4)},${n1(b[1] - 13)}Q${n1(b[0] - 4)},${n1(b[1] - 19)} ${n1(b[0])},${n1(b[1] - 18)}Q${n1(b[0] + 4.5)},${n1(b[1] - 19)} ${n1(b[0] + 4.4)},${n1(b[1] - 13)}Q${n1(b[0])},${n1(b[1] - 16)} ${n1(b[0] - 4.4)},${n1(b[1] - 13)}Z`, '#ddd5c4');
      // dłuto i pobijak leżące na blacie stojaka
      const t = P(gx - 0.12, gy + 0.22, 21);
      c += seg([t[0] - 6, t[1] + 1], [t[0] + 1, t[1] - 1], '#45464e', 1.2) + seg([t[0] + 3, t[1] + 1], [t[0] + 9, t[1] + 2], '#6b4a2a', 1.4) + `<rect x="${n1(t[0] + 8)}" y="${n1(t[1] - 0.5)}" width="4" height="4" rx="1" fill="#7a5230"/>`;
      add(gx, gy, c);
    }
    // gotowy, malowany posąg kory na cokole przy regale z wazami (rzeźby też się malowało)
    if (A.blbHas?.('kore')) {
      add(0.5, 3.45, A.blb('kore', P(0.5, 3.6), 42, { shadow: 11 }));
    } else {
      const gx = 0.5;
      const gy = 3.45;
      let c = A.shadow(P(gx - 0.12, gy + 0.08), 16, 6);
      c += box(gx - 0.22, gy - 0.22, 0.44, 0.44, 4, '#cfc3a8') + boxM(gx - 0.17, gy - 0.17, 0.34, 0.34, 12, '#e6dfd1', 4, null) + box(gx - 0.2, gy - 0.2, 0.4, 0.4, 2, '#d9ccb0', 16);
      const b = P(gx, gy, 18);
      const [x, y] = b;
      // suknia (peplos) z czerwonym szlakiem, niebieski płaszcz, ramiona, głowa z ciemnymi włosami
      c += path(`M${n1(x - 5)},${n1(y)}L${n1(x - 4)},${n1(y - 22)}Q${n1(x)},${n1(y - 25)} ${n1(x + 4)},${n1(y - 22)}L${n1(x + 5)},${n1(y)}Z`, '#ece6da');
      c += path(`M${n1(x - 5)},${n1(y)}L${n1(x - 4.8)},${n1(y - 3)}L${n1(x + 4.8)},${n1(y - 3)}L${n1(x + 5)},${n1(y)}Z`, '#a3241f');
      c += seg([x, y - 3], [x, y - 20], '#a3241f', 1.2);
      c += path(`M${n1(x - 4.4)},${n1(y - 21)}Q${n1(x + 1)},${n1(y - 17)} ${n1(x + 4.6)},${n1(y - 12)}L${n1(x + 4.4)},${n1(y - 21)}Q${n1(x)},${n1(y - 24.5)} ${n1(x - 4.4)},${n1(y - 21)}Z`, '#3b6f9a');
      c += seg([x - 4.2, y - 21], [x - 5.2, y - 12], '#ecd8bd', 1.8) + seg([x + 3.8, y - 20], [x + 6, y - 15], '#ecd8bd', 1.8) + circ([x + 6.4, y - 14.5], 1.4, '#a3241f');
      c += `<rect x="${n1(x - 1.2)}" y="${n1(y - 26)}" width="2.4" height="3" fill="#ecd8bd"/>` + ell([x, y - 29], 3.2, 3.8, '#ecd8bd') + path(`M${n1(x - 3.4)},${n1(y - 28.5)}Q${n1(x - 3.6)},${n1(y - 33.5)} ${n1(x)},${n1(y - 33.2)}Q${n1(x + 3.6)},${n1(y - 33.5)} ${n1(x + 3.4)},${n1(y - 28.5)}L${n1(x + 3.8)},${n1(y - 23)}L${n1(x + 2.4)},${n1(y - 26.5)}Q${n1(x)},${n1(y - 31)} ${n1(x - 2.4)},${n1(y - 26.5)}L${n1(x - 3.8)},${n1(y - 23)}Z`, '#3a2414');
      c += seg([x - 2.6, y - 31.6], [x + 2.6, y - 31.6], '#c99a45', 0.9);
      add(gx, gy, c);
    }
    // oparte o dom czyste deski do malowania i wiadro z wodą
    if (A.blbHas?.('panels')) {
      add(2.7, 2.95, A.blb('panels', P(2.42, 2.86), 26) + A.blb('bucket', P(2.66, 3.06), 13, { shadow: 6 }));
    } else {
      let c = '';
      for (const [t, z, col] of [[2.3, 26, '#e3d5b4'], [2.45, 30, '#d8c8a4'], [2.6, 24, '#e9dcbc']]) c += poly([P(t, 2.75, 0), P(t + 0.22, 2.75, 0), P(t + 0.18, 2.69, z), P(t - 0.04, 2.69, z)], col, ' stroke="#8a744e" stroke-width=".6"');
      const [x, y] = P(2.62, 3.0);
      c += A.shadow([x, y], 7, 3) + path(`M${n1(x - 5)},${n1(y - 9)}L${n1(x - 4)},${n1(y)}Q${n1(x)},${n1(y + 2)} ${n1(x + 4)},${n1(y)}L${n1(x + 5)},${n1(y - 9)}Z`, '#8b5a2b') + ell([x, y - 9], 5, 2.2, '#5f8fa3') + seg([x - 4.5, y - 5], [x + 4.5, y - 5], '#45464e', 0.9);
      c += `<path d="M${n1(x - 4)},${n1(y - 9)}Q${n1(x)},${n1(y - 20)} ${n1(x + 4)},${n1(y - 9)}" fill="none" stroke="#45464e" stroke-width=".8"/>` + seg([x + 2, y - 10], [x + 6, y - 20], '#7a5230', 1) + circ([x + 6.2, y - 20.5], 1.1, '#a3241f');
      add(2.7, 2.95, c);
    }
    // donica z kwiatami przy drzwiach
    for (const [gx, gy, fl] of A.blbHas?.('flowers') ? [] : [[2.2, 3.0, '#e7c26a']]) {
      const [x, y] = P(gx, gy);
      let c = A.shadow([x, y], 7, 3) + path(`M${n1(x - 5)},${n1(y - 9)}L${n1(x - 3.5)},${n1(y)}Q${n1(x)},${n1(y + 1.6)} ${n1(x + 3.5)},${n1(y)}L${n1(x + 5)},${n1(y - 9)}Z`, '#b5602f') + ell([x, y - 9], 5, 2, '#9a4e2a');
      c += circ([x - 3, y - 13], 3.6, LEAF[1]) + circ([x + 3, y - 13.5], 3.8, LEAF[2]) + circ([x, y - 16], 3.8, LEAF[3]);
      for (const [dx, dy] of [[-3, -15], [2.5, -16], [0, -18.5], [4, -12.5]]) c += circ([x + dx, y + dy], 1.3, fl);
      add(gx, gy, c);
    }
    if (A.blbHas?.('flowers')) add(2.2, 3.0, A.blb('flowers', P(2.2, 3.05), 17, { shadow: 6 }));
    // w przednim rogu tylko niskie rzeczy (za nimi idzie droga od bramy): stos czystych desek na cegłach i hydria z wodą
    if (A.blbHas?.('boards')) {
      add(5.4, 5.5, A.blb('boards', P(5.3, 5.78), 15, { shadow: 10 }) + A.blb('hydria', P(5.68, 5.38), 17, { shadow: 6 }));
    } else {
      let c = A.shadowBox(x0 + 5.05, y0 + 5.52, 0.5, 0.34, 8, 0.18);
      c += box(5.1, 5.56, 0.08, 0.26, 3, '#a8553a') + box(5.42, 5.56, 0.08, 0.26, 3, '#a8553a');
      for (let k = 0; k < 3; k++) c += box(5.05 + k * 0.015, 5.54 + k * 0.01, 0.5 - k * 0.03, 0.3, 1.6, k % 2 ? '#d8c8a4' : '#e3d5b4', 3 + k * 1.6);
      const [x, y] = P(5.68, 5.36);
      c += A.shadow([x - 2, y], 7, 2.8);
      c += path(`M${n1(x - 2)},${n1(y - 15)}L${n1(x + 2)},${n1(y - 15)}L${n1(x + 1.6)},${n1(y - 13)}Q${n1(x + 6)},${n1(y - 11)} ${n1(x + 5.4)},${n1(y - 5)}Q${n1(x + 4)},${n1(y)} ${n1(x)},${n1(y)}Q${n1(x - 4)},${n1(y)} ${n1(x - 5.4)},${n1(y - 5)}Q${n1(x - 6)},${n1(y - 11)} ${n1(x - 1.6)},${n1(y - 13)}Z`, '#1f1610');
      c += path(`M${n1(x - 5.2)},${n1(y - 8.6)}Q${n1(x)},${n1(y - 7)} ${n1(x + 5.2)},${n1(y - 8.6)}L${n1(x + 5)},${n1(y - 5.4)}Q${n1(x)},${n1(y - 3.8)} ${n1(x - 5)},${n1(y - 5.4)}Z`, '#c4703a');
      c += `<path d="M${n1(x + 1.6)},${n1(y - 13.6)}Q${n1(x + 7)},${n1(y - 15)} ${n1(x + 5)},${n1(y - 9)}" fill="none" stroke="#1f1610" stroke-width="1.1"/>`;
      c += ell([x, y - 15], 2.4, 0.9, '#3a2a1e') + ell([x, y - 15.2], 1.4, 0.5, '#5f8fa3');
      add(5.4, 5.5, c);
    }
    return pieces;
  }

  (window.Places = window.Places || {}).painter = {
    name: 'Pracownia malarza',
    sub: 'grafika i UI',
    plot: [6, 6],
    // kolejność ma znaczenie: silnik maluje prostokąty po kolei (ostatni wygrywa), więc najpierw całe podwórze, potem bruk
    ground: [{ rect: [0, 0, 6, 6], type: 'dirt' }, { rect: [0, 2, 3, 2], type: 'paved' }],
    block: [[0, 0, 3, 3], [3, 0, 2, 3], [0, 3, 1, 1], [3, 3, 2, 1], [1, 4, 1, 1], [0, 5, 1, 1], [5, 5, 1, 1]],
    door: [5, 0],
    spots: SPOTS.map(({ x, y, face, act }) => ({ x, y, face, act })),
    sign: [1.6, 1.4, 126],
    draw,
  };
})();
