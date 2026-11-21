'use strict';
// Budowy zadań na mapie Sparty: siedem budowli rosnących z liczbą akcji agenta, wystrój placu budowy
// i planowane (jeszcze puste) działki.
// Plac 4×4 pola od (x0, y0). Światło z prawej u góry: prawe ściany średnie, lewe ciemniejsze, wierzchy jasne,
// cienie padają w lewo. Kamień budów ma własny, czytelny w skali mapy rysunek: ciosy w warstwach ze spoinami
// i jasną krawędzią (ashlar), posadzki z płyt, rdzeń fundamentu z gruzu; deski pokładów i pomostów w pasach.
// Części jeszcze niezbudowane nie są rysowane: plan leży na ziemi i na krepidzie (wapienne linie na gruncie,
// ochrowe na kamieniu — obrys murów i miejsca kolumn), najwyżej następna warstwa ciosów ma cienki ciemny obrys
// bez wypełnienia, a następny bęben kolumny leży obok niej na stylobacie (żadnych jasnych brył na tle nieba i gór).
// Rusztowania rysuje każda budowla sama (stoją przed murem, ale za robotnikami), dekoracja placu
// daje rozkopaną ziemię z hałdami urobku i żuraw z kołem deptakowym (back) oraz stół z planem,
// sztandar i składy materiału (front).
(() => {
  const S = (window.Structures = window.Structures || {});

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shadeHex = (hex, amt) => window.Art.shade(hex, amt);
  const lum = (hex) => { const v = parseInt(hex.slice(1), 16); return (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255; };
  const mark = (color) => (lum(color) > 0.62 ? '#4a2c14' : '#f3e5c4'); // znak na płótnie: ciemny na jasnym kolorze
  const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const f1 = (v) => Math.round(v * 10) / 10;
  // g-antyk-budowle: zmiany wyglądu budów tylko w samym Antyku (Ateny dziedziczą część modułów)
  const AK = document.documentElement.dataset.theme === 'antyk';

  // ---------- kamień budów: ciosy, płyty, gruz (jawna geometria, ta sama na żywo i w wypieku) ----------
  const CH = 9; // wysokość warstwy ciosów w px — w skali całej mapy jeszcze widać pasy
  // Lico ściany w układzie onL/onR (u w prawo wzdłuż ściany, y = −z): warstwy liczone od stopy z1, spoiny pionowe
  // przesunięte co warstwę (wiązanie), jasna krawędź ciosu tuż pod spoiną wsporną (światło z góry),
  // kilka jaśniejszych i ciemniejszych ciosów. lit — siła światła na licu (prawe w słońcu, lewe w cieniu).
  function ashlarFace(len, z1, z2, seed, lit) {
    if (len < 8 || z2 - z1 < 4) return '';
    let bed = '';
    let head = '';
    let hi = '';
    let lt = '';
    let dk = '';
    let row = 0;
    for (let z = z1; z < z2 - 0.5; z += CH, row++) {
      const zt = Math.min(z2, z + CH);
      if (zt < z2 - 0.5) bed += `M0,${f1(-zt)}H${f1(len)}`;
      if (zt - z > 3) hi += `M0,${f1(-zt + 1)}H${f1(len)}`;
      let u = -hash(seed + row * 1.7, 5) * 20;
      for (let i = 0; i < 40; i++) {
        const bl = 17 + hash(seed * 3.1 + row, i + 0.5) * 13;
        const a = Math.max(0, u);
        const b = Math.min(len, u + bl);
        const t = hash(seed + row * 7.3, i + 11);
        if (b - a > 3) {
          const r = `M${f1(a + 0.6)},${f1(-z - 0.4)}H${f1(b - 0.6)}V${f1(-zt + 1.4)}H${f1(a + 0.6)}Z`;
          if (t > 0.74) lt += r;
          else if (t < 0.24) dk += r;
        }
        u += bl;
        if (u >= len - 3) break;
        if (u > 3) head += `M${f1(u)},${f1(-z)}V${f1(-zt)}`;
      }
    }
    return (lt ? `<path d="${lt}" fill="rgba(255,248,228,${0.1 + lit * 0.05})"/>` : '')
      + (dk ? `<path d="${dk}" fill="rgba(70,46,20,.1)"/>` : '')
      + (hi ? `<path d="${hi}" stroke="rgba(255,248,228,${(0.12 + lit * 0.16).toFixed(2)})" stroke-width=".8" fill="none"/>` : '')
      + (bed ? `<path d="${bed}" stroke="rgba(66,44,20,.36)" stroke-width=".9" fill="none"/>` : '')
      + (head ? `<path d="${head}" stroke="rgba(66,44,20,.3)" stroke-width=".8" fill="none"/>` : '');
  }

  // Wierzch płyty w polach (x..x+w, y..y+d, na wysokości z): płyty posadzki ze spoinami (mode 'slab')
  // albo — gdy na tym stopniu jeszcze nic nie leży — obramowanie z ciosów i rdzeń z gruzu i zaprawy (mode 'core').
  function slabTop(K, x, y, w, d, z, seed = 0, mode = 'slab') {
    const { I, n1 } = K;
    const P = (a, b) => { const q = I(a, b, z); return `${n1(q[0])},${n1(q[1])}`; };
    const st = 0.42; // bok płyty w polach
    let s = '';
    let jn = '';
    let hl = '';
    const rows = Math.max(1, Math.round(d / st));
    const sy = d / rows;
    if (mode === 'slab') {
      for (let j = 1; j < rows; j++) { jn += `M${P(x, y + j * sy)}L${P(x + w, y + j * sy)}`; hl += `M${P(x + 0.02, y + j * sy + 0.025)}L${P(x + w, y + j * sy + 0.025)}`; }
      for (let j = 0; j < rows; j++) {
        const off = (j % 2 ? 0.5 : 0) * st + hash(seed, j) * 0.1;
        for (let u = x + off + st * 0.6; u < x + w - 0.08; u += st * (0.8 + hash(seed + j, u) * 0.5)) jn += `M${P(u, y + j * sy)}L${P(u, y + (j + 1) * sy)}`;
      }
      // kilka jaśniejszych i ciemniejszych płyt
      let lt = '';
      let dk = '';
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < 3; i++) {
          const t = hash(seed + i * 5, j + 3);
          const u = x + hash(seed + j, i * 7) * (w - st);
          const q = `M${P(u, y + j * sy)}L${P(u + st * 0.9, y + j * sy)}L${P(u + st * 0.9, y + (j + 1) * sy)}L${P(u, y + (j + 1) * sy)}Z`;
          if (t > 0.6) lt += q;
          else if (t < 0.3) dk += q;
        }
      }
      if (lt) s += `<path d="${lt}" fill="rgba(255,250,232,.12)"/>`;
      if (dk) s += `<path d="${dk}" fill="rgba(80,56,26,.08)"/>`;
      return s + `<path d="${hl}" stroke="rgba(255,250,232,.3)" stroke-width=".7" fill="none"/><path d="${jn}" stroke="rgba(70,48,22,.34)" stroke-width=".8" fill="none"/>`;
    }
    // rdzeń: ciemniejsza zaprawa z ziemią, na niej nieregularne kamienie w trzech odcieniach, dookoła pas ciosów
    const e = Math.min(0.24, w * 0.12, d * 0.12);
    s += K.Q([[x + e, y + e, z], [x + w - e, y + e, z], [x + w - e, y + d - e, z], [x + e, y + d - e, z]], '#7a6448', ' opacity=".75"');
    const tones = ['', '', ''];
    const cs = 0.21;
    for (let gy = y + e + 0.02; gy < y + d - e - 0.08; gy += cs) {
      for (let gx = x + e + 0.02; gx < x + w - e - 0.08; gx += cs) {
        const h1 = hash(gx * 13 + seed, gy * 7);
        if (h1 < 0.12) continue;
        const cx = gx + cs * (0.35 + 0.3 * hash(gy, gx + seed));
        const cy = gy + cs * (0.35 + 0.3 * hash(gx + 1, gy));
        const r = cs * (0.34 + 0.14 * h1);
        let dpath = '';
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + h1 * 2;
          const rr = r * (0.75 + 0.35 * hash(k + seed, cx * 9));
          dpath += `${k ? 'L' : 'M'}${P(Math.min(x + w - e, Math.max(x + e, cx + rr * Math.cos(a))), Math.min(y + d - e, Math.max(y + e, cy + rr * Math.sin(a))))}`;
        }
        tones[Math.floor(hash(cy * 5, cx * 3 + seed) * 3)] += `${dpath}Z`;
      }
    }
    const edge = ' stroke="rgba(62,42,20,.45)" stroke-width=".6" stroke-linejoin="round"';
    s += `<path d="${tones[0]}" fill="#c0ad86"${edge}/><path d="${tones[1]}" fill="#a99572"${edge}/><path d="${tones[2]}" fill="#d0c09a"${edge}/>`;
    // obramowanie: ciosy wzdłuż krawędzi z poprzecznymi spoinami
    const band = (a) => K.Q(a, '#d2c4a4') + K.Q(a, 'rgba(255,250,232,.1)');
    s += band([[x, y, z], [x + w, y, z], [x + w, y + e, z], [x, y + e, z]]) + band([[x, y + d - e, z], [x + w, y + d - e, z], [x + w, y + d, z], [x, y + d, z]])
      + band([[x, y + e, z], [x + e, y + e, z], [x + e, y + d - e, z], [x, y + d - e, z]]) + band([[x + w - e, y + e, z], [x + w, y + e, z], [x + w, y + d - e, z], [x + w - e, y + d - e, z]]);
    for (let u = x + 0.3; u < x + w - 0.1; u += 0.36) jn += `M${P(u, y)}L${P(u, y + e)}M${P(u + 0.18, y + d - e)}L${P(u + 0.18, y + d)}`;
    for (let v = y + e + 0.3; v < y + d - e - 0.1; v += 0.36) jn += `M${P(x, v)}L${P(x + e, v)}M${P(x + w - e, v + 0.18)}L${P(x + w, v + 0.18)}`;
    jn += `M${P(x + e, y + e)}L${P(x + w - e, y + e)}L${P(x + w - e, y + d - e)}L${P(x + e, y + d - e)}Z`;
    return s + `<path d="${jn}" stroke="rgba(70,48,22,.38)" stroke-width=".8" fill="none"/>`;
  }

  // Wierzch muru albo pasa obramowania (x..x+w, y..y+d na wysokości z) z ciosów ułożonych wzdłuż dłuższego boku:
  // spoiny poprzeczne co ok. step pola, jasny brzeg ciosu od słońca (z prawej), kilka jaśniejszych i ciemniejszych bloków.
  function blockTop(K, x, y, w, d, z, step, seed = 0) {
    const { I, n1 } = K;
    const P = (a, b) => { const q = I(a, b, z); return `${n1(q[0])},${n1(q[1])}`; };
    const alongX = w >= d;
    const len = alongX ? w : d;
    const quad = (u0, u1) => (alongX ? `M${P(x + u0, y)}L${P(x + u1, y)}L${P(x + u1, y + d)}L${P(x + u0, y + d)}Z` : `M${P(x, y + u0)}L${P(x + w, y + u0)}L${P(x + w, y + u1)}L${P(x, y + u1)}Z`);
    const cut = (u) => (alongX ? `M${P(x + u, y)}L${P(x + u, y + d)}` : `M${P(x, y + u)}L${P(x + w, y + u)}`);
    let jn = '';
    let hl = '';
    let lt = '';
    let dk = '';
    let u0 = 0;
    for (let i = 0; u0 < len - 0.01 && i < 60; i++) {
      let u1 = u0 + step * (0.8 + 0.4 * hash(seed + i * 1.3, 2.7));
      if (u1 > len - step * 0.4) u1 = len;
      const t = hash(seed * 1.7 + i, 9.1);
      if (t > 0.7) lt += quad(u0, u1);
      else if (t < 0.25) dk += quad(u0, u1);
      // jasny brzeg ma cios zwrócony do słońca: przy spoinie w poprzek osi x — ten od strony −x, w poprzek osi y — od +y
      if (u1 < len) { jn += cut(u1); hl += cut(alongX ? u1 - 0.025 : u1 + 0.025); }
      u0 = u1;
    }
    return (lt ? `<path d="${lt}" fill="rgba(255,250,234,.16)"/>` : '') + (dk ? `<path d="${dk}" fill="rgba(80,56,26,.11)"/>` : '')
      + (jn ? `<path d="${hl}" stroke="rgba(255,250,234,.42)" stroke-width=".6" fill="none"/><path d="${jn}" stroke="rgba(70,48,22,.42)" stroke-width=".8" fill="none"/>` : '');
  }

  // Linie planu: wapno na ziemi (biała, z cieniem), ochra na kamieniu (czerwona linia traserska).
  // pts — punkty lokalne [x, y, z]; closed — zamknięty obrys.
  const PLAN = { lime: ['#f1ecdc', 'rgba(60,44,22,.28)', 1.3], ochre: ['#b0573a', 'rgba(255,246,226,.35)', 0.9] };
  function chalk(K, pts, kind = 'lime', closed = true) {
    const [c, sh, w] = PLAN[kind];
    const P = K.L(pts).map(([x, y]) => `${K.n1(x)},${K.n1(y)}`);
    const d = `M${P.join('L')}${closed ? 'Z' : ''}`;
    const P2 = K.L(pts).map(([x, y]) => `${K.n1(x - 0.5)},${K.n1(y + 0.7)}`);
    return `<path d="M${P2.join('L')}${closed ? 'Z' : ''}" fill="none" stroke="${sh}" stroke-width="${w}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" opacity=".85"/>`;
  }
  // Znak miejsca kolumny: okrąg i krzyżyk traserski.
  function colMark(K, gx, gy, z, r, kind = 'ochre') {
    const [cx, cy] = K.I(gx, gy, z);
    const n1 = K.n1;
    const [c, , w] = PLAN[kind];
    const rx = r * 45 * 1.05;
    return `<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(rx)}" ry="${n1(rx * 0.5)}" fill="none" stroke="${c}" stroke-width="${w * 0.85}" opacity=".8"/>`
      + `<path d="M${n1(cx - rx * 0.6)},${n1(cy)}H${n1(cx + rx * 0.6)}M${n1(cx)},${n1(cy - rx * 0.32)}V${n1(cy + rx * 0.32)}" stroke="${c}" stroke-width=".6" opacity=".8"/>`;
  }
  // Cienki ciemny obrys bryły (następna warstwa / bęben): widoczne krawędzie, bez wypełnienia.
  function outlineBox(K, x, y, w, d, h, z) {
    const t = (a, b) => K.I(a, b, z + h);
    const b = (a, c) => K.I(a, c, z);
    const pt = (q) => `${K.n1(q[0])},${K.n1(q[1])}`;
    const dd = `M${pt(t(x, y))}L${pt(t(x + w, y))}L${pt(t(x + w, y + d))}L${pt(t(x, y + d))}Z`
      + `M${pt(t(x, y + d))}L${pt(b(x, y + d))}L${pt(b(x + w, y + d))}L${pt(b(x + w, y))}L${pt(t(x + w, y))}M${pt(t(x + w, y + d))}L${pt(b(x + w, y + d))}`;
    return `<path d="${dd}" fill="none" stroke="#2e1f10" stroke-width=".8" stroke-linejoin="round" opacity=".3"/>`;
  }

  // Deski pomostu na czworoboku q = [[x, y, z] ×4] (krawędź 0→1 wzdłuż desek, 0→3 w poprzek): n desek,
  // co druga ciemniejsza, szpary między deskami, jasny brzeg każdej deski i przesunięte styki.
  function deckBoards(K, q, n, seed = 0) {
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const P = (pt) => { const v = K.I(pt[0], pt[1], pt[2]); return `${K.n1(v[0])},${K.n1(v[1])}`; };
    const len = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
    const step = clamp(1.05 / Math.max(0.1, len), 0.3, 0.75);
    let seam = '';
    let alt = '';
    let butt = '';
    let hi = '';
    for (let i = 0; i < n; i++) {
      const a0 = lerp(q[0], q[3], i / n);
      const b0 = lerp(q[1], q[2], i / n);
      const a1 = lerp(q[0], q[3], (i + 1) / n);
      const b1 = lerp(q[1], q[2], (i + 1) / n);
      if (i > 0) seam += `M${P(a0)}L${P(b0)}`;
      hi += `M${P(lerp(a0, a1, 0.2))}L${P(lerp(b0, b1, 0.2))}`;
      if (i % 2) alt += `M${P(a0)}L${P(b0)}L${P(b1)}L${P(a1)}Z`;
      for (let t = step * (0.3 + 0.6 * hash(seed + i, 3)); t < 0.96; t += step) butt += `M${P(lerp(a0, b0, t))}L${P(lerp(a1, b1, t))}`;
    }
    return `<path d="${alt}" fill="rgba(46,26,8,.13)"/><path d="${hi}" stroke="rgba(255,236,198,.2)" stroke-width=".6" fill="none"/>`
      + `<path d="${seam}" stroke="rgba(46,26,8,.5)" stroke-width=".8" fill="none"/><path d="${butt}" stroke="rgba(46,26,8,.42)" stroke-width=".7" fill="none"/>`;
  }

  // g-antyk-budowle: lico z kafla ciosów (wzór blm-tAshlar z art.js) w układzie onL/onR; rzędy liczone od ziemi,
  // faza wzdłuż ściany z położenia, więc sąsiednie bryły w jednej płaszczyźnie mają ciągły wątek. dark: cień lica.
  let ashN = 0;
  function ashPaint(len, z1, z2, phase, dark) {
    if (len < 1 || z2 - z1 < 0.5) return '';
    const id = `sta${++ashN}`;
    const r = `x="0" y="${f1(-z2)}" width="${f1(len)}" height="${f1(z2 - z1)}"`;
    return `<defs><pattern id="${id}" href="#blm-tAshlar" patternTransform="translate(${f1(phase)},0) scale(.375)"/></defs><rect ${r} fill="url(#${id})"/>`
      + (dark ? `<rect ${r} fill="rgba(36,22,8,${dark})"/>` : '');
  }

  // ---------- narzędzia w lokalnych współrzędnych placu ----------
  function kit(A, x0, y0, p) {
    const n1 = A.n1;
    const I = (x, y, h = 0) => A.iso(x0 + x, y0 + y, h);
    const L = (a) => a.map(([x, y, h]) => I(x, y, h || 0));
    const Q = (a, fill, extra = '') => A.poly(L(a), fill, extra);
    const S2 = (a, b, c, w = 1.4, extra = '') => A.seg(I(a[0], a[1], a[2] || 0), I(b[0], b[1], b[2] || 0), c, w, extra);
    const box = (x, y, w, d, h, c, z = 0) => A.box(x0 + x, y0 + y, w, d, h, c, z);
    // Rysunek na ścianie: u = piksele wzdłuż ściany w prawo (32 na pole), y = −wysokość.
    const onL = (Y, x1, s) => { const [sx, sy] = I(x1, Y, 0); return `<g transform="matrix(1,.5,0,1,${n1(sx)},${n1(sy)})">${s}</g>`; };
    const onR = (X, y2, s) => { const [sx, sy] = I(X, y2, 0); return `<g transform="matrix(1,-.5,0,1,${n1(sx)},${n1(sy)})">${s}</g>`; };
    // Bryła z materiałem: kamień (mat 'stone') dostaje ciosy z jawnymi spoinami na obu licach, wierzch 'pave' — płyty,
    // 'core' — rdzeń z gruzu; inne materiały (plank, plaster, brick) jak w warsztatach (faktury Art.DEFS).
    const kitRef = {};
    const boxM = (x, y, w, d, h, c, z = 0, mat = 'stone', top = null) => {
      if (mat !== 'stone') {
        let s = A.boxM(x0 + x, y0 + y, w, d, h, c, z, mat, top === 'pave' || top === 'core' ? null : top);
        if (top === 'pave' || top === 'core') s += slabTop(kitRef.K, x, y, w, d, z + h, x * 7 + y * 3, top === 'core' ? 'core' : 'slab');
        return s;
      }
      let s = A.box(x0 + x, y0 + y, w, d, h, c, z);
      const seed = (x * 13.7 + y * 7.1 + z * 0.37) % 97;
      // g-antyk-budowle: malowane ciosy porosu (bla-tAshlar, 4 warstwy = 4·CH) zamiast kresek; bez obrazu kreski
      if (A.blaHas?.('tAshlar')) s += onL(y + d, x, ashPaint(w * 32, z, z + h, -x * 32, 0.24)) + onR(x + w, y + d, ashPaint(d * 32, z, z + h, (y + d) * 32 + 61, 0.04));
      else s += onL(y + d, x, ashlarFace(w * 32, z, z + h, seed, 0)) + onR(x + w, y + d, ashlarFace(d * 32, z, z + h, seed + 31, 1));
      if (top === 'pave' || top === 'core') s += slabTop(kitRef.K, x, y, w, d, z + h, seed, top === 'core' ? 'core' : 'slab');
      else if (top) s += A.poly(A.topQ(x0 + x, y0 + y, x0 + x + w, y0 + y + d, z + h), `url(#${top}T)`);
      return s;
    };
    const gX = (x, y, w, d, z, rh, roof, wall, o = 0.12, tiles = true) => A.gableX(x0 + x, y0 + y, w, d, z, rh, roof, wall, o, tiles);
    const gY = (x, y, w, d, z, rh, roof, wall, o = 0.12, tiles = true) => A.gableY(x0 + x, y0 + y, w, d, z, rh, roof, wall, o, tiles);
    const grow = (t0, t1) => Math.max(0, Math.min(1, (p - t0) / (t1 - t0)));
    // Etap: część stoi od progu t; wcześniej nic jej nie zapowiada w powietrzu (plan leży na ziemi).
    const stage = (t, full) => (p >= t ? full : '');
    const G = (x, y) => [x0 + x, y0 + y];
    const K = { A, n1, I, L, Q, S2, box, boxM, gX, gY, onL, onR, grow, stage, G, p, x0, y0 };
    kitRef.K = K;
    return K;
  }

  // Wspólne gradienty budów (identyczne kopie na każdej budowie — wygrywa pierwsza, wszystkie takie same).
  // Kurz: miękki kłąb z gradientu radialnego (bez filtrów SVG — animowany).
  const DEFS = '<defs><radialGradient id="stDust"><stop offset="0" stop-color="#f7eed6" stop-opacity=".82"/><stop offset=".38" stop-color="#ece0c0" stop-opacity=".5"/><stop offset=".72" stop-color="#ddcca3" stop-opacity=".16"/><stop offset="1" stop-color="#ddcca3" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="stEarth" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="#8a6e4a"/><stop offset=".6" stop-color="#9b7f58"/><stop offset="1" stop-color="#a88c64"/></radialGradient></defs>';

  // Cień kontaktowy u stopy bryły (AO): dwa miękkie pasy wokół podstawy, szerzej w lewo (cień pada w lewo).
  function aoFoot(K, x, y, w, d, k = 1) {
    const a = 0.07 * k;
    const b = 0.2 * k;
    return K.Q([[x - b, y - a, 0], [x + w + a, y - a, 0], [x + w + a, y + d + b, 0], [x - b, y + d + b, 0]], 'rgba(38,26,10,.09)')
      + K.Q([[x - a, y - 0.02, 0], [x + w + 0.03, y - 0.02, 0], [x + w + 0.03, y + d + a, 0], [x - a, y + d + a, 0]], 'rgba(38,26,10,.13)');
  }

  // Bryła z materiałem jak w kicie (kamień: ciosy w warstwach z jawnymi spoinami i odcieniami).
  function wallM(K, x, y, w, d, h, c, z = 0, mat = 'stone') {
    return K.boxM(x, y, w, d, h, c, z, mat);
  }

  // Bryła wznoszona warstwami: gotowa część do f·H (wysokość równa całym warstwom ciosów, żeby korona wypadała
  // na spoinie), na koronie podsypka zaprawy i świeżo układana warstwa; reszty tej warstwy pilnuje cienki
  // ciemny obrys. Wyżej nic — budowla rośnie naprawdę, bez ducha w powietrzu.
  function rising(K, x, y, w, d, H, c, z, f, mat = 'stone', seed = 0) {
    let hb = Math.round(H * f);
    if (f < 1 && mat === 'stone' && hb > CH) hb = Math.max(CH, Math.round(hb / CH) * CH);
    // g-antyk-budowle: kamienny wierzch nie jest gładką płaszczyzną: w trakcie rdzeń z gruzu, po skończeniu płyty
    const top = AK && mat === 'stone' && w * d >= 0.3 ? (f < 1 ? 'core' : 'pave') : null;
    let s = hb > 0 ? K.boxM(x, y, w, d, hb, c, z, mat, top) : '';
    if (f < 1 && hb > 3) {
      const k = 0.3 + ((seed * 37) % 41) / 100;
      const cc = K.A.shade(c, 0.05);
      const ch = Math.min(mat === 'stone' ? CH : 6, H - hb);
      // podsypka zaprawy na koronie i świeża warstwa ciosów (albo cegieł tynkowanej ściany)
      s += K.Q([[x, y, z + hb], [x + w, y, z + hb], [x + w, y + d, z + hb], [x, y + d, z + hb]], `rgba(214,206,190,${AK ? 0.3 : 0.55})`);
      if (ch > 1) {
        s += outlineBox(K, x, y, w, d, ch, z + hb);
        s += w >= d
          ? K.boxM(x, y, w * k, d, ch, cc, z + hb, mat) + K.boxM(x + w * k + 0.08, y + d * 0.2, 0.18, d * 0.6, ch, cc, z + hb, mat)
          : K.boxM(x, y, w, d * k, ch, cc, z + hb, mat) + K.boxM(x + w * 0.2, y + d * k + 0.08, w * 0.6, 0.18, ch, cc, z + hb, mat);
      }
    }
    return s;
  }

  // Detale na ścianie (w układzie onL/onR): strzelnica z nadprożem, okno prostokątne, gzyms, otwory po rusztowaniu.
  const slit = (u, z1, z2) => `<rect x="${u - 2.6}" y="${-z2}" width="5.2" height="${z2 - z1 + 1.5}" fill="rgba(255,246,222,.24)"/><rect x="${u - 1.2}" y="${-z2}" width="2.4" height="${z2 - z1}" fill="#2a1d12"/>`
    + `<rect x="${u - 3.4}" y="${-z2 - 2.2}" width="6.8" height="2.2" fill="${AK ? '#b99f74' : '#e6dbc0'}"/><rect x="${u - 3.4}" y="${-z2}" width="6.8" height=".7" fill="rgba(40,25,10,.3)"/>`;
  // Okno greckiej wieży: prostokątne, lekko zwężone ku górze, kamienne nadproże i parapet.
  // side = ściana ('R' prawa, 'L' lewa): widać ościeże od strony widza — na prawej ścianie ciemne po prawej,
  // na lewej jaśniejsze po lewej.
  const win = (u, z1, z2, side = 'R', w = 6.4) => {
    const r = w / 2;
    const t = 0.5;
    const rev = side === 'R'
      ? `M${u + r - 1.4},${-z1} L${u + r - t - 1.2},${-z2} L${u + r - t},${-z2} L${u + r},${-z1} Z`
      : `M${u - r},${-z1} L${u - r + t},${-z2} L${u - r + t + 1.2},${-z2} L${u - r + 1.4},${-z1} Z`;
    return `<path d="M${u - r - 1.2},${-z1 + 0.6} L${u - r + t - 1.2},${-z2} L${u + r - t + 1.2},${-z2} L${u + r + 1.2},${-z1 + 0.6} Z" fill="${AK ? 'rgba(40,25,10,.22)' : 'rgba(255,246,222,.2)'}"/>`
      + `<path d="M${u - r},${-z1} L${u - r + t},${-z2} L${u + r - t},${-z2} L${u + r},${-z1} Z" fill="#2a1d12"/>`
      + `<path d="${rev}" fill="${side === 'R' ? (AK ? '#4e3d28' : '#6f5d44') : (AK ? '#7d6646' : '#b09a74')}"/>`
      + `<rect x="${u - r - 2.4}" y="${-z2 - 2.8}" width="${w + 4.8}" height="2.8" fill="${AK ? '#b99f74' : '#ebe1c8'}"/><rect x="${u - r - 2.4}" y="${-z2}" width="${w + 4.8}" height=".8" fill="rgba(40,25,10,.34)"/>`
      + `<rect x="${u - r - 1.5}" y="${-z1}" width="${w + 3}" height="1.6" fill="${AK ? '#ad936a' : '#e3d7bb'}"/><rect x="${u - r - 1.5}" y="${-z1 + 1.6}" width="${w + 3}" height=".6" fill="rgba(40,25,10,.25)"/>`;
  };
  // Brama jak Brama Lwów w Mykenach: monolityczne węgary zbiegające się ku górze, potężne nadproże,
  // nad nim trójkąt odciążający z płytą reliefową (kolumna i dwa lwy); od p = 0.62 wrota okute brązem.
  // u = szerokość ściany, hNow = obecna wysokość muru bramy.
  function lionGate(u, hNow, p) {
    const c = u / 2;
    const gh = 48;
    const L0 = c - 7;
    const L1 = c - 6;
    const R0 = c + 7;
    const R1 = c + 6;
    const ST = '#e4d9bd';
    const hO = Math.min(hNow, gh);
    const yo = -hO;
    const lx = (y) => L0 + ((L1 - L0) * -y) / gh;
    const rx = (y) => R0 + ((R1 - R0) * -y) / gh;
    let g = '';
    if (hO <= 0) return g;
    // węgary i ciemne przejście
    g += `<path d="M${L0 - 3.4},0 L${L0},0 L${lx(yo)},${yo} L${lx(yo) - 3.2},${yo} Z" fill="${ST}"/><path d="M${R0},0 L${R0 + 3.4},0 L${rx(yo) + 3.2},${yo} L${rx(yo)},${yo} Z" fill="${ST}"/>`;
    g += `<path d="M${L0 - 3.4},0 L${lx(yo) - 3.2},${yo}" stroke="rgba(60,40,20,.35)" stroke-width=".6"/><path d="M${R0 + 3.4},0 L${rx(yo) + 3.2},${yo}" stroke="rgba(60,40,20,.35)" stroke-width=".6"/>`;
    g += `<path d="M${L0},0 L${lx(yo)},${yo} L${rx(yo)},${yo} L${R0},0 Z" fill="#22170e"/>`;
    // wrota z brązu: dwa skrzydła, okucia, rzędy guzów, kołatki
    if (p >= 0.62 && hO >= gh) {
      const t = -gh + 0.6;
      g += `<path d="M${L0 + 0.5},0 L${L1 + 0.5},${t} L${c - 0.3},${t} L${c - 0.3},0 Z" fill="#b48638"/><path d="M${c + 0.3},0 L${c + 0.3},${t} L${R1 - 0.5},${t} L${R0 - 0.5},0 Z" fill="#a17532"/>`;
      g += `<path d="M${L0 + 0.7},-.4 L${L1 + 0.7},${t + 0.4}" stroke="#e3bd68" stroke-width=".7"/><path d="M${c},0 V${t}" stroke="#4a3010" stroke-width=".9"/>`;
      for (const z of [7, 23, 39]) g += `<path d="M${lx(-z) + 0.6},${-z} H${rx(-z) - 0.6}" stroke="#6e4c1a" stroke-width="1.2"/>`;
      for (const z of [15, 31]) for (const k of [-4.6, -2.3, 2.3, 4.6]) g += `<circle cx="${c + k}" cy="${-z}" r=".6" fill="#ecca7a"/>`;
      g += `<circle cx="${c - 1.7}" cy="-21" r="1.2" fill="none" stroke="#5e3f14" stroke-width=".6"/><circle cx="${c + 1.7}" cy="-21" r="1.2" fill="none" stroke="#5e3f14" stroke-width=".6"/>`;
    }
    // nadproże
    if (hNow >= gh + 5.5) {
      g += `<rect x="${c - 10.6}" y="${-gh - 5.5}" width="21.2" height="5.5" fill="${ST}"/><rect x="${c - 10.6}" y="${-gh - 5.5}" width="21.2" height=".8" fill="rgba(255,250,236,.55)"/><rect x="${c - 10.6}" y="${-gh - 0.8}" width="21.2" height=".8" fill="rgba(40,25,10,.35)"/>`;
    }
    // trójkąt odciążający z reliefem
    if (hNow >= gh + 17) {
      const b = -gh - 5.5;
      g += `<path d="M${c - 6.6},${b} L${c},${b - 11} L${c + 6.6},${b} Z" fill="#d3c5a2" stroke="rgba(60,40,20,.5)" stroke-width=".7"/>`;
      g += `<rect x="${c - 0.75}" y="${b - 7.6}" width="1.5" height="6.6" fill="#b6a684"/><rect x="${c - 1.6}" y="${b - 8.4}" width="3.2" height=".9" fill="#b6a684"/><rect x="${c - 2.2}" y="${b - 1.1}" width="4.4" height="1" fill="#b6a684"/>`;
      const lion = `<ellipse cx="-3.3" cy="-3.4" rx="2.3" ry="1.05" transform="rotate(-52 -3.3 -3.4)" fill="#ad9d7b"/><circle cx="-1.9" cy="-5.9" r=".95" fill="#ad9d7b"/><path d="M-4.6,-1.4 L-4.9,0 M-3.2,-1.6 L-3.1,0" stroke="#ad9d7b" stroke-width=".7"/>`;
      g += `<g transform="translate(${c},${b})">${lion}<g transform="scale(-1,1)">${lion}</g></g>`;
    }
    return g;
  }
  const band = (u1, u2, z) => `<rect x="${u1}" y="${-z - 2.4}" width="${u2 - u1}" height="2.4" fill="rgba(255,246,222,.38)"/><rect x="${u1}" y="${-z}" width="${u2 - u1}" height="1" fill="rgba(50,32,14,.28)"/>`;
  const holes = (u1, u2, z, step = 9) => {
    let s = '';
    for (let u = u1; u <= u2; u += step) s += `<rect x="${u - 0.9}" y="${-z - 0.9}" width="1.8" height="1.8" fill="#3a2a1a"/>`;
    return s;
  };
  // Długi sztandar drużyny na ścianie: drążek, płótno z jaskółczym ogonem i lambda.
  const wallBanner = (u, zTop, len, color, w = 9) => `<rect x="${u - w / 2 - 1.5}" y="${-zTop - 1.6}" width="${w + 3}" height="1.6" fill="#5a3b1c"/>`
    + `<path d="M${u - w / 2},${-zTop} H${u + w / 2} V${-zTop + len} L${u},${-zTop + len - 4.5} L${u - w / 2},${-zTop + len} Z" fill="${color}" stroke="#00000040" stroke-width=".6"/>`
    + `<path d="M${u - w / 2 + 1},${-zTop + 2.2} H${u + w / 2 - 1}" stroke="#c99a45" stroke-width=".9"/>`
    + `<path d="M${u - 2.6},${-zTop + len * 0.55} L${u},${-zTop + len * 0.55 - 7} L${u + 2.6},${-zTop + len * 0.55}" fill="none" stroke="${mark(color)}" stroke-width="1.4" stroke-linejoin="round"/>`;
  // Okrągła tarcza hoplity zawieszona na murze (kolor drużyny, brązowy rant).
  const wallShield = (u, z, color, r = 4.4) => `<circle cx="${u}" cy="${-z}" r="${r}" fill="${color}" stroke="#c99a45" stroke-width="1.3"/><path d="M${u - 1.8},${-z + 2} L${u},${-z - 2.2} L${u + 1.8},${-z + 2}" fill="none" stroke="${mark(color)}" stroke-width=".9"/>`;

  // Blanki wzdłuż krawędzi muru (oś x albo y), od tyłu do przodu.
  // g-antyk-budowle: przy malowanych ciosach blanki w barwie porosu z kafla (ciemniejsze niż jasny wektor)
  const merC = (K, c) => (K.A.blaHas?.('tAshlar') ? '#a98e67' : c);
  function merX(K, x1, x2, Y, d, z, c, h = 8) {
    c = merC(K, c);
    let s = '';
    for (let x = x1 + 0.05; x + 0.15 <= x2; x += 0.27) s += K.box(x, Y, 0.15, d, h, c, z);
    return s;
  }
  function merY(K, y1, y2, X, w, z, c, h = 8) {
    c = merC(K, c);
    let s = '';
    for (let y = y1 + 0.05; y + 0.15 <= y2; y += 0.27) s += K.box(X, y, w, 0.15, h, c, z);
    return s;
  }

  // Rusztowanie z żerdzi: poles = [[x, y, h, wx, wy]] — stojak w (x, y) o wysokości h, mur za nim w (wx, wy).
  // Leżnie co 16 px, pomosty z desek (pasy desek z szparami i stykami) do muru co drugi poziom (light: tylko na szczycie),
  // deska krawężna od strony widza (lewa w cieniu, prawa w słońcu), ciemny pas cienia na murze pod każdym
  // pomostem, wiązania z liny, zastrzały i drabina. Żerdzie okorowane: ciemny obrys i jaśniejsze lico z prawej.
  function scaffold(K, poles, ladder = -1, light = false) {
    const POLE = '#86613b';
    const POLED = '#4c321a';
    const LEDG = '#7e5d39';
    const PLANK = '#b3916a';
    let under = '';
    let planks = '';
    let bars = '';
    let ups = '';
    let ties = '';
    const tie = (x, y, z) => { const [sx, sy] = K.I(x, y, z); return `<rect x="${K.n1(sx - 1.4)}" y="${K.n1(sy - 1.2)}" width="2.8" height="2.4" rx=".8" fill="#cdbb92"/>`; };
    for (let i = 0; i < poles.length - 1; i++) {
      const a = poles[i];
      const b = poles[i + 1];
      const h = Math.min(a[2], b[2]);
      const alongX = Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(a[4] - b[4]) < 1e-6;
      const alongY = Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[3] - b[3]) < 1e-6;
      for (let z = 16; z <= h - 3; z += 16) {
        bars += K.S2([a[0], a[1], z], [b[0], b[1], z], LEDG, 1.3);
        if ((!light && (z / 16) % 2 === 0) || z + 16 > h - 3) {
          // pas cienia pod pomostem na murze (mocniejszy tuż pod deskami)
          under += K.Q([[a[3], a[4], z], [b[3], b[4], z], [b[3], b[4], z - 6], [a[3], a[4], z - 6]], 'rgba(30,18,6,.22)');
          const deck = [[a[0], a[1], z + 1], [b[0], b[1], z + 1], [b[3], b[4], z + 1], [a[3], a[4], z + 1]];
          // g-antyk-budowle: na pomoście malowane deski (plankT z art.js) pod kreskami desek
          planks += K.Q(deck, PLANK) + (AK ? K.Q(deck, 'url(#plankT)') : '') + deckBoards(K, [deck[0], deck[1], deck[2], deck[3]], 3, i + z);
          const toe = [[a[0], a[1], z + 1.5], [b[0], b[1], z + 1.5], [b[0], b[1], z - 2.5], [a[0], a[1], z - 2.5]];
          planks += K.Q(toe, alongX ? '#856341' : alongY ? '#a3825a' : '#94734e') + (alongX ? K.Q(toe, 'url(#plankL)') : alongY ? K.Q(toe, 'url(#plankR)') : '');
          if (i % 2 === 0) ties += tie(a[0], a[1], z - 0.5);
        }
      }
      if (h > 20 && i % 2 === 0) bars += K.S2([a[0], a[1], 3], [b[0], b[1], Math.min(h - 3, 40)], POLED, 1.5) + K.S2([a[0], a[1], 3], [b[0], b[1], Math.min(h - 3, 40)], LEDG, 0.8);
      if (i === ladder && h > 20) {
        const zl = Math.min(32, h - 3);
        const t1 = 0.25;
        const t2 = 0.55;
        const P = (t, z) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z];
        let lad = K.S2(P(t1, 0), P(t1 + 0.04, zl + 6), '#5e4024', 1.4) + K.S2(P(t2, 0), P(t2 + 0.04, zl + 6), '#5e4024', 1.4);
        for (let z = 5; z < zl + 4; z += 5) lad += K.S2(P(t1 + (0.04 * z) / (zl + 6), z), P(t2 + (0.04 * z) / (zl + 6), z), '#8a6a44', 0.9);
        ups += lad;
      }
    }
    for (const [x, y, h] of poles) ups += K.S2([x, y, 0], [x, y, h], POLED, 2.7) + K.S2([x + 0.01, y - 0.01, 1], [x + 0.01, y - 0.01, h - 1], POLE, 1.2);
    return `<g class="scaffold">${under}${planks}${bars}${ups}${ties}</g>`;
  }

  // Wiadro z zaprawą na linie, zawieszone na krótkim wysięgniku rusztowania; kołysze się przy pracy (swing).
  function bucket(K, x, y, z, dx, dy, len = 24) {
    const n1 = K.n1;
    const tip = [x + dx, y + dy, z + 3];
    const t = K.I(...tip);
    const tx = n1(t[0]);
    const ty = t[1] + 2;
    let s = timber(K, [x, y, z], tip, 2.6, '#8b5a2b') + `<circle cx="${tx}" cy="${n1(ty)}" r="1.8" fill="#45464e"/>`;
    s += `<g class="swing"><line x1="${tx}" y1="${n1(ty)}" x2="${tx}" y2="${n1(ty + len)}" stroke="#4f3f2a" stroke-width=".9"/>`
      + `<path d="M${n1(t[0] - 3)},${n1(ty + len - 2)} L${n1(t[0] + 3)},${n1(ty + len - 2)} L${n1(t[0])},${n1(ty + len - 5)} Z" fill="none" stroke="#4f3f2a" stroke-width=".7"/>`
      + `<path d="M${n1(t[0] - 4)},${n1(ty + len - 2)} L${n1(t[0] + 4)},${n1(ty + len - 2)} L${n1(t[0] + 3.2)},${n1(ty + len + 5)} L${n1(t[0] - 3.2)},${n1(ty + len + 5)} Z" fill="#8b5a2b" stroke="#5a3a1c" stroke-width=".7"/>`
      + `<ellipse cx="${tx}" cy="${n1(ty + len - 2)}" rx="4" ry="1.4" fill="#b7aa92"/><path d="M${n1(t[0] - 3.7)},${n1(ty + len + 1.5)} H${n1(t[0] + 3.7)}" stroke="#45464e" stroke-width=".8"/></g>`;
    return s;
  }

  // ======================================================================
  //  TWIERDZA — nowa funkcjonalność
  // ======================================================================
  S.fort = {
    name: 'Twierdza',
    // height = najwyższy punkt nad środkiem działki (dach tylnej wieży, maszt, grot włóczni…) minus ok. 8 px:
    // wstęga z nazwą zadania wisi tuż nad sylwetką i nie zasłania budowli
    height: 172,
    // podpowiedź dla silnika: bryły rzucające cień [x, y, w, d, h] (lokalnie)
    shadow: [[0, 0, 4, 4, 70], [1.3, 1.3, 1.4, 1.4, 140]],
    // obrys fundamentu [x, y, w, d] — wykop i paliki mierniczego na początku budowy (dekoracja placu)
    foot: [0, 0, 4, 4],
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { box, boxM, stage, grow, onL, onR, gX, gY } = K;
      const WALL = '#cdb78e';
      const TOW = '#c5ae86';
      const KEEP = '#c9b38c';
      const BASE = '#9b8c71';
      const CAP = '#e2d6b8';
      const ROOF = '#a64b2a';
      const PL = 8;
      const HW = 62;
      const HT = 100;
      const HK = 116;
      const HG = 82;
      const SZ = 1.1;
      const fW = grow(0.1, 0.46);
      const fT = grow(0.14, 0.62);
      const fK = grow(0.26, 0.72);
      const fG = grow(0.3, 0.64);
      const hW = PL + (HW - PL) * fW;
      const hT = PL + (HT - PL) * fT;
      const hK = PL + (HK - PL) * fK;
      const hG = PL + (HG - PL) * fG;

      // cokół z ciosów; dopóki mur na nim nie ruszył, z wierzchu widać rdzeń z gruzu w obramowaniu
      const plinth = (x, y, w, d, f = 1) => stage(0.07, boxM(x - 0.04, y - 0.04, w + 0.08, d + 0.08, PL, BASE, 0, 'stone', f > 0 ? null : 'core'));

      // Wieża narożna: cokół, trzon z ciosów, strzelnica, pas, okna piętra, gzyms i dach z dachówki.
      const tower = (x, y, roofAt, gable, seed, deco = '') => {
        let s = plinth(x, y, SZ, SZ, fT) + rising(K, x, y, SZ, SZ, HT - PL, TOW, PL, fT, 'stone', seed);
        const u = SZ * 32;
        const d = (side) => {
          let r = '';
          if (hT >= 46) r += slit(u / 2, 28, 44);
          if (hT >= 64) r += band(0, u, 60);
          if (fT >= 1) r += win(u * 0.3, 72, 88, side) + win(u * 0.7, 72, 88, side) + deco;
          else if (hT > 20) r += holes(5, u - 4, hT - 10, 10);
          return r;
        };
        s += onR(x + SZ, y + SZ, d('R')) + onL(y + SZ, x, d('L'));
        const o = 0.08;
        const roof = (tiles) => box(x - 0.06, y - 0.06, SZ + 0.12, SZ + 0.12, 5, CAP, HT)
          + (gable === 'x' ? gX(x - 0.06, y - 0.06, SZ + 0.12, SZ + 0.12, HT + 5, 17, ROOF, TOW, o, tiles) : gY(x - 0.06, y - 0.06, SZ + 0.12, SZ + 0.12, HT + 5, 17, ROOF, TOW, o, tiles));
        if (p >= roofAt) s += roof(true);
        return s;
      };

      // Kurtyna: cokół, mur z ciosów, strzelnice na zewnątrz, blanki na zewnętrznej krawędzi.
      const curtain = (x, y, w, d, side, seed) => {
        let s = plinth(x, y, w, d, fW) + rising(K, x, y, w, d, HW - PL, WALL, PL, fW, 'stone', seed);
        if (side === 'R' || side === 'L') {
          const len = (side === 'R' ? d : w) * 32;
          let det = '';
          for (let u = 9; u < len - 5; u += 15) {
            if (hW >= 46) det += slit(u, 32, 44);
          }
          if (fW < 1 && hW > 20) det += holes(5, len - 4, hW - 9, 11);
          if (p >= 0.92) for (let u = 16; u < len - 8; u += 15) det += wallShield(u, 52, color);
          s += side === 'R' ? onR(x + w, y + d, det) : onL(y + d, x, det);
        }
        const mer = side === 'R' ? merY(K, y, y + d, x + w - 0.1, 0.1, HW, WALL)
          : side === 'L' ? merX(K, x, x + w, y + d - 0.1, 0.1, HW, WALL)
            : side === 'bR' ? merX(K, x, x + w, y, 0.1, HW, WALL) : merY(K, y, y + d, x, 0.1, HW, WALL);
        s += stage(0.5, mer);
        return s;
      };

      // Brama: wysunięty budynek bramny z bramą trabeacyjną (węgary, nadproże, trójkąt odciążający, wrota z brązu).
      const gatehouse = () => {
        const x = 3.3;
        const y = 2.18;
        const w = 0.7;
        const d = 0.72;
        let s = plinth(x, y, w, d, fG) + rising(K, x, y, w, d, HG - PL, TOW, PL, fG, 'stone', 5);
        const u = d * 32;
        let g = lionGate(u, hG, p);
        if (p >= 0.92) g += wallShield(u / 2, 72.5, color, 4.4);
        else if (fG >= 1) g += slit(u / 2, 68, 76);
        s += onR(x + w, y + d, g);
        const mer = merY(K, y, y + d, x + w - 0.1, 0.1, HG, TOW) + merX(K, x, x + w - 0.1, y, 0.1, HG, TOW);
        s += stage(0.66, mer);
        return s;
      };

      // Donżon: wysoka wieża w środku z oknami, gzymsem, dachem i sztandarami drużyny na ścianach.
      const keep = () => {
        const x = 1.3;
        const y = 1.3;
        const w = 1.4;
        let s = plinth(x, y, w, w, fK) + rising(K, x, y, w, w, HK - PL, KEEP, PL, fK, 'stone', 9);
        const u = w * 32;
        const d = (side) => {
          let r = '';
          if (hK >= 80) r += slit(u * 0.5, 64, 78);
          if (hK >= 88) r += band(0, u, 84);
          if (fK >= 1) r += win(u * 0.28, 90, 106, side) + win(u * 0.72, 90, 106, side);
          else if (hK > 50) r += holes(6, u - 5, hK - 10, 11);
          if (p >= 0.92) r += wallBanner(u * 0.5, HK - 3, 36, color, 10);
          return r;
        };
        s += onR(x + w, y + w, d('R')) + onL(y + w, x, d('L'));
        const roof = (tiles) => box(x - 0.07, y - 0.07, w + 0.14, w + 0.14, 6, CAP, HK) + gY(x - 0.07, y - 0.07, w + 0.14, w + 0.14, HK + 6, 21, ROOF, KEEP, 0.08, tiles);
        if (p >= 0.84) s += roof(true);
        return s;
      };

      let s = '';
      // dziedziniec
      s += stage(0.07, box(0.62, 0.62, 2.76, 2.76, 2, '#c8b996'));
      s += tower(0, 0, 0.78, 'y', 1);
      s += curtain(1.1, 0.17, 1.8, 0.46, 'bR', 2) + curtain(0.17, 1.1, 0.46, 1.8, 'bL', 3);
      s += tower(2.9, 0, 0.8, 'x', 4) + tower(0, 2.9, 0.8, 'y', 6);
      s += keep();
      s += curtain(3.37, 1.1, 0.46, 1.08, 'R', 7) + gatehouse();
      s += curtain(1.1, 3.37, 1.8, 0.46, 'L', 8);
      const front = p >= 0.92 ? wallBanner(SZ * 16, HT - 4, 30, color) : '';
      s += tower(2.9, 2.9, 0.82, 'x', 10, front);
      // chorągwie na kalenicach wież bocznych (środek zostaje wolny pod wstęgę z nazwą zadania)
      if (p >= 0.92) s += A.flag(x0 + 3.98, y0 + 0.55, HT + 21, color, 22) + A.flag(x0 + 0.55, y0 + 3.98, HT + 21, color, 22);

      // rusztowanie wzdłuż obu frontów, wysokość idzie za murem
      if (p >= 0.1 && p < 0.97) {
        const hAt = (t) => (t < 1.1 || t > 2.9 ? hT : t > 2.18 ? hG : hW);
        const R = [0.12, 0.6, 1.12, 1.66, 2.2, 2.9, 3.45, 4.18].map((y) => {
          const h = clamp(hAt(y) + 12, 22, HT + 10);
          const wx = y < 1.1 || y > 2.18 ? 4.0 : 3.83;
          return [4.18, y, h, wx, y];
        });
        const Lp = [0.12, 0.6, 1.12, 1.7, 2.3, 2.9, 3.45, 4.18].map((x) => {
          const h = clamp((x < 1.1 || x > 2.9 ? hT : hW) + 12, 22, HT + 10);
          const wy = x < 1.1 || x > 2.9 ? 4.0 : 3.83;
          return [x, 4.18, h, x, wy];
        });
        s += scaffold(K, R, 2) + scaffold(K, Lp.reverse(), 4);
        // wiadro w pasie ekranu wolnym od stanowisk (między (4.7, 2.6) a stołem)
        const hb = R[5][2];
        if (hb > 34) s += bucket(K, 4.18, 2.9, hb - 2, 0.2, 0.15, 26);
      }
      return s;
    },
  };

  // Koło wozu w płaszczyźnie y = const (oś wzdłuż gy): obręcz z żelazną obręczą, szprychy, piasta.
  function wheelY(K, cx, cy, z, r, c, th = 0.08) {
    const { I, n1 } = K;
    const A = K.A;
    const ring = (dy, k = 1) => {
      const a = [];
      for (let i = 0; i < 28; i++) {
        const t = (i / 28) * Math.PI * 2;
        a.push(I(cx + r * k * Math.cos(t), cy + dy, z + r * k * 38 * Math.sin(t)));
      }
      return a;
    };
    const back = ring(-th);
    const front = ring(0);
    let s = A.poly(back, 'none', ` stroke="${A.shade(c, -0.45)}" stroke-width="4"`);
    for (let i = 0; i < 28; i += 4) s += A.seg(back[i], front[i], A.shade(c, -0.35), 2);
    const hub = I(cx, cy, z);
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * Math.PI * 2 + 0.15;
      s += A.seg(hub, I(cx + r * 0.9 * Math.cos(t), cy, z + r * 0.9 * 38 * Math.sin(t)), A.shade(c, -0.12), 1.7);
    }
    s += A.poly(front, 'none', ` stroke="${A.shade(c, -0.2)}" stroke-width="4.2"`)
      + A.poly(front, 'none', ` stroke="${A.shade(c, 0.12)}" stroke-width="1.2"`)
      + A.poly(ring(0, 1.04), 'none', ' stroke="#3d3e44" stroke-width="1.3"');
    s += `<ellipse cx="${n1(hub[0])}" cy="${n1(hub[1])}" rx="4.2" ry="4.6" fill="${A.shade(c, -0.3)}"/><ellipse cx="${n1(hub[0])}" cy="${n1(hub[1])}" rx="2" ry="2.3" fill="#45464e"/>`;
    return s;
  }

  // Belka o przekroju kwadratowym między dwoma punktami (lokalne x, y, z): ciemny obrys, jasny lico.
  const timber = (K, a, b, w, c) => K.S2(a, b, K.A.shade(c, -0.4), w) + K.S2(a, b, c, w - 1.8) + K.S2(a, b, K.A.shade(c, 0.22), 0.7);

  // ======================================================================
  //  MACHINA OBLĘŻNICZA — naprawa, programowanie, skrypty
  // ======================================================================
  // Wielka machina skrętna na kołach, na pomoście z desek. Rama z belek, wiązka skręconych lin
  // z brązowymi podkładkami, ramię napięte kołowrotem (łyżka z kamieniem u góry z tyłu),
  // z przodu wolno stojąca rama oporowa z poprzecznicą i skórzaną poduszką.
  S.catapult = {
    name: 'Machina oblężnicza',
    height: 158,
    shadow: [[0.2, 0.6, 3.6, 2.8, 50], [1.6, 1.6, 1.2, 0.8, 110]],
    foot: [0.12, 0.5, 3.76, 3.0],
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { box, boxM, stage, onL, I, n1 } = K;
      const OAK = '#8b5a2b';
      const OAKD = '#6b4421';
      const ARM = '#a67340';
      const DECK = '#8f6a42';
      const IRON = '#45464e';
      const BRZ = '#c99a45';
      const ROPE = '#a08a60';
      const yF = 0.95;
      const yN = 2.8;
      const bw = 0.25;
      const zb = 26;
      const hb = 14;
      const zt = zb + hb;
      const WR = 0.6;
      const WZ = 29;
      const xs = 2.15;
      const base = [xs, 2.0, 52];
      const tip = [0.72, 2.0, 130];
      const xu = 3.02;
      const zc = 92;
      let s = '';

      // pomost z desek na legarach (deski wzdłuż osi machiny); na plac budowa wchodzi od ok. p = 0.15,
      // więc do 0.25 stoi już rama z belek i osie, a do 0.35 koła i słupki ramy skrętnej
      const deck = box(0.12, 0.5, 3.76, 3.0, 6, DECK);
      s += stage(0.06, deck + deckBoards(K, [[0.12, 0.5, 6], [3.88, 0.5, 6], [3.88, 3.5, 6], [0.12, 3.5, 6]], 12, 4)
        + A.poly(A.faceL(y0 + 3.5, x0 + 0.12, x0 + 3.88, 0, 6), 'url(#plankL)') + A.poly(A.faceR(x0 + 3.88, y0 + 0.5, y0 + 3.5, 0, 6), 'url(#plankR)'));
      // rusztowanie montażowe za machiną — nie zasłania jej
      if (p < 0.97) {
        const h = clamp(36 + 100 * p, 44, 116);
        s += scaffold(K, [[0.55, 0.4, h, 0.55, 0.92], [1.35, 0.4, h, 1.35, 0.92], [2.15, 0.4, h * 0.8, 2.15, 0.92]], 1);
      }
      const wheels = (yy, t) => stage(t, wheelY(K, 0.95, yy, WZ, WR, OAK) + wheelY(K, 3.05, yy, WZ, WR, OAK));
      s += wheels(yF - 0.1, 0.21);
      // daleka belka, osie, poprzeczki
      s += stage(0.12, boxM(0.35, yF, 3.3, bw, hb, OAK, zb, 'plank'));
      const axles = box(0.9, yF - 0.08, 0.1, yN + bw - yF + 0.16, 5, OAKD, WZ - 2.5) + box(3.0, yF - 0.08, 0.1, yN + bw - yF + 0.16, 5, OAKD, WZ - 2.5);
      s += stage(0.17, axles);
      const trans = box(0.36, yF + bw, 0.24, yN - yF - bw, 10, OAKD, zb + 3) + box(xs - 0.14, yF + bw, 0.28, yN - yF - bw, 10, OAKD, zb + 3) + box(3.38, yF + bw, 0.24, yN - yF - bw, 10, OAKD, zb + 3);
      s += stage(0.14, trans);
      // rama skrętna: słupki na belkach, brązowe podkładki z dźwignią
      const washer = (yy) => {
        const c = I(base[0], yy, base[2]);
        return A.seg([c[0] - 11, c[1] - 7], [c[0] + 11, c[1] + 7], IRON, 2.6)
          + `<ellipse cx="${n1(c[0])}" cy="${n1(c[1])}" rx="7" ry="9" fill="${BRZ}" stroke="#7a5a22" stroke-width="1.1"/><ellipse cx="${n1(c[0] + 1)}" cy="${n1(c[1] - 1.2)}" rx="3.8" ry="5" fill="#e0b964"/><ellipse cx="${n1(c[0])}" cy="${n1(c[1])}" rx="2.2" ry="2.8" fill="#5e4520"/>`;
      };
      const tposts = (yy) => box(xs - 0.3, yy, 0.13, bw, 24, OAK, zt) + box(xs + 0.17, yy, 0.13, bw, 24, OAK, zt) + box(xs - 0.32, yy - 0.02, 0.64, bw + 0.04, 5, OAKD, zt + 24);
      s += stage(0.3, tposts(yF) + washer(yF - 0.05));
      // kołowrót z tyłu: słupki i bęben z nawiniętą liną
      const winch = box(0.42, yF + 0.04, 0.13, 0.17, 18, OAK, zt) + box(0.42, yN + 0.04, 0.13, 0.17, 18, OAK, zt);
      const drum = timber(K, [0.48, yF + 0.12, zt + 13], [0.48, yN + 0.2, zt + 13], 5, '#7d5530') + timber(K, [0.48, 1.72, zt + 13], [0.48, 2.28, zt + 13], 8, '#a08a60');
      s += stage(0.38, winch + drum);
      // skręcona wiązka lin
      let twist = '';
      for (let t = 0.06; t < 0.96; t += 0.08) {
        const a = I(base[0], yF + (yN + bw - yF) * t, base[2] + 4.5);
        const b = I(base[0], yF + (yN + bw - yF) * (t + 0.05), base[2] - 4.5);
        twist += A.seg(a, b, '#6f5a38', 0.9);
      }
      const sk = timber(K, [base[0], yF - 0.02, base[2]], [base[0], yN + bw + 0.02, base[2]], 10, '#ad9466') + twist;
      s += stage(0.34, sk);
      // daleki słup ramy oporowej z zastrzałem
      const post = (yy) => box(xu - 0.07, yy + 0.03, 0.15, 0.19, zc - zt + 2, OAK, zt);
      const brace = (yy) => timber(K, [xu + 0.05, yy + 0.12, zc - 6], [3.6, yy + 0.12, zt], 4, OAKD) + timber(K, [xu - 0.05, yy + 0.12, zc - 10], [xs + 0.3, yy + 0.12, zt + 26], 3.6, OAKD);
      s += stage(0.44, post(yF) + brace(yF));
      // poprzecznica oporowa z poduszką ze skóry (od strony ramienia)
      const bar = box(xu - 0.12, yF - 0.04, 0.24, yN + bw - yF + 0.08, 10, OAK, zc);
      const pad = box(xu - 0.22, 1.74, 0.11, 0.52, 15, '#7a4a2a', zc - 6);
      s += stage(0.5, bar + pad);
      // lina naciągu: z bębna kołowrotu do łyżki
      const t9 = 0.9;
      const hookP = [base[0] + (tip[0] - base[0]) * t9, 2.0, base[2] + (tip[2] - base[2]) * t9];
      if (p >= 0.7) s += K.S2([0.5, 1.98, zt + 17], hookP, ROPE, 1.6) + K.S2([0.52, 2.02, zt + 17], [hookP[0] + 0.02, 2.02, hookP[2]], '#6f5a38', 0.6);
      // ramię: długa belka zbrojona żelazem, napięta do tyłu; u góry łyżka z kamieniem
      const arm = () => {
        const a = I(...base);
        const b = I(...tip);
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const L = Math.hypot(dx, dy);
        const nx = -dy / L;
        const ny = dx / L;
        const w0 = 5.6;
        const w1 = 3.2;
        const P = [[a[0] + nx * w0, a[1] + ny * w0], [b[0] + nx * w1, b[1] + ny * w1], [b[0] - nx * w1, b[1] - ny * w1], [a[0] - nx * w0, a[1] - ny * w0]];
        let r = A.poly(P, A.shade(ARM, -0.32), ' stroke="#3f2810" stroke-width=".8"')
          + A.poly([P[2], P[3], [a[0] - nx * 0.3, a[1] - ny * 0.3], [b[0] - nx * 0.2, b[1] - ny * 0.2]], ARM)
          + A.seg([a[0] - nx * (w0 - 1.3), a[1] - ny * (w0 - 1.3)], [b[0] - nx * (w1 - 0.9), b[1] - ny * (w1 - 0.9)], A.shade(ARM, 0.3), 0.8);
        for (const t of [0.12, 0.36, 0.62, 0.84]) {
          const c = [a[0] + dx * t, a[1] + dy * t];
          const w = w0 + (w1 - w0) * t + 0.9;
          r += A.seg([c[0] + nx * w, c[1] + ny * w], [c[0] - nx * w, c[1] - ny * w], IRON, 1.8);
        }
        const ang = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        r += `<g transform="translate(${n1(b[0])},${n1(b[1])}) rotate(${n1(ang)})"><path d="M-9.5,-1 Q-9.5,9 0,9 Q9.5,9 9.5,-1 Z" fill="${OAKD}" stroke="#3f2810" stroke-width=".9"/><path d="M-9.8,-1 L9.8,-1" stroke="${IRON}" stroke-width="1.9"/></g>`;
        if (p >= 0.84) r += `<circle cx="${n1(b[0] - 1.5)}" cy="${n1(b[1] - 6.5)}" r="6.8" fill="#958a76"/><circle cx="${n1(b[0] + 0.6)}" cy="${n1(b[1] - 8.6)}" r="2.5" fill="#b8ae99"/>`;
        return r;
      };
      if (p >= 0.58) s += arm();
      // bliska belka boczna z okuciami i tarczami drużyny między kołami
      let nfit = '';
      for (const u of [8, 40, 64, 98]) nfit += `<rect x="${u}" y="${-zt + 1.5}" width="2.4" height="${hb - 3}" fill="${IRON}"/>`;
      if (p >= 0.93) nfit += wallShield(46.5, zt - 7, color, 5) + wallShield(59, zt - 7, color, 5);
      s += stage(0.12, boxM(0.35, yN, 3.3, bw, hb, OAK, zb, 'plank') + onL(yN + bw, 0.35, nfit));
      // bliskie słupki ramy, podkładka, korby kołowrotu, słup oporowy
      s += stage(0.3, tposts(yN) + washer(yN + bw + 0.05));
      const crank = (() => {
        const c = I(0.48, yN + bw + 0.14, zt + 13);
        return A.seg([c[0] - 9, c[1] - 8], [c[0] + 9, c[1] + 8], OAKD, 2.4) + A.seg([c[0] - 9, c[1] + 7], [c[0] + 9, c[1] - 7], OAKD, 2.4) + `<circle cx="${n1(c[0])}" cy="${n1(c[1])}" r="2.8" fill="${IRON}"/>`;
      })();
      s += stage(0.38, crank);
      s += stage(0.44, post(yN - 0.02) + brace(yN - 0.02));
      // bliskie koła
      s += wheels(yN + bw + 0.12, 0.25);
      // zapas kamiennych kul na przedzie pomostu i proporce drużyny na ramie oporowej
      if (p >= 0.88) {
        let balls = '';
        for (const [bx, by, bz] of [[3.66, 1.5, 6], [3.66, 1.82, 6], [3.66, 2.14, 6], [3.66, 2.46, 6], [3.68, 1.66, 16], [3.68, 1.98, 16], [3.68, 2.3, 16], [3.7, 1.82, 26], [3.7, 2.14, 26]]) {
          const c = I(bx, by, bz);
          balls += `<circle cx="${n1(c[0])}" cy="${n1(c[1] - 5.5)}" r="5.8" fill="#958a76"/><circle cx="${n1(c[0] + 1.8)}" cy="${n1(c[1] - 7.4)}" r="2" fill="#b4aa95"/>`;
        }
        s += balls;
      }
      if (p >= 0.93) s += A.flag(x0 + xu, y0 + yN + 0.12, zc + 10, color, 22) + A.flag(x0 + xu, y0 + yF + 0.1, zc + 10, color, 22);
      return s;
    },
  };

  // ======================================================================
  //  TRIREMA — wdrożenie
  // ======================================================================
  // Okręt na pochylni stoczni: tory i kloce pod stępką, podpory burt, pomost stoczniowców.
  // Najpierw stępka i wręgi, potem smołowane poszycie, nadburcie z wysięgnikiem wioseł, taran,
  // oko na dziobie, maszt z rejką, żagiel w kolorze drużyny i wiosła.
  S.trireme = {
    name: 'Trirema',
    height: 158,
    shadow: [[0.3, 1.4, 3.4, 1.1, 56]],
    foot: [0.05, 1.42, 3.9, 1.0],
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { box, stage, Q, I, n1 } = K;
      const xs = 0.3;
      const xe = 3.64;
      const yc = 1.92;
      const W = 0.56;
      const wG = (t) => W * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * t)), 0.5);
      const zK = (t) => 14 + 22 * Math.pow(Math.max(0, 1 - t / 0.16), 2) + 3 * Math.pow(Math.max(0, (t - 0.9) / 0.1), 2);
      const zG = (t) => 54 + 12 * Math.pow(Math.max(0, 1 - t / 0.24), 2) + 7 * Math.pow(Math.max(0, (t - 0.78) / 0.22), 2);
      const H = (t, sv, side = 1) => {
        const a = (sv * Math.PI) / 2;
        return [xs + (xe - xs) * t, yc + side * wG(t) * Math.sin(a), zK(t) + (zG(t) - zK(t)) * (1 - Math.cos(a))];
      };
      const T = [];
      for (let i = 0; i <= 26; i++) T.push(i / 26);
      const strake = (s1, s2, side = 1, t1 = 0, t2 = 1) => {
        const tt = T.filter((t) => t >= t1 - 1e-9 && t <= t2 + 1e-9);
        return [...tt.map((t) => H(t, s1, side)), ...tt.slice().reverse().map((t) => H(t, s2, side))];
      };
      const curve = (pts, c, w) => `<polyline points="${K.L(pts).map(([x, y]) => `${n1(x)},${n1(y)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
      const PITCH = '#3b2c20';
      const HULL = '#8b5a2b';
      const HULLD = '#6b4421';
      const FRAME = '#a8763f';
      const OCHRE = '#8f2a1f';
      let s = '';

      // pochylnia: żwirowe łoże, dwa tory z belek, kloce pod stępką
      const bed = Q([[0.05, yc - 0.5, 0], [3.95, yc - 0.5, 0], [3.95, yc + 0.5, 0], [0.05, yc + 0.5, 0]], '#b8a688') + box(0.05, yc - 0.34, 3.9, 0.12, 4, '#7a5530') + box(0.05, yc + 0.22, 3.9, 0.12, 4, '#7a5530');
      s += stage(0.06, bed);
      // plan kadłuba wyrysowany wapnem na pochylni (obrys burt i oś stępki), dopóki nie zakryje go poszycie
      if (p < 0.46) {
        const tl = T.filter((t, i) => i % 2 === 0);
        s += chalk(K, [...tl.map((t) => [xs + (xe - xs) * t, yc - wG(t), 0.4]), ...tl.slice().reverse().map((t) => [xs + (xe - xs) * t, yc + wG(t), 0.4])], 'lime')
          + chalk(K, [[xs - 0.1, yc, 0.4], [xe + 0.12, yc, 0.4]], 'lime', false);
      }
      let blocks = '';
      for (const t of [0.22, 0.36, 0.5, 0.64, 0.78, 0.9]) {
        const x = xs + (xe - xs) * t;
        const h = zK(t) - 4;
        blocks += box(x - 0.09, yc - 0.2, 0.18, 0.4, h * 0.5, '#6b4421', 4) + box(x - 0.09, yc - 0.17, 0.18, 0.34, h * 0.5, '#7d5530', 4 + h * 0.5);
      }
      s += stage(0.08, blocks);
      // dalekie wręgi (widać je, dopóki burta nie jest obita)
      const frames = [];
      for (let i = 1; i <= 13; i++) frames.push(0.035 + (i / 14) * 0.93);
      let farRibs = '';
      for (const t of frames) {
        const pts = [];
        for (let k = 0; k <= 8; k++) pts.push(H(t, k / 8, -1));
        farRibs += curve(pts, '#7a5128', 2.4);
      }
      if (p < 0.6) s += stage(0.22, farRibs);
      // dalekie podpory burty
      let farShores = '';
      for (const t of [0.25, 0.5, 0.75]) {
        const x = xs + (xe - xs) * t;
        const top = H(t, 0.55, -1);
        farShores += timber(K, [x - 0.05, 0.62, 0], top, 3.2, '#8a6236');
      }
      s += stage(0.28, farShores);
      // za okrętem: zapas wioseł na kozłach
      if (p >= 0.3 && p < 0.9) {
        let rack = box(0.55, 0.25, 0.1, 0.4, 10, '#6b4421') + box(2.75, 0.25, 0.1, 0.4, 10, '#6b4421');
        for (let k = 0; k < 5; k++) rack += timber(K, [0.35, 0.3 + k * 0.08, 11 + (k % 2) * 2], [3.2, 0.3 + k * 0.08, 11 + (k % 2) * 2], 2, '#9a7046');
        s += rack;
      }
      // stępka, dziobnica i tylnica
      const keel = curve(T.map((t) => [xs + (xe - xs) * t, yc, zK(t) - 1]), '#5a3a1c', 5) + curve(T.map((t) => [xs + (xe - xs) * t, yc, zK(t) - 1]), '#8a5a2c', 2.2);
      const stem = curve([[xe, yc, zK(1)], [xe + 0.02, yc, 34], [xe - 0.01, yc, 52], [xe - 0.06, yc, 62], [xe - 0.13, yc, 64]], '#5a3a1c', 5.2) + curve([[xe, yc, zK(1)], [xe + 0.02, yc, 34], [xe - 0.01, yc, 52], [xe - 0.06, yc, 62]], '#8a5a2c', 2.4);
      const stern = curve([[xs, yc, zK(0)], [xs - 0.06, yc, 58], [xs - 0.03, yc, 72], [xs + 0.06, yc, 84], [xs + 0.2, yc, 90]], '#5a3a1c', 5.2) + curve([[xs, yc, zK(0)], [xs - 0.06, yc, 58], [xs - 0.03, yc, 72], [xs + 0.06, yc, 84]], '#8a5a2c', 2.4);
      s += stage(0.12, keel + stem + stern);
      // pokład (gdy burty gotowe) i daleka krawędź nadburcia
      const deckPts = [...T.map((t) => H(t, 1, 1)), ...T.slice().reverse().map((t) => H(t, 1, -1))];
      // deski pokładu biegną wzdłuż kadłuba (szpary idą za krzywizną burt), co druga ciemniejsza, przesunięte styki
      let dkAlt = '';
      let dkSeam = '';
      let dkButt = '';
      const NB = 7;
      const at = (t, v) => { const q = I(xs + (xe - xs) * t, yc + v * wG(t), zG(t)); return `${n1(q[0])},${n1(q[1])}`; };
      for (let b = 0; b < NB; b++) {
        const v0 = -1 + (2 * b) / NB;
        const v1 = -1 + (2 * (b + 1)) / NB;
        if (b > 0) dkSeam += `M${T.map((t) => at(t, v0)).join('L')}`;
        if (b % 2) dkAlt += `M${T.map((t) => at(t, v0)).join('L')}L${T.slice().reverse().map((t) => at(t, v1)).join('L')}Z`;
        for (let t = 0.08 + 0.2 * hash(b, 5); t < 0.95; t += 0.31) dkButt += `M${at(t, v0)}L${at(t, v1)}`;
      }
      const deck = Q(deckPts, '#a57a48') + `<path d="${dkAlt}" fill="rgba(46,26,8,.13)"/><path d="${dkSeam}" stroke="rgba(46,26,8,.5)" stroke-width=".8" fill="none"/><path d="${dkButt}" stroke="rgba(46,26,8,.4)" stroke-width=".7" fill="none"/>`
        + curve(T.map((t) => H(t, 1, -1)), '#5a3a1c', 1.6);
      // bliskie wręgi i listwy
      let nearRibs = '';
      for (const t of frames) {
        const pts = [];
        for (let k = 0; k <= 8; k++) pts.push(H(t, k / 8, 1));
        nearRibs += curve(pts, '#5f3c1d', 3.4) + curve(pts, FRAME, 1.8);
      }
      nearRibs += curve(T.map((t) => H(t, 1, 1)), '#6b4421', 2.6) + curve(T.map((t) => H(t, 0.5, 1)), '#6b4421', 1.6);
      // poszycie: dolne smołowane, górne drewniane z pasem ochry
      // (dno kadłuba widać z tego miejsca prawie na krawędzi, więc smoła sięga do s = 0.72)
      const lower = Q(strake(0, 0.72), PITCH) + Q(strake(0.56, 0.72), '#4a3626');
      let lowerSeams = '';
      for (const sv of [0.5, 0.6, 0.66]) lowerSeams += curve(T.map((t) => H(t, sv, 1)), '#241a12', 0.6);
      const upper = Q(strake(0.72, 1), HULL) + Q(strake(0.72, 0.79), HULLD) + Q(strake(0.9, 0.97), OCHRE);
      let upperSeams = '';
      for (const sv of [0.8, 0.86]) upperSeams += curve(T.map((t) => H(t, sv, 1)), '#5a3a1c', 0.6);
      upperSeams += curve(T.map((t) => H(t, 0.72, 1)), '#2b1e12', 2.2) + curve(T.map((t) => H(t, 0.98, 1)), '#4a2e15', 2);
      if (p < 0.36) s += stage(0.22, nearRibs);
      else if (p < 0.46) s += lower + lowerSeams + nearRibs;
      else {
        s += lower + lowerSeams + upper + upperSeams;
        s += stage(0.56, deck);
      }
      // wysięgnik wioseł (parexeiresia) z otworami, rzędy furt wioślarskich, oko na dziobie
      const ob1 = 0.16;
      const ob2 = 0.84;
      const tt = T.filter((t) => t >= ob1 && t <= ob2);
      const outer = (t, z) => [xs + (xe - xs) * t, yc + wG(t) + 0.07, z];
      const obFace = [...tt.map((t) => outer(t, zG(t) + 4)), ...tt.slice().reverse().map((t) => outer(t, zG(t) - 6))];
      const obTop = [...tt.map((t) => H(t, 1, 1)), ...tt.slice().reverse().map((t) => outer(t, zG(t) + 4))];
      let ports = '';
      for (let t = 0.2; t <= 0.81; t += 0.05) {
        for (const sv of [0.66, 0.84]) {
          const c = I(...H(t, sv, 1));
          ports += (sv < 0.7 ? `<ellipse cx="${n1(c[0])}" cy="${n1(c[1])}" rx="2.3" ry="1.7" fill="#7a6248"/>` : '') + `<ellipse cx="${n1(c[0])}" cy="${n1(c[1])}" rx="1.7" ry="1.2" fill="#1e150d"/>`;
        }
        const c = I(...outer(t, zG(t) - 1));
        ports += `<ellipse cx="${n1(c[0])}" cy="${n1(c[1])}" rx="1.6" ry="1.2" fill="#1e150d"/>`;
      }
      const eye = (() => {
        const c = I(...H(0.95, 0.78, 1));
        return `<g transform="translate(${n1(c[0])},${n1(c[1])}) rotate(26)"><path d="M-6,0 Q0,-4.2 6,0 Q0,4.2 -6,0 Z" fill="#f3e9d2" stroke="${OCHRE}" stroke-width="1"/><circle r="1.9" fill="#1d1712"/></g>`;
      })();
      s += stage(0.66, Q(obTop, '#7d5530') + Q(obFace, '#5a3a1c') + curve(tt.map((t) => outer(t, zG(t) + 4)), '#a57a48', 1.2) + ports + eye);
      // taran z brązu na dziobie i ozdoba rufy (aphlaston)
      const ram = (() => {
        const a = I(xe - 0.06, yc, 14);
        const b = I(xe + 0.3, yc, 21);
        const c = I(xe - 0.06, yc, 30);
        return A.poly([a, [b[0], b[1]], c], '#b5873a', ' stroke="#6e4c1c" stroke-width=".8"') + A.seg([a[0] + 2, a[1] - 5], [b[0] - 2, b[1] - 1], '#e0b964', 1) + A.seg([c[0] + 2, c[1] + 4], [b[0] - 2, b[1] - 1], '#7a5522', 1);
      })();
      s += stage(0.6, ram);
      const aph = curve([[xs + 0.2, yc, 90], [xs + 0.36, yc, 92], [xs + 0.46, yc, 88]], '#5a3a1c', 4) + curve([[xs + 0.06, yc, 84], [xs + 0.22, yc, 84], [xs + 0.34, yc, 80]], '#5a3a1c', 3)
        + `<circle cx="${n1(I(xs + 0.46, yc, 88)[0])}" cy="${n1(I(xs + 0.46, yc, 88)[1])}" r="2.4" fill="#c99a45"/><circle cx="${n1(I(xs + 0.34, yc, 80)[0])}" cy="${n1(I(xs + 0.34, yc, 80)[1])}" r="2" fill="#c99a45"/>`;
      s += stage(0.8, aph);
      // wiosła sterowe przy rufie
      const rudder = timber(K, [xs + 0.26, yc + wG(0.08) + 0.06, zG(0.08) + 4], [xs + 0.02, yc + wG(0.08) + 0.32, 10], 3, '#6b4421') + Q([[xs + 0.07, yc + wG(0.08) + 0.27, 22], [xs - 0.03, yc + wG(0.08) + 0.36, 8], [xs + 0.03, yc + wG(0.08) + 0.36, 6], [xs + 0.12, yc + wG(0.08) + 0.27, 20]], '#7d5530');
      s += stage(0.72, rudder);
      // maszt, rejka, olinowanie i żagiel w kolorze drużyny
      const xm = xs + (xe - xs) * 0.52;
      const mast = timber(K, [xm, yc, zG(0.52) - 2], [xm, yc, 148], 4.6, '#7d5530');
      const yard = timber(K, [xm, yc - 0.82, 138], [xm, yc + 0.82, 138], 3.4, '#6b4421');
      const stays = K.S2([xm, yc, 146], [xe - 0.06, yc, 70], '#4f3f2a', 0.8) + K.S2([xm, yc, 146], [xs + 0.2, yc, 92], '#4f3f2a', 0.8);
      s += stage(0.76, mast);
      if (p >= 0.8) s += stays + yard;
      const sail = () => {
        const top = 136;
        const bot = 90;
        const pts = [[xm, yc - 0.74, top], [xm, yc + 0.74, top], [xm, yc + 0.66, bot + 2], [xm, yc, bot - 3], [xm, yc - 0.66, bot + 2]];
        let r = Q(pts, A.shade(color, -0.08), ` stroke="${A.shade(color, -0.4)}" stroke-width=".8"`);
        for (let k = 1; k < 6; k++) {
          const yy = yc - 0.74 + (k * 1.48) / 6;
          r += Q([[xm, yy - 0.06, top], [xm, yy + 0.06, top], [xm, yy + 0.05, bot + 1], [xm, yy - 0.05, bot + 1]], A.shade(color, k % 2 ? -0.18 : 0.08), ' opacity=".5"');
          r += K.S2([xm, yy, top], [xm, yy, bot + 1], A.shade(color, 0.3), 0.5);
        }
        const c = I(xm, yc, 116);
        r += `<path d="M${n1(c[0] - 6)},${n1(c[1] + 6)} L${n1(c[0])},${n1(c[1] - 9)} L${n1(c[0] + 6)},${n1(c[1] + 6)}" fill="none" stroke="${mark(color)}" stroke-width="2.6" stroke-linejoin="round"/>`;
        return r;
      };
      // żagiel (płótno w barwie drużyny) pojawia się dopiero na gotowym maszcie — bez ducha
      if (p >= 0.86) s += sail();
      if (p >= 0.93) s += A.flag(x0 + xm, y0 + yc, 148, color, 16) + A.flag(x0 + xs + 0.2, y0 + yc, 92, color, 14);
      // bliskie podpory burty
      let shores = '';
      for (const t of [0.25, 0.5, 0.75]) {
        const x = xs + (xe - xs) * t;
        shores += timber(K, [x + 0.05, 3.2, 0], H(t, 0.55, 1), 3.6, '#9a6d3c');
      }
      s += stage(0.34, shores);
      // wiosła (gotowy okręt)
      if (p >= 0.9) {
        let oars = '';
        for (let t = 0.2; t <= 0.81; t += 0.075) {
          const a = outer(t, zG(t) - 1);
          const b = [a[0] - 0.16, a[1] + 0.86, 8];
          oars += K.S2(a, b, '#6b4a2a', 1.3) + Q([[b[0] + 0.03, b[1] - 0.16, 11], [b[0] - 0.03, b[1] + 0.02, 7], [b[0] - 0.05, b[1] + 0.06, 5], [b[0] + 0.01, b[1] - 0.12, 9]], '#8a6236');
        }
        s += oars;
      }
      // pomost stoczniowców wzdłuż bliskiej burty
      if (p >= 0.1 && p < 0.88) {
        const h = p < 0.28 ? 30 : 62;
        const poles = [0.66, 1.4, 2.14, 2.88, 3.54].map((x) => [x, 3.1, h, x, 2.94]);
        s += scaffold(K, poles, 1);
      }
      return s;
    },
  };

  // ======================================================================
  //  POSĄG — grafika i interfejs
  // ======================================================================
  // Kolosalny marmurowy hoplita na trzystopniowej krepidzie i profilowanym cokole z wieńcami.
  // Rzeźba rośnie od stóp w górę (przycięta do postępu), nad krawędzią pracy leży surowy blok marmuru.
  const FIG = {
    // płaszcz za plecami
    cloak: 'M-14,-75 Q-25,-56 -24.5,-21 L-15.5,-19 L-12,-70 Z M14,-75 Q24,-58 23,-28 L15,-26 L12,-70 Z',
    legR: 'M-11.5,-47 L-3,-47 L-3.8,-26 L-4.6,-4 L-10.8,-4 L-12.2,-26 Z',
    legL: 'M3,-47 L11.5,-47 L12.6,-26 L11.2,-4 L5,-4 L5.6,-25 Z',
    feet: 'M-13.5,-4.6 L-4,-4.6 L-2.8,0 L-14.6,0 Z M4.2,-4.6 L12.2,-4.6 L14.6,-.6 L4.2,0 Z',
    skirt: 'M-14.5,-51 L14.5,-51 L16,-37 L-16,-37 Z',
    torso: 'M-14,-50 L-15.4,-60 Q-16.6,-72 -12.4,-77 L12.4,-77 Q16.6,-72 15.4,-60 L14,-50 Z',
    neck: 'M-3.6,-76 L3.6,-76 L3.1,-81 L-3.1,-81 Z',
    helmet: 'M-7.6,-80.5 L-7.8,-90 Q-7.6,-99.5 0,-99.5 Q7.6,-99.5 7.8,-90 L7.6,-80.5 L3.6,-80.5 L3.4,-85.6 L-3.4,-85.6 L-3.6,-80.5 Z',
    face: 'M-5.2,-89.6 H5.2 V-87.2 H1.5 V-81.2 H-1.5 V-87.2 H-5.2 Z',
    crest: 'M-6,-97.6 C-8.6,-108 -1,-117.6 9.4,-115 C15.6,-113.4 17.4,-106.6 15.8,-100.8 C13.4,-106 9.6,-108.6 5,-107.6 C1.4,-106.8 -.6,-102.4 -1.4,-97.8 Z',
  };
  const FIG_K = 1.32; // skala kolosu względem rysunku

  function statueFigure(gm, color, painted) {
    const g = `fill="url(#${gm})" stroke="#9c927f" stroke-width=".7" stroke-linejoin="round"`;
    let s = `<path d="${FIG.cloak}" ${g}/>`;
    s += `<path d="M-19,-60 Q-21,-46 -20,-32 M19,-60 Q21,-46 20,-32" stroke="#b3aa98" stroke-width=".8" fill="none"/>`;
    s += `<path d="${FIG.legR}" ${g}/><path d="${FIG.legL}" ${g}/><path d="${FIG.feet}" ${g}/>`;
    s += '<path d="M-12,-26 Q-7.6,-28.4 -3.8,-26 M5.6,-25.2 Q9.2,-27.6 12.6,-26 M-11.4,-12 Q-7.6,-10 -4.2,-12 M5.4,-12 Q8.6,-10 11.8,-12" stroke="#a49a87" stroke-width=".7" fill="none"/>';
    s += `<path d="${FIG.skirt}" ${g}/>`;
    for (const x of [-10.5, -5.5, -0.5, 4.5, 9.5]) s += `<path d="M${x},-50 L${x * 1.08},-37.6" stroke="#a89e8b" stroke-width=".7"/>`;
    s += `<path d="${FIG.torso}" ${g}/>`;
    s += '<path d="M-11,-67.5 Q-5.5,-63 0,-67 Q5.5,-63 11,-67.5 M0,-66 L0,-52.5 M-7,-58.5 Q-3.5,-57 0,-58.5 Q3.5,-57 7,-58.5 M-14,-51.8 H14" stroke="#a49a87" stroke-width=".75" fill="none"/>';
    s += `<path d="${FIG.neck}" ${g}/>`;
    // prawe ramię trzyma włócznię
    s += '<path d="M-13,-73.5 L-19.4,-61.5 L-21.4,-67.5" fill="none" stroke="#9c927f" stroke-width="7.6" stroke-linecap="round" stroke-linejoin="round"/>'
      + `<path d="M-13,-73.5 L-19.4,-61.5 L-21.4,-67.5" fill="none" stroke="url(#${gm})" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<path d="${FIG.helmet}" ${g}/><path d="${FIG.face}" fill="#a39885"/>`;
    s += `<path d="${FIG.crest}" ${painted ? `fill="${color}" stroke="${shadeHex(color, -0.4)}" stroke-width=".7"` : g}/>`
      + `<path d="M-3.6,-99.5 C-4.8,-108 2,-113.6 9,-112 M-.4,-100 C-.8,-106 4,-110 10.6,-109.4" stroke="${painted ? shadeHex(color, 0.25) : '#b3aa98'}" stroke-width=".7" fill="none"/>`;
    // tarcza (aspis) na lewym ramieniu: przed ukończeniem marmur, potem malowana w kolorze drużyny
    const face = painted ? color : `url(#${gm})`;
    const rim = painted ? '#c99a45' : '#d6cebd';
    s += `<circle cx="17.5" cy="-56" r="21" fill="${rim}" stroke="#8a7a5a" stroke-width=".8"/><circle cx="17.5" cy="-56" r="17.6" fill="${face}" stroke="#9c927f" stroke-width=".6"/>`;
    s += `<path d="M10.5,-47 L17.5,-66 L24.5,-47" fill="none" stroke="${painted ? mark(color) : '#b9b09e'}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
    s += '<path d="M3.2,-63 Q5.6,-73 13,-75.2" stroke="rgba(255,255,255,.55)" stroke-width="1.2" fill="none"/>';
    // dłoń na drzewcu
    s += `<circle cx="-21.4" cy="-67.5" r="3.2" fill="url(#${gm})" stroke="#9c927f" stroke-width=".6"/>`;
    return s;
  }

  S.statue = {
    name: 'Posąg',
    height: 233,
    shadow: [[0.2, 0.2, 3.6, 3.6, 18], [1.15, 1.15, 1.7, 1.7, 52], [1.7, 1.7, 0.6, 0.6, 205]],
    foot: [0.2, 0.2, 3.6, 3.6],
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { boxM, stage, grow, onL, onR, I, n1 } = K;
      const LIME = '#cdbfa2';
      const MARB = '#dcd3c2';
      const zp = 52;
      // marmur rzeźby: wyraźny cień z lewej, blask z prawej (nie płaska biel)
      // g-antyk-budowle: ciepły marmur paryjski z głębszym cieniem (nie biel modelu 3D obok malowanych rzeczy)
      let s = `<defs><linearGradient id="gm-${id}" x1="0" x2="1">${AK ? '<stop offset="0" stop-color="#7d6a52"/><stop offset=".4" stop-color="#bfab88"/><stop offset=".78" stop-color="#e6d7b6"/><stop offset="1" stop-color="#b8a27c"/>' : '<stop offset="0" stop-color="#93887a"/><stop offset=".4" stop-color="#cfc6b5"/><stop offset=".78" stop-color="#f3eee4"/><stop offset="1" stop-color="#cbc2b0"/>'}</linearGradient></defs>`;
      // krepida: trzy stopnie, cień kontaktowy pod spodem
      s += aoFoot(K, 0.2, 0.2, 3.6, 3.6, 1.2);
      // stopień bez następnego na wierzchu pokazuje rdzeń z gruzu w obramowaniu z ciosów
      const top = (next) => (p >= next ? 'pave' : 'core');
      s += stage(0.08, boxM(0.2, 0.2, 3.6, 3.6, 6, '#bdae90', 0, 'stone', top(0.12)));
      s += stage(0.12, boxM(0.45, 0.45, 3.1, 3.1, 6, LIME, 6, 'stone', top(0.16)));
      s += stage(0.16, boxM(0.7, 0.7, 2.6, 2.6, 6, '#d6cab0', 12, 'stone', 'pave'));
      // na górnym stopniu ochrowy obrys cokołu, zanim stanie
      if (p >= 0.16 && p < 0.18) s += chalk(K, [[1.12, 1.12, 18], [2.88, 1.12, 18], [2.88, 2.88, 18], [1.12, 2.88, 18]], 'ochre');
      // rusztowanie od tyłu (litera U wokół cokołu), rośnie razem z rzeźbą
      const fS = grow(0.36, 0.9);
      if (p < 0.97 && p >= 0.2) {
        const h = clamp(zp + 14 + fS * 150, 46, 206);
        s += scaffold(K, [[0.95, 3.05, h * 0.92, 1.15, 2.85], [0.95, 1.9, h, 1.15, 1.9], [0.95, 0.95, h, 1.15, 1.15]], 1)
          + scaffold(K, [[0.95, 0.95, h, 1.15, 1.15], [1.9, 0.95, h, 1.9, 1.15], [3.05, 0.95, h * 0.92, 2.85, 1.15]], -1);
      }
      // cokół: profil dolny, trzon z płycinami, gzyms
      const fP = grow(0.18, 0.32);
      s += stage(0.18, boxM(1.12, 1.12, 1.76, 1.76, 7, '#c8bca3', 18));
      s += rising(K, 1.28, 1.28, 1.44, 1.44, zp - 6 - 25, MARB, 25, fP, 'stone', 3);
      if (p >= 0.34) {
        const u = 1.44 * 32;
        const panel = `<rect x="5" y="${-zp + 12}" width="${u - 10}" height="${zp - 6 - 25 - 12}" fill="rgba(90,70,40,.08)" stroke="rgba(255,250,236,.55)" stroke-width="1.2"/>`
          + `<ellipse cx="${u / 2}" cy="${-zp + 26}" rx="7.5" ry="6.2" fill="none" stroke="#a8803a" stroke-width="2.4" stroke-dasharray="2.2 1"/>`
          + `<path d="M${u / 2 - 3},${-zp + 32} L${u / 2 - 6},${-zp + 37} M${u / 2 + 3},${-zp + 32} L${u / 2 + 6},${-zp + 37}" stroke="#a8803a" stroke-width="1.2"/>`;
        s += onR(2.72, 2.72, panel) + onL(2.72, 1.28, panel);
      }
      s += stage(0.34, boxM(1.18, 1.18, 1.64, 1.64, 6, '#e4dccb', zp - 6));
      // rzeźba: gotowa część przycięta do wysokości, nad krawędzią pracy surowy blok marmuru
      // (na gotowym cokole leży sam blok, zanim dłuto zejdzie do stóp); żadnego ducha całej postaci w powietrzu
      const foot = I(2, 2, zp);
      const H = 118;
      const fig = statueFigure(`gm-${id}`, color, p >= 0.93);
      s += `<g transform="translate(${n1(foot[0])},${n1(foot[1])}) scale(${FIG_K})">`;
      if (fS > 0 || p >= 0.34) {
        const top = -fS * H;
        if (fS > 0) s += `<clipPath id="sc-${id}"><rect x="-40" y="${n1(top)}" width="80" height="${n1(-top + 6)}"/></clipPath><g clip-path="url(#sc-${id})">${fig}</g>`;
        if (fS < 1) {
          const w = top > -36 ? [-16, 16] : top > -78 ? [-24, 40] : [-17, 17];
          s += `<path d="M${w[0]},${n1(top + 1)} L${w[0] + 1},${n1(top - 9)} L${w[0] + 8},${n1(top - 10.5)} L${(w[0] + w[1]) / 2},${n1(top - 9)} L${w[1] - 6},${n1(top - 10.5)} L${w[1]},${n1(top - 8.5)} L${w[1]},${n1(top + 1)} Z" fill="${AK ? '#cdbb98' : '#ddd5c5'}" stroke="${AK ? '#8f7f63' : '#a89e8a'}" stroke-width=".7"/>`
            + `<path d="M${w[0] + 4},${n1(top - 5)} l3,-2 M${(w[0] + w[1]) / 2 - 3},${n1(top - 3)} l4,-2.5 M${w[1] - 8},${n1(top - 6)} l3,-1.5" stroke="#b3a996" stroke-width=".8"/>`;
        }
      }
      // włócznia z brązowym grotem (na końcu)
      if (p >= 0.9) {
        s += '<path d="M-21.4,3 V-127" stroke="#8a6b44" stroke-width="2"/><path d="M-21.4,-139 L-18.6,-129.5 L-21.4,-126 L-24.2,-129.5 Z" fill="#c99a45" stroke="#7a5a22" stroke-width=".6"/><path d="M-21.4,3 V-2" stroke="#c99a45" stroke-width="2.6"/>';
      }
      s += '</g>';
      // znicze na stopniach i sztandary drużyny w narożnikach krepidy
      if (p >= 0.93) {
        s += A.brazier(x0 + 3.1, y0 + 0.92, 18) + A.brazier(x0 + 0.92, y0 + 3.1, 18);
        s += A.standard(x0 + 3.55, y0 + 0.45, 12, color, 56) + A.standard(x0 + 0.45, y0 + 3.55, 12, color, 56);
      }
      return s;
    },
  };

  // Kolumna dorycka: trzon z entazą i kanelurami, echinus i abakus; gradient światła z prawej.
  function doric(K, gx, gy, z, h, r, grad) {
    const [x, y] = K.I(gx, gy, z);
    const n1 = K.n1;
    const rb = r * 45;
    const rt = rb * 0.8;
    const hc = Math.max(3.5, h * 0.075);
    const yt = y - h;
    const yc = yt + hc;
    let s = `<ellipse cx="${n1(x + 1)}" cy="${n1(y)}" rx="${n1(rb * 1.1)}" ry="${n1(rb * 0.5)}" fill="rgba(60,45,25,.22)"/>`;
    s += `<path d="M${n1(x - rb)},${n1(y)} L${n1(x - rt)},${n1(yc)} L${n1(x + rt)},${n1(yc)} L${n1(x + rb)},${n1(y)} Z" fill="url(#${grad})"/>`;
    if (rb > 3) for (const k of [-0.45, 0.05, 0.5]) s += `<path d="M${n1(x + rb * k)},${n1(y - 1)} L${n1(x + rt * k)},${n1(yc + 1)}" stroke="rgba(110,95,70,.3)" stroke-width=".6"/>`;
    s += `<path d="M${n1(x - rt)},${n1(yc)} Q${n1(x - rb * 1.3)},${n1(yc - hc * 0.3)} ${n1(x - rb * 1.32)},${n1(yt + hc * 0.36)} L${n1(x + rb * 1.32)},${n1(yt + hc * 0.36)} Q${n1(x + rb * 1.3)},${n1(yc - hc * 0.3)} ${n1(x + rt)},${n1(yc)} Z" fill="url(#${grad})"/>`;
    s += `<rect x="${n1(x - rb * 1.42)}" y="${n1(yt)}" width="${n1(rb * 2.84)}" height="${n1(hc * 0.38)}" fill="#efe9dc" stroke="rgba(110,95,70,.35)" stroke-width=".4"/>`;
    return s;
  }
  // Gradient trzonu: wyraźny cień z lewej (marmur nie może być płasko biały), blask z prawej.
  const colGrad = (gid) => `<linearGradient id="${gid}" x1="0" x2="1"><stop offset="0" stop-color="#8c806a"/><stop offset=".3" stop-color="#c4b8a0"/><stop offset=".7" stop-color="#efe8da"/><stop offset="1" stop-color="#cdc1aa"/></linearGradient>`;
  // Ten sam trzon w głębokim cieniu (kolumny wewnątrz hali pod dachem).
  const colGradD = (gid) => `<linearGradient id="${gid}" x1="0" x2="1"><stop offset="0" stop-color="#5e5446"/><stop offset=".45" stop-color="#857a67"/><stop offset=".8" stop-color="#a39782"/><stop offset="1" stop-color="#8a7f6c"/></linearGradient>`;

  // Bęben leżący na boku na stylobacie (czeka na podniesienie): walec o promieniu R pól i długości len pól,
  // oś wzdłuż x albo y. Bok jaśniejszy u góry, widoczne czoło: przy osi x w słońcu (z prawej), przy osi y w cieniu.
  function lyingDrum(K, gx, gy, z, R, len, alongX) {
    const n1 = K.n1;
    const r = R * 45;
    const h = len / 2;
    const c0 = K.I(gx - (alongX ? h : 0), gy - (alongX ? 0 : h), z + r);
    const c1 = K.I(gx + (alongX ? h : 0), gy + (alongX ? 0 : h), z + r);
    // przekrój: okrąg w płaszczyźnie prostopadłej do osi (średnice sprzężone: poziomo w rzucie i pionowo)
    const e1 = alongX ? [-32 * R, 16 * R] : [32 * R, 16 * R];
    const ring = (c) => {
      const a = [];
      for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; a.push([c[0] + e1[0] * Math.cos(t), c[1] + e1[1] * Math.cos(t) - r * Math.sin(t)]); }
      return a;
    };
    const r0 = ring(c0);
    const r1 = ring(c1);
    // sylwetka boku: skrajne punkty przekroju w poprzek osi na ekranie
    const ux = c1[0] - c0[0];
    const uy = c1[1] - c0[1];
    const ul = Math.hypot(ux, uy) || 1;
    const off = (q) => ((q[0] - c0[0]) * -uy + (q[1] - c0[1]) * ux) / ul;
    let lo = 0;
    let hi = 0;
    r0.forEach((q, i) => { if (off(q) < off(r0[lo])) lo = i; if (off(q) > off(r0[hi])) hi = i; });
    const pt = (q) => `${n1(q[0])},${n1(q[1])}`;
    const top = r0[lo][1] < r0[hi][1] ? lo : hi;
    const bot = top === lo ? hi : lo;
    const g0 = K.I(gx, gy, z);
    return `<ellipse cx="${n1(g0[0] - 1.5)}" cy="${n1(g0[1] + 0.8)}" rx="${n1(ul / 2 + r * 1.1)}" ry="${n1(r * 0.6)}" fill="rgba(50,36,18,.24)"/>`
      + `<path d="M${pt(r0[bot])}L${pt(r1[bot])}L${pt(r1[top])}L${pt(r0[top])}Z" fill="#cbbfa7"/>`
      + `<path d="M${pt(r0[top])}L${pt(r1[top])}" stroke="#efe8da" stroke-width="1.2"/>`
      + `<path d="M${r1.map(pt).join('L')}Z" fill="${alongX ? '#e9e1d0' : '#b3a68c'}" stroke="rgba(110,92,64,.45)" stroke-width=".5"/>`;
  }

  // Kolumna w budowie: na stylobacie ochrowy znak jej miejsca, potem bębny do bieżącej wysokości (z fugami).
  // Nic nie zapowiada następnego bębna w powietrzu; lie = [dx, dy, wzdłuż x] kładzie go obok kolumny
  // na stylobacie, jakby czekał na podniesienie. Gotowa — pełny porządek dorycki.
  function drumColumn(K, gx, gy, zs, HC, R, gid, fC, n = 5, lie = null) {
    if (fC >= 1) return doric(K, gx, gy, zs, HC, R, gid);
    const n1 = K.n1;
    const [x, y] = K.I(gx, gy, zs);
    const rb = R * 45;
    const drums = Math.floor(n * fC + 1e-9);
    const hb = (HC * drums) / n;
    const hd = HC / n;
    let c = drums === 0 ? colMark(K, gx, gy, zs, R) : '';
    if (hb > 0) {
      c += `<ellipse cx="${n1(x + 1)}" cy="${n1(y)}" rx="${n1(rb * 1.15)}" ry="${n1(rb * 0.52)}" fill="rgba(50,36,18,.26)"/><rect x="${n1(x - rb)}" y="${n1(y - hb)}" width="${n1(rb * 2)}" height="${n1(hb)}" fill="url(#${gid})"/>`;
      for (let k = 1; k <= drums; k++) c += `<line x1="${n1(x - rb)}" y1="${n1(y - (HC * k) / n + 0.6)}" x2="${n1(x + rb)}" y2="${n1(y - (HC * k) / n + 0.6)}" stroke="rgba(95,80,58,.5)" stroke-width=".8"/>`;
      c += `<ellipse cx="${n1(x)}" cy="${n1(y - hb)}" rx="${n1(rb)}" ry="${n1(rb * 0.45)}" fill="#efe7d6" stroke="rgba(120,100,70,.4)" stroke-width=".4"/>`;
    }
    if (lie) c += lyingDrum(K, gx + lie[0], gy + lie[1], zs, R, hd / 45, lie[2]);
    return c;
  }

  // Smukła kolumna jońska (wnętrze hali): trzon, kapitel z wolutami, abakus.
  function ionic(K, gx, gy, z, h, r, grad) {
    const [x, y] = K.I(gx, gy, z);
    const n1 = K.n1;
    const rb = r * 45;
    const rt = rb * 0.86;
    const yt = y - h;
    return `<ellipse cx="${n1(x + 1)}" cy="${n1(y)}" rx="${n1(rb * 1.3)}" ry="${n1(rb * 0.55)}" fill="rgba(30,20,8,.3)"/>`
      + `<rect x="${n1(x - rb * 1.25)}" y="${n1(y - 2)}" width="${n1(rb * 2.5)}" height="2" fill="#7d725f"/>`
      + `<path d="M${n1(x - rb)},${n1(y - 2)} L${n1(x - rt)},${n1(yt + 4)} L${n1(x + rt)},${n1(yt + 4)} L${n1(x + rb)},${n1(y - 2)} Z" fill="url(#${grad})"/>`
      + `<rect x="${n1(x - rb * 1.7)}" y="${n1(yt + 1.6)}" width="${n1(rb * 3.4)}" height="2.6" fill="#8f846f"/>`
      + `<circle cx="${n1(x - rb * 1.55)}" cy="${n1(yt + 4)}" r="1.5" fill="#7a6f5c"/><circle cx="${n1(x + rb * 1.55)}" cy="${n1(yt + 4)}" r="1.5" fill="#9a8f7a"/>`
      + `<rect x="${n1(x - rb * 1.5)}" y="${n1(yt)}" width="${n1(rb * 3)}" height="1.6" fill="#a39883"/>`;
  }
  // Odcień ściany według jej normalnej (nx, ny): prawa ściana −0.09, lewa −0.26.
  const faceShade = (nx, ny) => -0.26 + 0.17 * clamp((nx - ny + 1) / 2, 0, 1);

  // Faktura łąki na stoku wzgórza teatru: gęste źdźbła w dwóch tonach i ciemniejsze kępy, jak łąka na mapie.
  // Kafel 34×22 px z nieregularnym rozkładem (powtórzeń nie widać); tylko statyczne kształty, bez filtrów.
  const GRASS_TILE = (() => {
    let dk = '';
    let lt = '';
    let cl = '';
    for (let i = 0; i < 56; i++) {
      const x = f1(1 + hash(i, 1.3) * 32);
      const y = f1(4.5 + hash(i, 2.7) * 17.5);
      const h = f1(2.2 + hash(i, 4.1) * 3.6);
      const l = f1((hash(i, 5.9) - 0.5) * 1.8);
      if (i % 3) dk += `M${x},${y}l${l},${-h}`;
      else lt += `M${x},${y}l${l},${-h}`;
    }
    for (let i = 0; i < 5; i++) cl += `<ellipse cx="${f1(4 + hash(i, 7.7) * 26)}" cy="${f1(3 + hash(i, 8.3) * 16)}" rx="${f1(2.6 + hash(i, 9.1) * 3.4)}" ry="${f1(1.4 + hash(i, 9.9) * 1.4)}" fill="rgba(36,36,18,.2)"/>`;
    return `${cl}<path d="${dk}" stroke="rgba(42,40,20,.55)" stroke-width="1" stroke-linecap="round" fill="none"/>`
      + `<path d="${lt}" stroke="rgba(200,188,128,.45)" stroke-width=".9" stroke-linecap="round" fill="none"/>`;
  })();

  // ======================================================================
  //  TEATR — treści: posty, artykuły, teksty
  // ======================================================================
  // Widownia (theatron) z dziewięcioma rzędami ławek otwarta w prawo, schody promieniste,
  // orchestra z ołtarzem, po prawej długa skene z portykiem doryckim i dachem z dachówki, bramy parodosów.
  // Budowa widowni: najpierw nasyp z ziemi rośnie od orchestry w górę (tarasy z ubitej ziemi), z zewnątrz
  // opada stokiem szerszym u stopy, a jego końce to osypiska świeżej ziemi (żadnej pionowej ściany).
  // Ławy z kamienia kładzie się później, od dolnego rzędu (bieżący rząd częściowo), ściany końcowe z ciosów
  // (analemmata) stają na gotowej widowni. Zewnętrzny stok porasta łąka od stopy w górę — malowana jak teren:
  // faktura źdźbeł, cień według nachylenia (światło z prawej u góry), postrzępiony skraj w trawie i krzaki makii.
  S.theater = {
    name: 'Teatr',
    height: 132,
    shadow: [[0.1, 0.3, 2.6, 3.4, 78], [3.2, 0.6, 0.8, 2.8, 66]],
    foot: [0.1, 0.25, 3.8, 3.5],
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { box, boxM, stage, grow, onR, gY, I, n1 } = K;
      const cx = 1.84;
      const cy = 2.0;
      const R0 = 0.78;
      const N = 9;
      const DR = 0.11;
      const zT = (k) => 4 + (k + 1) * 7.5;
      const a1 = (80 * Math.PI) / 180;
      const a2 = (280 * Math.PI) / 180;
      const SEG = 20;
      const P = (r, a, h) => [cx + r * Math.cos(a), cy + r * Math.sin(a), h];
      const L = (pts) => pts.map((q) => I(...q));
      const STONE = '#cdbea0'; // wapień widowni: ciepły, nie płasko biały
      const TREAD = '#d9cbb0';
      // rzędy jeszcze bez ław: tarasy z ubitej ziemi (na nie kładzie się kamień od dołu)
      const EARTH = '#9c8160';
      const EARTH_T = '#a99070';
      const LOOSE = '#a58a66'; // świeżo usypana ziemia (najwyższy taras, osypiska końców)
      const MEADOW = '#7a774e'; // płowa łąka jak teren mapy
      const stairs = [110, 145, 180, 215, 250].map((d) => (d * Math.PI) / 180);
      // nE — tarasy z ziemi (od orchestry w górę), built — rzędy z ławami z kamienia, lay — ułożone wycinki
      // bieżącego rzędu; done — kamień na całej widowni (dopiero wtedy ściany końcowe z ciosów i parapet)
      const nE = p >= 0.1 ? Math.max(1, Math.floor(N * grow(0.08, 0.6) + 1e-9)) : 0;
      const gs = N * grow(0.36, 0.8);
      const built = Math.min(nE, Math.floor(gs + 1e-9));
      const lay = built < nE ? Math.round((gs - built) * SEG) : 0;
      const done = built >= N;
      // korona nasypu (na gotowej widowni za parapetem) i jej wysokość
      const rT = R0 + nE * DR + (done ? 0.06 : 0);
      const zE = nE ? zT(nE - 1) : 0;
      // Cień ściany według kierunku (dx, dy) i nachylenia phi: płaski grunt 0, pionowa ściana jak faceShade.
      const lit = (dx, dy, phi) => Math.sin(phi) * faceShade(dx, dy);
      // Czy powierzchnia o normalnej (sinφ·d, cosφ) patrzy na widza (rzut 2:1, widz ok. 26,6° nad horyzontem).
      const seen = (dx, dy, phi) => 0.632 * Math.sin(phi) * (dx + dy) + 0.447 * Math.cos(phi) > 0.01;
      let s = `<defs>${colGrad(`gt-${id}`)}<pattern id="gh-${id}" patternUnits="userSpaceOnUse" width="34" height="22">${GRASS_TILE}</pattern>`
        + `<linearGradient id="gl-${id}" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4cf" stop-opacity=".2"/><stop offset=".45" stop-color="#fff4cf" stop-opacity="0"/><stop offset="1" stop-color="#1c1806" stop-opacity=".24"/></linearGradient></defs>`;

      // orchestra: ubita posadzka, krawężnik, ołtarz (thymele)
      const ring = (r, h) => { const a = []; for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; a.push(I(cx + r * Math.cos(t), cy + r * Math.sin(t), h)); } return a; };
      const orch = A.poly(ring(R0 - 0.04, 0), '#bba67f') + A.poly(ring(R0 - 0.1, 2), '#d4c39c', ' stroke="#b29d76" stroke-width="1"') + A.poly(ring(0.4, 2.2), 'none', ' stroke="rgba(120,100,70,.25)" stroke-width=".8"');
      s += stage(0.08, orch);

      // wzgórze z cyprysem i oliwką za widownią
      if (p >= 0.1) s += A.cypress(x0 + 0.28, y0 + 0.42, 1.05) + A.olive(x0 + 0.92, y0 + 0.16, 0.9) + A.bush(x0 + 0.2, y0 + 1.2, 1);

      // ---------- zewnętrzny stok nasypu: od korony (rT, zE) do stopy, profil wklęsły (u stopy łagodniejszy) ----------
      // Stopa sięga tylko do granic placu (z tyłu −0.1, z przodu y 4.25 — przed nią stoją robotnicy).
      const runOf = (a) => {
        const c = Math.cos(a);
        const sn = Math.sin(a);
        let lim = 9;
        if (c < -1e-6) lim = Math.min(lim, (cx + 0.1) / -c);
        if (sn < -1e-6) lim = Math.min(lim, (cy + 0.1) / -sn);
        if (sn > 1e-6) lim = Math.min(lim, (4.25 - cy) / sn);
        return clamp(Math.min(zE / 34, 0.9, lim - rT - 0.04), 0.1, 0.9);
      };
      const EXP = 1.6;
      const zAt = (t, e = EXP) => zE * Math.pow(Math.max(0, 1 - t), e);
      const bankPt = (a, t) => P(rT + runOf(a) * t, a, zAt(t));
      const TB = [0, 0.2, 0.46, 1];
      const NB = 24;
      const angs = [];
      for (let i = 0; i <= NB; i++) angs.push(a1 + ((a2 - a1) * i) / NB);
      const FRONT = (155 * Math.PI) / 180; // do tego kąta stok leży przed widownią (rysowany po niej)
      // łąka porasta stok od stopy w górę dopiero, gdy nasyp okrzepnie (od ok. 0.4), na gotowym teatrze cały;
      // wcześniej świeża ziemia z pojedynczymi kępami chwastów u stopy (plac jest rozkopany)
      const g = done ? 1 : clamp((p - 0.4) / 0.42, 0, 1);
      const tg0 = g > 0 ? 1 - Math.pow(g, 1 / EXP) : 1;
      // Kępy trawy: trzy źdźbła w dwóch tonach (zbierane do dwóch ścieżek, wypisywane przez tuftsOut).
      let tdk = '';
      let tlt = '';
      const tuft = (q, k, seed) => {
        const [sx, sy] = I(...q);
        for (let j = 0; j < 3; j++) {
          const ox = (j - 1) * 1.3 * k + (hash(seed, j) - 0.5) * 0.8;
          const h = (1.8 + hash(seed + j, 2) * 2.2) * k;
          const d = `M${n1(sx + ox * 0.6)},${n1(sy + 0.5)}l${n1(ox * 0.45)},${n1(-h)}`;
          if (j === 1) tlt += d;
          else tdk += d;
        }
      };
      const tuftsOut = () => {
        const o = tdk ? `<path d="${tdk}" stroke="#55522f" stroke-width="1" stroke-linecap="round" fill="none"/><path d="${tlt}" stroke="#a89f6c" stroke-width=".8" stroke-linecap="round" fill="none"/>` : '';
        tdk = '';
        tlt = '';
        return o;
      };
      // Łąka na płacie stoku: gen(u, t) — punkt tworzącej u w ułamku t od korony (0) do stopy (1), us — próbki u,
      // tg — górna granica łąki w każdej próbce, run — średni zasięg stoku, dir — kierunek, w który patrzy płat.
      // Pasy cieniowane według nachylenia (światło z prawej u góry), faktura źdźbeł i gradient światła na całości,
      // kępy na postrzępionej granicy (w świeżej ziemi) i na stopie (miękki skraj w gruncie placu).
      const meadowOn = (gen, us, tg, run, dir) => {
        let o = '';
        for (let b = 0; b < 3; b++) {
          const t0 = TB[b];
          const t1 = TB[b + 1];
          if (tg.every((t) => t >= t1 - 1e-6)) continue;
          const phi = Math.atan2(zAt(t0) - zAt(t1), (t1 - t0) * run * 45);
          const fill = A.shade(MEADOW, 0.8 * lit(Math.cos(dir), Math.sin(dir), phi) + 0.03);
          const top = us.map((u, i) => gen(u, Math.min(t1, Math.max(t0, tg[i]))));
          const bot = us.map((u) => gen(u, t1)).reverse();
          o += A.poly(L([...top, ...bot]), fill, ` stroke="${fill}" stroke-width=".5"`);
        }
        const region = L([...us.map((u, i) => gen(u, tg[i])), ...us.map((u) => gen(u, 1)).reverse()]);
        o += A.poly(region, `url(#gh-${id})`) + A.poly(region, `url(#gl-${id})`);
        us.forEach((u, i) => {
          if (tg[i] >= 0.995) return;
          if (tg[i] > 0.02) tuft(gen(u, tg[i]), 0.85, i * 3.1 + dir);
          if (i % 2 === 0) tuft(gen(u, 1), 1, i * 5.3 + 1 + dir);
        });
        return o + tuftsOut();
      };
      let bankBack = '';
      let bankFront = '';
      if (nE) {
        for (let b = 0; b < 3; b++) {
          const t0 = TB[b];
          const t1 = TB[b + 1];
          for (let i = 0; i < NB; i++) {
            const ua = angs[i];
            const ub = angs[i + 1];
            const am = (ua + ub) / 2;
            const dx = Math.cos(am);
            const dy = Math.sin(am);
            const phi = Math.atan2(zAt(t0) - zAt(t1), (t1 - t0) * runOf(am) * 45);
            if (!seen(dx, dy, phi)) continue;
            // z tyłu bez faktury: płat poniżej linii łąki od razu w jej kolorze
            const grassy = am >= FRONT && (t0 + t1) / 2 > tg0 + 0.05;
            const fill = A.shade(grassy ? MEADOW : EARTH, lit(dx, dy, phi));
            const q = A.poly(L([bankPt(ua, t0), bankPt(ub, t0), bankPt(ub, t1), bankPt(ua, t1)]), fill, ` stroke="${fill}" stroke-width=".5"`);
            if (am < FRONT) bankFront += q;
            else bankBack += q;
          }
        }
        // łąka na widocznej części stoku i krzaki makii; przed nią same kępy chwastów u stopy
        const NF = 30;
        const fr = [];
        for (let i = 0; i <= NF; i++) fr.push(a1 + ((FRONT - a1) * i) / NF);
        const tg = fr.map((a, i) => (g >= 1 ? 0 : g <= 0 ? 1 : clamp(tg0 + (hash(i * 1.7, 4.2) - 0.5) * 0.16, 0, 0.97)));
        if (g > 0) bankFront += meadowOn(bankPt, fr, tg, runOf((a1 + FRONT) / 2), (115 * Math.PI) / 180);
        else {
          fr.forEach((a, i) => { if (hash(i, 2.2) > 0.6) tuft(bankPt(a, 0.88 + 0.12 * hash(i, 6.1)), 0.75, i * 7.7); });
          bankFront += tuftsOut();
        }
        const tgAt = (a) => tg[clamp(Math.round(((a - a1) / (FRONT - a1)) * NF), 0, NF)];
        for (const [d, t, k] of [[94, 0.66, 0.8], [109, 0.84, 1], [121, 0.52, 0.85], [133, 0.76, 1.1], [146, 0.6, 0.8]]) {
          const a = (d * Math.PI) / 180;
          if (t < tgAt(a) + 0.12 || zE < 30) continue;
          const [sx, sy] = I(...bankPt(a, t));
          bankFront += `<ellipse cx="${n1(sx - 1.5)}" cy="${n1(sy + 0.6)}" rx="${n1(5.6 * k)}" ry="${n1(1.9 * k)}" fill="rgba(30,26,10,.25)"/>`
            + `<circle cx="${n1(sx - 2.2 * k)}" cy="${n1(sy - 2.6 * k)}" r="${n1(3.2 * k)}" fill="#4a5032"/><circle cx="${n1(sx + 1.8 * k)}" cy="${n1(sy - 3.2 * k)}" r="${n1(3.6 * k)}" fill="#596040"/>`
            + `<circle cx="${n1(sx + 2.6 * k)}" cy="${n1(sy - 4.6 * k)}" r="${n1(1.8 * k)}" fill="#7a7b52"/>`;
        }
      }
      s += bankBack;

      // komórki widowni (rząd k, wycinek j) sortowane po głębokości
      const cells = [];
      for (let k = 0; k < nE; k++) {
        for (let j = 0; j < SEG; j++) {
          const b1 = a1 + ((a2 - a1) * j) / SEG;
          const b2 = a1 + ((a2 - a1) * (j + 1)) / SEG;
          const rm = R0 + (k + 0.5) * DR;
          const am = (b1 + b2) / 2;
          cells.push({ k, j, b1, b2, d: cx + rm * Math.cos(am) + cy + rm * Math.sin(am) });
        }
      }
      cells.sort((u, v) => u.d - v.d);
      for (const c of cells) {
        // kamień: rzędy poniżej bieżącego i ułożone wycinki bieżącego (od prawego końca)
        const raw = !(c.k < built || (c.k === built && c.j >= SEG - lay));
        const SC = raw ? EARTH : STONE;
        const ri = R0 + c.k * DR;
        const ro = ri + DR;
        const z = zT(c.k);
        const zp = c.k === 0 ? 2 : zT(c.k - 1);
        const am = (c.b1 + c.b2) / 2;
        let q = '';
        // ściany końcowe z ciosów (analemmata) dopiero na gotowej widowni; zewnętrzny rząd razem ze stokiem — niżej
        if (done && c.k < N - 1) {
          if (c.j === 0) q += A.poly(L([P(ri, c.b1, 0), P(ro, c.b1, 0), P(ro, c.b1, z), P(ri, c.b1, z)]), A.shade(SC, faceShade(Math.sin(c.b1), -Math.cos(c.b1))));
          if (c.j === SEG - 1) q += A.poly(L([P(ri, c.b2, 0), P(ro, c.b2, 0), P(ro, c.b2, z), P(ri, c.b2, z)]), A.shade(SC, faceShade(-Math.sin(c.b2), Math.cos(c.b2))));
        }
        // podstopnica (od strony orchestry) — widoczna, gdy patrzy w stronę widza
        if (Math.cos(am) + Math.sin(am) < 0) q += A.poly(L([P(ri, c.b1, zp), P(ri, c.b2, zp), P(ri, c.b2, z), P(ri, c.b1, z)]), A.shade(SC, faceShade(-Math.cos(am), -Math.sin(am))));
        // ławka: siedzisko i krawędź (na surowym tarasie tylko ubita ziemia z ciemniejszą krawędzią)
        if (raw) {
          q += A.poly(L([P(ri, c.b1, z), P(ri, c.b2, z), P(ro, c.b2, z), P(ro, c.b1, z)]), c.k === nE - 1 && nE < N ? LOOSE : EARTH_T);
          q += A.seg(I(...P(ri + 0.01, c.b1, z)), I(...P(ri + 0.01, c.b2, z)), 'rgba(70,50,28,.35)', 0.8);
        } else {
          q += A.poly(L([P(ri, c.b1, z), P(ri, c.b2, z), P(ro, c.b2, z), P(ro, c.b1, z)]), c.k === 4 ? '#e2d6be' : TREAD);
          q += A.seg(I(...P(ri + 0.012, c.b1, z)), I(...P(ri + 0.012, c.b2, z)), '#f4eddd', 0.9);
          // spoiny między blokami ław
          if (c.j % 2 === 0) q += A.seg(I(...P(ri, c.b1, z)), I(...P(ro, c.b1, z)), 'rgba(90,70,40,.3)', 0.7);
        }
        // schody promieniste (kerkides)
        if (p >= 0.86) for (const sa of stairs) if (sa > c.b1 && sa <= c.b2) q += A.poly(L([P(ri, sa - 0.035, z + 0.2), P(ri, sa + 0.035, z + 0.2), P(ro, sa + 0.03, z + 0.2), P(ro, sa - 0.03, z + 0.2)]), '#c6b896');
        // parapet na koronie gotowej widowni
        if (c.k === N - 1 && done) q += A.poly(L([P(ro - 0.02, c.b1, z), P(ro - 0.02, c.b2, z), P(ro + 0.06, c.b2, z), P(ro + 0.06, c.b1, z)]), '#cfc2a4') + A.poly(L([P(ro + 0.06, c.b1, z), P(ro + 0.06, c.b2, z), P(ro + 0.06, c.b2, z + 6), P(ro + 0.06, c.b1, z + 6)]), A.shade('#d9ccb0', faceShade(-Math.cos(am), -Math.sin(am)) + 0.05));
        s += q;
      }
      // stok przed widownią (łąka, makia) — po komórkach, bo leży bliżej widza
      s += bankFront;

      const ST = 55; // nachylenie osypisk końców: px wysokości na pole łuku (stopa najwyżej 0,6 rad za końcem)
      const dA = (z, r) => Math.min(0.6, z / (ST * r));
      const phiT = Math.atan2(ST, 45);
      // Narożnik nasypu między stokiem a osypiskiem końca: stożek od korony do stopy (side −1 przy a1, +1 przy a2).
      const corner = (a, side) => {
        const Cg = P(rT, a, 0);
        const Gb = P(rT + runOf(a), a, 0);
        const Gt = P(rT, a + side * dA(zE, rT), 0);
        const M = 6;
        const at = (psi, t) => {
          const c = Math.cos(psi);
          const sn = Math.sin(psi);
          const fx = (Gb[0] - Cg[0]) * c + (Gt[0] - Cg[0]) * sn;
          const fy = (Gb[1] - Cg[1]) * c + (Gt[1] - Cg[1]) * sn;
          return [Cg[0] + fx * t, Cg[1] + fy * t, zAt(t, EXP - (EXP - 1) * sn)];
        };
        let o = '';
        for (let b = 0; b < 3; b++) {
          for (let i = 0; i < M; i++) {
            const pa = (i / M) * (Math.PI / 2);
            const pb = ((i + 1) / M) * (Math.PI / 2);
            const pm = (pa + pb) / 2;
            const m0 = at(pm, TB[b]);
            const m1 = at(pm, TB[b + 1]);
            const hx = m1[0] - m0[0];
            const hy = m1[1] - m0[1];
            const hl = Math.hypot(hx, hy) || 1;
            const phi = Math.atan2(m0[2] - m1[2], hl * 45);
            if (!seen(hx / hl, hy / hl, phi)) continue;
            const fill = A.shade(LOOSE, lit(hx / hl, hy / hl, phi));
            o += A.poly(L([at(pa, TB[b]), at(pb, TB[b]), at(pb, TB[b + 1]), at(pa, TB[b + 1])]), fill, ` stroke="${fill}" stroke-width=".5"`);
          }
        }
        // łąka zachodzi na narożnik od strony stoku (przy a1) i zanika ku osypisku końca
        if (side < 0 && g > 0) {
          const us = [];
          for (let i = 0; i <= 8; i++) us.push((i / 8) * (Math.PI / 2));
          const tg = us.map((u, i) => {
            const gc = g * Math.pow(1 - u / (Math.PI / 2), 1.3);
            return gc > 0.02 ? clamp(1 - Math.pow(gc, 1 / (EXP - (EXP - 1) * Math.sin(u))) + (hash(i, 5.5) - 0.5) * 0.1, 0, 1) : 1;
          });
          o += meadowOn(at, us, tg, runOf(a), a);
        }
        return o;
      };
      // grudy i kamienie na osypisku (pasmo k, kąt końca a, kierunek side)
      const clods = (a, side) => {
        let o = '';
        for (let k = 0; k < nE; k += 2) {
          const r = R0 + (k + 0.5) * DR;
          const z = zT(k);
          for (let i = 0; i < 2; i++) {
            const t = 0.3 + 0.4 * hash(k + i * 3, a * 7);
            const [sx, sy] = I(...P(r, a + side * dA(z, r) * t, z * (1 - t)));
            o += `<ellipse cx="${n1(sx)}" cy="${n1(sy)}" rx="${n1(1.2 + hash(k, i) * 1.2)}" ry=".9" fill="${i ? '#7d6446' : '#c4b393'}"/>`;
          }
        }
        return o;
      };
      if (nE && !done) {
        // dalszy koniec (a2): stożek narożnika za osypiskiem, pasma od zewnętrznego, między nimi stopnie tarasów
        let e2 = corner(a2, 1);
        const sT2 = A.shade(LOOSE, lit(-Math.sin(a2), Math.cos(a2), phiT));
        const sR2 = A.shade(EARTH, faceShade(-Math.cos(a2), -Math.sin(a2)));
        for (let k = nE - 1; k >= 0; k--) {
          const ri = R0 + k * DR;
          const ro = ri + DR;
          const z = zT(k);
          const zl = k ? zT(k - 1) : 2;
          e2 += A.poly(L([P(ri, a2, z), P(ro, a2, z), P(ro, a2 + dA(z, ro), 0), P(ri, a2 + dA(z, ri), 0)]), sT2, ` stroke="${sT2}" stroke-width=".4"`);
          e2 += A.poly(L([P(ri, a2, zl), P(ri, a2, z), P(ri, a2 + dA(z, ri), 0), P(ri, a2 + dA(zl, ri), 0)]), sR2);
        }
        s += e2 + clods(a2, 1);
        // bliższy koniec (a1): pasma od wewnętrznego (zewnętrzne stoją bliżej widza), na końcu stożek narożnika
        const sT1 = A.shade(LOOSE, lit(Math.sin(a1), -Math.cos(a1), phiT));
        for (let k = 0; k < nE; k++) {
          const ri = R0 + k * DR;
          const ro = ri + DR;
          const z = zT(k);
          s += A.poly(L([P(ri, a1, z), P(ro, a1, z), P(ro, a1 - dA(z, ro), 0), P(ri, a1 - dA(z, ri), 0)]), sT1, ` stroke="${sT1}" stroke-width=".4"`);
        }
        s += clods(a1, -1) + corner(a1, -1);
        // paliki i sznur na koronie: wytyczony następny taras
        if (nE < N) {
          const rs = rT - 0.03;
          let st = '';
          let prev = null;
          for (const d of [96, 126, 156, 186, 216, 246, 272]) {
            const [bx, by] = I(...P(rs, (d * Math.PI) / 180, zE));
            if (prev) st += `<path d="M${n1(prev[0])},${n1(prev[1] - 7)} Q${n1((prev[0] + bx) / 2)},${n1((prev[1] + by) / 2 - 4)} ${n1(bx)},${n1(by - 7)}" fill="none" stroke="#e3d4ae" stroke-width=".7"/>`;
            st += `<path d="M${n1(bx - 0.8)},${n1(by)}V${n1(by - 9)}h1.6V${n1(by)}Z" fill="#6e4c2c"/><path d="M${n1(bx - 0.8)},${n1(by - 9)}h1.6v2.6h-1.6Z" fill="#ece3cd"/>`;
            prev = [bx, by];
          }
          s += st;
        }
      }
      if (done) {
        // ściany końcowe zewnętrznego rzędu: mur oporowy z koroną wzdłuż profilu stoku wzgórza
        const k = N - 1;
        const ri = R0 + k * DR;
        const z = zT(k);
        for (const [a, nx, ny] of [[a1, Math.sin(a1), -Math.cos(a1)], [a2, -Math.sin(a2), Math.cos(a2)]]) {
          const prof = [];
          for (let i = 6; i >= 0; i--) prof.push(bankPt(a, i / 6));
          s += A.poly(L([P(ri, a, 0), ...prof, P(rT, a, z + 6), P(ri, a, z)]), A.shade(STONE, faceShade(nx, ny)));
        }
      }
      // ołtarz z ogniem pośrodku orchestry
      s += stage(0.86, box(cx - 0.08, cy - 0.08, 0.16, 0.16, 8, '#e6dccb', 2) + (p >= 0.86 ? A.fire(I(cx, cy, 10), 0.55) : ''));
      // plan skene i portyku wapnem na ziemi, zanim staną (miejsca kolumn do postawienia stylobatu)
      if (p < 0.36) s += chalk(K, [[3.18, 0.56, 0], [3.76, 0.56, 0], [3.76, 3.44, 0], [3.18, 3.44, 0]], 'lime');
      if (p < 0.6) {
        s += chalk(K, [[3.76, 0.6, 0], [3.98, 0.6, 0], [3.98, 3.4, 0], [3.76, 3.4, 0]], 'lime');
        for (let i = 0; i < 8; i++) s += colMark(K, 3.9, 0.72 + (i * 2.56) / 7, 0, 0.08, 'lime');
      }
      // dalsza brama parodosu
      const gate = (y) => box(2.4, y - 0.06, 0.12, 0.12, 48, '#ddd2bb') + box(2.98, y - 0.06, 0.12, 0.12, 48, '#ddd2bb') + box(2.34, y - 0.09, 0.82, 0.18, 7, '#e8dfcc', 48);
      s += stage(0.82, gate(0.42));
      // skene: mur, drzwi i malowane płyciny, dach; portyk dorycki z architrawem i daszkiem
      const fK = grow(0.36, 0.6);
      const HS = 54;
      s += stage(0.34, boxM(3.18, 0.56, 0.58, 2.88, 4, '#bfb193'));
      s += rising(K, 3.2, 0.6, 0.54, 2.8, HS, '#e3d8c1', 4, fK, 'plaster', 2);
      if (fK >= 1) {
        const u = 2.8 * 32;
        let f = '';
        for (const [uc, w, h] of [[u * 0.5, 15, 40], [u * 0.22, 11, 34], [u * 0.78, 11, 34]]) {
          f += `<rect x="${uc - w / 2 - 1.6}" y="${-4 - h - 1.6}" width="${w + 3.2}" height="${h + 1.6}" fill="#c9b994"/><rect x="${uc - w / 2}" y="${-4 - h}" width="${w}" height="${h}" fill="#5a3b1c"/><line x1="${uc}" y1="${-4 - h}" x2="${uc}" y2="-4" stroke="#3d2712" stroke-width=".8"/>`;
        }
        for (const uc of [u * 0.36, u * 0.64]) f += `<rect x="${uc - 6.5}" y="-44" width="13" height="20" fill="#8f2a1f" stroke="#c99a45" stroke-width=".8"/><rect x="${uc - 4.4}" y="-41.4" width="8.8" height="14.8" fill="#3e5a72"/><path d="M${uc - 3},${-29} L${uc},${-37} L${uc + 3},${-29}" fill="none" stroke="#e6dccb" stroke-width=".8"/>`;
        f += `<rect x="0" y="${-HS - 4}" width="${u}" height="3" fill="#cdbf9f"/>`;
        s += onR(3.74, 3.4, f);
      }
      const roof = (tiles) => gY(3.14, 0.52, 0.66, 2.96, HS + 4, 13, '#a64b2a', '#e3d8c1', 0.06, tiles);
      if (p >= 0.78) s += roof(true);
      // portyk przed skene
      const ys = [];
      for (let i = 0; i < 8; i++) ys.push(0.72 + (i * 2.56) / 7);
      const stylo = boxM(3.74, 0.6, 0.24, 2.8, 4, '#d6cab0', 0, 'stone', 'pave');
      s += stage(0.6, stylo);
      const cols = ys.map((y) => doric(K, 3.9, y, 4, 42, 0.08, `gt-${id}`)).join('');
      s += stage(0.64, cols);
      const arch = box(3.72, 0.6, 0.28, 2.8, 6, '#e6dccb', 46) + A.poly(A.faceR(x0 + 4.0, y0 + 0.6, y0 + 3.4, 47, 50), '#3e5a72')
        + K.Q([[3.72, 0.6, 52], [4.04, 0.6, 52], [4.04, 3.4, 52], [3.72, 3.4, 52]], '#b4633b') + K.Q([[3.72, 0.6, 52], [4.04, 0.6, 52], [4.04, 3.4, 52], [3.72, 3.4, 52]], 'url(#tileR)');
      s += stage(0.7, arch);
      // bliższa brama parodosu
      s += stage(0.82, gate(3.56));
      // proporce drużyny nad widownią i na kalenicy skene
      if (p >= 0.93) {
        for (const d of [125, 185, 245]) {
          const a = (d * Math.PI) / 180;
          s += A.flag(x0 + cx + (R0 + N * DR + 0.02) * Math.cos(a), y0 + cy + (R0 + N * DR + 0.02) * Math.sin(a), zT(N - 1) + 6, color, 20);
        }
        // sztandar drużyny na szczytowej ścianie skene (nie zasłania drzwi)
        s += K.onL(3.4, 3.2, wallBanner(0.54 * 16, HS - 3, 32, color, 10));
      }
      // rusztowanie przed skene (widownia rośnie z nasypu, bez muru oporowego — bez rusztowania)
      if (p >= 0.32 && p < 0.97) {
        const h = clamp(4 + HS * fK + 14, 24, HS + 22);
        s += scaffold(K, [3.45, 2.6, 1.75, 0.9].map((y) => [4.16, y, h, 4.0, y]), 1);
        s += bucket(K, 4.16, 2.6, h - 2, 0.1, 0.4, 22);
      }
      return s;
    },
  };

  // ======================================================================
  //  ŚWIĄTYNIA — research, dane i raporty
  // ======================================================================
  // Dorycki periper 6×8 kolumn na trzystopniowej krepidzie ze schodami od frontu. Kolumny rosną bębnami,
  // cella z pronaosem i brązowymi drzwiami, belkowanie z tryglifami, dach z dachówki, tympanon z rzeźbami,
  // antefiksy i złocone akroteria.
  S.temple = {
    name: 'Świątynia',
    height: 158,
    shadow: [[0.12, 0.5, 3.8, 3.0, 130]],
    foot: [0.12, 0.5, 3.8, 3.0],
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { box, boxM, stage, grow, onL, onR, gX, I, n1 } = K;
      const MARB = '#e6ddcc';
      const CELLA = '#b9ad95'; // mury celli w cieniu perystazy
      const BLUE = '#3f5469';
      const RED = '#8f1a17';
      const zs = 15;
      const HC = 70;
      const zE = zs + HC;
      const yCol = [];
      for (let i = 0; i < 6; i++) yCol.push(0.9 + i * 0.44);
      const xCol = [];
      for (let i = 0; i < 8; i++) xCol.push(0.52 + (i * 3.0) / 7);
      const R = 0.085;
      const fC = grow(0.2, 0.5);
      const drums = Math.floor(5 * fC + 1e-9);
      let s = `<defs>${colGrad(`gc-${id}`)}</defs>`;

      // krepida: trzy stopnie i schody od frontu, cień kontaktowy pod spodem
      s += aoFoot(K, 0.12, 0.5, 3.8, 3.0, 1.2);
      // fundament rośnie stopniami; stopień bez następnego na wierzchu to obramowanie z ciosów i rdzeń z gruzu
      const top = (next) => (p >= next ? 'pave' : 'core');
      s += stage(0.1, boxM(0.12, 0.5, 3.8, 3.0, 5, '#c6b99c', 0, 'stone', top(0.14)));
      s += stage(0.14, boxM(0.24, 0.62, 3.56, 2.76, 5, '#d3c7ae', 5, 'stone', top(0.18)));
      s += stage(0.18, boxM(0.36, 0.74, 3.32, 2.52, 5, '#ddd2bd', 10, 'stone', 'pave'));
      s += stage(0.18, A.stairs(x0 + 3.68, y0 + 1.7, 0.3, 0.6, 5, 15, '#dcd1bd', 'x'));
      // na stylobacie ochrowy plan celli z pronaosem (kolumny znaczą się same, zanim staną bębny)
      if (p >= 0.18 && p < 0.3) {
        s += chalk(K, [[0.95, 1.2, zs], [2.75, 1.2, zs], [2.75, 2.8, zs], [0.95, 2.8, zs]], 'ochre')
          + chalk(K, [[2.75, 1.2, zs], [3.05, 1.2, zs], [3.05, 1.32, zs]], 'ochre', false) + chalk(K, [[2.75, 2.8, zs], [3.05, 2.8, zs], [3.05, 2.68, zs]], 'ochre', false);
      }
      // pod stropem perystazy posadzka leży w cieniu (gdy belkowanie już stoi)
      if (p >= 0.6) s += K.Q([[0.4, 0.78, zs], [3.64, 0.78, zs], [3.64, 3.22, zs], [0.4, 3.22, zs]], 'rgba(45,30,12,.16)');

      // kolumna w budowie: bębny do bieżącej wysokości, duch reszty, kapitel na końcu
      // kolumny (i ich znaki na stylobacie) dopiero na gotowym stylobacie
      // przy co trzeciej kolumnie (tam właśnie pracują) następny bęben leży na stylobacie, po stronie celli
      const lieOf = (gx, gy) => {
        if (hash(gx * 3.1, gy * 5.3) < 0.62) return null;
        const sx = gx < 2.07 ? 0.2 : -0.2;
        const sy = gy < 2 ? 0.2 : -0.2;
        if (Math.abs(gy - yCol[0]) < 1e-6) return [sx, 0.19, true];
        if (Math.abs(gy - yCol[5]) < 1e-6) return [sx, -0.19, true];
        return [gx < 2 ? 0.19 : -0.19, sy, false];
      };
      const column = (gx, gy) => (p >= 0.18 ? drumColumn(K, gx, gy, zs, HC, R, `gc-${id}`, fC, 5, fC < 1 ? lieOf(gx, gy) : null) : '');
      const cols = (list) => list.sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([gx, gy]) => column(gx, gy)).join('');
      const back = [];
      const front = [];
      for (const x of xCol) { back.push([x, yCol[0]]); front.push([x, yCol[5]]); }
      for (const y of yCol.slice(1, 5)) { back.push([xCol[0], y]); front.push([xCol[7], y]); }
      s += cols(back); // przed postawieniem bębnów — ochrowe znaki ich miejsc

      // cella z pronaosem: mury w cieniu perystazy, brązowe drzwi, dwie kolumny między antami
      const fW = grow(0.28, 0.56);
      s += rising(K, 0.95, 1.2, 1.8, 1.6, HC, CELLA, zs, fW, 'stone', 4);
      // Gotowa cella (aż do dachówki) ma otwarte wnętrze, nie płaskie wieko: korona murów z ciosów w świetle od prawej
      // (gradient tl), w środku głęboka nawa w cieniu (td). Mury rysowane od zc — niżej i tak nie widać. Przed
      // belkowaniem przycięte do wierzchu celli, potem do otworu w obramowaniu belkowania.
      const P = (x, y, z) => { const q = I(x, y, z); return `${n1(q[0])},${n1(q[1])}`; };
      const rect = (a, b, c, d, z) => `M${P(a, b, z)}L${P(c, b, z)}L${P(c, d, z)}L${P(a, d, z)}Z`;
      const cw = 0.18; // grubość muru celli
      const cellaTop = () => {
        const zc = zs + 3 * CH;
        const hw = zE - zc;
        let cs = boxM(0.95, 1.2, 1.8, cw, hw, CELLA, zc, 'stone') + boxM(0.95, 1.2 + cw, cw, 1.6 - 2 * cw, hw, CELLA, zc, 'stone');
        cs += A.poly(A.faceL(y0 + 1.2 + cw, x0 + 0.95 + cw, x0 + 2.75 - cw, zc, zE), `url(#td-${id})`) + A.poly(A.faceR(x0 + 0.95 + cw, y0 + 1.2 + cw, y0 + 2.8 - cw, zc, zE), `url(#td-${id})`);
        cs += boxM(2.75 - cw, 1.2 + cw, cw, 1.6 - 2 * cw, hw, CELLA, zc, 'stone') + boxM(0.95, 2.8 - cw, 1.8, cw, hw, CELLA, zc, 'stone');
        cs += `<path d="${rect(0.95, 1.2, 2.75, 2.8, zE)}${rect(0.95 + cw, 1.2 + cw, 2.75 - cw, 2.8 - cw, zE)}" fill="url(#tl-${id})" fill-rule="evenodd"/>`;
        cs += blockTop(K, 0.95, 1.2, 1.8, cw, zE, 0.3, 1) + blockTop(K, 0.95, 1.2 + cw, cw, 1.6 - 2 * cw, zE, 0.3, 2)
          + blockTop(K, 2.75 - cw, 1.2 + cw, cw, 1.6 - 2 * cw, zE, 0.3, 4) + blockTop(K, 0.95, 2.8 - cw, 1.8, cw, zE, 0.3, 6);
        return cs + `<path d="M${P(0.95, 1.2 + cw, zE)}L${P(0.95 + cw, 1.2 + cw, zE)}M${P(2.75 - cw, 1.2 + cw, zE)}L${P(2.75, 1.2 + cw, zE)}M${P(0.95, 2.8 - cw, zE)}L${P(0.95 + cw, 2.8 - cw, zE)}M${P(2.75 - cw, 2.8 - cw, zE)}L${P(2.75, 2.8 - cw, zE)}" stroke="rgba(70,48,22,.42)" stroke-width=".8" fill="none"/>`;
      };
      if (fW >= 1 && p < 0.82) {
        const gR = I(3.67, 0.75, zE + 22);
        const gL = I(0.37, 3.25, zE + 22);
        s += `<defs><linearGradient id="tl-${id}" gradientUnits="userSpaceOnUse" x1="${n1(gR[0])}" y1="${n1(gR[1])}" x2="${n1(gL[0])}" y2="${n1(gL[1])}"><stop offset="0" stop-color="#fff6e0" stop-opacity=".3"/><stop offset=".45" stop-color="#fff6e0" stop-opacity="0"/><stop offset="1" stop-color="#3c2a12" stop-opacity=".28"/></linearGradient>`
          + `<linearGradient id="td-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1106" stop-opacity=".48"/><stop offset=".5" stop-color="#1c1106" stop-opacity=".72"/><stop offset="1" stop-color="#1c1106" stop-opacity=".9"/></linearGradient>`
          + (p < 0.6 ? `<clipPath id="tc-${id}"><path d="${rect(0.95, 1.2, 2.75, 2.8, zE)}"/></clipPath></defs><g clip-path="url(#tc-${id})">${cellaTop()}</g>` : '</defs>');
      }
      s += rising(K, 2.75, 1.2, 0.3, 0.12, HC, CELLA, zs, fW, 'stone', 5) + rising(K, 2.75, 2.68, 0.3, 0.12, HC, CELLA, zs, fW, 'stone', 6);
      if (fW >= 1) {
        const u = 1.6 * 32;
        const door = `<rect x="${u / 2 - 9}" y="${-zs - 50}" width="18" height="50" fill="#e6dccb"/><rect x="${u / 2 - 7}" y="${-zs - 47}" width="14" height="47" fill="#3a2a1a"/>`
          + `<rect x="${u / 2 - 6.2}" y="${-zs - 44}" width="5.8" height="44" fill="#a87c3a"/><rect x="${u / 2 + 0.4}" y="${-zs - 44}" width="5.8" height="44" fill="#9a6f30"/>`
          + `<path d="M${u / 2 - 5.4},${-zs - 30} h4.2 M${u / 2 + 1.2},${-zs - 30} h4.2 M${u / 2 - 5.4},${-zs - 14} h4.2 M${u / 2 + 1.2},${-zs - 14} h4.2" stroke="#6e4c1c" stroke-width=".8"/>`;
        s += onR(2.75, 2.8, door);
        s += doric(K, 2.98, 1.72, zs, HC, 0.075, `gc-${id}`) + doric(K, 2.98, 2.28, zs, HC, 0.075, `gc-${id}`);
      }
      s += cols(front);

      // belkowanie: architraw, fryz z tryglifami, gzyms
      const triglyphs = () => {
        let fr = '';
        let fl = '';
        const tri = (u) => `<rect x="${u - 1.8}" y="${-zE - 18}" width="3.6" height="10" fill="${BLUE}"/><path d="M${u - 0.6},${-zE - 18} v10 M${u + 0.6},${-zE - 18} v10" stroke="#2c3b4a" stroke-width=".4"/><rect x="${u - 1.8}" y="${-zE - 8.4}" width="3.6" height=".9" fill="#2c3b4a"/>`;
        for (let u = 3; u <= 2.4 * 32 - 2; u += 7.04) fr += tri(u);
        for (let u = 3.2; u <= 3.2 * 32 - 2; u += 6.86) fl += tri(u);
        const taen = (len) => `<rect x="0" y="${-zE - 8.6}" width="${len}" height="1" fill="${RED}"/>`;
        return onR(3.62, 3.2, fr + taen(2.4 * 32)) + onL(3.2, 0.42, fl + taen(3.2 * 32));
      };
      // kapinos gzymsu: wąski cień pod okapem na obu licach
      const drip = A.poly(A.faceL(y0 + 3.25, x0 + 0.37, x0 + 3.67, zE + 17.4, zE + 18), 'rgba(60,45,25,.35)') + A.poly(A.faceR(x0 + 3.67, y0 + 0.75, y0 + 3.25, zE + 17.4, zE + 18), 'rgba(60,45,25,.3)');
      if (p >= 0.82) {
        // pod dachówką pełne bryły (ich wierzch i tak zakrywa dach)
        s += box(0.42, 0.8, 3.2, 2.4, 8, MARB, zE) + box(0.42, 0.8, 3.2, 2.4, 10, MARB, zE + 8) + triglyphs();
        s += box(0.37, 0.75, 3.3, 2.5, 4, '#f0eadf', zE + 18) + drip;
      } else if (p >= 0.6) {
        // Zanim stanie dach, belkowanie (od 0,7 z gzymsem) to obramowanie z pasów wzdłuż krawędzi wokół otwartego
        // wnętrza — nigdy jasne wieko na całym rzucie. Przez otwór widać w głębi koronę murów celli i szczeliny
        // perystazy w cieniu, a na fryz kładzione są kolejno belki stropowe z drewna. Wierzch obramowania z ciosów,
        // jaśniejszy od słońca (z prawej), ciemniejszy w lewo i przy krawędzi otworu.
        const gz = p >= 0.7; // gzyms już leży
        const zt = zE + (gz ? 22 : 18); // wierzch obramowania
        const [ox0, oy0, ox1, oy1] = gz ? [0.37, 0.75, 3.67, 3.25] : [0.42, 0.8, 3.62, 3.2];
        const [ix0, iy0, ix1, iy1] = [0.67, 1.05, 3.37, 2.95]; // otwór nad wnętrzem (lica wewnętrzne pasów)
        const sh = (zt - zE) / 40; // zasięg cienia pasów na koronie celli (cienie padają w lewo, jak shadowBox)
        // wnętrze widać tylko przez otwór: wszystko poniżej przycięte do niego, w głębi ciemno
        let w = `<path d="${rect(ix0, iy0, ix1, iy1, zt)}" fill="#2a1f14"/>`;
        // lica pasów od środka: tylne we własnym cieniu, lewe w słońcu z klinem cienia tylnego pasa; spoiny
        // architraw/fryz/gzyms i styki bloków nad osiami kolumn
        const seams = (len, us) => `<path d="M0,${-zE - 8}H${n1(len)}${gz ? `M0,${-zE - 18}H${n1(len)}` : ''}${us.map((u) => `M${n1(u)},${-zE}V${-zt}`).join('')}" stroke="rgba(40,26,10,.38)" stroke-width=".7" fill="none"/>`;
        const fB = A.faceL(y0 + iy0, x0 + ix0, x0 + ix1, zE, zt);
        const fW2 = A.faceR(x0 + ix0, y0 + iy0, y0 + iy1, zE, zt);
        w += A.poly(fB, A.shade(MARB, -0.5)) + onL(iy0, ix0, seams((ix1 - ix0) * 32, xCol.filter((x) => x > ix0 && x < ix1).map((x) => (x - ix0) * 32)));
        w += A.poly(fW2, A.shade(MARB, -0.22)) + onR(ix0, iy1, seams((iy1 - iy0) * 32, yCol.filter((y) => y > iy0 && y < iy1).map((y) => (iy1 - y) * 32)));
        w += K.Q([[ix0, iy0, zt], [ix0, iy0 + sh, zE], [ix0, iy0, zE]], 'rgba(30,18,6,.4)') + A.poly(fB, 'url(#aoV)') + A.poly(fW2, 'url(#aoV)');
        // mury celli z koroną i nawą w cieniu (jak przed belkowaniem)
        w += cellaTop();
        // cień tylnego i prawego pasa na koronie celli
        w += K.Q([[ix0, iy0, zE], [ix1, iy0, zE], [ix1, iy1, zE], [ix1 - sh, iy1, zE], [ix1 - sh, iy0 + sh, zE], [ix0, iy0 + sh, zE]], 'rgba(30,18,6,.34)');
        // belki stropowe nad osiami kolumn, kładzione kolejno od opistodomu ku pronaosowi, z cieniem na koronie
        const joists = xCol.slice(1, 1 + (gz ? 6 : Math.min(6, Math.floor(1 + 6 * grow(0.6, 0.7)))));
        for (const xa of joists) {
          const a = Math.max(ix0, xa - 0.5);
          const b = Math.min(ix1 - sh, xa - 0.28);
          if (b > a) w += K.Q([[a, iy0 + sh, zE], [b, iy0 + sh, zE], [b, iy1, zE], [a, iy1, zE]], 'rgba(30,18,6,.3)');
        }
        for (const xa of joists) w += box(xa - 0.05, iy0 - 0.1, 0.1, iy1 - iy0 + 0.2, 5, '#8b5a2b', zE + 13) + K.S2([xa + 0.04, iy0, zE + 18], [xa + 0.04, iy1, zE + 18], 'rgba(255,226,178,.5)', 0.6);
        s += `<defs><clipPath id="to-${id}"><path d="${rect(ix0, iy0, ix1, iy1, zt)}"/></clipPath></defs><g clip-path="url(#to-${id})">${w}</g>`;
        // lica zewnętrzne jak u pełnych brył (te same gradienty), ale bez wierzchu
        const sides = (x, y, ww, d, h, c, z) => {
          const fl = A.faceL(y0 + y + d, x0 + x, x0 + x + ww, z, z + h);
          const fr = A.faceR(x0 + x + ww, y0 + y, y0 + y + d, z, z + h);
          return A.poly(fl, A.shade(c, -0.26)) + A.poly(fr, A.shade(c, -0.09)) + (h >= 8 ? A.poly(fl, 'url(#aoV)') + A.poly(fr, 'url(#aoV)') + A.poly(fr, 'url(#litR)') : '');
        };
        s += sides(0.42, 0.8, 3.2, 2.4, 8, MARB, zE) + sides(0.42, 0.8, 3.2, 2.4, 10, MARB, zE + 8);
        if (p >= 0.66) s += triglyphs();
        if (gz) s += sides(0.37, 0.75, 3.3, 2.5, 4, '#f0eadf', zE + 18) + drip;
        // wierzch obramowania: pasy z ciosów (tylny i przedni na całą długość, boczne między nimi), światło od prawej,
        // cień przy krawędzi otworu, jasne krawędzie od słońca, ciemny brzeg nad wnętrzem
        const ring = `${rect(ox0, oy0, ox1, oy1, zt)}${rect(ix0, iy0, ix1, iy1, zt)}`;
        const st = gz ? 0.3 : 0.214;
        s += `<path d="${ring}" fill="${gz ? '#e6dfd0' : A.shade(MARB, 0.03)}" fill-rule="evenodd"/>`;
        s += blockTop(K, ox0, oy0, ox1 - ox0, iy0 - oy0, zt, st, 3) + blockTop(K, ox0, iy1, ox1 - ox0, oy1 - iy1, zt, st, 5)
          + blockTop(K, ox0, iy0, ix0 - ox0, iy1 - iy0, zt, st, 7) + blockTop(K, ix1, iy0, ox1 - ix1, iy1 - iy0, zt, st, 11);
        s += `<path d="M${P(ox0, iy0, zt)}L${P(ix0, iy0, zt)}M${P(ox0, iy1, zt)}L${P(ix0, iy1, zt)}M${P(ix1, iy0, zt)}L${P(ox1, iy0, zt)}M${P(ix1, iy1, zt)}L${P(ox1, iy1, zt)}" stroke="rgba(70,48,22,.42)" stroke-width=".8" fill="none"/>`;
        s += `<path d="${ring}" fill="url(#tl-${id})" fill-rule="evenodd"/>`;
        s += `<path d="${rect(ix0 - 0.06, iy0 - 0.06, ix1 + 0.06, iy1 + 0.06, zt)}${rect(ix0, iy0, ix1, iy1, zt)}" fill="rgba(52,34,14,.2)" fill-rule="evenodd"/>`;
        s += `<path d="M${P(ox0, oy1, zt)}L${P(ox1, oy1, zt)}L${P(ox1, oy0, zt)}" stroke="rgba(255,250,236,.55)" stroke-width=".8" fill="none"/>`;
        s += `<path d="M${P(ix0, iy1, zt)}L${P(ix0, iy0, zt)}L${P(ix1, iy0, zt)}" stroke="rgba(255,248,230,.35)" stroke-width=".6" fill="none"/><path d="M${P(ix0, iy1, zt)}L${P(ix1, iy1, zt)}L${P(ix1, iy0, zt)}" stroke="rgba(30,18,6,.5)" stroke-width=".7" fill="none"/>`;
      }

      // dach: najpierw krokwie, potem dachówka; tympanon z rzeźbami, antefiksy, akroteria
      const zr = zE + 22;
      const rh = 24;
      const o = 0.06;
      if (p >= 0.76 && p < 0.82) {
        let raft = '';
        for (let x = 0.4; x <= 3.66; x += 0.3) raft += K.S2([x, 0.72, zr], [x, 2.0, zr + rh], '#8b5a2b', 1.6) + K.S2([x, 3.28, zr], [x, 2.0, zr + rh], '#8b5a2b', 1.6);
        raft += K.S2([0.37, 2.0, zr + rh], [3.67, 2.0, zr + rh], '#6b4421', 2.4);
        s += raft;
      } else if (p >= 0.82) {
        s += gX(0.37, 0.75, 3.3, 2.5, zr, rh, '#b4633b', MARB, o, true);
      }
      if (p >= 0.82) {
        const X = 3.67 + o;
        const W = (2.5 + 2 * o) * 32;
        let t = `<path d="M3,-${zr + 1.5} L${W / 2},-${zr + rh - 3} L${W - 3},-${zr + 1.5} Z" fill="#5a7591"/>`;
        if (p >= 0.88) {
          const fig = (u, h, kind) => {
            const b = -zr - 2;
            if (kind === 0) return `<path d="M${u - 2.6},${b} L${u - 2},${b - h * 0.62} L${u - 3},${b - h * 0.8} L${u},${b - h * 0.86} L${u + 3},${b - h * 0.8} L${u + 2},${b - h * 0.62} L${u + 2.6},${b} Z" fill="#f1ece0"/><circle cx="${u}" cy="${b - h * 0.93}" r="${h * 0.1}" fill="#f1ece0"/>`;
            if (kind === 1) return `<path d="M${u - 3},${b} L${u - 2.2},${b - h * 0.55} L${u + 1.4},${b - h * 0.82} L${u + 2.6},${b - h * 0.5} L${u + 3},${b} Z" fill="#ece6d8"/><circle cx="${u + 1}" cy="${b - h * 0.92}" r="${h * 0.12}" fill="#ece6d8"/>`;
            return `<path d="M${u - h * 1.4},${b} Q${u - h * 0.6},${b - h * 1.1} ${u + h * 0.9},${b - h * 0.5} L${u + h * 1.2},${b} Z" fill="#e6dfcf"/><circle cx="${u - h * 1.1}" cy="${b - h * 0.65}" r="${h * 0.32}" fill="#e6dfcf"/>`;
          };
          const c = W / 2;
          const mirror = (u, f) => `<g transform="translate(${2 * u},0) scale(-1,1)">${f}</g>`;
          t += fig(c, 19, 0) + fig(c - 11, 14, 0) + fig(c + 11, 14, 0) + fig(c - 21.5, 9.5, 1) + mirror(c + 21.5, fig(c + 21.5, 9.5, 1)) + fig(c - 31, 4, 2) + mirror(c + 31, fig(c + 31, 4, 2));
        }
        t += `<path d="M0,-${zr} L${W / 2},-${zr + rh} L${W},-${zr}" fill="none" stroke="#f3eee4" stroke-width="2.2" stroke-linejoin="round"/><path d="M0,-${zr - 0.4} H${W}" stroke="#f3eee4" stroke-width="1.6"/>`;
        s += onR(X, 3.25 + o, t);
        if (p >= 0.88) {
          // antefiksy na okapie bliższej połaci
          let an = '';
          for (let u = 4; u < 3.3 * 32; u += 7.5) an += `<path d="M${u - 1.3},-${zr} Q${u - 1.6},-${zr + 3.2} ${u},-${zr + 4.2} Q${u + 1.6},-${zr + 3.2} ${u + 1.3},-${zr} Z" fill="#ece5d6" stroke="#b9ae98" stroke-width=".4"/><circle cx="${u}" cy="-${zr + 1.6}" r=".55" fill="${RED}"/>`;
          s += onL(3.25 + o, 0.37 - o, an);
          // akroteria: palmeta na szczycie i gryfy w narożnikach (złocone)
          const apex = I(X, 2.0, zr + rh);
          const pal = (x, y, k) => `<path d="M${n1(x)},${n1(y)} C${n1(x - 5 * k)},${n1(y - 3 * k)} ${n1(x - 4 * k)},${n1(y - 9 * k)} ${n1(x)},${n1(y - 11 * k)} C${n1(x + 4 * k)},${n1(y - 9 * k)} ${n1(x + 5 * k)},${n1(y - 3 * k)} ${n1(x)},${n1(y)} Z" fill="#d4a94f" stroke="#8a6125" stroke-width=".6"/>`;
          s += pal(apex[0], apex[1] + 1, 1);
          const cb = I(X, 0.75 - o, zr);
          const cc = I(X, 3.25 + o, zr);
          s += pal(cb[0], cb[1], 0.6) + pal(cc[0], cc[1], 0.6);
          const rb = I(0.37 - o, 2.0, zr + rh);
          s += pal(rb[0], rb[1] + 1, 0.8);
        }
      }
      // ozdoby: sztandary drużyny między kolumnami frontu, znicze na narożnikach krepidy
      if (p >= 0.94) {
        const u1 = (3.2 - 2.86) * 32 + 1.5;
        const u2 = (3.2 - 1.12) * 32 - 1.5;
        s += onR(3.53, 3.2, wallBanner(u1, zE - 1, 30, color, 8) + wallBanner(u2, zE - 1, 30, color, 8));
      }
      // rusztowanie wzdłuż frontu i boku, rośnie z budową
      if (p < 0.97 && p >= 0.2) {
        const hNow = p < 0.6 ? zs + (HC * Math.max(drums, fW * 5)) / 5 : p < 0.82 ? zE + 22 : zr + rh;
        const h = clamp(hNow + 12, 30, zr + rh + 6);
        s += scaffold(K, [3.48, 2.86, 1.12, 0.52].map((y) => [4.08, y, h, 3.86, y]), 2, true);
        s += bucket(K, 4.08, 2.86, h - 2, 0.3, 0.18, 30);
        s += scaffold(K, [0.3, 1.0, 1.7, 2.4, 3.1, 3.85].map((x) => [x, 3.62, h, x, 3.4]), 1, true);
      }
      return s;
    },
  };

  // ======================================================================
  //  STOA — dane i raporty
  // ======================================================================
  // Długa hala kolumnowa (jak Stoa Pstra w Atenach): dwustopniowa krepida, z tyłu pełny mur z malowanymi
  // tablicami, ściany szczytowe z antami, od frontu (prawa strona, w słońcu) rząd doryckich kolumn
  // z belkowaniem, w głębi rząd smukłych kolumn jońskich w cieniu, dach pulpitowy z dachówki opadający
  // ku kolumnadzie (bez frontonu — sylwetka niska i długa, inna niż świątynia). Przed stylobatem stele
  // z wyrytymi spisami (raporty Greków).
  S.stoa = {
    name: 'Stoa',
    height: 160,
    shadow: [[0.15, 0.15, 3.5, 3.7, 70], [0.2, 0.2, 0.9, 3.6, 106]],
    foot: [0.1, 0.1, 3.55, 3.8],
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { box, boxM, stage, grow, onL, onR, Q, I, n1, S2 } = K;
      const MARB = '#e2d8c4';
      // mury rosną z ciosów piaskowca; tynk i malatura dopiero na wykończeniu
      const plastered = p >= 0.86;
      const PLAS = plastered ? '#dccdb0' : '#cdb994';
      const WMAT = plastered ? 'plaster' : 'stone';
      const ROOF = '#a9502c';
      const BLUE = '#3f5469';
      const RED = '#8f1a17';
      const zs = 10; // posadzka (wierzch krepidy)
      const HC = 52; // kolumny frontu
      const zA = zs + HC; // spód belkowania
      const zE = zA + 15; // wierzch fryzu
      const xb = 0.16; // tylna krawędź dachu
      const zb = 111;
      const xf = 3.36; // okap
      const zf = zE + 3;
      const zRoof = (x) => zb + ((zf - zb) * (x - xb)) / (xf - xb);
      const ya = 0.2;
      const yz = 3.8;
      const XW = 3.2; // czoło ant
      const ycols = [];
      for (let k = 1; k <= 7; k++) ycols.push(0.58 + (2.84 * k) / 8);
      const yin = [0.95, 1.6, 2.4, 3.05];
      const fB = grow(0.16, 0.48);
      const fE = grow(0.2, 0.52);
      const fC = grow(0.3, 0.6);
      let s = `<defs>${colGrad(`gs-${id}`)}${colGradD(`gd-${id}`)}</defs>`;

      // krepida: dwa stopnie z posadzką, cień kontaktowy
      s += aoFoot(K, 0.1, 0.1, 3.55, 3.8, 1.2);
      s += stage(0.08, boxM(0.1, 0.1, 3.55, 3.8, 5, '#c4b697', 0, 'stone', p >= 0.12 ? 'pave' : 'core'));
      s += stage(0.12, boxM(0.2, 0.2, 3.32, 3.6, 5, '#d3c6aa', 5, 'stone', 'pave'));
      // ochrowy plan na posadzce: lico tylnego muru, ściany szczytowe i miejsca kolumn jońskich (dorycka kolumnada znaczy się sama)
      if (p >= 0.12 && p < 0.5) {
        if (p < 0.3) {
          s += chalk(K, [[0.28, 0.28, 10], [0.6, 0.28, 10], [0.6, 3.72, 10], [0.28, 3.72, 10]], 'ochre')
            + chalk(K, [[0.6, 0.28, 10], [3.2, 0.28, 10], [3.2, 0.58, 10], [0.6, 0.58, 10]], 'ochre')
            + chalk(K, [[0.6, 3.42, 10], [3.2, 3.42, 10], [3.2, 3.72, 10], [0.6, 3.72, 10]], 'ochre');
        }
        for (const y of [0.95, 1.6, 2.4, 3.05]) s += colMark(K, 1.9, y, 10, 0.06);
      }

      // tylny mur (wewnętrzne lico widać przez kolumnadę) i daleka ściana szczytowa
      const hBack = zRoof(0.6) - zs - 1;
      s += rising(K, 0.28, 0.28, 0.32, 3.44, hBack, PLAS, zs, fB, WMAT, 11);
      const HEW = 68; // ściany szczytowe do wysokości belkowania, wyżej trójkąt pod połacią
      const rake = (Y) => {
        const z0 = zs + HEW;
        return A.poly([I(0.6, Y, z0), I(XW, Y, z0), I(XW, Y, zRoof(XW) - 1), I(0.6, Y, zRoof(0.6) - 1)], A.shade(PLAS, -0.24))
          + A.poly([I(0.6, Y, z0), I(XW, Y, z0), I(XW, Y, zRoof(XW) - 1), I(0.6, Y, zRoof(0.6) - 1)], `url(#${WMAT}L)`);
      };
      s += rising(K, 0.6, 0.28, XW - 0.6, 0.3, HEW, PLAS, zs, fE, WMAT, 12);
      s += stage(0.52, rake(0.58));

      // wnętrze hali w głębokim cieniu dachu: tylne lico, daleka ściana i posadzka (przez kolumnadę widać głównie posadzkę)
      if (fB > 0.3) {
        const zT = zs + hBack * fB;
        s += K.Q([[0.6, 0.58, zs], [0.6, 3.42, zs], [0.6, 3.42, zT], [0.6, 0.58, zT]], `rgba(32,20,8,${p >= 0.8 ? 0.45 : 0.16})`);
      }
      if (p >= 0.62) {
        const dk = p >= 0.8 ? 1 : 0.5;
        s += K.Q([[0.6, 0.58, zs], [3.02, 0.58, zs], [3.02, 3.42, zs], [0.6, 3.42, zs]], `rgba(32,20,8,${0.36 * dk})`)
          + K.Q([[0.6, 0.58, zs], [2.3, 0.58, zs], [2.3, 3.42, zs], [0.6, 3.42, zs]], `rgba(32,20,8,${0.2 * dk})`)
          + K.Q([[0.6, 0.58, zs], [XW, 0.58, zs], [XW, 0.58, zA], [0.6, 0.58, zA]], `rgba(32,20,8,${0.4 * dk})`);
      }
      const inner = yin.map((y) => ionic(K, 1.9, y, zs, zRoof(1.9) - zs - 2, 0.06, `gd-${id}`)).join('');
      s += stage(0.5, inner);

      // bliska ściana szczytowa (lewe lico w cieniu) z antą od frontu
      s += rising(K, 0.6, 3.42, XW - 0.6, 0.3, HEW, PLAS, zs, fE, WMAT, 13);
      s += stage(0.52, rake(3.72));
      if (fE >= 1) {
        // cokół z ortostatów i gzyms pasowy na licu szczytu
        const len = (XW - 0.6) * 32;
        let f = `<rect x="0" y="${-zs - 16}" width="${len}" height="16" fill="rgba(120,100,70,.18)"/><rect x="0" y="${-zs - 17}" width="${len}" height="1.4" fill="rgba(255,248,230,.35)"/>`;
        for (let u = 14; u < len; u += 14) f += `<rect x="${u}" y="${-zs - 16}" width=".8" height="16" fill="rgba(70,50,25,.25)"/>`;
        f += `<rect x="0" y="${-zs - HEW + 1}" width="${len}" height="2.4" fill="rgba(255,248,230,.3)"/><rect x="0" y="${-zs - HEW + 3.4}" width="${len}" height="1" fill="rgba(60,40,18,.25)"/>`;
        // malowany fryz z meandrem pod gzymsem i boczne wejście z drewnianymi wrotami
        if (p >= 0.86) {
          let mz = '';
          for (let u = 2; u < len - 4; u += 6) mz += `M${u},${-zs - HEW + 9.5} v-3.6 h3.6 v2 h-1.6`;
          f += `<rect x="0" y="${-zs - HEW + 4.4}" width="${len}" height="6.4" fill="#8f2a1f"/><path d="${mz}" fill="none" stroke="#efe2c4" stroke-width=".7"/>`;
        }
        const du = len * 0.7;
        f += `<rect x="${du - 9}" y="${-zs - 42}" width="18" height="42" fill="#d9ccb0"/><rect x="${du - 7}" y="${-zs - 39}" width="14" height="39" fill="#2e2014"/>`;
        if (p >= 0.88) f += `<rect x="${du - 6.2}" y="${-zs - 37}" width="5.8" height="37" fill="#7a5530"/><rect x="${du + 0.4}" y="${-zs - 37}" width="5.8" height="37" fill="#6b4421"/><circle cx="${du - 1.6}" cy="${-zs - 18}" r=".9" fill="#c99a45"/><circle cx="${du + 1.6}" cy="${-zs - 18}" r=".9" fill="#c99a45"/>`;
        if (p >= 0.92) f += wallBanner(len * 0.3, zs + 56, 34, color, 10);
        s += onL(3.72, 0.6, f);
      }

      // kolumnada frontu: bębny rosną, potem pełne kolumny doryckie
      if (p >= 0.12) s += ycols.map((y) => drumColumn(K, 3.08, y, zs, HC, 0.075, `gs-${id}`, fC)).join('');

      // belkowanie: architraw, fryz z tryglifami i metopami, gzyms
      const ent = (full) => {
        let e = boxM(2.96, 0.28, 0.34, 3.44, 6, MARB, zA, 'stone') + box(2.96, 0.28, 0.34, 3.44, 9, MARB, zA + 6);
        if (full) {
          let fr = '';
          for (let u = 3; u <= 3.44 * 32 - 3; u += 7.3) {
            fr += `<rect x="${n1(u - 1.8)}" y="${-zA - 15}" width="3.6" height="9" fill="${BLUE}"/><path d="M${n1(u - 0.6)},${-zA - 15} v9 M${n1(u + 0.6)},${-zA - 15} v9" stroke="#2c3b4a" stroke-width=".4"/>`;
          }
          fr += `<rect x="0" y="${-zA - 6.6}" width="${3.44 * 32}" height="1" fill="${RED}"/>`;
          e += onR(3.3, 3.72, fr);
        }
        return e + box(2.92, 0.24, 0.42, 3.52, 3, '#ece4d4', zE) + A.poly(A.faceR(x0 + 3.34, y0 + 0.24, y0 + 3.76, zE - 0.6, zE), 'rgba(60,45,25,.3)');
      };
      if (p >= 0.62) s += ent(p >= 0.68);

      // dach pulpitowy: najpierw krokwie i płatwie, potem dachówka; czoło okapu i krawędź szczytu
      const roof = (tiles) => {
        const P = [I(xb, ya, zb), I(xb, yz, zb), I(xf, yz, zf), I(xf, ya, zf)];
        let r = A.poly(P, A.shade(ROOF, -0.05));
        if (tiles) r += A.poly(P, 'url(#tileR)');
        r += A.poly(P, 'url(#roofV)');
        // krawędź połaci od strony szczytu (lewe lico, w cieniu) i czoło okapu (prawe lico)
        r += Q([[xb, yz, zb], [xf, yz, zf], [xf, yz, zf - 4], [xb, yz, zb - 4]], A.shade(ROOF, -0.38));
        r += Q([[xf, ya, zf], [xf, yz, zf], [xf, yz, zf - 3], [xf, ya, zf - 3]], A.shade(ROOF, -0.12));
        r += S2([xb, ya, zb + 0.5], [xb, yz, zb + 0.5], A.shade(ROOF, -0.4), 2.6) + S2([xb + 0.04, ya, zb], [xb + 0.04, yz, zb], A.shade(ROOF, 0.2), 0.8);
        return r;
      };
      if (p >= 0.72 && p < 0.8) {
        let raft = '';
        for (let y = 0.3; y <= 3.72; y += 0.3) raft += S2([0.44, y, zRoof(0.44)], [3.3, y, zRoof(3.3)], '#7d5530', 1.7);
        for (const x of [0.9, 1.9, 2.8]) raft += S2([x, 0.24, zRoof(x) + 1.5], [x, 3.76, zRoof(x) + 1.5], '#5f3c1d', 2.2);
        s += raft;
      } else if (p >= 0.8) {
        s += roof(true);
      }
      if (p >= 0.88) {
        // antefiksy na okapie i palmety na narożach
        let an = '';
        for (let u = 3.5; u < 3.6 * 32; u += 7.6) an += `<path d="M${n1(u - 1.3)},${-zf} Q${n1(u - 1.6)},${-zf - 3.2} ${n1(u)},${-zf - 4.2} Q${n1(u + 1.6)},${-zf - 3.2} ${n1(u + 1.3)},${-zf} Z" fill="#ece5d6" stroke="#b9ae98" stroke-width=".4"/>`;
        s += onR(xf, yz, an);
        const pal = (x, y, k) => `<path d="M${n1(x)},${n1(y)} C${n1(x - 5 * k)},${n1(y - 3 * k)} ${n1(x - 4 * k)},${n1(y - 9 * k)} ${n1(x)},${n1(y - 11 * k)} C${n1(x + 4 * k)},${n1(y - 9 * k)} ${n1(x + 5 * k)},${n1(y - 3 * k)} ${n1(x)},${n1(y)} Z" fill="#d4a94f" stroke="#8a6125" stroke-width=".6"/>`;
        const c1 = I(xf, yz, zf);
        const c2 = I(xb, yz, zb);
        s += pal(c1[0], c1[1], 0.7) + pal(c2[0], c2[1], 0.7);
      }
      // stele z wyrytymi spisami przed stylobatem (gotowa stoa) i proporce drużyny na narożach dachu
      if (p >= 0.9) {
        // stela na stylobacie, przed kolumnadą: wyryte wiersze spisu na licu w słońcu
        const stele = (x, y) => {
          let r = A.shadow(I(x + 0.06, y + 0.11, zs), 8, 3) + boxM(x, y, 0.12, 0.22, 24, '#ddd3bf', zs, 'stone');
          let lines = '';
          for (let z = zs + 6; z <= zs + 19; z += 2.6) lines += `<rect x="1.6" y="${-z}" width="${(0.22 * 32 - 3.2).toFixed(1)}" height=".7" fill="rgba(70,52,30,.55)"/>`;
          r += onR(x + 0.12, y + 0.22, lines) + K.Q([[x - 0.02, y - 0.02, zs + 24], [x + 0.14, y - 0.02, zs + 24], [x + 0.14, y + 0.24, zs + 24], [x - 0.02, y + 0.24, zs + 24]], '#efe8da');
          return r;
        };
        s += stele(3.36, 0.66) + stele(3.36, 3.12);
      }
      if (p >= 0.93) s += A.flag(x0 + xf - 0.02, y0 + ya + 0.04, zf, color, 22) + A.flag(x0 + xf - 0.02, y0 + yz - 0.04, zf, color, 22);

      // rusztowania: przed kolumnadą i przy bliskiej ścianie szczytowej, rosną z budową
      if (p >= 0.14 && p < 0.97) {
        const hNow = p < 0.6 ? zs + Math.max(hBack * fB * 0.7, HC * fC) : p < 0.8 ? zE + 4 : zf + 4;
        const h = clamp(hNow + 12, 30, zf + 14);
        s += scaffold(K, [3.52, 2.76, 1.98, 1.2, 0.46].map((y) => [3.84, y, h, 3.34, y]), 2, p >= 0.6);
        s += bucket(K, 3.84, 2.76, h - 2, 0.3, 0.2, 26);
        const he = clamp(zs + HEW * fE + 12, 26, zs + HEW + 12);
        s += scaffold(K, [0.5, 1.3, 2.1, 2.9, 3.6].map((x) => [x, 4.0, he, x, 3.74]), 1, true);
      }
      return s;
    },
  };

  // ======================================================================
  //  WYSTRÓJ PLACU BUDOWY
  // ======================================================================
  // Wszystko stoi w obrębie działki: lokalne x, y od −0.15 do 5.33 (przy s = 6 działka 8×8 kończy się
  // na 5.33, a 0 to jej tylna krawędź przy każdym rozmiarze). Żuraw stoi w prawym tylnym narożniku,
  // przed prawą ścianą budowli, więc należy do warstwy front (rysowanej po budowli, przed robotnikami).
  // opts.crane: 'left' — cały plac w lustrze (żuraw w lewym narożniku), false — bez żurawia.

  // Kit z zamienionymi osiami (x ↔ y): lustrzane odbicie placu względem przekątnej.
  function flipKit(K) {
    const { A } = K;
    const I = (x, y, h = 0) => K.I(y, x, h);
    const L = (a) => a.map(([x, y, h]) => I(x, y, h || 0));
    return {
      ...K,
      I,
      L,
      Q: (a, fill, extra = '') => A.poly(L(a), fill, extra),
      S2: (a, b, c, w = 1.4, extra = '') => A.seg(I(a[0], a[1], a[2] || 0), I(b[0], b[1], b[2] || 0), c, w, extra),
      box: (x, y, w, d, h, c, z = 0) => K.box(y, x, d, w, h, c, z),
      boxM: (x, y, w, d, h, c, z = 0, mat = 'stone', top = null) => K.boxM(y, x, d, w, h, c, z, mat, top),
      G: (x, y) => K.G(y, x),
    };
  }

  // Żuraw z kołem deptakowym: kozioł z dwóch belek pochylony nad budowlą, koło między nogami (wał wzdłuż y),
  // lina z wału przez krążek na szczycie, blok na kleszczach. Przy pracy blok jedzie w górę i w dół (hoist),
  // w spoczynku leży na ziemi pod krążkiem. Mieści się w x 4.2–5.33, y −0.13–0.6.
  function crane(D, p, busy, uid) {
    const { I, S2, n1, A } = D;
    const W = '#8a5a2c';
    const WD = '#55361a';
    const WL = '#a8763f';
    const RP = '#4f3f2a';
    const ym = 0.23;
    const T = [4.33, ym, 150];
    const F1 = [4.93, -0.13, 0];
    const F2 = [4.93, 0.59, 0];
    const at = (F, z) => [F[0] + ((T[0] - F[0]) * z) / T[2], F[1] + ((T[1] - F[1]) * z) / T[2], z];
    const beam = (a, b, w = 4.4) => S2(a, b, WD, w) + S2(a, b, WL, w - 2) + S2(a, b, '#c08a50', 0.7);
    let s = '';
    // odciągi do palików na skraju działki
    for (const [kx, ky] of [[5.27, -0.1], [5.27, 0.57]]) s += S2(T, [kx, ky, 4], RP, 0.9) + D.box(kx - 0.03, ky - 0.03, 0.06, 0.06, 8, WD);
    // tylna noga
    s += beam(F1, T);
    // koło deptakowe: tylna obręcz, szczeble, lina na wale, wał, przednia obręcz ze szprychami
    const zc = 26;
    const xc = at(F1, zc)[0];
    const R = 0.5;
    const ring = (y) => {
      const a = [];
      for (let i = 0; i < 32; i++) {
        const t = (i / 32) * Math.PI * 2;
        a.push(I(xc + R * Math.cos(t), y, zc + R * 38 * Math.sin(t)));
      }
      return a;
    };
    const yb = ym - 0.16;
    const yf = ym + 0.16;
    const rb = ring(yb);
    const rf = ring(yf);
    s += A.poly(rb, 'none', ` stroke="${WD}" stroke-width="3"`);
    for (let i = 0; i < 32; i += 2) s += A.seg(rb[i], rf[i], i % 4 ? '#7a4f27' : '#946233', 1.5);
    s += S2([xc, ym, zc + 2.5], [T[0] + 0.02, ym, T[2] - 4], RP, 1.2);
    s += S2(at(F1, zc), at(F2, zc), WD, 3.2) + S2(at(F1, zc), at(F2, zc), W, 1.3);
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * Math.PI * 2 + 0.2;
      s += S2([xc, yf, zc], [xc + R * Math.cos(t), yf, zc + R * 38 * Math.sin(t)], W, 1.5);
    }
    s += A.poly(rf, 'none', ` stroke="${WD}" stroke-width="3.4"`) + A.poly(rf, 'none', ` stroke="${WL}" stroke-width="1.4"`);
    const hub = I(xc, yf, zc);
    s += `<ellipse cx="${n1(hub[0])}" cy="${n1(hub[1])}" rx="2.8" ry="3.3" fill="${WD}"/><circle cx="${n1(hub[0])}" cy="${n1(hub[1])}" r="1.1" fill="#45464e"/>`;
    // ładunek: ciosowy blok na żelaznych kleszczach, za przednią nogą kozła
    const top = I(...T);
    const hl = busy ? 40 + 70 * p : 1;
    const bs = 0.26;
    const bx = T[0] - bs / 2;
    const by = ym - bs / 2;
    const hook = I(T[0], ym, hl + 19);
    const load = A.seg([top[0], top[1] + 5], hook, RP, 1.2) + `<circle cx="${n1(hook[0])}" cy="${n1(hook[1])}" r="1.4" fill="#45464e"/>`
      + A.seg(hook, I(bx + 0.04, by + bs, hl + 11), '#45464e', 1.1) + A.seg(hook, I(bx + bs, by + 0.04, hl + 11), '#45464e', 1.1)
      + D.boxM(bx, by, bs, bs, 11, '#cdb68c', hl, 'stone');
    s += busy
      ? `<clipPath id="hc-${uid}"><rect x="${n1(top[0] - 30)}" y="${n1(top[1] + 5)}" width="60" height="400"/></clipPath><g clip-path="url(#hc-${uid})"><g class="hoist">${load}</g></g>`
      : load;
    // przednia noga, szczeble kozła i krążek na szczycie
    s += beam(F2, T, 4.8);
    for (const z of [54, 90, 123]) s += S2(at(F1, z), at(F2, z), WD, 2.6) + S2(at(F1, z), at(F2, z), W, 1.2);
    s += `<rect x="${n1(top[0] - 4)}" y="${n1(top[1] - 2)}" width="8" height="6" rx="1.5" fill="${WD}"/><circle cx="${n1(top[0])}" cy="${n1(top[1] + 2)}" r="3.4" fill="#6b4421" stroke="${WD}" stroke-width=".8"/><circle cx="${n1(top[0])}" cy="${n1(top[1] + 2)}" r="1.1" fill="#c99a45"/>`;
    return s;
  }

  // Cień żurawia na ziemi: nogi i koło rzucają smugi w lewo (słońce z prawej u góry).
  function craneShadow(D) {
    const sh = 'rgba(40,28,12,.15)';
    return D.Q([[4.86, -0.13, 0], [4.98, -0.13, 0], [4.42, 0.45, 0], [4.32, 0.45, 0]], sh)
      + D.Q([[4.86, 0.59, 0], [4.98, 0.59, 0], [4.5, 1.07, 0], [4.4, 1.07, 0]], sh)
      + D.Q([[4.45, 0.08, 0], [5.25, 0.08, 0], [4.9, 0.62, 0], [4.12, 0.62, 0]], 'rgba(40,28,12,.1)');
  }

  // Paliki mierniczego (bielone łby) i sznury zwisające między nimi; sznur rzuca cienki cień w lewo.
  // corners — narożniki w kolejności obwodu, edges — które boki rysować (indeksy początku boku), h — wysokość sznura.
  function stakeRope(K, a, b, h = 8, sag = 2.6) {
    const pa = K.I(a[0], a[1], h);
    const pb = K.I(b[0], b[1], h);
    const len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
    const dip = sag * Math.min(1.6, len / 60);
    const c = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 + 2 * dip];
    const n1 = K.n1;
    const d = (dx, dy) => `M${n1(pa[0] + dx)},${n1(pa[1] + dy)} Q${n1(c[0] + dx)},${n1(c[1] + dy)} ${n1(pb[0] + dx)},${n1(pb[1] + dy)}`;
    // cień sznura na ziemi: rzut na grunt przesunięty w lewo (słońce z prawej u góry)
    return `<path d="${d(-0.8 * h, h)}" fill="none" stroke="rgba(40,28,12,.2)" stroke-width="1"/>`
      + `<path d="${d(0, 0.5)}" fill="none" stroke="rgba(60,42,20,.45)" stroke-width="1.3"/><path d="${d(0, 0)}" fill="none" stroke="#e3d4ae" stroke-width=".8"/>`;
  }
  function stake(K, x, y, h = 12) {
    const [bx, by] = K.I(x, y, 0);
    const n1 = K.n1;
    return `<ellipse cx="${n1(bx - 1.5)}" cy="${n1(by + 0.5)}" rx="4" ry="1.5" fill="rgba(35,24,10,.25)"/>`
      + `<path d="M${n1(bx - 1.4)},${n1(by)} V${n1(by - h)} L${n1(bx)},${n1(by - h - 1.6)} L${n1(bx + 1.4)},${n1(by - h)} V${n1(by)} Z" fill="#7a5532"/>`
      + `<path d="M${n1(bx)},${n1(by + 0.6)} V${n1(by - h - 1.6)} L${n1(bx + 1.4)},${n1(by - h)} V${n1(by)} Z" fill="#9c7448"/>`
      + `<path d="M${n1(bx - 1.4)},${n1(by - h + 3.5)} V${n1(by - h)} L${n1(bx)},${n1(by - h - 1.6)} L${n1(bx + 1.4)},${n1(by - h)} V${n1(by - h + 3.5)} Z" fill="#ece3cd"/>`;
  }
  // Obrys planowanej budowli: paliki w narożnikach i sznury. part 'back' — dwa tylne boki (za budowlą),
  // 'front' — przednie boki i przedni palik (przed budowlą).
  function survey(K, x, y, w, d, part, h = 8) {
    const c = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
    if (part === 'back') return stake(K, ...c[0], h + 4) + stakeRope(K, c[0], c[1], h) + stakeRope(K, c[0], c[3], h) + stake(K, ...c[1], h + 4) + stake(K, ...c[3], h + 4);
    return stakeRope(K, c[1], c[2], h) + stakeRope(K, c[3], c[2], h) + stake(K, ...c[2], h + 4);
  }

  // Hałda urobku: ciemniejszy lewy stok, jasny prawy (słońce z prawej u góry), grudki i kamienie u podnóża.
  function heap(D, x, y, k = 1, c = '#8e6e48', seed = 1) {
    const [cx, cy] = D.I(x, y);
    const n1 = D.n1;
    const w = 15 * k;
    const h = 9 * k;
    const P = (dx, dy) => `${n1(cx + dx)},${n1(cy + dy)}`;
    let s = `<ellipse cx="${n1(cx - 3 * k)}" cy="${n1(cy + 1)}" rx="${n1(w * 1.12)}" ry="${n1(w * 0.36)}" fill="rgba(35,24,10,.22)"/>`
      + `<path d="M${P(-w, 1)} Q${P(-w * 0.78, -h * 0.72)} ${P(-w * 0.12, -h)} Q${P(w * 0.55, -h * 1.04)} ${P(w, 1)} Q${P(0, w * 0.44)} ${P(-w, 1)} Z" fill="${shadeHex(c, -0.2)}"/>`
      + `<path d="M${P(-w * 0.12, -h)} Q${P(w * 0.55, -h * 1.04)} ${P(w, 1)} Q${P(w * 0.5, w * 0.32)} ${P(w * 0.05, w * 0.3)} Q${P(w * 0.22, -h * 0.25)} ${P(-w * 0.12, -h)} Z" fill="${shadeHex(c, 0.12)}"/>`
      + `<path d="M${P(-w * 0.12, -h)} Q${P(w * 0.18, -h * 1.06)} ${P(w * 0.42, -h * 0.82)}" fill="none" stroke="${shadeHex(c, 0.3)}" stroke-width=".9"/>`;
    for (let i = 0; i < 4; i++) {
      const u = (hash(seed, i) - 0.5) * 1.5 * w;
      const v = hash(i, seed) * h * 0.3;
      const r = 0.8 + hash(seed + i, 3) * 0.9;
      s += `<ellipse cx="${n1(cx + u)}" cy="${n1(cy + v - Math.max(0, h * 0.7 - Math.abs(u) * 0.6))}" rx="${n1(r * 1.3)}" ry="${n1(r)}" fill="${i % 2 ? shadeHex(c, -0.28) : '#b9ab90'}"/>`;
    }
    return s;
  }

  // Rozkopana ziemia placu w granicach działki (−0.14 … 5.32): miękki skraj, ziemia ciemniejsza w środku,
  // wilgotne plamy, wydeptane ścieżki z koleinami do stołu planów i pod żuraw, odpryski kamienia.
  function groundPlate(D) {
    const { L, n1 } = D;
    const path = (a) => `M${L(a).map(([x, y]) => `${n1(x)},${n1(y)}`).join(' L')} Z`;
    const rim = [[-0.1, -0.08], [1.5, -0.13], [3.0, -0.08], [4.3, -0.13], [5.14, -0.13], [5.3, 0.45], [5.24, 1.6], [5.32, 2.8], [5.27, 4.0], [5.28, 4.6], [5.02, 5.1], [4.6, 5.3], [4.0, 5.27], [2.8, 5.32], [1.6, 5.24], [0.45, 5.3], [-0.13, 5.14], [-0.13, 4.3], [-0.08, 3.0], [-0.13, 1.5]];
    const inset = rim.map(([x, y]) => [2.6 + (x - 2.6) * 0.965, 2.6 + (y - 2.6) * 0.965]);
    let s = `<path d="${path(rim)}" fill="#9b7f58" opacity=".35"/><path d="${path(inset)}" fill="url(#stEarth)" opacity=".8"/>`;
    // wilgotne, świeżo rozkopane plamy
    for (const [x, y, r] of [[4.55, 2.0, 0.42], [2.0, 4.6, 0.4], [4.75, 4.2, 0.3], [4.6, 0.95, 0.3]]) {
      const [sx, sy] = D.I(x, y);
      s += `<ellipse cx="${n1(sx)}" cy="${n1(sy)}" rx="${n1(r * 64 * 0.62)}" ry="${n1(r * 32 * 0.62)}" fill="rgba(70,48,26,.16)"/>`;
    }
    // wydeptane ścieżki do stołu planów i pod żuraw (jaśniejszy, ubity pył) z koleinami taczek
    s += `<path d="${path([[4.1, 0.55], [4.7, 0.62], [4.95, 3.9], [4.95, 4.95], [3.9, 4.95], [0.62, 4.7], [0.55, 4.1], [3.9, 4.25], [4.25, 3.9]])}" fill="#bba27a" opacity=".3"/>`;
    for (const off of [-0.07, 0.07]) {
      const a = D.I(4.62 + off, 0.75);
      const b = D.I(4.7 + off, 2.4);
      const c = D.I(4.6 + off, 3.7);
      s += `<path d="M${n1(a[0])},${n1(a[1])} Q${n1(b[0])},${n1(b[1])} ${n1(c[0])},${n1(c[1])}" fill="none" stroke="rgba(70,48,24,.22)" stroke-width="1.1"/>`;
    }
    for (const [x, y, c] of [[4.4, 3.2, '#e2d6bc'], [5.1, 2.6, '#d6c8aa'], [3.0, 4.9, '#e2d6bc'], [1.7, 4.4, '#d6c8aa'], [5.15, 4.75, '#cfc0a0'], [4.6, 1.0, '#e2d6bc'], [4.25, 0.95, '#d6c8aa'], [0.9, 4.45, '#e2d6bc'], [3.6, 4.5, '#cfc0a0'], [4.4, 2.3, '#e2d6bc']]) {
      const [sx, sy] = D.I(x, y);
      s += `<path d="M${n1(sx - 2.4)},${n1(sy)} l2,-1.2 l2.6,.6 l-1,1.3 z" fill="${c}"/>`;
    }
    return s;
  }

  // Wykop pod fundament wokół obrysu budowli (na początku budowy): ciemny rów z jasną krawędzią od strony widza.
  function trench(K, x, y, w, d) {
    const e = 0.16;
    const o = [[x - e, y - e, 0], [x + w + e, y - e, 0], [x + w + e, y + d + e, 0], [x - e, y + d + e, 0]];
    const i = [[x + 0.02, y + 0.02, 0], [x + w - 0.02, y + 0.02, 0], [x + w - 0.02, y + d - 0.02, 0], [x + 0.02, y + d - 0.02, 0]];
    return K.Q(o, '#6a4f33', ' opacity=".55"') + K.Q(i, '#97795a', ' opacity=".9"')
      + K.S2([x + w + e, y - e, 0], [x + w + e, y + d + e, 0], 'rgba(222,200,160,.5)', 1) + K.S2([x - e, y + d + e, 0], [x + w + e, y + d + e, 0], 'rgba(222,200,160,.4)', 1);
  }

  // Ciosy przy żurawiu: blok za punktem podnoszenia (back) i kilka przed nim (front).
  function stonePile(D, part) {
    const b = (x, y, w, d, h, c, z = 0) => D.boxM(x, y, w, d, h, c, z, 'stone');
    if (part === 'back') return D.A.shadow(D.I(4.35, 0.0), 10, 3.5) + b(4.15, -0.13, 0.32, 0.2, 9, '#c9b287');
    return D.A.shadow(D.I(4.35, 0.62), 14, 5)
      + b(4.12, 0.42, 0.3, 0.26, 10, '#d6c39c') + b(4.14, 0.44, 0.24, 0.22, 8, '#cdb78e', 10)
      + b(4.5, 0.66, 0.3, 0.22, 9, '#c4ab80') + b(5.0, 0.72, 0.26, 0.24, 8, '#d1bd95');
  }

  // Stół z rozwiniętym planem budowy (niski, do 16 px) — na nim plan, ciężarki i cyrkiel.
  function planTable(D) {
    const { box, Q, S2, I, n1 } = D;
    const x = 4.44;
    const y = 4.55;
    const w = 0.64;
    const d = 0.4;
    const zt = 11;
    const WD = '#6b4421';
    let s = D.A.shadow(I(x + w / 2, y + d / 2), 22, 8);
    for (const lx of [x + 0.09, x + w - 0.09]) {
      s += S2([lx, y + 0.04, 0], [lx, y + d - 0.04, zt], WD, 1.6) + S2([lx, y + d - 0.04, 0], [lx, y + 0.04, zt], WD, 1.6);
    }
    s += box(x, y, w, d, 2, '#8b5a2b', zt - 2);
    const z = zt + 0.4;
    s += Q([[x + 0.06, y + 0.05, z], [x + w - 0.06, y + 0.05, z], [x + w - 0.06, y + d - 0.05, z], [x + 0.06, y + d - 0.05, z]], 'url(#gParch)', ' stroke="#a88c5a" stroke-width=".5"');
    // rysunek planu: obrys murów z wieżami i rząd kolumn
    const ink = ' stroke="#6e5232" stroke-width=".55" fill="none"';
    s += Q([[x + 0.16, y + 0.1, z], [x + 0.42, y + 0.1, z], [x + 0.42, y + 0.3, z], [x + 0.16, y + 0.3, z]], 'none', ink);
    s += Q([[x + 0.21, y + 0.14, z], [x + 0.37, y + 0.14, z], [x + 0.37, y + 0.26, z], [x + 0.21, y + 0.26, z]], 'none', ink);
    for (const [cx, cy] of [[x + 0.16, y + 0.1], [x + 0.42, y + 0.1], [x + 0.42, y + 0.3], [x + 0.16, y + 0.3]]) {
      s += Q([[cx - 0.025, cy - 0.025, z], [cx + 0.025, cy - 0.025, z], [cx + 0.025, cy + 0.025, z], [cx - 0.025, cy + 0.025, z]], '#6e5232');
    }
    s += S2([x + 0.48, y + 0.1, z], [x + 0.56, y + 0.3, z], '#6e5232', 0.5) + S2([x + 0.5, y + 0.1, z], [x + 0.5, y + 0.3, z], '#a3241f', 0.45);
    // zwinięte końce, ciężarki i cyrkiel
    for (const ex of [x + 0.06, x + w - 0.06]) s += S2([ex, y + 0.05, z + 1.2], [ex, y + d - 0.05, z + 1.2], '#d9c08a', 2.6);
    for (const [cx, cy] of [[x + 0.12, y + 0.33], [x + 0.55, y + 0.08]]) {
      const [sx, sy] = I(cx, cy, z);
      s += `<ellipse cx="${n1(sx)}" cy="${n1(sy - 1)}" rx="2" ry="1.4" fill="#8f8270"/>`;
    }
    s += S2([x + 0.3, y + 0.32, z + 0.6], [x + 0.36, y + 0.2, z + 0.6], '#45464e', 0.7) + S2([x + 0.3, y + 0.32, z + 0.6], [x + 0.25, y + 0.2, z + 0.6], '#45464e', 0.7);
    return s;
  }

  // Skład ciosów na prawym boku placu: dwa rzędy, na przednim druga warstwa (z tyłu nisko, żeby nie zasłaniać).
  function blockStack(D, x, y) {
    const b = (bx, by, w, d, h, c, z = 0) => D.boxM(bx, by, w, d, h, c, z, 'stone');
    const c = ['#d6c39c', '#cdb78e', '#c9b287', '#dccaa6'];
    return D.A.shadow(D.I(x + 0.3, y + 0.24), 20, 7)
      + b(x, y, 0.3, 0.24, 8, c[0]) + b(x + 0.32, y, 0.3, 0.24, 8, c[1])
      + b(x, y + 0.26, 0.3, 0.26, 9, c[2]) + b(x + 0.32, y + 0.26, 0.3, 0.26, 9, c[3])
      + b(x + 0.06, y + 0.28, 0.28, 0.22, 8, c[1], 9) + b(x + 0.36, y + 0.3, 0.24, 0.2, 7, c[0], 9);
  }

  // Sągi belek i desek na podkładach (lewy bok placu).
  function timberStack(D, x, y) {
    const { box, S2 } = D;
    let s = D.A.shadow(D.I(x + 0.45, y + 0.25), 26, 8);
    s += box(x + 0.1, y, 0.08, 0.5, 3, '#5f3c1d') + box(x + 0.72, y, 0.08, 0.5, 3, '#5f3c1d');
    for (let i = 0; i < 4; i++) s += box(x, y + 0.02 + i * 0.12, 0.9, 0.1, 5, i % 2 ? '#a77845' : '#b58650', 3);
    for (let i = 0; i < 3; i++) s += box(x + 0.05, y + 0.08 + i * 0.12, 0.85, 0.1, 5, i % 2 ? '#b58650' : '#9e703f', 8);
    for (let i = 0; i < 3; i++) s += S2([x + 0.9, y + 0.07 + i * 0.12, 5], [x + 0.9, y + 0.07 + i * 0.12, 6], '#e2c08a', 2.2);
    return s;
  }

  // Kosz z narzędziami kamieniarza i amfora z wodą.
  function tools(D, x, y) {
    const [sx, sy] = D.I(x, y);
    const n1 = D.n1;
    const [ax, ay] = D.G(x + 0.3, y - 0.12);
    return D.A.shadow([sx, sy], 8, 3)
      + `<path d="M${n1(sx - 6)},${n1(sy - 9)} L${n1(sx + 6)},${n1(sy - 9)} L${n1(sx + 5)},${n1(sy)} L${n1(sx - 5)},${n1(sy)} Z" fill="#a8844a" stroke="#6f5328" stroke-width=".7"/>`
      + `<path d="M${n1(sx - 5.6)},${n1(sy - 6)} H${n1(sx + 5.6)} M${n1(sx - 5.3)},${n1(sy - 3)} H${n1(sx + 5.3)}" stroke="#7d5f30" stroke-width=".6"/>`
      + `<line x1="${n1(sx - 2)}" y1="${n1(sy - 9)}" x2="${n1(sx - 4)}" y2="${n1(sy - 16)}" stroke="#6b4a2a" stroke-width="1.3"/><rect x="${n1(sx - 6.4)}" y="${n1(sy - 18.4)}" width="5" height="3" fill="#5b5f66"/>`
      + `<line x1="${n1(sx + 2)}" y1="${n1(sy - 9)}" x2="${n1(sx + 3.5)}" y2="${n1(sy - 15)}" stroke="#45464e" stroke-width="1"/>`
      + D.A.amphora(ax, ay, 0.8, '#a65a2c');
  }

  // Koryto z zaprawą, kupka piasku i motyka (lewy narożnik placu, nisko).
  function mortar(D) {
    const { box, Q, S2, I, n1 } = D;
    let s = D.A.shadow(I(0.55, 4.85), 20, 6);
    // kopczyk piasku: ciemniejszy lewy stok, jasny prawy (słońce z prawej u góry)
    const c = I(0.62, 5.08);
    const [cx, cy] = [n1(c[0]), n1(c[1])];
    s += `<path d="M${cx - 14},${cy + 1} Q${cx - 12},${cy - 7} ${cx - 2},${cy - 9} Q${cx + 9},${cy - 9} ${cx + 14},${cy + 1} Q${cx + 1},${cy + 6.5} ${cx - 14},${cy + 1} Z" fill="#c4a76c"/>`
      + `<path d="M${cx - 2},${cy - 9} Q${cx + 9},${cy - 9} ${cx + 14},${cy + 1} Q${cx + 7},${cy + 4.6} ${cx + 1},${cy + 4.4} Q${cx + 3},${cy - 3} ${cx - 2},${cy - 9} Z" fill="#dcc48f"/>`
      + `<circle cx="${cx - 7}" cy="${cy - 1}" r=".6" fill="#a88d55"/><circle cx="${cx - 3}" cy="${cy + 2}" r=".6" fill="#a88d55"/><circle cx="${cx + 6}" cy="${cy - 3}" r=".6" fill="#efe0b4"/>`;
    s += box(0.16, 4.5, 0.56, 0.28, 5, '#7d5530');
    s += Q([[0.2, 4.54, 5.1], [0.68, 4.54, 5.1], [0.68, 4.74, 5.1], [0.2, 4.74, 5.1]], '#bdb6a6');
    s += S2([0.3, 4.6, 5.2], [0.46, 4.66, 5.2], '#d9d3c6', 1);
    // łopata wbita w piasek
    s += S2([0.66, 5.1, 6], [0.56, 5.0, 23], '#7d5530', 1.6) + S2([0.51, 4.96, 23], [0.61, 5.04, 23], '#7d5530', 1.5)
      + S2([0.67, 5.11, 3], [0.66, 5.1, 7.5], '#5b5f66', 3.4);
    return s;
  }

  S.decor = (x0, y0, p, color, busy, A, opts) => {
    A = A || window.Art;
    const K = kit(A, x0, y0, p);
    const mode = opts && opts.crane !== undefined ? opts.crane : 'right';
    const D = mode === 'left' ? flipKit(K) : K;
    const uid = `${x0}_${y0}`.replace(/[^\w]/g, '_');
    // obrys budowli (wykop, paliki) — z rodzaju budowli; dekoracja w lustrze nie odwraca budowli, więc tu kit K
    const st = opts && opts.type ? S[opts.type] : null;
    const [fx, fy, fw, fd] = (st && st.foot) || [0, 0, 4, 4];
    const early = p < 0.3;
    const sx0 = Math.max(-0.12, fx - 0.22);
    const sy0 = Math.max(-0.12, fy - 0.22);
    const sw = Math.min(4.42, fx + fw + 0.22) - sx0;
    const sd = Math.min(4.42, fy + fd + 0.22) - sy0;
    const back = DEFS + groundPlate(D) + (early ? trench(K, fx, fy, fw, fd) + survey(K, sx0, sy0, sw, sd, 'back') : '') + (mode ? craneShadow(D) : '');
    // kurz: miękkie kłęby z gradientu radialnego, rosną i odpływają w lewo w górę (CSS @keyframes dust);
    // wypełnienie i opóźnienia w style, bo arkusz nadaje .dust circle płaski kolor
    const dust = (x, y, k = 1) => {
      const [sx, sy] = D.I(x, y);
      let c = '';
      for (const [dx, dy, r, t] of [[-3, 0, 6, 0], [3.5, -1.2, 6.8, 0.6], [0, 1.4, 5.4, 1.2], [-5, -2.2, 6.2, 1.8]]) {
        c += `<circle cx="${dx}" cy="${dy}" r="${D.n1(r * k)}" style="fill:url(#stDust);animation-delay:${t}s"/>`;
      }
      return `<g transform="translate(${D.n1(sx)},${D.n1(sy)})"><g class="dust">${c}</g></g>`;
    };
    // sztandar drużyny za stołem planów: płótno wisi nad planem, nie na nim; robotnicy przy stole stoją przed nim
    const [gx, gy] = D.G(4.45, 4.45);
    const std = A.shadow(D.I(4.45, 4.45), 6, 2.5) + D.box(4.38, 4.38, 0.14, 0.14, 4, '#9a8c74') + A.standard(gx, gy, 3, color, 48);
    // od tyłu do przodu: ciosy za żurawiem, żuraw, ciosy przed nim, koryto, sągi, skład ciosów, kosz, sztandar, stół
    // (na początku budowy przednie sznury mierniczego, hałdy urobku z wykopu po bokach placu)
    const front = (early ? survey(K, sx0, sy0, sw, sd, 'front') : '')
      + stonePile(D, 'back') + (mode ? crane(D, p, busy, uid) : '') + stonePile(D, 'front')
      + heap(D, 5.06, 2.05, early ? 1.45 : 1.05, '#9a7a50', 3) + mortar(D) + heap(D, 2.02, 5.06, early ? 1.3 : 0.95, '#94744a', 7)
      + timberStack(D, 2.95, 4.8) + blockStack(D, 4.7, 3.14) + tools(D, 4.55, 3.86) + std + planTable(D)
      + (busy ? dust(4.6, 1.08) + dust(1.05, 4.62, 0.9) : '');
    return { back, front };
  };

  // ======================================================================
  //  DZIAŁKA PLANOWANA — wolne miejsce pod przyszłą budowę
  // ======================================================================
  // Pusta działka size×size pól z tylnym narożnikiem w polu (x0, y0): paliki mierniczego w narożnikach
  // (na długich bokach także pośrednie), zwisające sznury między nimi, mały skład ciosów i desek oraz drewniana
  // tabliczka z planem na słupku przy przednim narożniku. Bez wypełnienia gruntu — oczyszczoną ziemię maluje
  // silnik na terenie. Silnik rysuje całość jako jeden statyczny kawałek o głębokości x0 + y0 + size / 2
  // i chowa go, gdy to miejsce zajmuje budowa. Wszystko niskie (do ok. 30 px), bez barw drużyn.
  function signPost(K, x, y) {
    const n1 = K.n1;
    const [bx, by] = K.I(x, y, 0);
    const X = (v) => n1(bx + v);
    const Y = (v) => n1(by + v);
    return `<ellipse cx="${X(-5)}" cy="${Y(0.5)}" rx="10" ry="2.6" fill="rgba(35,24,10,.24)"/>`
      + `<rect x="${X(-1.3)}" y="${Y(-25)}" width="2.6" height="25" fill="#5e4024"/><rect x="${X(0)}" y="${Y(-25)}" width="1.3" height="25" fill="#87633d"/>`
      + `<path d="M${X(-11)},${Y(-31)} H${X(11)} V${Y(-18)} H${X(-11)} Z" fill="#a78152" stroke="#4f3519" stroke-width=".9"/>`
      + `<path d="M${X(-10.4)},${Y(-30.4)} H${X(10.4)} V${Y(-28.6)} H${X(-10.4)} Z" fill="rgba(255,238,205,.28)"/><path d="M${X(-10.4)},${Y(-19.6)} H${X(10.4)} V${Y(-18.6)} H${X(-10.4)} Z" fill="rgba(40,24,8,.25)"/>`
      // wymalowany plan: obrys z kolumnadą i strzałka wejścia
      + `<path d="M${X(-7)},${Y(-27.4)} H${X(4.5)} V${Y(-21.6)} H${X(-7)} Z M${X(-5)},${Y(-25.6)} H${X(2.6)} V${Y(-23.4)} H${X(-5)} Z" fill="none" stroke="#3a2512" stroke-width=".7"/>`
      + `<path d="M${X(6.5)},${Y(-21.8)} L${X(8.6)},${Y(-24.5)} L${X(6.5)},${Y(-27.2)}" fill="none" stroke="#8f2a1f" stroke-width=".9"/>`
      + `<circle cx="${X(0)}" cy="${Y(-31.6)}" r="1" fill="#4f3519"/>`;
  }
  function lotPile(K, x, y) {
    const st = (bx, by, w, d, h, c, z = 0) => K.boxM(bx, by, w, d, h, c, z, 'stone');
    const { box } = K;
    let s = K.A.shadow(K.I(x + 0.45, y + 0.3), 30, 9);
    // ciosy: dwa na ziemi, jeden na wierzchu
    s += st(x, y, 0.34, 0.26, 9, '#cdb78e') + st(x, y + 0.29, 0.34, 0.24, 8, '#d6c39c') + st(x + 0.04, y + 0.06, 0.28, 0.4, 7, '#c9b287', 9);
    // stos desek na dwóch podkładach
    const px = x + 0.48;
    const py = y + 0.05;
    s += box(px + 0.08, py, 0.07, 0.5, 3, '#5f3c1d') + box(px + 0.62, py, 0.07, 0.5, 3, '#5f3c1d');
    for (let i = 0; i < 4; i++) s += K.boxM(px, py + 0.02 + i * 0.12, 0.78, 0.1, 3.2, i % 2 ? '#a77845' : '#b58650', 3, 'plank');
    for (let i = 0; i < 3; i++) s += K.boxM(px + 0.04, py + 0.08 + i * 0.12, 0.72, 0.1, 3.2, i % 2 ? '#b58650' : '#9e703f', 6.2, 'plank');
    return s;
  }
  S.lot = (x0, y0, size, A) => {
    A = A || window.Art;
    const K = kit(A, x0, y0, 1);
    const m = 0.14;
    const e = size - m;
    const h = 8;
    // narożniki: tył, prawy, przód, lewy; na długich bokach palik pośrodku
    const B = [m, m];
    const R = [e, m];
    const F = [e, e];
    const Lc = [m, e];
    // na długich bokach paliki pośrednie co ok. 3 pola
    const side = (a, b) => {
      const n = Math.max(1, Math.round(size / 3));
      const pts = [];
      for (let i = 0; i <= n; i++) pts.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
      return pts;
    };
    const ropes = (pts) => pts.slice(1).map((q, i) => stakeRope(K, pts[i], q, h, 2.4)).join('');
    const mids = (pts) => pts.slice(1, -1).map((q) => stake(K, q[0], q[1], 11)).join('');
    const back1 = side(B, R);
    const back2 = side(B, Lc);
    const front1 = side(R, F);
    const front2 = side(Lc, F);
    let s = stake(K, B[0], B[1], 13) + ropes(back1) + ropes(back2) + mids(back1) + mids(back2);
    s += stake(K, R[0], R[1], 13) + stake(K, Lc[0], Lc[1], 13);
    const c = size / 2;
    s += lotPile(K, c - 0.7, c - 0.45);
    s += ropes(front1) + ropes(front2) + mids(front1) + mids(front2) + stake(K, F[0], F[1], 13);
    s += signPost(K, e - 0.62, e - 0.18);
    return s;
  };
})();

// Malowane materiały budowli (art.js, img/bld-*.webp): silnik czeka na faktury (Textures.prepare) przed rysowaniem
// świata i wypiekiem, więc dokładamy do tego czekania nasze obrazy (najwyżej 4 s; potem zostają kreski rdzenia).
// prepare jest niezapisywalne, stąd nowy obiekt z tymi samymi fakturami. Dachy miejsc i budów dostają dachówkę
// położoną wzdłuż połaci (Art.akRoof). Tylko sam Antyk.
(() => {
  const A = window.Art;
  if (document.documentElement.dataset.theme !== 'antyk' || !A.akBldReady) return;
  const T = window.Textures;
  if (T?.prepare) {
    const api = Object.assign({}, T);
    const wait = () => Promise.race([A.akBldReady, new Promise((ok) => setTimeout(ok, 4000))]);
    Object.defineProperty(api, 'prepare', { value: (...a) => Promise.all([T.prepare(...a), wait()]).then((r) => r[0]) });
    window.Textures = api;
  }
  const roofs = (out) => {
    if (typeof out === 'string') return A.akRoof(out);
    if (Array.isArray(out)) for (const p of out) if (p && typeof p.s === 'string') p.s = A.akRoof(p.s);
    return out;
  };
  const wrap = (mod) => {
    if (!mod || typeof mod.draw !== 'function' || mod.draw.akRoof) return;
    const d = mod.draw;
    mod.draw = function (...a) { return roofs(d.apply(this, a)); };
    mod.draw.akRoof = true;
  };
  for (const k of Object.keys(window.Places || {})) wrap(window.Places[k]);
  for (const k of Object.keys(window.Structures || {})) wrap(window.Structures[k]);
  // g-antyk-budowle: budowy w ciepłym porosie (Art.blaWarm: jasne szarości ku ochrze), jak gotowe budowle miejsc
  for (const k of Object.keys(window.Structures || {})) {
    const mod = window.Structures[k];
    if (!mod || typeof mod.draw !== 'function' || mod.draw.akWarm) continue;
    const d = mod.draw;
    mod.draw = function (...a) {
      const out = d.apply(this, a);
      return typeof out === 'string' && A.blaWarm ? A.blaWarm([{ s: out }])[0].s : out;
    };
    mod.draw.akWarm = true;
  }
})();
