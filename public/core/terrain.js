'use strict';
// Malowanie terenu na płótnach, które leżą pod mapą SVG (rdzeń, wspólny dla wszystkich stylów).
// Płótno główne: mapa i pas ok. 10 pól wokół. Z fakturami motywu (themes/<klucz>/textures.js) każda nawierzchnia
// ma twardy podkład, a na granicach miękkie maski — naturalne przejścia. Sucha trawa idzie ciągłą maską szumu
// (bez kafelków), drogi mają koleiny, brzeg — płycizny i koronkę piany. Brzegi płótna głównego miękko znikają.
// Płótno dalekiego planu (niska rozdzielczość, duży zasięg): kraina ciągnie się dalej — łąki z przodu, wybrzeże
// na północ i południe, za tylnymi krawędziami podgórza z lasami i rzeźbą, coraz bardziej zamglone. Bez „wyspy”.
// Bez faktur: kolory bazowe, ziarno i kępki trawy malowane ręcznie.
// Kolory, grubości i przełączniki są w opts.look (scalone przez silnik z Terrain.DEFAULT_LOOK i look motywu).
window.Terrain = (() => {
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

  function noiseCanvas(size, seed) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const img = g.createImageData(size, size);
    const r = rng(seed);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.floor(r() * 255);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => {
    const A = hex(a);
    const B = hex(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
  };

  // Wygładzenie łamanej (Chaikin), żeby drogi i brzeg nie szły po kafelkach.
  function chaikin(pts, n = 2) {
    let p = pts;
    for (let k = 0; k < n; k++) {
      if (p.length < 3) return p;
      const out = [p[0]];
      for (let i = 0; i < p.length - 1; i++) {
        const [x0, y0] = p[i];
        const [x1, y1] = p[i + 1];
        out.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25], [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]);
      }
      out.push(p[p.length - 1]);
      p = out;
    }
    return p;
  }

  const ORDER = ['deepWater', 'water', 'wetSand', 'sand', 'rock', 'dirt', 'dryGrass', 'grass', 'wheat', 'vineyard', 'paving', 'quay'];
  const EXT = 10; // o tyle pól płótno główne ciągnie się poza mapę (dalej — płótno dalekiego planu)
  // Mgiełka powietrza za tylnymi krawędziami (d — ile pól za krawędzią). Tę samą krzywą mają góry antyku (nature.js).
  const hazeA = (d) => Math.min(0.7, Math.max(0, (d - 1.5) * 0.05));

  // Wygląd terenu (opts.look). Wartości domyślne to stałe antyku; motyw nadpisuje dowolną część przez
  // KISThemes.register(klucz, { look: { … } }) — obiekty scalają się w głąb, tablice zastępują.
  const DEFAULT_LOOK = {
    haze: [189, 199, 198], // mgiełka powietrza za tylnymi krawędziami (RGB)
    forest: [66, 80, 44], // korony lasu i makii z daleka (RGB)
    // Barwy dalekiego planu (RGB); z fakturami nadpisują je średnie barwy faktur (szew niewidoczny).
    far: { grass: [146, 152, 84], dry: [178, 166, 106], rock: [160, 150, 128], sand: [220, 204, 158], water: [64, 132, 142], deep: [38, 86, 106] },
    farGrain: 0.16, // miękkie ziarno dalekiego planu
    // Rozmycie granic nawierzchni (px świata): większe — miększe przejście.
    blur: { deepWater: 18, water: 12, wetSand: 7, sand: 8, rock: 7, dirt: 5, dryGrass: 9, grass: 6, wheat: 1.5, vineyard: 1.5, paving: 1, quay: 1 },
    fill: { deepWater: '#24546a', other: '#8f9a55' }, // podkład, gdy faktury brak
    edgeAO: ['rgba(46,36,18,.08)', 6, 'rgba(46,36,18,.2)', 2], // cień trawy na bruku: [kolor, grubość] ×2 (null — bez)
    tufts: true, // kępki trawy wchodzące na bruk
    fieldEdge: 'rgba(70,80,40,.5)', // miedze wokół pól (null — bez)
    road: {
      texture: 'dirt', fill: '#bf9f70', // nawierzchnia: faktura (nazwa) albo kolor
      shoulder: 'rgba(90,70,40,.16)', shoulderWidth: 24, apron: 'rgba(90,70,40,.22)', // pobocze i wydeptane przedpola
      edge: 21, edgeAlpha: 0.55, width: 17, // nierówny brzeg i korpus drogi (px)
      ruts: 'rgba(92,70,42,.32)', rutWidth: 2.6, rutOffset: 4.2, // koleiny (null — bez)
      strip: 'rgba(112,116,62,.38)', stripDash: [9, 5, 4, 8], stripWidth: 2.4, // pas trawy pośrodku (null — bez)
    },
    // Płycizna od brzegu ku głębi [grubość, kolor] i mokry pas po stronie lądu.
    shallows: [[124, 'rgba(44,128,146,.2)'], [80, 'rgba(66,154,166,.24)'], [44, 'rgba(108,186,184,.28)'], [18, 'rgba(160,214,200,.3)']],
    wetEdge: [[24, 'rgba(104,84,52,.32)'], [9, 'rgba(92,74,44,.22)']],
    // Piana: koronka z faktury (texture) albo kolor, krycie [z fakturą, bez], kreski wzdłuż brzegu [wzór, krycie, grubość].
    foam: { texture: 'foam', color: 'rgb(246,250,250)', alpha: [0.5, 0.3], dashRGB: '246,250,250', dashes: [[[14, 4, 6, 9, 22, 5], 0.3, 2.2], [[6, 11, 18, 4, 9, 7], 0.2, 3], [[3, 7, 10, 5], 0.26, 1.4]] },
    shadowRGB: '28,20,8', // miękkie cienie budynków i drzew
    // Pas za tylnymi krawędziami: piarg i skała, lasy, mgiełka; relief — światłocień pagórków na dalekim planie
    // (false — płaska podłoga, np. pokój).
    band: { scree: true, forest: true, haze: true, relief: true },
    // Wersja bez faktur.
    noTex: {
      bg: ['#2f6c86', '#1a3c4c'], wet: ['#5aa8b8', '#2a627b'], sand: ['#e3d1a0', '#d4bf88'], dirt: ['#ad9468', '#9a7f58'], rock: ['#a1967f', '#8a806c'],
      paved: '#cbbd9f', field: '#b3a85e', grass: ['#93a052', '#a3a35c', '#b6ad6c'], noise: 0.55, tuftDark: 'rgba(68,86,34,.5)', tuftLight: 'rgba(205,210,140,.42)', scree: '#9a8f78',
    },
    tint: null, // { color, alpha, op = 'source-atop' }: laserunek na obu płótnach na koniec (np. papier)
    // Pikseli płótna terenu na 1 px świata (silnik podaje to jako opts.scale). Pamięć płótna rośnie z kwadratem
    // (1: 3720×2200, ok. 31 MB; 2: 7440×4400, ok. 125 MB), więc 2 tylko tam, gdzie faktury mają drobny rysunek
    // dla bliskiego przybliżenia (płótno faktury z polem texScale = 2: dwa piksele faktury na 1 px świata).
    terrainScale: 1,
    // Własne szczegóły motywu na płótnie głównym (współrzędne świata), (ctx, info) → void: paintUnder — pod miękkimi
    // cieniami budynków i drzew (nawierzchnie, drogi, brzegi: cienie kładą się na nich), paintExtra — na końcu, nad
    // wszystkim. info: { N, iso, at, roads, shoreLines, shore, land, fields, vn, R, minX, minY, W, H, scale, coast,
    // sea, sand } — sea(gy) / sand(gy): gx linii wody i granicy piasku na krzywej brzegu (null bez brzegu).
    paintUnder: null,
    paintExtra: null,
  };
  const plainObj = (v) => Object.prototype.toString.call(v) === '[object Object]';
  const mergeLook = (a, b) => {
    if (!plainObj(b)) return a;
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) if (v !== undefined) out[k] = plainObj(v) && plainObj(out[k]) ? mergeLook(out[k], v) : v;
    return out;
  };
  // Mgiełka płatami (wolny szum położenia): bez jednego równego, jasnego pasa za krawędzią mapy.
  const hazeP = (vn, gx, gy) => 0.62 + 0.55 * vn(gx / 6.5, gy / 6.5, 55);
  // Wolna funkcja na rzadkiej siatce (co s pikseli) z interpolacją — bez kosztu szumu na każdy piksel.
  function coarse(W, H, s, fn) {
    const GW = Math.ceil(W / s) + 2;
    const GH = Math.ceil(H / s) + 2;
    const G = new Float32Array(GW * GH);
    for (let b = 0; b < GH; b++) for (let a = 0; a < GW; a++) G[b * GW + a] = fn(a * s, b * s);
    return (i, j) => {
      const u = i / s;
      const v = j / s;
      const a = Math.floor(u);
      const b = Math.floor(v);
      const fu = u - a;
      const fv = v - b;
      const k = b * GW + a;
      return (G[k] * (1 - fu) + G[k + 1] * fu) * (1 - fv) + (G[k + GW] * (1 - fu) + G[k + GW + 1] * fu) * fv;
    };
  }
  const ss = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // Gładki szum wartości (deterministyczny) — ten sam na obu płótnach, więc plamy przechodzą przez szew.
  function valueNoise(seed) {
    const hsh = (i, j, o) => {
      let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(o + seed, 1442695041);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    return (x, y, o) => {
      const i = Math.floor(x);
      const j = Math.floor(y);
      const fx = x - i;
      const fy = y - j;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const a = hsh(i, j, o);
      const b = hsh(i + 1, j, o);
      const c = hsh(i, j + 1, o);
      const d = hsh(i + 1, j + 1, o);
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
  }

  /**
   * opts: { N, type(x,y) -> string, iso, roads: [[[gx,gy],...]], fields: [{rect, kind}],
   *         shadows: [{ pts: [[gx,gy],...], a }], blobs: [{ gx, gy, rx, ry, a }], scale, pad, seed,
   *         outside(x,y) -> string  (rodzaj pola poza mapą: sea | sand | grass | outRock),
   *         coast(gy) -> gx linii brzegu (morze na wschód od niej), far: { x0, y0, x1, y1, scale },
   *         look: wygląd (DEFAULT_LOOK + nadpisania motywu), textures: faktury motywu (domyślnie window.Textures) }
   * Zwraca { canvas, x, y, scale, far } — x, y to lewy górny róg płótna we współrzędnych świata SVG;
   * far (gdy zamówiony) to { canvas, x, y, scale } płótna dalekiego planu.
   */
  function paint(opts) {
    const { N, type, iso, outside = null, coast = null, far = null, roads = [], fields = [], shadows = [], blobs = [], scale = 1, pad = 260, seed = 7 } = opts;
    const LOOK = mergeLook(DEFAULT_LOOK, opts.look);
    const { haze: HAZE, forest: FOREST, blur: BLUR, band: BAND } = LOOK;
    const TX = opts.textures || window.Textures;
    const minX = -N * 32 - pad;
    const maxX = N * 32 + pad;
    const minY = -pad;
    const maxY = N * 32 + 80 + pad;
    const W = Math.ceil((maxX - minX) * scale);
    const H = Math.ceil((maxY - minY) * scale);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const toWorld = (c) => c.setTransform(scale, 0, 0, scale, -minX * scale, -minY * scale);
    const R = rng(seed);
    const quad = (c, x, y, w = 1, d = 1) => {
      const a = iso(x, y);
      const b = iso(x + w, y);
      const e = iso(x + w, y + d);
      const f = iso(x, y + d);
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.lineTo(e[0], e[1]);
      c.lineTo(f[0], f[1]);
      c.closePath();
    };
    const inMap = (gx, gy) => gx >= 0 && gy >= 0 && gx < N && gy < N;
    const vn = valueNoise(seed);
    // Lasy i makia na podgórzach, skalne wychodnie, sucha trawa — te same funkcje na obu płótnach.
    const forestN = (gx, gy) => vn(gx / 5.5, gy / 5.5, 31) * 0.65 + vn(gx / 2.2, gy / 2.2, 32) * 0.35;
    const forestA = (gx, gy, d) => (d > 0.3 ? ss(0.52, 0.72, forestN(gx, gy)) * ss(0.3, 2.5, d) * 0.8 : 0);
    const rockN = (gx, gy) => vn(gx / 3.2, gy / 3.2, 33) * 0.7 + vn(gx / 1.3, gy / 1.3, 34) * 0.3;
    // Sucha trawa w pikselach świata liczonych od lewego górnego rogu płótna głównego (Y ×2: plamy spłaszczone 2:1).
    const dryV = (X, Y, fine = true) => {
      const wx = vn(X / 300, Y / 300, 9) * 120;
      return vn((X + wx) / 420, (Y + wx) / 420, 1) * 0.5 + vn((X + wx) / 160, (Y - wx) / 160, 2) * 0.28 + vn(X / 60, Y / 60, 3) * 0.14 + (fine ? vn(X / 22, Y / 22, 4) * 0.08 : 0.04);
    };
    const dryA = (v) => {
      const t = Math.min(1, Math.max(0, (v - 0.585) / 0.11));
      return t * t * (3 - 2 * t) * 0.88;
    };
    // Poza mapą: rodzaj z silnika (wybrzeże ciągnie się dalej), a bez niego — przedłużenie krawędzi.
    // Pola poza mapą pytamy wiele razy (głębia wody, brzeg, klasy faktur, pas podgórza): zapamiętujemy je.
    const outMemo = new Map();
    const at = (gx, gy) => {
      if (inMap(gx, gy)) return type(gx, gy);
      if (gx < -EXT || gy < -EXT || gx >= N + EXT || gy >= N + EXT) return 'void';
      const mk = (gx + 64) * 512 + gy + 64;
      let t = outMemo.get(mk);
      if (t) return t;
      if (outside) t = outside(gx, gy);
      else {
        const tt = type(Math.min(N - 1, Math.max(0, gx)), Math.min(N - 1, Math.max(0, gy)));
        t = tt === 'sea' || tt === 'pier' ? 'sea' : gx < 0 || gy < 0 ? 'outRock' : 'grass';
      }
      outMemo.set(mk, t);
      return t;
    };
    const wet = (t) => t === 'sea' || t === 'pier' || t === 'void';
    // Podgórze za tylnymi krawędziami: łąka z makią, dalej piarg, dalej skała i lasy — granice falują o 1–2 pola
    // (szum odległości), więc krawędź mapy nie jest prostą półką. Liczone wprost ze współrzędnych świata w małej
    // rozdzielczości (BS px), tylko w pasie za krawędziami; na mapie sięga najwyżej skalnego pasa i łąki przy krawędzi.
    let bandL = null;
    const band = () => {
      if (bandL) return bandL;
      const mk = () => {
        const c = document.createElement('canvas');
        c.width = BW;
        c.height = BH;
        const g = c.getContext('2d');
        return { c, g, img: g.createImageData(BW, BH) };
      };
      const stone = mk();
      const forest = mk();
      const haze = mk();
      const S = stone.img.data;
      const F = forest.img.data;
      const Hz = haze.img.data;
      const hp = coarse(BW, BH, 4, (i, j) => {
        const X = minX + (i + 0.5) * BS;
        const Y = minY + (j + 0.5) * BS;
        return hazeP(vn, (X / 32 + Y / 16) / 2, (Y / 16 - X / 32) / 2);
      });
      for (let j = 0; j < BH; j++) {
        const Y = minY + (j + 0.5) * BS;
        for (let i = 0; i < BW; i++) {
          const X = minX + (i + 0.5) * BS;
          if (Y > Math.abs(X) / 2 + 64) continue;
          const gx = (X / 32 + Y / 16) / 2;
          const gy = (Y / 16 - X / 32) / 2;
          const d = Math.max(-gx, -gy);
          // dalej niż ok. 11 pól płótno główne i tak znika (miękki brzeg), tam jest daleki plan
          if (d > 12) continue;
          const k = (j * BW + i) * 4;
          let ha = hazeA(d);
          if (ha > 0) {
            ha *= hp(i, j);
            Hz[k] = HAZE[0];
            Hz[k + 1] = HAZE[1];
            Hz[k + 2] = HAZE[2];
            Hz[k + 3] = ha * 255;
          }
          if (d > 9.5) continue;
          const t = at(Math.floor(gx), Math.floor(gy));
          if (wet(t) || (d < 0 && t !== 'rock' && t !== 'grass')) continue;
          const dd = d + (vn(gx / 4.5, gy / 4.5, 51) - 0.5) * 3.2 + (vn(gx / 1.6, gy / 1.6, 52) - 0.5) * 1.1;
          if (dd < -0.7) continue;
          const rn = rockN(gx, gy);
          // piarg (jasne kamienie na trawie) w pasie tuż za krawędzią, skała dalej i w wychodniach
          const scree = ss(-0.5, 0.4, dd) * (1 - ss(2, 3.6, dd)) * (0.3 + 0.7 * ss(0.3, 0.62, vn(gx / 2.4, gy / 2.4, 53))) * 0.66;
          const rock = Math.max(ss(2.2, 3.8, dd) * ss(0.42, 0.66, rn), ss(0.7, 0.8, rn) * ss(-0.5, 0.5, dd) * 0.9);
          S[k + 3] = Math.min(1, Math.max(scree, rock)) * 255;
          // makia i lasy: plamy od samej krawędzi, gęstsze dalej
          const fa = ss(0.5, 0.7, forestN(gx, gy)) * ss(-0.2, 2.2, dd) * 0.8;
          if (fa > 0.01) {
            F[k] = FOREST[0];
            F[k + 1] = FOREST[1];
            F[k + 2] = FOREST[2];
            F[k + 3] = fa * 255;
          }
        }
      }
      for (const L of [stone, forest, haze]) L.g.putImageData(L.img, 0, 0);
      bandL = { stone: stone.c, forest: forest.c, haze: haze.c };
      return bandL;
    };
    const E = N + 2 * EXT;
    const eidx = (x, y) => (y + EXT) * E + (x + EXT);
    const forTiles = (fn) => { for (let y = -EXT; y < N + EXT; y++) for (let x = -EXT; x < N + EXT; x++) fn(x, y); };
    // Rozmycia robimy w ćwierci rozdzielczości i skalujemy w górę: 16× mniej pikseli, wynik i tak jest miękki.
    const LK = 0.25;
    const LW = Math.ceil(W * LK);
    const LH = Math.ceil(H * LK);
    const lowCanvas = () => {
      const c = document.createElement('canvas');
      c.width = LW;
      c.height = LH;
      return c;
    };
    const lowWorld = (c) => c.setTransform(scale * LK, 0, 0, scale * LK, -minX * scale * LK, -minY * scale * LK);
    const softLayer = (draw, blurPx) => {
      const L = lowCanvas();
      const l = L.getContext('2d');
      lowWorld(l);
      draw(l);
      const B = lowCanvas();
      const b = B.getContext('2d');
      b.filter = `blur(${Math.max(0.5, blurPx * scale * LK).toFixed(2)}px)`;
      b.drawImage(L, 0, 0);
      return B;
    };
    const putLayer = (B, alpha = 1, op = 'source-over') => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = op;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(B, 0, 0, W, H);
      ctx.restore();
    };
    // Warstwa pasa za tylnymi krawędziami (płótno BW x BH, 1 piksel = BS pikseli świata): tylko jego prostokąt.
    const BS = 8;
    const bandY1 = Math.min(maxY, Math.max(-minX, maxX) / 2 + 72);
    const BW = Math.ceil((maxX - minX) / BS);
    const BH = Math.ceil((bandY1 - minY) / BS);
    const putBand = (B, alpha = 1) => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = alpha;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(B, 0, 0, BW, BH, 0, 0, BW * BS * scale, BH * BS * scale);
      ctx.restore();
    };

    // Odległość morza od lądu (głębia wody), na całym rozszerzonym obszarze.
    const depth = new Float32Array(E * E).fill(99);
    {
      const q = [];
      forTiles((x, y) => { if (!wet(at(x, y))) { depth[eidx(x, y)] = 0; q.push([x, y]); } });
      for (let i = 0; i < q.length; i++) {
        const [x, y] = q[i];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < -EXT || ny < -EXT || nx >= N + EXT || ny >= N + EXT) continue;
          const j = eidx(nx, ny);
          if (depth[j] > depth[eidx(x, y)] + 1) { depth[j] = depth[eidx(x, y)] + 1; q.push([nx, ny]); }
        }
      }
    }
    // ---------- brzeg z ciągłej krzywej ----------
    // Tam, gdzie pola przy brzegu są dokładnie takie, jakie wyznacza sama krzywa coast (bez portu, pomostów
    // i placów), ląd, piasek, mokry piasek, woda, płycizna i piana biegną po krzywej (tablica co 1/8 pola, jak
    // na dalekim planie) z lekką falą z szumu, a nie po schodkach pól: przy brzegu ukośnym do siatki schodki
    // dawały równy „ząbkowany” brzeg co jedno pole. Rodzaje pól (logika gry) zostają bez zmian; port i przystań
    // łodzi dalej idą po polach. Granica morza wg środków pól: gx = coast(gy − 0.5) + 0.5 (jak przy seaAt pola).
    const shoreWob = (gy) => (vn(gy / 2.7, 3.3, 83) - 0.5) * 0.36 + (vn(gy / 1.1, 8.1, 84) - 0.5) * 0.1;
    const shoreTable = (gA, gB, fn) => {
      const T = new Float32Array(Math.ceil((gB - gA) * 8) + 2);
      for (let i = 0; i < T.length; i++) T[i] = fn(gA + i / 8);
      return (gy) => {
        const u = Math.min(T.length - 1.001, Math.max(0, (gy - gA) * 8));
        const i = Math.floor(u);
        return T[i] + (T[i + 1] - T[i]) * (u - i);
      };
    };
    const SEA = coast ? shoreTable(-EXT - 4, N + EXT + 4, (gy) => coast(gy - 0.5) + 0.5 + shoreWob(gy)) : null;
    // granica piasku i trawy: pas ok. 1.4 pola (jak pola piasku) o zmiennej szerokości
    const SAND = coast ? shoreTable(-EXT - 4, N + EXT + 4, (gy) => SEA(gy) - 1.4 + (vn(gy / 3.4, 5.9, 85) - 0.5) * 0.7) : null;
    const natB = new Uint8Array(E); // rząd y + EXT idzie po krzywej
    const bandA = new Int16Array(E); // w takim rzędzie pola [bandA, bandD) maluje krzywa
    const bandD = new Int16Array(E);
    if (coast) {
      const okRow = new Uint8Array(E);
      for (let y = -EXT; y < N + EXT; y++) {
        let lo = Infinity;
        let hi = -Infinity;
        for (let k = 0; k <= 8; k++) {
          lo = Math.min(lo, SAND(y + k / 8));
          hi = Math.max(hi, SEA(y + k / 8));
        }
        const d = Math.ceil(hi) + 1;
        // Pola pasa: morze dokładnie z krzywej; na lądzie piasek tam, gdzie wyznacza go krzywa, dalej trawa
        // albo skała. Inne pole (uprawne, plac, nabrzeże) przesuwa początek pasa za siebie — maluje się po swoich
        // polach; między nim a wodą musi jednak zostać plaża (inaczej rząd idzie po polach, jak port).
        let a = Math.floor(lo) - 1;
        const c = coast(y);
        let ok = true;
        for (let x = a; x <= Math.max(d, Math.floor(c) + 2) && ok; x++) {
          if (x < -EXT || x >= N + EXT) continue;
          const t = at(x, y);
          if (wet(t) !== x > c) ok = false;
          else if (!wet(t) && !(x + 1.4 > c ? t === 'sand' : t === 'grass' || t === 'outRock' || t === 'rock')) a = x + 1;
        }
        for (let k = 0; k <= 8 && ok; k++) if (SEA(y + k / 8) < a + 0.6) ok = false;
        bandA[y + EXT] = a;
        bandD[y + EXT] = d;
        okRow[y + EXT] = ok ? 1 : 0;
      }
      // z zapasem dwóch rzędów od portu i pomostów
      for (let r = 0; r < E; r++) {
        let ok = 1;
        for (let q = Math.max(0, r - 2); q <= Math.min(E - 1, r + 2); q++) ok &= okRow[q];
        natB[r] = ok;
      }
    }
    const natRow = (y) => y >= -EXT && y < N + EXT && natB[y + EXT] === 1;
    const inBand = (x, y) => natRow(y) && x >= bandA[y + EXT] && x < bandD[y + EXT];
    // Wielokąt między x = fL(gy) i x = fR(gy) dla gy z [y, y + 1] (co 1/8 pola), w rzucie; grow — zakładka.
    // Zwraca obrys w pikselach świata [x0, y0, x1, y1].
    const strip = (path, y, fL, fR, grow = 0) => {
      const L = [];
      const Rt = [];
      for (let k = 0; k <= 8; k++) {
        const gy = k === 0 ? y - grow : k === 8 ? y + 1 + grow : y + k / 8;
        const a = fL(gy) - grow;
        const b = Math.max(a, fR(gy) + grow);
        L.push(iso(a, gy));
        Rt.push(iso(b, gy));
      }
      const pts = L.concat(Rt.reverse());
      path.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) path.lineTo(pts[i][0], pts[i][1]);
      path.closePath();
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (const [px, py] of pts) {
        x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py);
      }
      return [x0, y0, x1, y1];
    };
    // Pasy rodzajów nawierzchni w rzędach „po krzywej”: trawa | plaża | woda. Plaża jak dotąd pola piasku przy
    // wodzie: faktura mokrego piasku (osobny pas „piasku” rozciągałby kosztowną maskę wzdłuż całego brzegu).
    const strips = {};
    for (let y = -EXT; y < N + EXT; y++) {
      if (!natRow(y)) continue;
      const a = bandA[y + EXT];
      const d = bandD[y + EXT];
      const sandL = (gy) => Math.max(a, SAND(gy));
      (strips.grass ||= []).push([y, () => a, sandL]);
      (strips.wetSand ||= []).push([y, sandL, SEA]);
      (strips.water ||= []).push([y, SEA, () => d]);
    }
    const low = noiseCanvas(64, seed + 1);
    const lowG = low.getContext('2d').getImageData(0, 0, 64, 64).data;
    const lowAt = (x, y) => lowG[((((Math.floor(y * 1.6) % 64) + 64) % 64) * 64 + (((Math.floor(x * 1.6) % 64) + 64) % 64)) * 4] / 255;
    const fieldKind = new Map();
    for (const f of fields) {
      const [fx, fy, fw, fd] = f.rect;
      for (let y = fy; y < fy + fd; y++) for (let x = fx; x < fx + fw; x++) fieldKind.set(eidx(x, y), f.kind === 'vine' ? 'vineyard' : 'wheat');
    }

    // Kształt lądu (do przycinania); w rzędach „po krzywej” brzeg lądu idzie po krzywej.
    const land = new Path2D();
    forTiles((x, y) => {
      if (wet(at(x, y)) || inBand(x, y)) return;
      quad(land, x, y);
    });
    for (let y = -EXT; y < N + EXT; y++) if (natRow(y)) strip(land, y, () => bandA[y + EXT], SEA);

    let dirtPattern = null;
    let foamPattern = null;
    const farCol = { ...LOOK.far };
    const meanColor = (src) => {
      if (!src) return null;
      try {
        const c = document.createElement('canvas');
        c.width = c.height = 32;
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        g.drawImage(src, 0, 0, 32, 32);
        const d = g.getImageData(0, 0, 32, 32).data;
        let r = 0;
        let gg = 0;
        let b = 0;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 8) continue;
          r += d[i];
          gg += d[i + 1];
          b += d[i + 2];
          n++;
        }
        return n ? [r / n, gg / n, b / n] : null;
      } catch (e) {
        return null;
      }
    };
    if (TX) {
      // ---------- wersja z fakturami ----------
      const nearWater = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => {
        const t = at(x + dx, y + dy);
        return t === 'sea' || t === 'pier';
      });
      const classOf = (x, y) => {
        const t = at(x, y);
        if (wet(t)) return depth[eidx(x, y)] > 2 ? 'deepWater' : 'water';
        if (t === 'outRock') return 'grass'; // podgórza: łąka; piarg i skała idą maskami pasa (bez kafelków)
        if (t === 'rock' && (x < 1 || y < 1) && x + y > 6) return 'grass'; // skalny pas krawędzi też z masek
        if (t === 'sand') return nearWater(x, y) ? 'wetSand' : 'sand';
        if (t === 'dirt') return 'dirt';
        if (t === 'rock') return 'rock';
        if (t === 'paved' || t === 'agora') return 'paving';
        if (t === 'quay') return 'quay';
        if (t === 'field') return fieldKind.get(eidx(x, y)) || 'wheat';
        return 'grass'; // sucha trawa idzie niżej ciągłą maską szumu, nie kafelkami
      };
      const tex = {};
      const pattern = (c, name) => {
        if (!(name in tex)) {
          try { tex[name] = typeof TX[name] === 'function' ? TX[name](seed) : null; } catch (e) { console.error('[terrain] faktura', name, e); tex[name] = null; }
        }
        if (!tex[name]) return null;
        const p = c.createPattern(tex[name], 'repeat');
        // Faktura gęstsza niż 1 px na 1 px świata (texScale): wzór pomniejszony, okres w świecie bez zmian.
        const d = Number(tex[name].texScale) || 1;
        if (p && d !== 1 && typeof p.setTransform === 'function' && typeof DOMMatrix === 'function') p.setTransform(new DOMMatrix([1 / d, 0, 0, 1 / d, 0, 0]));
        return p;
      };
      toWorld(ctx);
      // Pola wg rodzaju nawierzchni; w rzędach „po krzywej” pas przy brzegu zamiast pól dają pasy (strips).
      const tiles = {};
      forTiles((x, y) => { if (!inBand(x, y)) (tiles[classOf(x, y)] ||= []).push([x, y]); });
      const has = (name) => (tiles[name] && tiles[name].length) || (strips[name] && strips[name].length);
      const sbox = {}; // obrys pasów rodzaju (piksele świata)
      const classPath = (name, grow = 0) => {
        const path = new Path2D();
        for (const [x, y] of tiles[name] || []) quad(path, x - grow, y - grow, 1 + 2 * grow, 1 + 2 * grow);
        for (const [y, fL, fR] of strips[name] || []) {
          const b = strip(path, y, fL, fR, grow);
          const o = (sbox[name] ||= [Infinity, Infinity, -Infinity, -Infinity]);
          o[0] = Math.min(o[0], b[0]); o[1] = Math.min(o[1], b[1]); o[2] = Math.max(o[2], b[2]); o[3] = Math.max(o[3], b[3]);
        }
        return path;
      };
      // Twardy podkład: każda nawierzchnia najpierw ostro na swoich polach (lekko na zakładkę — bez szczelin między polami).
      for (const name of ORDER) {
        if (!has(name)) continue;
        const pat = pattern(ctx, name);
        ctx.fillStyle = pat || (name === 'deepWater' ? LOOK.fill.deepWater : LOOK.fill.other);
        ctx.fill(classPath(name, 0.03));
      }
      // Trawniki przy bruku: cień kontaktowy na kamieniu wzdłuż krawędzi (zanim trawa miękko na nią zajdzie),
      // a sam brzeg trawy nieregularny — kępki wychodzą na bruk, gdzieniegdzie bruk wcina się w trawę (±0.15 pola).
      const hard = (x, y) => {
        const c = inMap(x, y) ? classOf(x, y) : '';
        return c === 'paving' || c === 'quay';
      };
      const aoPath = new Path2D();
      const tufts = [];
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          if (classOf(x, y) !== 'grass') continue;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (!hard(x + dx, y + dy)) continue;
            // wspólna krawędź pola trawy i bruku
            const ax = dx === 1 ? x + 1 : x;
            const ay = dy === 1 ? y + 1 : y;
            const bx = dx ? ax : ax + 1;
            const by = dy ? ay : ay + 1;
            const [p0, p1] = [iso(ax, ay), iso(bx, by)];
            aoPath.moveTo(p0[0], p0[1]);
            aoPath.lineTo(p1[0], p1[1]);
            for (let k = 0; k < 3; k++) {
              const r = R();
              const t = (k + 0.2 + R() * 0.6) / 3;
              const off = (R() - 0.35) * 0.15;
              tufts.push([ax + (bx - ax) * t + dx * off, ay + (by - ay) * t + dy * off, 0.07 + r * 0.1, R() < 0.68 ? 1 : -1]);
            }
          }
        }
      }
      if (LOOK.edgeAO) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = LOOK.edgeAO[0];
        ctx.lineWidth = LOOK.edgeAO[1];
        ctx.stroke(aoPath);
        ctx.strokeStyle = LOOK.edgeAO[2];
        ctx.lineWidth = LOOK.edgeAO[3];
        ctx.stroke(aoPath);
        ctx.restore();
      }
      const Q = document.createElement('canvas');
      Q.width = W;
      Q.height = H;
      const q = Q.getContext('2d');
      const Ml = lowCanvas();
      const ml = Ml.getContext('2d');
      const Mb = lowCanvas();
      const mb = Mb.getContext('2d');
      // Ciągła maska suchej trawy w pikselach świata (kilka skal, zawinięta domena) — plamy bez kafelków.
      const dryMask = () => {
        const F = lowCanvas();
        const fg = F.getContext('2d');
        const img = fg.createImageData(LW, LH);
        const wpx = 1 / (scale * LK);
        for (let yy = 0; yy < LH; yy++) {
          for (let xx = 0; xx < LW; xx++) {
            img.data[(yy * LW + xx) * 4 + 3] = dryA(dryV(xx * wpx, yy * wpx * 2)) * 255;
          }
        }
        fg.putImageData(img, 0, 0);
        return F;
      };
      // Nakłada fakturę przez rozmytą maskę niskiej rozdzielczości (Mb) w prostokącie płótna bx..bx+bw.
      const applyLow = (pat, bx, by, bw, bh) => {
        q.setTransform(1, 0, 0, 1, 0, 0);
        q.globalCompositeOperation = 'source-over';
        q.clearRect(bx, by, bw, bh);
        q.imageSmoothingEnabled = true;
        q.imageSmoothingQuality = 'high';
        q.drawImage(Mb, bx * LK, by * LK, bw * LK, bh * LK, bx, by, bw, bh);
        q.globalCompositeOperation = 'source-in';
        toWorld(q);
        q.fillStyle = pat;
        q.fillRect(minX + bx / scale, minY + by / scale, bw / scale, bh / scale);
        q.setTransform(1, 0, 0, 1, 0, 0);
        q.globalCompositeOperation = 'source-over';
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(Q, bx, by, bw, bh, bx, by, bw, bh);
      };
      for (const name of ORDER) {
        if (!has(name) || BLUR[name] <= 2 || (name === 'deepWater' && !has('water'))) continue;
        const pat = pattern(q, name);
        if (!pat) continue;
        let [x0, y0, x1, y1] = sbox[name] || [Infinity, Infinity, -Infinity, -Infinity];
        for (const [x, y] of tiles[name] || []) {
          for (const [px, py] of [iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)]) {
            x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py);
          }
        }
        const r = BLUR[name] * scale;
        const bx = Math.max(0, Math.floor((x0 - minX) * scale - r * 3 - 4));
        const by = Math.max(0, Math.floor((y0 - minY) * scale - r * 3 - 4));
        const bw = Math.min(W, Math.ceil((x1 - minX) * scale + r * 3 + 4)) - bx;
        const bh = Math.min(H, Math.ceil((y1 - minY) * scale + r * 3 + 4)) - by;
        if (bw <= 0 || bh <= 0) continue;
        ml.setTransform(1, 0, 0, 1, 0, 0);
        ml.clearRect(0, 0, LW, LH);
        lowWorld(ml);
        ml.fillStyle = '#fff';
        ml.fill(classPath(name, 0.02));
        if (name === 'grass' && LOOK.tufts && tufts.length) {
          for (const sign of [1, -1]) {
            ml.globalCompositeOperation = sign > 0 ? 'source-over' : 'destination-out';
            ml.beginPath();
            for (const [gx, gy, r, sg] of tufts) {
              if (sg !== sign) continue;
              const [px, py] = iso(gx, gy);
              ml.moveTo(px + r * 44, py);
              ml.ellipse(px, py, r * 44, r * 22, 0, 0, Math.PI * 2);
            }
            ml.fill();
          }
          ml.globalCompositeOperation = 'source-over';
        }
        mb.setTransform(1, 0, 0, 1, 0, 0);
        mb.clearRect(0, 0, LW, LH);
        mb.filter = `blur(${(r * LK).toFixed(2)}px)`;
        mb.drawImage(Ml, 0, 0);
        mb.filter = 'none';
        applyLow(pat, bx, by, bw, bh);
        if (name === 'grass') {
          // Sucha trawa: maska szumu przecięta z maską łąki.
          const pd = pattern(q, 'dryGrass');
          if (pd) {
            mb.globalCompositeOperation = 'destination-in';
            mb.drawImage(dryMask(), 0, 0);
            mb.globalCompositeOperation = 'source-over';
            applyLow(pd, bx, by, bw, bh);
          }
        }
      }
      // Podgórze: piarg i skała z faktury skały przez maskę pasa.
      {
        const pr = BAND.scree ? pattern(q, 'rock') : null;
        if (pr) {
          mb.setTransform(1, 0, 0, 1, 0, 0);
          mb.clearRect(0, 0, LW, LH);
          mb.imageSmoothingEnabled = true;
          mb.imageSmoothingQuality = 'high';
          mb.drawImage(band().stone, 0, 0, BW, BH, 0, 0, BW * BS * scale * LK, BH * BS * scale * LK);
          applyLow(pr, 0, 0, W, Math.min(H, Math.ceil(BH * BS * scale)));
        }
      }
      dirtPattern = LOOK.road.texture ? pattern(ctx, LOOK.road.texture) : null;
      foamPattern = LOOK.foam?.texture ? pattern(ctx, LOOK.foam.texture) : null;
      // Średnie barwy faktur — z nich maluje się daleki plan, żeby szew był niewidoczny.
      for (const [k, name] of [['grass', 'grass'], ['dry', 'dryGrass'], ['rock', 'rock'], ['sand', 'sand'], ['water', 'water'], ['deep', 'deepWater']]) {
        const c = meanColor(tex[name]);
        if (c) farCol[k] = c;
      }
    } else {
      // ---------- wersja bez faktur ----------
      const NT = LOOK.noTex;
      const bg = ctx.createRadialGradient(W / 2, H * 0.45, 50, W / 2, H * 0.45, Math.max(W, H) * 0.7);
      bg.addColorStop(0, NT.bg[0]);
      bg.addColorStop(1, NT.bg[1]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      putLayer(softLayer((b) => {
        forTiles((x, y) => {
          const t = at(x, y);
          const n = (lowAt(x, y) + lowAt(x + 0.5, y + 0.5)) / 2;
          let c;
          if (wet(t)) c = mix(NT.wet[0], NT.wet[1], Math.min(1, (depth[eidx(x, y)] - 1) / 5));
          else if (t === 'sand') c = mix(NT.sand[0], NT.sand[1], n);
          else if (t === 'dirt') c = mix(NT.dirt[0], NT.dirt[1], n);
          else if (t === 'rock' && !(x < 1 || y < 1)) c = mix(NT.rock[0], NT.rock[1], n);
          else if (t === 'paved' || t === 'agora' || t === 'quay') c = NT.paved;
          else if (t === 'field') c = NT.field;
          else c = n < 0.5 ? mix(NT.grass[0], NT.grass[1], n * 2) : mix(NT.grass[1], NT.grass[2], (n - 0.5) * 2);
          b.fillStyle = c;
          b.beginPath();
          quad(b, x - 0.02, y - 0.02, 1.04, 1.04);
          b.fill();
        });
      }, 7));
      toWorld(ctx);
      ctx.save();
      ctx.clip(land);
      ctx.globalCompositeOperation = 'soft-light';
      ctx.globalAlpha = NT.noise;
      ctx.fillStyle = ctx.createPattern(noiseCanvas(256, seed + 2), 'repeat');
      ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
      ctx.restore();
      const dark = new Path2D();
      const light = new Path2D();
      forTiles((x, y) => {
        if (at(x, y) !== 'grass') return;
        for (let i = 0; i < 12; i++) {
          const [px, py] = iso(x + R(), y + R());
          const p = R() > 0.45 ? dark : light;
          p.moveTo(px, py);
          p.lineTo(px + (R() - 0.5) * 2.2, py - 2 - R() * 3.5);
        }
      });
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = NT.tuftDark;
      ctx.stroke(dark);
      ctx.strokeStyle = NT.tuftLight;
      ctx.stroke(light);
      // podgórze: piarg i skała z maski pasa (kolor skały)
      if (BAND.scree) {
        const st = document.createElement('canvas');
        st.width = BW;
        st.height = BH;
        const sg = st.getContext('2d');
        sg.drawImage(band().stone, 0, 0);
        sg.globalCompositeOperation = 'source-in';
        sg.fillStyle = NT.scree;
        sg.fillRect(0, 0, BW, BH);
        putBand(st, 0.9);
      }
    }

    // Miedze wokół pól: miękki, ciemniejszy pas zamiast konturu.
    if (LOOK.fieldEdge) {
      putLayer(softLayer((l) => {
        l.strokeStyle = LOOK.fieldEdge;
        l.lineWidth = 4;
        for (const f of fields) {
          const [fx, fy, fw, fd] = f.rect;
          l.beginPath();
          quad(l, fx + 0.05, fy + 0.05, fw - 0.1, fd - 0.1);
          l.stroke();
        }
      }, 2.5), 0.7);
    }

    // Lasy i makia na podgórzach za tylnymi krawędziami: miękkie, ciemne plamy koron (dalej ciągną się na dalekim planie).
    if (BAND.forest) putBand(band().forest);

    // Drogi: ubita ziemia z nierównym brzegiem, dwie koleiny i pas trawy pośrodku. Koniec drogi w łące zwęża się
    // i ginie w trawie (ok. 1 pole); tam, gdzie droga wchodzi na bruk, plac albo ubitą ziemię, zostaje szersze,
    // wydeptane przedpole zamiast uciętej „deski”.
    const offsetPath = (p, d) => p.map((pt, i) => {
      const a = p[Math.max(0, i - 1)];
      const b = p[Math.min(p.length - 1, i + 1)];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [pt[0] - ((b[1] - a[1]) / L) * d, pt[1] + ((b[0] - a[0]) / L) * d];
    });
    // Wstęga o zmiennej szerokości ws[i] wzdłuż łamanej (części o szerokości 0 pomijamy: przerwy).
    const ribbon = (path, p, ws) => {
      const Lf = offsetPath(p, 0.5);
      let start = -1;
      for (let i = 0; i <= p.length; i++) {
        const on = i < p.length && ws[i] > 0.2;
        if (on && start < 0) start = Math.max(0, i - 1);
        if (!on && start >= 0) {
          const end = Math.min(p.length - 1, i);
          const side = (k, sg) => {
            const dx = Lf[k][0] - p[k][0];
            const dy = Lf[k][1] - p[k][1];
            return [p[k][0] + dx * ws[k] * sg, p[k][1] + dy * ws[k] * sg];
          };
          const a = side(start, 1);
          path.moveTo(a[0], a[1]);
          for (let k = start + 1; k <= end; k++) path.lineTo(...side(k, 1));
          for (let k = end; k >= start; k--) path.lineTo(...side(k, -1));
          path.closePath();
          start = -1;
        }
      }
    };
    const arcLen = (p) => {
      const s = [0];
      for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      return s;
    };
    const roadPaths = [];
    const aprons = [];
    for (const r of roads) {
      if (r.length < 2) continue;
      const p = chaikin(r.map(([gx, gy]) => iso(gx, gy)), 2);
      // koniec „otwarty”: ostatnie pole drogi leży na łące (droga nie wchodzi na żadną nawierzchnię)
      const open = [r[0], r[r.length - 1]].map(([gx, gy]) => {
        const t = at(Math.floor(gx), Math.floor(gy));
        return t === 'grass' || t === 'outRock';
      });
      const s = arcLen(p);
      const total = s[s.length - 1];
      const taper = s.map((v) => Math.min(open[0] ? 0.12 + 0.88 * ss(0, 36, v) : 1, open[1] ? 0.12 + 0.88 * ss(0, 36, total - v) : 1));
      roadPaths.push({ p, taper });
      for (const e of [0, 1]) if (!open[e]) aprons.push(e ? p[p.length - 1] : p[0]);
    }
    const RD = LOOK.road;
    const roadPath = new Path2D();
    const edgePath = new Path2D();
    for (const { p, taper } of roadPaths) {
      roadPath.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) roadPath.lineTo(p[i][0], p[i][1]);
      ribbon(edgePath, p, taper.map((t, i) => t * RD.edge * (0.86 + 0.28 * vn(i * 0.37, 7.7, 61))));
    }
    putLayer(softLayer((l) => {
      l.lineCap = 'round';
      l.lineJoin = 'round';
      l.strokeStyle = RD.shoulder;
      l.lineWidth = RD.shoulderWidth;
      for (const { p, taper } of roadPaths) {
        const w = new Path2D();
        ribbon(w, p, taper.map((t) => t * RD.shoulderWidth));
        l.fillStyle = l.strokeStyle;
        l.fill(w);
      }
      // wydeptane przedpola przy wejściu na nawierzchnię
      l.fillStyle = RD.apron;
      for (const [x, y] of aprons) {
        l.beginPath();
        l.ellipse(x, y, 30, 16, 0, 0, Math.PI * 2);
        l.fill();
      }
    }, 4));
    toWorld(ctx);
    ctx.save();
    ctx.fillStyle = dirtPattern || RD.fill;
    // przedpola: ziemia warstwami, coraz gęściej ku środkowi, o poszarpanym obrysie
    for (const [x, y] of aprons) {
      for (const [k, a] of [[1, 0.3], [0.78, 0.3], [0.55, 0.35]]) {
        ctx.globalAlpha = a;
        ctx.beginPath();
        for (let i = 0; i < 14; i++) {
          const an = (i / 14) * Math.PI * 2;
          const rr = k * (0.8 + 0.4 * vn(x / 9 + Math.cos(an) * 1.3, y / 9 + Math.sin(an) * 1.3, 62));
          const px = x + Math.cos(an) * 27 * rr;
          const py = y + Math.sin(an) * 14 * rr;
          if (i) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = RD.edgeAlpha;
    ctx.fill(edgePath);
    ctx.globalAlpha = 1;
    const body = new Path2D();
    for (const { p, taper } of roadPaths) ribbon(body, p, taper.map((t) => t * RD.width));
    ctx.fill(body);
    ctx.restore();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = RD.rutWidth;
    if (RD.ruts) ctx.strokeStyle = RD.ruts;
    // koleiny i pas trawy kończą się przed zwężeniem
    const inner = (p, taper) => {
      let a = 0;
      let b = p.length - 1;
      while (a < b && taper[a] < 0.8) a++;
      while (b > a && taper[b] < 0.8) b--;
      return p.slice(a, b + 1);
    };
    for (const { p, taper } of RD.ruts ? roadPaths : []) {
      const pi = inner(p, taper);
      if (pi.length < 2) continue;
      for (const d of [-RD.rutOffset, RD.rutOffset]) {
        const o = offsetPath(pi, d);
        ctx.beginPath();
        ctx.moveTo(o[0][0], o[0][1]);
        for (let i = 1; i < o.length; i++) ctx.lineTo(o[i][0], o[i][1]);
        ctx.stroke();
      }
    }
    ctx.setLineDash(RD.stripDash || []);
    ctx.lineWidth = RD.stripWidth;
    if (RD.strip) ctx.strokeStyle = RD.strip;
    for (const { p, taper } of RD.strip ? roadPaths : []) {
      const pi = inner(p, taper);
      if (pi.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(pi[0][0], pi[0][1]);
      for (let i = 1; i < pi.length; i++) ctx.lineTo(pi[i][0], pi[i][1]);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Brzeg: krawędzie ląd/woda łączymy w linie i wygładzamy (bez schodków po kafelkach).
    const edges = [];
    const coastal = (t) => t === 'sea' || t === 'pier';
    forTiles((x, y) => {
      if (wet(at(x, y))) return;
      if (coastal(at(x + 1, y))) edges.push([[x + 1, y], [x + 1, y + 1]]);
      if (coastal(at(x - 1, y))) edges.push([[x, y], [x, y + 1]]);
      if (coastal(at(x, y + 1))) edges.push([[x, y + 1], [x + 1, y + 1]]);
      if (coastal(at(x, y - 1))) edges.push([[x, y], [x + 1, y]]);
    });
    const ck = ([x, y]) => (x + 64) * 4096 + (y + 64);
    const byCorner = new Map();
    edges.forEach((e, i) => { for (const c of e) { const k = ck(c); if (!byCorner.has(k)) byCorner.set(k, []); byCorner.get(k).push(i); } });
    const used = new Uint8Array(edges.length);
    const shore = new Path2D();
    const shoreLines = [];
    // Odcinki linii brzegu w rzędach „po krzywej”: zamiast narożników pól — krzywa co 1/8 pola. Na styku
    // z brzegiem z pól (port) krzywa zaczyna się w ostatnim narożniku i dochodzi do siebie na 1.5 pola.
    const natCorner = ([, cy]) => (natRow(cy - 1) || cy - 1 < -EXT) && (natRow(cy) || cy >= N + EXT);
    const curveLine = (line) => {
      if (!SEA) return line;
      const out = [];
      let i = 0;
      while (i < line.length) {
        if (!natCorner(line[i])) {
          out.push(line[i++]);
          continue;
        }
        let j = i;
        while (j + 1 < line.length && natCorner(line[j + 1])) j++;
        const g0 = line[i][1];
        const g1 = line[j][1];
        const dir = Math.sign(g1 - g0);
        let mono = dir !== 0 && Math.abs(g1 - g0) >= 2;
        for (let k = i; k < j && mono; k++) if ((line[k + 1][1] - line[k][1]) * dir < 0) mono = false;
        if (!mono) {
          for (let k = i; k <= j; k++) out.push(line[k]);
        } else {
          const off0 = i > 0 ? line[i][0] - SEA(g0) : 0;
          const off1 = j < line.length - 1 ? line[j][0] - SEA(g1) : 0;
          const n = Math.round(Math.abs(g1 - g0) * 8);
          for (let k = 0; k <= n; k++) {
            const gy = g0 + (dir * k) / 8;
            out.push([SEA(gy) + off0 * (1 - ss(0, 1.5, Math.abs(gy - g0))) + off1 * (1 - ss(0, 1.5, Math.abs(g1 - gy))), gy]);
          }
        }
        i = j + 1;
      }
      return out;
    };
    for (let i = 0; i < edges.length; i++) {
      if (used[i]) continue;
      used[i] = 1;
      const line = [edges[i][0], edges[i][1]];
      for (const atEnd of [true, false]) {
        for (;;) {
          const tip = atEnd ? line[line.length - 1] : line[0];
          const next = (byCorner.get(ck(tip)) || []).find((j) => !used[j]);
          if (next === undefined) break;
          used[next] = 1;
          const e = edges[next];
          const other = ck(e[0]) === ck(tip) ? e[1] : e[0];
          if (atEnd) line.push(other);
          else line.unshift(other);
        }
      }
      const pts = chaikin(curveLine(line).map(([x, y]) => iso(x, y)), 3);
      shore.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) shore.lineTo(pts[k][0], pts[k][1]);
      shoreLines.push(pts);
    }
    // Płycizna: szeroki pas turkusu nad piaszczystym dnem, od brzegu ku głębi (kilka tonów), tylko po stronie wody.
    if (LOOK.shallows?.length) {
      putLayer(softLayer((l) => {
        for (const [w, c] of LOOK.shallows) {
          l.strokeStyle = c;
          l.lineWidth = w;
          l.stroke(shore);
        }
        l.globalCompositeOperation = 'destination-out';
        l.fill(land);
        l.globalCompositeOperation = 'source-over';
      }, 8));
    }
    // Mokry piasek: ciemniejszy pas ok. 0.3 pola po stronie lądu.
    if (LOOK.wetEdge?.length) {
      putLayer(softLayer((l) => {
        for (const [w, c] of LOOK.wetEdge) {
          l.strokeStyle = c;
          l.lineWidth = w;
          l.stroke(shore);
        }
        l.globalCompositeOperation = 'destination-in';
        l.fill(land);
        l.globalCompositeOperation = 'source-over';
      }, 3));
    }
    toWorld(ctx);
    // Piana: koronka z faktury we wstędze o zmiennej szerokości (3–12) z przerwami — nigdy równy biały kontur.
    const FO = LOOK.foam;
    if (FO) {
      const fp = new Path2D();
      shoreLines.forEach((pts, li) => {
        const s = arcLen(pts);
        ribbon(fp, pts, s.map((v) => {
          const n = vn(v / 52, li * 7.3, 71) * 0.7 + vn(v / 15, li * 7.3 + 3, 72) * 0.3;
          return 12 * Math.pow(Math.min(1, Math.max(0, (n - 0.36) / 0.6)), 0.8);
        }));
      });
      ctx.save();
      ctx.globalAlpha = foamPattern ? FO.alpha[0] : FO.alpha[1];
      ctx.fillStyle = foamPattern || FO.color;
      ctx.fill(fp);
      ctx.restore();
      ctx.save();
      for (const [dash, a, w] of FO.dashes || []) {
        ctx.setLineDash(dash);
        ctx.strokeStyle = `rgba(${FO.dashRGB},${a})`;
        ctx.lineWidth = w;
        ctx.stroke(shore);
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Własne szczegóły motywu (look.paintUnder pod cieniami, look.paintExtra na końcu) we współrzędnych świata.
    const lookInfo = { N, iso, at, roads: roadPaths, shoreLines, shore, land, fields, vn, R, minX, minY, W, H, scale, coast, sea: SEA, sand: SAND };
    const lookPaint = (name) => {
      if (typeof LOOK[name] !== 'function') return;
      toWorld(ctx);
      ctx.save();
      try {
        LOOK[name](ctx, lookInfo);
      } catch (e) {
        console.error(`[terrain] ${name}`, e);
      }
      ctx.restore();
    };
    lookPaint('paintUnder');

    // Miękkie cienie budynków i drzew (cień kontaktowy daje głębię).
    putLayer(softLayer((l) => {
      for (const sh of shadows) {
        l.fillStyle = `rgba(${LOOK.shadowRGB},${sh.a ?? 0.28})`;
        l.beginPath();
        sh.pts.forEach(([gx, gy], i) => {
          const [px, py] = iso(gx, gy);
          if (i) l.lineTo(px, py);
          else l.moveTo(px, py);
        });
        l.closePath();
        l.fill();
      }
    }, 9));
    putLayer(softLayer((l) => {
      for (const b of blobs) {
        const [px, py] = iso(b.gx, b.gy);
        l.fillStyle = `rgba(${LOOK.shadowRGB},${b.a ?? 0.3})`;
        l.beginPath();
        l.ellipse(px, py, b.rx, b.ry, 0, 0, Math.PI * 2);
        l.fill();
      }
    }, 4));

    // Mgiełka w oddali: teren za tylnymi krawędziami mapy blednie (ta sama funkcja co na dalekim planie i w górach).
    if (BAND.haze) putBand(band().haze);

    // Własne szczegóły motywu nad wszystkim (np. podziałka na drogach) i laserunek całego płótna.
    lookPaint('paintExtra');
    const tint = (c, w, h) => {
      const t = LOOK.tint;
      if (!t || !t.color) return;
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = t.op || 'source-atop';
      c.globalAlpha = t.alpha ?? 0.3;
      c.fillStyle = t.color;
      c.fillRect(0, 0, w, h);
      c.restore();
    };
    tint(ctx, W, H);

    // Daleki plan: każdy piksel liczony wprost ze współrzędnych świata (mała rozdzielczość, płótno skaluje przeglądarka).
    function paintFar({ x0, y0, x1, y1, scale: FS = 1 / 16 }) {
      const FW = Math.ceil((x1 - x0) * FS);
      const FH = Math.ceil((y1 - y0) * FS);
      const fc = document.createElement('canvas');
      fc.width = FW;
      fc.height = FH;
      const fg = fc.getContext('2d');
      const img = fg.createImageData(FW, FH);
      const D = img.data;
      const C = farCol;
      // Granica morza z tablicy (co 1/8 pola, liniowo między węzłami; ta sama co na płótnie głównym, z falą):
      // setki tysięcy pikseli pytają o nią.
      let coastAt = () => Infinity;
      if (coast) {
        const gyA = Math.floor(((y0 / 16) - (x1 / 32)) / 2) - 2;
        const gyB = Math.ceil(((y1 / 16) - (x0 / 32)) / 2) + 2;
        const CT = new Float32Array((gyB - gyA) * 8 + 2);
        for (let i = 0; i < CT.length; i++) CT[i] = coast(gyA + i / 8 - 0.5) + 0.5 + shoreWob(gyA + i / 8);
        coastAt = (gy) => {
          const u = Math.min(CT.length - 1.001, Math.max(0, (gy - gyA) * 8));
          const i = Math.floor(u);
          return CT[i] + (CT[i + 1] - CT[i]) * (u - i);
        };
      }
      const gxOf = (X, Y) => (X / 32 + Y / 16) / 2;
      const gyOf = (X, Y) => (Y / 16 - X / 32) / 2;
      const hp = coarse(FW, FH, 4, (i, j) => {
        const X = x0 + (i + 0.5) / FS;
        const Y = y0 + (j + 0.5) / FS;
        return hazeP(vn, gxOf(X, Y), gyOf(X, Y));
      });
      // Rzeźba podgórzy (wysokość 0..1): stoki zwrócone ku słońcu jaśniejsze, odwrócone ciemniejsze.
      // Motyw z płaską podłogą wyłącza ją (look.band.relief: false).
      const RELIEF = BAND.relief !== false;
      const hill = new Float32Array(RELIEF ? FW * FH : 0);
      for (let j = 0; j < FH && RELIEF; j++) {
        const Y = y0 + (j + 0.5) / FS;
        for (let i = 0; i < FW; i++) {
          const X = x0 + (i + 0.5) / FS;
          const gx = gxOf(X, Y);
          const gy = gyOf(X, Y);
          const dB = Math.max(-gx, -gy);
          if (dB > 1) hill[j * FW + i] = (vn(gx / 7, gy / 7, 41) * 0.7 + vn(gx / 2.8, gy / 2.8, 42) * 0.3) * ss(1, 14, dB);
        }
      }
      const mixIn = (k, c, a) => {
        D[k] += (c[0] - D[k]) * a;
        D[k + 1] += (c[1] - D[k + 1]) * a;
        D[k + 2] += (c[2] - D[k + 2]) * a;
      };
      const px = new Float32Array(3);
      for (let j = 0; j < FH; j++) {
        const Y = y0 + (j + 0.5) / FS;
        for (let i = 0; i < FW; i++) {
          const X = x0 + (i + 0.5) / FS;
          const gx = gxOf(X, Y);
          const gy = gyOf(X, Y);
          const k = (j * FW + i) * 4;
          D[k + 3] = 255;
          if (gx > 2 && gy > 2 && gx < N - 2 && gy < N - 2) {
            // pod mapą — i tak zakrywa to płótno główne
            D[k] = C.grass[0];
            D[k + 1] = C.grass[1];
            D[k + 2] = C.grass[2];
            continue;
          }
          const dB = Math.max(-gx, -gy);
          const dOut = Math.max(dB, gx - N, gy - N);
          const depth = gx - coastAt(gy);
          if (depth > 0) {
            const t = ss(0.4, 3.5, depth);
            px[0] = C.water[0] + (C.deep[0] - C.water[0]) * t;
            px[1] = C.water[1] + (C.deep[1] - C.water[1]) * t;
            px[2] = C.water[2] + (C.deep[2] - C.water[2]) * t;
          } else {
            const dry = dryA(dryV(X - minX, (Y - minY) * 2, false));
            px[0] = C.grass[0] + (C.dry[0] - C.grass[0]) * dry;
            px[1] = C.grass[1] + (C.dry[1] - C.grass[1]) * dry;
            px[2] = C.grass[2] + (C.dry[2] - C.grass[2]) * dry;
            const sand = ss(-1.9, -1.0, depth);
            const fa = BAND.forest ? forestA(gx, gy, dB) + (dB <= 0.3 ? ss(0.6, 0.8, forestN(gx, gy)) * ss(EXT - 2, EXT + 8, dOut) * 0.45 : 0) : 0;
            const ra = BAND.scree && dB > 1 ? ss(0.66, 0.8, rockN(gx, gy)) * ss(1, 6, dB) * 0.85 : 0;
            let s = 1;
            if (RELIEF && dB > 1 && i > 0 && j > 0 && i < FW - 1 && j < FH - 1) {
              const h = j * FW + i;
              const lit = (0.75 * (hill[h - 1] - hill[h + 1]) + 0.35 * (hill[h + FW] - hill[h - FW])) * FS * 0.5;
              s = 1 + Math.max(-0.3, Math.min(0.3, lit * 55));
            }
            if (sand > 0) {
              px[0] += (C.sand[0] - px[0]) * sand;
              px[1] += (C.sand[1] - px[1]) * sand;
              px[2] += (C.sand[2] - px[2]) * sand;
            }
            if (fa > 0) {
              px[0] += (FOREST[0] - px[0]) * fa;
              px[1] += (FOREST[1] - px[1]) * fa;
              px[2] += (FOREST[2] - px[2]) * fa;
            }
            if (ra > 0) {
              px[0] += (C.rock[0] - px[0]) * ra;
              px[1] += (C.rock[1] - px[1]) * ra;
              px[2] += (C.rock[2] - px[2]) * ra;
            }
            px[0] *= s;
            px[1] *= s;
            px[2] *= s;
          }
          D[k] = px[0];
          D[k + 1] = px[1];
          D[k + 2] = px[2];
          if (BAND.haze && dB > 1.5) mixIn(k, HAZE, hazeA(dB) * hp(i, j));
        }
      }
      fg.putImageData(img, 0, 0);
      // Miękkie ziarno: plamy roślinności i cienie chmur w oddali.
      fg.globalCompositeOperation = 'soft-light';
      fg.globalAlpha = LOOK.farGrain;
      fg.fillStyle = fg.createPattern(noiseCanvas(128, seed + 5), 'repeat');
      fg.fillRect(0, 0, FW, FH);
      fg.globalAlpha = 1;
      fg.globalCompositeOperation = 'source-over';
      tint(fg, FW, FH);
      return { canvas: fc, x: x0, y: y0, scale: FS };
    }

    let farOut = null;
    if (far) {
      // Brzegi płótna głównego miękko znikają — dalej widać daleki plan.
      const FM = lowCanvas();
      const fm = FM.getContext('2d');
      lowWorld(fm);
      fm.fillStyle = '#fff';
      fm.beginPath();
      quad(fm, -(EXT - 3), -(EXT - 3), N + 2 * (EXT - 3), N + 2 * (EXT - 3));
      fm.fill();
      fm.setTransform(1, 0, 0, 1, 0, 0);
      const m = Math.ceil(90 * scale * LK);
      fm.clearRect(0, 0, LW, m);
      fm.clearRect(0, LH - m, LW, m);
      fm.clearRect(0, 0, m, LH);
      fm.clearRect(LW - m, 0, m, LH);
      const FB = lowCanvas();
      const fb = FB.getContext('2d');
      fb.filter = `blur(${(40 * scale * LK).toFixed(2)}px)`;
      fb.drawImage(FM, 0, 0);
      // Maska jest równa 1 w środku (prostokąt płótna bez ramki i romb bez pasa rozmycia): składamy ją tylko
      // poza tym środkiem — dwa przebiegi z przycięciem, bez kosztownego składania całego płótna.
      const ins = (90 + 130) * scale;
      const rect = [ins, ins, W - 2 * ins, H - 2 * ins];
      const g = EXT - 3 - 4.6; // romb maski pomniejszony o pas rozmycia (w polach)
      const dia = [iso(-g, -g), iso(N + g, -g), iso(N + g, N + g), iso(-g, N + g)].map(([x, y]) => [(x - minX) * scale, (y - minY) * scale]);
      const comp = (clipFn) => {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        clipFn();
        ctx.globalCompositeOperation = 'destination-in';
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(FB, 0, 0, W, H);
        ctx.restore();
      };
      // 1) ramka płótna (poza prostokątem)
      comp(() => {
        const c = new Path2D();
        c.rect(0, 0, W, H);
        c.rect(...rect);
        ctx.clip(c, 'evenodd');
      });
      // 2) wewnątrz prostokąta, ale poza rombem
      comp(() => {
        const r = new Path2D();
        r.rect(...rect);
        ctx.clip(r);
        const c = new Path2D();
        c.rect(0, 0, W, H);
        c.moveTo(...dia[0]);
        for (let i = 1; i < 4; i++) c.lineTo(...dia[i]);
        c.closePath();
        ctx.clip(c, 'evenodd');
      });
      farOut = paintFar(far);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return { canvas, x: minX, y: minY, scale, far: farOut };

  }

  return { paint, chaikin, noiseCanvas, DEFAULT_LOOK };
})();
