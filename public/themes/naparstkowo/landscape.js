'use strict';
// Naparstkowo: tło za tylnymi krawędziami mapy — wielki pokój zamiast gór Tajgetu (Landscape.mountains).
// Mapa to podłoga jednego pokoju widzianego jak domek dla lalek z odciętą ścianą: za lewą tylną krawędzią (gx < 0)
// stoją komoda z orzecha (wazon z pampasem, książki, mosiężna lampka), puf z bukle z kocem i fotel, dalej regał
// z książkami; za prawą (gy < 0) kanapa z bukle z poduszkami i kocem, oliwka w wielkiej donicy, dalej monstera;
// w tylnym rogu wiklinowy kosz z kłębkami wełny, za nim fikus lirolistny. Ściany: lewa oświetlona (obraz z motywem
// KIS), prawa z dwoma wysokimi oknami i lnianymi firanami; ku górze ekranu bledną w ciepłą mgiełkę (sufitu nie
// rysujemy). Na wschodzie widać dalszy brzeg misy z wodą, za nim znowu podłogę; za przednimi krawędziami podłoga
// blednie w tej samej mgiełce. Linia brzegu i teren poza mapą są w rdzeniu (core/landscape.js).
// Pokój składamy z rejestru (umowa: room/kit.js): kawałki to pliki danych room/<id>.js (miejsce, pas, mgiełka, zapasowa
// akwarela, gotowy kompozyt `photo`), ściany i okna to warstwa SVG room/walls.js. Każdy kawałek dostaje od razu pusty
// <image> o właściwym obrysie, a gotowy obraz pojawia się płynnie, po pierwszym obrazie mapy:
//   1. z pamięci IndexedDB 'kis-nature-naparstkowo' (KISCore.imageCache z core/paint-kit.js; wersja to skrót kodu
//      malarza, wpisów i nazw plików ze skrótami, obrazy innych wersji kasujemy);
//   2. kompozyt z pliku (room/<id>.<skrót>.webp, ten sam serwer) → Blob image/webp → pamięć → pokaz, bez Workera
//      i bez kodowania;
//   3. akwarela z tego pliku (malarz NapBoard.room, zestaw window.NapBoard.kit z nature.js) w Workerach
//      (KISCore.workerPool, OffscreenCanvas), a bez nich na stronie. Kawałek bez kompozytu (photo: null) trzyma ją
//      w pamięci, jak dawniej; przy braku pliku kompozytu to tylko zapas, bez zapisu, więc następne wejście znowu
//      próbuje pliku.
// Ściany, okna i dalszy brzeg misy to zwykłe wielokąty SVG (tanie przy przesuwaniu widoku). Wygląd: art bible
// Naparstkowa, rozdz. 4.2 i 5.
(() => {
  const L = window.Landscape;
  const NB = window.NapBoard;
  if (!L || !NB || typeof NB.kit !== 'function') return;
  if (typeof NB.roomSeal !== 'function') {
    console.error('[naparstkowo] tło pokoju: brak rejestru room/kit.js (catalog.js, grupa landscape)');
    return;
  }

  // ---------- malarz pokoju (samowystarczalny: strona albo Worker) ----------
  function room(K) {
    const { TAU, rng, css, mix, lerp, smooth, blob, poly, ellipse, line, wash, bloom, ink, floorShadow, cylinder, leafPts } = K;
    const iso = (gx, gy, h = 0) => [(gx - gy) * 32, (gx + gy) * 16 - h];
    const RX = 45.25; // px na pole promienia koła leżącego na podłodze (r · 32√2), w pionie połowa
    const HAZE = [243, 233, 216];
    const SEPIA = '#5e412c';
    const DARK = '#3a2a30';
    const tone = (c, k) => (k >= 0 ? mix(c, '#fff8ea', k) : mix(c, DARK, -k));
    // Płaszczyzny ścian mebli: macierz z układu (u, v) płaszczyzny do świata.
    const MX = (X, y0) => new DOMMatrix([-32, 16, 0, -1, 32 * (X - y0), 16 * (X + y0)]); // ściana +x: u = gy − y0, v = wysokość
    const MY = (Y, x0) => new DOMMatrix([32, 16, 0, -1, 32 * (x0 - Y), 16 * (x0 + Y)]); // ściana +y: u = gx − x0, v = wysokość
    const onM = (path, m) => {
      const p = new Path2D();
      p.addPath(path, m);
      return p;
    };
    const rect = (u0, v0, u1, v1) => poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    // zaokrąglony prostokąt w płaszczyźnie (ru — promień w u, rv — w v)
    function rrect(u0, v0, u1, v1, ru, rv) {
      const p = new Path2D();
      const k = 0.55;
      p.moveTo(u0 + ru, v0);
      p.lineTo(u1 - ru, v0);
      p.bezierCurveTo(u1 - ru + ru * k, v0, u1, v0 + rv - rv * k, u1, v0 + rv);
      p.lineTo(u1, v1 - rv);
      p.bezierCurveTo(u1, v1 - rv + rv * k, u1 - ru + ru * k, v1, u1 - ru, v1);
      p.lineTo(u0 + ru, v1);
      p.bezierCurveTo(u0 + ru - ru * k, v1, u0, v1 - rv + rv * k, u0, v1 - rv);
      p.lineTo(u0, v0 + rv);
      p.bezierCurveTo(u0, v0 + rv - rv * k, u0 + ru - ru * k, v0, u0 + ru, v0);
      p.closePath();
      return p;
    }
    const bboxOf = (pts) => {
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (const [x, y] of pts) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
      return [x0, y0, x1, y1];
    };
    // Prostopadłościan: gx x..x+w, gy y..y+d, z z0..z1 — wierzch, ściana +x (średnia), ściana +y (cień).
    function box(g, x, y, w, d, z0, z1, c, o = {}) {
      const T = [iso(x, y, z1), iso(x + w, y, z1), iso(x + w, y + d, z1), iso(x, y + d, z1)];
      const Rf = [iso(x + w, y, z0), iso(x + w, y + d, z0), iso(x + w, y + d, z1), iso(x + w, y, z1)];
      const Lf = [iso(x, y + d, z0), iso(x + w, y + d, z0), iso(x + w, y + d, z1), iso(x, y + d, z1)];
      const faces = { top: poly(T), right: poly(Rf), left: poly(Lf) };
      const rs = o.rs || 1;
      const kk = o.k || { top: 0.1, right: -0.07, left: -0.24 };
      wash(g, faces.left, tone(c, kk.left), { box: bboxOf(Lf), dark: tone(c, kk.left - 0.15), lite: tone(c, kk.left + 0.06), rim: 0.22, rs, gran: o.gran ?? 0.4 });
      wash(g, faces.right, tone(c, kk.right), { box: bboxOf(Rf), dark: tone(c, kk.right - 0.12), lite: tone(c, kk.right + 0.08), rim: 0.2, rs, gran: o.gran ?? 0.4 });
      wash(g, faces.top, tone(c, kk.top), { box: bboxOf(T), dark: tone(c, kk.top - 0.08), lite: tone(c, kk.top + 0.08), rim: 0.16, rs, gran: o.gran ?? 0.35 });
      if (o.line !== false) for (const f of [faces.left, faces.right, faces.top]) ink(g, f, o.lw || 1.1, o.la ?? 0.5, SEPIA);
      return faces;
    }
    // Miękki cień na podłodze (wielokąt, rozmyty).
    function shadowPoly(g, pts, a, blurPx, rs) {
      g.save();
      g.filter = `blur(${Math.max(0.5, blurPx * rs)}px)`;
      g.fillStyle = `rgba(70,50,80,${a})`;
      g.fill(poly(pts));
      g.restore();
    }
    // Pętelki bukle: drobne jasne i ciemne kropki w obrębie ścieżki.
    function nubs(g, path, bb, n, light, dark, R, r0 = 1.4, r1 = 2.6) {
      g.save();
      g.clip(path);
      const [x0, y0, x1, y1] = bb;
      for (let i = 0; i < n; i++) {
        const x = lerp(x0, x1, R());
        const y = lerp(y0, y1, R());
        const r = lerp(r0, r1, R());
        g.fillStyle = css(dark, 0.14);
        g.beginPath();
        g.arc(x - r * 0.35, y + r * 0.35, r, 0, TAU);
        g.fill();
        g.fillStyle = css(light, 0.42);
        g.beginPath();
        g.arc(x, y, r * 0.8, 0, TAU);
        g.fill();
      }
      g.restore();
    }
    // Słoje drewna w płaszczyźnie (linie wzdłuż u, lekko falujące).
    function woodGrain(g, m, u0, u1, v0, v1, R, c, a = 0.22, step = 9) {
      g.save();
      const area = onM(rect(u0, v0, u1, v1), m);
      g.clip(area);
      g.strokeStyle = css(c, a);
      g.lineWidth = 0.8;
      for (let v = v0 + R() * step; v < v1; v += step * (0.6 + R() * 0.8)) {
        const p = new Path2D();
        const amp = 1 + R() * 2.5;
        const ph = R() * TAU;
        p.moveTo(u0, v);
        for (let k = 1; k <= 12; k++) {
          const u = lerp(u0, u1, k / 12);
          p.lineTo(u, v + Math.sin(k * 0.9 + ph) * amp);
        }
        g.stroke(onM(p, m));
      }
      g.restore();
    }
    // Mosiężna gałka na ścianie (płaszczyzna m, środek u, v, promień r px).
    function knob(g, m, u, v, r) {
      const p = onM(ellipse(u, v, r / 35.78, r), m);
      const c = m.transformPoint(new DOMPoint(u, v));
      g.save();
      g.fillStyle = 'rgba(40,24,16,.35)';
      g.translate(-r * 0.4, r * 0.35);
      g.fill(p);
      g.restore();
      wash(g, p, '#c99a45', { box: [c.x - r, c.y - r, c.x + r, c.y + r], dark: '#8a6125', lite: '#f0cd86', rim: 0.3, gran: 0 });
      g.fillStyle = 'rgba(255,243,196,.85)';
      g.beginPath();
      g.ellipse(c.x + r * 0.25, c.y - r * 0.3, r * 0.32, r * 0.2, -0.5, 0, TAU);
      g.fill();
      ink(g, p, 0.9, 0.6, '#5e3f17');
    }
    // Liść figowca / monstery w dużej skali.
    const fiddle = (t) => (0.35 + 0.65 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.6)) * (t < 0.45 ? 0.7 + 0.3 * Math.sin(t * 7) : 1) * Math.min(1, t * 5);
    function bigLeaf(g, R, x, y, a, Lh, W, sq, c, rs, o = {}) {
      const pts = leafPts(x, y, a, Lh, W, (R() - 0.5) * 0.12, sq, o.shape || fiddle, 14);
      const p = smooth(pts);
      const lit = Math.cos(a + 0.7) * 0.5 + (o.lit || 0);
      const base = lit > 0.25 ? mix(c.base, c.lite, 0.45) : lit < -0.25 ? mix(c.base, c.dark, 0.35) : c.base;
      const bb = bboxOf(pts);
      wash(g, p, base, { box: bb, dark: c.dark, lite: c.lite, rim: 0.4, rimW: 3.2, rs, gran: 0.45 });
      if (R() < 0.6) bloom(g, p, lerp(bb[0], bb[2], 0.3 + R() * 0.4), lerp(bb[1], bb[3], 0.3 + R() * 0.4), Lh * 0.3, c.dark, 0.14);
      const tip = [x + Math.cos(a) * Lh * 0.9, y + Math.sin(a) * Lh * 0.9 * sq];
      g.save();
      g.clip(p);
      g.strokeStyle = css(c.vein || c.lite, 0.55);
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(tip[0], tip[1]);
      for (let t = 0.25; t < 0.9; t += 0.16) {
        const px = lerp(x, tip[0], t);
        const py = lerp(y, tip[1], t);
        for (const s of [1, -1]) {
          g.moveTo(px, py);
          g.lineTo(px + (Math.cos(a + s * 1.0) * W * 0.8), py + Math.sin(a + s * 1.0) * W * 0.8 * sq);
        }
      }
      g.stroke();
      g.fillStyle = 'rgba(238,244,224,.22)';
      g.beginPath();
      g.ellipse(lerp(x, tip[0], 0.55) + 3, lerp(y, tip[1], 0.55) - 3, W * 0.5, W * 0.2, a, 0, TAU);
      g.fill();
      g.restore();
      ink(g, p, 1.2, 0.55, SEPIA);
    }

    // ---------- elementy ----------
    // Każdy: bounds(p) → [x0, y0, x1, y1] (piksele świata), draw(g, p, R, rs).
    const PIECE = {};

    // Komoda z orzecha za lewą krawędzią: front na ścianie +x (ku mapie), trzy wnęki szuflad z mosiężnymi gałkami,
    // smukłe nogi i ciemna szpara pod korpusem; na blacie wazon z pampasem, stos książek i mosiężna lampka.
    PIECE.sideboard = {
      bounds(p) {
        const { x0, x1, y0, y1, h } = p;
        const pts = [iso(x0, y0, 1250), iso(x1, y0, 0), iso(x1, y1, 0), iso(x0, y1, h + 300), iso(x0 - 1, y1 + 1, 0), iso(x1 + 0.6, y0 - 1, 0)];
        const [a, b, c, d] = bboxOf(pts);
        return [a - 140, b - 40, c + 60, d + 40];
      },
      draw(g, p, R, rs) {
        const { x0, x1, y0, y1, h } = p;
        const W = '#7a5235';
        const legH = 40;
        // cień na podłodze: pod korpusem i w lewo
        shadowPoly(g, [iso(x0 - 0.4, y0 - 0.2), iso(x1 + 0.3, y0 - 0.2), iso(x1 + 0.3, y1 + 0.2), iso(x0 - 1.6, y1 + 1.8), iso(x0 - 2.2, y0 + 1)], 0.34, 16, rs);
        shadowPoly(g, [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], 0.4, 6, rs);
        // nogi (widać trzy): zwężane, orzech
        const leg = (gx, gy) => {
          const [lx, ly] = iso(gx, gy, 0);
          const p2 = poly([[lx - 7, ly - legH], [lx + 7, ly - legH], [lx + 3, ly], [lx - 3, ly]]);
          wash(g, p2, '#5a3a24', { box: [lx - 7, ly - legH, lx + 7, ly], dark: '#3a2418', lite: '#8a5c3a', rim: 0.3, rs, gran: 0.3 });
          ink(g, p2, 0.9, 0.5, SEPIA);
        };
        leg(x0 + 0.3, y1 - 0.3);
        leg(x1 - 0.3, y1 - 0.3);
        leg(x1 - 0.3, y0 + 0.3);
        // korpus
        box(g, x0, y0, x1 - x0, y1 - y0, legH, h - 18, W, { rs, k: { top: 0.1, right: -0.02, left: -0.28 } });
        // front: słoje, trzy wnęki z ramą, gałki
        const m = MX(x1, y0);
        const len = y1 - y0;
        woodGrain(g, m, 0, len, legH + 4, h - 22, R, '#3f2617', 0.2, 10);
        const bays = 3;
        for (let i = 0; i < bays; i++) {
          const u0 = (i * len) / bays + 0.45;
          const u1 = ((i + 1) * len) / bays - 0.45;
          const outer = onM(rrect(u0, legH + 34, u1, h - 50, 0.25, 9), m);
          const inner = onM(rrect(u0 + 0.35, legH + 50, u1 - 0.35, h - 66, 0.2, 7), m);
          g.save();
          g.fillStyle = 'rgba(52,30,18,.28)';
          g.fill(outer);
          g.restore();
          wash(g, inner, tone(W, 0.02), { box: bboxOf([m.transformPoint(new DOMPoint(u0, legH)), m.transformPoint(new DOMPoint(u1, h))].map((q) => [q.x, q.y])), dark: tone(W, -0.3), lite: tone(W, 0.16), rim: 0.3, rs, gran: 0.4 });
          // cień wnęki od góry i z lewej, jasny brzeg na dole z prawej
          const tl = new Path2D();
          tl.moveTo(u0 + 0.35, h - 66);
          tl.lineTo(u0 + 0.35, legH + 50);
          tl.lineTo(u1 - 0.35, legH + 50);
          g.save();
          g.strokeStyle = 'rgba(255,236,206,.28)';
          g.lineWidth = 2.2;
          g.stroke(onM(tl, m));
          g.restore();
          ink(g, outer, 1, 0.45, SEPIA);
          woodGrain(g, m, u0 + 0.35, u1 - 0.35, legH + 52, h - 68, R, '#3f2617', 0.18, 12);
          knob(g, m, (u0 + u1) / 2, (legH + h) / 2 - 6, 13);
        }
        // blat: gruba płyta z lekkim nawisem
        box(g, x0 - 0.12, y0 - 0.12, x1 - x0 + 0.24, y1 - y0 + 0.24, h - 18, h, '#8a5c3a', { rs, k: { top: 0.14, right: -0.05, left: -0.2 } });
        // połysk blatu (okna z prawej)
        g.save();
        g.clip(poly([iso(x0, y0, h), iso(x1, y0, h), iso(x1, y1, h), iso(x0, y1, h)]));
        const [sx, sy] = iso(x1 - 0.8, y0 + 3, h);
        const gr = g.createRadialGradient(sx, sy, 0, sx, sy, 260);
        gr.addColorStop(0, 'rgba(255,240,214,.3)');
        gr.addColorStop(1, 'rgba(255,240,214,0)');
        g.fillStyle = gr;
        g.fillRect(sx - 300, sy - 200, 600, 400);
        g.restore();
        // przedmioty na blacie (od tyłu do przodu)
        const cx = (x0 + x1) / 2;
        vase(g, R, cx - 0.2, y0 + 3.6, h, rs);
        bookStack(g, R, cx - 0.1, y0 + (y1 - y0) * 0.55, h, rs);
        domeLamp(g, R, cx, y1 - 3.4, h, rs);
      },
    };
    // Kremowy wazon ceramiczny (profil obrotowy) z pióropuszami trawy pampasowej.
    function vase(g, R, gx, gy, z, rs) {
      const [cx, cy] = iso(gx, gy, z);
      const H = 380;
      const prof = [[0, 46], [0.06, 70], [0.32, 98], [0.6, 82], [0.8, 46], [0.9, 38], [1, 48]];
      const rAt = (t) => {
        for (let i = 1; i < prof.length; i++) {
          if (t <= prof[i][0]) {
            const [t0, r0] = prof[i - 1];
            const [t1, r1] = prof[i];
            const k = (t - t0) / (t1 - t0);
            return lerp(r0, r1, k * k * (3 - 2 * k));
          }
        }
        return prof[prof.length - 1][1];
      };
      // pampas za wazonem (część za szyjką)
      const stems = [];
      const n = 11 + Math.floor(R() * 4);
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + ((i / (n - 1)) - 0.5) * 1.5 + (R() - 0.5) * 0.18;
        stems.push({ a, L: 430 + R() * 260, back: i % 2 === 0 });
      }
      const neck = [cx, cy - H];
      const plume = (s) => {
        const pts = [];
        for (let k = 0; k <= 10; k++) {
          const t = k / 10;
          const bend = Math.sign(Math.cos(s.a)) * t * t * 60;
          pts.push([neck[0] + Math.cos(s.a) * s.L * t + bend, neck[1] + Math.sin(s.a) * s.L * t + t * t * 30]);
        }
        ink(g, smooth(pts, false), 2.2, 0.85, '#c2ab84');
        // pióropusz: ostatnie 45% łodygi — wrzecionowaty, puszysty, z włoskami skierowanymi ku końcowi
        const P0 = pts.slice(5);
        const W0 = 22 + R() * 10;
        const side = (sg) => P0.map(([x, y], i) => {
          const q = P0[Math.min(P0.length - 1, i + 1)];
          const o = P0[Math.max(0, i - 1)];
          const dx = q[0] - o[0];
          const dy = q[1] - o[1];
          const L = Math.hypot(dx, dy) || 1;
          const t = i / (P0.length - 1);
          const w = W0 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)), 0.75) * (0.85 + R() * 0.3);
          return [x - (dy / L) * w * sg, y + (dx / L) * w * sg];
        });
        const outline = smooth([...side(1), ...side(-1).reverse()]);
        const bb = [Math.min(...P0.map((q) => q[0])) - W0, Math.min(...P0.map((q) => q[1])) - W0, Math.max(...P0.map((q) => q[0])) + W0, Math.max(...P0.map((q) => q[1])) + W0];
        wash(g, outline, '#eadfc8', { alpha: 0.72, box: bb, dark: '#c9b797', lite: '#fbf6ec', rim: 0.18, rimW: 4, rs, gran: 0.35 });
        g.save();
        g.clip(outline);
        for (let i = 0; i < 70; i++) {
          const t = R();
          const k = Math.min(P0.length - 2, Math.floor(t * (P0.length - 1)));
          const u = t * (P0.length - 1) - k;
          const x = lerp(P0[k][0], P0[k + 1][0], u);
          const y = lerp(P0[k][1], P0[k + 1][1], u);
          const da = Math.atan2(P0[k + 1][1] - P0[k][1], P0[k + 1][0] - P0[k][0]);
          const aa = da + (R() < 0.5 ? 1 : -1) * (0.35 + R() * 0.5);
          const L2 = W0 * (0.7 + R() * 0.7);
          g.strokeStyle = R() < 0.5 ? 'rgba(255,250,238,.7)' : 'rgba(196,174,134,.45)';
          g.lineWidth = 1.2 + R();
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo(x + Math.cos(aa) * L2 * 0.5, y + Math.sin(aa) * L2 * 0.5 - 3, x + Math.cos(aa) * L2, y + Math.sin(aa) * L2);
          g.stroke();
        }
        g.restore();
      };
      for (const s of stems) if (s.back) plume(s);
      // wazon
      const left = [];
      const right = [];
      for (let k = 0; k <= 24; k++) {
        const t = k / 24;
        const r = rAt(t);
        left.push([cx - r, cy - H * t]);
        right.push([cx + r, cy - H * t]);
      }
      const body = new Path2D();
      body.moveTo(cx - prof[0][1], cy);
      body.ellipse(cx, cy, prof[0][1], prof[0][1] * 0.5, 0, Math.PI, 0, true);
      for (const q of right) body.lineTo(q[0], q[1]);
      body.ellipse(cx, cy - H, 48, 24, 0, 0, Math.PI, false);
      for (const q of left.slice().reverse()) body.lineTo(q[0], q[1]);
      body.closePath();
      floorShadow(g, cx - 40, cy + 6, 130, 50, 0.3);
      g.save();
      g.fillStyle = css('#ece2cf');
      g.fill(body);
      g.clip(body);
      const gr = g.createLinearGradient(cx - 100, 0, cx + 100, 0);
      gr.addColorStop(0, 'rgba(160,140,112,.7)');
      gr.addColorStop(0.35, 'rgba(200,184,156,.25)');
      gr.addColorStop(0.68, 'rgba(255,250,238,.55)');
      gr.addColorStop(0.85, 'rgba(255,250,238,.2)');
      gr.addColorStop(1, 'rgba(190,170,140,.35)');
      g.fillStyle = gr;
      g.fillRect(cx - 110, cy - H - 30, 220, H + 60);
      g.restore();
      wash(g, body, '#ece2cf', { fill: false, box: [cx - 100, cy - H, cx + 100, cy], rim: 0.25, rimW: 3, gran: 0.5, rs });
      ink(g, body, 1.3, 0.55, SEPIA);
      const mouth = ellipse(cx, cy - H, 48, 24);
      g.fillStyle = css('#f4ecdc');
      g.fill(mouth);
      g.fillStyle = 'rgba(90,70,82,.55)';
      g.fill(ellipse(cx + 2, cy - H + 3, 36, 16));
      ink(g, mouth, 1, 0.55, SEPIA);
      for (const s of stems) if (!s.back) plume(s);
    }
    // Stos trzech płaskich albumów (okładki krem, szałwia, róż — bez napisów).
    function bookStack(g, R, gx, gy, z, rs) {
      const cols = ['#e6dac4', '#b7c2a2', '#e2b9ad'];
      let zz = z;
      for (let i = 0; i < 3; i++) {
        const w = 1.5 - i * 0.12;
        const d = 2.1 - i * 0.18;
        const ox = (R() - 0.5) * 0.25;
        const oy = (R() - 0.5) * 0.25;
        const th = 26 + R() * 8;
        box(g, gx - w / 2 + ox, gy - d / 2 + oy, w, d, zz, zz + th, cols[i], { rs, k: { top: 0.08, right: -0.05, left: -0.2 } });
        // strony (kremowy pasek na ścianie +x), grzbiet bez napisów
        const m = MX(gx + w / 2 + ox, gy - d / 2 + oy);
        g.save();
        g.fillStyle = 'rgba(248,242,226,.95)';
        g.fill(onM(rect(0.08, zz + 3, d - 0.08, zz + th - 3), m));
        g.strokeStyle = 'rgba(170,150,120,.45)';
        g.lineWidth = 0.6;
        for (let v = zz + 6; v < zz + th - 4; v += 3.4) g.stroke(onM(line([[0.12, v], [d - 0.12, v]]), m));
        g.restore();
        zz += th;
      }
    }
    // Mosiężna lampka z kloszem-kopułą: płaska stopa, cienka rurka, kopuła z otwartym dołem i ciepłym światłem.
    function domeLamp(g, R, gx, gy, z, rs) {
      const [cx, cy] = iso(gx, gy, z);
      const br = { base: '#c99a45', dark: '#8a6125', lite: '#f0cd86' };
      floorShadow(g, cx - 50, cy + 4, 110, 40, 0.32);
      const b = cylinder(g, cx, cy, 34, 38, 12, br, { rs, gran: 0.2 });
      ink(g, b.side, 1, 0.6, '#5e3f17');
      g.fillStyle = css('#e0b765');
      g.fill(b.lid);
      // rurka
      const st = poly([[cx - 4, cy - 12], [cx + 4, cy - 12], [cx + 4, cy - 190], [cx - 4, cy - 190]]);
      wash(g, st, br.base, { box: [cx - 4, cy - 190, cx + 4, cy - 12], dark: br.dark, lite: br.lite, gx0: 0, gy0: 0.5, gx1: 1, gy1: 0.5, rim: 0.2, rs, gran: 0 });
      ink(g, st, 0.9, 0.6, '#5e3f17');
      // poświata na blacie pod kloszem
      const gl = g.createRadialGradient(cx, cy - 4, 0, cx, cy - 4, 120);
      gl.addColorStop(0, 'rgba(255,233,184,.35)');
      gl.addColorStop(1, 'rgba(255,233,184,0)');
      g.fillStyle = gl;
      g.beginPath();
      g.ellipse(cx, cy - 4, 120, 60, 0, 0, TAU);
      g.fill();
      // kopuła
      const top = cy - 270;
      const rim = cy - 186;
      const dome = new Path2D();
      dome.moveTo(cx - 70, rim);
      dome.bezierCurveTo(cx - 70, top + 24, cx - 36, top, cx, top);
      dome.bezierCurveTo(cx + 36, top, cx + 70, top + 24, cx + 70, rim);
      dome.ellipse(cx, rim, 70, 16, 0, 0, Math.PI, false);
      dome.closePath();
      wash(g, dome, br.base, { box: [cx - 70, top, cx + 70, rim + 16], dark: br.dark, lite: br.lite, gx0: 0, gy0: 0.6, gx1: 1, gy1: 0.2, rim: 0.3, rimW: 3, rs, gran: 0.25 });
      g.save();
      g.clip(dome);
      g.fillStyle = 'rgba(255,243,196,.75)';
      g.beginPath();
      g.ellipse(cx + 30, top + 28, 10, 26, 0.5, 0, TAU);
      g.fill();
      g.restore();
      ink(g, dome, 1.2, 0.6, '#5e3f17');
      // otwór kopuły: ciepłe światło
      const mouth = ellipse(cx, rim, 66, 14);
      g.fillStyle = css('#fff1c8');
      g.fill(mouth);
      g.fillStyle = 'rgba(255,214,140,.6)';
      g.fill(ellipse(cx, rim + 2, 40, 7));
      g.fillStyle = css('#e4bd72');
      g.fill(ellipse(cx, top - 6, 8, 5));
      ink(g, mouth, 0.9, 0.5, '#5e3f17');
    }

    // Kanapa z bukle za prawą krawędzią: siedzisko z przodu (d ≈ 2), oparcie z poduszkami z tyłu, podłokietniki,
    // trzy poduszki (róż, szałwia, owies) i fioletowy koc z grubego splotu na prawym podłokietniku.
    PIECE.sofa = {
      bounds(p) {
        const { x0, x1, y0, y1 } = p;
        const pts = [iso(x0, y0, p.back + 40), iso(x1, y0, p.back + 40), iso(x1, y1, 0), iso(x0, y1, 0), iso(x0 - 1.4, y1 + 1.4), iso(x1, y1 + 0.4)];
        const [a, b, c, d] = bboxOf(pts);
        return [a - 70, b - 30, c + 50, d + 40];
      },
      draw(g, p, R, rs) {
        const { x0, x1, y0, y1, seat, back, arm } = p;
        const C = '#e4d6bb';
        const armW = 2.2;
        const backD = 3.1;
        shadowPoly(g, [iso(x0 - 0.3, y0), iso(x1 + 0.2, y0), iso(x1 + 0.2, y1 + 0.3), iso(x0 - 1.6, y1 + 1.6), iso(x0 - 1.6, y0 + 1.2)], 0.3, 18, rs);
        shadowPoly(g, [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], 0.36, 6, rs);
        const legs = (gx, gy) => {
          const [lx, ly] = iso(gx, gy, 0);
          const lp = poly([[lx - 6, ly - 26], [lx + 6, ly - 26], [lx + 3, ly], [lx - 3, ly]]);
          wash(g, lp, '#5a3a24', { box: [lx - 6, ly - 26, lx + 6, ly], dark: '#3a2418', lite: '#8a5c3a', rim: 0.3, rs, gran: 0.3 });
        };
        legs(x0 + 0.4, y1 - 0.3);
        legs(x1 - 0.4, y1 - 0.3);
        legs(x1 - 0.4, y0 + 0.5);
        const K2 = { top: 0.14, right: -0.08, left: -0.22 };
        // oparcie (z tyłu), siedzisko, podłokietniki: lewy (mniejsze gx) najpierw, prawy na końcu
        box(g, x0 + armW * 0.5, y0, x1 - x0 - armW, backD, 26, back - 40, C, { rs, k: K2, gran: 0.5 });
        // poduszki oparcia: trzy duże, zaokrąglone, opierają się o oparcie (płaszczyzna +y przy y0 + backD)
        const mb = MY(y0 + backD + 0.15, x0);
        const nB = 3;
        const span = x1 - x0 - 2 * armW;
        for (let i = 0; i < nB; i++) {
          const u0 = armW + (i * span) / nB + 0.1;
          const u1 = armW + ((i + 1) * span) / nB - 0.1;
          const cp = onM(rrect(u0, seat - 30, u1, back + 10 - (i === 1 ? 0 : 14), 1.6, 70), mb);
          const bb = [iso(x0 + u0, y0 + backD, back), iso(x0 + u1, y0 + backD, seat)].map((q) => q);
          wash(g, cp, tone(C, -0.05), { box: [bb[0][0], bb[0][1], bb[1][0], bb[1][1]], dark: tone(C, -0.22), lite: tone(C, 0.12), gx0: 0.5, gy0: 1, gx1: 0.5, gy1: 0, rim: 0.32, rimW: 4, rs, gran: 0.5 });
          // jasny brzeg od okien (u góry)
          g.save();
          g.clip(cp);
          g.strokeStyle = 'rgba(255,250,238,.55)';
          g.lineWidth = 7;
          g.stroke(onM(line([[u0 + 1.2, back + 4 - (i === 1 ? 0 : 14)], [u1 - 1.2, back + 4 - (i === 1 ? 0 : 14)]]), mb));
          g.restore();
          nubs(g, cp, [Math.min(bb[0][0], bb[1][0]), Math.min(bb[0][1], bb[1][1]) - 40, Math.max(bb[0][0], bb[1][0]), Math.max(bb[0][1], bb[1][1])], 160, '#fbf6ec', '#cdb998', R);
          ink(g, cp, 1.2, 0.45, SEPIA);
        }
        // siedzisko: blok z przodu z dwiema poduszkami (szew pośrodku)
        const sx0 = x0 + armW;
        const sx1 = x1 - armW;
        const seatBox = box(g, sx0, y0 + backD, sx1 - sx0, y1 - y0 - backD, 26, seat, C, { rs, k: K2, gran: 0.5 });
        const ms = MY(y1, sx0);
        for (let i = 0; i < 2; i++) {
          const u0 = (i * (sx1 - sx0)) / 2 + 0.05;
          const u1 = ((i + 1) * (sx1 - sx0)) / 2 - 0.05;
          const front = onM(rrect(u0, 90, u1, seat + 6, 0.8, 40), ms);
          wash(g, front, tone(C, -0.12), { box: bboxOf([iso(sx0 + u0, y1, seat), iso(sx0 + u1, y1, 26)]), dark: tone(C, -0.3), lite: tone(C, 0.02), gx0: 0.5, gy0: 1, gx1: 0.5, gy1: 0, rim: 0.3, rimW: 4, rs, gran: 0.5 });
          nubs(g, front, bboxOf([iso(sx0 + u0, y1, seat), iso(sx0 + u1, y1, 60)]), 140, '#f6efe2', '#c4b190', R);
          ink(g, front, 1.1, 0.45, SEPIA);
        }
        nubs(g, seatBox.top, bboxOf([iso(sx0, y0 + backD, seat), iso(sx1, y1, seat), iso(sx1, y0 + backD, seat), iso(sx0, y1, seat)]), 260, '#fffaf0', '#d2c2a4', R);
        g.save();
        g.strokeStyle = 'rgba(160,140,110,.5)';
        g.lineWidth = 2;
        g.stroke(line([iso((sx0 + sx1) / 2, y0 + backD, seat), iso((sx0 + sx1) / 2, y1, seat)]));
        g.restore();
        // poduszki ozdobne na siedzisku, oparte o oparcie
        const cush = [['#e9c4b8', 0.24], ['#b7c2a2', 0.5], ['#e6d8bf', 0.73]];
        for (const [cc, t] of cush) {
          const gx = lerp(sx0, sx1, t) + (R() - 0.5) * 0.8;
          const [qx, qy] = iso(gx, y0 + backD + 0.9, seat + 70);
          const r = 64 + R() * 8;
          const cp = blob(qx, qy, r * 0.95, r * 0.9, R, 8, 0.08, (R() - 0.5) * 0.3);
          floorShadow(g, qx - 20, qy + r * 0.8, r, r * 0.35, 0.28);
          wash(g, cp, cc, { box: [qx - r, qy - r, qx + r, qy + r], dark: tone(cc, -0.25), lite: tone(cc, 0.25), rim: 0.36, rimW: 4, rs, gran: 0.5 });
          nubs(g, cp, [qx - r, qy - r, qx + r, qy + r], 90, tone(cc, 0.35), tone(cc, -0.2), R, 1.6, 2.8);
          // szew i wgniecenie pośrodku
          g.save();
          g.clip(cp);
          g.strokeStyle = css(tone(cc, -0.3), 0.45);
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(qx - r * 0.6, qy - r * 0.15);
          g.quadraticCurveTo(qx, qy + r * 0.12, qx + r * 0.6, qy - r * 0.2);
          g.stroke();
          g.restore();
          ink(g, cp, 1.2, 0.5, SEPIA);
        }
        // podłokietniki
        const armBox = (ax) => {
          const f = box(g, ax, y0, armW, y1 - y0, 26, arm - 30, C, { rs, k: K2, gran: 0.5 });
          // zaokrąglony wierzch: wałek
          const [tx0, ty0] = iso(ax, y0, arm - 30);
          const [tx1, ty1] = iso(ax + armW, y1, arm - 30);
          const roll = new Path2D();
          const A0 = iso(ax, y0, arm - 30);
          const A1 = iso(ax + armW, y0, arm - 30);
          const A2 = iso(ax + armW, y1, arm - 30);
          const A3 = iso(ax, y1, arm - 30);
          roll.moveTo(A0[0], A0[1]);
          roll.quadraticCurveTo((A0[0] + A1[0]) / 2, A0[1] - 46, A1[0], A1[1]);
          roll.lineTo(A2[0], A2[1]);
          roll.quadraticCurveTo((A2[0] + A3[0]) / 2, A2[1] - 46, A3[0], A3[1]);
          roll.closePath();
          wash(g, roll, tone(C, 0.12), { box: [Math.min(tx0, tx1) - 60, Math.min(ty0, ty1) - 60, Math.max(tx0, tx1) + 60, Math.max(ty0, ty1) + 10], dark: tone(C, -0.12), lite: tone(C, 0.2), rim: 0.28, rimW: 4, rs, gran: 0.5 });
          nubs(g, roll, [Math.min(tx0, tx1) - 60, Math.min(ty0, ty1) - 60, Math.max(tx0, tx1) + 60, Math.max(ty0, ty1) + 10], 140, '#fffaf0', '#d2c2a4', R);
          nubs(g, f.left, bboxOf([iso(ax, y1, arm), iso(ax + armW, y1, 26)]), 120, '#f6efe2', '#c4b190', R);
          nubs(g, f.right, bboxOf([iso(ax + armW, y0, arm), iso(ax + armW, y1, 26)]), 160, '#f6efe2', '#c4b190', R);
          ink(g, roll, 1.2, 0.45, SEPIA);
          return f;
        };
        armBox(x0);
        armBox(x1 - armW);
        // koc z grubego splotu przewieszony przez prawy podłokietnik
        throwOver(g, R, x1 - armW, y0 + 1.2, y1 - 1.6, arm - 30, rs, '#8c7a9a');
      },
    };
    // Koc z grubego splotu przewieszony przez wałek: płat na wierzchu i zwisy po obu stronach, rzędy oczek.
    function throwOver(g, R, ax, gy0, gy1, z, rs, c) {
      const w = 2.2;
      const P1 = [iso(ax - 0.2, gy0, z + 30), iso(ax + w + 0.15, gy0, z + 30), iso(ax + w + 0.15, gy1, z + 30), iso(ax - 0.2, gy1, z + 30)];
      const drapeR = [iso(ax + w + 0.15, gy0, z + 30), iso(ax + w + 0.15, gy1, z + 30), iso(ax + w + 0.15, gy1 + 0.2, z - 200), iso(ax + w + 0.15, gy0 - 0.1, z - 230)];
      const drapeF = [iso(ax - 0.2, gy1, z + 30), iso(ax + w + 0.15, gy1, z + 30), iso(ax + w + 0.15, gy1 + 0.1, z - 160), iso(ax - 0.2, gy1 + 0.1, z - 120)];
      for (const [pts, k] of [[drapeR, -0.06], [drapeF, -0.2], [P1, 0.1]]) {
        const pp = smooth(pts.map(([x, y], i) => [x + (i > 1 ? (R() - 0.5) * 10 : 0), y]));
        const bb = bboxOf(pts);
        wash(g, pp, tone(c, k), { box: bb, dark: tone(c, k - 0.2), lite: tone(c, k + 0.2), rim: 0.38, rimW: 4, rs, gran: 0.5 });
        // oczka: rzędy „V”
        g.save();
        g.clip(pp);
        g.strokeStyle = css(tone(c, k - 0.25), 0.5);
        g.lineWidth = 2.2;
        for (let y = bb[1]; y < bb[3]; y += 13) {
          for (let x = bb[0] + ((y / 13) % 2) * 6; x < bb[2]; x += 12) {
            g.beginPath();
            g.moveTo(x - 5, y - 4);
            g.lineTo(x, y + 4);
            g.lineTo(x + 5, y - 4);
            g.stroke();
          }
        }
        g.restore();
        ink(g, pp, 1.2, 0.5, SEPIA);
      }
    }

    // Regał z orzecha (pas środkowy, za komodą): półki co 260 px, wielkie książki, kosze, wazony, puste ramki,
    // zwisający pothos. Front na ścianie +x.
    PIECE.shelf = {
      bounds(p) {
        const { x0, x1, y0, y1, h } = p;
        const [a, b, c, d] = bboxOf([iso(x0, y0, h + 20), iso(x1, y0, h + 20), iso(x1, y1, 0), iso(x0, y1, h), iso(x0 - 1, y1 + 1, 0)]);
        return [a - 60, b - 20, c + 40, d + 30];
      },
      draw(g, p, R, rs) {
        const { x0, x1, y0, y1, h } = p;
        const W = '#7a5235';
        const len = y1 - y0;
        const mid = (y0 + y1) / 2;
        const K3 = { top: 0.12, right: -0.02, left: -0.24 };
        shadowPoly(g, [iso(x0, y0), iso(x1 + 0.3, y0), iso(x1 + 0.3, y1 + 0.3), iso(x0 - 1, y1 + 1)], 0.34, 14, rs);
        // tył regału (głęboki cień) i dalszy bok
        const backP = poly([iso(x0, y0, 0), iso(x0, y1, 0), iso(x0, y1, h), iso(x0, y0, h)]);
        wash(g, backP, tone(W, -0.42), { box: bboxOf([iso(x0, y0, h), iso(x0, y1, 0)]), dark: tone(W, -0.55), lite: tone(W, -0.3), rim: 0.2, rs, gran: 0.4 });
        box(g, x0, y0, x1 - x0, 0.35, 0, h + 18, W, { rs, k: K3, lw: 1 });
        // półki od dołu: deska, zawartość lewej przegródki, przegroda, zawartość prawej (deska wyżej zasłania tył książek)
        const N = 5;
        const step = h / N;
        for (let sI = 0; sI <= N; sI++) {
          const z = sI * step;
          box(g, x0, y0 + 0.35, x1 - x0, len - 0.7, z, z + 18, W, { rs, k: K3, lw: 1 });
          woodGrain(g, MX(x1, y0 + 0.35), 0, len - 0.7, z + 2, z + 16, R, '#3f2617', 0.25, 5);
          if (sI === N) break;
          const zb = z + 18;
          const zt = (sI + 1) * step;
          fillBay(g, R, x0 + 0.15, x1 - 0.08, y0 + 0.5, mid - 0.3, zb, zt, rs, sI, 0);
          box(g, x0, mid - 0.17, x1 - x0, 0.34, zb, zt, W, { rs, k: K3, lw: 1 });
          fillBay(g, R, x0 + 0.15, x1 - 0.08, mid + 0.3, y1 - 0.5, zb, zt, rs, sI, 1);
        }
        // bliższy bok
        box(g, x0, y1 - 0.35, x1 - x0, 0.35, 0, h + 18, W, { rs, k: K3, lw: 1 });
        // pothos zwisający z najwyższej półki
        pothos(g, R, (x0 + x1) / 2, y0 + len * 0.72, h + 18, rs);
      },
    };
    const BOOKC = ['#e6dac4', '#b7c2a2', '#e2b9ad', '#4a4f6a', '#e6d8bf', '#c9a98a', '#8c7a9a', '#a9b496'];
    function fillBay(g, R, gx0, gx1, gy0, gy1, zb, zt, rs, s, c) {
      const kind = (s * 3 + c * 5 + Math.floor(R() * 3)) % 5;
      const room = zt - zb;
      if (kind === 3) {
        // kosz wiklinowy i wazon
        const [bx, by] = iso((gx0 + gx1) / 2, lerp(gy0, gy1, 0.32), zb);
        const brx = Math.min(105, (gx1 - gx0) * RX * 0.46);
        const bk = cylinder(g, bx, by, brx, brx * 0.92, room * 0.55, { base: '#c8ae86', dark: '#a88d66', lite: '#dcc7a3' }, { rs, gran: 0.6 });
        g.save();
        g.clip(bk.side);
        g.strokeStyle = 'rgba(140,110,76,.5)';
        g.lineWidth = 2;
        for (let v = by - room * 0.55 + 8; v < by + 40; v += 11) {
          g.beginPath();
          g.ellipse(bx, v, brx - 1, brx * 0.48, 0, 0, Math.PI);
          g.stroke();
        }
        g.restore();
        ink(g, bk.side, 1.1, 0.45, SEPIA);
        const [vx, vy] = iso((gx0 + gx1) / 2, lerp(gy0, gy1, 0.78), zb);
        const vr = Math.min(34, (gx1 - gx0) * RX * 0.3);
        const vb = cylinder(g, vx, vy, vr, vr * 1.25, room * 0.62, { base: '#cfe0d8', dark: '#9fbab0', lite: '#eef6f2' }, { rs, gran: 0.4 });
        ink(g, vb.side, 1, 0.45, SEPIA);
        return;
      }
      if (kind === 4) {
        // pusta ramka (bez obrazu) oparta o tył i leżący stos
        const m = MX(gx0 + 0.5, gy0);
        const fr = onM(rect(0.6, zb + 6, (gy1 - gy0) * 0.62, zb + room * 0.78), m);
        wash(g, fr, '#c99a45', { box: bboxOf([iso(gx0, gy0, zt), iso(gx0, gy1, zb)]), dark: '#8a6125', lite: '#f0cd86', rim: 0.25, rs, gran: 0.3 });
        g.fillStyle = 'rgba(246,239,226,.95)';
        g.fill(onM(rect(1.1, zb + 22, (gy1 - gy0) * 0.62 - 0.5, zb + room * 0.78 - 16), m));
        ink(g, fr, 1, 0.5, SEPIA);
        stackFlat(g, R, gx0 + 0.4, gx1, lerp(gy0, gy1, 0.72), gy1, zb, rs);
        return;
      }
      // stojące książki
      let gy = gy0;
      const lean = kind === 1;
      while (gy < gy1 - 0.4) {
        const w = 0.45 + R() * 0.65;
        if (gy + w > gy1) break;
        const bh = room * (0.62 + R() * 0.3);
        const depth = (gx1 - gx0) * (0.75 + R() * 0.2);
        const cc = BOOKC[Math.floor(R() * BOOKC.length)];
        box(g, gx1 - depth, gy, depth, w, zb, zb + bh, cc, { rs, k: { top: 0.18, right: -0.04, left: -0.3 }, lw: 0.9, gran: 0.3 });
        // opaska na grzbiecie (bez napisów)
        const m = MX(gx1, gy);
        g.fillStyle = css(tone(cc, -0.25), 0.6);
        g.fill(onM(rect(0.05, zb + bh * 0.78, w - 0.05, zb + bh * 0.84), m));
        g.fill(onM(rect(0.05, zb + bh * 0.16, w - 0.05, zb + bh * 0.2), m));
        gy += w + 0.02;
        if (lean && R() < 0.25) gy += 0.6;
      }
      if (gy < gy1 - 1.2 && R() < 0.7) stackFlat(g, R, gx0 + 0.3, gx1, gy + 0.1, gy1, zb, rs);
    }
    function stackFlat(g, R, gx0, gx1, gy0, gy1, zb, rs) {
      let z = zb;
      const n = 2 + Math.floor(R() * 3);
      for (let i = 0; i < n; i++) {
        const th = 18 + R() * 12;
        const cc = BOOKC[Math.floor(R() * BOOKC.length)];
        const sh = (R() - 0.5) * 0.3;
        box(g, gx0 + sh, gy0 + Math.abs(sh), gx1 - gx0 - 0.2, gy1 - gy0 - 0.2, z, z + th, cc, { rs, k: { top: 0.16, right: -0.04, left: -0.28 }, lw: 0.9, gran: 0.3 });
        z += th;
      }
    }
    // Pothos: pnącze zwisające z półki — kilka pędów z sercowatymi liśćmi.
    function pothos(g, R, gx, gy, z, rs) {
      const [px, py] = iso(gx, gy, z);
      const pot = cylinder(g, px, py, 40, 34, 46, { base: '#c27a50', dark: '#9c5a38', lite: '#dc9564' }, { rs, gran: 0.4 });
      ink(g, pot.side, 1, 0.5, SEPIA);
      const C = { base: '#5c7a46', dark: '#3f5a36', lite: '#9ab872', vein: '#c9d79a' };
      for (let k = 0; k < 5; k++) {
        const pts = [[px + (k - 2) * 12, py - 44]];
        let x = pts[0][0];
        let y = pts[0][1];
        const dir = (k - 2) * 0.4 + (R() - 0.5) * 0.4;
        const Ln = 180 + R() * 260;
        for (let s = 0; s < Ln; s += 28) {
          x += Math.sin(dir + s * 0.01) * 14 + (R() - 0.5) * 8;
          y += 26;
          pts.push([x, y]);
        }
        ink(g, smooth(pts, false), 2.4, 0.85, '#4f6b3e');
        for (let i = 1; i < pts.length; i++) {
          const [lx, ly] = pts[i];
          const a = Math.PI / 2 + (i % 2 ? 0.9 : -0.9) + (R() - 0.5) * 0.4;
          bigLeaf(g, R, lx, ly, a, 30 + R() * 10, 12 + R() * 4, 0.9, C, rs, { shape: (t) => Math.sin(Math.PI * Math.min(1, t * 1.05)) * (1 - 0.3 * t), lit: 0.1 });
        }
      }
    }

    // Duża roślina w donicy albo koszu: oliwka (srebrzysta korona), monstera (wielkie liście z wcięciami),
    // fikus lirolistny (liście-skrzypce). p: { gx, gy, r (pola), pot, potH, top, plant }.
    PIECE.plant = {
      bounds(p) {
        const [cx, cy] = iso(p.gx, p.gy);
        const R0 = p.r * RX;
        const spread = p.spread || 340;
        return [cx - Math.max(R0, spread) - 80, cy - p.top - 60, cx + Math.max(R0, spread) + 60, cy + p.r * 22.63 + 60];
      },
      draw(g, p, R, rs) {
        const [cx, cy] = iso(p.gx, p.gy);
        const rx = p.r * RX;
        floorShadow(g, cx - rx * 0.5, cy + 10, rx * 1.9, rx * 0.8, 0.34);
        const potC = p.pot === 'basket' ? { base: '#c8ae86', dark: '#a88d66', lite: '#dcc7a3' } : p.pot === 'cream' ? { base: '#ece2cf', dark: '#cfc2a8', lite: '#f8f1e2' } : { base: '#c27a50', dark: '#9c5a38', lite: '#dc9564', rim: '#d48a5e' };
        const body = cylinder(g, cx, cy, rx, rx * 0.84, p.potH, potC, { rs, gran: 0.55 });
        if (p.pot === 'basket') {
          g.save();
          g.clip(body.side);
          g.lineWidth = 3;
          for (let row = 0; row < 14; row++) {
            const y = cy - p.potH + 10 + row * (p.potH / 13.5);
            for (let i = -14; i <= 14; i++) {
              const t = i / 14;
              const x = cx + Math.sin((t * Math.PI) / 2) * rx * 0.99;
              const yy = y + Math.cos((t * Math.PI) / 2) * rx * 0.5 * 0.8;
              g.strokeStyle = css((i + row) % 2 ? '#a88d66' : '#e2cfaa', 0.55);
              g.beginPath();
              g.moveTo(x - 8, yy - 5 * ((row % 2) * 2 - 1));
              g.lineTo(x + 8, yy + 5 * ((row % 2) * 2 - 1));
              g.stroke();
            }
          }
          g.restore();
        }
        ink(g, body.side, 1.4, 0.5, SEPIA);
        // brzeg i ziemia
        const top = cy - p.potH;
        const lip = p.pot === 'basket' ? 1.03 : 1.06;
        if (p.pot !== 'basket') {
          const band = cylinder(g, cx, top + 28, rx * lip, rx * lip, 30, { base: potC.rim || tone(potC.base, 0.06), dark: potC.dark, lite: potC.lite }, { rs, gran: 0.4 });
          ink(g, band.side, 1.2, 0.5, SEPIA);
        }
        g.fillStyle = css(tone(potC.base, 0.1));
        g.fill(ellipse(cx, top - 2, rx * lip, rx * lip * 0.5));
        g.fillStyle = css('#5a4334');
        g.fill(ellipse(cx + 3, top + 2, rx * 0.86, rx * 0.4));
        ink(g, ellipse(cx, top - 2, rx * lip, rx * lip * 0.5), 1.1, 0.5, SEPIA);
        if (p.plant === 'olive') bigOlive(g, R, cx, top, p, rs);
        else if (p.plant === 'monstera') bigMonstera(g, R, cx, top, p, rs);
        else bigFicus(g, R, cx, top, p, rs);
      },
    };
    function bigOlive(g, R, cx, top, p, rs) {
      const C = { base: '#8a9a6e', dark: '#5f6e48', lite: '#b8c49a' };
      const H = p.top - p.potH;
      const crownY = top - H * 0.68;
      // pień: kilka skręconych pędów, rozgałęzienie
      for (let k = 0; k < 3; k++) {
        const pts = [];
        for (let i = 0; i <= 10; i++) {
          const t = i / 10;
          pts.push([cx + (k - 1) * 10 + Math.sin(t * 6 + k * 2) * 14 + t * (k - 1) * 60, lerp(top, crownY + 40, t)]);
        }
        ink(g, smooth(pts, false), 14 - k * 3, 1, '#7a5e44');
        ink(g, smooth(pts.map(([x, y]) => [x + 3, y]), false), 4, 0.5, '#a08262');
        ink(g, smooth(pts.map(([x, y]) => [x - 5, y]), false), 2.2, 0.45, SEPIA);
      }
      const masses = [];
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + R() * 0.5;
        masses.push([cx + Math.cos(a) * (90 + R() * 120), crownY + Math.sin(a) * (60 + R() * 70) - 40, 70 + R() * 50, 50 + R() * 30]);
      }
      masses.push([cx, crownY - 90, 120, 80], [cx + 40, crownY - 30, 110, 70]);
      const bb = [cx - 300, crownY - 260, cx + 300, crownY + 120];
      for (const [x, y, rx, ry] of masses) {
        const pp = blob(x, y, rx, ry, R, 10, 0.24);
        wash(g, pp, mix(C.base, '#ffffff', 0.06), { alpha: 0.72, box: bb, dark: C.dark, lite: C.lite, rim: 0.35, rimW: 4, rs, gran: 0.5 });
      }
      for (let i = 0; i < 1400; i++) {
        const [mx, my, rx, ry] = masses[Math.floor(R() * masses.length)];
        const a = R() * TAU;
        const d = Math.sqrt(R());
        const x = mx + Math.cos(a) * rx * d;
        const y = my + Math.sin(a) * ry * d;
        const lit = (x - cx) * 0.004 - (y - crownY) * 0.005 + (R() - 0.5) * 0.9;
        g.fillStyle = css(lit > 0.25 ? C.lite : lit < -0.25 ? C.dark : C.base, 0.85);
        g.beginPath();
        g.ellipse(x, y, 7 + R() * 4, 2.2 + R(), (R() - 0.5) * 2.4, 0, TAU);
        g.fill();
      }
      for (let i = 0; i < 160; i++) {
        g.fillStyle = 'rgba(236,240,220,.6)';
        g.beginPath();
        g.ellipse(cx + 20 + R() * 220, crownY - 200 + R() * 180, 5, 1.6, (R() - 0.5) * 2, 0, TAU);
        g.fill();
      }
    }
    function bigMonstera(g, R, cx, top, p, rs) {
      const C = { base: '#4f6b3e', dark: '#34482a', lite: '#7b9a5c', vein: '#a9bf86' };
      const n = 11;
      const leaves = [];
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1;
        const reach = 160 + R() * 220;
        const ang = -Math.PI / 2 + side * (0.25 + R() * 0.9);
        const tx = cx + Math.cos(ang) * reach * 0.8;
        const ty = top - 120 - R() * (p.top - p.potH - 360);
        leaves.push({ tx, ty, a: (side > 0 ? -0.35 : Math.PI + 0.35) + (R() - 0.5) * 0.7, L: 190 + R() * 90, W: 85 + R() * 30, sq: 0.55 + R() * 0.3 });
      }
      for (const lf of leaves) ink(g, smooth([[cx + (R() - 0.5) * 30, top], [lerp(cx, lf.tx, 0.5), lerp(top, lf.ty, 0.7)], [lf.tx, lf.ty]], false), 6, 0.9, C.dark);
      leaves.sort((a, b) => a.ty - b.ty);
      const heart = (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)), 0.7) * (1 - 0.2 * t);
      for (const lf of leaves) {
        bigLeaf(g, R, lf.tx, lf.ty, lf.a, lf.L, lf.W, lf.sq, C, rs, { shape: heart });
        // wcięcia: wąskie kliny od brzegu, w kolorze tła (ciemny cień pod liśćmi)
        const ca = Math.cos(lf.a);
        const sa = Math.sin(lf.a);
        const P2 = (u, v) => [lf.tx + ca * u - sa * v, lf.ty + (sa * u + ca * v) * lf.sq];
        g.save();
        g.globalCompositeOperation = 'destination-out';
        for (const t of [0.24, 0.4, 0.56, 0.72]) {
          for (const s of [1, -1]) {
            const w = lf.W * heart(t);
            const pts = [P2((t - 0.03) * lf.L, s * w * 1.08), P2((t + 0.05) * lf.L, s * w * 0.32), P2((t + 0.035) * lf.L, s * w * 1.08)];
            g.beginPath();
            g.moveTo(...pts[0]);
            g.lineTo(...pts[1]);
            g.lineTo(...pts[2]);
            g.closePath();
            g.fill();
          }
        }
        g.restore();
      }
    }
    function bigFicus(g, R, cx, top, p, rs) {
      const C = { base: '#5c7a46', dark: '#3f5a36', lite: '#86a565', vein: '#b4c98e' };
      const H = p.top - p.potH;
      const stems = [[cx, top, cx - 40, top - H * 0.92], [cx + 10, top, cx + 70, top - H * 0.8], [cx - 6, top, cx - 110, top - H * 0.66]];
      for (const [x0, y0, x1, y1] of stems) {
        ink(g, smooth([[x0, y0], [lerp(x0, x1, 0.4) + 10, lerp(y0, y1, 0.5)], [x1, y1]], false), 9, 1, '#6b4f38');
      }
      const leaves = [];
      for (const [x0, y0, x1, y1] of stems) {
        for (let i = 0; i < 16; i++) {
          const t = 0.4 + (i / 16) * 0.62;
          const x = lerp(x0, x1, Math.min(1, t));
          const y = lerp(y0, y1, Math.min(1, t));
          const side = i % 2 ? 1 : -1;
          leaves.push({ x, y, a: -Math.PI / 2 + side * (0.45 + R() * 0.8), L: 70 + R() * 30, W: 30 + R() * 10, d: y + (R() - 0.5) * 40 });
        }
      }
      leaves.sort((a, b) => b.d - a.d);
      for (const lf of leaves) bigLeaf(g, R, lf.x, lf.y, lf.a, lf.L, lf.W, 0.8, C, rs);
    }

    // Wielki kosz z wikliny w tylnym rogu: kłębki wełny (owies, przygaszony fiolet, szałwia, róż), druty, luźna nitka
    // przewieszona przez brzeg aż na podłogę. Niski — na widoku całej mapy widać go tuż nad tylnym rogiem.
    PIECE.yarnBasket = {
      bounds(p) {
        const [cx, cy] = iso(p.gx, p.gy);
        const rx = p.r * RX;
        return [cx - rx * 1.5 - 60, cy - p.h - 240, cx + rx * 1.9 + 80, cy + rx * 0.5 + 60];
      },
      draw(g, p, R, rs) {
        const [cx, cy] = iso(p.gx, p.gy);
        const rx = p.r * RX;
        floorShadow(g, cx - rx * 0.5, cy + 8, rx * 1.8, rx * 0.8, 0.34);
        const J = { base: '#c8ae86', dark: '#a88d66', lite: '#dcc7a3' };
        // tył brzegu kosza i kłębki w środku (za przednią ścianą)
        const top = cy - p.h;
        g.fillStyle = css(tone(J.base, -0.35));
        g.fill(ellipse(cx, top, rx, rx * 0.5));
        const YC = ['#e6d8bf', '#8c7a9a', '#b7c2a2', '#e2b9ad', '#d9a441', '#efe6d6'];
        const balls = [];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + R() * 0.5;
          balls.push({ x: cx + Math.cos(a) * rx * 0.48, y: top + Math.sin(a) * rx * 0.2 - 10, r: 52 + R() * 26, c: YC[i % YC.length] });
        }
        balls.sort((a, b) => a.y - b.y);
        const yarnBall = (b) => {
          const pb = ellipse(b.x, b.y - b.r * 0.55, b.r, b.r * 0.94);
          wash(g, pb, b.c, { box: [b.x - b.r, b.y - b.r * 1.5, b.x + b.r, b.y + b.r * 0.4], dark: tone(b.c, -0.3), lite: tone(b.c, 0.3), rim: 0.36, rimW: 4, rs, gran: 0.55 });
          g.save();
          g.clip(pb);
          g.strokeStyle = css(tone(b.c, -0.32), 0.42);
          g.lineWidth = 2.6;
          for (let k = 0; k < 11; k++) {
            g.beginPath();
            g.ellipse(b.x, b.y - b.r * 0.55, b.r * (0.35 + R() * 0.65), b.r * 0.94, R() * Math.PI, 0, TAU);
            g.stroke();
          }
          g.strokeStyle = css(tone(b.c, 0.35), 0.4);
          g.lineWidth = 1.6;
          for (let k = 0; k < 5; k++) {
            g.beginPath();
            g.ellipse(b.x + 6, b.y - b.r * 0.62, b.r * (0.3 + R() * 0.5), b.r * 0.8, R() * Math.PI, -0.6, 0.8);
            g.stroke();
          }
          g.restore();
          ink(g, pb, 1.3, 0.5, SEPIA);
        };
        for (const b of balls) yarnBall(b);
        // druty z orzecha z mosiężnymi gałkami, wbite w kłębek
        for (const [dx, a, Lg] of [[-30, -1.25, 300], [10, -1.0, 280]]) {
          const x0 = cx + dx;
          const y0 = top - 40;
          const x1 = x0 + Math.cos(a) * Lg;
          const y1 = y0 + Math.sin(a) * Lg;
          ink(g, line([[x0, y0], [x1, y1]]), 9, 1, '#9a6c47');
          ink(g, line([[x0 + 2, y0], [x1 + 2, y1]]), 2.4, 0.5, '#c99a6a');
          g.fillStyle = css('#c99a45');
          g.beginPath();
          g.arc(x1, y1, 11, 0, TAU);
          g.fill();
          ink(g, ellipse(x1, y1, 11, 11), 1, 0.6, '#5e3f17');
        }
        // przednia ściana kosza z wikliny
        const body = cylinder(g, cx, cy, rx, rx * 0.86, p.h, J, { rs, gran: 0.6 });
        g.save();
        g.clip(body.side);
        g.lineWidth = 3.4;
        for (let row = 0; row < 9; row++) {
          const y = cy - p.h + 12 + row * (p.h / 8.6);
          for (let i = -14; i <= 14; i++) {
            const t = i / 14;
            const x = cx + Math.sin((t * Math.PI) / 2) * rx * 0.99;
            const yy = y + Math.cos((t * Math.PI) / 2) * rx * 0.5 * 0.85;
            g.strokeStyle = css((i + row) % 2 ? J.dark : '#e2cfaa', 0.6);
            g.beginPath();
            g.moveTo(x - 9, yy - 6 * ((row % 2) * 2 - 1));
            g.lineTo(x + 9, yy + 6 * ((row % 2) * 2 - 1));
            g.stroke();
          }
        }
        g.restore();
        ink(g, body.side, 1.4, 0.5, SEPIA);
        // pleciony brzeg
        const rim = new Path2D();
        rim.ellipse(cx, top, rx * 1.03, rx * 0.52, 0, 0, Math.PI, false);
        g.save();
        g.strokeStyle = css(J.lite);
        g.lineWidth = 16;
        g.stroke(rim);
        g.strokeStyle = css(J.dark, 0.6);
        g.lineWidth = 2;
        g.setLineDash([10, 8]);
        g.stroke(rim);
        g.restore();
        // luźna nitka przez brzeg aż na podłogę
        const b0 = balls[balls.length - 1];
        const pts = [[b0.x + b0.r * 0.6, b0.y - b0.r * 0.4], [cx + rx * 0.9, top + rx * 0.3], [cx + rx * 1.05, cy - p.h * 0.3], [cx + rx * 1.3, cy + rx * 0.25], [cx + rx * 1.75, cy + rx * 0.3]];
        ink(g, smooth(pts, false), 4, 0.9, b0.c);
        ink(g, smooth(pts.map(([x, y]) => [x - 1.5, y + 1.5]), false), 1.2, 0.35, SEPIA);
      },
    };
    // Puf z bukle (walec o miękkim brzegu) z fioletowym kocem z grubego splotu złożonym na wierzchu.
    PIECE.ottoman = {
      bounds(p) {
        const [cx, cy] = iso(p.gx, p.gy);
        const rx = p.r * RX;
        return [cx - rx * 1.6 - 40, cy - p.h - rx * 0.6 - 60, cx + rx + 40, cy + rx * 0.5 + 50];
      },
      draw(g, p, R, rs) {
        const [cx, cy] = iso(p.gx, p.gy);
        const rx = p.r * RX;
        const C = '#efe6d6';
        floorShadow(g, cx - rx * 0.55, cy + 8, rx * 1.7, rx * 0.75, 0.34);
        const b = cylinder(g, cx, cy, rx, rx * 0.97, p.h - 30, { base: C, dark: '#cdbd9f', lite: '#fbf6ec' }, { rs, gran: 0.5 });
        nubs(g, b.side, b.box, 520, '#fffaf0', '#cdb998', R);
        ink(g, b.side, 1.3, 0.45, SEPIA);
        // miękki, zaokrąglony wierzch
        const topE = ellipse(cx, cy - p.h + 30, rx * 1.01, rx * 0.505);
        wash(g, topE, '#f6efe2', { box: [cx - rx, cy - p.h - rx * 0.5, cx + rx, cy - p.h + rx * 0.5 + 30], dark: '#d9c9ae', lite: '#fffaf0', rim: 0.3, rimW: 6, rs, gran: 0.5 });
        nubs(g, topE, [cx - rx, cy - p.h - rx * 0.5, cx + rx, cy - p.h + rx * 0.6], 520, '#fffaf0', '#d2c2a4', R);
        ink(g, topE, 1.2, 0.4, SEPIA);
        // koc złożony w kostkę, z jednym zwisem
        const kc = '#8c7a9a';
        const [kx, ky] = [cx + 10, cy - p.h + 26];
        const fold = poly([[kx - 150, ky - 10], [kx + 40, ky - 96], [kx + 170, ky - 30], [kx - 20, ky + 56]]);
        const side = poly([[kx - 150, ky - 10], [kx - 20, ky + 56], [kx - 20, ky + 110], [kx - 150, ky + 40]]);
        const hang = smooth([[kx - 20, ky + 56], [kx + 170, ky - 30], [kx + 176, ky + 60], [kx + 100, ky + 150], [kx + 10, ky + 190]]);
        for (const [pp, k] of [[hang, -0.08], [side, -0.25], [fold, 0.1]]) {
          wash(g, pp, tone(kc, k), { box: [kx - 160, ky - 100, kx + 180, ky + 190], dark: tone(kc, k - 0.2), lite: tone(kc, k + 0.2), rim: 0.36, rimW: 4, rs, gran: 0.5 });
          g.save();
          g.clip(pp);
          g.strokeStyle = css(tone(kc, k - 0.25), 0.45);
          g.lineWidth = 2.4;
          for (let y = ky - 100; y < ky + 200; y += 14) {
            for (let x = kx - 160 + ((y / 14) % 2) * 7; x < kx + 190; x += 14) {
              g.beginPath();
              g.moveTo(x - 6, y - 4);
              g.lineTo(x, y + 5);
              g.lineTo(x + 6, y - 4);
              g.stroke();
            }
          }
          g.restore();
          ink(g, pp, 1.2, 0.5, SEPIA);
        }
      },
    };
    // Fotel z bukle zwrócony ku mapie (front na ścianie +x): wysokie zaokrąglone oparcie, grube podłokietniki,
    // poduszka siedziska, nogi z orzecha; szałwiowo-kremowy.
    PIECE.armchair = {
      bounds(p) {
        const { x0, x1, y0, y1 } = p;
        const [a, b, c, d] = bboxOf([iso(x0, y0, p.back + 60), iso(x1, y0, p.arm + 60), iso(x1, y1, 0), iso(x0, y1, p.back + 60), iso(x0 - 1.5, y1 + 1.5)]);
        return [a - 60, b - 20, c + 40, d + 40];
      },
      draw(g, p, R, rs) {
        const { x0, x1, y0, y1, seat, arm, back } = p;
        const C = '#d9d6c0';
        const K4 = { top: 0.14, right: -0.03, left: -0.2 };
        const armW = 2.6;
        const backD = 2.8;
        shadowPoly(g, [iso(x0, y0), iso(x1 + 0.3, y0), iso(x1 + 0.3, y1 + 0.2), iso(x0 - 1.5, y1 + 1.5)], 0.32, 16, rs);
        for (const [gx, gy] of [[x1 - 0.5, y1 - 0.5], [x1 - 0.5, y0 + 0.5], [x0 + 0.5, y1 - 0.5]]) {
          const [lx, ly] = iso(gx, gy);
          const lp = poly([[lx - 8, ly - 52], [lx + 8, ly - 52], [lx + 3, ly], [lx - 3, ly]]);
          wash(g, lp, '#5a3a24', { box: [lx - 8, ly - 52, lx + 8, ly], dark: '#3a2418', lite: '#8a5c3a', rim: 0.3, rs, gran: 0.3 });
          ink(g, lp, 0.9, 0.5, SEPIA);
        }
        const roll = (pts, z, h0) => {
          // zaokrąglony wierzch bryły (wałek): łuk nad górną krawędzią ściany
          const [A0, A1, A2, A3] = pts.map(([gx, gy]) => iso(gx, gy, z));
          const r = new Path2D();
          r.moveTo(A0[0], A0[1]);
          r.quadraticCurveTo((A0[0] + A1[0]) / 2, Math.min(A0[1], A1[1]) - h0, A1[0], A1[1]);
          r.lineTo(A2[0], A2[1]);
          r.quadraticCurveTo((A2[0] + A3[0]) / 2, Math.min(A2[1], A3[1]) - h0, A3[0], A3[1]);
          r.closePath();
          return r;
        };
        const soft = (path, bb, k) => {
          wash(g, path, tone(C, k), { box: bb, dark: tone(C, k - 0.18), lite: tone(C, k + 0.16), rim: 0.3, rimW: 5, rs, gran: 0.5 });
          nubs(g, path, bb, 260, '#f6f4ea', '#b9b59c', R);
          ink(g, path, 1.2, 0.45, SEPIA);
        };
        // oparcie (z tyłu, cała szerokość), z zaokrąglonym wierzchem
        const bF = box(g, x0, y0, backD, y1 - y0, 50, back - 70, C, { rs, k: K4, gran: 0.5 });
        const bTop = roll([[x0, y0], [x0 + backD, y0], [x0 + backD, y1], [x0, y1]], back - 70, 70);
        soft(bTop, bboxOf([iso(x0, y0, back), iso(x0 + backD, y1, back - 70)]), 0.1);
        soft(bF.right, bboxOf([iso(x0 + backD, y0, back - 70), iso(x0 + backD, y1, 50)]), -0.04);
        // dalszy podłokietnik (mniejsze gy), siedzisko, bliższy podłokietnik
        const armBox = (ay) => {
          const f = box(g, x0 + backD - 0.4, ay, x1 - x0 - backD + 0.4, armW, 50, arm - 40, C, { rs, k: K4, gran: 0.5 });
          soft(f.right, bboxOf([iso(x1, ay, arm), iso(x1, ay + armW, 50)]), -0.02);
          soft(f.left, bboxOf([iso(x0 + backD, ay + armW, arm), iso(x1, ay + armW, 50)]), -0.18);
          const t = roll([[x0 + backD - 0.4, ay], [x1, ay], [x1, ay + armW], [x0 + backD - 0.4, ay + armW]].map(([a2, b2]) => [a2, b2]), arm - 40, 40);
          soft(t, bboxOf([iso(x0 + backD, ay, arm + 20), iso(x1, ay + armW, arm - 40)]), 0.14);
        };
        armBox(y0);
        const sx0 = x0 + backD;
        const sy0 = y0 + armW;
        const sy1 = y1 - armW;
        const sF = box(g, sx0, sy0, x1 - sx0 - 0.3, sy1 - sy0, 50, seat, C, { rs, k: K4, gran: 0.5 });
        nubs(g, sF.top, bboxOf([iso(sx0, sy0, seat), iso(x1, sy1, seat), iso(x1, sy0, seat), iso(sx0, sy1, seat)]), 220, '#fbfaf2', '#c0bca2', R);
        // poduszka siedziska: zaokrąglony front na ścianie +x
        const ms = MX(x1 - 0.3, sy0);
        const cushion = onM(rrect(0.1, 120, sy1 - sy0 - 0.1, seat + 14, 1.2, 50), ms);
        soft(cushion, bboxOf([iso(x1, sy0, seat), iso(x1, sy1, 100)]), -0.08);
        // poduszka oparcia (lekko pochylona) z koralowym jaśkiem
        const mb = MX(x0 + backD + 0.3, sy0);
        const bc = onM(rrect(0.4, seat - 20, sy1 - sy0 - 0.4, back - 60, 1.6, 90), mb);
        soft(bc, bboxOf([iso(x0 + backD, sy0, back - 60), iso(x0 + backD, sy1, seat)]), 0.02);
        const [qx, qy] = iso(x0 + backD + 1.6, (sy0 + sy1) / 2 + 1, seat + 80);
        const pil = blob(qx, qy, 70, 62, R, 8, 0.07, 0.2);
        wash(g, pil, '#f48270', { box: [qx - 70, qy - 62, qx + 70, qy + 62], dark: '#d2654b', lite: '#ffa48f', rim: 0.36, rimW: 4, rs, gran: 0.5 });
        ink(g, pil, 1.2, 0.5, SEPIA);
        armBox(y1 - armW);
      },
    };

    // ---------- malowanie jednego elementu ----------
    // p: { kind, rs, haze, seed, ...parametry }; mk(w, h) → płótno. Zwraca płótno (obraz) i obrys w świecie.
    function paint(p, mk) {
      const P = PIECE[p.kind];
      const [x0, y0, x1, y1] = P.bounds(p);
      const rs = p.rs || 1;
      const W = Math.max(1, Math.ceil((x1 - x0) * rs));
      const H = Math.max(1, Math.ceil((y1 - y0) * rs));
      const cv = mk(W, H);
      const g = cv.getContext('2d');
      g.setTransform(rs, 0, 0, rs, -x0 * rs, -y0 * rs);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      P.draw(g, p, rng(p.seed || 1), rs);
      // powietrze pokoju: im dalej i wyżej, tym bledsze (mgiełka miesza się tylko z namalowanym)
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      const hz = g.createLinearGradient(0, H, 0, 0);
      hz.addColorStop(0, css(HAZE, p.haze || 0));
      hz.addColorStop(1, css(HAZE, Math.min(0.8, (p.haze || 0) + (p.hazeTop || 0.12))));
      g.fillStyle = hz;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      return cv;
    }
    const bounds = (p) => PIECE[p.kind].bounds(p);
    return { paint, bounds, iso };
  }
  NB.room = room;

  // ---------- pokój z rejestru: room/kit.js, room/<id>.js, room/walls.js ----------
  const RK = NB.roomKit;
  const f1 = RK.f1;
  const DEFS = NB.roomSeal();
  const LAYERS = DEFS.filter((d) => d.layer);
  // Kawałek: paint — parametry zapasowej akwareli, te same pola co dawniej w PIECES (id, kind, miejsce, mgiełka, pas,
  // seed, rs, kształt); klucze alt nadpisują miejsce i mgiełkę. photo — gotowy kompozyt z pliku albo null.
  const PLACE = ['x0', 'x1', 'y0', 'y1', 'gx', 'gy', 'r'];
  const PIECES = DEFS.filter((d) => !d.layer).map((d) => {
    const place = {};
    for (const k of PLACE) if (d[k] !== undefined) place[k] = d[k];
    const paint = d.alt ? { ...place, haze: d.haze, hazeTop: d.hazeTop, band: d.band, ...d.alt, id: d.id } : null;
    return { id: d.id, band: d.band, ...place, photo: d.photo || null, paint };
  });
  // Kolejność rysowania: od najdalszych (pas 1) do bliskich (pas 0), w pasie wg głębokości.
  const depthOf = (p) => (p.gx !== undefined ? p.gx + p.gy : (p.x0 + p.x1) / 2 + (p.y0 + p.y1) / 2);
  const ORDER = PIECES.slice().sort((p, q) => q.band - p.band || depthOf(p) - depthOf(q));
  // Obrazy do wczytania: kompozyt albo akwarela każdego kawałka i obrazy warstw (okno, rama, kafel tynku). Jedno id to
  // jeden obraz (wszystkie elementy <image data-nbg="<id>">) i jeden klucz w pamięci.
  const JOBS = [];
  const seen = new Set();
  const addJob = (j) => {
    if (seen.has(j.id)) console.error(`[naparstkowo] tło pokoju: powtórzone id obrazu ${j.id} — pominięte`);
    else {
      seen.add(j.id);
      JOBS.push(j);
    }
  };
  for (const p of ORDER) addJob({ id: p.id, band: p.band, photo: p.photo, paint: p.paint });
  for (const d of LAYERS) for (const im of d.images || []) addJob({ id: im.id, band: -1, photo: im, paint: null });

  // ---------- dalszy brzeg misy i mgiełka za przednimi krawędziami (wektor SVG) ----------
  // Dalszy brzeg misy na wschodzie (kremowy rant) i podłoga za nim, w lekkiej mgiełce.
  function farRim(iso) {
    const P = (pts) => pts.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ');
    const rimX = (gy) => 57.2 + 0.8 * Math.sin(gy * 0.07 + 1) + 0.3 * Math.sin(gy * 0.23);
    const inner = [];
    const outer = [];
    for (let gy = -24; gy <= 120; gy += 2) {
      inner.push(iso(rimX(gy), gy));
      outer.push(iso(rimX(gy) + 1.5, gy));
    }
    let s = '';
    const far = [...outer, iso(140, 120), iso(140, -24)];
    s += `<polygon points="${P(far)}" fill="#d6c09c"/>`;
    s += `<polygon points="${P(far)}" fill="#f3e9d8" opacity=".22"/>`;
    s += `<polygon points="${P([...inner, ...outer.slice().reverse()])}" fill="#ece2cc" stroke="#c9b592" stroke-width="1.6"/>`;
    s += `<polyline points="${P(inner.map(([x, y]) => [x + 1, y - 1.2]))}" fill="none" stroke="#fdf9f0" stroke-width="2"/>`;
    return s;
  }

  // Podłoga za przednimi krawędziami blednie w ciepłej mgiełce pokoju (ok. 12 pól): gradient prostopadły do krawędzi,
  // tylko przed ścianami (gx, gy ≥ −24), więc nie zachodzi na mapę ani na ściany.
  function frontHaze(iso) {
    const P = (pts) => pts.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ');
    const K5 = 28.62 / Math.sqrt(5);
    const grad = (id, [x, y], [ux, uy]) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x + ux * K5 * 20)}" y2="${f1(y + uy * K5 * 20)}">`
      + '<stop offset="0" stop-color="#f3e9d8" stop-opacity="0"/><stop offset=".3" stop-color="#f3e9d8" stop-opacity=".3"/>'
      + '<stop offset=".6" stop-color="#f3e9d8" stop-opacity=".6"/><stop offset="1" stop-color="#f3e9d8" stop-opacity=".72"/></linearGradient>';
    let s = '<defs>';
    s += grad('nbg-fhl', iso(20, 50.4), [-1, 2]); // za lewą przednią krawędzią (gy > 50)
    s += grad('nbg-fhr', iso(50.4, 20), [1, 2]); // za prawą przednią krawędzią (gx > 50)
    s += '</defs>';
    s += `<polygon points="${P([iso(-24, 50.4), iso(150, 50.4), iso(150, 160), iso(-24, 160)])}" fill="url(#nbg-fhl)"/>`;
    s += `<polygon points="${P([iso(50.4, -24), iso(160, -24), iso(160, 50.4), iso(50.4, 50.4)])}" fill="url(#nbg-fhr)"/>`;
    return s;
  }

  // ---------- pamięć (IndexedDB) i Workery: wspólny zestaw rdzenia (core/paint-kit.js) ----------
  const SRC_KIT = NB.kit.toString();
  const SRC_ROOM = room.toString();
  // Wersja pamięci: kod malarza, parametry akwareli i nazwy plików kompozytów (ze skrótem zawartości).
  const VER = (() => {
    const s = SRC_KIT + SRC_ROOM + JSON.stringify(JOBS.map((j) => [j.id, j.photo ? j.photo.file : j.paint]));
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return `r${(h >>> 0).toString(36)}.${s.length}`;
  })();
  const STORE = KISCore.imageCache({ db: 'kis-nature-naparstkowo', version: VER, wait: 700 });

  const mkCanvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  let local = null; // malarz na stronie (zapas), tworzony dopiero w razie potrzeby
  const localRoom = () => (local ||= room(NB.kit(mkCanvas)));

  let pending = 0;
  const setPending = (d) => {
    pending += d;
    window.NatureMountainsPending = pending;
  };
  // Skąd przyszedł każdy obraz (dla testów i w konsoli: NapBoard.roomStatus): 'idb' — z pamięci, 'file' — kompozyt
  // z pliku, 'paint' — akwarela (zapisana w pamięci), 'alt' — akwarela zastępcza przy braku pliku (bez zapisu),
  // 'none' — nic (obraz warstwy bez pliku albo błąd malarza); ms — od początku wczytania strony.
  const STATUS = (NB.roomStatus = {});
  const mark = (id, src) => {
    STATUS[id] = { src, ms: Math.round(performance.now()) };
  };
  const imagesOf = (id) => document.querySelectorAll(`image[data-nbg="${id}"]`);
  function show(id, url) {
    const els = imagesOf(id);
    if (!els.length) return false;
    for (const el of els) el.setAttribute('href', url);
    requestAnimationFrame(() => {
      for (const el of els) el.style.opacity = '1';
    });
    return true;
  }
  function done(id, blob, src) {
    const url = typeof blob === 'string' ? blob : URL.createObjectURL(blob);
    if (!show(id, url)) setTimeout(() => show(id, url), 800);
    mark(id, src);
    setPending(-1);
  }
  const fail = (id) => {
    mark(id, 'none');
    setPending(-1);
  };
  // Obrys obrazu w warstwie terenu, gdy kompozyt zastępuje akwarela o innym obrysie.
  function reframe(id, [x0, y0, x1, y1]) {
    for (const el of imagesOf(id)) {
      el.setAttribute('x', f1(x0));
      el.setAttribute('y', f1(y0));
      el.setAttribute('width', f1(x1 - x0));
      el.setAttribute('height', f1(y1 - y0));
    }
  }

  // Akwarela na stronie: jeden element na zadanie przeglądarki (bez długiej klatki), kodowanie webp w tle (toBlob).
  // keep = false: akwarela zastępcza (brak pliku kompozytu), nie do pamięci.
  function paintLocal(p, keep) {
    setTimeout(() => {
      let cv;
      try {
        cv = localRoom().paint(p, mkCanvas);
      } catch (e) {
        console.warn('[naparstkowo] tło pokoju', p.id, e);
        fail(p.id);
        return;
      }
      const src = keep ? 'paint' : 'alt';
      cv.toBlob((b) => {
        if (b) {
          if (keep) STORE.put(p.id, b);
          done(p.id, b, src);
        } else done(p.id, cv.toDataURL('image/png'), src);
      }, 'image/webp', 0.9);
    }, 0);
  }
  // Workery z OffscreenCanvas (gdy są): ten sam kod malarza, Blob webp z powrotem. Pulą (tworzenie, zegary, zwalnianie,
  // najwyżej 3 malowania naraz) zarządza KISCore.workerPool; Worker, który zawiódł albo milczy, oddaje swój element do
  // malowania na stronie.
  const POOL = KISCore.workerPool({
    src: `'use strict';const mk=(w,h)=>new OffscreenCanvas(w,h);const RM=(${SRC_ROOM})((${SRC_KIT})(mk));` +
      'self.onmessage=async(e)=>{const{id,p}=e.data;try{const cv=RM.paint(p,mk);const b=await cv.convertToBlob({type:"image/webp",quality:0.9});self.postMessage({id,b});}' +
      'catch(err){self.postMessage({id,err:String(err&&err.message||err)});}};',
    size: 3,
    dog: 25000,
    needs: ['OffscreenCanvas'],
  });
  function paintArt(p, keep) {
    POOL.run({
      msg: { id: p.id, p },
      ok(d) {
        if (d.b) {
          if (keep) STORE.put(p.id, d.b);
          done(p.id, d.b, keep ? 'paint' : 'alt');
        } else paintLocal(p, keep); // Worker nie dał rady: ten element na stronie
      },
      fail: () => paintLocal(p, keep),
    });
  }

  // Kompozyt z pliku: ten sam serwer, adres względem public/. Serwer podaje .webp jako application/octet-stream, więc
  // typ nadajemy sami; nagłówek RIFF…WEBP chroni pamięć przed czymś, co obrazem nie jest.
  const ROOT = (window.KISBoot && window.KISBoot.root) || document.baseURI;
  async function fetchWebp(file) {
    const r = await fetch(new URL(file, ROOT).href);
    if (!r.ok) {
      // treść odpowiedzi z błędem porzucamy od razu: żądanie się kończy, a połączenie wraca do puli
      if (r.body) r.body.cancel().catch(() => {});
      throw new Error(`HTTP ${r.status}`);
    }
    const b = await r.blob();
    const h = new Uint8Array(await b.slice(0, 12).arrayBuffer());
    const tag = (o) => String.fromCharCode(h[o], h[o + 1], h[o + 2], h[o + 3]);
    if (h.length < 12 || tag(0) !== 'RIFF' || tag(8) !== 'WEBP') throw new Error('to nie jest plik webp');
    return b.type === 'image/webp' ? b : b.slice(0, b.size, 'image/webp');
  }
  function load(j) {
    fetchWebp(j.photo.file).then(
      (b) => {
        STORE.put(j.id, b);
        done(j.id, b, 'file');
      },
      (e) => {
        console.warn(`[naparstkowo] tło pokoju: brak obrazu ${j.photo.file} (${(e && e.message) || e})${j.paint ? ', maluję akwarelę zastępczą' : ''}`);
        if (!j.paint) {
          fail(j.id);
          return;
        }
        try {
          reframe(j.id, localRoom().bounds(j.paint));
        } catch (e2) {
          /* zostaje obrys kompozytu */
        }
        paintArt(j.paint, false);
      },
    );
  }
  function start() {
    STORE.whenReady(() => {
      const todo = [];
      for (const j of JOBS) {
        const b = STORE.get(j.id);
        if (b) done(j.id, b, 'idb');
        else todo.push(j);
      }
      // pliki od razu (samo pobranie z tego serwera); akwarele do Workerów, najpierw bliskie (widać je najbardziej)
      for (const j of todo) if (j.photo) load(j);
      const art = todo.filter((j) => !j.photo).sort((p, q) => p.band - q.band);
      for (const j of art) {
        if (j.paint) paintArt(j.paint, true);
        else fail(j.id);
      }
    });
  }

  // ---------- tło do warstwy terenu ----------
  // Prostokąt obrazu kawałka w świecie [x, y, w, h]: z kompozytu albo z obrysu akwareli.
  function rectOf(p) {
    if (p.photo) return p.photo.rect;
    const [x0, y0, x1, y1] = localRoom().bounds(p.paint);
    return [x0, y0, x1 - x0, y1 - y0];
  }
  let started = false;
  function mountains({ iso }) {
    let s = '';
    for (const d of LAYERS) {
      try {
        s += d.svg(iso, RK) || '';
      } catch (e) {
        console.error(`[naparstkowo] tło pokoju: warstwa ${d.id}`, e);
      }
    }
    for (const p of ORDER) {
      let r;
      try {
        r = rectOf(p);
      } catch (e) {
        console.error(`[naparstkowo] tło pokoju: obrys ${p.id}`, e);
        continue;
      }
      s += `<image data-nbg="${p.id}" x="${f1(r[0])}" y="${f1(r[1])}" width="${f1(r[2])}" height="${f1(r[3])}" preserveAspectRatio="none" href="${RK.BLANK}" style="opacity:0;transition:opacity .6s ease-out"/>`;
    }
    s += farRim(iso);
    s += frontHaze(iso);
    if (!started) {
      started = true;
      setPending(JOBS.length);
      // po pierwszym obrazie mapy (klatka), potem wczytywanie
      requestAnimationFrame(() => setTimeout(start, 0));
    }
    return s;
  }

  L.mountains = mountains;
  // Dla narzędzi budowy (wzorce, dopasowanie, wypiek): parametry akwareli każdego kawałka (jak dawniej PIECES)
  // i obrys akwareli w świecie [x, y, w, h].
  NB.pieces = PIECES.map((p) => p.paint).filter(Boolean);
  NB.roomOutline = (id) => {
    const p = PIECES.find((q) => q.id === id);
    if (!p || !p.paint) return null;
    const [x0, y0, x1, y1] = localRoom().bounds(p.paint);
    return [x0, y0, x1 - x0, y1 - y0];
  };
})();
