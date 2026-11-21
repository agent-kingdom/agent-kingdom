'use strict';
// Naparstkowo: faktury planszy — podłoga słonecznego pokoju projektantki widziana z góry, malowana jak akwarela
// na ciepłym papierze: dąb bielony w deskach (łąka), plamy słońca na tych samych deskach (sucha trawa), trawertyn
// w dużych płytach (bruk i agora), pokład z teku (nabrzeże), mata jutowa (ubita ziemia), kremowe szkliwo brzegu misy
// (piasek i mokry piasek), chodnik w pasy i dywan w kratkę (pola), seledynowa woda w misie.
// 1 px faktury = 1 px świata, pole mapy to romb 64×32; wzór zaczyna się w punkcie (0,0) świata, a wymiary 512×256 są
// wielokrotnością 64×32, więc deski, płyty i pasy dywanów trafiają w siatkę mapy. Faktura 512×256 zawija się bez szwów:
// w polach mapy jej okresy to (8, −8) i (8, 8), więc rysunek liczymy w „kanonicznym” prostokącie pól 16×8
// (canon), a szum — okresowo w pikselach faktury.
// Generatory to czysta arytmetyka na tablicach (bez DOM), więc ten sam kod działa w Workerze; pamięć, Workery
// i IndexedDB ('kis-textures-naparstkowo') daje rdzeń: core/textures-kit.js. Kontrakt: themes/CONTRACT.md (6.1),
// wygląd: art bible Naparstkowa (rozdz. 4.1).
(() => {
  // Fabryka generatorów: każdy zwraca { w, h, data } (RGBA, Uint8ClampedArray). Nie używa DOM ani window.
  function factory() {
    const W = 512;
    const H = 256;
    const PX = 28.62; // pikseli ekranu na jedno pole w poprzek linii stałego gx albo gy (64 / √5)
    function rng(seed) {
      let s = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x3c6ef372) >>> 0;
      return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sstep = (a, b, v) => {
      const t = clamp01((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const TAU = Math.PI * 2;

    // ---------- szum okresowy w pikselach faktury ----------
    // Siatka nx × ny wartości losowych, interpolacja gładka; okres = cała faktura (nx, ny dzielą 512 i 256 dowolnie,
    // bo próbkujemy w jednostkach siatki u = x / W · nx).
    function grid(R, nx, ny) {
      const g = new Float32Array(nx * ny);
      for (let i = 0; i < g.length; i++) g[i] = R();
      return { g, nx, ny };
    }
    function sample(G, x, y) {
      const u = (x / W) * G.nx;
      const v = (y / H) * G.ny;
      let i = Math.floor(u);
      let j = Math.floor(v);
      const fu = u - i;
      const fv = v - j;
      const su = fu * fu * (3 - 2 * fu);
      const sv = fv * fv * (3 - 2 * fv);
      i = ((i % G.nx) + G.nx) % G.nx;
      j = ((j % G.ny) + G.ny) % G.ny;
      const i1 = i + 1 === G.nx ? 0 : i + 1;
      const j1 = j + 1 === G.ny ? 0 : j + 1;
      const a = G.g[j * G.nx + i];
      const b = G.g[j * G.nx + i1];
      const c = G.g[j1 * G.nx + i];
      const d = G.g[j1 * G.nx + i1];
      return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
    }
    // Pole szumu W×H (kilka oktaw, średnio 0.5, mniej więcej 0..1).
    function field(R, nx, ny, oct = 3, gain = 0.5) {
      const grids = [];
      for (let k = 0; k < oct; k++) grids.push(grid(R, nx << k, ny << k));
      const out = new Float32Array(W * H);
      let norm = 0;
      for (let k = 0, a = 1; k < oct; k++, a *= gain) norm += a;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          let v = 0;
          let a = 1;
          for (let k = 0; k < oct; k++, a *= gain) v += sample(grids[k], x + 0.5, y + 0.5) * a;
          out[y * W + x] = v / norm;
        }
      }
      return out;
    }

    // ---------- współrzędne pól ----------
    // Piksel (x, y) faktury → pole mapy (gx, gy) → prostokąt kanoniczny cx ∈ [0, 16), cy ∈ [0, 8).
    const C = { cx: 0, cy: 0 };
    function canon(x, y) {
      const gx = x / 64 + y / 32;
      const gy = y / 32 - x / 64;
      let cy = gy - 16 * Math.floor(gy / 16);
      let cx = gx;
      if (cy >= 16) cy -= 16;
      if (cy >= 8) {
        cy -= 8;
        cx += 8;
      }
      cx -= 16 * Math.floor(cx / 16);
      C.cx = cx >= 16 ? cx - 16 : cx;
      C.cy = cy < 0 ? 0 : cy;
      return C;
    }
    // Pokrycie linii o grubości w (px) w odległości d (px) od jej osi — wygładzone krawędzie.
    const line = (d, w) => clamp01(w / 2 + 0.5 - d);

    // Bufor koloru w liczbach rzeczywistych; finish dodaje ledwie widoczny rozrzut (bez pasm) i alfę 255.
    function finish(c, R, alpha = null) {
      const data = new Uint8ClampedArray(W * H * 4);
      for (let i = 0; i < W * H; i++) {
        const d = (R() - 0.5) * 1.2;
        data[i * 4] = c[i * 3] + d;
        data[i * 4 + 1] = c[i * 3 + 1] + d;
        data[i * 4 + 2] = c[i * 3 + 2] + d;
        data[i * 4 + 3] = alpha ? alpha[i] * 255 : 255;
      }
      return { w: W, h: H, data };
    }
    const mixTo = (c, i, col, a) => {
      c[i] += (col[0] - c[i]) * a;
      c[i + 1] += (col[1] - c[i + 1]) * a;
      c[i + 2] += (col[2] - c[i + 2]) * a;
    };

    // ---------- dąb bielony: deski wzdłuż osi gx ----------
    // Rzędy desek po 1/3 pola (w poprzek gy), deski 1.6–3.2 pola, styki przesunięte; trzy tony desek, słoje,
    // szczeliny i rzadkie sęki. Układ desek zależy tylko od ziarna — łąka, plamy słońca i cień mebli (skała) mają
    // te same deski, więc przejścia między nimi są bez szwów.
    const OAK = { tones: ['#d9c2a0', '#d2b994', '#c9ae88'].map(hex), grain: hex('#b9a07c'), joint: hex('#a58864'), sun: hex('#ead6ae'), lime: hex('#efe4d0') };
    function oakLayout(seed) {
      const R = rng(seed * 7 + 101);
      const rows = [];
      for (let r = 0; r < 24; r++) {
        const n = 6 + (R() < 0.5 ? 1 : 0);
        const w = [];
        let sum = 0;
        for (let i = 0; i < n; i++) {
          const v = 1 + R();
          w.push(v);
          sum += v;
        }
        const start = R() * 16;
        const cum = [0];
        const planks = [];
        for (let i = 0; i < n; i++) {
          const L = (w[i] / sum) * 16;
          cum.push(cum[i] + L);
          const t = R();
          planks.push({
            L,
            tone: t < 0.3 ? 0 : t < 0.75 ? 1 : 2,
            jit: (R() - 0.5) * 0.035,
            f: 2.4 + R() * 1.6,
            ph: R() * TAU,
            ph2: R() * TAU,
            knot: R() < 0.07 ? { u: 0.25 + R() * (L - 0.5), v: 0.3 + R() * 0.4, r: 2 + R() * 1.6 } : null,
          });
        }
        cum[n] = 16;
        rows.push({ start, cum, planks });
      }
      return rows;
    }
    function oak(seed, mode) {
      const rows = oakLayout(seed);
      const R = rng(seed * 13 + (mode === 'sun' ? 7 : 3));
      const R2 = rng(seed * 17 + 11); // ten sam szum dla wszystkich wariantów (deski wyglądają tak samo)
      const low = field(R2, 4, 2, 3, 0.55);
      const fine = field(R2, 64, 32, 2, 0.5);
      const c = new Float32Array(W * H * 3);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const o = i * 3;
          const { cx, cy } = canon(x + 0.5, y + 0.5);
          const rr = cy * 3;
          const r = Math.floor(rr);
          const v = rr - r;
          const row = rows[r];
          let u = cx - row.start;
          u -= 16 * Math.floor(u / 16);
          let k = 0;
          while (k < row.planks.length - 1 && u >= row.cum[k + 1]) k++;
          const pl = row.planks[k];
          const ul = u - row.cum[k];
          const base = OAK.tones[pl.tone];
          // ton deski: własny odcień, łagodne przejście wzdłuż deski, plamy laserunku
          const t = 1 + pl.jit + 0.014 * Math.sin(ul * 1.7 + pl.ph) + (low[i] - 0.5) * 0.07 + (fine[i] - 0.5) * 0.025;
          c[o] = base[0] * t;
          c[o + 1] = base[1] * t;
          c[o + 2] = base[2] * t;
          // słoje: cienkie, falujące smugi wzdłuż deski
          const s = pl.f * v + 0.32 * Math.sin(ul * 1.15 + pl.ph) + 0.16 * Math.sin(ul * 3.1 + pl.ph2);
          const fs = s - Math.floor(s);
          const ds = (Math.min(fs, 1 - fs) * 9.54) / pl.f;
          const g = line(ds, 0.75) * (0.55 + 0.45 * fine[i]);
          if (g > 0) mixTo(c, o, OAK.grain, 0.24 * g);
          // bielenie: jaśniejsze pory między słojami (ledwie)
          const fl = (s + 0.5) - Math.floor(s + 0.5);
          const dl = (Math.min(fl, 1 - fl) * 9.54) / pl.f;
          const l = line(dl, 0.6);
          if (l > 0) mixTo(c, o, OAK.lime, 0.08 * l);
          // sęk
          if (pl.knot) {
            const du = (ul - pl.knot.u) * PX;
            const dv = (v - pl.knot.v) * 9.54;
            const d = Math.sqrt(du * du * 0.45 + dv * dv) / pl.knot.r;
            if (d < 2.2) {
              const ring = Math.abs(Math.sin(d * 4.2));
              mixTo(c, o, OAK.joint, (d < 0.55 ? 0.42 : 0.18 * (1 - d / 2.2) * ring));
            }
          }
          // szczeliny: wzdłuż rzędu (krawędź deski) i styki desek
          const dRow = Math.min(v, 1 - v) * 9.54;
          const dEnd = Math.min(ul, pl.L - ul) * PX;
          const j = Math.max(line(dRow, 0.85) * 0.34, line(dEnd, 0.85) * 0.4);
          if (j > 0) mixTo(c, o, OAK.joint, j);
          // jaśniejszy brzeg deski od strony światła (z prawej u góry: mniejsze gy)
          if (v < 0.22) mixTo(c, o, OAK.lime, 0.07 * (1 - v / 0.22) * (1 - line(dRow, 0.85)));
          if (mode === 'sun') {
            // plamy słońca: jaśniej i cieplej, te same deski
            mixTo(c, o, OAK.sun, 0.5);
            c[o] += (255 - c[o]) * 0.035;
            c[o + 1] += (255 - c[o + 1]) * 0.03;
            c[o + 2] += (255 - c[o + 2]) * 0.02;
          }
        }
      }
      return finish(c, R);
    }
    const grass = (seed = 1) => oak(seed, 'oak');
    const dryGrass = (seed = 1) => oak(seed, 'sun');
    // Pas skalny przy tylnych krawędziach to podłoga w cieniu wielkich mebli: te same deski (cień maluje plansza,
    // look.paintExtra), więc granica pasa jest niewidoczna.
    const rock = (seed = 1) => oak(seed, 'oak');

    // ---------- trawertyn: duże płyty 2×1 pola na mijankę ----------
    const TRAV = { tones: ['#e5d7bc', '#e9dcc3', '#e0d1b4'].map(hex), grout: hex('#c9b592'), pit: hex('#b9a37f'), vein: hex('#d8c7a6'), lit: hex('#f6eedd') };
    function paving(seed = 1) {
      const R = rng(seed * 19 + 23);
      const slabs = [];
      for (let k = 0; k < 64; k++) {
        const pits = [];
        const bands = [0.2 + R() * 0.2, 0.5 + R() * 0.15, 0.75 + R() * 0.15];
        const n = 9 + Math.floor(R() * 9);
        for (let p = 0; p < n; p++) {
          const b = bands[Math.floor(R() * bands.length)];
          pits.push({ u: 0.1 + R() * 1.8, v: b + (R() - 0.5) * 0.12, l: (0.04 + R() * 0.12) * PX, w: 0.35 + R() * 0.45, a: 0.35 + R() * 0.35 });
        }
        slabs.push({ tone: Math.floor(R() * 3), jit: (R() - 0.5) * 0.03, vf: 1.6 + R() * 1.6, vp: R() * TAU, vq: R() * TAU, pits });
      }
      const low = field(R, 4, 2, 3, 0.5);
      const fine = field(R, 128, 64, 1);
      const c = new Float32Array(W * H * 3);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const o = i * 3;
          const { cx, cy } = canon(x + 0.5, y + 0.5);
          const j = Math.floor(cy);
          const sv = cy - j;
          let gxo = cx + (j & 1);
          gxo -= 16 * Math.floor(gxo / 16);
          const kk = Math.floor(gxo / 2);
          const su = gxo - kk * 2;
          const sl = slabs[j * 8 + kk];
          const base = TRAV.tones[sl.tone];
          const t = 1 + sl.jit + (low[i] - 0.5) * 0.035 + (fine[i] - 0.5) * 0.02;
          c[o] = base[0] * t;
          c[o + 1] = base[1] * t;
          c[o + 2] = base[2] * t;
          // żyły: łagodne pasma wzdłuż dłuższego boku płyty
          const vb = Math.sin(TAU * (sv * sl.vf + 0.08 * Math.sin(su * 2.2 + sl.vp)) + sl.vq);
          if (vb > 0.55) mixTo(c, o, TRAV.vein, 0.22 * (vb - 0.55) / 0.45);
          // pory: wydłużone wzdłuż płyty, w pasmach
          for (const p of sl.pits) {
            const du = (su - p.u) * PX;
            const dv = (sv - p.v) * PX;
            if (Math.abs(du) > p.l + 1 || Math.abs(dv) > 2) continue;
            const e = (du * du) / (p.l * p.l) + (dv * dv) / (p.w * p.w);
            if (e < 1.6) mixTo(c, o, TRAV.pit, p.a * clamp01(1.6 - e));
          }
          // fugi; jaśniejsza krawędź płyty od strony światła
          const dV = Math.min(sv, 1 - sv) * PX;
          const dU = Math.min(su, 2 - su) * PX;
          const fug = Math.max(line(dV, 0.85), line(dU, 0.85));
          if (sv < 0.08 || su < 0.04) mixTo(c, o, TRAV.lit, 0.3 * (1 - fug));
          if (fug > 0) mixTo(c, o, TRAV.grout, 0.7 * fug);
        }
      }
      return finish(c, R);
    }

    // ---------- pokład z teku (nabrzeże): deski 1/4 pola wzdłuż gy ----------
    const TEAK = { tones: ['#a8794e', '#b0825a', '#9c6e46', '#a37650'].map(hex), joint: hex('#6e4a2c'), sheen: hex('#c99a6a'), nail: hex('#5a3b22') };
    function quay(seed = 1) {
      const R = rng(seed * 29 + 31);
      const boards = [];
      for (let b = 0; b < 32; b++) {
        const n = 4 + Math.floor(R() * 3);
        const w = [];
        let sum = 0;
        for (let i = 0; i < n; i++) {
          const v = 1 + R() * 0.9;
          w.push(v);
          sum += v;
        }
        const cum = [0];
        const parts = [];
        for (let i = 0; i < n; i++) {
          cum.push(cum[i] + (w[i] / sum) * 16);
          parts.push({ tone: Math.floor(R() * 4), jit: (R() - 0.5) * 0.06, ph: R() * TAU, f: 2 + R() * 2 });
        }
        cum[n] = 16;
        boards.push({ start: R() * 16, cum, parts });
      }
      const low = field(R, 4, 2, 3, 0.5);
      const fine = field(R, 64, 32, 2, 0.5);
      const c = new Float32Array(W * H * 3);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const o = i * 3;
          const { cx, cy } = canon(x + 0.5, y + 0.5);
          const cc = cx * 4;
          const col = Math.floor(cc);
          const bw = cc - col;
          const b = col & 31;
          let s = cy + (col >= 32 ? 8 : 0) - boards[b].start;
          s -= 16 * Math.floor(s / 16);
          const B = boards[b];
          let k = 0;
          while (k < B.parts.length - 1 && s >= B.cum[k + 1]) k++;
          const pt = B.parts[k];
          const sl = s - B.cum[k];
          const L = B.cum[k + 1] - B.cum[k];
          const base = TEAK.tones[pt.tone];
          const t = 1 + pt.jit + (low[i] - 0.5) * 0.08 + (fine[i] - 0.5) * 0.05;
          c[o] = base[0] * t;
          c[o + 1] = base[1] * t;
          c[o + 2] = base[2] * t;
          // połysk: smugi wzdłuż deski
          const sh = Math.sin(TAU * (bw * pt.f * 0.5 + 0.1 * Math.sin(sl * 1.3 + pt.ph)) + pt.ph);
          if (sh > 0.6) mixTo(c, o, TEAK.sheen, 0.3 * (sh - 0.6) / 0.4);
          // gwoździe przy stykach
          for (const e of [0.18, L - 0.18]) {
            for (const q of [0.28, 0.72]) {
              const du = (sl - e) * PX;
              const dv = (bw - q) * 7.15;
              if (du * du + dv * dv < 0.9) mixTo(c, o, TEAK.nail, 0.6);
            }
          }
          const dSide = Math.min(bw, 1 - bw) * 7.15;
          const dEnd = Math.min(sl, L - sl) * PX;
          const j = Math.max(line(dSide, 1.0) * 0.75, line(dEnd, 0.9) * 0.6);
          if (bw > 0.82) mixTo(c, o, TEAK.joint, 0.12 * (bw - 0.82) / 0.18);
          if (j > 0) mixTo(c, o, TEAK.joint, j);
        }
      }
      return finish(c, R);
    }

    // ---------- mata jutowa (ubita ziemia): splot koszykowy ----------
    const JUTE = { base: hex('#c8ae86'), dark: hex('#a88d66'), light: hex('#d9c39c') };
    function dirt(seed = 1) {
      const R = rng(seed * 37 + 41);
      const low = field(R, 4, 2, 3, 0.5);
      const fib = field(R, 128, 64, 2, 0.5);
      const blk = new Float32Array(96 * 48);
      for (let i = 0; i < blk.length; i++) blk[i] = (R() - 0.5) * 0.05;
      const c = new Float32Array(W * H * 3);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const o = i * 3;
          const { cx, cy } = canon(x + 0.5, y + 0.5);
          const u = cx * 6;
          const v = cy * 6;
          const bx = Math.floor(u);
          const by = Math.floor(v);
          const fu = u - bx;
          const fv = v - by;
          // w co drugim kwadracie nici biegną wzdłuż gx, w pozostałych wzdłuż gy (po trzy)
          const along = ((bx + by) & 1) === 0;
          const tt = (along ? fv : fu) * 3;
          const ft = tt - Math.floor(tt);
          const strand = Math.sin(Math.PI * ft); // wypukła nitka: jasna w środku, ciemna w szczelinie
          const edge = Math.min(along ? fu : fv, 1 - (along ? fu : fv));
          const t = 1 + blk[(by % 48) * 96 + (bx % 96)] + (low[i] - 0.5) * 0.06 + (fib[i] - 0.5) * 0.09;
          const sh = 0.35 + 0.65 * strand * (0.7 + 0.3 * sstep(0, 0.12, edge));
          c[o] = (JUTE.dark[0] + (JUTE.light[0] - JUTE.dark[0]) * sh) * t;
          c[o + 1] = (JUTE.dark[1] + (JUTE.light[1] - JUTE.dark[1]) * sh) * t;
          c[o + 2] = (JUTE.dark[2] + (JUTE.light[2] - JUTE.dark[2]) * sh) * t;
        }
      }
      return finish(c, R);
    }

    // ---------- szkliwo brzegu misy (piasek, mokry piasek) ----------
    // Kremowa ceramika: gładka, ledwie zaplamiona, z delikatnym połyskiem i rzadką siateczką spękań szkliwa.
    // Piasek i mokry piasek mają te same piksele (pas brzegu maluje silnik raz jedną, raz drugą nazwą);
    // mokry pas przy wodzie daje look.wetEdge.
    const GLAZE = { base: hex('#ece2cc'), shade: hex('#e0d3b7'), hi: hex('#fbf6ea'), crack: hex('#cdbd9b') };
    function glaze(seed) {
      const R = rng(seed * 43 + 47);
      const low = field(R, 4, 2, 4, 0.55);
      const mid = field(R, 16, 8, 2, 0.5);
      const crk = field(rng(seed * 53 + 59), 24, 12, 2, 0.5);
      const c = new Float32Array(W * H * 3);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const o = i * 3;
          c[o] = GLAZE.base[0];
          c[o + 1] = GLAZE.base[1];
          c[o + 2] = GLAZE.base[2];
          mixTo(c, o, GLAZE.shade, sstep(0.45, 0.8, low[i]) * 0.45);
          mixTo(c, o, GLAZE.hi, sstep(0.55, 0.85, mid[i]) * 0.35);
          // spękania szkliwa: cienkie linie tam, gdzie szum przechodzi przez 0.5
          const d = Math.abs(crk[i] - 0.5) * 220;
          if (d < 1.2) mixTo(c, o, GLAZE.crack, 0.22 * (1 - d / 1.2) * sstep(0.35, 0.6, mid[i]));
        }
      }
      return finish(c, R);
    }
    const sand = (seed = 1) => glaze(seed);
    const wetSand = (seed = 1) => glaze(seed);

    // ---------- chodnik w pasy (pole „zboże”) ----------
    const STRIPES = ['#e3d3b4', '#d99b84', '#efe6d4', '#a9b496', '#e3d3b4', '#c98f8f', '#efe6d4', '#d99b84'].map(hex);
    function wheat(seed = 1) {
      const R = rng(seed * 61 + 67);
      const low = field(R, 8, 4, 3, 0.5);
      const fine = field(R, 128, 64, 1);
      const c = new Float32Array(W * H * 3);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const o = i * 3;
          const { cx, cy } = canon(x + 0.5, y + 0.5);
          // pasy po 1/4 pola w poprzek gy, brzeg pasa lekko faluje (ręcznie tkane)
          const w = cy * 4 + (low[i] - 0.5) * 0.18;
          const s = ((Math.floor(w) % 8) + 8) % 8;
          const fw = w - Math.floor(w);
          const col = STRIPES[s];
          const t = 1 + (low[i] - 0.5) * 0.05 + (fine[i] - 0.5) * 0.05;
          // wątek: delikatne prążki wzdłuż pasa, osnowa co 1/10 pola
          const rib = 0.03 * Math.sin(TAU * cy * 26) + 0.02 * Math.sin(TAU * cx * 10);
          const k = t + rib;
          c[o] = col[0] * k;
          c[o + 1] = col[1] * k;
          c[o + 2] = col[2] * k;
          // przejście między pasami: cieniutka ciemniejsza nitka
          const dd = Math.min(fw, 1 - fw) * 7.15;
          const l = line(dd, 0.7);
          if (l > 0) {
            c[o] *= 1 - 0.06 * l;
            c[o + 1] *= 1 - 0.06 * l;
            c[o + 2] *= 1 - 0.06 * l;
          }
        }
      }
      return finish(c, R);
    }

    // ---------- dywan w kratkę (pole „winnica”) ----------
    const LAT = { base: hex('#ece2cf'), line: hex('#b9b79a'), dot: hex('#c9a98a'), tuft: hex('#dcd0b8') };
    function vineyard(seed = 1) {
      const R = rng(seed * 71 + 73);
      const low = field(R, 8, 4, 3, 0.5);
      const tuft = field(R, 128, 64, 2, 0.5);
      const c = new Float32Array(W * H * 3);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const o = i * 3;
          const { cx, cy } = canon(x + 0.5, y + 0.5);
          c[o] = LAT.base[0];
          c[o + 1] = LAT.base[1];
          c[o + 2] = LAT.base[2];
          mixTo(c, o, LAT.tuft, clamp01((tuft[i] - 0.35) * 1.6) * 0.5 + (low[i] - 0.5) * 0.2);
          // krata w romby (co pół pola wzdłuż obu osi) i kropka w środku każdego rombu
          const u = cx * 2;
          const v = cy * 2;
          const fu = u - Math.floor(u);
          const fv = v - Math.floor(v);
          const du = Math.min(fu, 1 - fu) * 14.3;
          const dv = Math.min(fv, 1 - fv) * 14.3;
          const l = Math.max(line(du, 1.2), line(dv, 1.2));
          if (l > 0) mixTo(c, o, LAT.line, 0.75 * l);
          const dc = Math.hypot((fu - 0.5) * 14.3, (fv - 0.5) * 14.3);
          if (dc < 2) mixTo(c, o, LAT.dot, 0.6 * clamp01(2 - dc));
        }
      }
      return finish(c, R);
    }

    // ---------- woda w misie ----------
    // Seledynowy laserunek: miękkie plamy, osiadający pigment (granulacja) i nieliczne jasne smugi zmarszczek.
    // Wykwity z ciemniejszym brzegiem i ślady wypłukanej farby maluje plansza (look.paintExtra) — bez powtórzeń.
    function waterTex(seed, P) {
      const R = rng(seed * 79 + P.salt);
      const low = field(R, 4, 2, 4, 0.55);
      const mid = field(R, 16, 8, 2, 0.5);
      const gran = field(R, 256, 128, 1);
      const c = new Float32Array(W * H * 3);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const o = i * 3;
          const t = (low[i] - 0.5) * 2;
          const base = t > 0 ? P.deep : P.light;
          const a = Math.abs(t) * 0.55;
          c[o] = P.base[0] + (base[0] - P.base[0]) * a;
          c[o + 1] = P.base[1] + (base[1] - P.base[1]) * a;
          c[o + 2] = P.base[2] + (base[2] - P.base[2]) * a;
          const m = (mid[i] - 0.5) * 0.05;
          const g = gran[i] > 0.72 ? (gran[i] - 0.72) * 0.25 : 0;
          const k = 1 + m - g;
          c[o] *= k;
          c[o + 1] *= k;
          c[o + 2] *= k;
        }
      }
      // jasne smugi zmarszczek: krótkie, poziome, zawijane
      for (let n = 0; n < P.streaks; n++) {
        const x0 = R() * W;
        const y0 = R() * H;
        const len = 8 + R() * 26;
        const tilt = (R() - 0.5) * 0.18;
        const a = 0.08 + R() * 0.1;
        for (let s = 0; s < len; s += 0.5) {
          const fx = x0 + s;
          const fy = y0 + s * tilt + Math.sin(s * 0.25) * 0.6;
          const w = Math.sin((Math.PI * s) / len);
          for (let dy = -1; dy <= 1; dy++) {
            const py = Math.floor(fy) + dy;
            const cov = clamp01(1 - Math.abs(py + 0.5 - fy) / 0.9) * w * a;
            if (cov <= 0) continue;
            const j = (((py % H) + H) % H) * W + ((Math.floor(fx) % W) + W) % W;
            mixTo(c, j * 3, P.hi, cov);
          }
        }
      }
      return finish(c, R);
    }
    const water = (seed = 1) => waterTex(seed, { salt: 83, base: hex('#a3c8bd'), light: hex('#b9d4c9'), deep: hex('#8fb9b0'), hi: hex('#e9f2ec'), streaks: 26 });
    const deepWater = (seed = 1) => waterTex(seed, { salt: 89, base: hex('#7eaaa5'), light: hex('#92bab3'), deep: hex('#6a9a97'), hi: hex('#cfe2dc'), streaks: 14 });

    // Piany nie ma (look.foam = null — brzeg misy dostaje menisk z planszy); nazwa zostaje w kontrakcie:
    // mała przezroczysta faktura.
    function foam() {
      const data = new Uint8ClampedArray(64 * 32 * 4);
      return { w: 64, h: 32, data };
    }

    return { grass, dryGrass, dirt, sand, wetSand, paving, quay, rock, wheat, vineyard, water, deepWater, foam };
  }

  window.Textures = KISCore.textures(factory, { db: 'kis-textures-naparstkowo' });

  // ---------- nawierzchnie malowane pędzlem (img/ngr-*.webp) ----------
  // Dąb w miodowym tonie ze słojami i sękami, trawertyn z porami, tek z mosiężnymi wkrętami, splot juty, tkany chodnik
  // w pasy, dywan w kratkę, woda nad seledynowym szkliwem ze spękaniami i kremowe szkliwo brzegu misy. Obrazy
  // gpt-image-2 (rzut z góry zszyty bez szwu i przerzutowany na pole 64×32, okres 1024×512 = 16 pól). Dąb, trawertyn,
  // tek i juta mają 2 px na 1 px świata (2048×1024: dawny obraz 1024 powiększony plus drobny rysunek z tego samego
  // rzutu z góry, którego w 1024 nie było; ok. +0,5 MB), chodnik, dywan, woda i brzeg misy — 1 px (gładkie albo
  // rzadkie na mapie, 2 px niewiele by dały). Plamy słońca (dryGrass), cień mebli (rock) i głęboka woda to te same
  // obrazy z korektą barwy przy wczytaniu.
  // Gdy obraz się nie wczyta, zostaje faktura z kodu. Tu też wczytujemy atlasy roślin i drobiazgów (nature.js,
  // look.js: window.NapGrunt), bo silnik czeka na Textures.prepare przed rozstawieniem przyrody i rysowaniem terenu.
  if (document.documentElement.dataset.theme !== 'naparstkowo' || !window.fetch || !window.createImageBitmap) return;
  const base = window.Textures;
  const root = window.KISBoot?.root || document.baseURI;
  // nazwa faktury → [plik, korekta: [tryb mieszania, barwa], podział okresu] (v5: juta 2× drobniejszym splotem, nie lina)
  const PAINTED = {
    grass: ['oak'], dryGrass: ['oak', ['screen', 'rgba(255,224,160,.24)']], rock: ['oak'],
    paving: ['paving'], quay: ['quay'], dirt: ['dirt', null, 2], wheat: ['wheat'], vineyard: ['vineyard'],
    water: ['water'], deepWater: ['water', ['multiply', 'rgb(196,214,220)']], sand: ['sand'], wetSand: ['sand'],
  };
  const ATLAS = ['plantsA', 'plantsB', 'plantsC', 'notions', 'clutterA', 'clutterB'];
  const bmp = {};
  const get = async (f) => {
    try {
      const res = await fetch(new URL(`themes/naparstkowo/img/ngr-${f}.webp`, root));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      bmp[f] = await createImageBitmap(await res.blob());
    } catch (e) {
      console.warn('[naparstkowo] malowany obraz', f, e);
    }
  };
  const files = [...new Set(Object.values(PAINTED).map((p) => p[0]))];
  let loading = null;
  const load = () => (loading ||= Promise.all([...files, ...ATLAS].map(get)));
  window.NapGrunt = { bmp, ready: load() };
  const api = {};
  for (const n of Object.keys(base)) {
    api[n] = (seed = 1) => {
      const p = PAINTED[n];
      const b = p && bmp[p[0]];
      if (!b) return base[n](seed);
      const cv = document.createElement('canvas');
      cv.width = b.width;
      cv.height = b.height;
      // Okres to zawsze 1024×512 px świata; obraz 2048×1024 ma dwa piksele na 1 px świata (ostrzejszy przy z3–z4,
      // płótno terenu ma wtedy skalę 2: look.terrainScale). Silnik pomniejsza wzór według texScale.
      cv.texScale = b.width / 1024;
      const g = cv.getContext('2d');
      const div = p[2] || 1;
      for (let i = 0; i < div; i++) for (let j = 0; j < div; j++) g.drawImage(b, (i * cv.width) / div, (j * cv.height) / div, cv.width / div, cv.height / div);
      if (p[1]) {
        g.globalCompositeOperation = p[1][0];
        g.fillStyle = p[1][1];
        g.fillRect(0, 0, cv.width, cv.height);
      }
      // ledwie ziarno papieru (malunek jest gładki, a przy z4 płótno terenu jest powiększone)
      const noise = window.Terrain?.noiseCanvas?.(128, 41 + seed);
      if (noise) {
        g.globalCompositeOperation = 'overlay';
        g.globalAlpha = 0.07;
        const np = g.createPattern(noise, 'repeat');
        // ziarno ma ten sam rozmiar w świecie przy każdej gęstości obrazu
        if (cv.texScale !== 1 && typeof np.setTransform === 'function' && typeof DOMMatrix === 'function') np.setTransform(new DOMMatrix([cv.texScale, 0, 0, cv.texScale, 0, 0]));
        g.fillStyle = np;
        g.fillRect(0, 0, cv.width, cv.height);
      }
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      return cv;
    };
  }
  // malowanych nie liczymy w Workerach; fabryka dostaje je dopiero, gdy obraz zawiódł
  Object.defineProperty(api, 'prepare', {
    value: async (names = Object.keys(base), seed = 1) => {
      const list = Array.isArray(names) ? names : [names];
      await Promise.all([base.prepare(list.filter((n) => !PAINTED[n]), seed), Promise.race([load(), new Promise((ok) => setTimeout(ok, 5000))])]);
      const miss = list.filter((n) => PAINTED[n] && !bmp[PAINTED[n][0]]);
      if (miss.length) await base.prepare(miss, seed);
    },
  });
  window.Textures = api;
})();
