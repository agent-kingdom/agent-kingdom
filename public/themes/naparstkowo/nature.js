'use strict';
// Naparstkowo: przyroda w slotach rdzenia — rośliny w doniczkach i drobiazgi z przybornika na podłodze pokoju:
//   olive   oliwka w terakotowej donicy (najczęstsza),     cypress  sansewieria w wysokiej kremowej donicy,
//   oak     monstera w donicy (znak tego stylu),            pine     fikus lirolistny w koszu z juty,
//   bush    paproć albo sukulenty w miseczce,               rock     drobiazgi z przybornika (szpulka, guzik, kłębek,
//           naparstek, książeczki, poduszeczka na szpilki), reeds    pędzle i ołówki w słoiku z wodą albo trawa ozdobna
//           (tylko na brzegu misy),                          flowers  wazonik z gałązką albo rozsypane płatki (nie blokują).
// Każdą rzecz malujemy raz na płótnie jak akwarelę na papierze (laserunek, ciemniejszy brzeg plamy, granulacja,
// cienka sepiowa kreska, światło z prawej u góry) i oddajemy jako jeden <image> w tekście SVG; po kilka–kilkanaście
// odmian na rodzaj, odmiana i skala wg położenia (bez odbić: światło musi zostać z prawej). Stopa w A.iso(gx, gy).
// Zestaw do akwareli (kit) jest samowystarczalny i wspólny z tłem pokoju (landscape.js: window.NapBoard.kit), także
// w Workerze (OffscreenCanvas). Wygląd: art bible Naparstkowa, rozdz. 6.
(() => {
  const A = window.Art;
  if (!A) return;
  const iso = A.iso;

  // ---------- akwarela na płótnie ----------
  // mk(w, h) → płótno (HTMLCanvasElement albo OffscreenCanvas). Bez odwołań poza funkcję (Worker dostaje jej tekst).
  function kit(mk) {
    const TAU = Math.PI * 2;
    function rng(seed) {
      let s = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
      return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const col = (c) => (typeof c === 'string' ? hex(c) : c);
    const css = (c, a = 1) => {
      const v = col(c);
      return `rgba(${v[0] | 0},${v[1] | 0},${v[2] | 0},${a})`;
    };
    const mix = (a, b, t) => {
      const p = col(a);
      const q = col(b);
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    };
    const lerp = (a, b, t) => a + (b - a) * t;
    // Granulacja: okresowy szum 128×128 (jasny, do mnożenia) — pigment osiada w zagłębieniach papieru.
    const GS = 128;
    const gran = mk(GS, GS);
    {
      const g = gran.getContext('2d');
      const img = g.createImageData(GS, GS);
      const R = rng(4242);
      const grid = (n) => {
        const a = new Float32Array(n * n);
        for (let i = 0; i < a.length; i++) a[i] = R();
        return (x, y) => {
          const u = (x / GS) * n;
          const v = (y / GS) * n;
          const i = Math.floor(u);
          const j = Math.floor(v);
          const fu = u - i;
          const fv = v - j;
          const su = fu * fu * (3 - 2 * fu);
          const sv = fv * fv * (3 - 2 * fv);
          const i0 = i % n;
          const j0 = j % n;
          const i1 = (i0 + 1) % n;
          const j1 = (j0 + 1) % n;
          return a[j0 * n + i0] * (1 - su) * (1 - sv) + a[j0 * n + i1] * su * (1 - sv) + a[j1 * n + i0] * (1 - su) * sv + a[j1 * n + i1] * su * sv;
        };
      };
      const g16 = grid(16);
      const g64 = grid(64);
      for (let y = 0; y < GS; y++) {
        for (let x = 0; x < GS; x++) {
          const v = g16(x, y) * 0.45 + g64(x, y) * 0.35 + R() * 0.2;
          const k = (y * GS + x) * 4;
          const d = Math.max(0, v - 0.42) * 120;
          img.data[k] = 255 - d;
          img.data[k + 1] = 255 - d * 1.05;
          img.data[k + 2] = 255 - d * 0.95;
          img.data[k + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }
    let granPat = null;
    let granRS = 0;
    const granFill = (g, rs) => {
      if (!granPat || granRS !== rs) {
        granPat = g.createPattern(gran, 'repeat');
        try {
          granPat.setTransform(new DOMMatrix([1 / rs, 0, 0, 1 / rs, 0, 0]));
        } catch (e) {
          /* starsza przeglądarka: ziarno w skali płótna */
        }
        granRS = rs;
      }
      return granPat;
    };

    // Gładka zamknięta (albo otwarta) krzywa przez punkty (Catmull-Rom → Bézier).
    function smooth(pts, closed = true) {
      const p = new Path2D();
      const n = pts.length;
      if (n < 2) return p;
      p.moveTo(pts[0][0], pts[0][1]);
      const last = closed ? n : n - 1;
      for (let i = 0; i < last; i++) {
        const p0 = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[closed ? (i + 1) % n : i + 1];
        const p3 = pts[closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
        p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
      }
      if (closed) p.closePath();
      return p;
    }
    // Punkty plamy wokół elipsy z nierównym brzegiem (akwarela nie ma idealnych obrysów).
    function blobPts(cx, cy, rx, ry, R, n = 9, jag = 0.16, rot = 0) {
      const out = [];
      const a0 = R() * TAU;
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * TAU;
        const r = 1 + (R() - 0.5) * 2 * jag;
        const x = Math.cos(a) * rx * r;
        const y = Math.sin(a) * ry * r;
        out.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
      }
      return out;
    }
    const blob = (cx, cy, rx, ry, R, n, jag, rot) => smooth(blobPts(cx, cy, rx, ry, R, n, jag, rot));
    const poly = (pts, closed = true) => {
      const p = new Path2D();
      p.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
      if (closed) p.closePath();
      return p;
    };
    const ellipse = (cx, cy, rx, ry, rot = 0) => {
      const p = new Path2D();
      p.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
      return p;
    };
    // Laserunek: płaska plama + modelunek (cień z lewej u dołu, światło z prawej u góry) + ciemniejszy brzeg
    // (pigment zbiera się na krawędzi) + granulacja. box = [x0, y0, x1, y1] obrys do gradientu modelunku.
    function wash(g, path, base, o = {}) {
      const rs = o.rs || 2;
      g.save();
      if (o.fill !== false) {
        g.globalAlpha = o.alpha ?? 1;
        g.fillStyle = css(base);
        g.fill(path);
        g.globalAlpha = 1;
      }
      g.clip(path);
      if (o.box) {
        const [x0, y0, x1, y1] = o.box;
        const gr = g.createLinearGradient(lerp(x0, x1, o.gx0 ?? 0.05), lerp(y0, y1, o.gy0 ?? 0.95), lerp(x0, x1, o.gx1 ?? 0.95), lerp(y0, y1, o.gy1 ?? 0.05));
        gr.addColorStop(0, css(o.dark || base, o.shadeA ?? 0.5));
        gr.addColorStop(o.mid ?? 0.55, css(base, 0));
        gr.addColorStop(1, css(o.lite || base, o.liteA ?? 0.45));
        g.fillStyle = gr;
        g.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
      }
      if (o.rim !== 0) {
        const rc = o.rimC || mix(o.dark || base, '#3a2a30', 0.25);
        g.strokeStyle = css(rc, (o.rim ?? 0.3) * 0.45);
        g.lineWidth = (o.rimW ?? 2.2) * 2.2;
        g.stroke(path);
        g.strokeStyle = css(rc, o.rim ?? 0.3);
        g.lineWidth = (o.rimW ?? 2.2) * 0.75;
        g.stroke(path);
      }
      if (o.gran !== 0 && o.box) {
        const [x0, y0, x1, y1] = o.box;
        g.globalCompositeOperation = 'multiply';
        g.globalAlpha = o.gran ?? 0.55;
        g.fillStyle = granFill(g, rs);
        g.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
      }
      g.restore();
    }
    // Wykwit: jaśniejszy środek i ciemniejszy pierścień w obrębie plamy (kropla wody w mokrym laserunku).
    function bloom(g, path, cx, cy, r, c, a = 0.18) {
      g.save();
      g.clip(path);
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, css('#fff8ea', a * 0.6));
      gr.addColorStop(0.62, css('#fff8ea', 0));
      gr.addColorStop(0.86, css(c, a));
      gr.addColorStop(1, css(c, 0));
      g.fillStyle = gr;
      g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      g.restore();
    }
    // Kreska sepią (nie czarna); w — grubość w pikselach świata.
    function ink(g, path, w = 0.85, a = 0.85, c = '#5e412c') {
      g.save();
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.strokeStyle = css(c, a);
      g.lineWidth = w;
      g.stroke(path);
      g.restore();
    }
    const line = (pts) => poly(pts, false);
    // Miękki cień na podłodze (szaro-fioletowy, nigdy czarny).
    function floorShadow(g, cx, cy, rx, ry, a = 0.3) {
      g.save();
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rx);
      gr.addColorStop(0, `rgba(70,50,80,${a})`);
      gr.addColorStop(0.55, `rgba(70,50,80,${a * 0.6})`);
      gr.addColorStop(1, 'rgba(70,50,80,0)');
      g.translate(cx, cy);
      g.scale(1, ry / rx);
      g.translate(-cx, -cy);
      g.fillStyle = gr;
      g.beginPath();
      g.arc(cx, cy, rx, 0, TAU);
      g.fill();
      g.restore();
    }
    // Walec w rzucie (donica, szpulka, słoik): bok z modelunkiem + górna elipsa; zwraca ścieżki.
    // rx — promień góry, rb — dołu, h — wysokość, y0 — wysokość dołu (zwykle 0), cx — środek.
    function cylinder(g, cx, y0, rx, rb, h, c, o = {}) {
      const ry = rx * 0.5;
      const rby = rb * 0.5;
      const top = y0 - h;
      const side = new Path2D();
      side.moveTo(cx - rx, top);
      side.lineTo(cx - rb, y0);
      side.ellipse(cx, y0, rb, rby, 0, Math.PI, 0, true);
      side.lineTo(cx + rx, top);
      side.ellipse(cx, top, rx, ry, 0, 0, Math.PI, false);
      side.closePath();
      const box = [cx - Math.max(rx, rb), top - ry, cx + Math.max(rx, rb), y0 + rby];
      g.save();
      g.fillStyle = css(c.base);
      g.fill(side);
      g.clip(side);
      // modelunek walca: cień z lewej, światło trochę na prawo od środka, odbite światło na samym brzegu
      const gr = g.createLinearGradient(cx - rx, 0, cx + rx, 0);
      gr.addColorStop(0, css(c.dark, 0.85));
      gr.addColorStop(0.28, css(c.dark, 0.35));
      gr.addColorStop(0.62, css(c.lite, 0.35));
      gr.addColorStop(0.82, css(c.lite, 0.55));
      gr.addColorStop(1, css(c.base, 0.1));
      g.fillStyle = gr;
      g.fillRect(box[0] - 1, box[1], box[2] - box[0] + 2, box[3] - box[1] + 2);
      g.restore();
      wash(g, side, c.base, { fill: false, box, rim: o.rim ?? 0.28, gran: o.gran ?? 0.5, dark: c.dark, liteA: 0, shadeA: 0, rs: o.rs });
      const lid = ellipse(cx, top, rx, ry);
      return { side, lid, top, ry, box };
    }
    // Liść: od nasady (x, y) pod kątem a, długość L, szerokość W (połowa), ugięcie b; kształt shape(t) → szerokość 0..1.
    function leafPts(x, y, a, L, W, b = 0, squash = 1, shape = (t) => Math.sin(Math.PI * Math.pow(t, 0.85)), n = 10) {
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const up = [];
      const dn = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const u = t * L;
        const off = b * Math.sin(Math.PI * t) * L;
        const w = W * shape(t);
        for (const [arr, s] of [[up, 1], [dn, -1]]) {
          const v = off + s * w;
          arr.push([x + ca * u - sa * v, y + (sa * u + ca * v) * squash]);
        }
      }
      return up.concat(dn.reverse().slice(1, -1));
    }
    return { TAU, rng, hex, css, mix, lerp, smooth, blobPts, blob, poly, ellipse, line, wash, bloom, ink, floorShadow, cylinder, leafPts };
  }
  window.NapBoard = { kit };

  // ---------- malowanie odmian ----------
  const RS = 2.4; // pikseli obrazu na piksel mapy (wypiek mapy liczy w 2, zapas na k do 1.25)
  const K = kit((w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  });
  const { TAU, rng, mix, lerp, blob, poly, ellipse, line, wash, bloom, ink, floorShadow, cylinder, leafPts } = K;
  const f1 = (v) => Math.round(v * 10) / 10;
  let CV = null;
  // Maluje rzecz o stopie w (0, 0) w obrysie [x0, y0, x1, y1] (piksele mapy) i zwraca obraz z przesunięciem.
  function paint(box, draw) {
    const [x0, y0, x1, y1] = box.map((v, i) => (i < 2 ? Math.floor(v) : Math.ceil(v)));
    const W = Math.max(1, Math.round((x1 - x0) * RS));
    const H = Math.max(1, Math.round((y1 - y0) * RS));
    CV ||= document.createElement('canvas');
    CV.width = W;
    CV.height = H;
    const g = CV.getContext('2d');
    g.setTransform(RS, 0, 0, RS, -x0 * RS, -y0 * RS);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    draw(g);
    let url = CV.toDataURL('image/webp', 0.92);
    if (!url.startsWith('data:image/webp')) url = CV.toDataURL('image/png');
    return { dx: x0, dy: y0, w: x1 - x0, h: y1 - y0, url };
  }

  // Paleta (art bible 3.1–3.2).
  const P = {
    terra: { base: '#c27a50', dark: '#9c5a38', lite: '#dc9564', rim: '#d48a5e' },
    cream: { base: '#ece2cf', dark: '#cfc2a8', lite: '#f8f1e2' },
    sage: { base: '#b7c2a2', dark: '#94a080', lite: '#d3dbc2' },
    blush: { base: '#e9c4b8', dark: '#cf9f92', lite: '#f6ddd4' },
    oat: { base: '#e6d8bf', dark: '#c9b797', lite: '#f4ead8' },
    jute: { base: '#c8ae86', dark: '#a88d66', lite: '#dcc7a3' },
    walnut: { base: '#7a5235', dark: '#5a3a24', lite: '#9a6c47' },
    brass: { base: '#c99a45', dark: '#8a6125', lite: '#f0cd86' },
    soil: '#5a4334',
    olive: { base: '#8a9a6e', dark: '#5f6e48', lite: '#b8c49a', trunk: '#7a5e44' },
    monstera: { base: '#4f6b3e', dark: '#34482a', lite: '#7b9a5c', vein: '#a9bf86' },
    ficus: { base: '#5c7a46', dark: '#3f5a36', lite: '#86a565' },
    sans: { base: '#3f5a36', dark: '#2c4026', lite: '#6f8a52', edge: '#d9d29a' },
    succ: { base: '#9fb3a6', dark: '#73897c', lite: '#c9d6cb', tip: '#d9a3a0' },
    fern: { base: '#6f8f4e', dark: '#4f6b3e', lite: '#9cb874' },
  };
  const SEPIA = '#5e412c';

  // Donica: walec z wywiniętym brzegiem i ziemią; zwraca wysokość brzegu (tam wyrastają łodygi).
  function pot(g, R, { rx, h, c, rb = 0.8, rim = 0.2, soil = true, lip = 1.07 }) {
    floorShadow(g, -rx * 0.15, 0.6, rx * 1.35, rx * 0.62, 0.34);
    const body = cylinder(g, 0, 0, rx, rx * rb, h * (1 - rim * 0.6), c, { rs: RS });
    ink(g, body.side, 0.8, 0.7, SEPIA);
    let top = body.top;
    if (rim > 0) {
      const rh = h * rim;
      const band = cylinder(g, 0, top, rx * lip, rx * lip * 0.98, rh, { base: c.rim || c.base, dark: c.dark, lite: c.lite }, { rs: RS, gran: 0.4 });
      ink(g, band.side, 0.75, 0.75, SEPIA);
      top = band.top;
      const rr = rx * lip;
      // wnętrze donicy: ciemna ziemia albo cień wnętrza
      g.fillStyle = K.css(mix(c.rim || c.base, '#ffffff', 0.18));
      g.fill(ellipse(0, top, rr, rr * 0.5));
      g.fillStyle = K.css(soil ? P.soil : mix(c.dark, '#5a4652', 0.4));
      g.fill(ellipse(0.2, top + 0.4, rr * 0.82, rr * 0.38));
      ink(g, ellipse(0, top, rr, rr * 0.5), 0.6, 0.6, SEPIA);
    } else {
      g.fillStyle = K.css(soil ? P.soil : c.dark);
      g.fill(ellipse(0, top + 0.3, rx * 0.86, rx * 0.4));
      ink(g, ellipse(0, top, rx, rx * 0.5), 0.6, 0.6, SEPIA);
    }
    return top;
  }

  const tipOf = (x, y, a, L, b, squash) => [x + Math.cos(a) * L - Math.sin(a) * 0, y + Math.sin(a) * L * squash];

  // ---------- oliwka w donicy ----------
  function olive(g, R) {
    const top = pot(g, R, { rx: 13 + R() * 3, h: 14 + R() * 3, c: P.terra, rim: 0.24 });
    // pień: dwa skręcone pędy, u góry rozgałęzione
    const cy = -40 - R() * 6;
    const cx = (R() - 0.5) * 6;
    const trunk = [];
    for (let k = 0; k < 2; k++) {
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        pts.push([lerp((k - 0.5) * 2, cx + (k - 0.5) * 8, t) + Math.sin(t * 5 + k * 2) * 1.6, lerp(top + 1, cy + 6, t)]);
      }
      trunk.push(pts);
    }
    for (const pts of trunk) {
      ink(g, line(pts), 2.6, 1, P.olive.trunk);
      ink(g, line(pts.map(([x, y]) => [x + 0.6, y])), 1, 0.6, '#a08262');
      ink(g, line(pts.map(([x, y]) => [x - 1.1, y])), 0.6, 0.55, SEPIA);
    }
    // korona: trzy–cztery luźne, przejrzyste plamy laserunku szersze niż wyższe, na nich gęste srebrzyste listki
    const masses = [];
    const n = 3 + Math.floor(R() * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R() * 0.8;
      masses.push([cx + Math.cos(a) * (8 + R() * 6), cy + Math.sin(a) * (3 + R() * 3) - 2, 9 + R() * 5, 5.5 + R() * 2.5]);
    }
    const box = [cx - 26, cy - 20, cx + 26, cy + 12];
    for (const [x, y, rx, ry] of masses) {
      const p = blob(x, y, rx, ry, R, 9, 0.24);
      wash(g, p, P.olive.base, { box, dark: P.olive.dark, lite: P.olive.lite, alpha: 0.5, rim: 0.25, rs: RS, gran: 0.4 });
    }
    // gałązki widoczne w prześwitach
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (R() - 0.5) * 2.6;
      const L = 8 + R() * 8;
      ink(g, line([[cx + (R() - 0.5) * 4, cy + 4], [cx + Math.cos(a) * L, cy + 4 + Math.sin(a) * L * 0.7]]), 0.7, 0.8, P.olive.trunk);
    }
    // listki: wąskie, srebrzyste, ciemne z lewej u dołu, jasne z prawej u góry
    for (let i = 0; i < 170; i++) {
      const [mx, my, rx, ry] = masses[Math.floor(R() * masses.length)];
      const a = R() * TAU;
      const d = Math.sqrt(R()) * 1.08;
      const x = mx + Math.cos(a) * rx * d;
      const y = my + Math.sin(a) * ry * d;
      const lit = (x - cx) * 0.05 - (y - cy) * 0.07 + (R() - 0.5) * 0.7;
      const c = lit > 0.3 ? P.olive.lite : lit < -0.3 ? P.olive.dark : P.olive.base;
      g.fillStyle = K.css(c, 0.92);
      g.fill(ellipse(x, y, 2.3 + R() * 0.9, 0.7 + R() * 0.3, (R() - 0.5) * 2.4));
    }
    for (let i = 0; i < 16; i++) {
      g.fillStyle = 'rgba(236,240,220,.8)';
      g.fill(ellipse(cx + 3 + R() * 15, cy - 11 + R() * 10, 1.5, 0.5, (R() - 0.5) * 2));
    }
  }

  // ---------- sansewieria w wysokiej donicy ----------
  function cypress(g, R) {
    const glaze = [P.cream, P.oat, P.sage, P.blush][Math.floor(R() * 4)];
    const top = pot(g, R, { rx: 10 + R() * 2, h: 19 + R() * 3, c: glaze, rb: 0.92, rim: 0.12, lip: 1.02 });
    const n = 6 + Math.floor(R() * 4);
    const leaves = [];
    for (let i = 0; i < n; i++) {
      const x = (R() - 0.5) * 12;
      const a = -Math.PI / 2 + (x / 12) * 0.5 + (R() - 0.5) * 0.35;
      leaves.push({ x, a, L: 26 + R() * 14, W: 2.2 + R() * 1.4, b: (R() - 0.5) * 0.12, back: R() < 0.4 });
    }
    leaves.sort((p, q) => (q.back - p.back) || p.L - q.L);
    for (const lf of leaves) {
      const pts = leafPts(lf.x, top + 1.5, lf.a, lf.L, lf.W, lf.b, 1, (t) => Math.min(1, t * 6) * Math.pow(1 - t, 0.55));
      const p = poly(pts);
      const base = lf.back ? P.sans.dark : P.sans.base;
      wash(g, p, base, { box: [lf.x - 6, top - lf.L, lf.x + 6, top + 2], dark: P.sans.dark, lite: P.sans.lite, rim: 0.25, gx0: 0, gy0: 0.5, gx1: 1, gy1: 0.5, rs: RS, gran: 0.35 });
      // poprzeczne jasne pasy (zygzak) i kremowy brzeg
      g.save();
      g.clip(p);
      g.strokeStyle = K.css(P.sans.lite, 0.55);
      g.lineWidth = 0.9;
      for (let t = 0.1; t < 0.95; t += 0.07 + R() * 0.04) {
        const [x0, y0] = [lf.x + Math.cos(lf.a) * lf.L * t, top + 1.5 + Math.sin(lf.a) * lf.L * t];
        g.beginPath();
        g.moveTo(x0 - 4, y0 + 0.8);
        g.lineTo(x0 - 1.2, y0 - 0.6);
        g.lineTo(x0 + 1.2, y0 + 0.6);
        g.lineTo(x0 + 4, y0 - 0.8);
        g.stroke();
      }
      g.restore();
      ink(g, p, 0.9, 0.85, P.sans.edge);
      ink(g, p, 0.35, 0.55, SEPIA);
    }
  }

  // ---------- monstera w donicy ----------
  // Liść w kształcie serca, widziany pod kątem (squash), z wcięciami od brzegu ku nerwowi (wycięte: prześwit).
  const HEART = (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)), 0.7) * (1 - 0.2 * t);
  function monsteraLeaf(g, R, x, y, a, L, Wd, squash, tone) {
    const pts = leafPts(x, y, a, L, Wd, (R() - 0.5) * 0.08, squash, HEART, 14);
    const p = K.smooth(pts);
    const c = tone > 0.3 ? mix(P.monstera.base, P.monstera.lite, 0.55) : tone < -0.3 ? P.monstera.dark : P.monstera.base;
    const bb = [x - L, y - L * squash - 2, x + L, y + L * squash + 2];
    wash(g, p, c, { box: bb, dark: P.monstera.dark, lite: mix(P.monstera.lite, '#ffffff', 0.15), rim: 0.38, rs: RS, gran: 0.4 });
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const P2 = (u, v) => [x + ca * u - sa * v, y + (sa * u + ca * v) * squash];
    // nerwy: główny i boczne
    g.save();
    g.clip(p);
    g.strokeStyle = K.css(P.monstera.vein, 0.55);
    g.lineWidth = 0.55;
    g.beginPath();
    g.moveTo(...P2(0, 0));
    g.lineTo(...P2(L * 0.95, 0));
    g.stroke();
    g.restore();
    ink(g, p, 0.7, 0.8, SEPIA);
    // wcięcia: kliny od brzegu (prześwit przez liść)
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (const t of [0.26, 0.43, 0.6, 0.76]) {
      if (R() < 0.15) continue;
      for (const sg of [1, -1]) {
        const w = Wd * HEART(t);
        const q = [P2((t - 0.035) * L, sg * w * 1.1), P2((t + 0.045) * L, sg * w * 0.3), P2((t + 0.03) * L, sg * w * 1.1)];
        g.beginPath();
        g.moveTo(q[0][0], q[0][1]);
        g.lineTo(q[1][0], q[1][1]);
        g.lineTo(q[2][0], q[2][1]);
        g.closePath();
        g.fill();
      }
    }
    g.restore();
  }
  function oak(g, R) {
    const glaze = R() < 0.6 ? P.terra : [P.cream, P.oat][Math.floor(R() * 2)];
    const top = pot(g, R, { rx: 15 + R() * 3, h: 17 + R() * 4, c: glaze, rim: glaze === P.terra ? 0.22 : 0.1 });
    const n = 5 + Math.floor(R() * 3);
    const leaves = [];
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const ang = -Math.PI / 2 + side * (0.25 + R() * 0.85);
      const reach = 16 + R() * 16;
      const sx = (R() - 0.5) * 5;
      const tx = sx + Math.cos(ang) * reach;
      const ty = top - 10 - Math.abs(Math.sin(ang)) * reach * 0.85 - R() * 6;
      leaves.push({ sx, tx, ty, a: side > 0 ? -0.35 + (R() - 0.5) * 0.9 : Math.PI + 0.35 + (R() - 0.5) * 0.9, L: 19 + R() * 7, Wd: 10 + R() * 3, sq: 0.6 + R() * 0.3, depth: ty });
    }
    for (const lf of leaves) {
      const pts = [[lf.sx, top + 1], [lerp(lf.sx, lf.tx, 0.35), lerp(top, lf.ty, 0.7)], [lf.tx, lf.ty]];
      ink(g, K.smooth(pts, false), 1.3, 0.95, P.monstera.dark);
    }
    leaves.sort((p, q) => p.depth - q.depth);
    for (const lf of leaves) monsteraLeaf(g, R, lf.tx, lf.ty, lf.a, lf.L, lf.Wd, lf.sq, (Math.cos(lf.a) > 0 ? 0.35 : -0.15) + (R() - 0.5) * 0.6);
  }

  // ---------- fikus lirolistny w koszu ----------
  function basket(g, R, rx, h) {
    floorShadow(g, -rx * 0.15, 0.6, rx * 1.35, rx * 0.62, 0.34);
    const b = cylinder(g, 0, 0, rx, rx * 0.86, h, P.jute, { rs: RS, gran: 0.6 });
    // splot: rzędy krótkich ukośnych ściegów
    g.save();
    g.clip(b.side);
    g.lineWidth = 0.8;
    for (let row = 0; row < 7; row++) {
      const y = -h + 2 + (row * (h - 2)) / 6.5;
      for (let i = -8; i <= 8; i++) {
        const t = i / 8;
        const x = Math.sin((t * Math.PI) / 2) * rx * 0.98;
        const yy = y + Math.cos((t * Math.PI) / 2) * rx * 0.5 * (row / 7 + 0.4) * 0.9;
        g.strokeStyle = K.css((i + row) % 2 ? P.jute.dark : P.jute.lite, 0.55);
        g.beginPath();
        g.moveTo(x - 1.4, yy - 0.9 * ((row % 2) * 2 - 1));
        g.lineTo(x + 1.4, yy + 0.9 * ((row % 2) * 2 - 1));
        g.stroke();
      }
    }
    g.restore();
    ink(g, b.side, 0.8, 0.75, SEPIA);
    // gruby brzeg z warkocza
    g.fillStyle = K.css(P.jute.lite);
    const rim = ellipse(0, b.top, rx * 1.04, rx * 0.54);
    g.fill(rim);
    g.fillStyle = K.css(P.soil);
    g.fill(ellipse(0.2, b.top + 0.4, rx * 0.84, rx * 0.4));
    ink(g, rim, 0.7, 0.7, SEPIA);
    return b.top;
  }
  function pine(g, R) {
    const top = basket(g, R, 13 + R() * 3, 15 + R() * 4);
    const lean = (R() - 0.5) * 6;
    const H = 52 + R() * 12;
    const stem = [[0, top + 1], [lean * 0.4, top - H * 0.5], [lean, top - H]];
    ink(g, K.smooth(stem, false), 2.2, 1, '#6b4f38');
    ink(g, K.smooth(stem.map(([x, y]) => [x + 0.6, y]), false), 0.7, 0.6, '#9a7a58');
    const n = 7 + Math.floor(R() * 4);
    const leaves = [];
    for (let i = 0; i < n; i++) {
      const t = 0.42 + (i / n) * 0.6 + (R() - 0.5) * 0.06;
      const x = lerp(0, lean, Math.min(1, t));
      const y = top - H * Math.min(1.02, t);
      const side = i % 2 ? 1 : -1;
      const a = -Math.PI / 2 + side * (0.5 + R() * 0.7) - (t > 0.95 ? side * 0.4 : 0);
      leaves.push({ x, y, a, L: 15 + R() * 7, W: 6 + R() * 2.5, depth: y + (R() - 0.5) * 6 });
    }
    leaves.sort((p, q) => q.depth - p.depth);
    // liście jak skrzypce: szersze przy czubku, falisty brzeg, błyszczące
    const fiddle = (t) => (0.35 + 0.65 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.6)) * (t < 0.45 ? 0.7 + 0.3 * Math.sin(t * 7) : 1) * Math.min(1, t * 5);
    for (const lf of leaves) {
      const pts = leafPts(lf.x, lf.y, lf.a, lf.L, lf.W, (R() - 0.5) * 0.1, 0.78, fiddle, 12);
      const p = K.smooth(pts);
      const tone = Math.cos(lf.a + 0.6);
      const base = tone > 0.3 ? mix(P.ficus.base, P.ficus.lite, 0.4) : P.ficus.base;
      wash(g, p, base, { box: [lf.x - lf.L, lf.y - lf.L, lf.x + lf.L, lf.y + lf.L * 0.4], dark: P.ficus.dark, lite: P.ficus.lite, rim: 0.36, rs: RS, gran: 0.35 });
      // połysk i nerwy
      const tp = tipOf(lf.x, lf.y, lf.a, lf.L * 0.85, 0, 0.78);
      g.save();
      g.clip(p);
      g.strokeStyle = 'rgba(214,226,190,.6)';
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(lf.x, lf.y);
      g.lineTo(tp[0], tp[1]);
      g.stroke();
      g.fillStyle = 'rgba(236,242,222,.35)';
      g.fill(ellipse(lerp(lf.x, tp[0], 0.6) + 1.2, lerp(lf.y, tp[1], 0.6) - 0.8, lf.W * 0.45, lf.W * 0.2, lf.a));
      g.restore();
      ink(g, p, 0.7, 0.8, SEPIA);
    }
  }

  // ---------- paproć albo sukulenty w miseczce ----------
  function bowl(g, R, rx, h, c) {
    floorShadow(g, -rx * 0.12, 0.5, rx * 1.3, rx * 0.6, 0.3);
    const b = cylinder(g, 0, 0, rx, rx * 0.62, h, c, { rs: RS, gran: 0.4 });
    ink(g, b.side, 0.75, 0.75, SEPIA);
    g.fillStyle = K.css(mix(c.base, '#ffffff', 0.2));
    const rim = ellipse(0, b.top, rx, rx * 0.5);
    g.fill(rim);
    g.fillStyle = K.css(P.soil);
    g.fill(ellipse(0.2, b.top + 0.3, rx * 0.86, rx * 0.4));
    ink(g, rim, 0.6, 0.7, SEPIA);
    return b.top;
  }
  function bush(g, R) {
    const glaze = [P.cream, P.sage, P.blush, P.oat, P.terra][Math.floor(R() * 5)];
    const fern = R() < 0.5;
    const top = bowl(g, R, 11 + R() * 4, 6 + R() * 2, glaze);
    if (fern) {
      const n = 8 + Math.floor(R() * 4);
      const fr = [];
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + ((i / (n - 1)) - 0.5) * 2.6 + (R() - 0.5) * 0.25;
        fr.push({ a, L: 13 + R() * 9, depth: Math.sin(a) });
      }
      fr.sort((p, q) => p.depth - q.depth);
      for (const f of fr) {
        const pts = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          const droop = t * t * 0.9;
          pts.push([Math.cos(f.a) * f.L * t, top + Math.sin(f.a) * f.L * t * 0.9 + droop * f.L * 0.45]);
        }
        const lit = Math.cos(f.a + 0.8) > 0;
        // listki po obu stronach osi
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1];
          const [x1, y1] = pts[i];
          const dx = x1 - x0;
          const dy = y1 - y0;
          const L = Math.hypot(dx, dy) || 1;
          const s = 3.4 * (1 - i / pts.length) + 1;
          for (const sg of [1, -1]) {
            const p = ellipse(x1 - (dy / L) * s * 0.6 * sg, y1 + (dx / L) * s * 0.6 * sg, s * 0.75, s * 0.32, Math.atan2(dy, dx) + sg * 0.9);
            g.fillStyle = K.css(lit ? (i % 2 ? P.fern.lite : P.fern.base) : (i % 2 ? P.fern.base : P.fern.dark), 0.92);
            g.fill(p);
          }
        }
        ink(g, K.smooth(pts, false), 0.55, 0.75, P.fern.dark);
      }
    } else {
      const n = 3 + Math.floor(R() * 3);
      const ros = [];
      for (let i = 0; i < n; i++) ros.push({ x: (R() - 0.5) * 13, y: top - 2 + (R() - 0.5) * 3, r: 4.6 + R() * 2.8 });
      ros.sort((p, q) => p.y - q.y);
      for (const r of ros) {
        // rozeta: grube liście dookoła środka, z przodu większe
        const m = 9 + Math.floor(R() * 4);
        for (let ring = 0; ring < 2; ring++) {
          for (let i = 0; i < m; i++) {
            const a = (i / m) * TAU + ring * 0.35;
            const rr = r.r * (ring ? 0.55 : 1);
            const pts = leafPts(r.x, r.y - ring * 2.4, a + (ring ? 0 : 0) , rr * 1.2, rr * 0.42, 0, 0.62, (t) => Math.sin(Math.PI * Math.min(1, t * 1.1)) * (1 - t * 0.35));
            const p = K.smooth(pts);
            const lit = Math.cos(a + 0.9) * 0.5 + (ring ? 0.3 : 0);
            wash(g, p, lit > 0.15 ? P.succ.lite : lit < -0.2 ? P.succ.dark : P.succ.base, { rim: 0.3, gran: 0, rs: RS });
            g.fillStyle = K.css(P.succ.tip, 0.7);
            const tp = [r.x + Math.cos(a) * rr * 1.12, r.y - ring * 2.4 + Math.sin(a) * rr * 1.12 * 0.62];
            g.fill(ellipse(tp[0], tp[1], 0.9, 0.6));
          }
        }
        ink(g, ellipse(r.x, r.y - 0.4, r.r * 1.05, r.r * 0.55), 0.4, 0.35, SEPIA);
      }
    }
  }

  // ---------- drobiazgi z przybornika ----------
  const THREAD = ['#e6d8bf', '#b7c2a2', '#e9c4b8', '#7d5c7a', '#6b7480', '#d9a441', '#c98f8f'];
  const BUTTON = [['#efe6d6', '#cdbd9b'], ['#7a5235', '#5a3a24'], ['#4a4f6a', '#33374c'], ['#c9a13f', '#9b7a2c'], ['#d9a9a0', '#b9867c']];
  function spool(g, R, x, y, s = 1) {
    const rf = 6.6 * s;
    const h = 12 * s + R() * 3 * s;
    floorShadow(g, x - rf * 0.2, y + 0.5, rf * 1.4, rf * 0.65, 0.32);
    const tc = THREAD[Math.floor(R() * THREAD.length)];
    // dolny krążek, nici, górny krążek
    const fl = (yy) => cylinder(g, x, yy, rf, rf, 2 * s, P.walnut, { rs: RS, gran: 0.4 });
    const b = fl(y);
    ink(g, b.side, 0.6, 0.7, SEPIA);
    const th = cylinder(g, x, y - 2 * s, rf * 0.78, rf * 0.78, h - 4 * s, { base: tc, dark: mix(tc, '#3a2a30', 0.35), lite: mix(tc, '#ffffff', 0.35) }, { rs: RS, gran: 0.3 });
    g.save();
    g.clip(th.side);
    g.strokeStyle = K.css(mix(tc, '#2a1a20', 0.3), 0.35);
    g.lineWidth = 0.4;
    for (let yy = y - 2 * s; yy > y - h + 2 * s; yy -= 0.9) {
      g.beginPath();
      g.ellipse(x, yy, rf * 0.78, rf * 0.39, 0, 0, Math.PI);
      g.stroke();
    }
    g.restore();
    const t = fl(y - h + 2 * s);
    g.fillStyle = K.css(P.walnut.lite);
    g.fill(t.lid);
    g.fillStyle = K.css(P.walnut.dark);
    g.fill(ellipse(x, t.top, rf * 0.28, rf * 0.14));
    ink(g, t.side, 0.6, 0.7, SEPIA);
    ink(g, t.lid, 0.55, 0.7, SEPIA);
    // luźna nitka
    if (R() < 0.6) {
      const pts = [[x + rf * 0.7, y - h * 0.5], [x + rf * 1.4, y - 1], [x + rf * 2.4, y + 1.5], [x + rf * 3.2, y + 0.5]];
      ink(g, K.smooth(pts, false), 0.7, 0.85, tc);
    }
  }
  function button(g, R, x, y, s = 1) {
    const [c0, c1] = BUTTON[Math.floor(R() * BUTTON.length)];
    const r = (8 + R() * 3) * s;
    const th = 2.4 * s;
    floorShadow(g, x - r * 0.15, y + 0.6, r * 1.25, r * 0.6, 0.3);
    const b = cylinder(g, x, y, r, r, th, { base: c0, dark: c1, lite: mix(c0, '#ffffff', 0.3) }, { rs: RS, gran: 0.35 });
    g.fillStyle = K.css(mix(c0, '#ffffff', 0.1));
    g.fill(b.lid);
    // wgłębienie i 4 dziurki
    ink(g, ellipse(x, b.top, r * 0.72, r * 0.36), 0.6, 0.55, c1);
    g.fillStyle = K.css(mix(c1, '#2a1a10', 0.5), 0.9);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fill(ellipse(x + dx * r * 0.22, b.top + dy * r * 0.11, r * 0.09, r * 0.05));
    g.fillStyle = 'rgba(255,250,236,.45)';
    g.fill(ellipse(x + r * 0.35, b.top - r * 0.18, r * 0.3, r * 0.09, -0.3));
    ink(g, b.side, 0.6, 0.7, SEPIA);
    ink(g, b.lid, 0.6, 0.75, SEPIA);
  }
  function yarn(g, R, x, y, s = 1) {
    const r = (6.5 + R() * 2) * s;
    const c = THREAD[Math.floor(R() * THREAD.length)];
    floorShadow(g, x - r * 0.3, y + 0.5, r * 1.5, r * 0.6, 0.32);
    const p = ellipse(x, y - r * 0.92, r, r * 0.95);
    wash(g, p, c, { box: [x - r, y - 2 * r, x + r, y], dark: mix(c, '#3a2a30', 0.4), lite: mix(c, '#ffffff', 0.4), rim: 0.35, rs: RS, gran: 0.5 });
    g.save();
    g.clip(p);
    g.strokeStyle = K.css(mix(c, '#2a1a20', 0.35), 0.45);
    g.lineWidth = 0.55;
    for (let i = 0; i < 9; i++) {
      const a = R() * Math.PI;
      g.beginPath();
      g.ellipse(x, y - r * 0.92, r * (0.5 + R() * 0.5), r * 0.95, a, 0, TAU);
      g.stroke();
    }
    g.restore();
    ink(g, p, 0.7, 0.8, SEPIA);
    const pts = [[x + r * 0.6, y - r * 0.4], [x + r * 1.5, y + 0.6], [x + r * 2.6, y - 0.4], [x + r * 3.6, y + 1.2], [x + r * 4.4, y + 0.4]];
    ink(g, K.smooth(pts, false), 0.85, 0.9, c);
  }
  function thimble(g, R, x, y, s = 1) {
    // naparstek na boku: ścięty stożek leżący, otwór w prawo (do światła)
    const L = 10 * s;
    const r0 = 3.4 * s;
    const r1 = 4.4 * s;
    floorShadow(g, x - 1, y + 0.5, L * 0.8, 3 * s, 0.3);
    const ax = x - L * 0.5;
    const bx = x + L * 0.5;
    const p = new Path2D();
    p.moveTo(ax, y - 2 * r0);
    p.lineTo(bx, y - 2 * r1);
    p.lineTo(bx, y);
    p.lineTo(ax, y);
    p.ellipse(ax, y - r0, r0 * 0.45, r0, 0, Math.PI / 2, -Math.PI / 2, false);
    p.closePath();
    wash(g, p, P.brass.base, { box: [ax - 2, y - 2 * r1, bx, y], dark: P.brass.dark, lite: P.brass.lite, gx0: 0.5, gy0: 1, gx1: 0.5, gy1: 0, rim: 0.3, rs: RS, gran: 0.3 });
    g.fillStyle = K.css(P.brass.dark, 0.7);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fill(ellipse(ax + 1.5 * s + i * 2.1 * s, y - r0 * 0.4 - j * 2 * s * (1 + i * 0.05) - 0.8, 0.45 * s, 0.4 * s));
    g.fillStyle = K.css('#5e3f17', 0.85);
    g.fill(ellipse(bx, y - r1, r1 * 0.42, r1));
    g.fillStyle = K.css('#e4bd72');
    ink(g, ellipse(bx, y - r1, r1 * 0.42, r1), 1.1, 0.9, '#e4bd72');
    g.fillStyle = 'rgba(255,243,207,.75)';
    g.fill(ellipse(x, y - r1 * 1.55, L * 0.32, 0.5 * s, -0.08));
    ink(g, p, 0.6, 0.8, SEPIA);
  }
  function books(g, R, x, y, s = 1) {
    const n = 2 + Math.floor(R() * 2);
    const COV = ['#e9c4b8', '#b7c2a2', '#ece2cf', '#4a4f6a', '#d9a441', '#c98f8f', '#7d5c7a'];
    floorShadow(g, x - 3, y + 1, 14 * s, 6 * s, 0.32);
    let z = 0;
    for (let i = 0; i < n; i++) {
      const w = (0.34 + R() * 0.1) * s;
      const d = (0.24 + R() * 0.06) * s;
      const h = (2.4 + R() * 1.2) * s;
      const off = (R() - 0.5) * 0.08;
      const c = COV[Math.floor(R() * COV.length)];
      const gx = off - w / 2;
      const gy = -d / 2;
      // pudełko w rzucie: lewa ściana (grzbiet), prawa (strony), wierzch
      const pt = (a, b, hh) => [x + (a - b) * 32, y + (a + b) * 16 - hh];
      const L = [pt(gx, gy + d, z), pt(gx + w, gy + d, z), pt(gx + w, gy + d, z + h), pt(gx, gy + d, z + h)];
      const Rr = [pt(gx + w, gy, z), pt(gx + w, gy + d, z), pt(gx + w, gy + d, z + h), pt(gx + w, gy, z + h)];
      const T = [pt(gx, gy, z + h), pt(gx + w, gy, z + h), pt(gx + w, gy + d, z + h), pt(gx, gy + d, z + h)];
      g.fillStyle = K.css(mix(c, '#3a2a30', 0.25));
      g.fill(poly(L));
      g.fillStyle = K.css('#f3ead8');
      g.fill(poly(Rr));
      g.strokeStyle = 'rgba(160,140,110,.5)';
      g.lineWidth = 0.35;
      for (let k = 1; k < 4; k++) {
        const a = pt(gx + w, gy, z + (h * k) / 4);
        const b = pt(gx + w, gy + d, z + (h * k) / 4);
        g.beginPath();
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
        g.stroke();
      }
      wash(g, poly(T), mix(c, '#ffffff', 0.12), { rim: 0.25, gran: 0, rs: RS });
      for (const q of [L, Rr, T]) ink(g, poly(q), 0.5, 0.75, SEPIA);
      z += h;
    }
  }
  function pincushion(g, R, x, y, s = 1) {
    const r = 7 * s;
    floorShadow(g, x - 2, y + 0.6, r * 1.5, r * 0.7, 0.32);
    const c = ['#c3549d', '#d9a9a0', '#b7c2a2', '#e6d8bf'][Math.floor(R() * 4)];
    const p = new Path2D();
    p.ellipse(x, y - r * 0.55, r, r * 0.62, 0, 0, TAU);
    wash(g, p, c, { box: [x - r, y - r * 1.2, x + r, y], dark: mix(c, '#3a2a30', 0.4), lite: mix(c, '#ffffff', 0.4), rim: 0.35, rs: RS, gran: 0.45 });
    g.strokeStyle = K.css(mix(c, '#2a1a20', 0.4), 0.5);
    g.lineWidth = 0.5;
    for (const a of [-0.9, -0.3, 0.3, 0.9]) {
      g.beginPath();
      g.moveTo(x + Math.sin(a) * r * 0.2, y - r * 1.15);
      g.quadraticCurveTo(x + Math.sin(a) * r * 1.1, y - r * 0.7, x + Math.sin(a) * r * 0.9, y - r * 0.05);
      g.stroke();
    }
    ink(g, p, 0.6, 0.8, SEPIA);
    const HEADS = ['#f48270', '#7f549e', '#fbf3e2', '#c99a45', '#c3549d'];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (R() - 0.5) * 2.2;
      const bx = x + Math.cos(a) * r * 0.55;
      const by = y - r * 0.6 + Math.sin(a) * r * 0.35;
      const hx = bx + Math.cos(a) * 3.2;
      const hy = by - 4 - R() * 2;
      ink(g, line([[bx, by], [hx, hy]]), 0.45, 0.9, '#8f8a80');
      g.fillStyle = K.css(HEADS[i % HEADS.length]);
      g.fill(ellipse(hx, hy, 1.05, 1.05));
      g.fillStyle = 'rgba(255,255,255,.6)';
      g.fill(ellipse(hx + 0.35, hy - 0.35, 0.35, 0.35));
    }
  }
  const ITEMS = [spool, button, yarn, thimble, books, pincushion];
  function rock(g, R, vi = 0) {
    // gromadka 1–3 drobiazgów: „rozsypany przybornik”; główna rzecz wg numeru odmiany (każda jest choć raz)
    const n = 1 + (R() < 0.55 ? 1 : 0) + (R() < 0.2 ? 1 : 0);
    const first = vi % ITEMS.length;
    const spots = [[0, 0], [-10, 4], [9, 4.5]];
    const list = [];
    for (let i = 0; i < n; i++) list.push([ITEMS[(first + i * 2 + (vi >= ITEMS.length ? 1 : 0)) % ITEMS.length], ...spots[i], i ? 0.85 : 1.15]);
    list.sort((p, q) => p[2] - q[2]);
    for (const [fn, x, y, s] of list) fn(g, R, x, y, s);
  }

  // ---------- pędzle w słoiku albo trawa ozdobna (brzeg misy) ----------
  function reeds(g, R) {
    if (R() < 0.55) {
      // słoik z wodą: szkło, linia wody, pędzle i ołówki
      const rx = 7.5 + R() * 1.5;
      const h = 13 + R() * 3;
      floorShadow(g, -2, 0.5, rx * 1.6, rx * 0.7, 0.28);
      const tools = [];
      const n = 4 + Math.floor(R() * 3);
      for (let i = 0; i < n; i++) tools.push({ x: (R() - 0.5) * rx * 1.1, a: -Math.PI / 2 + (R() - 0.5) * 0.55, L: h + 10 + R() * 12, kind: R() < 0.5 ? 'brush' : 'pencil', c: ['#d9a441', '#f48270', '#b7c2a2', '#7f549e', '#c99a6a', '#ece2cf'][Math.floor(R() * 6)] });
      // tylne części narzędzi (za szkłem)
      for (const t of tools) {
        const tip = [t.x + Math.cos(t.a) * t.L, -2 + Math.sin(t.a) * t.L];
        ink(g, line([[t.x, -2], tip]), t.kind === 'brush' ? 1.6 : 2.1, 1, t.c);
        ink(g, line([[t.x + 0.5, -2], [tip[0] + 0.5, tip[1]]]), 0.5, 0.5, '#fff6e0');
        if (t.kind === 'brush') {
          const fx = t.x + Math.cos(t.a) * (t.L - 5);
          const fy = -2 + Math.sin(t.a) * (t.L - 5);
          ink(g, line([[fx, fy], [fx + Math.cos(t.a) * 2.4, fy + Math.sin(t.a) * 2.4]]), 1.8, 1, '#9a968d');
          const bp = K.smooth([[tip[0] - 1.2, tip[1] + 2.5], [tip[0], tip[1] - 2.2], [tip[0] + 1.2, tip[1] + 2.5]]);
          g.fillStyle = K.css(['#3a2e2a', '#c3549d', '#7f549e'][Math.floor(R() * 3)]);
          g.fill(bp);
        } else {
          const tp = [tip[0] + Math.cos(t.a) * 3, tip[1] + Math.sin(t.a) * 3];
          g.fillStyle = '#e9d6b0';
          g.fill(poly([[tip[0] - 1.1, tip[1]], [tip[0] + 1.1, tip[1]], tp]));
          g.fillStyle = '#3a2e2a';
          g.fill(ellipse(tp[0], tp[1], 0.45, 0.45));
        }
      }
      const glass = cylinder(g, 0, 0, rx, rx * 0.96, h, { base: '#dbe9e3', dark: '#a9c4bc', lite: '#f4fbf8' }, { rs: RS, gran: 0, rim: 0.2 });
      g.save();
      g.clip(glass.side);
      g.fillStyle = 'rgba(160,200,192,.45)';
      g.fillRect(-rx - 1, -h * 0.6, 2 * rx + 2, h);
      g.restore();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.fill(poly([[rx * 0.35, -h + 1], [rx * 0.6, -h + 1], [rx * 0.55, -1.5], [rx * 0.3, -1.5]]));
      ink(g, glass.side, 0.6, 0.6, '#6f8f88');
      ink(g, glass.lid, 0.6, 0.6, '#6f8f88');
    } else {
      const top = pot(g, R, { rx: 8 + R() * 2, h: 9 + R() * 2, c: [P.terra, P.cream, P.sage][Math.floor(R() * 3)], rim: 0.2 });
      const n = 16 + Math.floor(R() * 10);
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (R() - 0.5) * 1.6;
        const L = 18 + R() * 16;
        const x0 = (R() - 0.5) * 6;
        const pts = [];
        for (let k = 0; k <= 6; k++) {
          const t = k / 6;
          pts.push([x0 + Math.cos(a) * L * t + Math.sign(Math.cos(a)) * t * t * 6, top + Math.sin(a) * L * t + t * t * 5]);
        }
        const dry = R() < 0.3;
        ink(g, K.smooth(pts, false), 0.9 + R() * 0.5, 0.9, dry ? '#c2b98a' : R() < 0.5 ? '#9aa36a' : '#7d8a52');
      }
      // pióropusze (sucha trawa) na kilku źdźbłach
      for (let i = 0; i < 3; i++) {
        const x = (R() - 0.5) * 16;
        const y = top - 22 - R() * 10;
        const p = K.blob(x, y, 1.8, 5, R, 7, 0.2, (R() - 0.5) * 0.6);
        wash(g, p, '#e6d8bf', { rim: 0.3, gran: 0, rs: RS });
      }
    }
  }

  // ---------- wazonik z gałązką albo rozsypane płatki ----------
  function flowers(g, R) {
    if (R() < 0.5) {
      const c = [P.cream, P.sage, P.blush, { base: '#cfe0d8', dark: '#9fbab0', lite: '#eef6f2' }][Math.floor(R() * 4)];
      floorShadow(g, -1, 0.4, 6, 2.6, 0.28);
      // brzuszek, szyjka
      const b = cylinder(g, 0, 0, 3.6, 2.8, 5, c, { rs: RS, gran: 0.3 });
      const nk = cylinder(g, 0, -5, 1.3, 1.5, 4, c, { rs: RS, gran: 0 });
      ink(g, b.side, 0.5, 0.7, SEPIA);
      ink(g, nk.side, 0.5, 0.7, SEPIA);
      const FL = ['#e9c4b8', '#fbf6ec', '#b8a2c4', '#f48270', '#d9a441'];
      const fc = FL[Math.floor(R() * FL.length)];
      const n = 3 + Math.floor(R() * 3);
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (R() - 0.5) * 1.1;
        const L = 7 + R() * 6;
        const tip = [Math.cos(a) * L, -9 + Math.sin(a) * L];
        ink(g, K.smooth([[0, -9], [tip[0] * 0.5 + (R() - 0.5), -9 + (tip[1] + 9) * 0.55], tip], false), 0.5, 0.9, '#7d8a52');
        for (let k = 0; k < 3; k++) {
          g.fillStyle = K.css(k ? fc : mix(fc, '#5e412c', 0.25), 0.95);
          g.fill(ellipse(tip[0] + (R() - 0.5) * 2.4, tip[1] + (R() - 0.5) * 2, 1 + R() * 0.6, 0.9 + R() * 0.5));
        }
      }
    } else {
      // płatki na podłodze: płaskie, z leciutkim cieniem
      const n = 5 + Math.floor(R() * 5);
      const PC = ['#e9c4b8', '#f1d9cf', '#fbf6ec', '#d9a9a0'];
      for (let i = 0; i < n; i++) {
        const x = (R() - 0.5) * 20;
        const y = (R() - 0.5) * 8;
        const a = R() * TAU;
        const p = ellipse(x, y, 2.2 + R() * 1.2, 1 + R() * 0.5, a);
        g.save();
        g.translate(-0.6, 0.6);
        g.fillStyle = 'rgba(70,50,80,.18)';
        g.fill(p);
        g.restore();
        wash(g, p, PC[Math.floor(R() * PC.length)], { rim: 0.35, gran: 0, rs: RS });
      }
    }
  }

  // ---------- odmiany i obraz ----------
  const BOX = {
    olive: [-30, -66, 30, 10],
    cypress: [-24, -66, 24, 10],
    oak: [-48, -78, 48, 10],
    pine: [-34, -86, 34, 10],
    bush: [-30, -32, 30, 9],
    rock: [-24, -26, 40, 12],
    reeds: [-24, -48, 30, 9],
    flowers: [-16, -24, 16, 8],
  };
  const DRAW = { olive, cypress, oak, pine, bush, rock, reeds, flowers };
  const VARIANTS = { olive: 10, cypress: 8, oak: 8, pine: 8, bush: 10, rock: 12, reeds: 6, flowers: 8 };
  // Skala rodzaju (k z silnika × skala) i tej samej skali używa silnik do miękkiego cienia na płótnie terenu.
  const SCALE = { olive: 1, cypress: 1, oak: 1, pine: 1, bush: 1, rock: 1, reeds: 1, flowers: 1 };
  // Malowane rośliny i drobiazgi (img/ngr-plantsA, plantsB, plantsC, notions: atlasy gpt-image-2 wycięte z tła, 3 px
  // atlasu na px mapy, światło z prawej u góry). Wpis: [atlas, x, y, w, h, stopa x, stopa y] w px atlasu. Odmiana
  // silnika wybiera jeden z malowanych obrazów rodzaju (ten sam obraz = ten sam data URI); bez atlasu zostaje
  // akwarela z kodu. Atlasy wczytuje textures.js (window.NapGrunt) przed rozstawieniem przyrody.
  const PAINT_S = 3;
  const PAINTED = {
    olive: [['plantsA', 2, 2, 104, 186, 52.4, 179.5], ['plantsA', 108, 2, 135, 192, 68.8, 185.3], ['plantsC', 2, 2, 130, 192, 68, 185.3], ['plantsC', 134, 2, 83, 144, 39, 139]],
    cypress: [['plantsA', 245, 2, 87, 186, 41.9, 179.5], ['plantsA', 334, 2, 99, 156, 51.2, 150.5], ['plantsC', 219, 2, 87, 168, 45.4, 162.1]],
    oak: [['plantsA', 435, 2, 136, 210, 65, 202.6], ['plantsA', 573, 2, 180, 174, 93.6, 167.9], ['plantsC', 308, 2, 106, 138, 52.1, 133.2]],
    pine: [['plantsA', 2, 214, 120, 252, 56, 243.2], ['plantsA', 124, 214, 160, 240, 78.2, 231.6], ['plantsC', 416, 2, 127, 234, 56.9, 225.8]],
    bush: [['plantsB', 2, 2, 107, 102, 47.4, 98.4], ['plantsB', 111, 2, 64, 63, 32.5, 60.8], ['plantsB', 177, 2, 89, 93, 35.8, 89.7], ['plantsB', 268, 2, 56, 81, 26.1, 78.2], ['plantsB', 528, 2, 84, 90, 41.4, 86.8], ['plantsC', 545, 2, 71, 96, 36.5, 92.6]],
    reeds: [['plantsB', 326, 2, 95, 132, 48.8, 127.4], ['plantsB', 423, 2, 49, 108, 24.7, 104.2]],
    flowers: [['plantsB', 474, 2, 52, 84, 26.4, 81.1], ['plantsC', 618, 2, 41, 72, 18.4, 69.5], ['plantsC', 661, 2, 44, 57, 20.6, 55]],
    rock: [['notions', 2, 2, 41, 66, 20.3, 63.7], ['notions', 45, 2, 50, 42, 13.4, 40.5], ['notions', 97, 2, 33, 27, 16.4, 26.1], ['notions', 132, 2, 34, 27, 17.2, 26.1], ['notions', 168, 2, 50, 54, 20.2, 52.1], ['notions', 220, 2, 39, 57, 19.9, 55], ['notions', 261, 2, 48, 57, 26.3, 55], ['notions', 311, 2, 50, 57, 24.2, 55], ['notions', 363, 2, 56, 66, 22.7, 63.7], ['notions', 421, 2, 42, 51, 17.4, 49.2]],
  };

  // miękki cień kontaktowy pod naczyniem (w px mapy: promień jako ułamek szerokości)
  const FLAT = { rock: 1 };
  function painted(kind, vi) {
    const NG = window.NapGrunt;
    if (!NG) return null;
    const list = PAINTED[kind];
    if (!list) return null;
    const pi = vi % list.length;
    const [sheet, sx, sy, sw, sh, fx, fy] = list[pi];
    const b = NG.bmp[sheet];
    if (b) {
      const id = `${kind}:p${pi}`;
      if (VAR.has(id)) return VAR.get(id);
      const w = sw / PAINT_S;
      const h = sh / PAINT_S;
      const x0 = -fx / PAINT_S;
      const y0 = -fy / PAINT_S;
      const box = [Math.min(x0, -w * 0.7) - 2, y0 - 1, Math.max(x0 + w, w * 0.4) + 2, y0 + h + 3];
      let v = null;
      try {
        v = paint(box, (g) => {
          const rx = w * (FLAT[kind] ? 0.48 : 0.42);
          floorShadow(g, -rx * 0.35, 0.5, rx * 1.1, rx * 0.42, 0.32);
          g.drawImage(b, sx, sy, sw, sh, x0, y0, w, h);
        });
      } catch (e) {
        console.warn('[naparstkowo] malowana przyroda', kind, e);
      }
      VAR.set(id, v);
      return v;
    }
    return null;
  }
  const VAR = new Map();
  function variant(kind, vi) {
    const pv = painted(kind, vi);
    if (pv) return pv;
    const id = `${kind}:${vi}`;
    let v = VAR.get(id);
    if (!v) {
      const R = rng(9173 + vi * 7919 + kind.length * 104729 + kind.charCodeAt(0) * 31);
      try {
        v = paint(BOX[kind], (g) => DRAW[kind](g, R, vi));
      } catch (e) {
        console.warn('[naparstkowo] przyroda', kind, e);
        v = null;
      }
      VAR.set(id, v);
    }
    return v;
  }
  const h32 = (a, b, c) => {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul((c | 0) + 1, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  };
  const CACHE = new Map();
  const make = (kind) => (gx, gy, k = 1) => {
    const key = `${kind}:${Math.round(gx * 1000)}:${Math.round(gy * 1000)}:${Math.round(k * 1000)}`;
    let s = CACHE.get(key);
    if (s !== undefined) return s;
    const kk = k * (SCALE[kind] || 1);
    const v = variant(kind, h32(Math.round(gx * 1000), Math.round(gy * 1000), 7) % VARIANTS[kind]);
    const [x, y] = iso(gx, gy);
    s = v ? `<image x="${f1(x + v.dx * kk)}" y="${f1(y + v.dy * kk)}" width="${f1(v.w * kk)}" height="${f1(v.h * kk)}" preserveAspectRatio="none" href="${v.url}"/>` : '';
    CACHE.set(key, s);
    return s;
  };

  Object.assign(A, {
    olive: make('olive'),
    cypress: make('cypress'),
    oak: make('oak'),
    pine: make('pine'),
    bush: make('bush'),
    rock: make('rock'),
    reeds: make('reeds'),
    flowers: make('flowers'),
    NATURE_DEFS: '',
    NATURE_SCALE: SCALE,
  });
  window.NatureLoaded = true;
  if (typeof window.NatureMountainsPending !== 'number') window.NatureMountainsPending = 0;
})();
