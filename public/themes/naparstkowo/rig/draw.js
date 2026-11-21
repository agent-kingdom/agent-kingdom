'use strict';
// Naparstkowo: wspólny rysunek lalki skrzata (window.NpDraw). Używają go części (parts/*.js), klipy (rekwizyty), flaga,
// legenda i moduły miejsc. Same czyste funkcje i stałe, bez stanu; wczytuje się po core/art.js (Art.shade).
// Kształty pochodzą z dawnego rysunku art.js (sprite, kanon B) i są w układzie „stojącym”: stopy w (0,0), twarzą w +x,
// y w dół. NpDraw.toBone(d, joint) przenosi taki kształt do układu kości (staw w 0,0).
//   geometria   r2, xy, L, pinked, ell, mRot, mMove, mMul, mPt, pathT, tube, tubeOpen, bezAtY, splitBez
//   barwy       INK, SEP, SEP2, TEAM0, OV (nakładka n-sh), OLS (obrys z daleka), olP, olX (obrys wewnętrzny bliższej strony)
//   wygląd      look(seed, hero) → { skin, skinD, hair, hairD, style, face, freckles, cloth }; SKIN, HAIR, STYLES
//   kształty    HEAD, EAR, EARIN, BANGS, hairOf(style), HEAD_M, HAT_M, SMOCK, torsoD, apronD, SLEEVE, CUFF, FOREARM,
//               HAND, THIGH, SHIN, KNEE, SHOE, SOLE, BOW, STOCK, FELT, capeD(hero), capeFolds(hero)
//   rekwizyty   thimble(...) → { ol, fill }, button, btnFig, pinShaft, pencil, GLOW, pinFlag(team, teamD, hero),
//               parcel(), bigButton(r), spool(), mannequin(fab), scaleBeam(pans)
// Izolacja (spec §F): tylko na stronie Naparstkowa albo stylu na nim zbudowanym; gdzie indziej plik niczego nie definiuje,
// a reszta plików lalki (skeleton, parts, rig, klipy) bez NpDraw też kończy na pierwszej linii.
if (((h) => h.dataset.theme === 'naparstkowo' || (h.dataset.themeBase || '').split(/\s+/).includes('naparstkowo'))(document.documentElement)) window.NpDraw = (() => {
  const A = window.Art || {};
  const shade = A.shade || ((c) => c);
  const r2 = (v) => Math.round(v * 100) / 100;
  const xy = ([x, y]) => `${r2(x)},${r2(y)}`;
  const L = (pts) => pts.map(xy).join(' L');

  // Ząbkowany brzeg (nożyce zygzakowe): punkty od a do b co step, co drugi odsunięty o dep (znak: strona ząbków).
  function pinked(a, b, step = 1.5, dep = 0.75) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const n = Math.max(2, Math.round(len / step));
    const nx = -dy / len;
    const ny = dx / len;
    const out = [];
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const off = i % 2 ? dep : 0;
      out.push([a[0] + dx * t + nx * off, a[1] + dy * t + ny * off]);
    }
    return out;
  }
  // Wiele kółek i elips jedną ścieżką.
  const ell = (list) => list.map(([x, y, rx, ry = rx]) => `M${r2(x - rx)},${r2(y)}a${r2(rx)},${r2(ry)} 0 1,0 ${r2(2 * rx)},0a${r2(rx)},${r2(ry)} 0 1,0 ${r2(-2 * rx)},0`).join('');

  // Przekształcenie podobieństwa m = [a, b, c, d, e, f] (jak SVG matrix), bez odbić.
  const mRot = (deg, [cx, cy] = [0, 0]) => {
    const t = (deg * Math.PI) / 180;
    const c = Math.cos(t);
    const s = Math.sin(t);
    return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy];
  };
  const mMove = (dx, dy) => [1, 0, 0, 1, dx, dy];
  const mMul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const mPt = (m, [x, y]) => (m ? [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]] : [x, y]);
  // Ścieżka po przekształceniu m: komendy M L H V C S Q T A Z, wielkie i małe litery (H i V przechodzą w L).
  function pathT(d, m) {
    if (!m) return d;
    const sc = Math.hypot(m[0], m[1]);
    const rot = (Math.atan2(m[1], m[0]) * 180) / Math.PI;
    const P = (x, y) => xy(mPt(m, [x, y]));
    const V = (x, y) => `${r2(m[0] * x + m[2] * y)},${r2(m[1] * x + m[3] * y)}`;
    const tok = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) || [];
    const out = [];
    let i = 0;
    let cmd = '';
    let x = 0;
    let y = 0;
    let x0 = 0;
    let y0 = 0;
    const n = () => parseFloat(tok[i++]);
    while (i < tok.length) {
      if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
      const C = cmd.toUpperCase();
      const rel = cmd !== C;
      if (C === 'Z') {
        out.push('Z');
        x = x0;
        y = y0;
        continue;
      }
      if (C === 'M' || C === 'L' || C === 'T') {
        const a = n();
        const b = n();
        out.push((rel ? cmd : C) + (rel ? V(a, b) : P(a, b)));
        x = rel ? x + a : a;
        y = rel ? y + b : b;
        if (C === 'M') {
          x0 = x;
          y0 = y;
          cmd = rel ? 'l' : 'L';
        }
      } else if (C === 'H' || C === 'V') {
        const a = n();
        const nx = C === 'H' ? (rel ? x + a : a) : x;
        const ny = C === 'V' ? (rel ? y + a : a) : y;
        out.push(rel ? `l${V(nx - x, ny - y)}` : `L${P(nx, ny)}`);
        x = nx;
        y = ny;
      } else if (C === 'C' || C === 'S' || C === 'Q') {
        const k = C === 'C' ? 3 : 2;
        const pts = [];
        for (let j = 0; j < k; j++) pts.push([n(), n()]);
        out.push((rel ? cmd : C) + pts.map(([a, b]) => (rel ? V(a, b) : P(a, b))).join(' '));
        const [a, b] = pts[k - 1];
        x = rel ? x + a : a;
        y = rel ? y + b : b;
      } else if (C === 'A') {
        const [rx, ry, ar, fa, fs, a, b] = [n(), n(), n(), n(), n(), n(), n()];
        out.push(`${rel ? 'a' : 'A'}${r2(rx * sc)},${r2(ry * sc)} ${r2(ar + rot)} ${fa},${fs} ${rel ? V(a, b) : P(a, b)}`);
        x = rel ? x + a : a;
        y = rel ? y + b : b;
      } else i++;
    }
    return out.join(' ');
  }
  // Kształt z układu stojącego do układu kości ze stawem w punkcie joint (bez obrotu: kości w pozie stojącej zwisają).
  const toBone = (d, joint, m = null) => pathT(d, m ? mMul(mMove(-joint[0], -joint[1]), m) : mMove(-joint[0], -joint[1]));

  // Gładka kończyna: łamana środkowa, szerokości w punktach, krzywe Catmulla-Roma i zaokrąglone końce, jedna ścieżka.
  function tubeEdges(pts, ws) {
    const Lq = [];
    const Rq = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l;
      const ny = (b[0] - a[0]) / l;
      Lq.push([p[0] + (nx * ws[i]) / 2, p[1] + (ny * ws[i]) / 2]);
      Rq.push([p[0] - (nx * ws[i]) / 2, p[1] - (ny * ws[i]) / 2]);
    });
    return { Lq, Rq };
  }
  const curve = (q) => {
    let d = '';
    for (let i = 0; i < q.length - 1; i++) {
      const p0 = q[Math.max(0, i - 1)];
      const p1 = q[i];
      const p2 = q[i + 1];
      const p3 = q[Math.min(q.length - 1, i + 2)];
      d += ` C${xy([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${xy([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${xy(p2)}`;
    }
    return d;
  };
  // zaokrąglony koniec: krzywa do drugiego brzegu z punktem kontrolnym za końcem łamanej
  const cap = (p, q, w, b) => {
    const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
    return ` Q${xy([p[0] + ((p[0] - q[0]) / l) * w * 0.8, p[1] + ((p[1] - q[1]) / l) * w * 0.8])} ${xy(b)}`;
  };
  function tube(pts, ws) {
    const { Lq, Rq } = tubeEdges(pts, ws);
    const k = pts.length - 1;
    return `M${xy(Lq[0])}${curve(Lq)}${cap(pts[k], pts[k - 1], ws[k], Rq[k])}${curve(Rq.slice().reverse())}${cap(pts[0], pts[1], ws[0], Lq[0])} Z`;
  }
  // Ta sama kończyna jako otwarty kontur bez górnego końca: obrys wewnętrzny dziecka nie rysuje kreski na rodzicu
  // w stawie (łokieć, kolano). from — od którego punktu łamanej zaczynają się boki (domyślnie od drugiego).
  function tubeOpen(pts, ws) {
    const { Lq, Rq } = tubeEdges(pts, ws);
    const k = pts.length - 1;
    return `M${xy(Lq[0])}${curve(Lq)}${cap(pts[k], pts[k - 1], ws[k], Rq[k])}${curve(Rq.slice().reverse())}`;
  }

  // Krzywa Béziera trzeciego stopnia: punkt w t, podział w t (de Casteljau) i t dla danego y (brzeg monotoniczny w y).
  const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  function splitBez(P, t) {
    const [p0, p1, p2, p3] = P;
    const a = lerp2(p0, p1, t);
    const b = lerp2(p1, p2, t);
    const c = lerp2(p2, p3, t);
    const d = lerp2(a, b, t);
    const e = lerp2(b, c, t);
    const f = lerp2(d, e, t);
    return [[p0, a, d, f], [f, e, c, p3]];
  }
  function bezAtY(P, y) {
    const at = (t) => splitBez(P, t)[0][3][1];
    let lo = 0;
    let hi = 1;
    const up = at(1) > at(0);
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if ((at(m) < y) === up) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  }
  const bezD = (P, move = false) => `${move ? `M${xy(P[0])}` : ''} C${xy(P[1])} ${xy(P[2])} ${xy(P[3])}`;

  // ---------- barwy ----------
  const INK = '#4a3426'; // ciemna sepia: obrys części
  const SEP = '#6b4a33';
  const SEP2 = '#8a6a4f';
  const TEAM0 = '#7f549e';
  const OV = ' class="nsh" fill="url(#n-sh)"'; // nakładka: cień z lewej, światło z prawej (w odbiciu bliźniak -m)
  // Obrys z daleka: stała grubość na ekranie (2 px, widać zewnętrzny 1 px). W przebiegu „ol” leży pod wszystkimi
  // wypełnieniami, więc zostaje tylko kontur całej sylwetki.
  const OLS = ' fill="none" stroke="#33241a" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"';
  const olP = (d) => `<path d="${d}"${OLS}/>`;
  // Obrys wewnętrzny bliższej strony (ręka na fartuchu, noga na dalszej nodze) w przebiegu wypełnień; z bliska znika
  // razem z przebiegiem ol (rig.css, .np-near).
  const olX = (d) => `<path class="np-olx" d="${d}"${OLS}/>`;
  const okColor = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c.toLowerCase() : TEAM0);

  // ---------- wygląd z ziarna ----------
  const SKIN = ['#efc39d', '#e0a67b', '#c98c60', '#a56c46', '#7d4e31'];
  const HAIR = ['#2f221b', '#4b3022', '#73462a', '#b05c2c', '#c99752', '#5a3b2a'];
  // fryzury projektanta (8) i pomocnika (6); cztery ostatnie dołożone, żeby tłum nie był klonami (warkocz, kucyk,
  // rozczochrane, krótko ścięte)
  const STYLES = ['curls', 'bun', 'tuft', 'bob', 'braid', 'pony', 'wild', 'short'];
  const STYLES_H = ['tuft', 'curls', 'bob', 'short', 'wild', 'pony'];
  function look(seed = 0, hero = true) {
    const sv = seed >>> 0;
    const skin = SKIN[sv % SKIN.length];
    const hair = HAIR[(sv >>> 3) % HAIR.length];
    return {
      skin,
      skinD: shade(skin, -0.45),
      hair,
      hairD: shade(hair, -0.5),
      style: hero ? STYLES[(sv >>> 6) % STYLES.length] : STYLES_H[(sv >>> 6) % STYLES_H.length],
      // twarz 0..7 (rysy: parts/base.js FACES); piegi mają twarze 4 i 6
      face: (sv >>> 9) & 7,
      freckles: [4, 6].includes((sv >>> 9) & 7),
      // odcień lnu fartucha modest i kolor kamizelki rich 0..3 (parts/base.js CLOTH, parts/rich.js VEST_C)
      cloth: (sv >>> 12) & 3,
    };
  }

  // ---------- głowa (kanon B: ×0,92 i uniesiona o 0,48; naparstek przekrzywiony o −7°) ----------
  const HEAD_M = [0.92, 0, 0, 0.92, 0.096, -2.208];
  const HAT_M = mMul(HEAD_M, mRot(-7, [1, -30.6]));
  const HEAD = 'M1.2,-31.6 C4,-31.6 6.1,-29.8 6.15,-27.5 C6.18,-26.9 5.95,-26.5 6,-26 C6.1,-25.2 6.1,-24 5.1,-22.9 C4.2,-21.9 3,-21.5 1.8,-21.55 C0,-21.6 -1.8,-22.4 -2.9,-23.8 C-3.8,-25 -3.9,-27.2 -3.55,-28.5 C-2.9,-30.5 -1.2,-31.6 1.2,-31.6 Z';
  const EAR = 'M-3.2,-25.2 Q-5.6,-26.4 -8,-29.8 Q-5,-29.2 -2.8,-28.4 Z';
  const EARIN = 'M-3.6,-26.35 Q-5.2,-27.35 -6.6,-29 Q-5.05,-27.15 -3.6,-26.35 Z';
  function hairOf(style) {
    if (style === 'curls') {
      const pts = [];
      const n = 13;
      for (let i = 0; i <= n; i++) {
        const a = ((100 + ((338 - 100) * i) / n) * Math.PI) / 180;
        pts.push([0.2 + 6.9 * Math.cos(a), -27.3 + 6.5 * Math.sin(a)]);
      }
      let d = `M${xy(pts[0])}`;
      for (let i = 1; i < pts.length; i++) {
        const mx = (pts[i - 1][0] + pts[i][0]) / 2;
        const my = (pts[i - 1][1] + pts[i][1]) / 2;
        const l = Math.hypot(mx - 0.2, my + 27.3) || 1;
        d += ` Q${r2(mx + ((mx - 0.2) / l) * 1.4)},${r2(my + ((my + 27.3) / l) * 1.4)} ${xy(pts[i])}`;
      }
      return { mass: `${d} L4.8,-29.4 L1.6,-23 Z`, lines: 'M-5.6,-23.6 q1.1,-.6 .6,-1.8 M-6.6,-27.6 q1.2,-.2 1.1,-1.5 M-4.6,-31.2 q1.1,.2 1.5,-.9 M-3,-21.8 q.5,-1.1 1.6,-1 M5.7,-30.4 q.5,.9 1.4,.6' };
    }
    if (style === 'bun') {
      return {
        mass: 'M.4,-21.2 C-3.8,-21.2 -6.4,-23.6 -6.6,-27 C-6.8,-31 -3.2,-33.4 .9,-33.2 C4.3,-33.1 6.4,-31.6 6.9,-29.8 L4.8,-29.2 L1.6,-23.2 Z M-8.5,-31 a2.8,2.8 0 1,0 5.6,0 a2.8,2.8 0 1,0 -5.6,0 Z',
        lines: 'M-7.3,-32.4 q1.4,-.8 2.8,.1 M-7.5,-29.8 q1.5,.5 3,-.2 M-4.4,-24 C-5.3,-25.6 -5.4,-27.4 -4.8,-29',
        tie: 'M-3.7,-32.2 Q-2.8,-31 -3.5,-29.7',
      };
    }
    if (style === 'tuft') {
      return { mass: 'M.8,-21.6 C-2.8,-21.4 -5.4,-23.4 -6,-26 L-8.3,-25.6 L-6.4,-27.5 L-8.6,-29.2 L-6.3,-29.8 L-7.6,-32 L-4.8,-31.3 C-3.2,-33.1 -.2,-33.6 1.8,-33.4 C4.4,-33.2 6.2,-32 6.8,-30 L7.9,-29.3 L6.5,-28.6 L4.8,-29 L1.6,-23.2 Z', lines: 'M-4.6,-23.4 q-.8,-.8 -.9,-2 M-5.2,-28.2 q-.2,-.9 .4,-1.6 M-3.4,-31.2 q.8,-.6 1.9,-.6' };
    }
    if (style === 'braid') {
      // bob z warkoczem za uchem, do barku; koralowa gumka na końcu (tie)
      const plait = ell([[-5.5, -20.4, 1.35, 1.1], [-5.8, -18.5, 1.25, 1.05], [-6.05, -16.7, 1.1, 0.95]]);
      return {
        mass: `M1.4,-21 L-5.2,-21.2 Q-6.8,-21.4 -6.9,-23.4 C-7.2,-29.8 -3.6,-33.5 .9,-33.5 C4.2,-33.5 6.5,-32 7,-30 L6.6,-28.4 L4.8,-29 L1.6,-23.2 Z ${plait}`,
        lines: 'M-6.6,-21 q1.1,.5 2.2,-.1 M-6.8,-19.1 q1.1,.5 2.1,-.1 M-6.9,-17.3 q1,.45 1.9,-.1 M-4.8,-22.4 C-5.5,-25.2 -5.2,-28.6 -3.6,-31',
        tie: 'M-6.8,-15.5 Q-6,-15.1 -5.2,-15.6',
      };
    }
    if (style === 'pony') {
      // gładko zaczesane z kucykiem odstającym do tyłu
      return {
        mass: 'M.6,-21.4 C-3.4,-21.3 -6,-23.5 -6.4,-26.8 C-6.8,-31 -3.2,-33.5 .9,-33.3 C4.3,-33.2 6.4,-31.7 6.9,-29.8 L4.8,-29.2 L1.6,-23.2 Z'
          + ' M-5.8,-30.6 C-9,-31.6 -12,-29.4 -12.4,-25.6 C-12.6,-23.6 -11.6,-22 -10.6,-21.4 C-10.9,-23.4 -10.2,-26.2 -8.2,-27.6 C-7.4,-28.2 -6.4,-28.4 -5.6,-28.2 Z',
        lines: 'M-7,-29.6 C-9.4,-29.4 -10.9,-27.6 -11.2,-24.6 M-8,-28.4 C-9.6,-27.6 -10.3,-25.8 -10.4,-23.6 M-4.4,-23.6 C-5.2,-25.6 -5.2,-28 -4,-30.4',
        tie: 'M-6.6,-30.9 Q-6.1,-29.6 -6.5,-28.3',
      };
    }
    if (style === 'wild') {
      // rozczochrane: kosmyki sterczą na wszystkie strony
      const pts = [];
      const n = 15;
      for (let i = 0; i <= n; i++) {
        const a = ((96 + ((342 - 96) * i) / n) * Math.PI) / 180;
        const r = i % 2 ? 8.4 : 6.5;
        pts.push([0.3 + r * Math.cos(a), -27.2 + r * 0.95 * Math.sin(a)]);
      }
      return {
        mass: `M${L(pts)} L4.8,-29.4 L1.6,-23 Z`,
        lines: 'M-5.4,-23.2 l-1.2,-.9 M-6.4,-27 l-1.3,-.3 M-5.4,-30.6 l-1,-1 M-2.2,-32.6 l-.2,-1.3 M2.4,-33 l.6,-1.1 M5.6,-31.4 l1,-.6',
      };
    }
    if (style === 'short') {
      // krótko ścięte, przy samej czaszce; drobne kreski jak szczecina
      return {
        mass: 'M1.2,-21.8 C-2.2,-21.9 -4.4,-23.6 -4.6,-26.4 C-4.9,-30.3 -2.4,-32.5 1,-32.4 C3.9,-32.3 5.8,-31.2 6.3,-29.6 L4.8,-29.2 L1.6,-23.2 Z',
        lines: 'M-3.6,-24 l-.3,-.5 M-4,-26.2 l-.4,-.4 M-3.8,-28.4 l-.4,-.3 M-2.8,-30.4 l-.3,-.4 M-1,-31.6 l-.1,-.5 M1.2,-31.9 l.1,-.5 M3.2,-31.6 l.3,-.4',
      };
    }
    return { mass: 'M1.4,-21 L-5.6,-20.8 Q-7,-21 -7,-23.2 C-7.3,-29.8 -3.6,-33.5 .9,-33.5 C4.2,-33.5 6.5,-32 7,-30 L6.6,-28.4 L4.8,-29 L1.6,-23.2 Z', lines: 'M-5,-21.8 C-5.7,-24.8 -5.3,-28.6 -3.6,-31 M-3.2,-21.3 C-3.9,-23.6 -3.8,-26 -2.9,-27.8' };
  }
  const BANGS = {
    curls: 'M-1.2,-29.8 Q-.6,-27.7 .8,-28.6 Q1.8,-27.2 3,-28.5 Q4.1,-27.3 5.1,-28.6 Q6.2,-28 6.5,-29.6 L6.2,-31 L-1.2,-30.6 Z',
    bun: 'M-1.1,-30.4 Q.2,-27.7 3,-28.2 Q5,-28.5 6.4,-29.2 L6.2,-31 Z',
    tuft: 'M-1.1,-30.4 L-.3,-27.8 L.9,-29.1 L2,-27.5 L3.1,-28.9 L4.3,-27.6 L5.2,-28.9 L6.4,-28.5 L6.2,-31 Z',
    bob: 'M-1.1,-30.4 L-.9,-27.9 Q2.6,-27.4 6.2,-28.1 L6.3,-30.9 Z',
    braid: 'M-1.1,-30.4 Q1.5,-29.6 3.2,-27.9 Q4.6,-28.6 6.3,-28.4 L6.3,-30.9 Z',
    pony: 'M-1.1,-30.5 Q.6,-28.4 2.6,-29.2 Q4.4,-28.1 6.3,-29.1 L6.2,-31 Z',
    wild: 'M-1.1,-30.4 L-.6,-27.3 L.6,-28.9 L1.4,-26.9 L2.6,-28.7 L3.6,-27 L4.6,-28.6 L5.6,-27.6 L6.4,-28.9 L6.2,-31 Z',
    short: 'M-1.1,-30.6 Q2.6,-29.5 6.3,-30 L6.2,-31 Z',
  };

  // ---------- fartuch: napierśnik (tułów) i dół (fartuch) z jednej linii A ----------
  // Prawy brzeg od ramienia do rąbka, lewy od rąbka do ramienia (jak dawny SMOCK). Tułów kończy się pod paskiem
  // (y −14,0), dół fartucha zaczyna się pod paskiem (y −16,6), więc w każdej pozie zakładka chowa szew.
  const SMOCK = 'M-4.4,-23 C-1.6,-24.3 2.6,-24.3 5.2,-23 C5.9,-19.3 6.75,-14.4 7.35,-10.25 Q7.55,-9.5 6.55,-9.4 Q.4,-8.7 -5.85,-9.4 Q-6.95,-9.5 -6.75,-10.25 C-5.95,-14.4 -5.2,-19.3 -4.4,-23 Z';
  const EDGE_R = [[5.2, -23], [5.9, -19.3], [6.75, -14.4], [7.35, -10.25]];
  const EDGE_L = [[-6.75, -10.25], [-5.95, -14.4], [-5.2, -19.3], [-4.4, -23]];
  const TORSO_LOW = -14.0;
  const APRON_TOP = -16.6;
  const torsoD = (() => {
    const r = splitBez(EDGE_R, bezAtY(EDGE_R, TORSO_LOW))[0];
    const l = splitBez(EDGE_L, bezAtY(EDGE_L, TORSO_LOW))[1];
    return `M-4.4,-23 C-1.6,-24.3 2.6,-24.3 5.2,-23${bezD(r)} L${xy(l[0])}${bezD(l)} Z`;
  })();
  const apronD = (() => {
    const r = splitBez(EDGE_R, bezAtY(EDGE_R, APRON_TOP))[1];
    const l = splitBez(EDGE_L, bezAtY(EDGE_L, APRON_TOP))[0];
    return `M${xy(r[0])}${bezD(r)} Q7.55,-9.5 6.55,-9.4 Q.4,-8.7 -5.85,-9.4 Q-6.95,-9.5 -6.75,-10.25${bezD(l)} Z`;
  })();

  // ---------- kończyny (w układzie kości: staw w 0,0, kość zwisa w +y) ----------
  const SLEEVE = tube([[0, 0.25], [0.05, 1.6], [-0.05, 3.5], [0, 4.75]], [3.2, 3.45, 3.25, 3.05]);
  const SLEEVE_PTS = [[[0, 0.25], [0.05, 1.6], [-0.05, 3.5], [0, 4.75]], [3.2, 3.45, 3.25, 3.05]];
  const CUFF = 'M-1.7,4.12 Q0,3.82 1.8,4.08 L1.9,5.36 Q0,5.76 -1.74,5.42 Z';
  const FA_PTS = [[[0, 0.1], [0.1, 1.95], [0, 3.85]], [2.05, 1.85, 1.55]];
  const FOREARM = tube(...FA_PTS);
  const FOREARM_OL = tubeOpen([[0.06, 1.2], [0.1, 1.95], [0, 3.85]], [1.95, 1.85, 1.55]);
  const HAND = pathT('M-.78,8.62 C-1.2,9.05 -1.22,10.45 -.86,10.95 C-.5,11.4 .58,11.4 .88,10.9 C1.12,10.45 1.06,9.2 .74,8.62 Z M.52,8.95 C1.25,8.98 1.58,9.62 1.43,10.28 C1.33,10.62 .96,10.68 .74,10.42 Z', mMove(-0.04, -8.75));
  const THIGH_PTS = [[[0, -0.6], [0.05, 2.6], [0.22, 5.4]], [3, 2.85, 2.4]];
  const THIGH = tube(...THIGH_PTS);
  const SHIN_PTS = [[[0, 0], [-0.34, 1.6], [-0.2, 4.05]], [2.4, 2.75, 1.7]];
  const SHIN = tube(...SHIN_PTS);
  const SHIN_OL = tubeOpen([[-0.2, 0.9], [-0.34, 1.6], [-0.2, 4.05]], [2.6, 2.75, 1.7]);
  const KNEE = pathT('M1.1,4.95 Q1.45,5.45 1.12,6 Q1.28,5.45 1.1,4.95 Z', mMove(-0.22, -5.4));
  const SHOE = 'M-1.05,-1.25 Q-1.2,-.25 -1.72,.5 Q-2.05,1.05 -1.5,1.55 L3.4,1.55 Q4.6,1.5 4.55,.72 Q4.45,.08 3.2,-.32 Q1.9,-.62 1.15,-1.25 Q.05,-1.55 -1.05,-1.25 Z';
  const SOLE = 'M-1.82,.92 Q-2.02,1.5 -1.5,1.55 L3.4,1.55 Q4.6,1.5 4.55,.72 Q4.15,1.1 3.35,1.12 L-1.6,1.06 Z';
  const BOW = 'M1.5,-.85 L.38,-1.5 L.3,-.3 Z M1.5,-.85 L2.68,-1.38 L2.74,-.14 Z M1.14,-.86 a.37,.37 0 1,0 .74,0 a.37,.37 0 1,0 -.74,0 Z';
  const STOCK = ['#4b3b4e', '#3d3041']; // bliższa, dalsza
  const FELT = ['#9b8770', '#83705c'];

  // ---------- peleryna (w układzie stojącym; część przenosi ją do zaczepu) ----------
  const CAPE_AT = [0.7, -23.5]; // zaczep peleryny: środek linii barków, z tyłu
  function capeD(hero) {
    const hemX = hero ? -13.2 : -10.4;
    const hemY = hero ? -3.6 : -7.2;
    const rwX = hero ? 11.2 : 9.6;
    const rwY = hero ? -9.4 : -12.2;
    return `M1.4,-24 C-1.2,-25 -4,-24.6 -5,-23.2 C${hero ? '-8.6,-19.8 -11.6,-12.4' : '-7.8,-20.2 -9.8,-14.2'} ${hemX},${hemY} L${L(pinked([hemX, hemY], [-2, hemY - 1.6], 1.9, 1.1))} C-1.6,-11.6 -.6,-18.2 1.4,-24 Z`
      + ` M3,-24 C6.6,-23.6 ${hero ? '9,-19' : '8,-19.6'} ${rwX},${rwY} L${L(pinked([rwX, rwY], [5.8, rwY - 0.6], 1.7, -0.95))} C5.9,-15.8 5.1,-20.1 3,-24 Z`;
  }
  function capeFolds(hero) {
    const hemX = hero ? -13.2 : -10.4;
    const hemY = hero ? -3.6 : -7.2;
    const rwX = hero ? 11.2 : 9.6;
    const rwY = hero ? -9.4 : -12.2;
    return (hero ? 'M-7.4,-17.2 C-8.8,-12.8 -9.6,-8.6 -10,-4.9 M-4.6,-19 C-5.4,-14.4 -5.8,-10 -5.8,-5.6 M6.6,-20.4 C8,-17.2 8.9,-14.6 9.6,-11.2' : 'M-6.6,-18 C-7.6,-15 -8.2,-12 -8.5,-8.8 M-4.4,-19 C-5,-15.6 -5.2,-12.4 -5.2,-9.4 M6,-20.6 C7.1,-18.4 7.9,-16.2 8.4,-13.6')
      + ` M${xy([hemX + 0.75, hemY - 0.9])} L${xy([-2.5, hemY - 2.25])} M${xy([rwX - 0.65, rwY - 0.75])} L${xy([6.3, rwY - 1.2])}`;
  }

  // ---------- naparstek ----------
  // Mosiężny kubek zwężony ku górze, radełkowanie w szachownicę, rant z rowkiem, jasny czubek. Zwraca { ol, fill }:
  // ol — kontur do przebiegu obrysów, fill — rysunek. m — przekształcenie całości, pits — dodatkowe otworki,
  // hi — dodatkowe jasne plamki, o — { body: 'url(#n-br)' | barwa, rim, stroke, pit, knurl: false } (statusy).
  function thimble(cx, rimY, w, h, m = null, pits = [], hi = [], o = {}) {
    const T = (d) => pathT(d, m);
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const t0 = cx - w * 0.37;
    const t1 = cx + w * 0.37;
    const top = rimY - h;
    const bul = 1.3;
    const side = `M${r2(x0)},${r2(rimY)} C${r2(x0 + 0.2)},${r2(rimY - h * 0.45)} ${r2(t0 - 0.3)},${r2(top + h * 0.22)} ${r2(t0)},${r2(top + 0.7)} Q${r2(cx)},${r2(top - 0.9)} ${r2(t1)},${r2(top + 0.7)} C${r2(t1 + 0.3)},${r2(top + h * 0.22)} ${r2(x1 - 0.2)},${r2(rimY - h * 0.45)}`;
    const ol = T(`${side} ${r2(x1)},${r2(rimY + 0.6)} Q${r2(cx)},${r2(rimY + bul + 0.75)} ${r2(x0)},${r2(rimY + 0.6)} Z`);
    const stroke = o.stroke || '#3a260e';
    let s = `<path class="${o.cls ?? 'nbr'}" d="${T(`${side} ${r2(x1)},${r2(rimY)} Q${r2(cx)},${r2(rimY + bul)} ${r2(x0)},${r2(rimY)} Z`)}" fill="${o.body || 'url(#n-br)'}" stroke="${stroke}" stroke-width="1.1" stroke-linejoin="round" paint-order="stroke"/>`;
    const dim = [];
    if (o.knurl !== false) {
      for (let j = 0; j < 9; j++) {
        const hj = 1.5 + j * 0.86;
        if (hj > h - 0.85) break;
        const Rj = (w / 2) * (1 - 0.26 * (hj / h)) - 0.5;
        const bj = bul * (1 - 0.3 * (hj / h));
        for (let k = -6; k <= 6; k++) {
          const phi = ((k + (j % 2 ? 0.5 : 0)) * 16.5 * Math.PI) / 180;
          if (Math.abs(phi) > 1.33) continue;
          const c = Math.cos(phi);
          dim.push([cx + Rj * Math.sin(phi), rimY - hj + bj * c * 0.85, 0.25 * (0.4 + 0.6 * c), 0.22 * (0.55 + 0.45 * c)]);
        }
      }
      for (const dx of [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6]) dim.push([cx + dx * w * 0.6, top + 0.32 + Math.abs(dx) * 0.28, 0.2, 0.12]);
    }
    const gr = [];
    for (let k = 0; k <= 12; k++) {
      const phi = -1.42 + (2.84 * k) / 12;
      gr.push([cx + ((w / 2) * (1 - 0.26 * (1.05 / h)) - 0.15) * Math.sin(phi), rimY - 1.05 + bul * 0.97 * Math.cos(phi) * 0.85]);
    }
    const groove = `M${L(gr)} L${L(gr.slice().reverse().map(([gx, gy]) => [gx, gy + 0.16]))} Z`;
    s += `<path d="${T(ell(dim.concat(pits)) + groove)}" fill="${o.pit || '#4a3010'}" fill-opacity=".75"/>`;
    s += `<path class="${o.rimCls ?? 'nrim'}" d="${T(`M${r2(x0 - 0.3)},${r2(rimY - 0.35)} Q${r2(cx)},${r2(rimY + bul - 0.35)} ${r2(x1 + 0.3)},${r2(rimY - 0.35)} L${r2(x1 + 0.3)},${r2(rimY + 0.6)} Q${r2(cx)},${r2(rimY + bul + 0.75)} ${r2(x0 - 0.3)},${r2(rimY + 0.6)} Z`)}" fill="${o.rim || 'url(#n-rim)'}" stroke="${stroke}" stroke-width=".45" stroke-linejoin="round"/>`;
    // Blask: owal na denku jest symetryczny, a punktowe blaski hi leżą po stronie światła (prawej). W postaci odbitej
    // (data-face −1) figure.css pokazuje bliźniaka nhi-m z blaskami odbitymi wokół osi naparstka, więc światło na
    // naparstku pada z tej samej strony co na pelerynie (gradient n-sh / n-sh-m).
    s += `<path d="${T(ell([[cx, top + 0.05, w * 0.24, 0.45]]))}" fill="#fff3cc" fill-opacity=".85"/>`;
    if (hi.length) {
      s += `<path class="nhi" d="${T(ell(hi))}" fill="#fff3cc" fill-opacity=".85"/>`
        + `<path class="nhi-m" d="${T(ell(hi.map(([x, y, rx, ry]) => [2 * cx - x, y, rx, ry])))}" fill="#fff3cc" fill-opacity=".85"/>`;
    }
    return { ol, fill: s };
  }

  // ---------- drobiazgi ----------
  const button = (cx, cy, r, rim = SEP2) => {
    const pos = `cx="${r2(cx)}" cy="${r2(cy)}"`;
    const h = r * 0.2;
    const k = r * 0.11;
    return `<circle ${pos} r="${r2(r * 0.88)}" fill="#f6eddc" stroke="${rim}" stroke-width="${r2(r * 0.16)}" stroke-opacity=".7"/><circle ${pos} r="${r2(r * 0.88)}"${OV}/>`
      + `<circle ${pos} r="${r2(r * 0.46)}" fill="#e3d5bb"/><path d="${ell([[cx - h, cy - h, k], [cx + h, cy - h, k], [cx - h, cy + h, k], [cx + h, cy + h, k]])}" fill="${SEP}" fill-opacity=".6"/>`;
  };
  const btnFig = (cx, cy, r, rim) => {
    const h = r * 0.2;
    const k = r * 0.11;
    return `<circle class="nbt" cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r * 0.88)}" fill="url(#n-bt)" stroke="${rim}" stroke-width="${r2(r * 0.16)}" stroke-opacity=".7"/>`
      + `<path d="${ell([[cx - h, cy - h, k], [cx + h, cy - h, k], [cx - h, cy + h, k], [cx + h, cy + h, k]])}" fill="${SEP}" fill-opacity=".6"/>`;
  };
  // stalowa szpilka jako smukły walec od (x, y0) do (x, y1), szerokość w; u dołu (y0) zaostrzona
  const pinShaft = (x, y0, y1, w) => `<path class="nst" d="M${r2(x)},${r2(y0)} L${r2(x + w / 2)},${r2(y0 - 2)} L${r2(x + w / 2)},${r2(y1)} L${r2(x - w / 2)},${r2(y1)} L${r2(x - w / 2)},${r2(y0 - 2)} Z" fill="url(#n-st)"/>`;
  // świecący grot narzędzia (widać go tylko przy pracy, figure.css .nglow)
  const GLOW = (x, y, r = 3) => `<circle class="nglow" cx="${r2(x)}" cy="${r2(y)}" r="${r}" fill="url(#n-spark)"/>`;
  const rect = (x, y, w, h) => `M${r2(x)},${r2(y)} h${r2(w)} v${r2(h)} h${r2(-w)} Z`;
  // Ołówek wzdłuż osi y: grafit w y0, koniec ze skuwką i gumką za y1 (ends); m — przekształcenie.
  function pencil(y0, y1, w = 2, tip = '#f48270', m = null, ends = true) {
    const s = Math.sign(y1 - y0);
    const h = w / 2;
    const c0 = y0 + s * w * 2.1;
    const g0 = y0 + s * w * 0.6;
    const f0 = s > 0 ? y1 : y1 - 1.5;
    const e0 = s > 0 ? y1 + 1.5 : y1 - 3;
    const T = (d) => pathT(d, m);
    let o = `<path class="npn" d="${T(`M${-h},${r2(y1)} L${-h},${r2(c0)} L${h},${r2(c0)} L${h},${r2(y1)} Z`)}" fill="url(#n-pn)" stroke="#7a5426" stroke-width=".34"/>`
      + `<path d="${T(`M${-h},${r2(c0)} L${r2(-h * 0.3)},${r2(g0)} L${r2(h * 0.3)},${r2(g0)} L${h},${r2(c0)} Z`)}" fill="#efd6ab" stroke="#7a5426" stroke-width=".28" stroke-linejoin="round"/>`
      + `<path d="${T(`M${r2(-h * 0.3)},${r2(g0)} L0,${r2(y0)} L${r2(h * 0.3)},${r2(g0)} Z`)}" fill="${tip}"/>`;
    if (ends) o += `<path d="${T(rect(-h - 0.1, f0, w + 0.2, 1.5))}" fill="#c99a45" stroke="#7a5420" stroke-width=".24"/><path d="${T(rect(-h, e0, w, 1.5))}" fill="#e9a79e" stroke="#a5605a" stroke-width=".24"/>`;
    return o;
  }

  // Flaga-szpilka z dawnego rysunku (projektant: prostokątna próbka z fastrygą i guzikiem, koralowa główka; pomocnik:
  // trójkątny proporczyk, mosiężna główka). Szpilka od y −12,4 w górę, jak na plecach dawnej postaci.
  function pinFlag(team, teamD, hero) {
    if (hero) {
      const W = 12.6;
      const H = 10.6;
      const X = -1.2;
      const cloth = `M${X},0 L${r2(X + W)},0 L${L(pinked([X + W, 0], [X + W, H], 1.4, -0.8))} L${L(pinked([X + W, H], [X, H], 1.4, -0.8))} Z`;
      return `<g class="std">${pinShaft(-3.4, -12.4, -56.9, 1.05)}`
        + `<g transform="translate(-3.4,-55.2)"><g class="cloth">${olP(cloth)}<path d="${cloth}" fill="${team}" stroke="${teamD}" stroke-width="1" stroke-linejoin="round" paint-order="stroke"/><path d="${cloth}" fill="url(#n-fd)"/>`
        + `<rect x="1.3" y="1.3" width="${r2(X + W - 3.1)}" height="${r2(H - 3.1)}" fill="none" stroke="#f8eedb" stroke-width=".45" stroke-dasharray="1.1 .8" stroke-opacity=".9"/>`
        + '<path class="nst" d="M-.45,1.9 L.45,1.9 L.45,7.4 L-.45,7.4 Z" fill="url(#n-st)" stroke="#4f4b45" stroke-width=".22"/>'
        + `${btnFig(X + W * 0.7, H * 0.62, 1.35, teamD)}</g></g>`
        + '<circle class="npin" cx="-3.4" cy="-58" r="2.05" fill="url(#n-pin)" stroke="#8c3f31" stroke-width=".4"/></g>';
    }
    const X = -1;
    const tri = `M${X},0 L${L(pinked([X, 0], [X + 12.4, 3.9], 1.4, -0.7))} L${L(pinked([X + 12.4, 3.9], [X, 7.8], 1.4, -0.7))} Z`;
    return `<g class="std">${pinShaft(-3, -12.4, -45.5, 0.95)}`
      + `<g transform="translate(-3,-44.2)"><g class="cloth">${olP(tri)}<path d="${tri}" fill="${team}" stroke="${teamD}" stroke-width=".9" stroke-linejoin="round" paint-order="stroke"/><path d="${tri}" fill="url(#n-fd)"/><path d="M1.5,1.75 L8.4,3.9 L1.5,6.05" fill="none" stroke="#f8eedb" stroke-width=".38" stroke-dasharray="1 .75" stroke-opacity=".85"/>`
      + '<path class="nst" d="M-.42,1.5 L.42,1.5 L.42,6.3 L-.42,6.3 Z" fill="url(#n-st)" stroke="#4f4b45" stroke-width=".2"/></g></g>'
      + '<circle class="npinb" cx="-3" cy="-46.2" r="1.6" fill="url(#n-pinb)" stroke="#6b4a1e" stroke-width=".32"/></g>';
  }

  // ---------- rekwizyty wspólne (klipy, legenda, miejsca) ----------
  // Paczka z papieru pakowego 8×7 u, środek w (0,0): sznurek na krzyż, kokardka, kremowa metka, koralowa pieczęć.
  function parcel() {
    const box = rect(-4, -3.5, 8, 7);
    return `${olP(box)}<path d="${box}" fill="#b98a52" stroke="#3f2a17" stroke-width=".62" stroke-linejoin="round"/><path d="${box}"${OV}/>`
      // ciemniejszy papier pakowy i ciemny brzeg: paczka odcina się od lnianego fartucha, gdy leży przy kolanach
      + `<path d="M-4,2.4 H4 V3.5 H-4 Z" fill="#8e6538" fill-opacity=".55"/>`
      + '<path d="M.3,-3.5 V3.5 M-4,.1 H4 M-.5,-3.5 Q.3,-5.3 1.1,-3.5 M.3,-3.5 Q1.6,-4.9 2.1,-3.6" fill="none" stroke="#f1e4c4" stroke-width=".66" stroke-linecap="round"/>'
      + `<circle cx=".3" cy=".1" r="1.05" fill="#e8705a" stroke="#9c4a39" stroke-width=".28"/><path d="${rect(1.6, -2.6, 2.1, 1.5)}" fill="#f6eedb" stroke="#8a6a4f" stroke-width=".22"/>`;
  }
  // Wielki drewniany guzik z czterema dziurkami, środek w (0,0), promień r (toczony obok nosiciela, ważony na szalce).
  function bigButton(r = 4.7) {
    const h = r * 0.21;
    const k = r * 0.13;
    return `${olP(ell([[0, 0, r]]))}<circle r="${r2(r)}" fill="#94613d" stroke="#4a2f1c" stroke-width=".5"/><circle r="${r2(r)}"${OV}/>`
      + `<circle r="${r2(r * 0.74)}" fill="none" stroke="#b98257" stroke-width="${r2(r * 0.14)}"/>`
      + `<path d="${ell([[-h, -h, k], [h, -h, k], [-h, h, k], [h, h, k]])}" fill="#3e2716"/>`;
  }
  // Szpulka nici (poduszka w Drzemkowni, ładunek): leży na boku, środek w (0,0), długość 9, kołnierze r 3,8.
  function spool(color = '#c3549d') {
    return `<path d="M-4.5,-3.8 H4.5 V3.8 H-4.5 Z" fill="#d8b98e" stroke="#7a5a36" stroke-width=".4"/>`
      + `<path d="M-3.6,-2.9 H3.6 V2.9 H-3.6 Z" fill="${color}" stroke="${shade(color, -0.4)}" stroke-width=".35"/>`
      + `<path d="M-3.6,-1.9 H3.6 M-3.6,-.6 H3.6 M-3.6,.7 H3.6 M-3.6,2 H3.6" stroke="${shade(color, 0.25)}" stroke-width=".3" stroke-opacity=".7"/>`
      + '<ellipse cx="-4.5" cy="0" rx="1.1" ry="3.8" fill="#e6cda5" stroke="#7a5a36" stroke-width=".4"/><ellipse cx="4.5" cy="0" rx="1.1" ry="3.8" fill="#e6cda5" stroke="#7a5a36" stroke-width=".4"/>'
      + '<ellipse cx="4.5" cy="0" rx=".4" ry="1.1" fill="#7a5a36"/>';
  }
  // Manekin krawiecki jak w places/drill.js (px mapy, stopa w 0,0; miejsce rysuje go w skali 1,35): trójnóg z orzecha,
  // lniany korpus, mosiężna nasadka, przewieszona próbka tkaniny fab i kilka szpilek. Bez gradientu kitu miejsca
  // (n-cy postaci), więc działa też w podglądzie lalki.
  function mannequin(fab = '#d9a9a0') {
    let b = '<ellipse cx="-2" cy="1" rx="11" ry="3.6" fill="rgba(70,50,80,.28)"/>';
    b += '<path d="M0,-12 L-7,1 M0,-12 L7,1.5 M0,-12 L1,3" stroke="#5a3a24" stroke-width="1.5" stroke-linecap="round"/>';
    b += '<path d="M0,-12 V-19" stroke="#c99a45" stroke-width="1.8"/>';
    const torso = 'M-7,-19 C-9,-24 -10,-30 -8,-35 C-7,-38 -9,-40 -6,-42 L6,-42 C9,-40 7,-38 8,-35 C10,-30 9,-24 7,-19 C3,-17 -3,-17 -7,-19 Z';
    b += `<path d="${torso}" fill="#e9ddc6"/><path class="ncy" d="${torso}" fill="url(#n-cy)" fill-opacity=".55"/>`;
    b += '<path d="M-6,-42 C-5,-45 5,-45 6,-42" fill="#c99a45" stroke="#8a6125" stroke-width=".5"/><rect x="-1.2" y="-48" width="2.4" height="4" fill="#c99a45"/><circle cy="-48.5" r="1.8" fill="#f0cd86" stroke="#8a6125" stroke-width=".4"/>';
    b += `<path d="M1,-41 C5,-40 8,-37 8.5,-33 L8,-22 L6.5,-23.5 L5,-22 L3.5,-23.5 L2,-22 L0.5,-23.5 L-1,-22 C-1.5,-28 -0.5,-36 1,-41 Z" fill="${fab}" stroke="${shade(fab, -0.4)}" stroke-width=".55"/>`;
    b += `<path d="${torso}" fill="none" stroke="#4a3426" stroke-width="1"/>`;
    b += '<path d="M-4,-34 l-1.5,-2.5 M-2,-28 l-1.5,-2.2 M3,-36 l1,-2.6" stroke="#6f6b63" stroke-width=".5"/><circle cx="-5.5" cy="-36.5" r=".9" fill="#f48270"/><circle cx="-3.5" cy="-30.2" r=".9" fill="#7f549e"/><circle cx="4" cy="-38.6" r=".9" fill="#f48270"/>';
    return b;
  }
  // v5: malowany manekin (img/nsb-drill-form-<a|b|c>.webp, gpt-image-2): jeden obraz rastrowy zamiast ścieżek, cień jak w wektorze.
  // Pudełko w px mapy przy skali 1 (stopa w 0,0, gałka na −50,5); litera wg barwy próbki albo roli form-<a|b|c>.
  let FROOT = '';
  try { FROOT = new URL('../../../', document.currentScript.src).href; } catch (e) { /* bez DOM */ }
  const FORM_IMG = { a: [-7.02, 19.08], b: [-6.62, 18.55], c: [-6.72, 18.02] };
  const FORM_FAB = { '#d9a9a0': 'a', '#a9b496': 'b', '#8c7a9a': 'c' };
  function mannequinImg(fab = 'a', cls = '') {
    const l = FORM_IMG[fab] ? fab : FORM_FAB[String(fab).toLowerCase()] || String(fab).replace('form-', '');
    if (!FROOT || !FORM_IMG[l]) return '';
    const [x, w] = FORM_IMG[l];
    return `<image${cls ? ` class="${cls}"` : ''} href="${FROOT}themes/naparstkowo/img/nsb-drill-form-${l}.webp" x="${x}" y="-50.5" width="${w}" height="53" preserveAspectRatio="none"/>`;
  }
  const FORM_SHADOW = '<ellipse cx="-2" cy="1" rx="11" ry="3.6" fill="rgba(70,50,80,.28)"/>';
  // Belka wagi z szalkami jak w places/treasury.js (px mapy, oś w 0,0): mosiężna belka 24 px, szalki na sznurkach.
  // pans: [lewa, prawa] — zawartość szalek (np. bigButton) rysowana na ich dnie.
  function scaleBeam(pans = ['', '']) {
    const pan = (x, extra) => `<path d="M${x},0 L${x - 3.4},9 M${x},0 L${x + 3.4},9" stroke="#8a6125" stroke-width=".4"/>`
      + `<path d="M${x - 4.6},9 Q${x},12.4 ${x + 4.6},9 Z" fill="#d6ad5c" stroke="#7a5420" stroke-width=".5"/>`
      + (extra ? `<g transform="translate(${x},8.6)">${extra}</g>` : '');
    return `<path d="M-12,0 H12" stroke="#8a6125" stroke-width="1.8" stroke-linecap="round"/><circle r="1.8" fill="#e4bd72" stroke="#7a5420" stroke-width=".5"/>${pan(-11, pans[0])}${pan(11, pans[1])}`;
  }

  return {
    shade, r2, xy, L, pinked, ell, mRot, mMove, mMul, mPt, pathT, toBone, tube, tubeOpen, splitBez, bezAtY, rect,
    INK, SEP, SEP2, TEAM0, OV, OLS, olP, olX, okColor,
    SKIN, HAIR, STYLES, STYLES_H, look,
    HEAD_M, HAT_M, HEAD, EAR, EARIN, BANGS, hairOf,
    SMOCK, torsoD, apronD, TORSO_LOW, APRON_TOP,
    SLEEVE, SLEEVE_PTS, CUFF, FOREARM, FOREARM_OL, HAND, THIGH, THIGH_PTS, SHIN, SHIN_OL, SHIN_PTS, KNEE, SHOE, SOLE, BOW, STOCK, FELT,
    CAPE_AT, capeD, capeFolds,
    thimble, button, btnFig, pinShaft, GLOW, pencil, pinFlag, parcel, bigButton, spool, mannequin, mannequinImg, FORM_SHADOW, scaleBeam,
  };
})();
