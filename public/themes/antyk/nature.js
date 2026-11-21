'use strict';
// Przyroda mapy jak na malowanej mapie gry (Anno, Settlers): oliwki, cyprysy, platany, pinie, krzewy,
// głazy, trzciny, kwiaty i skaliste góry Tajget.
// Każdą rzecz malujemy raz na małym płótnie (pojedyncze liście, kora, światło z prawej u góry, cień w lewo)
// i oddajemy jako jeden <image> w tekście SVG: mapa ma jeden element na drzewo zamiast setek.
// Drzewa i krzewy mają po kilkanaście odmian na gatunek (wybór i skala wg położenia), góry malują się
// po pierwszym obrazie mapy w Workerach (poza wątkiem strony) i trafiają do IndexedDB.
// Stopa obiektu leży w A.iso(gx, gy), k skaluje obiekt (razem ze skalą gatunku A.NATURE_SCALE).
// Wynik zależy tylko od (gx, gy, k).
(() => {
  const A = window.Art;
  if (!A) return;
  const iso = A.iso;
  const TAU = Math.PI * 2;
  const f = (v) => Math.round(v * 10) / 10;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // ---------- losowość zależna od położenia ----------
  function hash32(a, b, c) {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul((c | 0) + 1, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rngAt = (gx, gy, salt) => rng(hash32(Math.round(gx * 1000), Math.round(gy * 1000), salt));
  const pick = (R, arr) => arr[Math.floor(R() * arr.length)];

  // Szum gradientowy (Perlin 2D) z własnym ziarnem.
  function perlin(R) {
    const P = new Uint8Array(512);
    const GX = new Float32Array(256);
    const GY = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      P[i] = i;
      const a = R() * TAU;
      GX[i] = Math.cos(a);
      GY[i] = Math.sin(a);
    }
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      const t = P[i];
      P[i] = P[j];
      P[j] = t;
    }
    for (let i = 0; i < 256; i++) P[i + 256] = P[i];
    return (x, y) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const xf = x - xi;
      const yf = y - yi;
      const X = xi & 255;
      const Y = yi & 255;
      const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
      const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
      const k00 = P[P[X] + Y];
      const k10 = P[P[X + 1] + Y];
      const k01 = P[P[X] + Y + 1];
      const k11 = P[P[X + 1] + Y + 1];
      const n00 = GX[k00] * xf + GY[k00] * yf;
      const n10 = GX[k10] * (xf - 1) + GY[k10] * yf;
      const n01 = GX[k01] * xf + GY[k01] * (yf - 1);
      const n11 = GX[k11] * (xf - 1) + GY[k11] * (yf - 1);
      const a = n00 + (n10 - n00) * u;
      return (a + (n01 + (n11 - n01) * u - a) * v) * 1.4;
    };
  }
  const NOISE = perlin(rng(20250917));

  // ---------- kolory ----------
  const hexA = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixA = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const css = (c, a = 1) => (a < 1 ? `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})` : `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`);
  // Rampa 7 tonów: od głębokiego cienia do błysku. Cienie chłodniejsze, światła cieplejsze.
  const RAMP = {
    olv: ['#1e2519', '#333d2b', '#4a5640', '#626f53', '#7a8668', '#929c7c', '#a8ae90'],
    cyp: ['#131c14', '#1b291b', '#253824', '#33492d', '#466038', '#5f7746', '#7f9058'],
    pln: ['#252f1d', '#344126', '#47552f', '#5c6a3b', '#74804b', '#8f9762', '#aaab7e'],
    pin: ['#18221a', '#233122', '#2f4229', '#3e5432', '#4f673c', '#647a48', '#7c8c58'],
    bsh: ['#242e1f', '#33412a', '#455635', '#5a6b42', '#738350', '#8f9c64', '#abb27c'],
    bsg: ['#2e3329', '#444a3c', '#5c6350', '#767d67', '#909681', '#aaae99', '#c4c6b2'],
  };
  const PAL = {};
  for (const k of Object.keys(RAMP)) PAL[k] = RAMP[k].map(hexA);
  const toneA = (pal, v) => {
    const u = clamp(v, 0, 1) * (pal.length - 1);
    const i = Math.min(pal.length - 2, Math.floor(u));
    return mixA(pal[i], pal[i + 1], u - i);
  };
  const tone = (pal, v) => css(toneA(pal, v));
  const BARK = {
    olv: ['#39332a', '#585145', '#8a8270', '#a69c87', '#7e7567'],
    pln: ['#3f3d31', '#5c5a49', '#7f7b65', '#908b73', '#6f6b58'],
    pin: ['#311f17', '#523526', '#784f35', '#8a5f42', '#634432'],
    cyp: ['#251b14', '#3e2f22', '#5a4431', '#6a5039', '#4a3828'],
  };
  // trawa u stóp: przygaszona, letnia (nie zielony pierścień na wypłowiałym gruncie)
  const GRASS = ['#6a6a46', '#7a7852', '#8b875e', '#9d9568', '#6e6c48', '#857f58'];
  const LV = (() => {
    const v = [0.7, 0.3, 0.65];
    const l = Math.hypot(...v);
    return v.map((c) => c / l);
  })();

  // ---------- płótno ----------
  const RS = 2; // pikseli obrazu na piksel mapy (tyle samo, ile przy wypiekaniu mapy)
  let CV = null;
  // Sam Antyk (Ateny dziedziczą ten plik): korony pod suchy, malowany grunt Lakonii (textures.js, img/ground-*).
  // Oliwki srebrzyste, dąb, pinia i krzewy przygaszone i cieplejsze; cyprys zostaje ciemny. [nasycenie, dR, dG, dB].
  // Liczone raz na odmianę (variantOf), więc mapa nie płaci za to w klatce.
  const DRY = document.documentElement.dataset.theme === 'antyk'
    ? { olive: [0.68, 6, 5, 4], oak: [0.82, 5, 1, -4], pine: [0.86, 4, 0, -4], bush: [0.75, 6, 3, -2] }
    : null;
  let TINT = null; // ustawia variantOf na czas malowania odmiany
  function dryTint(g, W, H, [s, dr, dg, db]) {
    const img = g.getImageData(0, 0, W, H);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const r = d[i];
      const gg = d[i + 1];
      const b = d[i + 2];
      const L = r * 0.3 + gg * 0.59 + b * 0.11;
      // przesunięcie barwy tylko w świetle (cienie i kora zostają ciemne)
      const k = L / 255;
      d[i] = L + (r - L) * s + dr * k;
      d[i + 1] = L + (gg - L) * s + dg * k;
      d[i + 2] = L + (b - L) * s + db * k;
    }
    g.putImageData(img, 0, 0);
  }
  // Maluje obiekt w układzie mapy na płótnie (x0..x1, y0..y1) i zwraca <image> do tekstu SVG.
  function paint(x0, y0, x1, y1, draw, rs = RS, q = 1) {
    x0 = Math.floor(x0);
    y0 = Math.floor(y0);
    x1 = Math.ceil(x1);
    y1 = Math.ceil(y1);
    const W = Math.max(1, (x1 - x0) * rs);
    const H = Math.max(1, (y1 - y0) * rs);
    CV ||= document.createElement('canvas');
    CV.width = W;
    CV.height = H;
    const g = CV.getContext('2d', { willReadFrequently: true });
    g.setTransform(rs, 0, 0, rs, -x0 * rs, -y0 * rs);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    draw(g, { x0, y0, W, H, rs });
    if (TINT) dryTint(g, W, H, TINT);
    // webp bez strat koduje się najszybciej; tam, gdzie go nie ma, png
    let url = CV.toDataURL('image/webp', q);
    if (!url.startsWith('data:image/webp')) url = CV.toDataURL('image/png');
    return `<image x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" preserveAspectRatio="none" href="${url}"/>`;
  }
  // Druga warstwa tego samego rozmiaru (korona osobno: prześwity w niej odsłaniają konary i ziemię).
  let CV2 = null;
  function layer(cv, draw) {
    CV2 ||= document.createElement('canvas');
    CV2.width = cv.W;
    CV2.height = cv.H;
    const l = CV2.getContext('2d');
    l.setTransform(cv.rs, 0, 0, cv.rs, -cv.x0 * cv.rs, -cv.y0 * cv.rs);
    l.lineCap = 'round';
    l.lineJoin = 'round';
    draw(l);
    return CV2;
  }
  function stamp(g, c) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(c, 0, 0);
    g.restore();
  }
  // Prześwity w koronie: każdy z kilku małych, nachodzących na siebie owali o miękkim brzegu (postrzępiony otwór).
  function holes(l, H, R) {
    l.save();
    l.globalCompositeOperation = 'destination-out';
    for (const [hx, hy, r] of H) {
      const n = 2 + Math.floor(R() * 3);
      for (let i = 0; i < n; i++) {
        const a = R() * TAU;
        const d = i ? r * (0.35 + R() * 0.35) : 0;
        const rr = r * (i ? 0.45 + R() * 0.3 : 0.7);
        l.save();
        l.translate(hx + Math.cos(a) * d, hy + Math.sin(a) * d * 0.7);
        l.rotate((R() - 0.5) * 1.2);
        l.scale(1, 0.62 + R() * 0.25);
        const gr = l.createRadialGradient(0, 0, 0, 0, 0, rr);
        gr.addColorStop(0, 'rgba(0,0,0,1)');
        gr.addColorStop(0.62, 'rgba(0,0,0,.95)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        l.fillStyle = gr;
        l.beginPath();
        l.arc(0, 0, rr, 0, TAU);
        l.fill();
        l.restore();
      }
    }
    l.restore();
  }
  // Miejsca prześwitów: przy zewnętrznych kępach, trochę do środka (nie ścinamy samego obrysu korony).
  function holeSpots(items, cx, cy, n, R, s, rmin = 2, rmax = 4) {
    const out = [];
    let far = 0;
    for (const it of items) far = Math.max(far, Math.hypot(it.cx - cx, (it.cy - cy) * 1.3));
    const cand = items.filter((it) => !it.core && Math.hypot(it.cx - cx, (it.cy - cy) * 1.3) > far * 0.45);
    for (let i = 0; i < n && cand.length; i++) {
      const it = cand.splice(Math.floor(R() * cand.length), 1)[0];
      const dx = it.cx - cx;
      const dy = it.cy - cy;
      const dl = Math.hypot(dx, dy) || 1;
      const pull = it.rx * (0.5 + R() * 0.4);
      out.push([it.cx - (dx / dl) * pull, it.cy - (dy / dl) * pull, (rmin + R() * (rmax - rmin)) * s]);
    }
    return out;
  }
  // Ciemne gałęzie we wnętrzu korony: widać je tylko w prześwitach.
  function innerLimbs(g, from, to, w0, s, R) {
    for (const [hx, hy] of to) {
      const mx = lerp(from[0], hx, 0.5) + (R() - 0.5) * 4 * s;
      const my = lerp(from[1], hy, 0.5) + (R() - 0.5) * 3 * s;
      g.strokeStyle = 'rgba(38,32,24,.95)';
      g.lineWidth = w0;
      g.beginPath();
      g.moveTo(from[0], from[1]);
      g.quadraticCurveTo(mx, my, hx + (R() - 0.5) * 2 * s, hy + (R() - 0.5) * 2 * s);
      g.stroke();
      // cieńsza odnoga
      g.lineWidth = w0 * 0.5;
      g.beginPath();
      g.moveTo(mx, my);
      g.quadraticCurveTo(lerp(mx, hx, 0.6) + (R() - 0.5) * 5 * s, lerp(my, hy, 0.6) - 2 * s, hx + (R() - 0.5) * 7 * s, hy - (1 + R() * 3) * s);
      g.stroke();
    }
  }
  // Ten sam obiekt w tym samym miejscu rysujemy tylko raz.
  const CACHE = new Map();
  const cached = (kind, fn) => (gx, gy, k = 1) => {
    const key = `${kind}:${Math.round(gx * 1000)}:${Math.round(gy * 1000)}:${Math.round(k * 1000)}`;
    let s = CACHE.get(key);
    if (s === undefined) {
      s = fn(gx, gy, k);
      CACHE.set(key, s);
    }
    return s;
  };

  // ---------- kształty ----------
  // Kępa liści: obłok o falistym brzegu (n wypukłości), promienie rx, ry.
  function clumpTo(p, cx, cy, rx, ry, R, n = 7, jag = 0.3) {
    const a0 = R() * TAU;
    const P = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + (R() - 0.5) * 0.7) / n) * TAU;
      const r = 1 - jag / 2 + R() * jag;
      P.push(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r);
    }
    p.moveTo(P[0], P[1]);
    for (let i = 0; i < n; i++) {
      const j = ((i + 1) % n) * 2;
      const b = 1.3 + R() * 0.35;
      const mx = (P[i * 2] + P[j]) / 2;
      const my = (P[i * 2 + 1] + P[j + 1]) / 2;
      p.quadraticCurveTo(cx + (mx - cx) * b, cy + (my - cy) * b, P[j], P[j + 1]);
    }
    p.closePath();
  }
  // Gładka linia przez punkty (Catmull-Rom zamieniony na krzywe Béziera).
  function smoothTo(p, P, closed = true) {
    const n = P.length;
    const gp = (i) => (closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)]);
    p.moveTo(P[0][0], P[0][1]);
    const m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const p0 = gp(i - 1);
      const p1 = gp(i);
      const p2 = gp(i + 1);
      const p3 = gp(i + 2);
      p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
    if (closed) p.closePath();
  }
  // Normalne do łamanej (w prawo od kierunku w górę).
  function normals(P) {
    return P.map((p, i) => {
      const a = P[Math.max(0, i - 1)];
      const b = P[Math.min(P.length - 1, i + 1)];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
    });
  }
  // Konar albo pień: linia środkowa P i grubości W -> kształt; kora z gradientem i bruzdami.
  function bark(g, P, W, sp, R, s, o = {}) {
    const Nn = normals(P);
    const L = P.map((p, i) => [p[0] + (Nn[i][0] * W[i]) / 2, p[1] + (Nn[i][1] * W[i]) / 2]);
    const Rt = P.map((p, i) => [p[0] - (Nn[i][0] * W[i]) / 2, p[1] - (Nn[i][1] * W[i]) / 2]);
    const path = new Path2D();
    smoothTo(path, [...L, ...Rt.slice().reverse()]);
    let x0 = Infinity;
    let x1 = -Infinity;
    for (const q of L.concat(Rt)) {
      x0 = Math.min(x0, q[0]);
      x1 = Math.max(x1, q[0]);
    }
    // światło z prawej: jasny pas przy prawym brzegu, cień po lewej
    const pal = BARK[sp];
    const gr = g.createLinearGradient(x0, 0, x1, 0);
    [0, 0.3, 0.68, 0.85, 1].forEach((o, i) => gr.addColorStop(o, pal[i]));
    g.fillStyle = gr;
    g.fill(path);
    g.save();
    g.clip(path);
    // bruzdy kory wzdłuż konaru: ciemne po całości, jasne grzbiety po stronie słońca
    let len = 0;
    for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    const wav = W.reduce((a, b) => a + b, 0) / W.length;
    const n = Math.round(((len * wav) / (s * s)) * (o.fis ?? 0.35));
    for (let i = 0; i < n; i++) {
      const u = R() * (P.length - 1);
      const k0 = Math.min(P.length - 2, Math.floor(u));
      const t = u - k0;
      const px = lerp(P[k0][0], P[k0 + 1][0], t);
      const py = lerp(P[k0][1], P[k0 + 1][1], t);
      const ww = lerp(W[k0], W[k0 + 1], t);
      const nx = lerp(Nn[k0][0], Nn[k0 + 1][0], t);
      const ny = lerp(Nn[k0][1], Nn[k0 + 1][1], t);
      const ac = (R() - 0.5) * 0.98;
      const qx = px + nx * ac * ww;
      const qy = py + ny * ac * ww;
      const fl = (1.2 + R() * (o.flen ?? 3)) * s;
      const tw = (R() - 0.5) * (o.twist ?? 0.6);
      const tx = -ny + nx * tw;
      const ty = nx + ny * tw;
      const light = ac > 0.12 && R() < 0.55;
      g.strokeStyle = light ? (o.hi ?? 'rgba(226,216,192,.42)') : (o.lo ?? 'rgba(28,22,16,.5)');
      g.lineWidth = (0.3 + R() * 0.45) * s;
      g.beginPath();
      g.moveTo(qx - (tx * fl) / 2, qy - (ty * fl) / 2);
      g.lineTo(qx + (tx * fl) / 2, qy + (ty * fl) / 2);
      g.stroke();
    }
    if (o.cracks) {
      // poziome pęknięcia między płytami kory
      const nc = Math.round(((len * wav) / (s * s)) * o.cracks * 0.3);
      for (let i = 0; i < nc; i++) {
        const u = R() * (P.length - 1);
        const k0 = Math.min(P.length - 2, Math.floor(u));
        const t = u - k0;
        const ww = lerp(W[k0], W[k0 + 1], t);
        const nx = lerp(Nn[k0][0], Nn[k0 + 1][0], t);
        const ny = lerp(Nn[k0][1], Nn[k0 + 1][1], t);
        const ac = (R() - 0.5) * 0.8;
        const qx = lerp(P[k0][0], P[k0 + 1][0], t) + nx * ac * ww;
        const qy = lerp(P[k0][1], P[k0 + 1][1], t) + ny * ac * ww;
        const cl = (0.15 + R() * 0.3) * ww;
        g.strokeStyle = 'rgba(24,13,8,.6)';
        g.lineWidth = (0.35 + R() * 0.3) * s;
        g.beginPath();
        g.moveTo(qx - (nx * cl) / 2, qy - (ny * cl) / 2);
        g.lineTo(qx + (nx * cl) / 2, qy + (ny * cl) / 2 + (R() - 0.5) * 0.5 * s);
        g.stroke();
      }
    }
    if (o.patches) {
      // łuszcząca się kora platana: jasne i oliwkowe płaty
      for (let i = 0; i < o.patches; i++) {
        const u = R() * (P.length - 1);
        const k0 = Math.min(P.length - 2, Math.floor(u));
        const t = u - k0;
        const ww = lerp(W[k0], W[k0 + 1], t);
        const px = lerp(P[k0][0], P[k0 + 1][0], t) + (R() - 0.4) * ww * 0.7;
        const py = lerp(P[k0][1], P[k0 + 1][1], t);
        const lit = px > lerp(P[k0][0], P[k0 + 1][0], t);
        const c = pick(R, lit ? ['rgba(200,192,160,.7)', 'rgba(170,166,134,.65)', 'rgba(186,172,136,.6)', 'rgba(120,120,94,.55)'] : ['rgba(130,126,100,.55)', 'rgba(96,96,74,.55)', 'rgba(150,142,112,.5)']);
        const p = new Path2D();
        clumpTo(p, px, py, (0.6 + R() * 1.0) * s, (0.8 + R() * 1.3) * s, R, 5, 0.5);
        g.fillStyle = c;
        g.fill(p);
      }
    }
    g.restore();
    return path;
  }
  // Miękka elipsa (cień, ciemne wnętrze): gradient promienisty spłaszczony do elipsy.
  function soft(g, cx, cy, rx, ry, rgb, a) {
    if (rx <= 0 || ry <= 0) return;
    g.save();
    g.translate(cx, cy);
    g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.5, `rgba(${rgb},${a * 0.62})`);
    gr.addColorStop(0.8, `rgba(${rgb},${a * 0.2})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, rx, 0, TAU);
    g.fill();
    g.restore();
  }
  // Cień drzewa na ziemi: ciemne jądro przy pniu, smuga pnia i miękki cień korony padający w lewo.
  function treeShadow(g, x, y, s, rx, off, core) {
    soft(g, x - off, y + 0.6 * s, rx, rx * 0.4, '29,23,11', 0.3);
    if (off > rx * 0.7) soft(g, x - off * 0.5, y + 0.6 * s, off * 0.55, 2.2 * s, '29,23,11', 0.3);
    soft(g, x - 1.5 * s, y + 0.6 * s, core * s, core * 0.4 * s, '18,13,5', 0.55);
  }
  // Kępka trawy u podstawy: zakrywa styk pnia albo kamienia z ziemią.
  function tuft(g, x, y, s, R, n = 6, spread = 7) {
    for (let i = 0; i < n; i++) {
      const bx = x + (R() - 0.5) * spread * 2 * s;
      const by = y + (R() * 2.2 - 0.3) * s;
      const h = (2.2 + R() * 3.4) * s;
      const lean = (R() - 0.5) * 2.6 * s;
      g.fillStyle = pick(R, GRASS);
      g.beginPath();
      g.moveTo(bx - 0.65 * s, by);
      g.quadraticCurveTo(bx + lean * 0.3, by - h * 0.6, bx + lean, by - h);
      g.quadraticCurveTo(bx + lean * 0.3 + 0.35 * s, by - h * 0.5, bx + 0.65 * s, by);
      g.closePath();
      g.fill();
    }
  }

  // ---------- korony ----------
  // Liście jednej kępy: pozycje w obrysie (kilka wystaje poza brzeg), od tyłu do przodu.
  function leafSpots(it, n, R) {
    const L = [];
    for (let i = 0; i < n; i++) {
      const a = R() * TAU;
      const d = Math.sqrt(R()) * 1.22;
      const dx = Math.cos(a) * d;
      const dy = Math.sin(a) * d;
      L.push({ x: it.cx + dx * it.rx, y: it.cy + dy * it.ry, dx, dy, lz: Math.sqrt(Math.max(0, 1 - Math.min(1, d * d))) });
    }
    return L.sort((p, q) => p.lz - q.lz);
  }
  // Jasność liścia: jasność kępy plus światło na kuli kępy w miejscu liścia (prawa góra jaśniej).
  function leafV(it, lf, R, jit) {
    const nx = it.N[0] + lf.dx * 0.9;
    const ny = it.N[1] + lf.lz * 0.6;
    const nz = it.N[2] - lf.dy * 0.9;
    const l = Math.hypot(nx, ny, nz) || 1;
    const lam = Math.max(0, (nx * LV[0] + ny * LV[1] + nz * LV[2]) / l);
    return it.v + (lam - it.lam) * 0.8 + (R() - 0.5) * jit - (1 - lf.lz) * 0.1;
  }
  // Liście jednej kępy zbieramy w kilka ścieżek wg jasności (jedno wypełnienie na odcień zamiast na liść).
  const TONES = new Map();
  const toneQ = (pal, key, q, extra, mix = 0.36) => {
    const id = `${key}:${q}:${extra || ''}:${mix}`;
    let c = TONES.get(id);
    if (!c) {
      let a = toneA(pal, q / 24);
      if (extra) a = mixA(a, extra, mix);
      c = css(a);
      TONES.set(id, c);
    }
    return c;
  };
  function buckets() {
    const m = new Map();
    return {
      at(k) {
        let p = m.get(k);
        if (!p) {
          p = new Path2D();
          m.set(k, p);
        }
        return p;
      },
      each(fn) {
        for (const [k, p] of [...m.entries()].sort((x, y) => x[0] - y[0])) fn(k, p);
      },
    };
  }
  const leafEllipse = (p, x, y, rx, ry, a) => {
    p.moveTo(x + rx * Math.cos(a), y + rx * Math.sin(a));
    p.ellipse(x, y, rx, ry, a, 0, TAU);
  };
  // Malarze liści dla gatunków.
  const LEAVES = {
    // liść lancetowaty (oliwka, mirt, mastyks): wąska elipsa pod losowym kątem; część pokazuje srebrzysty spód
    blade(g, pal, it, R, s, o) {
      const n = Math.round(((it.rx * it.ry) / (s * s)) * (o.density ?? 1));
      const B = buckets();
      for (const lf of leafSpots(it, n, R)) {
        const q = clamp(Math.round(leafV(it, lf, R, o.ljit ?? 0.16) * 24), 0, 24);
        const sil = o.silver && R() < o.silver ? 100 : 0;
        leafEllipse(B.at(q + sil), lf.x, lf.y, (o.len ?? 1) * s * (0.75 + R() * 0.5), (o.wid ?? 0.3) * s * (0.8 + R() * 0.4), R() * Math.PI);
      }
      const key = o.pk || 'x';
      const silv = o.silver ? hexA(o.silverC || '#b2b6a0') : null;
      B.each((k, p) => {
        g.fillStyle = k >= 100 ? toneQ(pal, key, k - 100, silv) : toneQ(pal, key, k);
        g.fill(p);
      });
    },
    // liść szeroki (platan): okrągławy, z jaśniejszym odblaskiem od słońca; część już żółknie (koniec lata)
    round(g, pal, it, R, s, o) {
      const n = Math.round(((it.rx * it.ry) / (s * s)) * (o.density ?? 0.6));
      const B = buckets();
      const yel = o.yellow ?? 0;
      for (const lf of leafSpots(it, n, R)) {
        const v = leafV(it, lf, R, o.ljit ?? 0.14);
        const r = (o.len ?? 0.8) * s * (0.75 + R() * 0.5);
        const a = R() * Math.PI;
        const q = clamp(Math.round(v * 24), 0, 24);
        leafEllipse(B.at(yel && R() < yel ? q + 200 : q), lf.x, lf.y, r, r * 0.72, a);
        if (v > 0.55 && R() < 0.6) leafEllipse(B.at(clamp(Math.round((v + 0.08) * 24), 0, 22) + 50), lf.x + r * 0.25, lf.y - r * 0.2, r * 0.5, r * 0.34, a);
      }
      const key = o.pk || 'x';
      const yc = hexA(o.yellowC || '#a89a50');
      B.each((k, p) => {
        g.fillStyle = k >= 200 ? toneQ(pal, key, k - 200, yc, 0.55) : toneQ(pal, key, k % 50);
        g.fill(p);
      });
    },
    // igły pinii: pęczki krótkich kresek rozchodzących się w górę i na boki
    needle(g, pal, it, R, s, o) {
      const n = Math.round(((it.rx * it.ry) / (s * s)) * (o.density ?? 0.3));
      const B = buckets();
      for (const lf of leafSpots(it, n, R)) {
        const v = leafV(it, lf, R, o.ljit ?? 0.14);
        const k = 5 + Math.floor(R() * 4);
        for (let j = 0; j < k; j++) {
          const a = -Math.PI / 2 + (j / (k - 1) - 0.5) * 2.6 + (R() - 0.5) * 0.4;
          const L = (1.3 + R() * 1.1) * s;
          const p = B.at(clamp(Math.round((v + Math.cos(a) * 0.08 + (R() - 0.5) * 0.08) * 24), 0, 24));
          p.moveTo(lf.x, lf.y + 0.4 * s);
          p.lineTo(lf.x + Math.cos(a) * L, lf.y + 0.4 * s + Math.sin(a) * L * 0.75);
        }
      }
      g.lineWidth = 0.42 * s;
      const key = o.pk || 'x';
      B.each((k, p) => {
        g.strokeStyle = toneQ(pal, key, k);
        g.stroke(p);
      });
    },
    // łuski cyprysa: gęste, krótkie pionowe pędy
    scale(g, pal, it, R, s, o) {
      const n = Math.round(((it.rx * it.ry) / (s * s)) * (o.density ?? 1.2));
      const B = buckets();
      for (const lf of leafSpots(it, n, R)) {
        const v = leafV(it, lf, R, o.ljit ?? 0.16);
        const L = (1.2 + R() * 1.6) * s;
        const lean = (R() - 0.5) * 0.5 * s;
        const p = B.at(clamp(Math.round(v * 24), 0, 24));
        p.moveTo(lf.x - lean, lf.y + L / 2);
        p.lineTo(lf.x + lean, lf.y - L / 2);
      }
      g.lineWidth = 0.55 * s;
      const key = o.pk || 'x';
      B.each((k, p) => {
        g.strokeStyle = toneQ(pal, key, k);
        g.stroke(p);
      });
    },
  };

  // Korona z kęp liści rozłożonych na elipsoidach (masach). Masa: { X, Y, Z: środek względem stopy pnia
  // (Y do widza, Z w górę), a, b, c: promienie, n: liczba kęp, r: [min, max], tone, core: jasność ciemnego wnętrza }.
  // Rzut ukośny jak na mapie: ekran = (x + X, y + Y/2 - Z), głębia = Y + Z/2.
  // Światło liczymy z normalnej całej korony (spójna bryła) zmieszanej z normalną masy, plus niebo z góry.
  function crownItems(x, y, R, masses, o = {}) {
    const sq = o.squash ?? 0.84;
    const amb = o.amb ?? 0.2;
    const dif = o.dif ?? 0.66;
    const sky = o.sky ?? 0.12;
    const jit = o.jit ?? 0.08;
    const gw = o.global ?? 0.72;
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    let z0 = Infinity;
    let z1 = -Infinity;
    for (const m of masses) {
      x0 = Math.min(x0, m.X - m.a); x1 = Math.max(x1, m.X + m.a);
      y0 = Math.min(y0, m.Y - m.b); y1 = Math.max(y1, m.Y + m.b);
      z0 = Math.min(z0, m.Z - m.c); z1 = Math.max(z1, m.Z + m.c);
    }
    const G = { X: (x0 + x1) / 2, Y: (y0 + y1) / 2, Z: (z0 + z1) / 2, a: (x1 - x0) / 2, b: (y1 - y0) / 2, c: (z1 - z0) / 2 };
    const items = [];
    for (const m of masses) {
      const mx = x + m.X;
      const my = y + 0.5 * m.Y - m.Z;
      const md = m.Y + 0.5 * m.Z;
      if (m.core != null) items.push({ d: md - m.b * 0.95, core: true, cx: mx, cy: my + m.c * 0.1, rx: m.a * 0.82, ry: m.c * 0.8, v: m.core, lam: 0.5, N: [0.3, 0.5, 0.8] });
      for (let i = 0; i < m.n; i++) {
        const nz = R() * 2 - 1;
        const ph = R() * TAU;
        const rr = Math.sqrt(1 - nz * nz);
        const nx = rr * Math.cos(ph);
        let ny = rr * Math.sin(ph);
        if (ny < 0 && R() < 0.65) ny = -ny; // więcej kęp z przodu
        const sh = 0.8 + R() * 0.22;
        const PX = m.X + nx * m.a * sh;
        const PY = m.Y + ny * m.b * sh;
        const PZ = m.Z + nz * m.c * sh;
        let ux = (PX - G.X) / G.a;
        let uy = (PY - G.Y) / G.b;
        let uz = (PZ - G.Z) / G.c;
        const ul = Math.hypot(ux, uy, uz) || 1;
        ux = (ux / ul) * gw + nx * (1 - gw);
        uy = (uy / ul) * gw + ny * (1 - gw);
        uz = (uz / ul) * gw + nz * (1 - gw);
        const vl = Math.hypot(ux, uy, uz) || 1;
        ux /= vl; uy /= vl; uz /= vl;
        const lam = Math.max(0, ux * LV[0] + uy * LV[1] + uz * LV[2]);
        const v = amb + dif * lam + sky * uz + (sh - 0.9) * 1.2 + (m.tone || 0) + (R() - 0.5) * 2 * jit;
        const r = lerp(m.r[0] * 0.8, m.r[1] * 1.08, R() * R() * 0.6 + R() * 0.4);
        items.push({ d: PY + 0.5 * PZ, cx: x + PX, cy: y + 0.5 * PY - PZ, rx: r, ry: r * sq, v, lam, N: [ux, uy, uz] });
      }
    }
    return items.sort((p, q) => p.d - q.d);
  }
  function crown(g, items, R, sp, o = {}) {
    const pal = PAL[sp];
    const nb = o.bumps ?? 7;
    const jag = o.jag ?? 0.3;
    const leaf = LEAVES[o.leaf || 'blade'];
    for (const it of items) {
      // podkład kępy: ciemniejsze wnętrze; światło niosą liście, które wystają poza obrys
      const p = new Path2D();
      const kk = it.core ? 1 : 0.86;
      clumpTo(p, it.cx, it.cy, it.rx * kk, it.ry * kk, R, it.core ? 10 : nb, it.core ? 0.22 : jag);
      const gr = g.createRadialGradient(it.cx + 0.4 * it.rx, it.cy - 0.44 * it.ry, 0, it.cx - 0.08 * it.rx, it.cy + 0.08 * it.ry, 1.24 * Math.max(it.rx, it.ry));
      gr.addColorStop(0, tone(pal, it.v - 0.02));
      gr.addColorStop(0.5, tone(pal, it.v - 0.1));
      gr.addColorStop(1, tone(pal, it.v - 0.22));
      g.fillStyle = gr;
      g.fill(p);
      leaf(g, pal, it, R, o.s ?? 1, it.core ? { ...o, pk: sp, density: (o.density ?? 1) * 0.55, silver: 0 } : { ...o, pk: sp });
    }
  }
  // Prostokąt obejmujący kępy korony (liście wystają do ~1.35 promienia).
  function itemsBox(items, extra = 1.35) {
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const it of items) {
      x0 = Math.min(x0, it.cx - it.rx * extra);
      x1 = Math.max(x1, it.cx + it.rx * extra);
      y0 = Math.min(y0, it.cy - it.ry * extra);
      y1 = Math.max(y1, it.cy + it.ry * extra);
    }
    return [x0, y0, x1, y1];
  }

  // ---------- drzewa ----------
  // Oliwka: szeroka, srebrzystozielona, ażurowa korona z kilku poduch i krótki, gruby, sękaty pień.
  function olive(gx, gy, k = 1) {
    const R = rngAt(gx, gy, 11);
    const [x, y] = iso(gx, gy);
    const s = k;
    const H = (46 + R() * 8) * s;
    const lean = (R() - 0.5) * 7 * s;
    const cz = H * 0.6;
    const masses = [{ X: lean, Y: 0, Z: cz, a: 11.5 * s, b: 9.5 * s, c: 8.5 * s, n: 12, r: [3.2 * s, 4.6 * s], core: 0.12 }];
    const nM = 4 + Math.floor(R() * 2);
    const t0 = R() * TAU;
    for (let i = 0; i < nM; i++) {
      const t = t0 + (i / nM) * TAU + (R() - 0.5) * 0.7;
      const rho = (11 + R() * 4) * s;
      masses.push({
        X: lean + Math.cos(t) * rho * 1.25, Y: Math.sin(t) * rho * 0.75, Z: cz + (R() - 0.45) * 8 * s - Math.sin(t) * 2 * s,
        a: (7.5 + R() * 3) * s, b: (6.5 + R() * 2.5) * s, c: (5.5 + R() * 2.5) * s, n: 7 + Math.floor(R() * 4), r: [2.9 * s, 4.2 * s],
        tone: (R() - 0.5) * 0.08, core: R() < 0.6 ? 0.3 : null,
      });
    }
    masses.push({ X: lean + (R() - 0.5) * 8 * s, Y: -2 * s, Z: cz + 9.5 * s, a: 8.5 * s, b: 7 * s, c: 5.5 * s, n: 8, r: [2.9 * s, 4 * s], core: 0.32 });
    // pień: gruba, skręcona karpa, która zaraz rozchodzi się w 2-3 konary
    const fork = [x + lean * 0.4 + (R() - 0.5) * 2 * s, y - cz * 0.42];
    const ph = R() * TAU;
    const P = [];
    const W = [];
    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      P.push([lerp(x, fork[0], t) + Math.sin(t * 4 + ph) * 1.4 * s, lerp(y + 0.6 * s, fork[1], t)]);
      W.push(lerp(13, 8.5, Math.pow(t, 0.6)) * s * (1 + Math.sin(t * 8 + ph * 2) * 0.1) * (t > 0.85 ? 1.15 : 1));
    }
    const side = masses.slice(1, -1).sort((a, b) => a.X - b.X);
    const limbs = [side[0], side[side.length - 1], side[Math.floor(side.length / 2)]].map((m) => {
      const ex = x + m.X * 0.88;
      const ey = y + 0.5 * m.Y - m.Z * 0.97;
      const st = [fork[0] + (m.X - lean) * 0.08, fork[1] + 2 * s];
      return [[st, [lerp(st[0], ex, 0.5) + (R() - 0.5) * 3 * s, lerp(st[1], ey, 0.5) + (R() - 0.3) * 2 * s], [ex, ey]], [6 * s, 3.8 * s, 1.6 * s]];
    });
    const hollow = R() < 0.55 ? 1 + Math.floor(R() * 3) : -1;
    const off = cz * 0.45;
    const CO = { s, squash: 0.8, bumps: 7, jag: 0.34, amb: 0.2, dif: 0.64, leaf: 'blade', density: 2.0, len: 1.0, wid: 0.42, silver: 0.07, silverC: '#b2b6a0', ljit: 0.3 };
    const items = crownItems(x, y, R, masses, CO);
    const bb = itemsBox(items);
    // prześwity: dwa na konarach (widać w nich ciemne gałęzie), reszta przy zewnętrznych kępach
    const HO = limbs.slice(0, 2).map(([LP]) => {
      const t = 0.45 + R() * 0.35;
      return [lerp(LP[1][0], LP[2][0], t), lerp(LP[1][1], LP[2][1], t), (2.2 + R() * 1.4) * s];
    });
    HO.push(...holeSpots(items, x + lean, y - cz, 3 + Math.floor(R() * 4), R, s, 1.8, 3.4));
    return paint(Math.min(bb[0], x - off - 21 * s), bb[1] - 1, Math.max(bb[2], x + 10 * s), y + 7 * s, (g, cv) => {
      treeShadow(g, x, y, s, 23 * s, off, 9);
      // od tyłu: ciemne wnętrze korony, konary na jego tle, pień; liście na osobnej warstwie z prześwitami
      crown(g, items.filter((it) => it.core), R, 'olv', CO);
      const lp = new Path2D();
      for (const [LP, LW] of limbs) lp.addPath(bark(g, LP, LW, 'olv', R, s, { fis: 0.3 }));
      // konary pod koroną leżą w jej cieniu: ciemniej ku górze
      g.save();
      g.clip(lp);
      const sh = g.createLinearGradient(0, y - cz - 4 * s, 0, fork[1] + 3 * s);
      sh.addColorStop(0, 'rgba(22,20,12,.7)');
      sh.addColorStop(0.65, 'rgba(22,20,12,.35)');
      sh.addColorStop(1, 'rgba(22,20,12,0)');
      g.fillStyle = sh;
      g.fillRect(x - 40 * s, y - H - 10 * s, 80 * s, H + 10 * s);
      g.restore();
      bark(g, P, W, 'olv', R, s, { fis: 0.45, twist: 0.9, flen: 4 });
      if (hollow > 0) {
        const p = new Path2D();
        clumpTo(p, P[hollow][0] - W[hollow] * 0.06, P[hollow][1], W[hollow] * 0.13, W[hollow] * 0.42, R, 6, 0.3);
        g.fillStyle = 'rgba(30,25,19,.9)';
        g.fill(p);
      }
      soft(g, fork[0] + 1 * s, fork[1] - 4 * s, 12 * s, 5 * s, '18,13,5', 0.4);
      innerLimbs(g, [fork[0], fork[1] - 5 * s], HO.slice(2), 1.1 * s, s, R);
      const L = layer(cv, (l) => crown(l, items.filter((it) => !it.core), R, 'olv', CO));
      holes(L.getContext('2d'), HO, R);
      stamp(g, L);
      tuft(g, x, y, s, R, 5, 7);
    });
  }

  // Cyprys: smukła, ciemna kolumna z pionowych pęków, zwężona u dołu i ostro zakończona; prawy bok w słońcu.
  function cypress(gx, gy, k = 1) {
    const R = rngAt(gx, gy, 23);
    const [x, y] = iso(gx, gy);
    const s = k;
    const H = (78 + R() * 15) * s;
    const W = (6.8 + R() * 1.6) * s;
    const lean = (R() - 0.5) * 4 * s;
    const ph = R() * TAU;
    const bulge = R() * 0.5;
    const hw = (t) => {
      const base = t < 0.3 ? 0.62 + 0.38 * Math.sin(((t / 0.3) * Math.PI) / 2) : Math.pow(Math.max(0, 1 - Math.pow((t - 0.3) / 0.7, 1.6)), 0.85);
      return W * base * (1 + Math.sin(t * 11 + ph) * 0.05 + bulge * 0.08 * Math.sin(t * 5 + ph));
    };
    const cxAt = (t) => x + lean * t * t + Math.sin(t * 4 + ph) * 0.7 * s;
    const z0 = 3.2 * s;
    const zAt = (t) => lerp(z0, H, t);
    const left = [];
    const right = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const w = hw(t) * (0.9 + R() * 0.12);
      right.push([cxAt(t) + w, y - zAt(t)]);
      left.push([cxAt(t) - w * 0.96, y - zAt(t)]);
    }
    const items = [];
    for (let z = z0 + 2 * s; z < H - 1.5 * s; z += 3.3 * s) {
      const t = (z - z0) / (H - z0);
      const half = hw(t);
      const cnt = Math.max(1, Math.round(half / (2.4 * s)));
      for (let j = 0; j <= cnt; j++) {
        const uu = clamp((j / cnt) * 2 - 1 + (R() - 0.5) * 0.35, -1, 1);
        const rx = (1.8 + R() * 1.2) * s * (0.55 + 0.45 * Math.min(1, half / W));
        const nzv = t > 0.7 ? (t - 0.7) * 2 : 0;
        const nyv = Math.sqrt(Math.max(0, 1 - uu * uu));
        const nl = Math.hypot(uu, nyv, nzv) || 1;
        const N = [uu / nl, nyv / nl, nzv / nl];
        const lam = Math.max(0, 0.75 * uu + 0.35 * nyv + 0.3 * nzv);
        items.push({ d: nyv + R() * 0.15, cx: cxAt(t) + uu * half * 0.84, cy: y - z + (R() - 0.5) * 2 * s, rx, ry: rx * (1.45 + R() * 0.55), v: 0.15 + 0.8 * lam + (R() - 0.5) * 0.14, lam: Math.max(0, N[0] * LV[0] + N[1] * LV[1] + N[2] * LV[2]), N });
      }
    }
    items.sort((p, q) => p.d - q.d);
    const off = H * 0.3;
    return paint(x - off - 15 * s - 2, y - H - 5 * s, x + W + 6 * s, y + 8 * s, (g) => {
      treeShadow(g, x, y, s, 14 * s, off, 6);
      bark(g, [[x, y + 0.6 * s], [x, y - z0 - 4 * s]], [3.4 * s, 2.4 * s], 'cyp', R, s, { fis: 0.4 });
      const core = new Path2D();
      smoothTo(core, [...right, ...left.slice().reverse()]);
      const cg = g.createLinearGradient(x - W, 0, x + W, 0);
      cg.addColorStop(0, '#101910');
      cg.addColorStop(0.5, '#1b2b1b');
      cg.addColorStop(1, '#2e4429');
      g.fillStyle = cg;
      g.fill(core);
      const pal = PAL.cyp;
      for (const it of items) {
        const p = new Path2D();
        clumpTo(p, it.cx, it.cy, it.rx, it.ry, R, 6, 0.32);
        const gr = g.createRadialGradient(it.cx + 0.4 * it.rx, it.cy - 0.44 * it.ry, 0, it.cx - 0.08 * it.rx, it.cy + 0.08 * it.ry, 1.24 * it.ry);
        gr.addColorStop(0, tone(pal, it.v + 0.14));
        gr.addColorStop(0.5, tone(pal, it.v));
        gr.addColorStop(1, tone(pal, it.v - 0.16));
        g.fillStyle = gr;
        g.fill(p);
        LEAVES.scale(g, pal, it, R, s, { density: 1.1, ljit: 0.24, pk: 'cyp' });
      }
      // czubek: kilka sterczących pędów
      const tip = [cxAt(1), y - H];
      for (let i = 0; i < 3; i++) {
        const p = new Path2D();
        clumpTo(p, tip[0] + (R() - 0.5) * 2 * s, tip[1] + (1.5 + R() * 3) * s, 1 * s, 2.4 * s, R, 5, 0.3);
        g.fillStyle = tone(pal, 0.35 + R() * 0.25);
        g.fill(p);
      }
      tuft(g, x, y, s, R, 4, 4.5);
    });
  }

  // Platan (duże drzewo liściaste): gruby pień z łaciatą korą, szeroka kopuła z wielu płatów.
  function oak(gx, gy, k = 1) {
    const R = rngAt(gx, gy, 37);
    const [x, y] = iso(gx, gy);
    const s = k;
    const H = (72 + R() * 14) * s;
    const Wc = (30 + R() * 6) * s;
    const lean = (R() - 0.5) * 7 * s;
    const cz = H * 0.6;
    const ch = H * 0.3;
    const masses = [{ X: lean, Y: 0, Z: cz, a: Wc * 0.6, b: Wc * 0.55, c: ch * 0.8, n: 18, r: [4.2 * s, 6.2 * s], core: 0.2 }];
    const nL = 6 + Math.floor(R() * 2);
    for (let i = 0; i < nL; i++) {
      const al = Math.PI * (-0.08 + (1.16 * (i + 0.5 + (R() - 0.5) * 0.5)) / nL);
      masses.push({
        X: lean + Math.cos(al) * Wc * 0.6, Y: (R() - 0.4) * 12 * s, Z: cz + Math.sin(al) * ch * 0.7 - 2 * s,
        a: (10 + R() * 4) * s, b: (9 + R() * 3) * s, c: (8.5 + R() * 3) * s, n: 10 + Math.floor(R() * 4), r: [3.8 * s, 5.6 * s], tone: (R() - 0.5) * 0.08,
      });
    }
    masses.push({ X: lean - Wc * 0.34, Y: 10 * s, Z: cz - ch * 0.32, a: 10 * s, b: 8 * s, c: 7 * s, n: 8, r: [3.6 * s, 5.2 * s], tone: -0.02 });
    masses.push({ X: lean + Wc * 0.36, Y: 9 * s, Z: cz - ch * 0.28, a: 10 * s, b: 8 * s, c: 7 * s, n: 8, r: [3.6 * s, 5.2 * s], tone: 0 });
    // krótki, masywny pień z rozszerzoną nasadą rozwidla się nisko (ok. 1/4 wysokości) w 3-4 grube konary
    const fork = [x + lean * 0.35, y - H * 0.25];
    const P = [];
    const W = [];
    const prof = [1.42, 1.06, 0.9, 0.86, 0.92, 1.08];
    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      P.push([lerp(x, fork[0], t) + Math.sin(t * 3 + R()) * 0.9 * s, lerp(y + 0.6 * s, fork[1], t)]);
      W.push(11 * s * prof[i] * (0.95 + R() * 0.1));
    }
    const ring = masses.slice(1, nL + 1).sort((a, b) => a.X - b.X);
    const targets = [ring[0], ring[Math.floor(ring.length / 2)], ring[ring.length - 1]];
    if (R() < 0.6) targets.push(masses[nL + 1 + Math.floor(R() * 2)]);
    targets.sort((a, b) => a.X - b.X);
    const limbs = targets.map((m, i) => {
      // konary wznoszą się stromo w głąb korony (litera V/W), nie rozkładają na boki jak czasza
      const ex = x + lean + (m.X - lean) * 0.55;
      const ey = y + 0.5 * m.Y - m.Z * 0.98;
      const u = targets.length > 1 ? i / (targets.length - 1) - 0.5 : 0;
      const st = [fork[0] + u * 6 * s, fork[1] + 3 * s];
      const mid = [lerp(st[0], ex, 0.45) + (R() - 0.5) * 3 * s, lerp(st[1], ey, 0.45) + (R() - 0.5) * 3 * s];
      return [[st, mid, [ex, ey]], [(7 - Math.abs(u) * 2) * s, 4.6 * s, 2.2 * s]];
    });
    const off = cz * 0.45;
    const CO = { s, squash: 0.82, bumps: 8, jag: 0.3, amb: 0.2, leaf: 'round', density: 1.9, len: 0.85, ljit: 0.28, yellow: 0.05 };
    const items = crownItems(x, y, R, masses, CO);
    const bb = itemsBox(items);
    // prześwity: na konarach (widać w nich gałęzie) i przy brzegu korony
    const HO = limbs.slice(0, 3).map(([LP]) => {
      const t = 0.4 + R() * 0.35;
      return [lerp(LP[1][0], LP[2][0], t), lerp(LP[1][1], LP[2][1], t), (2.4 + R() * 1.6) * s];
    });
    HO.push(...holeSpots(items, x + lean, y - cz, 3 + Math.floor(R() * 3), R, s, 2, 3.8));
    const pBark = { fis: 0.16, patches: 4, hi: 'rgba(214,208,184,.32)', lo: 'rgba(40,38,28,.42)' };
    return paint(Math.min(bb[0], x - off - Wc * 0.9), bb[1] - 1, bb[2] + 1, y + 8 * s, (g, cv) => {
      treeShadow(g, x, y, s, Wc * 0.95, off, 11);
      // od tyłu: ciemne wnętrze korony, konary na jego tle, pień; liście na osobnej warstwie z prześwitami
      crown(g, items.filter((it) => it.core), R, 'pln', CO);
      const lp = new Path2D();
      for (const [LP, LW] of limbs) lp.addPath(bark(g, LP, LW, 'pln', R, s, pBark));
      // konary pod koroną leżą w jej cieniu: ciemniej ku górze
      g.save();
      g.clip(lp);
      const sh = g.createLinearGradient(0, y - cz, 0, fork[1] + 2 * s);
      sh.addColorStop(0, 'rgba(22,20,12,.72)');
      sh.addColorStop(0.7, 'rgba(22,20,12,.38)');
      sh.addColorStop(1, 'rgba(22,20,12,0)');
      g.fillStyle = sh;
      g.fillRect(x - Wc * 1.5, y - H, Wc * 3, H);
      g.restore();
      bark(g, P, W, 'pln', R, s, { ...pBark, patches: 14, flen: 2 });
      soft(g, fork[0], fork[1] - 5 * s, 15 * s, 5.5 * s, '18,13,5', 0.45);
      innerLimbs(g, [fork[0], fork[1] - 8 * s], HO.slice(3), 1.3 * s, s, R);
      const L = layer(cv, (l) => crown(l, items.filter((it) => !it.core), R, 'pln', CO));
      holes(L.getContext('2d'), HO, R);
      stamp(g, L);
      tuft(g, x, y, s, R, 6, 8);
    });
  }

  // Pinia (sosna śródziemnomorska): wysoki, pochylony pień o czerwonobrązowej korze i płaski parasol korony.
  function pine(gx, gy, k = 1) {
    const R = rngAt(gx, gy, 41);
    const [x, y] = iso(gx, gy);
    const s = k;
    const H = (84 + R() * 14) * s;
    // parasol szerszy niż drzewo jest wysokie nad pniem: płaska, rozłożysta korona
    const Wc = (40 + R() * 10) * s;
    const lean = (R() - 0.5) * 16 * s;
    const cz = H * 0.8;
    const masses = [{ X: lean, Y: 0, Z: cz + 2.5 * s, a: Wc * 0.55, b: Wc * 0.5, c: 5.5 * s, n: 18, r: [4 * s, 5.8 * s], core: 0.16 }];
    const nR = 6 + Math.floor(R() * 2);
    const t0 = R() * TAU;
    for (let i = 0; i < nR; i++) {
      const t = t0 + (i / nR) * TAU + (R() - 0.5) * 0.5;
      masses.push({
        X: lean + Math.cos(t) * Wc * 0.6, Y: Math.sin(t) * Wc * 0.5, Z: cz + (R() - 0.5) * 5 * s,
        a: (11 + R() * 4) * s, b: (10 + R() * 3) * s, c: (5 + R() * 2.5) * s, n: 9 + Math.floor(R() * 4), r: [3.6 * s, 5.2 * s], tone: (R() - 0.5) * 0.08,
      });
    }
    const fork = [x + lean * 0.8, y - H * 0.66];
    const bow = (R() - 0.5) * 6 * s;
    const P = [];
    const W = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      P.push([lerp(x, fork[0], Math.pow(t, 1.4)) + Math.sin(t * Math.PI) * bow + Math.sin(t * 7 + bow) * 0.6 * s, lerp(y + 0.6 * s, fork[1], t)]);
      W.push(lerp(7.6, 4.4, Math.pow(t, 0.7)) * s * (i === 0 ? 1.18 : 1));
    }
    const branches = [];
    for (const m of masses.slice(1)) {
      if (m.Y < -Wc * 0.35 && R() < 0.5) continue;
      const ex = x + m.X * 0.85;
      const ey = y + 0.5 * m.Y - (m.Z - m.c * 0.4);
      const st = [lerp(P[5][0], fork[0], 0.5), lerp(P[5][1], fork[1], 0.5)];
      branches.push([[st, [lerp(st[0], ex, 0.5), lerp(st[1], ey, 0.5) - 3 * s], [ex, ey]], [3.2 * s, 2.2 * s, 1.1 * s]]);
    }
    const off = cz * 0.42;
    const CO = { s, squash: 0.68, bumps: 9, jag: 0.45, amb: 0.2, sky: 0.22, global: 0.78, leaf: 'needle', density: 0.5, ljit: 0.24 };
    const items = crownItems(x, y, R, masses, CO);
    const bb = itemsBox(items);
    const HO = holeSpots(items, x + lean, y - cz, 3 + Math.floor(R() * 3), R, s, 2, 3.6);
    return paint(Math.min(bb[0], x - off - Wc * 0.9), bb[1] - 1, bb[2] + 1, y + 7 * s, (g, cv) => {
      treeShadow(g, x, y, s, Wc * 0.95, off, 6);
      const pinBark = { fis: 0.42, flen: 3.4, twist: 0.4, cracks: 0.22, hi: 'rgba(170,118,82,.5)', lo: 'rgba(26,14,8,.6)' };
      crown(g, items.filter((it) => it.core), R, 'pin', CO);
      for (const [LP, LW] of branches) bark(g, LP, LW, 'pin', R, s, { ...pinBark, fis: 0.3 });
      bark(g, P, W, 'pin', R, s, pinBark);
      soft(g, fork[0], fork[1] - 8 * s, Wc * 0.7, 6 * s, '18,13,5', 0.45);
      innerLimbs(g, [fork[0], fork[1] - 3 * s], HO, 1.2 * s, s, R);
      const L = layer(cv, (l) => crown(l, items.filter((it) => !it.core), R, 'pin', CO));
      holes(L.getContext('2d'), HO, R);
      stamp(g, L);
      tuft(g, x, y, s, R, 5, 5);
    });
  }

  // Krzew makii (mastyks, mirt, szałwia): niska kopuła z gęstych kęp; czasem szarozielony albo kwitnący.
  function bush(gx, gy, k = 1) {
    const R = rngAt(gx, gy, 53);
    const [x, y] = iso(gx, gy);
    const s = k;
    const H = (18 + R() * 7) * s;
    const Wb = (11 + R() * 4) * s;
    const sp = R() < 0.3 ? 'bsg' : 'bsh';
    const masses = [{ X: 0, Y: 0, Z: H * 0.5, a: Wb * 0.62, b: Wb * 0.5, c: H * 0.42, n: 12, r: [2.4 * s, 3.5 * s], core: 0.2 }];
    const nM = 1 + Math.floor(R() * 3);
    for (let i = 0; i < nM; i++) {
      masses.push({ X: (R() - 0.5) * Wb * 1.2, Y: (R() - 0.3) * 6 * s, Z: H * (0.3 + R() * 0.15), a: Wb * (0.36 + R() * 0.15), b: Wb * 0.34, c: H * 0.3, n: 7, r: [2.2 * s, 3.2 * s], tone: (R() - 0.5) * 0.1 });
    }
    const bloom = sp === 'bsh' && R() < 0.3 ? pick(R, [['#b98184', '#d8aaa8'], ['#dcd6c6', '#f6f1e4'], ['#a87488', '#c999ab']]) : null;
    const off = H * 0.3;
    const CO = { s, squash: 0.85, bumps: 7, jag: 0.32, amb: 0.22, leaf: 'blade', density: 2.0, len: 0.85, wid: 0.4, ljit: 0.28 };
    const items = crownItems(x, y, R, masses, CO);
    const bb = itemsBox(items);
    return paint(Math.min(bb[0], x - off - Wb), bb[1] - 1, bb[2] + 1, y + 6 * s, (g) => {
      treeShadow(g, x, y, s, Wb * 1.05, off, (Wb / s) * 0.75);
      g.strokeStyle = '#3b2e1f';
      g.lineWidth = 0.8 * s;
      for (let i = 0; i < 4; i++) {
        const bx = x + (R() - 0.5) * Wb * 0.8;
        g.beginPath();
        g.moveTo(bx, y + 0.5 * s);
        g.lineTo(bx + (R() - 0.5) * 3 * s, y - H * 0.4);
        g.stroke();
      }
      crown(g, items, R, sp, CO);
      // kwitnący oleander albo mirt: drobne kwiaty na wierzchu
      if (bloom) {
        for (let i = 0; i < 9; i++) {
          const fx = x + (R() - 0.3) * Wb * 1.0;
          const fy = y - H * (0.5 + R() * 0.42);
          const r = (0.6 + R() * 0.4) * s;
          g.fillStyle = bloom[0];
          g.beginPath();
          g.arc(fx, fy, r, 0, TAU);
          g.fill();
          g.fillStyle = bloom[1];
          g.beginPath();
          g.arc(fx + 0.25 * s, fy - 0.25 * s, r * 0.55, 0, TAU);
          g.fill();
        }
      }
      tuft(g, x, y, s, R, 4, (Wb / s) * 0.6);
    });
  }

  // ---------- skały ----------
  // Siatka kuli: ośmiościan dzielony dwa razy (66 wierzchołków, 128 trójkątów, ściany zwrócone na zewnątrz).
  const SPHERE = (() => {
    const V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    let F = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
    for (let lev = 0; lev < 2; lev++) {
      const cache = new Map();
      const mid = (a, b) => {
        const key = a < b ? `${a}_${b}` : `${b}_${a}`;
        if (cache.has(key)) return cache.get(key);
        const m = V[a].map((v, i) => (v + V[b][i]) / 2);
        const l = Math.hypot(...m);
        V.push(m.map((v) => v / l));
        cache.set(key, V.length - 1);
        return V.length - 1;
      };
      const NF = [];
      for (const [a, b, c] of F) {
        const ab = mid(a, b);
        const bc = mid(b, c);
        const ca = mid(c, a);
        NF.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
      }
      F = NF;
    }
    return { V, F };
  })();
  // Bryła głazu: kula ścięta kilkoma płaszczyznami (płaskie ściany jak u łupanego wapienia), częściowo w ziemi.
  function boulderMesh(size, R) {
    const { V, F } = SPHERE;
    const a = size * (1 + R() * 0.25);
    const b = size * (0.8 + R() * 0.3);
    const c = size * (0.9 + R() * 0.32);
    const rot = R() * TAU;
    const cr = Math.cos(rot);
    const sr = Math.sin(rot);
    const planes = [];
    for (let i = 0; i < 7; i++) {
      const th = R() * TAU;
      const n = [Math.cos(th), Math.sin(th), i === 0 ? 1.2 : R() * 1.4 - 0.25];
      const l = Math.hypot(...n);
      planes.push({ n: n.map((v) => v / l), d: (i === 0 ? 0.62 : 0.55) + R() * 0.28 });
    }
    const P = V.map((v) => {
      let p = v.map((q) => q * (0.92 + R() * 0.16));
      for (const pl of planes) {
        const dd = p[0] * pl.n[0] + p[1] * pl.n[1] + p[2] * pl.n[2];
        if (dd > pl.d) p = p.map((q, i) => q - (dd - pl.d) * pl.n[i]);
      }
      const X = p[0] * a;
      const Y = p[1] * b;
      return [X * cr - Y * sr, X * sr + Y * cr, Math.max(p[2] * c, -c * 0.25) + c * 0.25];
    });
    const FN = [];
    const VN = P.map(() => [0, 0, 0]);
    for (const [i, j, l] of F) {
      const u = [P[j][0] - P[i][0], P[j][1] - P[i][1], P[j][2] - P[i][2]];
      const v = [P[l][0] - P[i][0], P[l][1] - P[i][1], P[l][2] - P[i][2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const q of [i, j, l]) for (let e = 0; e < 3; e++) VN[q][e] += n[e];
      const ln = Math.hypot(...n) || 1;
      FN.push(n.map((e) => e / ln));
    }
    for (const n of VN) {
      const ln = Math.hypot(...n) || 1;
      for (let e = 0; e < 3; e++) n[e] /= ln;
    }
    return { P, F, FN, VN, c };
  }
  // Rasteryzacja głazu piksel po pikselu: gładkie cieniowanie z płaskimi ścianami, faktura wapienia,
  // porosty na górze, zacieki na bokach, mech i ciemniejsza ziemia u podstawy.
  function rasterBoulder(D, W, H, ox, oy, rs, mesh, seed) {
    const { P, F, FN, VN, c } = mesh;
    const Zb = new Float32Array(W * H).fill(-1e9);
    const sp = P.map((p) => [ox + p[0] * rs, oy + (0.5 * p[1] - p[2]) * rs, p[1] + 0.5 * p[2]]);
    const n2 = NOISE;
    const warm = (seed % 1000) / 1000 - 0.5;
    for (let fi = 0; fi < F.length; fi++) {
      const fn = FN[fi];
      if (fn[1] + 0.5 * fn[2] <= 0) continue;
      const [i, j, l] = F[fi];
      const a = sp[i];
      const b = sp[j];
      const e = sp[l];
      const area = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]);
      if (Math.abs(area) < 1e-6) continue;
      const minx = Math.max(0, Math.floor(Math.min(a[0], b[0], e[0])));
      const maxx = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], e[0])));
      const miny = Math.max(0, Math.floor(Math.min(a[1], b[1], e[1])));
      const maxy = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], e[1])));
      for (let py = miny; py <= maxy; py++) {
        const qy = py + 0.5;
        for (let px = minx; px <= maxx; px++) {
          const qx = px + 0.5;
          const w0 = ((b[0] - qx) * (e[1] - qy) - (b[1] - qy) * (e[0] - qx)) / area;
          const w1 = ((e[0] - qx) * (a[1] - qy) - (e[1] - qy) * (a[0] - qx)) / area;
          const w2 = 1 - w0 - w1;
          if (w0 < -0.002 || w1 < -0.002 || w2 < -0.002) continue;
          const dep = w0 * a[2] + w1 * b[2] + w2 * e[2];
          const k = py * W + px;
          if (dep <= Zb[k]) continue;
          Zb[k] = dep;
          let nx = (w0 * VN[i][0] + w1 * VN[j][0] + w2 * VN[l][0]) * 0.42 + fn[0] * 0.58;
          let ny = (w0 * VN[i][1] + w1 * VN[j][1] + w2 * VN[l][1]) * 0.42 + fn[1] * 0.58;
          let nz = (w0 * VN[i][2] + w1 * VN[j][2] + w2 * VN[l][2]) * 0.42 + fn[2] * 0.58;
          const nl = Math.hypot(nx, ny, nz) || 1;
          nx /= nl; ny /= nl; nz /= nl;
          const X = w0 * P[i][0] + w1 * P[j][0] + w2 * P[l][0] + seed * 0.37;
          const Y = w0 * P[i][1] + w1 * P[j][1] + w2 * P[l][1];
          const Z = w0 * P[i][2] + w1 * P[j][2] + w2 * P[l][2];
          // wapień: plamy, drobne ziarno, pory
          const t1 = n2(X * 0.22 + 10, (Y * 0.5 + Z) * 0.22 + 10);
          const t2 = n2(X * 0.9 + 50, (Z - Y * 0.4) * 0.9 + 50);
          const t3 = n2(X * 2.4 + 90, (Z + Y * 0.3) * 2.4 + 90);
          let r = 0.74 + t1 * 0.05 + warm * 0.05;
          let gg = 0.71 + t1 * 0.035;
          let bl = 0.64 + t1 * 0.01 - warm * 0.04;
          const tex = 0.86 + t2 * 0.12 + t3 * 0.1;
          r *= tex; gg *= tex; bl *= tex;
          // pory i drobne jamki wapienia
          if (t3 > 0.5) { const m = 0.78 + (0.6 - Math.min(0.6, t3)) * 1.2; r *= m; gg *= m; bl *= m; }
          const pit = n2(X * 4.2 + 300, (Z - Y * 0.5) * 4.2 + 300);
          if (pit > 0.62) { r *= 0.72; gg *= 0.72; bl *= 0.74; }
          // porosty na ścianach zwróconych ku niebu: żółtoszare, białe i rdzawe plamy
          const li = n2(X * 0.55 + 140, Y * 0.55 + Z * 0.3 + 140);
          if (nz > 0.25 && li > 0.32) {
            const lc = li > 0.62 ? [0.8, 0.66, 0.4] : t1 > 0.1 ? [0.84, 0.83, 0.74] : [0.72, 0.72, 0.56];
            const m = ss(0.32, 0.45, li) * ss(0.25, 0.5, nz) * 0.75;
            r = lerp(r, lc[0], m); gg = lerp(gg, lc[1], m); bl = lerp(bl, lc[2], m);
          }
          // zacieki deszczu na bokach
          const st = n2(X * 1.3 + 200, Z * 0.18 + 200);
          if (nz < 0.45 && st > 0.42) { const m = 0.18 * ss(0.42, 0.6, st); r *= 1 - m; gg *= 1 - m; bl *= 1 - m * 0.8; }
          // mech i wilgoć przy ziemi
          const low = 1 - ss(0, c * 0.5, Z);
          if (low > 0) { const m = low * ss(-0.2, 0.4, t2) * 0.45; r = lerp(r, 0.36, m); gg = lerp(gg, 0.4, m); bl = lerp(bl, 0.24, m); }
          // słońce, niebo (chłodne z góry) i ciepłe odbicie od ziemi na ścianach zwróconych w dół
          const lam = Math.max(0, nx * LV[0] + ny * LV[1] + nz * LV[2]);
          const amb = 0.42 + 0.2 * nz;
          const bounce = 0.12 * Math.max(0, -nz) + 0.05;
          const ao = 0.62 + 0.38 * ss(0, c * 0.45, Z);
          D[k * 4] = clamp(r * (1.02 * lam + 0.62 * amb + bounce * 1.1) * ao * 255, 0, 255);
          D[k * 4 + 1] = clamp(gg * (0.95 * lam + 0.68 * amb + bounce) * ao * 255, 0, 255);
          D[k * 4 + 2] = clamp(bl * (0.8 * lam + 0.8 * amb + bounce * 0.7) * ao * 255, 0, 255);
          D[k * 4 + 3] = 255;
        }
      }
    }
  }
  // Grupa głazów z kamykami i trawą u podstawy.
  function rock(gx, gy, k = 1) {
    const R = rngAt(gx, gy, 67);
    const [x, y] = iso(gx, gy);
    const s = k;
    const main = (9 + R() * 4) * s;
    const parts = [{ x, y, r: main }];
    if (R() < 0.6) parts.push({ x: x - main * (1 + R() * 0.4), y: y + main * (0.1 + R() * 0.2), r: main * (0.38 + R() * 0.2) });
    if (R() < 0.4) parts.push({ x: x + main * (0.85 + R() * 0.3), y: y + main * (0.25 + R() * 0.15), r: main * (0.3 + R() * 0.15) });
    parts.sort((m, n) => m.y - n.y);
    const meshes = parts.map((p) => boulderMesh(p.r, R));
    const rs = 3;
    return paint(x - main * 3.1, y - main * 2.3, x + main * 2.3, y + main * 0.95, (g, cv) => {
      soft(g, x - main * 0.8, y + 0.8 * s, main * 1.7, main * 0.55, '29,23,11', 0.32);
      for (const p of parts) soft(g, p.x - p.r * 0.15, p.y + 0.6 * s, p.r * 1.2, p.r * 0.48, '18,13,5', 0.55);
      const img = g.getImageData(0, 0, cv.W, cv.H);
      parts.forEach((p, i) => rasterBoulder(img.data, cv.W, cv.H, (p.x - cv.x0) * rs, (p.y - cv.y0) * rs, rs, meshes[i], Math.round(p.x * 31 + p.y * 17) & 0xffff));
      g.putImageData(img, 0, 0);
      // kamyki
      for (let i = 0; i < 3 + Math.floor(R() * 4); i++) {
        const px = x + (R() - 0.5) * main * 3.2;
        const py = y + (R() * 0.8 + 0.2) * main * 0.45;
        const r = (0.6 + R() * 1.1) * s;
        g.fillStyle = 'rgba(90,82,70,.95)';
        g.beginPath();
        g.ellipse(px, py, r * 1.3, r * 0.8, 0, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(196,188,170,.95)';
        g.beginPath();
        g.ellipse(px + r * 0.25, py - r * 0.3, r * 0.7, r * 0.4, 0, 0, TAU);
        g.fill();
      }
      tuft(g, x - main * 0.3, y + main * 0.2, s, R, 5, (main / s) * 0.9);
    }, rs);
  }

  // ---------- trzciny i kwiaty ----------
  // Trzciny nad brzegiem: gęsta kępa smukłych źdźbeł, łukowate liście, wiechy i pałki.
  function reeds(gx, gy, k = 1) {
    const R = rngAt(gx, gy, 79);
    const [x, y] = iso(gx, gy);
    const s = k;
    const n = 18 + Math.floor(R() * 9);
    const wind = 0.12 + (R() - 0.5) * 0.2;
    const st = [];
    for (let i = 0; i < n; i++) {
      const u = R() * 2 - 1;
      const hh = (15 + R() * 11) * s * (1 - 0.25 * Math.abs(u));
      st.push({ bx: x + u * 8 * s, by: y + (R() - 0.5) * 3.5 * s, hh, u, lean: (wind + (R() - 0.5) * 0.18) * hh, top: R(), c: R() });
    }
    st.sort((a, b) => a.by - b.by);
    return paint(x - 22 * s, y - 32 * s, x + 22 * s, y + 7 * s, (g) => {
      soft(g, x - 2 * s, y + 1 * s, 12 * s, 4 * s, '18,13,5', 0.45);
      for (const t of st) {
        const tx = t.bx + t.lean;
        const ty = t.by - t.hh;
        const lit = clamp(0.45 + t.u * 0.35 + ((t.by - y) * 0.06) / s, 0, 1);
        const col = mixA(mixA([70, 84, 42], [142, 150, 76], lit), mixA([118, 101, 59], [194, 174, 116], lit), t.c * 0.7);
        const qx = t.bx + t.lean * 0.3;
        const qy = t.by - t.hh * 0.55;
        g.fillStyle = css(col);
        g.beginPath();
        g.moveTo(t.bx - 0.6 * s, t.by);
        g.quadraticCurveTo(qx - 0.3 * s, qy, tx, ty);
        g.quadraticCurveTo(qx + 0.4 * s, qy, t.bx + 0.6 * s, t.by);
        g.closePath();
        g.fill();
        if (R() < 0.8) {
          // liść: łuk od źdźbła na zewnątrz i w dół
          const h0 = t.hh * (0.18 + R() * 0.4);
          const sx = lerp(t.bx, tx, (h0 / t.hh) * 0.6);
          const sy = t.by - h0;
          const dir = t.u > 0 ? 1 : -1;
          const L = (5 + R() * 6) * s;
          g.fillStyle = css(mixA(col, [168, 163, 92], 0.25));
          g.beginPath();
          g.moveTo(sx, sy + 0.7 * s);
          g.quadraticCurveTo(sx + dir * L * 0.45, sy - L * 0.55, sx + dir * L, sy + (R() * 3 - 0.5) * s);
          g.quadraticCurveTo(sx + dir * L * 0.4, sy - L * 0.4, sx, sy - 0.7 * s);
          g.closePath();
          g.fill();
        }
        const ang = Math.atan2(t.lean, t.hh);
        if (t.top < 0.34) {
          // wiecha: miękka, zwisająca z wiatrem
          const L = (2.8 + R() * 1.4) * s;
          const ra = ang + 0.32 * Math.sign(t.lean || 1);
          const cx = tx + Math.sin(ra) * L * 0.8;
          const cy = ty - Math.cos(ra) * L * 0.8 + L * 0.6;
          const gr = g.createLinearGradient(cx, cy - L, cx, cy + L);
          gr.addColorStop(0, '#cdbb98');
          gr.addColorStop(0.6, '#a08462');
          gr.addColorStop(1, '#77604a');
          g.fillStyle = gr;
          g.beginPath();
          g.ellipse(cx, cy, 1.2 * s, L, ang + 0.52 * Math.sign(t.lean || 1), 0, TAU);
          g.fill();
        } else if (t.top > 0.88) {
          // pałka wodna
          const cx = lerp(qx, tx, 0.85);
          const cy = ty + 4.5 * s;
          g.fillStyle = '#5b3f27';
          g.beginPath();
          g.ellipse(cx, cy, 1.1 * s, 3 * s, ang, 0, TAU);
          g.fill();
          g.fillStyle = 'rgba(150,112,76,.8)';
          g.beginPath();
          g.ellipse(cx + 0.35 * s, cy - 0.5 * s, 0.45 * s, 2.2 * s, ang, 0, TAU);
          g.fill();
        }
      }
    });
  }

  // Kępka polnych kwiatów: maki, rumianki, chabry albo złocienie.
  function flowers(gx, gy, k = 1) {
    const R = rngAt(gx, gy, 89);
    const [x, y] = iso(gx, gy);
    const s = k;
    const kind = pick(R, ['poppy', 'poppy', 'daisy', 'daisy', 'corn', 'gold']);
    const n = 4 + Math.floor(R() * 4);
    const C = {
      poppy: ['#a8302a', '#cf4a35', '#2a1a12', 1.55],
      daisy: ['#e2ddcd', '#fbf8ee', '#d4a532', 1.35],
      corn: ['#52659b', '#7c8fc2', '#30345a', 1.2],
      gold: ['#cfa835', '#ebcd62', '#9b7020', 1.3],
    }[kind];
    return paint(x - 8 * s, y - 13 * s, x + 8 * s, y + 4 * s, (g) => {
      soft(g, x - 1 * s, y + 0.5 * s, 5.5 * s, 2 * s, '18,13,5', 0.3);
      for (let i = 0; i < 6; i++) {
        const bx = x + (R() - 0.5) * 7 * s;
        const by = y + (R() - 0.5) * 2 * s;
        const dir = R() < 0.5 ? -1 : 1;
        g.fillStyle = pick(R, ['#4e6230', '#5d7238', '#6e8040']);
        g.beginPath();
        g.moveTo(bx, by);
        g.quadraticCurveTo(bx + dir * 1.2 * s, by - 1.8 * s, bx + dir * 2.6 * s, by - 1.2 * s);
        g.quadraticCurveTo(bx + dir * 1.4 * s, by - 1.3 * s, bx, by);
        g.fill();
      }
      const heads = [];
      g.strokeStyle = '#5a6d33';
      g.lineWidth = 0.5 * s;
      for (let i = 0; i < n; i++) {
        const bx = x + (R() - 0.5) * 8 * s;
        const by = y + (R() - 0.5) * 2.5 * s;
        const hh = (3 + R() * 4) * s;
        const tx = bx + (R() - 0.5) * 2 * s;
        g.beginPath();
        g.moveTo(bx, by);
        g.quadraticCurveTo(bx, by - hh * 0.6, tx, by - hh);
        g.stroke();
        heads.push([tx, by - hh, by]);
      }
      heads.sort((a, b) => a[2] - b[2]);
      for (const [hx, hy] of heads) {
        const r = C[3] * s * (0.8 + R() * 0.35);
        for (const [dx, dy, rr, c] of [[0, 0, r, C[0]], [r * 0.25, -r * 0.25, r * 0.62, C[1]], [0, 0, r * 0.34, C[2]]]) {
          g.fillStyle = c;
          g.beginPath();
          g.arc(hx + dx, hy + dy, rr, 0, TAU);
          g.fill();
        }
      }
    });
  }

  // ---------- góry ----------
  // Skalisty masyw Tajgetu w rzucie mapy, malowany piksel po pikselu: pole wysokości (grań z kilkoma
  // szczytami, boczne żebra, żleby), słońce z prawej (cienie rzucane w lewo, jak u drzew i domów),
  // warstwy wapienia, piargi, gęsty pas lasu i makii niżej, sucha łąka u stóp wtopiona w teren.
  // Dwa plany: masyw (główny szczyt z ramionami różnej wysokości) i grzbiet (szeroki, 3–5 nierównych
  // wierzchołków, asymetryczne stoki, czasem przełęcz albo płaskie ramię).
  // Powietrze: mgiełka rośnie z odległością od mapy (ta sama krzywa co na ziemi w public/terrain.js) i w głąb
  // obrazu, w oddali chłodnieje; dna dolin toną w mgle, szczyty są czystsze — pasma odcinają się od siebie.
  // Obraz powstaje po pierwszym malowaniu mapy, w Workerach (poza wątkiem strony): od razu oddajemy pusty
  // <image> o właściwym obrysie, a gdy obraz jest gotowy, podmieniamy mu źródło (z płynnym pojawieniem).
  // Gotowe obrazy trzymamy w IndexedDB do następnego wejścia (klucz: argumenty + skrót kodu, który maluje góry).
  // Kod malujący to jedna fabryka bez DOM: ten sam działa w Workerze i — gdy Workera brak — na miejscu.
  function mtnFactory() {
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const lerp = (a, b, t) => a + (b - a) * t;
    const ss = (a, b, v) => {
      const t = clamp((v - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
    function hash32(a, b, c) {
      let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul((c | 0) + 1, 1442695041);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return (h ^ (h >>> 16)) >>> 0;
    }
    function rng(seed) {
      let s = seed >>> 0;
      return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    function perlin(R) {
      const P = new Uint8Array(512);
      const GX = new Float32Array(256);
      const GY = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        P[i] = i;
        const a = R() * Math.PI * 2;
        GX[i] = Math.cos(a);
        GY[i] = Math.sin(a);
      }
      for (let i = 255; i > 0; i--) {
        const j = Math.floor(R() * (i + 1));
        const t = P[i];
        P[i] = P[j];
        P[j] = t;
      }
      for (let i = 0; i < 256; i++) P[i + 256] = P[i];
      return (x, y) => {
        const xi = Math.floor(x);
        const yi = Math.floor(y);
        const xf = x - xi;
        const yf = y - yi;
        const X = xi & 255;
        const Y = yi & 255;
        const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
        const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
        const k00 = P[P[X] + Y];
        const k10 = P[P[X + 1] + Y];
        const k01 = P[P[X] + Y + 1];
        const k11 = P[P[X + 1] + Y + 1];
        const n00 = GX[k00] * xf + GY[k00] * yf;
        const n10 = GX[k10] * (xf - 1) + GY[k10] * yf;
        const n01 = GX[k01] * xf + GY[k01] * (yf - 1);
        const n11 = GX[k11] * (xf - 1) + GY[k11] * (yf - 1);
        const a = n00 + (n10 - n00) * u;
        return (a + (n01 + (n11 - n01) * u - a) * v) * 1.4;
      };
    }
    const RS = 1.5; // pikseli obrazu na piksel mapy (bliskie góry)
    const SUN = (() => {
      const v = [0.86, 0.06, 0.5]; // z prawej i z góry, prawie nie od widza: lewe stoki w cieniu
      const l = Math.hypot(...v);
      return v.map((c) => c / l);
    })();
    // Mgiełka powietrza: kolor i krzywa jak na ziemi za tylnymi krawędziami (public/terrain.js); w oddali chłodniejsza.
    const HAZE = [189, 199, 198];
    const HAZE_FAR = [170, 186, 199];
    const airA = (d) => Math.min(0.7, Math.max(0, (d - 1.5) * 0.05));
    const smax = (a, b, k) => {
      const t = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
      return lerp(a, b, t) + k * t * (1 - t);
    };
    const rid = (v) => 1 - Math.abs(v);

    // Plan góry: szczyty, żebra i obrys obrazu. Tanie, liczone od razu (obrys potrzebny zastępczemu <image>).
    // o: { x, y, w, h, lean, rs, kind: 'massif' | 'ridge', dist: pola od mapy, sc: skala obrazu (do mgiełki w głąb),
    //      fog: mgła w dolinach, haze: stała mgiełka, foot: szerokość podgórza (względem W),
    //      clip: [od, do] — piksele świata pod linią tylnych krawędzi mapy (y = |x| / 2), na których obraz gaśnie }
    function mountainPlan(o) {
      const { x, y, w, h } = o;
      const lean = o.lean || 0;
      const rs = o.rs || RS;
      const ridge = o.kind === 'ridge';
      const R = rng(hash32(Math.round(x * 7), Math.round(y * 7), Math.round(w * 13 + h * 17) + (ridge ? 7919 : 0)));
      const n2 = perlin(R);
      const peaks = [];
      let W;
      let Yc;
      let Zp;
      let Xp;
      let Xc;
      let Wc;
      let Ws;
      if (ridge) {
        // Grzbiet: wierzchołki w nierównych odstępach, jeden najwyższy, reszta 0.42–0.87 jego wysokości.
        W = Math.max(w, h * 1.25);
        Ws = Math.min(W, h * 0.95); // skala żeber i żlebów jak u masywu tej wysokości
        Yc = Math.max(0.62 * h, 0.3 * W);
        Zp = h - 0.5 * Yc;
        const n = 3 + Math.floor(R() * 3);
        const main = Math.floor(R() * n);
        const gaps = [];
        let tot = 0;
        for (let i = 0; i < n - 1; i++) {
          gaps.push(0.5 + R());
          tot += gaps[i];
        }
        let X = (-0.82 + (R() - 0.5) * 0.12) * W;
        for (let i = 0; i < n; i++) {
          const top = i === main;
          const Z = top ? Zp : Zp * (0.42 + R() * 0.45);
          const ww = W * (0.3 + R() * 0.26) * (top ? 1.2 : 1);
          const asym = 0.6 + R() * 0.8;
          const flat = !top && R() < 0.3;
          peaks.push({ X, Z, wl: ww * asym, wr: ww / asym, top: flat ? 0.16 + R() * 0.16 : 0.02 + R() * 0.05, pw: flat ? 1.3 : 0.8 + R() * 0.5 });
          if (i < n - 1) X += (gaps[i] / tot) * 1.64 * W;
        }
        Xp = peaks[main].X;
        Xc = 0;
        Wc = W * 1.1;
      } else {
        // Masyw: wąskie i bardzo wysokie zamówienia (h/w do 2.4) poszerzamy i pogłębiamy — stoki ok. 45°, nie iglica.
        W = Math.max(w, h / 1.35);
        Ws = W;
        Xp = clamp(lean, -0.4, 0.4) * w;
        Yc = Math.max(0.5 * W, 0.62 * h); // głębokość grani za linią podstawy
        Zp = h - 0.5 * Yc; // szczyt wypada na ekranie dokładnie na y - h
        // pw < 1: pełniejsze ramiona (masyw), pw > 1: smuklejszy wierzchołek
        peaks.push({ X: Xp, Z: Zp, wl: W + Xp, wr: W - Xp, top: 0.02 + R() * 0.04, pw: 0.75 + R() * 0.5 });
        // ramiona różnej wysokości; czasem tylko jedno, czasem płaskie
        for (const side of [-1, 1]) {
          if (R() < 0.75) {
            const ww = W * (0.4 + R() * 0.35);
            const flat = R() < 0.25;
            peaks.push({ X: Xp + side * W * (0.3 + R() * 0.38), Z: Zp * (0.36 + R() * 0.44), wl: ww, wr: ww, top: flat ? 0.15 + R() * 0.15 : 0.03 + R() * 0.08, pw: flat ? 1.25 : 0.8 + R() * 0.4 });
          }
        }
        // czasem drugi wierzchołek tuż obok głównego (bliźniaczy szczyt)
        if (R() < 0.35) {
          const sd = R() < 0.5 ? -1 : 1;
          peaks.push({ X: Xp + sd * W * (0.16 + R() * 0.1), Z: Zp * (0.8 + R() * 0.12), wl: W * 0.6, wr: W * 0.6, top: 0.02, pw: 1 });
        }
        Xc = Xp;
        Wc = W;
      }
      // szerokie, niskie podgórze: sąsiednie góry zlewają się w jedno pasmo
      const foot = o.foot || (ridge ? 1.25 : 1.65);
      peaks.push({ X: Xc + (R() - 0.5) * 0.2 * W, Z: Zp * (0.3 + R() * 0.12), wl: W * foot, wr: W * foot, top: 0.32, pw: 1.15 });
      let minX = Infinity;
      let maxX = -Infinity;
      for (const p of peaks) {
        minX = Math.min(minX, p.X - p.wl);
        maxX = Math.max(maxX, p.X + p.wr);
      }
      // boczne granie od szczytów ukośnie w dół; między nimi duże ściany. Każda grań kończy się na innej
      // wysokości stoku (e), boczne zaczynają się niżej (b) — żadna nie biegnie przez całą ścianę.
      const spurs = [];
      for (const p of peaks) {
        const n = 1 + (R() < 0.5 ? 1 : 0);
        for (let i = 0; i < n; i++) spurs.push({ X: p.X + (R() - 0.5) * 0.12 * Ws, dr: (R() - 0.5) * 0.55 * Ws + Math.sign(p.X - Xp) * 0.15 * Ws, a: 0.16 + R() * 0.14, m: R() * 10, b: -1, e: 0.28 + R() * 0.22 });
      }
      for (let i = 0; i < 4; i++) {
        const b = 0.05 + R() * 0.3;
        spurs.push({ X: lerp(minX, maxX, 0.1 + R() * 0.8), dr: (R() - 0.5) * 0.4 * Ws, a: 0.1 + R() * 0.12, m: R() * 10, b, e: b + 0.2 + R() * 0.16 });
      }
      // mgła i powietrze: każda góra trochę inna (gęstość mgły w dolinach, o ile podnóże bledsze od szczytów)
      const mh = hash32(Math.round(x * 3), Math.round(y * 3), 17);
      const X0 = Math.floor(minX) - 2;
      const NX = Math.ceil(maxX - X0) + 3;
      const Yf0 = Math.ceil(0.35 * Yc * 1.25) + 3; // stopa wychodzi przed linię podstawy (elipsa w rzucie)
      const NY = Yf0 + Math.ceil(Yc * 1.8) + 3;
      const sx0 = x + X0;
      const sy0 = y - h - 0.1 * h - 2;
      const CW = Math.ceil(NX * rs);
      const CH = Math.ceil((y + 0.5 * Yf0 + 2 - sy0) * rs);
      return {
        rs, x, y, w, h, W, Ws, Wc, Xc, n2, Xp, Yc, Zp, peaks, spurs, minX, maxX, X0, NX, NY, Yf0, sx0, sy0, CW, CH,
        seed: hash32(Math.round(x), Math.round(y), 91) & 0xffff,
        haze: o.haze || 0, dist: o.dist || 0, dk: (o.sc || 1) / 64, fog: o.fog || 0, sc: o.sc || 1, clip: o.clip || null,
        fm: 0.2 + 0.9 * ((mh & 255) / 255), ah: 0.08 + 0.34 * (((mh >>> 8) & 255) / 255), am: 0.66 + 0.4 * (((mh >>> 16) & 255) / 255),
        // korony drzew mają stały rozmiar w świecie (ok. 4 px), więc wielka daleka góra nie dostaje „bąbli”
        cs: clamp(4 / (o.sc || 1), 1, 2.4),
      };
    }

    // Obraz góry: RGBA o wymiarach CW x CH. Generator: oddaje sterowanie co kilka wierszy pola wysokości
    // i co kilka kolumn obrazu — Worker przechodzi go od razu do końca, strona (zapas bez Workera) w krótkich
    // kawałkach, między którymi przeglądarka rysuje klatki.
    function* mountainSteps(P) {
      const { y, Ws, Wc, Xc, n2, Yc, Zp, peaks, spurs, minX, maxX, X0, NX, NY, Yf0, sy0, CW, CH, seed } = P;
      const RSm = P.rs;
      // grań bez szumu (szum osobno, niżej)
      const crestY = (X) => {
        const u = clamp((X - Xc) / Wc, -1.3, 1.3);
        return -Yc * (0.5 + 0.5 * (1 - u * u * 0.6));
      };
      for (const sp of spurs) {
        sp.tab = new Float32Array(34);
        for (let k = 0; k <= 33; k++) sp.tab[k] = n2((k / 32) * 2.5 + sp.m, sp.m) * 0.06 * Ws;
      }
      const spurAt = (X, t) => {
        let s = 0;
        const tt = clamp(t, 0, 1) * 32;
        const k = Math.floor(tt);
        const fr = tt - k;
        const sg = (0.045 + 0.13 * t) * Ws;
        for (const sp of spurs) {
          if (t >= sp.e || t <= sp.b) continue;
          const d = (X - (sp.X + sp.dr * t + sp.tab[k] + (sp.tab[k + 1] - sp.tab[k]) * fr)) / sg;
          // grań zwęża się i gaśnie ku swojemu końcowi (boczna także ku początkowi)
          if (d > -3 && d < 3) s += sp.a * Math.exp(-d * d) * (1 - ss(sp.e - 0.2, sp.e, t)) * ss(sp.b, sp.b + 0.1, t);
        }
        return Math.min(s, 0.32);
      };
      // kolumny: wysokość grani, dwa najsilniejsze szczyty (z nich biegną wachlarze żlebów; na przełęczy
      // przenikają się, bez szwu), głębokość grani i zasięg stopy przed linią podstawy (elipsa).
      // Szum grani (przełęcze, ząbki, grań bliżej i dalej) i fala stopy są osobno: szum liczony dla całej kolumny
      // rozciągał cały stok i dawał równe pionowe pasy od grani do stopy („firanki”). Teraz szum grani gaśnie
      // w dół stoku na różnej wysokości (colL: 10–34% ściany), a fala stopy działa tylko nisko.
      const Xm = (minX + maxX) / 2;
      const Wm = (maxX - minX) / 2;
      const colZ = new Float32Array(NX);
      const colY = new Float32Array(NX);
      const colF = new Float32Array(NX);
      const colZm = new Float32Array(NX);
      const colZf = new Float32Array(NX);
      const colYn = new Float32Array(NX);
      const colFn = new Float32Array(NX);
      const colL = new Float32Array(NX);
      const colA = new Uint8Array(NX);
      const colB = new Uint8Array(NX);
      const colW = new Float32Array(NX);
      const last = peaks.length - 1;
      for (let i = 0; i < NX; i++) {
        const X = X0 + i;
        let z = 0;
        let c1 = 0;
        let c2 = 0;
        let a = 0;
        let b = 0;
        for (let k = 0; k < peaks.length; k++) {
          const p = peaks[k];
          const u = Math.max(0, Math.abs(X - p.X) / (X < p.X ? p.wl : p.wr) - p.top) / (1 - p.top);
          if (u >= 1) continue;
          let c = p.Z * Math.pow(1 - u, p.pw) * (1 + 0.45 * u * (1 - u));
          // podgórze: osobne garby różnej wysokości zamiast gładkiej półki
          if (k === last) c *= 1 + 0.3 * n2(X / 17 + 500, 3.9) + 0.12 * n2(X / 41 + 520, 1.3);
          z = smax(z, c, Zp * 0.1);
          if (c > c1) {
            c2 = c1;
            b = a;
            c1 = c;
            a = k;
          } else if (c > c2) {
            c2 = c;
            b = k;
          }
        }
        colZ[i] = z;
        // przełęcze i boczne wierzchołki (średnia skala), słabe ząbki grani (bez „grzebienia”)
        colZm[i] = 0.07 * n2(X / 19 + 3, 1.5);
        colZf[i] = 0.035 * n2(X / 7 + 9, 4.5) + 0.012 * n2(X / 2.6 + 15, 8.5);
        colA[i] = a;
        colB[i] = b;
        colW[i] = c1 > 0 ? 0.5 * ss(0.72, 1, c2 / c1) : 0;
        colY[i] = crestY(X);
        colYn[i] = colY[i] * 0.12 * n2(X / 13 + 21, 7.5);
        const e = (X - Xm) / Wm;
        colF[i] = 0.35 * Yc * Math.sqrt(Math.max(0, 1 - e * e));
        colFn[i] = colF[i] * 0.18 * n2(X / 11 + 70, 3.3);
        colL[i] = 0.1 + 0.24 * (0.5 + 0.5 * n2(X / 9 + 140, 6.1));
      }
      // Żleby (kuluary): wachlarz sektorów od wierzchołka, ale każdy żleb zaczyna się i kończy na innej wysokości
      // (najwyżej ok. 1/3 ściany), u góry jest wąski i rozszerza się w dół, część rozwidla się u góry w dwa ramiona;
      // odstępy nierówne (kąt wygięty wolnym szumem).
      const apex = peaks.map((p) => ({ X: p.X, v: 0.5 * crestY(p.X) - p.Z }));
      const fanK = 2.6 + ((seed % 97) / 97) * 1.2;
      const fanAt = (k, X, v, nz, t) => {
        const ap = apex[k];
        const th = Math.atan2(X - ap.X, Math.max(0, v - ap.v) + 0.18 * Ws);
        const fu = th * fanK + 0.8 * n2(th * 2.3 + k * 3.7, 11.5) + nz;
        const fs = Math.floor(fu);
        const h = hash32(fs + k * 37, seed, 13);
        const ts = 0.03 + 0.42 * (((h >>> 8) & 255) / 255);
        const te = ts + 0.13 + 0.2 * (((h >>> 16) & 255) / 255);
        if (t <= ts || t >= te) return 0;
        const al = (t - ts) / (te - ts); // 0 u wylotu w górze, 1 na końcu
        let u = Math.abs(fu - fs - 0.5) * 2; // 0 w osi żlebu, 1 na brzegu sektora
        if ((h >>> 24) & 1) u = lerp(Math.abs(u * 2 - 1), u, ss(0.15, 0.55, al)); // rozwidlenie u góry
        const wd = 0.35 + 0.5 * ss(0, 0.8, al);
        const p = Math.max(0, 1 - u / wd);
        // każdy żleb inny: głębokość zależna od numeru sektora, niektóre prawie znikają
        return p * p * (0.25 + 0.75 * ((h & 255) / 255)) * ss(ts, ts + 0.05, t) * (1 - ss(te - 0.09, te, t));
      };
      let VAL = 0; // „żlebowość” ostatniego punktu (do piargów, jęzorów lasu i mgły)
      const height = (X, Y, i) => {
        VAL = 0;
        const z0 = colZ[i];
        if (z0 <= 0) return 0;
        // położenie na stoku z gładkiej geometrii; z niego zasięg szumu grani i fali stopy
        const yS = colY[i];
        const tS = Y > yS ? (Y - yS) / (colF[i] - yS) : 0;
        const yr = yS + colYn[i] * (1 - ss(0, colL[i], tS));
        const ff = colF[i] + colFn[i] * ss(0.5, 1, tS);
        const zc = z0 * (1 + colZm[i] * (1 - ss(0, colL[i] * 1.3, tS)) + colZf[i] * (1 - ss(0, colL[i] * 0.6, tS)));
        let t;
        let z;
        if (Y >= yr) {
          t = (Y - yr) / (ff - yr); // 0 na grani, 1 u stopy z przodu
          if (t >= 1) return 0;
          z = zc * Math.pow(1 - t, 1.35);
        } else {
          t = (yr - Y) / (Yc * 0.7);
          z = zc * Math.pow(Math.max(0, 1 - t), 1.2);
          t = 0;
        }
        if (z <= 0) return 0;
        // duże ściany między bocznymi graniami
        z *= 1 - ss(0.0, 0.3, t) * (0.24 - spurAt(X, t));
        // Faktura w układzie ekranu (v = pionowo na ekranie): na stromej ścianie szum liczony po Y
        // rozciągał się w pionowe „firanki”; po v kształty są okrągłe albo lekko wydłużone w dół stoku.
        const v = 0.5 * Y - z;
        const carve = ss(0.04, 0.4, t) * (1 - ss(0.82, 1, t));
        // kuluary od wierzchołka (patrz fanAt)
        const nz = 0.85 * n2(X / 29 + 7, v / 29 + 7) + 0.3 * n2(X / 11 + 17, v / 13 + 17);
        let fan = fanAt(colA[i], X, v, nz, t);
        if (colW[i] > 0) fan = lerp(fan, fanAt(colB[i], X, v, nz, t), colW[i]);
        // żleby drobniejsze: meandrujące rynny w dół stoku, płatami (wolny szum), nie na całej ścianie
        const wv = n2(X / 23 + 5, v / 23 + 5) * 0.9;
        const g1 = rid(n2(X / (Ws * 0.24) + wv * 2.2, v / (Ws * 0.36) + 2.5));
        const g2 = rid(n2(X / (Ws * 0.11) + wv * 2.8 + 30, v / (Ws * 0.18) + 8));
        const gp = ss(-0.3, 0.35, n2(X / (Ws * 0.5) + 200, v / (Ws * 0.3) + 200));
        const gl = Math.pow(1 - g1, 1.4) * gp;
        z *= 1 - carve * (0.05 * fan + 0.05 * gl + 0.035 * Math.pow(1 - g2, 1.2) * ss(0.3, 0.7, t) * gp);
        VAL = carve * clamp(fan * 0.9 + gl * 0.5, 0, 1);
        // garby i skalna faktura (słaba, bez wysokich „zębów”)
        z *= 1 + 0.07 * n2(X / 17 + 60, v / 17 + 60);
        const rd = rid(n2(X / 9 + 20, v / 9 + 20)) * 0.6 + rid(n2(X / 4 + 40, v / 4 + 40)) * 0.4;
        z += Zp * 0.02 * (rd - 0.55) * Math.sqrt(z / Zp);
        // półki wapienia: łagodne tarasy (poziome progi skalne) w górnej, skalistej części
        const tp = 8 + 6 * (0.5 + 0.5 * n2(X / 37 + 80, 2.5));
        const ph = 1.2 * n2(X / 19 + 140, v / 27 + 140);
        const q = z / tp + ph;
        const fq = q - Math.floor(q);
        const tz = (Math.floor(q) + ss(0.55, 0.95, fq) * 0.7 + fq * 0.3 - ph) * tp;
        z = lerp(z, tz, 0.4 * ss(0.25, 0.55, z / Zp) * (1 - ss(0.92, 1, z / Zp)) * (0.6 + 0.8 * Math.max(0, n2(X / 15 + 160, v / 15 + 160))));
        return Math.max(0, z);
      };
      // pole wysokości co 1 px mapy; wiersz j to Y = Yf0 - j (Y > 0 przed linią podstawy, ujemne w głąb)
      const Zg = new Float32Array(NX * NY);
      const Vg = new Float32Array(NX * NY);
      for (let j = 0; j < NY; j++) {
        const Y = Yf0 - j;
        for (let i = 0; i < NX; i++) {
          Zg[j * NX + i] = height(X0 + i, Y, i);
          Vg[j * NX + i] = VAL;
        }
        if ((j & 3) === 3) yield;
      }
      // Kotliny (do mgły): wysokość uśredniona w poprzek stoku (w poziomie, w promieniu ok. 1/5 szerokości góry,
      // dwa razy rozmycie pudełkowe — prawie gaussowskie) minus wysokość punktu. Dodatnia między garbami podgórza,
      // między żebrami i w szerokich żlebach, ujemna na grzbietach, żebrach i garbach — tam mgła się nie trzyma.
      // Tylko w poziomie: wklęsły profil stoku ku stopie (w głąb) dałby znowu mgłę wzdłuż całej stopy.
      const Hb = new Float32Array(NX * NY);
      {
        const rb = Math.max(2, Math.round(0.2 * Ws));
        const inv = 1 / (2 * rb + 1);
        const tmpH = new Float32Array(NX * NY);
        const rows = (src, dst) => {
          for (let j = 0; j < NY; j++) {
            const o = j * NX;
            let s = 0;
            for (let i = -rb; i <= rb; i++) s += src[o + clamp(i, 0, NX - 1)];
            for (let i = 0; i < NX; i++) {
              dst[o + i] = s * inv;
              s += src[o + Math.min(NX - 1, i + rb + 1)] - src[o + Math.max(0, i - rb)];
            }
          }
        };
        rows(Zg, tmpH);
        rows(tmpH, Hb);
      }
      yield;
      const hollowAt = (X, Y, Z) => {
        const i = Math.round(X - X0);
        const j = Math.round(Yf0 - Y);
        return i < 0 || j < 0 || i >= NX || j >= NY ? 0 : Hb[j * NX + i] - Z;
      };
      const valAt = (X, Y) => {
        const i = Math.round(X - X0);
        const j = Math.round(Yf0 - Y);
        return i < 0 || j < 0 || i >= NX || j >= NY ? 0 : Vg[j * NX + i];
      };
      const zAt = (X, Y) => {
        const fx = X - X0;
        const fy = Yf0 - Y;
        const i = Math.floor(fx);
        const j = Math.floor(fy);
        if (i < 0 || j < 0 || i >= NX - 1 || j >= NY - 1) return 0;
        const u = fx - i;
        const v = fy - j;
        const k = j * NX + i;
        return (Zg[k] * (1 - u) + Zg[k + 1] * u) * (1 - v) + (Zg[k + NX] * (1 - u) + Zg[k + NX + 1] * u) * v;
      };
      // Cienie rzucane: słońce z prawej, więc w każdym wierszu idziemy od prawej i niesiemy „linię horyzontu”
      // opadającą o tg kąta słońca na piksel. Potem rozmycie: miękki półcień.
      const sdz = SUN[2] / Math.hypot(SUN[0], SUN[1]);
      const Sg = new Float32Array(NX * NY);
      for (let j = 0; j < NY; j++) {
        const row = j * NX;
        let S = -1e9;
        for (let i = NX - 1; i >= 0; i--) {
          const z0 = Zg[row + i];
          Sg[row + i] = z0 <= 0 ? 1 : clamp(0.5 + (z0 - S) / 4, 0, 1);
          S = Math.max(S, z0) - sdz;
        }
      }
      const tmp = new Float32Array(NX * NY);
      for (let pass = 0; pass < 2; pass++) {
        for (let j = 0; j < NY; j++) {
          const row = j * NX;
          for (let i = 0; i < NX; i++) tmp[row + i] = (Sg[row + Math.max(0, i - 1)] + Sg[row + i] + Sg[row + Math.min(NX - 1, i + 1)]) / 3;
        }
        for (let j = 0; j < NY; j++) {
          const row = j * NX;
          const up = Math.max(0, j - 1) * NX;
          const dn = Math.min(NY - 1, j + 1) * NX;
          for (let i = 0; i < NX; i++) Sg[row + i] = (tmp[up + i] + tmp[row + i] + tmp[dn + i]) / 3;
        }
        yield;
      }
      const shAt = (X, Y) => {
        const fx = X - X0;
        const fy = Yf0 - Y;
        const i = Math.floor(fx);
        const j = Math.floor(fy);
        if (i < 0 || j < 0 || i >= NX - 1 || j >= NY - 1) return 1;
        const u = fx - i;
        const v = fy - j;
        const k = j * NX + i;
        return (Sg[k] * (1 - u) + Sg[k + 1] * u) * (1 - v) + (Sg[k + NX] * (1 - u) + Sg[k + NX + 1] * u) * v;
      };
      // barwa punktu stoku; sx, sy: położenie na obrazie w pikselach mapy (korony drzew są okrągłe na ekranie)
      const SUNC = [1.2, 1.04, 0.8];
      const SKY = [0.58, 0.66, 0.82];
      const MIST = [0.8, 0.85, 0.9];
      const out = [0, 0, 0, 0];
      const L = SUN;
      const shade = (X, Y, Z, sx, sy) => {
        const zl = zAt(X - 1, Y);
        const zr = zAt(X + 1, Y);
        const zf = zAt(X, Y + 1);
        const zb = zAt(X, Y - 1);
        let nx = -(zr - zl) / 2;
        let ny = -(zf - zb) / 2;
        let nz = 1;
        const nl = Math.hypot(nx, ny, nz);
        nx /= nl;
        ny /= nl;
        nz /= nl;
        const alt = clamp(Z / Zp, 0, 1);
        const slope = 1 - nz;
        const curv = zl + zr + zf + zb - 4 * Z;
        const big = n2(X / 11 + 31, Y / 8 + 17);
        const mid = n2(X / 3.2 + 7, Z / 2.4 + 3);
        const fine = ((hash32(Math.round(sx * 3), Math.round(sy * 3), 5) & 1023) / 1023 - 0.5) * 0.9;
        // wapień: ciepłe i chłodne plamy, wyraźne pasy warstw, drobna faktura
        let ar = 0.73;
        let ag = 0.68;
        let ab = 0.59;
        if (big > 0) {
          ar += big * 0.06;
          ab -= big * 0.08;
        } else {
          ar += big * 0.08;
          ag += big * 0.05;
          ab += big * 0.03;
        }
        const band = 0.9 + 0.1 * Math.sin((Z + big * 14 + mid * 4) * 0.42);
        const rk = band * (0.9 + 0.1 * mid + 0.07 * fine) * (slope > 0.62 ? 0.88 : 1);
        ar *= rk;
        ag *= rk;
        ab *= rk;
        // rdzawe zacieki żelaza na ścianach
        const rust = ss(0.25, 0.55, n2(X / 6 + 120, Z / 9 + 120)) * ss(0.35, 0.6, slope) * 0.35;
        ar = lerp(ar, 0.72, rust);
        ag = lerp(ag, 0.55, rust);
        ab = lerp(ab, 0.4, rust);
        // piargi pod urwiskami: jasne, drobnoziarniste
        const val = valAt(X, Y);
        const scree = clamp(ss(0.5, 0.15, alt) * ss(0.18, 0.42, slope) * ss(0.82, 0.55, slope) * ss(-0.15, 0.35, mid) + val * ss(0.62, 0.3, alt) * ss(0.2, 0.5, slope) * 0.9, 0, 1);
        ar = lerp(ar, 0.8 + fine * 0.06, scree * 0.6);
        ag = lerp(ag, 0.77 + fine * 0.06, scree * 0.6);
        ab = lerp(ab, 0.69 + fine * 0.06, scree * 0.6);
        // las i makia: gęsty pas mniej więcej od 0.12 do 0.45 wysokości; granica falista, wyżej w żlebach,
        // przerwany na urwiskach; nad nim pojedyncze kępy
        const vp = n2(X / 4.2 + 50, Y / 3.1 + 50);
        // na stokach w słońcu granica lasu niżej (sucho), w cieniu wyżej
        const sunS = clamp((nx * L[0] + ny * L[1]) * 4, -1, 1);
        const line = 0.45 + big * 0.1 + vp * 0.07 + clamp(curv, -2, 4) * 0.025 + val * 0.1 - 0.07 * sunS;
        let veg = ss(line + 0.07, line - 0.07, alt) * ss(0.86, 0.55, slope);
        veg = clamp(veg * (0.82 + 0.5 * (vp + 0.25)), 0, 1);
        // polany (wolny szum z progiem) i nagi wapień na wypukłych, stromych żebrach: las nie jest równym dywanem
        // szum polan liczymy tylko tam, gdzie jest las (mniej pracy Workerów)
        if (veg > 0.01) {
          const veg0 = veg;
          const gn = n2(X / 7 + 71, Y / 5.5 + 13);
          veg *= ss(-0.46, -0.3, gn < 0 ? gn + 0.35 * n2(X / 2.2 + 5, Y / 1.8 + 9) : gn);
          // polana to sucha łąka z makią (oliwkowobrązowa), nie goła skała
          const glade = veg0 - veg;
          if (glade > 0) {
            const gt = 1 + fine * 0.12 + mid * 0.06;
            ar = lerp(ar, (0.45 + big * 0.03) * gt, glade * 0.85);
            ag = lerp(ag, (0.42 + big * 0.02) * gt, glade * 0.85);
            ab = lerp(ab, 0.27 * gt, glade * 0.85);
            // na polanie kępy makii i pojedyncze drzewa
            veg = Math.max(veg, glade * ss(0.12, 0.3, vp + 0.5 * mid + 0.3 * fine));
          }
          veg *= 1 - 0.85 * ss(0.24, 0.5, slope) * ss(-0.2, -1.6, curv);
        }
        // nad granicą lasu: rzadkie kępy kosodrzewiny na łagodniejszych stokach
        veg = Math.max(veg, ss(0.35, 0.6, vp) * ss(0.62, 0.3, slope) * ss(0.85, 0.5, alt) * 0.7);
        let ar2 = ar;
        let ag2 = ag;
        let ab2 = ab;
        let tl = 1;
        let vegM = 0;
        if (veg > 0.02) {
          // korony drzew: krople na siatce z drgnięciem, oświetlone z prawej, ciemne szczeliny między nimi
          const cs = P.cs;
          const cx0 = Math.floor(sx / cs);
          const cy0 = Math.floor(sy / cs);
          let bestY = -1e9;
          let lit = 0;
          let kind = 0;
          for (let a = -1; a <= 1; a++) {
            for (let b = -1; b <= 1; b++) {
              const hh = hash32(cx0 + a, cy0 + b, 77 + seed);
              const ccx = (cx0 + a + 0.15 + ((hh & 255) / 255) * 0.7) * cs;
              const ccy = (cy0 + b + 0.15 + (((hh >>> 8) & 255) / 255) * 0.7) * cs;
              // korony: niżej większe, wyżej mniejsze i rzadsze (część miejsc pusta: prześwity między drzewami)
              if ((Math.imul(hh, 0x9e3779b1) >>> 24) / 255 < 0.08 + 0.4 * alt) continue;
              const r = cs * (0.52 + (((hh >>> 16) & 255) / 255) * 0.3) * (1.28 - 0.62 * alt);
              const dx = (sx - ccx) / r;
              const dy = (sy - ccy) / r;
              const d2 = dx * dx + dy * dy * 1.15;
              if (d2 < 1 && ccy > bestY) {
                bestY = ccy;
                const nzc = Math.sqrt(1 - Math.min(1, d2));
                lit = clamp(dx * 0.7 - dy * 0.35 + nzc * 0.45, 0, 1);
                kind = (hh >>> 24) & 255;
              }
            }
          }
          // jodła (ciemna, sinozielona), sosna czarna, dąb ostrolistny i makia (oliwkowa)
          const fir = alt > 0.28 || ((kind & 3) === 0 && curv > 0);
          let vr;
          let vg;
          let vb;
          if (fir) {
            vr = 0.17;
            vg = 0.22;
            vb = 0.15;
          } else if (kind < 110) {
            vr = 0.22;
            vg = 0.27;
            vb = 0.15;
          } else {
            vr = 0.33;
            vg = 0.35;
            vb = 0.2;
          }
          if (bestY < -1e8) {
            // szczelina: ziemia w cieniu koron
            vr = 0.3;
            vg = 0.29;
            vb = 0.21;
            tl = 0.55;
          } else tl = 0.7 + 0.6 * lit;
          const m = veg * (bestY < -1e8 ? 0.85 : 1);
          vegM = veg;
          ar2 = lerp(ar, vr, m);
          ag2 = lerp(ag, vg, m);
          ab2 = lerp(ab, vb, m);
          tl = lerp(1, tl, m);
        }
        // sucha, płowa łąka u samych stóp (jak pastwisko na mapie)
        const dry = ss(0.13, 0.0, alt + vp * 0.04) * 0.85;
        ar2 = lerp(ar2, 0.6 + big * 0.04, dry);
        ag2 = lerp(ag2, 0.55 + big * 0.03, dry);
        ab2 = lerp(ab2, 0.36, dry);
        // światło: słońce z prawej (z cieniem rzucanym), niebo z góry, okluzja w żlebach
        // pod lasem drobna rzeźba stoku ginie pod koronami: światło z normalnej uśrednionej na kilka pikseli
        if (vegM > 0) {
          let mx = -(zAt(X + 4, Y) - zAt(X - 4, Y)) / 8;
          let my = -(zAt(X, Y + 3) - zAt(X, Y - 3)) / 6;
          const ml = Math.hypot(mx, my, 1);
          mx /= ml;
          my /= ml;
          const k = 0.75 * vegM;
          nx = lerp(nx, mx, k);
          ny = lerp(ny, my, k);
          nz = lerp(nz, 1 / ml, k);
        }
        const lam = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) * shAt(X, Y);
        const amb = 0.3 + 0.22 * nz;
        const ao = clamp(1 - curv * 0.1 * (1 - 0.7 * vegM), 0.62, 1.12) * tl;
        let cr = ar2 * (SUNC[0] * lam + SKY[0] * amb) * ao;
        let cg = ag2 * (SUNC[1] * lam + SKY[1] * amb) * ao;
        let cb = ab2 * (SUNC[2] * lam + SKY[2] * amb) * ao;
        // lekka mgiełka: cała góra trochę za powietrzem, odrobinę mocniej wyżej
        const hz = 0.08 + 0.06 * alt;
        cr = lerp(cr, MIST[0], hz);
        cg = lerp(cg, MIST[1], hz);
        cb = lerp(cb, MIST[2], hz);
        // Powietrze: im dalej od mapy, tym bledziej i chłodniej; kolejne grzbiety odcinają się od siebie.
        // Głębokość w obrazie (Y) liczy się w pełni dopiero wyżej na górze: niski tylny stok widać tylko na skraju
        // sylwetki, a z pełną głębokością dostawał jasną obwódkę — długi, gładki, blady pas wzdłuż zbocza,
        // jaśniejszy niż dalsza góra za nim. Gęstość powietrza (P.am) i to, o ile podnóże bledsze od szczytów
        // (P.ah), są inne dla każdej góry.
        // Mgła w dolinach siedzi tylko w kotlinach (hollowAt): grzbiety, żebra i garby podgórza przebijają ją
        // ciemnym lasem. Płaty wzdłuż góry najwyżej ok. pół jej szerokości (wolny szum), gęstość inna dla każdej
        // góry (P.fm), gęstsza w żlebach, górny skraj poszarpany (szum i głębokość kotliny) — bez pasa u stóp.
        const vv = 0.5 * Y - Z;
        const dpx = P.dist - Y * P.dk * (0.2 + 0.8 * ss(0.12, 0.6, alt));
        const patch = ss(-0.35, 0.45, n2(X / 43 + 300, Y / 21 + 300));
        // w kotlinie pełna, na grzbiecie, żebrze i garbie wcale; tylny skraj sylwetki bez mgły
        const hol = ss(0, 0.03, hollowAt(X, Y, Z) / Zp) * ss(-0.55 * Yc, -0.2 * Yc, Y);
        let mist = 0;
        if (hol > 0) {
          const cut = 0.06 + 0.22 * (0.5 + 0.5 * n2(X / 12 + 400, vv / 8 + 400)) + 0.12 * hol;
          const pX = ss(-0.1, 0.4, n2(X / (0.8 * Ws) + 600, vv / (0.5 * Ws) + 600));
          mist = P.fog * P.fm * 3.5 * hol * (1 - ss(0, cut, alt)) * pX * (0.6 + 0.6 * val);
        }
        const air = airA(dpx) * P.am * (1 - P.ah * alt) * (0.78 + 0.4 * patch) + mist + P.haze;
        if (air > 0) {
          const a = Math.min(0.9, air);
          const fr = clamp((dpx - 3) / 15, 0, 1);
          cr = lerp(cr, (HAZE[0] + (HAZE_FAR[0] - HAZE[0]) * fr) / 255, a);
          cg = lerp(cg, (HAZE[1] + (HAZE_FAR[1] - HAZE[1]) * fr) / 255, a);
          cb = lerp(cb, (HAZE[2] + (HAZE_FAR[2] - HAZE[2]) * fr) / 255, a);
        }
        out[0] = cr * 255;
        out[1] = cg * 255;
        out[2] = cb * 255;
        // stopa: ostatnie ~11 px wysokości przechodzi miękko w teren (z poszarpanym brzegiem)
        out[3] = ss(0.3, 10 + 4 * (0.5 + 0.5 * n2(X / 6 + 90, Y / 4 + 90)), Z) * 255;
        return out;
      };
      // obraz: dla każdej kolumny marsz od przodu w głąb; bliższy stok zasłania dalszy
      const img = new ImageData(CW, CH);
      const Dd = img.data;
      const dY = 0.5 / RSm / 1.1;
      const yBack = Yf0 - (NY - 2);
      for (let cx = 0; cx < CW; cx++) {
        const X = X0 + (cx + 0.5) / RSm;
        let horizon = -1;
        let top = -1;
        let topF = 0;
        for (let Y = Yf0; Y >= yBack; Y -= dY) {
          const Z = zAt(X, Y);
          if (Z <= 0.05) continue;
          const fr = (y + 0.5 * Y - Z - sy0) * RSm;
          const row = Math.floor(fr);
          if (horizon < 0) horizon = Math.min(CH, Math.floor((y + 0.5 * Y - sy0) * RSm) + 1);
          if (row >= horizon) continue;
          const c = shade(X, Y, Z, cx / RSm, fr / RSm);
          for (let r = Math.max(0, row); r < horizon; r++) {
            const k = (r * CW + cx) * 4;
            Dd[k] = c[0];
            Dd[k + 1] = c[1];
            Dd[k + 2] = c[2];
            Dd[k + 3] = c[3];
          }
          horizon = Math.max(0, row);
          top = horizon;
          topF = fr - row;
          if (horizon === 0) break;
        }
        // wygładzenie sylwetki: górny piksel kolumny częściowo przezroczysty
        if (top > 0) Dd[(top * CW + cx) * 4 + 3] *= 1 - topF;
        if ((cx & 7) === 7) yield;
      }
      // Podstawa obrazu jest pozioma, a tylne krawędzie mapy ukośne: szerokie podgórze wchodziłoby na miasto.
      // Pod linią krawędzi (y = |x| / 2 w świecie) obraz miękko gaśnie.
      if (P.clip) {
        const [c0, c1] = P.clip;
        const sc = P.sc;
        for (let r = 0; r < CH; r++) {
          const wy = (sy0 + (r + 0.5) / RSm) * sc;
          for (let cx = 0; cx < CW; cx++) {
            const k = (r * CW + cx) * 4 + 3;
            if (!Dd[k]) continue;
            const e = wy - Math.abs((P.sx0 + (cx + 0.5) / RSm) * sc) / 2;
            if (e > c0) Dd[k] *= 1 - ss(c0, c1, e);
          }
          if ((r & 31) === 31) yield;
        }
      }
      return img;
    }
    function mountainPixels(P) {
      const it = mountainSteps(P);
      let r = it.next();
      while (!r.done) r = it.next();
      return r.value;
    }

    return { mountainPlan, mountainSteps, mountainPixels, RS };
  }
  const MF = mtnFactory();
  const MTN_SRC = mtnFactory.toString();
  const mtnTag = (P, url, extra = '') => `<image class="nat-mtn" x="${f(P.sx0)}" y="${f(P.sy0)}" width="${f(P.CW / P.rs)}" height="${f(P.CH / P.rs)}" preserveAspectRatio="none"${extra} href="${url}"/>`;
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

  // Pamięć między wejściami (IndexedDB, KISCore.imageCache z core/paint-kit.js): gotowe obrazy gór (Bloby webp).
  // Wersja to skrót kodu, który je maluje, więc każda zmiana rysunku unieważnia stare obrazy.
  const MTN_VER = (() => {
    let hsh = 0x811c9dc5;
    for (let i = 0; i < MTN_SRC.length; i++) hsh = Math.imul(hsh ^ MTN_SRC.charCodeAt(i), 16777619);
    return `w${(hsh >>> 0).toString(36)}.${MTN_SRC.length}`;
  })();
  const STORE = KISCore.imageCache({ db: 'sparta-nature', version: MTN_VER, wait: 600 });

  // Kolejka: po pierwszym malowaniu mapy obrazy liczą Workery (najpierw bliski grzbiet — widać go najbardziej),
  // zapamiętane z poprzedniego wejścia pokazujemy od razu. Worker, który zawiódł (błąd przy starcie, awaria,
  // brak odpowiedzi przez MW_DOG ms), zwalniamy, a jego zadanie wraca do kolejki dla pozostałych; bez Workerów
  // (albo gdy wszystkie padły) maluje strona — w kawałkach po kilka ms (generator mountainSteps), z klatkami
  // przeglądarki między nimi. Gdy w Workerze nie da się zakodować obrazu, oddaje gotowe piksele, a kodujemy tutaj.
  // Pulą Workerów (tworzenie, zegary, zwalnianie) zarządza KISCore.workerPool z core/paint-kit.js.
  const MTN = new Map();
  const MQ = []; // czekają na start (pamięć, kolejność), potem idą do Workerów
  const LQ = []; // do malowania na miejscu
  let mqRun = false;
  let mqLive = false; // start już był: nowe góry od razu do Workerów
  let lqRun = false;
  let inFlight = 0; // praca na stronie: malowanie na miejscu i kodowanie pikseli z Workera
  const later = (fn) => setTimeout(fn, 0);
  // kolejne kawałki bez 4-ms progu zagnieżdżonych setTimeout (kanał wiadomości)
  const soon = (() => {
    try {
      const ch = new MessageChannel();
      const q = [];
      ch.port1.onmessage = () => {
        const fn = q.shift();
        if (fn) fn();
      };
      return (fn) => {
        q.push(fn);
        ch.port2.postMessage(0);
      };
    } catch (e) {
      return later;
    }
  })();
  window.NatureMountainsPending = 0;
  let MW = null; // pula Workerów (przy pierwszej górze do policzenia)
  const pendingNow = () => {
    const n = MQ.length + LQ.length + inFlight + (MW ? MW.queued + MW.busy : 0);
    window.NatureMountainsPending = n;
    if (!n) mqRun = mqLive = false;
  };
  function mtnShow(e) {
    const els = document.querySelectorAll(`image[data-nat-mtn="${e.id}"]`);
    for (const el of els) {
      el.setAttribute('href', e.url);
      el.removeAttribute('data-nat-mtn');
      requestAnimationFrame(() => {
        el.style.opacity = '1';
      });
    }
    return els.length;
  }
  const urlOf = (v) => (typeof v === 'string' ? v : URL.createObjectURL(v));
  function mtnDone(e, url) {
    e.url = url;
    e.s = e.wrap[0] + mtnTag(e.plan, url) + e.wrap[1];
    if (!mtnShow(e)) setTimeout(() => mtnShow(e), 1000); // zastępczy obraz jeszcze nie w dokumencie
  }
  const mtnFail = (e, err) => {
    console.error('[nature] góra', err);
    mtnDone(e, BLANK);
  };
  // Gotowe piksele: płótno i kodowanie w tle przeglądarki (key: pod jakim kluczem zapamiętać obraz).
  function mtnEncode(e, img, next, key = e.key) {
    try {
      const cv = document.createElement('canvas');
      cv.width = img.width;
      cv.height = img.height;
      cv.getContext('2d').putImageData(img, 0, 0);
      cv.toBlob((b) => {
        if (b) {
          STORE.put(key, b);
          mtnDone(e, URL.createObjectURL(b));
        } else mtnDone(e, cv.toDataURL('image/png'));
        next();
      }, 'image/webp', 0.88);
    } catch (err) {
      mtnFail(e, err);
      next();
    }
  }
  // Na miejscu (zapas): piksele w kawałkach po ok. 8 ms, potem kodowanie. Gęstość pikseli 0.7 (o ok. 40% mniej
  // pracy; obraz rozciągamy do tego samego obrysu), zapamiętany pod osobnym kluczem — gdy Workery kiedyś
  // zadziałają, policzą pełny.
  const LO = '|lo';
  function mtnLocal(e, next) {
    let it;
    try {
      it = MF.mountainSteps(MF.mountainPlan({ ...e.o, rs: Math.max(0.6, Math.round(e.o.rs * 7) / 10) }));
    } catch (err) {
      mtnFail(e, err);
      next();
      return;
    }
    const step = () => {
      const t0 = performance.now();
      let r;
      try {
        do r = it.next(); while (!r.done && performance.now() - t0 < 8);
      } catch (err) {
        mtnFail(e, err);
        next();
        return;
      }
      if (r.done) mtnEncode(e, r.value, next, e.key + LO);
      else soon(step);
    };
    step();
  }
  function mtnLocalRun() {
    const e = LQ.shift();
    if (!e) {
      lqRun = false;
      pendingNow();
      return;
    }
    const st = STORE.get(e.key) || STORE.get(e.key + LO);
    if (st) {
      mtnDone(e, urlOf(st));
      pendingNow();
      later(mtnLocalRun);
      return;
    }
    inFlight++;
    pendingNow();
    mtnLocal(e, () => {
      inFlight--;
      pendingNow();
      later(mtnLocalRun);
    });
  }
  function toLocal(e) {
    LQ.push(e);
    if (!lqRun) {
      lqRun = true;
      later(mtnLocalRun);
    }
  }
  // Workery: każdy dostaje kod fabryki (Blob), liczy plan i piksele, koduje webp na OffscreenCanvas i oddaje Blob
  // (gdy kodowanie zawiedzie albo brak OffscreenCanvas — oddaje piksele, bez liczenia od nowa).
  const MW_DOG = 20000; // ms na jedną górę; dłużej — Worker uznany za martwy, zadanie wraca do kolejki
  const MW_SRC = `'use strict';const M=(${MTN_SRC})();self.onmessage=(e)=>{const{id,o,raw}=e.data;let img;` +
    'try{img=M.mountainPixels(M.mountainPlan(o));}catch(err){self.postMessage({id,err:String(err)});return;}' +
    'const back=()=>self.postMessage({id,px:img.data.buffer,w:img.width,h:img.height},[img.data.buffer]);' +
    'if(raw||typeof OffscreenCanvas!=="function"){back();return;}' +
    'try{const oc=new OffscreenCanvas(img.width,img.height);oc.getContext("2d").putImageData(img,0,0);' +
    'oc.convertToBlob({type:"image/webp",quality:0.88}).then((b)=>self.postMessage({id,b}),back);}catch(err){back();}};';
  let mwRaw = false; // kodowanie w Workerze nie działa: od razu proś o piksele
  let mwWarned = false;
  const mwWarn = (why) => {
    if (mwWarned) return;
    mwWarned = true;
    console.warn(`[nature] Worker gór zawiódł (${why}) — malujemy dalej bez niego`);
  };
  // Góra do Workera. Odpowiedź: Blob (zapamiętany i na mapę), piksele (kodujemy tutaj) albo błąd (ta góra na miejscu).
  // Worker zawiódł: jego góra wraca na początek kolejki, po dwóch porażkach — na miejsce; bez Workerów — od razu na miejsce.
  function mtnSubmit(e) {
    const task = {
      msg: () => ({ id: e.id, o: e.o, raw: mwRaw }),
      ok(d) {
        if (d.id !== e.id) MW.run({ ...task, front: true }); // nie ta odpowiedź (nie powinno się zdarzyć): góra wraca
        else if (d.b) {
          STORE.put(e.key, d.b);
          mtnDone(e, URL.createObjectURL(d.b));
        } else if (d.px) {
          // kodowanie w Workerze nie działa: kodujemy tutaj, z gotowych pikseli
          mwRaw = true;
          inFlight++;
          try {
            mtnEncode(e, new ImageData(new Uint8ClampedArray(d.px), d.w, d.h), () => {
              inFlight--;
              pendingNow();
            });
          } catch (err) {
            inFlight--;
            mtnFail(e, err);
          }
        } else toLocal(e); // Worker nie dał rady policzyć: ta góra na miejscu
        pendingNow();
      },
      fail(why, retry) {
        if (!retry) {
          if (why !== 'brak workerów') mwWarn(why); // nie dało się utworzyć Workerów
          toLocal(e);
        } else {
          mwWarn(why);
          e.tries = (e.tries || 0) + 1;
          if (e.tries < 2) retry();
          else toLocal(e);
        }
        pendingNow();
      },
    };
    MW.run(task);
  }
  function mtnStart() {
    STORE.whenReady(() => {
      // zapamiętane od razu, reszta wg pierwszeństwa (bliski grzbiet pierwszy)
      for (let i = MQ.length - 1; i >= 0; i--) {
        const st = STORE.get(MQ[i].key);
        if (st) mtnDone(MQ.splice(i, 1)[0], urlOf(st));
      }
      MQ.sort((a, b) => a.pri - b.pri || a.n - b.n);
      mqLive = true;
      if (MQ.length) {
        MW ||= KISCore.workerPool({ src: MW_SRC, size: 4, dog: MW_DOG });
        for (const e of MQ.splice(0)) mtnSubmit(e);
      }
      pendingNow();
    });
  }
  // opt.kind: 'massif' (domyślnie) albo 'ridge' (szeroki grzbiet z kilkoma wierzchołkami);
  // opt.dist: odległość stopy od mapy w polach (mgiełka powietrza), opt.fog: mgła w dolinach, opt.haze: stała mgiełka;
  // opt.rs: pikseli obrazu na piksel mapy; opt.scale: góra malowana mniejsza i powiększona — żleby i żebra rosną
  // razem z nią (duża góra malowana wprost dostaje drobne żleby o stałej szerokości, z daleka pionowe pasy);
  // opt.pri: kolejność liczenia (mniejsze wcześniej); opt.foot: szerokość podgórza względem połowy szerokości;
  // opt.clip: [od, do] — o ile pikseli świata pod linią tylnych krawędzi mapy obraz gaśnie (bez — nie gaśnie).
  let mtnN = 0;
  function mountain([x, y], w, h, lean = 0, opt = {}) {
    const k = opt.scale || 1;
    const rs = opt.rs || MF.RS;
    const kind = opt.kind === 'ridge' ? 'ridge' : 'massif';
    const o = { x: x / k, y: y / k, w: w / k, h: h / k, lean, rs, kind, haze: opt.haze || 0, dist: opt.dist || 0, fog: opt.fog || 0, sc: k, foot: opt.foot || 0, clip: opt.clip || null };
    const key = `${[x, y, w, h, lean].map((v) => f(v)).join(',')}|${rs}|${kind}|${Math.round(o.haze * 100)}|${f(o.dist)}|${Math.round(o.fog * 100)}|${k}|${o.foot}|${o.clip || ''}`;
    let e = MTN.get(key);
    if (e) return e.s;
    e = { key, o, pri: opt.pri ?? 1, n: mtnN++, id: `m${hash32(Math.round(x * 10), Math.round(y * 10), Math.round(w * 100 + h * 1000 + lean * 1e5 + k * 1e7) + (kind === 'ridge' ? 1 : 0)).toString(36)}` };
    e.wrap = k === 1 ? ['', ''] : [`<g transform="scale(${k})">`, '</g>'];
    MTN.set(key, e);
    try {
      e.plan = MF.mountainPlan(o);
    } catch (err) {
      e.s = mountainVector(x, y, w, h, lean);
      return e.s;
    }
    e.s = e.wrap[0] + mtnTag(e.plan, BLANK, ` data-nat-mtn="${e.id}" style="opacity:0;transition:opacity .7s ease-out"`) + e.wrap[1];
    MQ.push(e);
    pendingNow();
    if (!mqRun) {
      mqRun = true;
      // najpierw pierwsze malowanie mapy (klatka), potem góry
      requestAnimationFrame(() => later(mtnStart));
    } else if (mqLive) later(mtnStart); // góry już się malują: nowa dołącza do kolejki
    return e.s;
  }

  // Zapas bez płótna: sylwetka z gradientem i mgiełką.
  function mountainVector(x, y, w, h, lean) {
    const px = x + lean * w;
    const d = `M${f(x - w)},${f(y)}L${f(px - w * 0.18)},${f(y - h * 0.8)}L${f(px)},${f(y - h)}L${f(px + w * 0.2)},${f(y - h * 0.78)}L${f(x + w)},${f(y)}Z`;
    return `<g class="nat-mtn"><path d="${d}" fill="url(#nat-m-body)"/><path d="${d}" fill="url(#nat-m-haze)"/><path d="${d}" fill="url(#nat-m-foot)"/></g>`;
  }

  // ---------- definicje: gradienty dla innych rysunków i zapasu ----------
  const stops = (list) => list.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('');
  let D = '';
  D += `<radialGradient id="nat-sh">${stops([[0, '#1d170b', 0.34], [0.5, '#1d170b', 0.22], [0.8, '#1d170b', 0.08], [1, '#1d170b', 0]])}</radialGradient>`;
  D += `<radialGradient id="nat-ao">${stops([[0, '#120d05', 0.6], [0.55, '#120d05', 0.3], [1, '#120d05', 0]])}</radialGradient>`;
  D += `<linearGradient id="nat-m-body" x1="0" x2="1">${stops([[0, '#625e59'], [0.45, '#7f786d'], [0.6, '#a59b88'], [1, '#b8ad97']])}</linearGradient>`;
  D += `<linearGradient id="nat-m-haze" x1="0" y1="1" x2="0" y2="0">${stops([[0, '#c8d5e2', 0], [0.45, '#c8d5e2', 0.08], [1, '#d6e0ea', 0.5]])}</linearGradient>`;
  D += `<linearGradient id="nat-m-foot" x1="0" y1="0" x2="0" y2="1">${stops([[0, '#7d7d58', 0], [0.82, '#7d7d58', 0], [1, '#7d7d58', 0.8]])}</linearGradient>`;
  const NATURE_DEFS = D;

  // Skala gatunku względem bohatera (52 px): oliwka wyższa od namiotu, platan i pinia górują nad domami.
  // Silnik może nią przeskalować własne cienie pod drzewami (A.NATURE_SCALE).
  const SCALE = { olive: 1.38, oak: 1.3, pine: 1.22, cypress: 1.22, bush: 1.2, rock: 1.1, reeds: 1.1, flowers: 1 };
  // Drzewa i krzewy: kilkanaście odmian na gatunek, malowanych raz we wzorcowej skali; drzewo w danym
  // miejscu dostaje odmianę wg skrótu położenia i obraz przeskalowany do swojego k (bez odbić lustrzanych:
  // światło musi zostać z prawej). Mapa z setką oliwek maluje ich 20, nie 100: szybszy pierwszy obraz.
  const VARIANTS = { olive: 20, cypress: 14, oak: 10, pine: 10, bush: 14 };
  const VREF = 1.2; // wzorzec nieco większy od typowego k: drzewa zwykle zmniejszamy (ostre), rzadko powiększamy
  const VAR = new Map();
  const IMG_RE = /^<image x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)" preserveAspectRatio="none" href="([^"]+)"\/>$/;
  function variantOf(kind, fn, vi) {
    const id = `${kind}:${vi}`;
    let v = VAR.get(id);
    if (!v) {
      const gx = 997 + vi * 7.31;
      const gy = 991 + vi * 3.17;
      const ks = VREF * (SCALE[kind] || 1);
      TINT = DRY?.[kind] || null;
      let m;
      try {
        m = IMG_RE.exec(fn(gx, gy, ks));
      } finally {
        TINT = null;
      }
      const [x, y] = iso(gx, gy);
      v = m ? { ks, dx: m[1] - x, dy: m[2] - y, w: +m[3], h: +m[4], url: m[5] } : { ks };
      VAR.set(id, v);
    }
    return v;
  }
  // Sam Antyk: malowane drzewa, krzewy i głazy Lakonii (img/nat-<rodzaj>-<i>.webp, gpt-image-2, cień rzucony w lewo
  // i styk z ziemią w obrazie) zamiast malowanych z kodu. Wymiary [szer., wys., stopa x, stopa y] w pikselach obrazu,
  // NAT_RS pikseli obrazu na piksel świata przy k = 1 (rozmiar jak dotychczasowe odmiany). Obrazy jako data URL:
  // drzewa idą do wypieku (SVG jako obraz nie wczytuje plików). Silnik czeka na nie razem z fakturami (najwyżej 4 s);
  // gdy się nie wczytają, zostają drzewa z kodu.
  const NAT_IMG = document.documentElement.dataset.theme === 'antyk'
    ? {
      olive: [[213,159,133.3,149.7],[169,136,108.8,129.0],[227,161,131.6,150.7],[160,127,112.3,120.2],[111,124,81.9,118.2],[238,113,121.4,100.5]],
      cypress: [[173,256,150.0,245.2],[203,294,173.5,282.7],[127,177,104.6,169.4],[147,205,121.0,197.0],[158,225,132.4,215.7]],
      pine: [[348,238,263.4,223.6],[330,233,231.3,219.6],[326,229,243.0,215.7]],
      oak: [[272,207,161.4,195.0],[273,204,173.8,192.1],[288,200,167.8,187.1]],
      bush: [[79,47,41.9,41.3],[81,49,46.1,43.1],[81,49,48.3,43.1],[83,50,49.6,44.0],[81,58,49.1,51.2],[83,52,46.2,45.8],[82,54,48.1,47.6],[80,55,47.4,48.5]],
      rock: [[72,53,37.5,46.7],[71,52,27.0,45.8],[85,33,56.0,26.9],[67,56,34.5,49.4],[77,35,26.1,28.7],[85,55,43.7,48.5],[74,52,34.8,45.8],[75,37,46.5,31.4]],
    }
    : null;
  const NAT_GROW = { bush: 1.25, rock: 1.2 };
  const NAT_RS = 2; // tyle, ile wypiek drzew (BAKE_RES w app.js): więcej tylko obciąża przed wypiekiem
  const NAT_URL = {};
  if (NAT_IMG) {
    const root = window.KISBoot?.root || document.baseURI;
    const asData = (b) => new Promise((ok, no) => {
      const fr = new FileReader();
      fr.onload = () => ok(fr.result);
      fr.onerror = no;
      fr.readAsDataURL(b);
    });
    const ready = Promise.all(Object.entries(NAT_IMG).map(async ([kind, list]) => {
      try {
        const urls = await Promise.all(list.map(async (_, i) => {
          const res = await fetch(new URL(`themes/antyk/img/nat-${kind}-${i + 1}.webp`, root));
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return asData(await res.blob());
        }));
        NAT_URL[kind] = urls;
      } catch (e) {
        console.warn('[antyk] malowana przyroda', kind, e);
      }
    }));
    const T = window.Textures;
    if (T?.prepare) {
      const api = Object.assign({}, T);
      const wait = () => Promise.race([ready, new Promise((ok) => setTimeout(ok, 4000))]);
      Object.defineProperty(api, 'prepare', { value: (...a) => Promise.all([T.prepare(...a), wait()]).then((r) => r[0]) });
      window.Textures = api;
    }
  }
  const painted = (kind, gx, gy, k) => {
    const urls = NAT_URL[kind];
    if (!urls) return null;
    const i = hash32(Math.round(gx * 1000), Math.round(gy * 1000), 7) % urls.length;
    const [w, h, fx, fy] = NAT_IMG[kind][i];
    // [g-antyk-grunt] krzewy i głazy trochę większe: w pełnym widoku łąka czytała się jako pusta plama
    const r = (k / NAT_RS) * (NAT_GROW[kind] || 1);
    const [x, y] = iso(gx, gy);
    return `<image x="${f(x - fx * r)}" y="${f(y - fy * r)}" width="${f(w * r)}" height="${f(h * r)}" preserveAspectRatio="none" href="${urls[i]}"/>`;
  };
  // Gdyby płótno zawiodło: skromna plama zieleni zamiast pustego miejsca.
  const safe = (kind, fn) => cached(kind, (gx, gy, k) => {
    const pi = NAT_IMG && painted(kind, gx, gy, k);
    if (pi) return pi;
    k *= SCALE[kind] || 1;
    try {
      const nv = VARIANTS[kind];
      if (nv) {
        const v = variantOf(kind, fn, hash32(Math.round(gx * 1000), Math.round(gy * 1000), 7) % nv);
        if (v.url) {
          const r = k / v.ks;
          const [x, y] = iso(gx, gy);
          return `<image x="${f(x + v.dx * r)}" y="${f(y + v.dy * r)}" width="${f(v.w * r)}" height="${f(v.h * r)}" preserveAspectRatio="none" href="${v.url}"/>`;
        }
      }
      return fn(gx, gy, k);
    } catch (e) {
      console.error('[nature]', kind, e);
      const [x, y] = iso(gx, gy);
      return `<ellipse cx="${f(x)}" cy="${f(y - 12 * k)}" rx="${f(10 * k)}" ry="${f(9 * k)}" fill="#6f7a52"/>`;
    }
  });

  Object.assign(A, {
    olive: safe('olive', olive),
    cypress: safe('cypress', cypress),
    oak: safe('oak', oak),
    pine: safe('pine', pine),
    bush: safe('bush', bush),
    rock: safe('rock', rock),
    reeds: safe('reeds', reeds),
    flowers: safe('flowers', flowers),
    mountain,
    NATURE_DEFS,
    NATURE_SCALE: SCALE,
  });
  window.NatureLoaded = true;
})();
