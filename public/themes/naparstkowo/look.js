'use strict';
// Naparstkowo: wygląd planszy i parametry przyrody (THEME.look, THEME.nature). Klucze i wartości domyślne:
// Terrain.DEFAULT_LOOK (core/terrain.js) i KISThemes.defaults.look / .nature (core/themes.js).
// Plansza to podłoga pokoju: dąb miodowy (malowany, textures.js), trawertynowe podwórka lekko wyżej od podłogi (boczne ścianki i cień
// kontaktowy), maty jutowe z lamówką, dywaniki z frędzlami na polach, drogi z rozwiniętych centymetrów krawieckich
// (kreski po jednej stronie, mosiężna końcówka), misa z wodą na wschodzie: kremowy brzeg, wewnętrzna ścianka,
// menisk, wykwity laserunku i ślady wypłukanej farby. Przy tylnych krawędziach podłoga leży w cieniu wielkich mebli.
// Szczegóły maluje look.paintUnder (rysunek na płótnie terenu we współrzędnych świata, przed miękkimi cieniami
// budynków i drzew, więc cienie kładą się na taśmach, dywanikach i brzegu misy).
// Właściciel pliku: pakiet np-board (art bible, rozdz. 3.4, 3.6 i 4).
(() => {
  const TAU = Math.PI * 2;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  // Deterministyczny skrót położenia (te same wykwity i frędzle przy każdym wejściu).
  const hash = (a, b, s = 0) => {
    let h = Math.imul(Math.round(a * 97) | 0, 374761393) ^ Math.imul(Math.round(b * 89) | 0, 668265263) ^ Math.imul(s + 1, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const SHADOW = 'rgba(80,62,92,';
  const HARD = { paved: 1, agora: 1 };
  const FLOOR = { grass: 1, sand: 1, rock: 1, outRock: 1 };

  // ---------- rozmycia w ciasnym prostokącie ----------
  // Każde rysowanie z ctx.filter przeglądarka (Chrome) wykonuje na osobnej warstwie wielkości obszaru przycięcia. Bez
  // prostokąta to całe płótno terenu (3720×2200): przy rastrowaniu programowym ok. 45 ms na jedno rozmycie, razem ok.
  // 0,75 s przy każdym wczytaniu. Dlatego każde rozmycie dostaje prostokąt wokół rysunku z zapasem na rozmycie (3σ)
  // i grubość linii; obraz się nie zmienia, bo dalej rozmycie i tak nie sięga. Nowe rozmycia na płótnie terenu: zawsze
  // z clipBox albo innym ciasnym przycięciem (jak plamy w misie).
  // Prostokąt otaczający [x0, y0, x1, y1], rozszerzany o punkt [x, y].
  const box0 = () => [Infinity, Infinity, -Infinity, -Infinity];
  const grow = (b, p) => {
    if (p[0] < b[0]) b[0] = p[0];
    if (p[1] < b[1]) b[1] = p[1];
    if (p[0] > b[2]) b[2] = p[0];
    if (p[1] > b[3]) b[3] = p[1];
    return b;
  };
  const bounds = (pts) => pts.reduce(grow, box0());
  // Przycięcie do prostokąta b z zapasem m (Path2D: bieżąca ścieżka kontekstu zostaje nietknięta).
  function clipBox(ctx, b, m) {
    const r = new Path2D();
    r.rect(b[0] - m, b[1] - m, b[2] - b[0] + 2 * m, b[3] - b[1] + 2 * m);
    ctx.clip(r);
  }
  // Promień rozmycia ctx.filter jest w pikselach płótna, nie świata (transformacja go nie skaluje): przy płótnie
  // w skali 2 (terrainScale) to samo rozmycie w świecie wymaga dwa razy większej liczby.
  const blurOf = (info, px) => `blur(${(px * (info.scale || 1)).toFixed(2)}px)`;

  // ---------- pomocnicze: obszary pól ----------
  // Romb pola w ścieżce (gx, gy, w, d w polach); box (opcjonalny) rośnie o jego narożniki.
  const quad = (iso, path, x, y, w = 1, d = 1, box = null) => {
    const a = iso(x, y);
    const b = iso(x + w, y);
    const c = iso(x + w, y + d);
    const e = iso(x, y + d);
    path.moveTo(a[0], a[1]);
    path.lineTo(b[0], b[1]);
    path.lineTo(c[0], c[1]);
    path.lineTo(e[0], e[1]);
    path.closePath();
    if (box) for (const p of [a, b, c, e]) grow(box, p);
  };
  // Obszar pól spełniających warunek, jego prostokąt otaczający i krawędzie zewnętrzne (z kierunkiem: +x, −x, +y, −y).
  function region(info, test, x0 = 0, y0 = 0, x1 = info.N, y1 = info.N) {
    const { iso, at } = info;
    const path = new Path2D();
    const box = box0();
    const edges = { px: [], nx: [], py: [], ny: [] };
    let n = 0;
    const tt = (x, y) => test(at(x, y), x, y);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        if (!tt(x, y)) continue;
        n++;
        quad(iso, path, x, y, 1, 1, box);
        if (!tt(x + 1, y)) edges.px.push([x + 1, y]);
        if (!tt(x - 1, y)) edges.nx.push([x, y]);
        if (!tt(x, y + 1)) edges.py.push([x, y + 1]);
        if (!tt(x, y - 1)) edges.ny.push([x, y]);
      }
    }
    return { path, box, edges, n };
  }
  // Ścieżka „wszystko poza obszarem” (do przycinania cieni i lamówek na zewnątrz).
  function outside(info, path) {
    const p = new Path2D();
    p.rect(info.minX - 10, info.minY - 10, info.W / info.scale + 20, info.H / info.scale + 20);
    p.addPath(path);
    return p;
  }
  // Pas wzdłuż krawędzi pola (krawędź stałego x: od (x, y) do (x, y + 1); stałego y: od (x, y) do (x + 1, y)),
  // przesunięty w dół ekranu o h px — boczna ścianka podniesionej płyty.
  function sideStrip(iso, path, e, alongX, h) {
    const [x, y] = e;
    const a = iso(x, y);
    const b = alongX ? iso(x, y + 1) : iso(x + 1, y);
    path.moveTo(a[0], a[1]);
    path.lineTo(b[0], b[1]);
    path.lineTo(b[0], b[1] + h);
    path.lineTo(a[0], a[1] + h);
    path.closePath();
  }
  // Miękki cień kontaktowy: obszar przesunięty w lewo w dół, rozmyty, tylko na zewnątrz obszaru (box — jego prostokąt).
  function dropShadow(ctx, info, path, box, dx, dy, alpha, blur) {
    ctx.save();
    ctx.clip(outside(info, path), 'evenodd');
    ctx.translate(dx, dy);
    clipBox(ctx, box, blur * 3 + 2);
    ctx.filter = blurOf(info, blur);
    ctx.fillStyle = `${SHADOW}${alpha})`;
    ctx.fill(path);
    ctx.restore();
  }

  // ---------- podwórka: trawertyn, juta, pokład ----------
  // Trawertyn leży ok. 2 px wyżej od podłogi: widać ścianki od strony +x (średnie światło) i +y (cień),
  // krawędź od światła (−y) łapie jasny brzeg, a na dąb pada miękki cień kontaktowy.
  function yards(ctx, info) {
    const { iso } = info;
    const trav = region(info, (t) => !!HARD[t]);
    if (trav.n) {
      dropShadow(ctx, info, trav.path, trav.box, -3.2, 1.6, 0.2, 1.6);
      const r = new Path2D();
      const l = new Path2D();
      for (const e of trav.edges.px) sideStrip(iso, r, e, true, 2);
      for (const e of trav.edges.py) sideStrip(iso, l, e, false, 2);
      ctx.fillStyle = '#d6c6a5';
      ctx.fill(r);
      ctx.fillStyle = '#c4b190';
      ctx.fill(l);
      ctx.save();
      ctx.clip(trav.path);
      ctx.strokeStyle = 'rgba(250,244,230,.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (const [x, y] of trav.edges.ny) {
        const a = iso(x, y);
        const b = iso(x + 1, y);
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
      }
      ctx.stroke();
      ctx.restore();
    }
    // Mata jutowa: cienka (bez ścianek), ciemniejsza lamówka 2 px wzdłuż obrysu, miękki cień w lewo.
    const jute = region(info, (t) => t === 'dirt');
    if (jute.n) {
      dropShadow(ctx, info, jute.path, jute.box, -2.6, 1.2, 0.18, 1.2);
      ctx.save();
      ctx.clip(jute.path);
      ctx.lineCap = 'square';
      // krawędzie z normalną do środka maty (px: mata po stronie mniejszego gx, nx: większego, py/ny tak samo dla gy)
      const K = 1 / Math.sqrt(5);
      const all = [
        ...jute.edges.px.map((e) => [e, true, -K, -2 * K]),
        ...jute.edges.nx.map((e) => [e, true, K, 2 * K]),
        ...jute.edges.py.map((e) => [e, false, K, -2 * K]),
        ...jute.edges.ny.map((e) => [e, false, -K, 2 * K]),
      ];
      const stroke = (w, c, off = 0) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        for (const [[x, y], alongX, nx, ny] of all) {
          const a = iso(x, y);
          const b = alongX ? iso(x, y + 1) : iso(x + 1, y);
          ctx.moveTo(a[0] + nx * off, a[1] + ny * off);
          ctx.lineTo(b[0] + nx * off, b[1] + ny * off);
        }
        ctx.stroke();
      };
      stroke(5.2, '#9c815a');
      stroke(1.6, 'rgba(110,86,56,.55)');
      // ścieg na lamówce
      ctx.setLineDash([2.2, 2.4]);
      stroke(0.7, 'rgba(226,207,170,.75)', 1.4);
      ctx.setLineDash([]);
      ctx.restore();
    }
    // Pokład z teku: ok. 3 px nad podłogą i nad wodą — ciemne ścianki od strony +x i +y.
    const deck = region(info, (t) => t === 'quay');
    if (deck.n) {
      dropShadow(ctx, info, deck.path, deck.box, -3, 1.5, 0.22, 1.5);
      const r = new Path2D();
      const l = new Path2D();
      for (const e of deck.edges.px) sideStrip(iso, r, e, true, 3.2);
      for (const e of deck.edges.py) sideStrip(iso, l, e, false, 3.2);
      ctx.fillStyle = '#80583a';
      ctx.fill(r);
      ctx.fillStyle = '#6a472c';
      ctx.fill(l);
    }
  }

  // ---------- dywaniki na polach ----------
  // Chodnik w pasy (wheat) i dywan w kratkę (vine): lamówka, frędzle na krótszych bokach, miękki cień w lewo;
  // dywan w kratkę ma jeszcze szeroką bordiurę.
  function rugs(ctx, info) {
    const { iso, fields } = info;
    for (const f of fields || []) {
      const [x, y, w, d] = f.rect;
      const p = new Path2D();
      const box = box0();
      quad(iso, p, x, y, w, d, box);
      dropShadow(ctx, info, p, box, -2.4, 1.4, 0.24, 1.3);
      if (f.kind === 'vine') {
        const inner = new Path2D();
        quad(iso, inner, x + 0.24, y + 0.24, w - 0.48, d - 0.48);
        const ring = new Path2D();
        ring.addPath(p);
        ring.addPath(inner);
        ctx.fillStyle = '#c9a98a';
        ctx.fill(ring, 'evenodd');
        ctx.strokeStyle = 'rgba(160,128,96,.7)';
        ctx.lineWidth = 0.8;
        ctx.stroke(inner);
        // ornament na bordiurze: kropki co pół pola
        ctx.fillStyle = 'rgba(236,226,207,.85)';
        for (let t = 0.25; t < w; t += 0.5) {
          for (const yy of [y + 0.12, y + d - 0.12]) {
            const [px, py] = iso(x + t, yy);
            ctx.beginPath();
            ctx.ellipse(px, py, 1.4, 0.8, 0, 0, TAU);
            ctx.fill();
          }
        }
        for (let t = 0.25; t < d; t += 0.5) {
          for (const xx of [x + 0.12, x + w - 0.12]) {
            const [px, py] = iso(xx, y + t);
            ctx.beginPath();
            ctx.ellipse(px, py, 1.4, 0.8, 0, 0, TAU);
            ctx.fill();
          }
        }
      }
      // lamówka
      ctx.strokeStyle = 'rgba(179,154,118,.95)';
      ctx.lineWidth = 1.1;
      ctx.lineJoin = 'round';
      ctx.stroke(p);
      // frędzle na krótszych bokach (wzdłuż pasów): nitki wychodzą na zewnątrz, w kierunku osi pasów
      const alongX = w >= d;
      const len = alongX ? d : w;
      const [ux, uy] = alongX ? [32, 16] : [-32, 16];
      const ul = Math.hypot(ux, uy);
      for (const end of [0, 1]) {
        ctx.beginPath();
        for (let t = 0.04; t < len - 0.02; t += 0.065) {
          const [px, py] = alongX ? iso(end ? x + w : x, y + t) : iso(x + t, end ? y + d : y);
          const s = end ? 1 : -1;
          const L = 3.6 + hash(px, py, 3) * 2.2;
          const j = (hash(px, py, 4) - 0.5) * 1.4;
          ctx.moveTo(px, py);
          ctx.lineTo(px + (s * ux * L) / ul + j * 0.4, py + (s * uy * L) / ul + j);
        }
        ctx.strokeStyle = 'rgba(120,96,66,.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(244,236,218,.95)';
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }
    }
  }

  // ---------- misa z wodą ----------
  // Brzeg wzdłuż linii lądu i wody: jasna krawędź kremowego brzegu, pod nią wewnętrzna ścianka misy (widoczna tam,
  // gdzie woda leży niżej na ekranie), menisk przy linii wody; w wodzie wykwity z ciemniejszym brzegiem i smugi
  // wypłukanej farby (koral, malina, fiolet — ledwie).
  const WALL = 5;
  function basin(ctx, info) {
    const { shoreLines, land, iso, at } = info;
    if (!shoreLines?.length) return;
    const water = outside(info, land);
    ctx.save();
    ctx.clip(water, 'evenodd');
    // wykwity: nieregularne plamy z ciemniejszym, miękkim brzegiem (pigment zebrany na krawędzi zaschniętej kropli)
    for (let k = 0; k < 40; k++) {
      const gx = 36 + hash(k, 1, 91) * 26;
      const gy = -12 + hash(k, 2, 92) * 74;
      if (at(Math.floor(gx), Math.floor(gy)) !== 'sea') continue;
      const [cx, cy] = iso(gx, gy);
      const r = 22 + hash(k, 3, 93) * 60;
      const blob = new Path2D();
      const n = 9;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const rr = r * (0.72 + 0.5 * hash(k, i, 99));
        pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.5]);
      }
      blob.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
      for (let i = 0; i < n; i++) {
        const q = pts[(i + 1) % n];
        blob.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + q[0]) / 2, (pts[i][1] + q[1]) / 2);
      }
      ctx.save();
      ctx.fillStyle = 'rgba(111,159,156,.07)';
      ctx.fill(blob);
      ctx.clip(blob); // przycięcie do plamy ogranicza też warstwę rozmycia
      ctx.filter = blurOf(info, 1.5);
      ctx.strokeStyle = 'rgba(79,138,134,.16)';
      ctx.lineWidth = 3;
      ctx.stroke(blob);
      ctx.restore();
    }
    // smugi wypłukanej farby: każda rozmyta w prostokącie swoich punktów kontrolnych (krzywa leży w ich otoczce)
    const PAINT = ['rgba(195,84,157,.09)', 'rgba(127,84,158,.08)', 'rgba(244,130,112,.08)'];
    for (let k = 0; k < 9; k++) {
      const gx = 41 + hash(k, 5, 94) * 10;
      const gy = -6 + hash(k, 6, 95) * 62;
      if (at(Math.floor(gx), Math.floor(gy)) !== 'sea') continue;
      const [x0, y0] = iso(gx, gy);
      const a = hash(k, 7, 96) * TAU;
      const L = 40 + hash(k, 8, 97) * 70;
      const lw = 4 + hash(k, 9, 98) * 5;
      const pts = [[x0, y0], [x0 + Math.cos(a) * L * 0.5, y0 + Math.sin(a) * L * 0.25 + 12], [x0 + Math.cos(a + 1.3) * L, y0 + Math.sin(a + 1.3) * L * 0.4], [x0 + Math.cos(a + 2.4) * L * 0.8, y0 + Math.sin(a + 2.4) * L * 0.5]];
      ctx.lineCap = 'round'; // poza save: obowiązuje dalej także menisk, jak dotąd
      ctx.save();
      clipBox(ctx, bounds(pts), lw / 2 + 3 * 3 + 2);
      ctx.filter = blurOf(info, 3);
      ctx.strokeStyle = PAINT[k % 3];
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
      ctx.stroke();
      ctx.restore();
    }
    // wewnętrzna ścianka misy i menisk
    const wall = new Path2D();
    const wet = new Path2D();
    for (const pts of shoreLines) {
      if (pts.length < 2) continue;
      wall.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) wall.lineTo(pts[i][0], pts[i][1]);
      for (let i = pts.length - 1; i >= 0; i--) wall.lineTo(pts[i][0], pts[i][1] + WALL);
      wall.closePath();
      wet.moveTo(pts[0][0], pts[0][1] + WALL * 0.55);
      for (let i = 1; i < pts.length; i++) wet.lineTo(pts[i][0], pts[i][1] + WALL * 0.55);
      for (let i = pts.length - 1; i >= 0; i--) wet.lineTo(pts[i][0], pts[i][1] + WALL);
      wet.closePath();
    }
    ctx.fillStyle = '#d9ccb0';
    ctx.fill(wall);
    ctx.fillStyle = 'rgba(160,150,122,.42)';
    ctx.fill(wet);
    const line = (dy, color, width) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const pts of shoreLines) {
        ctx.moveTo(pts[0][0], pts[0][1] + dy);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1] + dy);
      }
      ctx.stroke();
    };
    ctx.lineJoin = 'round';
    line(WALL + 1.9, 'rgba(111,159,156,.5)', 1);
    line(WALL + 0.7, 'rgba(255,250,240,.92)', 1.3);
    ctx.restore();
    // krawędź kremowego brzegu od strony wody: zaokrąglona, łapie światło
    ctx.save();
    ctx.clip(land);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(201,181,146,.8)';
    ctx.lineWidth = 2.4;
    ctx.stroke(info.shore);
    ctx.strokeStyle = 'rgba(253,249,240,.9)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (const pts of shoreLines) {
      ctx.moveTo(pts[0][0] - 1.1, pts[0][1] - 1.4);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] - 1.1, pts[i][1] - 1.4);
    }
    ctx.stroke();
    ctx.restore();
  }

  // ---------- drogi: rozwinięte centymetry krawieckie ----------
  // Kremowa taśma 14 px z cienką sepiową krawędzią, kreski po jednej stronie (co 6 px krótkie, co 30 dłuższe,
  // co 60 koralowe), bez cyfr. Wspólne odcinki dróg (kilka tras po tych samych polach) rysujemy raz: późniejsza taśma
  // kończy się na wcześniejszej z zakładką i własnym cieniem. Koniec na wolnej podłodze dostaje mosiężną końcówkę,
  // koniec przy nawierzchni chowa się pod jej brzegiem (przycięcie do podłogi).
  const TAPE = 14;
  function tapes(ctx, info) {
    const { iso, at, roads, N } = info;
    if (!roads?.length) return;
    const floor = region(info, (t) => !!FLOOR[t], -10, -10, N + 10, N + 10).path;
    // siatka zajętości (komórki 3 px) do wykrywania wspólnych odcinków
    const CS = 3;
    const ox = info.minX;
    const oy = info.minY;
    const GW = Math.ceil(info.W / info.scale / CS) + 2;
    const GH = Math.ceil(info.H / info.scale / CS) + 2;
    const occ = new Uint8Array(GW * GH);
    const cell = (x, y) => {
      const i = Math.floor((x - ox) / CS);
      const j = Math.floor((y - oy) / CS);
      return i >= 0 && j >= 0 && i < GW && j < GH ? j * GW + i : -1;
    };
    const covered = (x, y) => {
      const i0 = Math.floor((x - ox) / CS);
      const j0 = Math.floor((y - oy) / CS);
      for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) if (i >= 0 && j >= 0 && i < GW && j < GH && occ[j * GW + i]) return true;
      return false;
    };
    const mark = (p) => {
      for (let k = 1; k < p.length; k++) {
        const [x0, y0] = p[k - 1];
        const [x1, y1] = p[k];
        const L = Math.hypot(x1 - x0, y1 - y0);
        const n = Math.max(1, Math.ceil(L / 1.5));
        for (let s = 0; s <= n; s++) {
          const c = cell(x0 + ((x1 - x0) * s) / n, y0 + ((y1 - y0) * s) / n);
          if (c >= 0) occ[c] = 1;
        }
      }
    };
    // Odcinek łamanej od długości a do b (z interpolacją końców).
    const arc = (p) => {
      const s = [0];
      for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      return s;
    };
    const at_ = (p, s, v) => {
      let i = 1;
      while (i < p.length - 1 && s[i] < v) i++;
      const t = clamp01((v - s[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]));
      return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t];
    };
    const cut = (p, s, a, b) => {
      const out = [at_(p, s, a)];
      for (let i = 0; i < p.length; i++) if (s[i] > a && s[i] < b) out.push(p[i]);
      out.push(at_(p, s, b));
      return out;
    };
    const runs = [];
    for (const r of roads) {
      const p = r.p;
      if (!p || p.length < 2) continue;
      const s = arc(p);
      const total = s[s.length - 1];
      if (total < 4) continue;
      // wspólne punkty (już pokryte przez wcześniejsze taśmy), co 2 px wzdłuż drogi
      const step = 2;
      const shared = [];
      for (let v = 0; v <= total; v += step) {
        const [x, y] = at_(p, s, v);
        shared.push(covered(x, y));
      }
      // maksymalne ciągi niepokryte, z zakładką 7 px na wcześniejszą taśmę
      let k = 0;
      while (k < shared.length) {
        if (shared[k]) {
          k++;
          continue;
        }
        let e = k;
        while (e + 1 < shared.length && !shared[e + 1]) e++;
        const a = Math.max(0, k * step - (k > 0 ? 7 : 0));
        const b = Math.min(total, e * step + (e < shared.length - 1 ? 7 : 0) + (e === shared.length - 1 ? total - e * step : 0));
        if (b - a > 9) {
          runs.push({
            p: cut(p, s, a, b), a, // a — położenie początku na drodze (faza kresek)
            open0: k === 0 && (r.taper?.[0] ?? 1) < 0.5,
            open1: e === shared.length - 1 && (r.taper?.[r.taper.length - 1] ?? 1) < 0.5,
          });
        }
        k = e + 1;
      }
      mark(p);
    }
    const poly = (p, dx = 0, dy = 0) => {
      ctx.beginPath();
      ctx.moveTo(p[0][0] + dx, p[0][1] + dy);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0] + dx, p[i][1] + dy);
    };
    ctx.save();
    ctx.clip(floor);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    for (const run of runs) {
      const p = run.p;
      // cień taśmy (także na wcześniejszej taśmie: zakładka)
      ctx.strokeStyle = `${SHADOW}.2)`;
      ctx.lineWidth = TAPE + 1.6;
      poly(p, -1.4, 1.3);
      ctx.stroke();
      // brzeg i taśma
      ctx.strokeStyle = 'rgba(138,106,79,.62)';
      ctx.lineWidth = TAPE + 1.6;
      poly(p);
      ctx.stroke();
      ctx.strokeStyle = '#efe3c0';
      ctx.lineWidth = TAPE;
      poly(p);
      ctx.stroke();
      // lekki połysk wzdłuż środka taśmy
      ctx.strokeStyle = 'rgba(255,250,232,.35)';
      ctx.lineWidth = 3;
      poly(p, 0.5, -1.5);
      ctx.stroke();
      // kreski po jednej stronie (lewej względem kierunku drogi)
      const s = arc(p);
      const total = s[s.length - 1];
      const ticks = [[], [], []];
      for (let v = Math.ceil(run.a / 6) * 6 - run.a; v <= total; v += 6) {
        const k = Math.round((v + run.a) / 6);
        const [x, y] = at_(p, s, v);
        const [x2, y2] = at_(p, s, Math.min(total, v + 1));
        const [x1, y1] = at_(p, s, Math.max(0, v - 1));
        const dx = x2 - x1;
        const dy = y2 - y1;
        const L = Math.hypot(dx, dy) || 1;
        const nx = dy / L;
        const ny = -dx / L;
        const kind = k % 10 === 0 ? 2 : k % 5 === 0 ? 1 : 0;
        const len = [2.6, 5, 7][kind];
        const ex = x + nx * (TAPE / 2 - 0.3);
        const ey = y + ny * (TAPE / 2 - 0.3);
        ticks[kind].push([ex, ey, ex - nx * len, ey - ny * len]);
      }
      ctx.lineWidth = 0.75;
      ctx.lineCap = 'butt';
      ticks.forEach((list, kind) => {
        ctx.strokeStyle = kind === 2 ? 'rgba(232,112,90,.75)' : 'rgba(107,74,51,.62)';
        ctx.beginPath();
        for (const [a, b, c, d] of list) {
          ctx.moveTo(a, b);
          ctx.lineTo(c, d);
        }
        ctx.stroke();
      });
      // mosiężna końcówka na wolnym końcu
      for (const [open, i0, i1] of [[run.open0, 0, 1], [run.open1, p.length - 1, p.length - 2]]) {
        if (!open) continue;
        const [x, y] = p[i0];
        const [px, py] = p[i1];
        const dx = x - px;
        const dy = y - py;
        const L = Math.hypot(dx, dy) || 1;
        const tx = dx / L;
        const ty = dy / L;
        const nx = -ty;
        const ny = tx;
        const h = TAPE / 2 + 0.9;
        const quadAt = (a0, a1, w) => {
          ctx.beginPath();
          ctx.moveTo(x + tx * a0 + nx * w, y + ty * a0 + ny * w);
          ctx.lineTo(x + tx * a1 + nx * w, y + ty * a1 + ny * w);
          ctx.lineTo(x + tx * a1 - nx * w, y + ty * a1 - ny * w);
          ctx.lineTo(x + tx * a0 - nx * w, y + ty * a0 - ny * w);
          ctx.closePath();
        };
        ctx.fillStyle = `${SHADOW}.25)`;
        quadAt(-3.5, 2.6, h + 0.6);
        ctx.fill();
        ctx.fillStyle = '#c99a45';
        quadAt(-4, 1.6, h);
        ctx.fill();
        ctx.fillStyle = '#8a6125';
        quadAt(1.6, 2.6, h);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,243,196,.7)';
        quadAt(-3.6, -2.6, h - 1);
        ctx.fill();
        ctx.fillStyle = '#7a5520';
        for (const w of [-h * 0.45, h * 0.45]) {
          ctx.beginPath();
          ctx.arc(x - tx * 1.4 + nx * w, y - ty * 1.4 + ny * w, 0.75, 0, TAU);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // ---------- cień wielkich mebli przy tylnych krawędziach ----------
  // Za prawą tylną krawędzią (gy < 0) stoją kanapa i oliwka w donicy: ich cień kładzie się na pas mapy przy krawędzi.
  // Za lewą (gx < 0) komoda, puf i fotel: cień słabszy (światło z prawej). Za krawędziami podłoga ciemnieje ku meblom.
  function furnitureShade(ctx, info) {
    const { iso } = info;
    const band = (edge, a0, a1, inA, outA, depthIn, depthOut) => {
      // edge 0: linia gy = 0 (a = gx), edge 1: linia gx = 0 (a = gy)
      const P = (a, d) => (edge ? iso(-d, a) : iso(a, -d));
      const [x0, y0] = P(a0, 0);
      const [nx, ny] = (() => {
        const [x1, y1] = P(a0, -1);
        return [x1 - x0, y1 - y0];
      })();
      const g = ctx.createLinearGradient(x0 - nx * depthOut, y0 - ny * depthOut, x0 + nx * depthIn, y0 + ny * depthIn);
      const tot = depthIn + depthOut;
      g.addColorStop(0, `${SHADOW}${outA})`);
      g.addColorStop(depthOut / tot, `${SHADOW}${inA})`);
      g.addColorStop(Math.min(1, (depthOut + depthIn * 0.45) / tot), `${SHADOW}${inA * 0.45})`);
      g.addColorStop(1, `${SHADOW}0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      const c = [P(a0, -depthIn), P(a1, -depthIn), P(a1, depthOut), P(a0, depthOut)];
      ctx.moveTo(...c[0]);
      for (let i = 1; i < 4; i++) ctx.lineTo(...c[i]);
      ctx.closePath();
      // brzegi pasa wzdłuż krawędzi gasną miękko (bez ostrego końca)
      ctx.save();
      clipBox(ctx, bounds(c), 3 * 10 + 2);
      ctx.filter = blurOf(info, 10);
      ctx.fill();
      ctx.restore();
    };
    band(0, -8, 40, 0.24, 0.32, 1.7, 5);
    band(1, -8, 62, 0.13, 0.26, 1.2, 5);
  }

  // ---------- drobiazgi krawcowej na podłodze ----------
  // Płaskie, malowane rzeczy z góry (img/ngr-clutterA, clutterB; 40 px atlasu na pole): nożyce, wykroje z bibułki,
  // wstążki, ścinki, kreda, ołówek, szpilki. Kładziemy je rzutem pola (oś u atlasu = gx, v = gy) z obrotem w płaszczyźnie
  // podłogi, raz na płótnie terenu: zero węzłów i animacji, w trybie lekkim tak samo. Miejsca wg skrótu położenia: tylko
  // goła podłoga dookoła (BARE), z dala od taśm, miejsc pracy i działek pod budowy; duża rzecz, która się nie mieści,
  // próbuje w mniejszej skali.
  const CLUT_S = 40; // (ścinek koralowego lnu z atlasu nie kładziemy: z daleka czytał się jak płaska kartka)
  const CLUTTER = {
    clutterA: { scissors: [2, 2, 141, 168, 70.5, 84], pattern: [145, 2, 114, 136, 57, 68], collar: [261, 2, 104, 44, 52, 21.8], ribbonC: [367, 2, 104, 61, 52, 30.3], ribbonW: [473, 2, 104, 62, 52, 31.2], chalk: [579, 2, 36, 35, 18, 17.5], pencil: [617, 2, 136, 12, 68, 5.9], pins: [755, 2, 60, 32, 30, 16.1] },
    clutterB: { denim: [2, 2, 68, 59, 34, 29.5], lace: [138, 2, 72, 55, 36, 27.4], dots: [212, 2, 64, 49, 32, 24.6], thread: [278, 2, 112, 72, 56, 35.9], tape: [392, 2, 60, 41, 30, 20.6], safety: [454, 2, 44, 11, 22, 5.5], buttons: [500, 2, 40, 40, 20, 19.9], bow: [542, 2, 60, 40, 30, 19.9] },
  };
  // działki pod budowy (core/app.js: SLOTS, bok 8 pól + 1 pole zapasu): tam stają budowy
  const LOTS = [[12, 1], [1, 12], [28, 1], [1, 28], [20, 1], [1, 20], [1, 1], [20, 39], [1, 36], [12, 39], [28, 39]];
  const BARE = { grass: 1, rock: 1 }; // goła podłoga (rock — ta sama podłoga w cieniu mebli)
  function clutter(ctx, info) {
    const NG = window.NapGrunt;
    if (!NG) return;
    const { iso, at, roads, N } = info;
    const items = [];
    for (const [sheet, list] of Object.entries(CLUTTER)) if (NG.bmp[sheet]) for (const [k, r] of Object.entries(list)) items.push([NG.bmp[sheet], k, r]);
    if (!items.length) return;
    const pts = [];
    for (const r of roads || []) for (const p of r.p || []) pts.push(p);
    const nearRoad = (x, y, d) => pts.some((p) => (p[0] - x) ** 2 + (p[1] - y) ** 2 < d * d);
    const inLot = (gx, gy, m) => LOTS.some(([x0, y0]) => gx > x0 - 1 - m && gx < x0 + 9 + m && gy > y0 - 1 - m && gy < y0 + 9 + m);
    const bare = (gx, gy, r) => {
      for (let y = Math.floor(gy - r); y <= Math.ceil(gy + r); y++) for (let x = Math.floor(gx - r); x <= Math.ceil(gx + r); x++) if (!BARE[at(x, y)]) return false;
      return true;
    };
    const placed = [];
    let n = 0;
    for (let gy = 3; gy < N - 2 && n < 26; gy += 1) {
      for (let gx = 3; gx < N - 2 && n < 26; gx += 1) {
        if (hash(gx, gy, 211) > 0.3) continue;
        const [bm, , r] = items[Math.floor(hash(gy * 7.3 + 11, gx * 5.1 + 3, 5) * items.length)];
        const cgx = gx + hash(gx * 3.7, gy * 2.9, 9) * 0.8;
        const cgy = gy + hash(gx * 1.9, gy * 4.3, 13) * 0.8;
        if (placed.some(([x, y]) => Math.hypot(x - cgx, y - cgy) < 3.6)) continue;
        const [cx, cy] = iso(cgx, cgy);
        const sc = [1, 0.62].find((f) => {
          const ext = (Math.max(r[2], r[3]) / CLUT_S / 2) * f; // promień rzeczy w polach
          return !inLot(cgx, cgy, ext) && bare(cgx, cgy, ext + 0.3) && !nearRoad(cx, cy, (ext + 0.7) * 40);
        });
        if (!sc) continue;
        placed.push([cgx, cgy]);
        n++;
        const rot = hash(gy * 2.3 + 1, gx * 6.1, 17) * TAU;
        ctx.save();
        ctx.translate(cx, cy);
        // pole: u (oś gx) → (32, 16) px świata, v (oś gy) → (−32, 16) px świata
        ctx.transform(32 / CLUT_S, 16 / CLUT_S, -32 / CLUT_S, 16 / CLUT_S, 0, 0);
        ctx.rotate(rot);
        if (sc !== 1) ctx.scale(sc, sc);
        ctx.shadowColor = `${SHADOW}.28)`;
        // cień w pikselach płótna (jak ctx.filter): skala płótna terenu
        ctx.shadowBlur = 1.6 * (info.scale || 1);
        ctx.shadowOffsetX = -1.6 * (info.scale || 1);
        ctx.shadowOffsetY = 1.1 * (info.scale || 1);
        ctx.drawImage(bm, r[0], r[1], r[2], r[3], -r[4], -r[5], r[2], r[3]);
        ctx.restore();
      }
    }
  }

  // ---------- światło z okien prawej ściany ----------
  // Dwa wysokie okna (room/walls.js: prawa ściana gy = −24, szyby u = gx 4,3…14,7 i 22,3…32,7) rzucają na podłogę
  // ciepłe plamy w kierunku +gy (tam padają cienie: światło z prawej u góry), podzielone cieniem szprosów na szybki;
  // plama słabnie ku przodowi. Raz na płótnie terenu (screen), rozmycie w ciasnym prostokącie.
  function windowLight(ctx, info) {
    const { iso } = info;
    const SK = -0.16; // przesunięcie gx na pole gy (słońce lekko z lewej okna)
    const P = (gx, gy) => iso(gx + SK * gy, gy);
    for (const [u0, u1] of [[4.3, 14.7], [22.3, 32.7]]) {
      const um = (u0 + u1) / 2;
      const cols = [[u0, um - 0.22], [um + 0.22, u1]];
      const rows = [[0.4, 5.4], [5.9, 10.9], [11.4, 16.4]];
      const box = box0();
      const path = new Path2D();
      for (const [a0, a1] of cols) {
        for (const [b0, b1] of rows) {
          const c = [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)];
          path.moveTo(...c[0]);
          for (let i = 1; i < 4; i++) path.lineTo(...c[i]);
          path.closePath();
          for (const p of c) grow(box, p);
        }
      }
      const [x0, y0] = P(um, 0);
      const [x1, y1] = P(um, 16.4);
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(255,230,176,.5)');
      g.addColorStop(0.5, 'rgba(255,226,168,.3)');
      g.addColorStop(1, 'rgba(255,224,165,0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      clipBox(ctx, box, 3 * 5 + 2);
      ctx.filter = blurOf(info, 5);
      ctx.fillStyle = g;
      ctx.fill(path);
      ctx.restore();
    }
  }

  // ---------- całość ----------
  function drawUnder(ctx, info) {
    // kolejność: woda i brzeg, taśmy, podwórka (ich ścianki i cienie leżą na taśmach), dywaniki, drobiazgi na podłodze,
    // cień mebli, na końcu światło z okien
    for (const [name, fn] of [['misa', basin], ['drogi', tapes], ['podwórka', yards], ['dywaniki', rugs], ['drobiazgi', clutter], ['meble', furnitureShade], ['okna', windowLight]]) {
      ctx.save();
      try {
        fn(ctx, info);
      } catch (e) {
        console.warn(`[naparstkowo] plansza: ${name}`, e);
      }
      ctx.restore();
    }
  }

  // Ziarno papieru do wypieku obiektów (overlay wokół szarości 128): miękkie plamy laserunku i drobne włókna
  // zamiast losowego szumu (papier ścierny).
  let paper = null;
  function paperGrain() {
    if (paper) return paper;
    const S = 256;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const img = g.createImageData(S, S);
    let s = 0x9e3779b9;
    const R = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const grid = (n) => {
      const a = new Float32Array(n * n);
      for (let i = 0; i < a.length; i++) a[i] = R();
      return (x, y) => {
        const u = (x / S) * n;
        const v = (y / S) * n;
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
        const A = a[j0 * n + i0];
        const B = a[j0 * n + i1];
        const C = a[j1 * n + i0];
        const D = a[j1 * n + i1];
        return A + (B - A) * su + (C - A) * sv + (A - B - C + D) * su * sv;
      };
    };
    const g8 = grid(8);
    const g32 = grid(32);
    const g96 = grid(96);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const v = (g8(x, y) - 0.5) * 0.5 + (g32(x, y) - 0.5) * 0.7 + (g96(x, y) - 0.5) * 0.55 + (R() - 0.5) * 0.25;
        const k = (y * S + x) * 4;
        const val = 128 + v * 120;
        img.data[k] = img.data[k + 1] = img.data[k + 2] = val;
        img.data[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    paper = c;
    return c;
  }

  KISThemes.register('naparstkowo', {
    look: {
      haze: [243, 233, 216], // ciepłe powietrze pokoju zamiast błękitnej mgły
      forest: [112, 128, 92], // (pas lasów wyłączony)
      far: { grass: [195, 154, 107], dry: [214, 178, 130], rock: [180, 140, 98], sand: [230, 222, 197], water: [159, 197, 188], deep: [124, 166, 163] },
      farGrain: 0.07,
      // Woda miękko (głębia bez schodków), a brzeg misy, piasek i pokład dostają krótki własny przebieg (3 px), który
      // zakrywa wodę wchodzącą na ich brzegi; dywaniki, juta i trawertyn — ostro.
      blur: { deepWater: 16, water: 11, wetSand: 3, sand: 3, rock: 4, dirt: 1, dryGrass: 9, grass: 3, wheat: 1, vineyard: 1, paving: 1, quay: 3 },
      fill: { deepWater: '#7ca6a3', other: '#c39b6b' }, // dąb miodowy (malowany, img/ngr-oak)
      edgeAO: null,
      tufts: false,
      fieldEdge: null,
      // Drogi maluje plansza (centymetry krawieckie); drogi silnika niewidoczne.
      road: { texture: null, fill: 'rgba(0,0,0,0)', shoulder: 'rgba(0,0,0,0)', apron: 'rgba(0,0,0,0)', edge: 0, width: 0, ruts: null, strip: null },
      // v5: węższe pasy przy brzegu misy (dawniej 96 i 15 px: mleczna mgła na kilka pól nad deskami)
      shallows: [[44, 'rgba(188,214,204,.16)'], [24, 'rgba(196,221,211,.22)'], [11, 'rgba(208,229,220,.3)']],
      wetEdge: [[6, 'rgba(204,190,160,.38)'], [2.5, 'rgba(184,170,140,.32)']],
      foam: null,
      shadowRGB: '80,62,92', // cienie budynków i drzew: szaro-fioletowe, nigdy czarne
      band: { scree: false, forest: false, haze: true, relief: false }, // płaska podłoga: bez piargu, lasów i pagórków
      noTex: {
        bg: ['#a3c8bd', '#7eaaa5'], wet: ['#b9d4c9', '#6f9f9c'], sand: ['#ece2cc', '#e2d6bc'], dirt: ['#c8ae86', '#b89d74'], rock: ['#b38c62', '#ad865c'],
        paved: '#e5d7bc', field: '#e3d3b4', grass: ['#bd956a', '#c39b6b', '#c9a274'], noise: 0.18, tuftDark: 'rgba(0,0,0,0)', tuftLight: 'rgba(0,0,0,0)', scree: '#c3a67f',
      },
      tint: null,
      // Płótno terenu w skali 2 (2 px na 1 px świata): malowane deski, trawertyn i tek mają gęstość 2 (textures.js),
      // więc przy z3–z4 podłoga jest ostra jak meble. Koszt: ok. 125 MB płótna zamiast 31 MB (README motywu), więc
      // na sprzęcie z małą pamięcią (navigator.deviceMemory < 4 GB) zostaje skala 1.
      terrainScale: typeof navigator !== 'undefined' && navigator.deviceMemory > 0 && navigator.deviceMemory < 4 ? 1 : 2,
      paintUnder: drawUnder,
      glints: true,
      // monumentShadow ustawia rysunek lampy KISera (art.js: lampa rzuca własne cienie na dywan) — tu go nie ruszamy.
      minimap: { bg: '#efe5d3', place: 'rgba(107,74,51,.85)', siteStroke: '#6b4a33', view: '#f48270' },
      // ziarno papieru na miejscach pracy (słabsze: materiały są już malowane), mocniejsze światło z prawej u góry
      bake: { grain: 0.1, siteGrain: 0.05, light: 0.38, grainCanvas: paperGrain },
      // Podłoga stron podglądu (public/dev): dąb miodowy, trawertyn, juta, brzeg misy, tek, woda w misie.
      preview: {
        useTeam: true,
        grass: ['#c39b6b', '#c09868', '#c69f70', '#bf9666'], paved: '#e5d7bc', dirt: '#c8ae86', sand: '#ece2cc', quay: '#a8794e', sea: '#9cc4ba',
        lot: ['#b48c5e', '#b1895b', '#b78f61', '#af8759'], bg: { place: '#e9dcc4', structures: '#e3d3b6', nature: '#e9dcc4', poses: '#d9c6a6' },
      },
    },
    nature: {
      // Spokojna podłoga: mniej roślin niż drzew w antyku, w kątach gromadki doniczek.
      tree: 0.032, grove: 0.36, groveNoise: 0.63, bush: [0.975, 0.9], bushClump: 0.66, rock: [0.968, 0.86], rockClump: 0.7,
      flowers: 0.955, reeds: 0.16, sandRock: 0.985,
      front: { groveNoise: 0.56, grove: 0.4, tree: 0.035, bush: 0.965 },
      kindScale: {},
      // olive — oliwka w donicy (najczęstsza), cypress — sansewieria, oak — monstera, pine — fikus lirolistny w koszu
      pickTree(v, grove, has) {
        const k = grove ? (v > 0.78 ? 'cypress' : v > 0.54 ? 'oak' : v > 0.32 ? 'pine' : 'olive') : v > 0.8 ? 'cypress' : v > 0.62 ? 'oak' : v > 0.44 ? 'pine' : 'olive';
        return has(k) ? k : 'olive';
      },
      pickFront(v, has) {
        const k = v > 0.76 ? 'cypress' : v > 0.52 ? 'oak' : v > 0.32 ? 'pine' : 'olive';
        return has(k) ? k : 'olive';
      },
      // Miękki cień doniczki na podłodze [rx, ry] (px przy k = 1).
      shadow: { olive: [13, 5.5], cypress: [9, 4], oak: [17, 7], pine: [12, 5], bush: [8, 3.4], rock: [7, 3], reeds: [6, 2.6], flowers: [0, 0] },
    },
  });
})();
