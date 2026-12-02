'use strict';
// Agent Kingdom — silnik izometrycznej mapy agentów Claude Code, wspólny dla wszystkich stylów mapy.
// Dane: /api/stream (na żywo) albo window.AgentDemo z planami z window.DemoPlans (pokaz); treść plan.md: /api/plan.
// Styl mapy (motyw) czytamy jednym wejściem: THEME = KISThemes.resolve() — słowa, imiona, kolory drużyn, parametry
// postaci, przyrody i planszy oraz rysunki: THEME.art (window.Art: rdzeń + rysunki motywu), THEME.places (warsztaty),
// THEME.structures (budowy), THEME.textures i THEME.landscape (plansza). Teren maluje window.Terrain (rdzeń).
// Kontrakt motywu: public/themes/CONTRACT.md.
(() => {
  const THEME = window.KISThemes.resolve();
  const A = THEME.art;
  const WORDS = THEME.words; // napisy (THEME.words), bez „hoplitów” w kodzie silnika
  const FIG = THEME.figure; // postać: rysunek, narzędzia, skala, pierścień, „zzz”
  const LOOK = THEME.look; // plansza, minimapa, wypiek
  const UI = THEME.ui; // ikony statystyk, znak drużyny, wstęga, kolor napisu na wstędze
  const { iso } = A;
  const NS = 'http://www.w3.org/2000/svg';
  const N = 50;
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Lekka grafika (słabszy komputer): bez orszaków statusu royal (lektyka, eskorta, palankin), ozdoby mapy i flagi
  // panelu stoją, śpiący w obozie nie oddychają (html[data-lite] w style.css). Wybór ręczny: ?lite=1|0 albo zapamiętany
  // przełącznik (localStorage 'kis-lite'). Bez niego decyduje automat (liteUser null, applyLite niżej): słaby sprzęt
  // (≤ 4 rdzenie albo ≤ 4 GB pamięci), mapa, która zwalnia, albo kilka minut bez ruchu myszy i klawiszy.
  const LITE_KEY = 'kis-lite';
  let liteUser = (() => {
    const q = new URLSearchParams(location.search).get('lite');
    if (q === '1' || q === '0') return q === '1';
    try { const v = localStorage.getItem(LITE_KEY); if (v === '1' || v === '0') return v === '1'; } catch { /* bez pamięci */ }
    return null;
  })();
  const liteHw = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  let LITE = liteUser ?? liteHw;
  document.documentElement.toggleAttribute('data-lite', LITE);
  // Stałe ruchu z core/themes.js (window.KISMotion, tylko do odczytu): te same liczby widzą motywy, żeby zgrać krok.
  const MOTION = window.KISMotion;
  const SPEED = MOTION.speed; // pola na sekundę
  const DWELL_MS = MOTION.dwellMs; // minimalny pobyt w jednym miejscu, żeby agenci nie biegali w kółko
  const [CARRY_PAUSE_MS, WORK_PAUSE_MS] = MOTION.loopPauseMs; // pętla stanowiska: postój po kursie i przy pracy

  const HERO_NAMES = THEME.names.heroes;
  const PELTAST_NAMES = THEME.names.helpers;
  // Jedno zadanie = jeden kolor drużyny: znak na plecach postaci, flagi budowy i wstęga.
  const TEAM = THEME.team;

  // Miasto w środku: agora i osiem kwartałów 7×7 z ulicami między nimi; port na wschodnim brzegu.
  // Budowy zadań leżą na zewnętrznym pierścieniu — to rozbudowa miasta.
  const ANCHORS = {
    palace: [12, 12], scribe: [20, 12], treasury: [28, 12],
    archive: [12, 20], drill: [28, 20],
    forge: [12, 28], painter: [20, 28], camp: [28, 28],
    boats: [36, 13], harbor: [36, 21],
  };
  const PLOTS = { palace: [7, 7], archive: [6, 6], treasury: [6, 6], forge: [6, 6], scribe: [6, 6], painter: [6, 6], drill: [7, 6], camp: [6, 6], harbor: [6, 5], boats: [5, 5] };
  // Nazwa i podpis miejsca: słowa motywu (THEME.words.places), potem moduł rysunku, a gdy modułu brak — zapas.
  const placeWords = (key, M) => {
    const own = WORDS.places?.[key];
    const fb = WORDS.placesFallback?.[key] || [key, ''];
    return [own?.[0] || M?.name || fb[0], own?.[1] || M?.sub || fb[1]];
  };
  // Działki pod budowy 8×8 na zewnętrznym pierścieniu: budowla 3–6 pól (rośnie z projektem) w tylnym rogu,
  // przed nią plac na stół planów i drużynę. Kolejność = kolejność zajmowania: na zmianę północ i zachód,
  // więc już 2–4 projekty stoją łukiem wokół miasta; na końcu południe — budowle stojące przed miastem
  // mogłyby je zasłaniać, więc są też odsunięte dalej. Północ i zachód leżą przy samej krawędzi mapy:
  // wysokie dachy miasta (Pałac, Biblioteka, Kuźnia) zasłaniałyby drużynę stojącą bliżej.
  const SLOTS = [[12, 1], [1, 12], [28, 1], [1, 28], [20, 1], [1, 20], [1, 1], [20, 39], [1, 36], [12, 39], [28, 39]];
  const SLOT_W = 8;
  // Zachodni bok (bez narożnika): żuraw stoi z lewej, żeby nie wchodził na sąsiednią działkę.
  const craneLeft = (slot) => SLOTS[slot][0] < 4 && SLOTS[slot][1] >= 8;
  // Ściana budowli od otwartej strony: na zachodnim boku i w narożniku prawa (x = x0 + s, w stronę miasta),
  // na północy i południu lewa (y = y0 + s: w stronę miasta albo skraju mapy). Z drugiej strony stoi sąsiednia budowa.
  const openFace = (slot) => (SLOTS[slot][0] < 4 ? 'x' : 'y');
  // Stanowiska przy małej budowli (3–4 pola), we współrzędnych rysunku 4×4: przywódca przy stole planów, reszta
  // wokół frontu. Przy dużej (5–6 pól) front sięga pod dachy miasta albo pod sąsiednią budowę, więc drużyna staje
  // wzdłuż otwartej ściany: [t, d] = miejsce wzdłuż ściany (0–1) i odstęp od niej w polach.
  // Sprawdzone pomiarem zasłonięcia (pokrycie sylwetki przez obiekty rysowane przed nią) na każdej działce, rozmiary 3–6.
  const SITE_SPOTS = [[5.2, 4.55], [4.7, 2.6], [2.6, 4.7], [4.7, 1.4], [1.4, 4.7], [4.55, 5.2], [4.35, 2.0], [2.0, 4.35], [5.5, 3.5], [3.5, 5.5]];
  const BIG_SPOTS = [[0.64, 0.45], [0.5, 0.45], [0.78, 0.45], [0.57, 1.1], [0.71, 1.1], [0.85, 1.1], [0.43, 1.1], [0.6, 1.75], [0.92, 0.45], [0.97, 1.1]];
  const CENTER = [23.5, 23.5];
  const AGORA_R = 3; // agora: pola 20..26

  const ZONE_LOC = { code: 'forge', research: 'archive', brief: 'archive', terminal: 'drill', data: 'treasury', browser: 'boats', writing: 'scribe', design: 'painter', ship: 'harbor' };
  const STRUCT_OF = { feature: 'fort', other: 'fort', bug: 'catapult', code: 'catapult', ops: 'catapult', ship: 'trireme', design: 'statue', content: 'theater', research: 'temple', data: 'stoa' };
  const TASK_TEXT = { feature: 'nowa funkcjonalność', bug: 'naprawa', code: 'programowanie', ops: 'skrypty i utrzymanie', ship: 'wdrożenie', design: 'grafika i UI', content: 'treści', research: 'research', data: 'dane i raporty', other: 'zadanie' };
  const ACT_TEXT = WORDS.acts; // co robi agent na stanowisku (podpowiedzi, panel)
  const TOOL_OF = FIG.toolOf; // narzędzie w dłoni wg czynności (klucze A.TOOLS motywu)
  const STATUS_ORDER = { waiting: 0, busy: 1, idle: 2 };

  const $ = (s) => document.querySelector(s);
  const svg = $('#map');
  // Rozmiar mapy na ekranie bez odczytu układu: ResizeObserver podaje go po układzie, a do pierwszego pomiaru (i bez
  // ResizeObservera) zostaje zwykły odczyt. Szerokość mapy potrzebna jest w każdej klatce przesuwania i przybliżania,
  // a getBoundingClientRect wymuszał wtedy układ całej strony z tłumem postaci.
  const svgBox = { width: 0, height: 0 };
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(([e]) => {
      const b = e.borderBoxSize?.[0];
      svgBox.width = b ? b.inlineSize : e.contentRect.width;
      svgBox.height = b ? b.blockSize : e.contentRect.height;
    }).observe(svg);
  }
  const svgSize = () => (svgBox.width ? svgBox : svg.getBoundingClientRect());
  const layers = { terrain: $('#terrain'), ground: $('#ground'), objects: $('#objects'), labels: $('#labels') };
  // Ozdoby mapy w 30 kl./s: każda nieskończona pętla CSS w #map poza postaciami (.w) — błyski wody, dym, ogień,
  // flagi i kurz budów, „zzz”, pieczęć na wstędze — dostaje przy animationstart schodkowy czas (easing steps(n)
  // efektu, n = czas cyklu × 30): wartość zmienia się najwyżej 30 razy na sekundę, a łagodne wejścia i zejścia
  // z klatek kluczowych zostają. Między schodkami styl się nie zmienia, więc przeglądarka nie przerysowuje ozdoby
  // (o ok. 1/3 mniej zadań rastra przy spokojnej mapie). Animacja zostaje zwykłą animacją CSS: pauzy z lekkiej grafiki
  // i karta w tle działają jak dotąd. Sprawdzony i odrzucony wariant: skrypt przesuwający wszystkie ozdoby naraz co
  // 1/30 s (pause + currentTime) — w pomiarze dawał dwa razy więcej zadań rastra niż zwykłe animacje co klatkę.
  // Częstość: --deco-fps w :root (style.css); do pomiaru ?deco= (0: co klatkę).
  const DECO_FPS = (() => {
    const q = new URLSearchParams(location.search).get('deco');
    const v = q != null ? +q : parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--deco-fps'));
    return v > 0 && v < 50 ? v : 0;
  })();
  // Zdarzenia zbieramy i obsługujemy razem w tej samej klatce (zdarzenia animacji przychodzą przed wywołaniami rAF):
  // getAnimations() wymusza przeliczenie stylu, a updateTiming je unieważnia, więc obsługa po jednym zdarzeniu
  // przeliczała styl mapy raz na każdą zaczynającą się ozdobę. Najpierw wszystkie odczyty (najwyżej jedno
  // przeliczenie), potem wszystkie zapisy.
  if (DECO_FPS) {
    const decoQ = [];
    const decoRun = () => {
      const todo = [];
      for (const [el, name] of decoQ) {
        if (!el.isConnected) continue;
        const a = el.getAnimations().find((x) => x.animationName === name);
        const tm = a?.effect?.getTiming();
        if (tm && tm.iterations === Infinity && tm.easing === 'linear') todo.push([a, tm]);
      }
      decoQ.length = 0;
      for (const [a, tm] of todo) a.effect.updateTiming({ easing: `steps(${Math.max(2, Math.round((tm.duration / 1000) * DECO_FPS))})` });
    };
    svg.addEventListener('animationstart', (e) => {
      if (e.target.closest('.w')) return;
      if (!decoQ.length) requestAnimationFrame(decoRun);
      decoQ.push([e.target, e.animationName]);
    });
  }
  const wrap = $('#mapWrap');
  const tip = $('#tip');
  $('#defs').innerHTML = A.DEFS + (A.NATURE_DEFS || '');

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clip = (s, n) => { s = String(s ?? ''); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
  const vendorTag = (v) => (typeof window.vendorTag === 'function' ? window.vendorTag(v) : (v || 'CLAUDE').toUpperCase());
  const modelOf = (a) => window.modelInfo(a?.vendor, a?.model); // nazwa i status modelu; bez danych label to nazwa dostawcy
  // Skraca po całych słowach i nie zostawia na końcu „w”, „na”, „do”…
  const STOPWORD = /[\s\-—–:,.]+(w|we|na|do|z|ze|i|o|od|po|za|u|dla|przy|oraz|a|bez|nad|pod|przez)$/i;
  function clipWords(text, n) {
    const t = String(text ?? '').replace(/\s+/g, ' ').trim();
    if (t.length <= n) return t;
    const cut = t.slice(0, n);
    const br = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('-'));
    let head = br > n * 0.45 ? cut.slice(0, br) : cut.slice(0, n - 1);
    for (let k = 0; k < 2; k++) head = head.replace(STOPWORD, '');
    return `${head.replace(/[\s\-—–:,.]+$/, '')}…`;
  }
  const svgEl = (tag, attrs = {}) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  // Błąd w części, która działa w każdej klatce albo przy każdej migawce, zgłaszamy raz (inaczej zalałby konsolę).
  const reported = new Set();
  function oops(what, e) {
    if (reported.has(what)) return;
    reported.add(what);
    console.error(`[sparta] ${what}`, e);
  }
  // Odmiana po liczebniku: [1, 2–4, 5+] i opcjonalnie czwarta forma dla 22–24, 32–34, 102… — rzeczowniki męskoosobowe
  // biorą wtedy dopełniacz („22 projektantów”, ale „2 projektanci”, „22 skrzaty”). Bez czwartej formy jak 2–4.
  function plural(n, [one, few, many, compound = few]) {
    if (n === 1) return one;
    const d = n % 10;
    const t = n % 100;
    if (d >= 2 && d <= 4 && (t < 12 || t > 14)) return n > 20 ? compound : few;
    return many;
  }
  function ago(ts) {
    if (!ts) return '';
    const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (s < 60) return `${s} s temu`;
    if (s < 3600) return `${Math.floor(s / 60)} min temu`;
    return `${Math.floor(s / 3600)} h temu`;
  }
  const clock = (ts) => new Date(ts).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function hash(x, y, s = 0) {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s + 1, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, y, s) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const sm = (t) => t * t * (3 - 2 * t);
    const u = sm(x - xi);
    const v = sm(y - yi);
    const a = hash(xi, yi, s);
    const b = hash(xi + 1, yi, s);
    const c = hash(xi, yi + 1, s);
    const d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- miejsca pracy z modułów ----------
  // Zapas, gdy motyw nie ma modułu miejsca (albo moduł jest niepełny): prosty dom z rdzenia na tej samej działce.
  function fallbackPlace(key) {
    const [W, D] = PLOTS[key];
    const [name, sub] = placeWords(key, null);
    return {
      name, sub, plot: [W, D], ground: [{ rect: [0, 0, W, D], type: 'dirt' }], block: [[0, 0, 3, 3]], door: [W - 1, 3],
      spots: [{ x: 3.7, y: 1.3, face: -1 }, { x: 3.7, y: 2.5, face: -1 }, { x: 1.3, y: 3.7, face: 1 }],
      sign: [1.5, 1.5, 100],
      sail: key === 'boats' ? [[8, 1], [12, -1], [15, 1], [14, 4], [10, 4]] : null,
      walk: key === 'boats' ? [[W, 2, 4, 1]] : key === 'harbor' ? [[W, 2, 5, 1]] : [],
      draw(x0, y0) {
        return [
          { ground: true, s: A.shadowBox(x0, y0, 3, 3, 70) },
          { d: x0 + y0 + 3, s: A.boxM(x0, y0, 3, 3, 56, '#cdb78e', 0, 'stone') + A.gableX(x0, y0, 3, 3, 56, 22, '#a64b2a', '#cdb78e') },
        ];
      },
    };
  }
  const validPlace = (M) => M && Array.isArray(M.plot) && Array.isArray(M.door) && Array.isArray(M.spots) && M.spots.length && typeof M.draw === 'function';

  const LOCS = {};
  for (const [key, [ax, ay]] of Object.entries(ANCHORS)) {
    const M = validPlace(THEME.places[key]) ? THEME.places[key] : fallbackPlace(key);
    const pt = (p) => [ax + p[0], ay + p[1], ...p.slice(2)];
    const rc = (r) => [ax + r[0], ay + r[1], r[2], r[3]];
    const [W, D] = M.plot;
    const [name, sub] = placeWords(key, M);
    LOCS[key] = {
      key, act: key, module: M, name, sub, x0: ax, y0: ay, w: W, d: D,
      door: pt(M.door),
      spots: M.spots.map((s) => ({ x: ax + s.x, y: ay + s.y, z: s.z || 0, face: s.face === -1 ? -1 : 1, act: s.act || key, role: s.role || '', loop: s.loop ? s.loop.map(pt) : null })),
      block: (M.block || []).map(rc), walk: (M.walk || []).map(rc), water: (M.water || []).map(rc),
      ground: (M.ground || []).map((g) => ({ rect: rc(g.rect), type: g.type })),
      sign: pt(M.sign || [W / 2, D / 2, 100]), sail: M.sail ? M.sail.map(pt) : null, center: [ax + W / 2, ay + D / 2],
    };
  }
  // Trasa rejsu łodzi musi zmieścić się na morzu: w razie potrzeby ściskamy ją do pasa wody na wschodzie.
  {
    const B = LOCS.boats;
    const X0 = 43.6;
    const X1 = N - 2;
    const Y0 = Math.max(2, B.y0 - 8);
    const Y1 = B.y0 + 6;
    if (B.sail && B.sail.length > 2) {
      const xs = B.sail.map((p) => p[0]);
      const ys = B.sail.map((p) => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      // Każdą oś dopasowujemy osobno i tylko wtedy, gdy wystaje — kształt trasy zostaje.
      const fit = (v, a, b, A0, A1) => {
        if (a >= A0 && b <= A1) return v;
        const k = Math.min(1, (A1 - A0) / Math.max(1e-6, b - a));
        const off = Math.min(Math.max(A0, a), A1 - (b - a) * k);
        return off + (v - a) * k;
      };
      B.sail = B.sail.map(([x, y]) => [fit(x, x0, x1, X0, X1), fit(y, y0, y1, Y0, Y1)]);
    } else {
      B.sail = [[44.5, B.y0 + 1], [46.5, B.y0 - 3], [48, B.y0 - 1], [47.5, B.y0 + 3], [45, B.y0 + 4]];
    }
  }
  const AGORA = { key: 'agora', act: 'site', door: [26, 26], center: [...CENTER], spots: [[25.6, 22.9], [25.6, 24.1], [22.9, 25.6], [24.1, 25.6]].map(([x, y]) => ({ x, y, z: 0, face: 1, act: 'site' })) };
  for (const s of AGORA.spots) s.face = s.x - s.y > 0 ? -1 : 1;

  // ---------- siatka terenu ----------
  const idx = (x, y) => y * N + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  const T = new Array(N * N).fill('grass');
  const BLOCK = new Uint8Array(N * N); // stałe przeszkody
  const SLOTBLOCK = new Uint8Array(N * N); // wszystkie place budowy (do wytyczania dróg)
  const SITEBLOCK = new Uint8Array(N * N); // aktywne budowy (do chodzenia)
  const RES = new Uint8Array(N * N); // tu nie sadzimy drzew i nie siejemy pól
  const LOW = new Uint8Array(N * N); // przed miejscami pracy: tylko niskie krzewy i kamienie (drzewa zasłaniałyby pracujących)
  const rect = (x0, y0, w, d, fn) => {
    for (let y = Math.floor(y0); y < y0 + d; y++) for (let x = Math.floor(x0); x < x0 + w; x++) if (inside(x, y)) fn(x, y);
  };
  // Morze na wschodzie (duże x); linia brzegu, także poza mapą, jest w core/landscape.js (wspólna dla stylów).
  const { coastX, seaAt } = THEME.landscape;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let type = 'grass';
      if (seaAt(x, y)) type = 'sea';
      else if (seaAt(x + 1.4, y)) type = 'sand';
      else if (x + y < 5 + 0.9 * Math.sin(x * 1.7) || x < 1 || y < 1) type = 'rock';
      if (Math.max(Math.abs(x - 23), Math.abs(y - 23)) <= AGORA_R) type = 'agora';
      T[idx(x, y)] = type;
    }
  }
  for (const L of Object.values(LOCS)) {
    rect(L.x0 - 1, L.y0 - 1, L.w + 2, L.d + 2, (x, y) => { RES[idx(x, y)] = 1; });
    rect(L.x0, L.y0, L.w, L.d, (x, y) => { if (T[idx(x, y)] === 'sea' || T[idx(x, y)] === 'rock') T[idx(x, y)] = 'sand'; });
    for (const g of L.ground) rect(...g.rect, (x, y) => { T[idx(x, y)] = g.type; });
    for (const r of L.water) rect(...r, (x, y) => { T[idx(x, y)] = 'sea'; });
    for (const r of L.walk) rect(...r, (x, y) => { T[idx(x, y)] = 'pier'; RES[idx(x, y)] = 1; });
    for (const r of L.block) rect(...r, (x, y) => { BLOCK[idx(x, y)] = 1; });
    for (const p of [L.door, ...L.spots.map((s) => [s.x, s.y])]) rect(Math.floor(p[0]) - 1, Math.floor(p[1]) - 1, 3, 3, (x, y) => { RES[idx(x, y)] = 1; });
    rect(L.x0, L.y0, L.w + 3, L.d + 3, (x, y) => { LOW[idx(x, y)] = 1; });
    if (L.sail) for (const [x, y] of L.sail) rect(Math.floor(x) - 1, Math.floor(y) - 1, 3, 3, (gx, gy) => { if (T[idx(gx, gy)] !== 'sea' && T[idx(gx, gy)] !== 'pier' && !RES[idx(gx, gy)]) T[idx(gx, gy)] = 'sea'; });
  }
  rect(22, 22, 3, 3, (x, y) => { BLOCK[idx(x, y)] = 1; });
  rect(19, 19, 9, 9, (x, y) => { RES[idx(x, y)] = 1; });

  // Geometria budowy o boku s w działce: budowla w tylnym rogu, stół planów i stanowiska przed nią.
  // Rysunek budowli jest zaprojektowany na 4×4 i skalowany o s/4 wokół środka.
  function siteGeometry(slot, s = 4) {
    const [x0, y0] = SLOTS[slot];
    const f = s / 4;
    const cx = x0 + s / 2;
    const cy = y0 + s / 2;
    const at = ([px, py]) => [cx + (px - 2) * f, cy + (py - 2) * f];
    const table = at([4.75, 4.75]);
    const right = [x0 + s, y0 + Math.floor(s / 2)];
    const left = [x0 + Math.floor(s / 2), y0 + s];
    const useRight = Math.hypot(right[0] - CENTER[0], right[1] - CENTER[1]) <= Math.hypot(left[0] - CENTER[0], left[1] - CENTER[1]);
    const spot = ([x, y], t = [cx, cy]) => ({ x, y, z: 0, face: t[0] - t[1] >= x - y ? 1 : -1, act: 'site', loop: null });
    const spots = s <= 4
      ? SITE_SPOTS.map((p, i) => spot(at(p), i === 0 || i === 5 ? table : undefined))
      : BIG_SPOTS.map(([t, d]) => spot(openFace(slot) === 'x' ? [x0 + s + d, y0 + t * s] : [x0 + t * s, y0 + s + d]));
    return { key: null, x0, y0, s, f, cx, cy, act: 'site', door: useRight ? right : left, spots, center: [cx, cy] };
  }
  // Działki pod budowy: droga kończy się na wytyczonym placu (paliki i sznur z buildLots), a nie w szczerym polu.
  // Ziemi nie odkrywamy na całej działce — rozkopany grunt rysuje sama budowa, a pusta działka zostaje łąką
  // (jedenaście brązowych kwadratów robiło z mapy szachownicę).
  SLOTS.forEach((_, i) => {
    const g = siteGeometry(i, 6);
    rect(g.x0, g.y0, 6, 6, (x, y) => { SLOTBLOCK[idx(x, y)] = 1; });
    rect(g.x0 - 1, g.y0 - 1, SLOT_W + 2, SLOT_W + 2, (x, y) => { RES[idx(x, y)] = 1; if (T[idx(x, y)] === 'rock' && x > 0 && y > 0) T[idx(x, y)] = 'grass'; });
    rect(g.x0, g.y0, SLOT_W + 4, SLOT_W + 4, (x, y) => { LOW[idx(x, y)] = 1; }); // przed działką tylko niskie krzewy
  });

  // ---------- A* ----------
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  class Heap {
    constructor() { this.k = []; this.p = []; }
    get size() { return this.k.length; }
    push(k, p) {
      const { k: K, p: P } = this;
      let i = K.length;
      K.push(k);
      P.push(p);
      while (i > 0) {
        const j = (i - 1) >> 1;
        if (P[j] <= P[i]) break;
        [K[i], K[j]] = [K[j], K[i]];
        [P[i], P[j]] = [P[j], P[i]];
        i = j;
      }
    }
    pop() {
      const { k: K, p: P } = this;
      const top = K[0];
      const lk = K.pop();
      const lp = P.pop();
      if (K.length) {
        K[0] = lk;
        P[0] = lp;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1;
          const r = l + 1;
          let m = i;
          if (l < K.length && P[l] < P[m]) m = l;
          if (r < K.length && P[r] < P[m]) m = r;
          if (m === i) break;
          [K[i], K[m]] = [K[m], K[i]];
          [P[i], P[m]] = [P[m], P[i]];
          i = m;
        }
      }
      return top;
    }
  }
  function astar(start, isGoal, h, walk, cost) {
    if (!inside(start[0], start[1])) return null;
    const S = idx(start[0], start[1]);
    const g = new Float64Array(N * N).fill(Infinity);
    const came = new Int32Array(N * N).fill(-1);
    const closed = new Uint8Array(N * N);
    const heap = new Heap();
    g[S] = 0;
    heap.push(S, h(start[0], start[1]));
    while (heap.size) {
      const cur = heap.pop();
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % N;
      const cy = (cur / N) | 0;
      if (isGoal(cx, cy)) {
        const out = [];
        for (let c = cur; c !== -1; c = came[c]) out.push([c % N, (c / N) | 0]);
        return out.reverse();
      }
      for (const [dx, dy] of DIRS) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (!inside(nx, ny) || !walk(nx, ny)) continue;
        if (dx && dy && (!walk(cx + dx, cy) || !walk(cx, cy + dy))) continue;
        const ni = idx(nx, ny);
        if (closed[ni]) continue;
        const ng = g[cur] + cost(nx, ny) * (dx && dy ? Math.SQRT2 : 1);
        if (ng < g[ni]) {
          g[ni] = ng;
          came[ni] = cur;
          heap.push(ni, ng + h(nx, ny));
        }
      }
    }
    return null;
  }
  const octile = (dx, dy) => Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  const passable = (x, y) => inside(x, y) && T[idx(x, y)] !== 'sea' && T[idx(x, y)] !== 'rock';
  const isAgora = (x, y) => T[idx(x, y)] === 'agora';

  // Drogi: od drzwi każdego miejsca i każdej budowy do agory; już wytyczone drogi są tańsze, więc sieć się łączy.
  const roadRuns = [];
  {
    const doors = [...SLOTS.map((_, i) => siteGeometry(i, 6).door), ...Object.values(LOCS).map((L) => L.door)];
    const walk = (x, y) => passable(x, y) && !BLOCK[idx(x, y)] && !SLOTBLOCK[idx(x, y)];
    const cost = (x, y) => ({ road: 0.4, agora: 0.5, pier: 1.2, sand: 1.2, paved: 0.8, quay: 0.8, dirt: 0.9 }[T[idx(x, y)]] ?? 1);
    const h = (x, y) => octile(Math.max(0, Math.abs(x - 23) - AGORA_R), Math.max(0, Math.abs(y - 23) - AGORA_R)) * 0.4;
    for (const door of doors) {
      const path = astar(door, isAgora, h, walk, cost);
      if (!path) continue;
      let run = [];
      const flush = () => { if (run.length > 1) roadRuns.push(run); run = []; };
      for (let i = 0; i < path.length; i++) {
        const [x, y] = path[i];
        const t = T[idx(x, y)];
        if (t === 'grass' || t === 'sand' || t === 'road') {
          T[idx(x, y)] = 'road';
          if (!run.length && i > 0) run.push([path[i - 1][0] + 0.5, path[i - 1][1] + 0.5]);
          run.push([x + 0.5, y + 0.5]);
        } else {
          if (run.length) run.push([x + 0.5, y + 0.5]);
          flush();
        }
      }
      flush();
    }
  }

  // Pola uprawne w wolnych miejscach.
  const fields = [];
  {
    const rnd = seeded(11);
    for (let tries = 0; tries < 900 && fields.length < 11; tries++) {
      const w = 3 + Math.floor(rnd() * 2);
      const d = 2 + Math.floor(rnd() * 2);
      const x = 2 + Math.floor(rnd() * (N - w - 4));
      const y = 2 + Math.floor(rnd() * (N - d - 4));
      let ok = true;
      rect(x - 1, y - 1, w + 2, d + 2, (gx, gy) => { const i = idx(gx, gy); if (T[i] !== 'grass' || RES[i] || BLOCK[i]) ok = false; });
      if (!ok) continue;
      rect(x, y, w, d, (gx, gy) => { T[idx(gx, gy)] = 'field'; RES[idx(gx, gy)] = 1; });
      fields.push({ rect: [x, y, w, d], kind: fields.length % 3 === 2 ? 'vine' : 'wheat' });
    }
  }

  const walkAgent = (x, y) => passable(x, y) && !BLOCK[idx(x, y)] && !SITEBLOCK[idx(x, y)];
  const agentCost = (x, y) => ({ road: 0.6, agora: 0.7, pier: 0.8, paved: 0.8, quay: 0.8, dirt: 1, sand: 1.3, field: 2.5 }[T[idx(x, y)]] ?? 1.6);
  function route(start, goal) {
    return astar(start, (x, y) => x === goal[0] && y === goal[1], (x, y) => octile(Math.abs(x - goal[0]), Math.abs(y - goal[1])) * 0.6, walkAgent, agentCost);
  }

  // ---------- przyroda: drzewa, krzewy, skały, trzciny, kwiaty ----------
  // Rozstawiamy je przed malowaniem terenu, żeby ich miękkie cienie trafiły na płótno.
  // Rodzaje to sloty rdzenia (olive, cypress, oak, pine, bush, rock, reeds, flowers); rysunek i znaczenie daje motyw,
  // a progi losowania i wybór gatunku — THEME.nature.
  const nature = [];
  function placeNature() {
    const NAT = THEME.nature;
    const has = (k) => typeof A[k] === 'function';
    const kScale = (kind, k) => (NAT.kindScale?.[kind] ? k * NAT.kindScale[kind] : k);
    const nearSea = (x, y) => DIRS.some(([dx, dy]) => inside(x + dx, y + dy) && T[idx(x + dx, y + dy)] === 'sea');
    for (let y = 1; y < N - 1; y++) {
      for (let x = 1; x < N - 1; x++) {
        const i = idx(x, y);
        const t = T[i];
        if (RES[i] || BLOCK[i]) continue;
        const r = hash(x, y, 1);
        const ox = x + 0.3 + hash(x, y, 5) * 0.4;
        const oy = y + 0.3 + hash(x, y, 6) * 0.4;
        const k = 0.9 + hash(x, y, 8) * 0.35;
        if (t === 'sand') {
          if (nearSea(x, y) && has('reeds') && r < NAT.reeds) nature.push({ kind: 'reeds', gx: ox, gy: oy, k });
          else if (r > NAT.sandRock) { BLOCK[i] = 1; nature.push({ kind: 'rock', gx: ox, gy: oy, k: k * 0.9, block: true }); }
          continue;
        }
        if (t !== 'grass') continue;
        const grove = vnoise(x / 4.2, y / 4.2, 7) > NAT.groveNoise;
        const v = hash(x, y, 2);
        if (r < (grove ? NAT.grove : NAT.tree) && !LOW[i]) {
          BLOCK[i] = 1;
          const kind = NAT.pickTree(v, grove, has);
          nature.push({ kind, gx: ox, gy: oy, k: kScale(kind, k), block: true });
        } else if (r > (vnoise(x / 3, y / 3, 13) > NAT.bushClump ? NAT.bush[1] : NAT.bush[0])) {
          // Makia: krzewy w kępach.
          nature.push({ kind: 'bush', gx: ox, gy: oy, k });
        } else if (r > (vnoise(x / 3.5, y / 3.5, 17) > NAT.rockClump ? NAT.rock[1] : NAT.rock[0])) {
          // Skały w skupiskach.
          BLOCK[i] = 1;
          nature.push({ kind: 'rock', gx: ox, gy: oy, k, block: true });
        } else if (r > NAT.flowers && has('flowers')) {
          nature.push({ kind: 'flowers', gx: ox, gy: oy, k });
        }
      }
    }
    // Za przednią krawędzią kraina trwa dalej: gaje oliwne, cyprysy i krzewy (tylko ozdoba, poza siatką ruchu).
    for (let y = N + 1; y < N + 7; y++) {
      for (let x = 1; x < N; x++) {
        if (seaAt(x + 2.4, y)) continue;
        const r = hash(x, y, 51);
        const grove = vnoise(x / 4.2, y / 4.2, 7) > NAT.front.groveNoise;
        const k = 0.9 + hash(x, y, 8) * 0.35;
        const ox = x + 0.3 + hash(x, y, 5) * 0.4;
        const oy = y + 0.3 + hash(x, y, 6) * 0.4;
        if (r < (grove ? NAT.front.grove : NAT.front.tree)) {
          const v = hash(x, y, 2);
          const kind = NAT.pickFront(v, has);
          nature.push({ kind, gx: ox, gy: oy, k: kScale(kind, k) });
        } else if (r > NAT.front.bush) {
          nature.push({ kind: 'bush', gx: ox, gy: oy, k });
        }
      }
    }
  }

  // ---------- teren ----------
  const statics = []; // { d, el } posortowane po głębokości
  let terrainImg = null;
  function buildTerrain() {
    const typeFor = (x, y) => {
      const t = T[idx(x, y)];
      return t === 'road' ? 'grass' : t === 'pier' ? 'sea' : t;
    };
    // Miękkie cienie: budynki (z wysokości tabliczki) i drzewa.
    const shadows = [];
    const shadowOf = (x0, y0, w, d, h, a) => {
      const k = Math.min(3.2, h / 38);
      return { pts: [[x0, y0], [x0 + w, y0], [x0 + w, y0 + d], [x0 + w - k, y0 + d + k], [x0 - k, y0 + d + k], [x0 - k, y0 + k]], a };
    };
    for (const L of Object.values(LOCS)) {
      const h = (L.sign[2] || 100) * 0.8;
      for (const [x0, y0, w, d] of L.block) shadows.push(shadowOf(x0, y0, w, d, w * d >= 4 ? h : h * 0.3, w * d >= 4 ? 0.3 : 0.18));
    }
    if (LOOK.monumentShadow) shadows.push(shadowOf(...LOOK.monumentShadow));
    const SH = THEME.nature.shadow;
    const NS_ = A.NATURE_SCALE || {};
    const blobs = nature.filter((n) => SH[n.kind]?.[0] && typeof A[n.kind] === 'function').map((n) => {
      const f = n.k * (NS_[n.kind] || 1);
      return { gx: n.gx - 0.32 * f, gy: n.gy + 0.32 * f, rx: SH[n.kind][0] * f, ry: SH[n.kind][1] * f, a: 0.24 };
    });
    // Daleki plan sięga tak daleko, jak da się odsunąć widok (z zapasem na ekrany pionowe i bardzo szerokie).
    const far = { x0: WORLD.x - 3800, y0: WORLD.y - 5000, x1: WORLD.x + WORLD.w + 3800, y1: WORLD.y + WORLD.h + 5000, scale: 1 / 16 };
    terrainImg = window.Terrain.paint({ N, type: typeFor, iso, outside: THEME.landscape.outside, coast: coastX, far, roads: roadRuns, fields, shadows, blobs, scale: LOOK.terrainScale || 1, look: LOOK, textures: THEME.textures });
    const c = terrainImg.canvas;
    c.id = 'terrainCanvas';
    c.setAttribute('aria-hidden', 'true');
    wrap.insertBefore(c, svg);
    if (terrainImg.far) {
      const fc = terrainImg.far.canvas;
      fc.id = 'farCanvas';
      fc.setAttribute('aria-hidden', 'true');
      wrap.insertBefore(fc, c);
    }

    let s = '';
    const isLand = (x, y) => inside(x, y) && T[idx(x, y)] !== 'sea' && T[idx(x, y)] !== 'pier';
    for (let y = 0; y < N && LOOK.glints; y++) {
      for (let x = 0; x < N; x++) {
        if (T[idx(x, y)] !== 'sea' || hash(x, y, 9) < 0.83 || DIRS.some(([dx, dy]) => isLand(x + dx, y + dy))) continue;
        // Słońce odbija się w wodzie: drobne błyski, które pojawiają się i gasną. Jeden na pole w co szóstym polu
        // otwartej wody (ok. 35 na mapę, dawniej 116): każdy błysk to przerysowanie kawałka morza, a rzadsze, nieco
        // dłuższe błyski dalej ożywiają wodę.
        const [cx, cy] = iso(x + hash(x, y, 10), y + hash(x, y, 20));
        s += `<ellipse class="glint" style="animation-delay:-${(hash(x, y, 4) * 6).toFixed(2)}s" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(2.2 + hash(x, y, 30) * 2.8).toFixed(1)}" ry=".8"/>`;
      }
    }
    // Tło za tylnymi krawędziami mapy (antyk: góry Tajgetu) — Landscape.mountains motywu.
    try { s += THEME.landscape.mountains?.({ A, iso, hash, vnoise, isLand }) || ''; } catch (e) { console.error('[sparta] tło mapy', e); }
    layers.terrain.innerHTML = s;
  }

  function addStatic(d, inner, attrs = {}) {
    const g = svgEl('g', attrs);
    g.innerHTML = inner;
    statics.push({ d, el: g });
    return g;
  }
  function upperBound(d) {
    let lo = 0;
    let hi = statics.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (statics[m].d <= d) lo = m + 1;
      else hi = m;
    }
    return lo;
  }
  function insertStatic(item) {
    const i = upperBound(item.d);
    statics.splice(i, 0, item);
    layers.objects.insertBefore(item.el, statics[i + 1]?.el || null);
  }
  function removeStatic(item) {
    const i = statics.indexOf(item);
    if (i >= 0) statics.splice(i, 1);
    item.el.remove();
  }
  // Przestawienie w DOM bez wyjmowania: moveBefore zachowuje stan animacji (wyjęcie i wstawienie zaczyna je od nowa).
  // plain: zwykłe wstawienie — dla elementu, któremu w tej klatce zmieniły się klasy (Chrome gubi wtedy przeliczenie
  // stylu po moveBefore: leżący w obozie zostawał narysowany na stojąco).
  const moveNode = (parent, node, ref, plain = false) => {
    if (node.nextSibling === ref && node.parentNode === parent) return;
    if (!plain && parent.moveBefore && node.isConnected) {
      try { parent.moveBefore(node, ref); return; } catch { /* starsza przeglądarka: zwykłe wstawienie */ }
    }
    parent.insertBefore(node, ref);
  };
  // Nowa głębokość obiektu statycznego (budowa po zmianie rozmiaru): to samo miejsce w kolejności, jeśli się da.
  function moveStatic(item, d) {
    if (item.d === d) return;
    const i = statics.indexOf(item);
    if (i < 0) return;
    statics.splice(i, 1);
    item.d = d;
    const j = upperBound(d);
    statics.splice(j, 0, item);
    // Ci sami sąsiedzi: element zostaje, gdzie jest (agenci między obiektami ułożą się w następnej klatce).
    // Zwykłe wstawienie: budowie zmieniają się przy tym klasy stanu (animacje i tak wyrównuje syncAnims).
    if (j === i) return;
    moveNode(layers.objects, item.el, statics[j + 1]?.el || null, true);
  }

  const locGroups = new Map(); // klucz miejsca -> grupy SVG (do podświetlania „w pracy”)
  const signs = new Map();
  function buildWorld() {
    let ground = '';
    for (const [key, L] of Object.entries(LOCS)) {
      let pieces = [];
      try { pieces = L.module.draw(L.x0, L.y0, A) || []; } catch (e) { console.error(`[sparta] ${key}.draw`, e); }
      const groups = [];
      for (const p of pieces) {
        if (p.ground) ground += p.s;
        else groups.push(addStatic(p.d, p.s, { class: `loc loc-${key}`, 'data-kind': 'loc', 'data-id': key }));
      }
      locGroups.set(key, groups);
    }
    // Pomnik na środku agory (stopa 3×3 od pola 22,22): napis SVG albo kawałki jak w miejscach ({ d, s } / { ground, s }).
    let monument = '';
    try { monument = typeof A.monument === 'function' ? A.monument(22.5, 22.5) || '' : ''; } catch (e) { console.error('[sparta] pomnik', e); }
    const monPieces = Array.isArray(monument) ? monument.filter((p) => p && p.s) : monument ? [{ d: 47, s: monument }] : [];
    for (const p of monPieces) if (p.ground) ground += p.s;
    layers.ground.innerHTML = ground;
    for (const p of monPieces) if (!p.ground) addStatic(p.d ?? 47, p.s, { class: 'monument' });
    for (const n of nature) {
      if (typeof A[n.kind] !== 'function') continue;
      let svgStr = '';
      try { svgStr = A[n.kind](n.gx, n.gy, n.k); } catch (e) { console.error('[sparta] przyroda', n.kind, e); }
      if (svgStr) addStatic(n.gx + n.gy, svgStr, { class: `tree nat-${n.kind}` });
    }
    buildLots();
    statics.sort((a, b) => a.d - b.d);
    for (const s of statics) layers.objects.append(s.el);
    for (const [key, L] of Object.entries(LOCS)) signs.set(key, makeSign(key, L));
  }

  // ---------- wypiekanie: statyczne obiekty -> bitmapy z fakturą materiału i światłem ----------
  // Części animowane (ogień, flagi, dym, iskry, łodzie) zostają w SVG nad bitmapą.
  // Klasy animacji z kontraktu (A.ANIM, core/art.js) i własne klasy motywu (THEME.anim).
  const ANIM_SEL = [...(A.ANIM || []), ...THEME.anim].map((c) => `.${c}`).join(',');
  const DEF_SEL = 'defs,linearGradient,radialGradient,pattern,clipPath,mask,filter,symbol,marker';
  // Rozdzielczość wypieku (piksele bitmapy na jednostkę mapy). Mapa pozwala na 4 piksele ekranu na jednostkę, a ziarno
  // leży w pikselach bitmapy, więc przy 2 pomnik i warsztaty robiły się bryłą kropek. Drzewa, których jest najwięcej i
  // które nie mają drobnych krawędzi, zostają przy 2; pomnik ogląda się z bliska, więc dostaje najwięcej.
  const BAKE_RES = 2;
  const bakeRes = (g) => (g.classList.contains('monument') ? 4 : g.classList.contains('tree') ? BAKE_RES : 3);
  const BAKE_MAX_PX = 12e6; // powyżej jeden wypiek za długo trzymałby główny wątek; schodzimy o stopień, a nie do SVG
  // Ziarno materiału: warsztaty są jasne (tynk, marmur), więc ziarno ledwie je muska. Budowy mają średnie tony
  // (piaskowiec, drewno), na których to samo ziarno robi papier ścierny — tam tylko ślad ziarna, faktury
  // rysuje structures.js. Światło (jaśniej z prawej u góry) dostają wszystkie. Liczby i ziarno: THEME.look.bake.
  const GRAIN = LOOK.bake.grain;
  const BAKE_Q = LOOK.bake.quality ?? 1; // jakość WebP wypieku (1 — prawie bezstratnie)
  const SITE_GRAIN = LOOK.bake.siteGrain;
  let grain = null;
  const grainCanvas = () => {
    const g = LOOK.bake.grainCanvas;
    return (typeof g === 'function' ? g() : g) || window.Terrain.noiseCanvas(128, 99);
  };
  function postProcess(c, grainAlpha = GRAIN) {
    const ctx = c.getContext('2d');
    const { width: w, height: h } = c;
    const m = document.createElement('canvas');
    m.width = w;
    m.height = h;
    const g = m.getContext('2d');
    if (grainAlpha > 0) {
      grain ||= grainCanvas();
      // Ziarno materiału (kamień, drewno, tynk przestają być płaskie).
      g.drawImage(c, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = g.createPattern(grain, 'repeat');
      g.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = grainAlpha;
      ctx.drawImage(m, 0, 0);
      g.globalCompositeOperation = 'copy';
    }
    // Światło: jaśniej z prawej u góry, ciemniej z lewej u dołu.
    g.drawImage(c, 0, 0);
    g.globalCompositeOperation = 'source-in';
    const lg = g.createLinearGradient(w, 0, 0, h);
    lg.addColorStop(0, '#fff');
    lg.addColorStop(1, '#000');
    g.fillStyle = lg;
    g.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = LOOK.bake.light;
    ctx.drawImage(m, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  // Definicje do wypieku: każdy kawałek dostaje tylko te, których używa (z zależnościami) — drzewo nie parsuje
  // faktur budynków. Własne definicje kawałka mają pierwszeństwo: nie dokładamy ich starszych kopii (przycięcie
  // posągu na budowie zmienia się z postępem, a pierwsza definicja o danym id wygrywa).
  const defIndex = new Map();
  const REF = /url\(\s*['"]?#([^'")\s]+)['"]?\s*\)|href\s*=\s*["']#([^"']+)["']/g;
  const OWN_ID = /\sid\s*=\s*["']([^"']+)["']/g;
  function harvestDefs(html, into = new Map()) {
    if (!html) return into;
    const box = svgEl('g');
    box.innerHTML = html;
    for (const e of box.querySelectorAll('linearGradient,radialGradient,pattern,filter,clipPath,mask')) if (e.id && !into.has(e.id)) into.set(e.id, e.outerHTML);
    return into;
  }
  function defsFor(html, local = null) {
    if (!defIndex.size) harvestDefs(A.DEFS + (A.NATURE_DEFS || ''), defIndex);
    const own = new Set([...html.matchAll(OWN_ID)].map((m) => m[1]));
    const ids = new Map();
    const visit = (str) => {
      for (const m of str.matchAll(REF)) {
        const id = m[1] || m[2];
        if (ids.has(id) || own.has(id)) continue;
        const def = local?.get(id) || defIndex.get(id);
        if (!def) continue;
        ids.set(id, def);
        visit(def);
      }
    };
    visit(html);
    return [...ids.values()].join('');
  }

  // Ukryta kopia wypieczonego kawałka trzyma tylko części animowane (z przodkami: przesunięcia, przycięcia)
  // i definicje — reszta jest już w bitmapie, a tysiąc niewidocznych elementów budowy tylko obciąża styl.
  function pruneStatic(node) {
    for (const c of [...node.children]) {
      if (c.matches(ANIM_SEL) || c.matches(DEF_SEL) || c.id) continue;
      if (c.querySelector(ANIM_SEL) || c.querySelector('[id]')) pruneStatic(c);
      else c.remove();
    }
  }
  // Rozbiór treści kawałka: ciało do wypieku (bez części animowanych) i ukryta kopia z samymi animowanymi.
  function splitAnimated(tmp) {
    const animated = tmp.querySelectorAll(ANIM_SEL);
    let hidden = '';
    if (animated.length) {
      const keep = tmp.cloneNode(true);
      pruneStatic(keep);
      hidden = keep.innerHTML;
    }
    for (const e of animated) e.remove();
    return { body: tmp.innerHTML, hidden };
  }

  // Najcięższy krok wypieku (rysowanie SVG na płótnie, ziarno, światło, maska) idzie po jednym na zadanie
  // przeglądarki: kilka obrazów gotowych naraz nie składa się w jedną długą klatkę.
  const turns = [];
  let turnBusy = false;
  const turnPort = new MessageChannel();
  turnPort.port1.onmessage = () => {
    const job = turns.shift();
    if (job) {
      try { job.ok(job.fn()); } catch (e) { job.fail(e); }
    }
    if (turns.length) turnPort.port2.postMessage(0);
    else turnBusy = false;
  };
  const rasterTurn = (fn) => new Promise((ok, fail) => {
    turns.push({ fn, ok, fail });
    if (!turnBusy) {
      turnBusy = true;
      turnPort.port2.postMessage(0);
    }
  });

  // Maska krycia wypieczonego obrazu (komórka = jednostka mapy, bit na komórkę): obraz zajmuje cały prostokąt,
  // a kursor w jego przezroczystym miejscu ma trafić w to, co widać pod spodem (np. wojownika między kolumnami).
  // Komórka jest kryta, gdy obraz zakrywa ją co najmniej w połowie (krawędzie budynku się nie rozlewają).
  function alphaMask(c, x, y, w, h) {
    const mw = Math.max(1, w);
    const mh = Math.max(1, h);
    const m = document.createElement('canvas');
    m.width = mw;
    m.height = mh;
    const g = m.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'medium';
    g.drawImage(c, 0, 0, mw, mh);
    const px = g.getImageData(0, 0, mw, mh).data;
    const data = new Uint8Array(Math.ceil((mw * mh) / 8));
    for (let i = 0; i < mw * mh; i++) if (px[i * 4 + 3] >= 128) data[i >> 3] |= 1 << (i & 7);
    return { x, y, sx: w / mw, sy: h / mh, mw, mh, data };
  }

  // Jeden wypiek: ciało SVG -> bitmapa z fakturą i światłem (+ maska). null, gdy nie ma czego piec,
  // obraz byłby za duży albo treść zdążyła się zmienić (alive() === false).
  // Kodujemy do WebP (q 1, prawie bezstratnie): PNG koduje Chrome w wolnych chwilach głównego wątku, więc przy
  // wczytywaniu jeden obraz czeka nawet 3 s; WebP idzie w osobnym wątku (ok. 20 ms).
  async function rasterize(body, bb, { defs = '', grainAlpha = GRAIN, mask = false, alive = () => true, type = 'image/webp', res = BAKE_RES } = {}) {
    if (!body || !bb || !bb.width || !bb.height) return null;
    const x = Math.floor(bb.x - 3);
    const y = Math.floor(bb.y - 3);
    const w = Math.ceil(bb.width + 6);
    const h = Math.ceil(bb.height + 6);
    while (res > BAKE_RES && w * h * res * res > BAKE_MAX_PX) res--;
    if (w * h * res * res > BAKE_MAX_PX) return null;
    const src = `<svg xmlns="${NS}" width="${w * res}" height="${h * res}" viewBox="${x} ${y} ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;
    const url = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' }));
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch { URL.revokeObjectURL(url); return null; }
    if (!alive()) { URL.revokeObjectURL(url); return null; }
    const c = document.createElement('canvas');
    const m = await rasterTurn(() => {
      if (!alive()) return null;
      c.width = w * res;
      c.height = h * res;
      c.getContext('2d').drawImage(img, 0, 0);
      postProcess(c, grainAlpha);
      return mask ? alphaMask(c, x, y, w, h) : null;
    }).finally(() => URL.revokeObjectURL(url));
    if (!alive()) return null;
    const blob = await new Promise((r) => c.toBlob(r, type, BAKE_Q));
    if (!blob || !alive()) return null;
    const out = URL.createObjectURL(blob);
    // Obraz dekodujemy, zanim trafi na mapę: wtedy <image> maluje się w tej samej klatce, w której podmieniamy
    // treść (bez tego przez klatkę lub dwie nie byłoby widać budowli). Trzymamy go do podmiany (pamięć obrazów).
    const pre = new Image();
    pre.src = out;
    try { await pre.decode(); } catch { /* i tak wstawiamy: najwyżej mignie */ }
    if (!alive()) { URL.revokeObjectURL(out); return null; }
    return { url: out, x, y, w, h, mask: m, pre };
  }
  // Wstawia wypiek do grupy: bitmapa plus ukryta kopia z widocznymi częściami animowanymi.
  function putBaked(g, r, hidden) {
    g.innerHTML = `<image href="${r.url}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" preserveAspectRatio="none"/>${hidden ? `<g visibility="hidden">${hidden}</g>` : ''}`;
    if (hidden) g.querySelectorAll(ANIM_SEL).forEach((e) => e.setAttribute('visibility', 'visible'));
    if (r.mask) g.firstChild.mask = r.mask;
    g.bakedUrl = r.url;
    g.dataset.baked = '1';
  }
  // Zwalnia bitmapę grupy (i unieważnia wypiek w toku).
  function dropBake(g) {
    g.ver = (g.ver || 0) + 1;
    if (g.bakedUrl) URL.revokeObjectURL(g.bakedUrl);
    g.bakedUrl = null;
    delete g.dataset.baked;
  }

  // bb: wymiary zmierzone z góry (bakeAll mierzy wszystkie kawałki naraz — jeden przebieg układu zamiast jednego
  // na kawałek: każdy wstawiony wypiek unieważniał układ mapy, a następny getBBox liczył go od nowa przy tłumie postaci).
  async function bakeGroup(g, bb = null) {
    if (!g.isConnected || g.dataset.baked) return;
    const ver = g.ver;
    if (!bb) try { bb = g.getBBox(); } catch { return; }
    const tmp = svgEl('g');
    tmp.innerHTML = g.innerHTML;
    const { body, hidden } = splitAnimated(tmp);
    // Maska tylko tam, gdzie kursor coś znajduje (drzewa i działki przepuszczają wskaźnik w style.css).
    const mask = !g.classList.contains('tree') && !g.classList.contains('lot');
    const r = await rasterize(body, bb, { defs: defsFor(body), mask, alive: () => g.isConnected && g.ver === ver, res: bakeRes(g) });
    if (!r) return;
    if (g.bakedUrl) URL.revokeObjectURL(g.bakedUrl);
    putBaked(g, r, hidden);
  }
  async function bakeAll() {
    const seen = new Set();
    let shared = '';
    for (const e of layers.objects.querySelectorAll('linearGradient,radialGradient,pattern,filter,clipPath,mask')) {
      // Definicje budów zmieniają się z postępem (i z drużyną na działce) — zostają przy budowie.
      if (!e.id || seen.has(e.id) || e.closest('.site')) continue;
      seen.add(e.id);
      shared += e.outerHTML;
    }
    // Wspólne definicje trafiają też do mapy: po wypieczeniu kawałka jego <defs> znikają z DOM,
    // a animowane części innych kawałków mogą ich dalej używać.
    $('#defs').insertAdjacentHTML('beforeend', shared);
    defsFor('');
    harvestDefs(shared, defIndex);
    const list = statics.map((s) => s.el).filter((el) => !el.classList.contains('site'));
    // Najpierw budynki (widać je najbardziej), potem przyroda; trzy wypieki naraz (kodowanie obrazu idzie w tle).
    list.sort((a, b) => (a.classList.contains('tree') ? 1 : 0) - (b.classList.contains('tree') ? 1 : 0));
    // Wszystkie wymiary jednym odczytem układu, zanim cokolwiek podmienimy (treść kawałka do wypieku się nie zmienia).
    const boxes = new Map();
    for (const el of list) {
      try {
        const b = el.getBBox();
        boxes.set(el, { x: b.x, y: b.y, width: b.width, height: b.height });
      } catch { /* zmierzy bakeGroup */ }
    }
    let next = 0;
    const baker = async () => {
      while (next < list.length) {
        const el = list[next++];
        try { await bakeGroup(el, boxes.get(el)); } catch (e) { console.error('[sparta] wypiekanie', e); }
      }
    };
    await Promise.all([baker(), baker(), baker()]);
    document.body.dataset.baked = '1';
  }

  // ---------- budowy: podwójny bufor ----------
  // Budowa jest zawsze bitmapą (ziarno i światło jak w warsztatach). Po zmianie (postęp, praca/odpoczynek, rozmiar)
  // nowy rysunek idzie do ukrytej grupy roboczej, tam jest mierzony i wypiekany, a gotowa bitmapa podmienia
  // widoczną treść jednym ruchem — razem z cieniem, głębokością i stanem animacji. Do tego czasu widać starą.
  // Nowa budowa pokazuje się dopiero z pierwszą bitmapą (i wtedy wyrasta), więc nigdy nie widać zwykłego SVG.
  // Wypieki budów idą po kolei, w wolnych chwilach przeglądarki, nowe budowy pierwsze.
  const bakeStage = svgEl('g', { id: 'bakeStage', visibility: 'hidden', 'pointer-events': 'none', 'aria-hidden': 'true' });
  svg.append(bakeStage); // na końcu dokumentu: stare definicje widocznej budowy (te same id) wygrywają z roboczymi
  const siteQueue = new Set();
  let sitePumping = false;
  const whenIdle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 60));
  function queueSite(site) {
    siteQueue.add(site);
    pumpSites();
  }
  // Karta w tle nie wypieka (rasteryzacja i toBlob to większość pracy ukrytej karty w Pokazie): kolejka czeka,
  // a każda budowa i tak ma w niej tylko swój najnowszy stan.
  function pumpSites() {
    if (sitePumping || !siteQueue.size || document.hidden) return;
    sitePumping = true;
    // Nowa budowa (jeszcze jej nie widać) idzie od razu, przerysowanie widocznej czeka na wolną chwilę.
    const fresh = [...siteQueue].find((s) => !s.shownVer);
    (fresh ? (fn) => setTimeout(fn, 0) : whenIdle)(async () => {
      const site = [...siteQueue].find((s) => !s.shownVer) || siteQueue.values().next().value;
      siteQueue.delete(site);
      // Kolejka mogła się opróżnić (budowa usunięta przed swoją kolejką).
      if (site) try { await bakeSite(site); } catch (e) { console.error('[sparta] wypiekanie budowy', e); }
      sitePumping = false;
      pumpSites();
    });
  }
  document.addEventListener('visibilitychange', pumpSites);
  async function bakeSite(site) {
    const want = site.want;
    if (site.dead || !want || want.ver === site.shownVer) return;
    const alive = () => !site.dead && site.want === want;
    const parts = {};
    try {
      // Gradienty wspólne dla tyłu i przodu placu (kurz, ubita ziemia) leżą w dekoracji tylnej.
      const local = harvestDefs(want.back);
      for (const key of ['item', 'front']) {
        bakeStage.innerHTML = want[key];
        let bb = null;
        try { bb = bakeStage.getBBox(); } catch { /* bez wymiarów zostaje zwykłe SVG */ }
        const tmp = svgEl('g');
        tmp.append(...bakeStage.childNodes);
        const { body, hidden } = splitAnimated(tmp);
        parts[key] = { html: want[key], hidden, r: await rasterize(body, bb, { defs: defsFor(body, local), grainAlpha: SITE_GRAIN, mask: true, alive, type: 'image/webp', res: 3 }) };
        if (!alive()) break;
      }
    } catch (e) {
      console.error('[sparta] wypiekanie budowy', e);
    } finally {
      bakeStage.textContent = '';
    }
    if (!alive()) {
      for (const p of Object.values(parts)) if (p.r) URL.revokeObjectURL(p.r.url);
      return;
    }
    // Wypiek się nie udał: zwykły rysunek (też jednym ruchem).
    for (const key of ['item', 'front']) parts[key] ||= { html: want[key], hidden: '', r: null };
    showSite(site, want, parts);
  }
  // Podmiana jednym ruchem: obie grupy, cień, głębokość, klasy stanu, wstęga.
  function showSite(site, want, parts) {
    const first = !site.shownVer;
    for (const [key, it] of [['item', site.item], ['front', site.front]]) {
      const el = it.el;
      const { html, hidden, r } = parts[key];
      const old = el.bakedUrl;
      if (r) putBaked(el, r, hidden);
      else {
        el.innerHTML = html;
        el.bakedUrl = null;
        delete el.dataset.baked;
      }
      if (old) URL.revokeObjectURL(old);
    }
    site.shadow.innerHTML = want.shadow;
    moveStatic(site.item, want.d);
    moveStatic(site.front, want.d + 0.05);
    site.shownVer = want.ver;
    site.drawn = want;
    applyStatus(site, want.status);
    if (first) {
      showLot(site.slot, false);
      site.ribbon.removeAttribute('display'); // przed pomiarem napisu (ukryty nie ma długości)
      for (const el of [site.item.el, site.front.el, site.shadow, site.ribbon]) riseOnce(el);
    }
    layoutRibbon(site);
    syncAnims(site);
  }
  // Wyrastanie tylko raz, przy powstaniu budowy (późniejsze przesunięcia w DOM go nie powtarzają).
  function riseOnce(el) {
    let t = 0;
    const done = (e) => {
      if (e && (e.target !== el || e.animationName !== 'rise')) return;
      el.classList.remove('rise');
      el.removeEventListener('animationend', done);
      clearTimeout(t);
    };
    el.classList.add('rise');
    el.addEventListener('animationend', done);
    t = setTimeout(done, 1500);
  }
  // Części ruchome budowy (flagi, kurz, żuraw) liczą czas od wspólnego zera: po podmianie treści
  // albo zmianie stanu trwają w tej samej fazie, zamiast zaczynać cykl od nowa.
  function syncAnims(site) {
    if (REDUCED || LITE) return; // lekka grafika: ozdoby stoją (startTime wznowiłby je mimo pauzy z CSS)
    for (const el of [site.item.el, site.front.el]) {
      for (const a of el.getAnimations({ subtree: true })) if (a.animationName !== 'rise' && a.startTime !== 0) a.startTime = 0;
    }
  }
  function applyStatus(site, status) {
    let changed = false;
    for (const el of [site.item.el, site.front.el]) {
      for (const c of ['busy', 'idle', 'waiting']) {
        if (el.classList.contains(c) !== (status === c)) {
          el.classList.toggle(c, status === c);
          changed = true;
        }
      }
    }
    if (changed) syncAnims(site);
  }

  // ---------- napisy ----------
  // Szerokość napisu bez układu strony. getComputedTextLength po zmianie tekstu wymusza przeliczenie stylu i układu
  // całego dokumentu (przy 50 postaciach każda migawka danych to setki ms przycięcia). Krój, wielkość, odstęp liter
  // i wielkie litery bierzemy raz na rodzaj napisu z getComputedStyle, szerokość liczy canvas, wynik zostaje w pamięci.
  // Po wczytaniu fontów (loadingdone) pamięć znika, a tabliczki, wstęgi i opisy liczą się od nowa.
  const textMeter = (() => {
    const ctx = document.createElement('canvas').getContext('2d');
    const kinds = new Map(); // rodzaj → { font, ls, upper }
    const memo = new Map(); // rodzaj + tekst → szerokość w jednostkach mapy
    const kindOf = (kind, el) => {
      let k = kinds.get(kind);
      if (!k) {
        const cs = getComputedStyle(el);
        const size = parseFloat(cs.fontSize) || 10;
        const ls = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing) || 0;
        k = { font: cs.font || `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, ls, size, upper: cs.textTransform === 'uppercase' };
        kinds.set(kind, k);
      }
      return k;
    };
    function width(el, text, kind) {
      const key = `${kind}\u0001${text}`;
      let w = memo.get(key);
      if (w != null) return w;
      const k = kindOf(kind, el);
      const t = k.upper ? text.toUpperCase() : text;
      ctx.font = k.font;
      w = ctx.measureText(t).width + k.ls * [...t].length;
      if (memo.size > 600) memo.clear();
      memo.set(key, w);
      return w;
    }
    const listeners = [];
    document.fonts?.addEventListener?.('loadingdone', () => {
      kinds.clear();
      memo.clear();
      for (const f of listeners) try { f(); } catch (e) { console.error('[sparta] napisy po wczytaniu fontów', e); }
    });
    return { width, onFonts: (f) => listeners.push(f) };
  })();
  let labelScale = 1;
  // Powiększenie postaci przy oddalonym widoku (THEME.figure.farScale; bez niego zawsze 1).
  let figBoost = 1;
  function placeLabel(g) {
    g.setAttribute('transform', `translate(${(+g.dataset.x).toFixed(1)},${(+g.dataset.y).toFixed(1)}) scale(${labelScale.toFixed(3)})`);
  }
  function makeSign(key, L) {
    const [cx, cy] = iso(L.sign[0], L.sign[1], L.sign[2] || 100);
    const g = svgEl('g', { class: 'sign', 'data-kind': 'loc', 'data-id': key, 'data-x': cx, 'data-y': cy });
    placeLabel(g);
    g.innerHTML = `<rect class="bg"/><text class="n" text-anchor="middle" y="-1.5">${esc(L.name.toUpperCase())}</text><text class="s" text-anchor="middle" y="10.5">${esc(L.sub)}</text><g class="coin" display="none"><circle r="9.5"/><text text-anchor="middle" y="3.6"></text></g>`;
    layers.labels.append(g);
    layoutSign(g);
    return g;
  }
  function layoutSign(g) {
    const n = g.querySelector('.n');
    const s = g.querySelector('.s');
    const w = Math.max(textMeter.width(n, n.textContent, 'sign-n'), textMeter.width(s, s.textContent, 'sign-s')) + 20;
    g.signW = w; // szerokość tabliczki (opisy postaci ją omijają, layoutTags)
    const r = g.querySelector('.bg');
    r.setAttribute('x', (-w / 2).toFixed(1));
    r.setAttribute('y', '-14');
    r.setAttribute('width', w.toFixed(1));
    r.setAttribute('height', '29');
    r.setAttribute('rx', '3');
    g.querySelector('.coin').setAttribute('transform', `translate(${(w / 2 + 2).toFixed(1)},-13)`);
  }

  // Wąska wstęga w kolorze drużyny z nazwą zadania — mała, żeby nie zasłaniała mapy. Kształt daje motyw (THEME.ui.ribbon).
  const ribbonShape = (w, color) => UI.ribbon(w, color) || '';

  // ---------- budowy ----------
  const sites = new Map(); // id sesji -> budowa
  const slotOwner = new Array(SLOTS.length).fill(null);
  const structureOf = (type) => THEME.structures[type] || null;
  // Rysunek budowli: stoa dochodzi w structures.js — dopóki jej nie ma, stoi świątynia (nazwa zostaje „Stoa”).
  const drawType = (type) => (structureOf(type) || type !== 'stoa' ? type : 'temple');
  // Nazwa budowli: słowa motywu (THEME.words.structures), potem moduł budowy, a gdy modułu brak — zapas.
  const structName = (type) => WORDS.structures?.[type] || structureOf(type)?.name || WORDS.structuresFallback?.[type] || type;
  // Zapasowy rysunek budowy, gdy motyw nie ma tego typu: A.site motywu albo prosta bryła rdzenia z pasem drużyny.
  const coreSite = (x0, y0, p, color) => A.boxM(x0 + 0.5, y0 + 0.5, 3, 3, Math.round(12 + 50 * p), '#cdb78e', 0, 'stone') + A.box(x0 + 0.5, y0 + 0.5, 3, 3, 5, color, Math.round(12 + 50 * p));
  const siteArt = (type, x0, y0, p, color, id) => {
    if (typeof A.site === 'function') {
      try { return A.site(type, x0 + 0.5, y0 + 0.5, p, color, id) || coreSite(x0, y0, p, color); } catch (e) { oops(`A.site (${type})`, e); }
    }
    return coreSite(x0, y0, p, color);
  };

  // Wielkość projektu: akcje przywódcy plus ćwierć akcji drużyny (subagenci robią wiele drobnych wywołań naraz,
  // a na żywo drużyna ma ich tysiące — liczone w całości zrównałyby wszystkie budowy).
  const workOf = (s) => (s.toolUses || 0) + 0.25 * (s.teamToolUses || 0);
  // Postęp rośnie wolno i nigdy nie dobija do końca: 100 akcji ≈ 10%, 900 ≈ 50%, 2700 ≈ 75%.
  const progressOf = (w) => Math.max(0.06, w / (w + 900));
  // Pułap rozmiaru z samej pracy: młody projekt zaczyna od 3×3 i rośnie z akcjami.
  const sizeCap = (w) => (w < 40 ? 3 : w < 150 ? 4 : w < 400 ? 5 : 6);
  // Rozmiar to miejsce w rankingu żywych projektów: największy 6×6, drugi 5×5, trzeci 4×4, reszta 3×3.
  // Bezwzględne progi szybko się nasycają (każda dłuższa sesja to setki akcji), a ranking zawsze pokazuje,
  // który projekt jest większy. Nowa (najmniejsza) sesja nie zmienia innych budów, a koniec sesji
  // może je tylko powiększyć. Kolejność ma bezwładność: sąsiedzi zamieniają się dopiero przy 10% przewagi.
  let rankOrder = [];
  // Działka budowy, a z nią kolor drużyny (TEAM[działka]), trzyma się sesji Claude Code do jej końca: w każdej karcie,
  // po przeładowaniu (zmiana stylu, F5) i po ponownym otwarciu przeglądarki sesja wraca na swoją działkę. Przydział na
  // żywo leży w localStorage 'kis-sites' (wspólny dla kart), razem z rankingiem rozmiarów; Pokaz ma osobną pamięć karty
  // (sessionStorage 'kis-sites-demo'), więc nie zaśmieca przydziału na żywo. Zapis po każdej migawce z danymi:
  //   { v: 1, slots: { id sesji: działka }, gone: { id sesji: chwila zniknięcia }, rank: [id sesji…] }
  // Każda działka ma najwyżej jeden wpis (bieżąca budowa albo sesja, która przed chwilą zniknęła), więc wpisów jest
  // najwyżej tyle, ile działek. Sesja, której nie ma w migawce, zwalnia działkę od razu, ale jej wpis czeka jeszcze
  // GONE_MS: po chwilowym zniknięciu (np. plik sesji czytany w trakcie zapisu) wraca na swoją działkę, o ile ta jest
  // dalej wolna. Nowa sesja dostaje pierwszą wolną działkę w kolorze, którego nie niesie żadna budowa (działek jest 11,
  // kolorów drużyn 12, więc każda budowa ma swój) ani sesja, która przed chwilą zniknęła — świeżo zamknięta „niebieska” budowa nie oddaje od razu
  // koloru nowej; gdy się nie da, warunki ustępują po kolei (freeSlot).
  const SITES_KEY = 'kis-sites';
  const SITES_DEMO_KEY = 'kis-sites-demo';
  const GONE_MS = 5 * 60_000;
  const RANK_MAX = 64; // ranking: tyle sesji najwyżej (żywych jest zwykle kilka–kilkanaście)
  const ID_MAX = 128; // id sesji to UUID (36 znaków); dłuższy napis to nie nasz wpis
  const slotMemo = new Map(); // id sesji -> działka
  const goneAt = new Map(); // id sesji, której nie ma w migawce -> chwila zniknięcia
  let memoMode = null; // czyja pamięć jest wczytana: 'live' albo 'demo' (wczytuje ją pierwsza migawka trybu)
  let sitesSaved = '';
  // Odczyt z kontrolą: tylko znane działki, każda raz, id rozsądnej długości, ranking przycięty.
  function parseSites(raw) {
    const out = { slots: new Map(), gone: new Map(), rank: [] };
    let m = null;
    try { m = JSON.parse(raw || 'null'); } catch (e) { return out; }
    if (!m || typeof m !== 'object') return out;
    const okId = (id) => typeof id === 'string' && id.length > 0 && id.length <= ID_MAX;
    const used = new Set();
    for (const [id, k] of Object.entries(m.slots && typeof m.slots === 'object' ? m.slots : {})) {
      if (!okId(id) || !Number.isInteger(k) || k < 0 || k >= SLOTS.length || used.has(k)) continue;
      used.add(k);
      out.slots.set(id, k);
    }
    for (const [id, t] of Object.entries(m.gone && typeof m.gone === 'object' ? m.gone : {})) if (out.slots.has(id) && Number.isFinite(t)) out.gone.set(id, t);
    if (Array.isArray(m.rank)) out.rank = m.rank.filter(okId).slice(0, RANK_MAX);
    return out;
  }
  function loadSites(mode) {
    memoMode = mode;
    sitesSaved = '';
    let raw = null;
    try {
      if (mode === 'demo') raw = sessionStorage.getItem(SITES_DEMO_KEY);
      else {
        raw = localStorage.getItem(SITES_KEY);
        // Pierwsze wczytanie po przejściu z pamięci karty na wspólną: dawny zapis tej karty (sessionStorage).
        if (raw == null) raw = sessionStorage.getItem(SITES_KEY);
        sessionStorage.removeItem(SITES_KEY);
      }
    } catch (e) { /* bez pamięci przeglądarki: układ od nowa */ }
    const m = parseSites(raw);
    slotMemo.clear();
    goneAt.clear();
    for (const [id, k] of m.slots) slotMemo.set(id, k);
    for (const [id, t] of m.gone) goneAt.set(id, t);
    rankOrder = m.rank;
  }
  // Sesja, której ta karta jeszcze nie postawiła, a inna karta już tak (wspólny zapis na żywo): ta sama działka, jeśli
  // jest tu wolna — dwie otwarte karty pokazują tę samą budowę w tym samym kolorze.
  function adoptStored(ids) {
    let m;
    try { m = parseSites(localStorage.getItem(SITES_KEY)); } catch (e) { return; }
    for (const id of ids) {
      const k = m.slots.get(id);
      if (k == null || slotOwner[k] !== null) continue;
      for (const [j, kk] of slotMemo) if (kk === k && j !== id) { slotMemo.delete(j); goneAt.delete(j); }
      slotMemo.set(id, k);
    }
  }
  // Po migawce z danymi (sessions — sesje z migawki): wpisy bieżących budów, wpisy sesji, które zniknęły (przez
  // GONE_MS, o ile nikt nie zajął ich działki), i ranking; zapis tylko po zmianie.
  function saveSites(sessions) {
    const now = Date.now();
    const alive = new Set(sessions.map((s) => s.id));
    for (const s of sites.values()) {
      slotMemo.set(s.id, s.slot);
      goneAt.delete(s.id);
    }
    for (const [id, k] of slotMemo) {
      if (sites.get(id)?.slot === k) continue;
      // Działkę zajęła inna budowa albo sesja jest, ale bez budowy (oddała plac): wpis przepada.
      if (slotOwner[k] !== null || alive.has(id)) {
        slotMemo.delete(id);
        goneAt.delete(id);
        continue;
      }
      const t = goneAt.get(id) ?? now;
      if (now - t >= GONE_MS) {
        slotMemo.delete(id);
        goneAt.delete(id);
      } else goneAt.set(id, t);
    }
    const slots = {};
    const gone = {};
    for (const [id, k] of slotMemo) {
      slots[id] = k;
      if (goneAt.has(id)) gone[id] = goneAt.get(id);
    }
    const json = JSON.stringify({ v: 1, slots, gone, rank: rankOrder.slice(0, RANK_MAX) });
    if (json === sitesSaved) return;
    sitesSaved = json;
    try {
      if (memoMode === 'demo') sessionStorage.setItem(SITES_DEMO_KEY, json);
      else localStorage.setItem(SITES_KEY, json);
    } catch (e) { /* bez zapamiętania */ }
  }
  function siteSizes(sessions) {
    const work = new Map(sessions.map((s) => [s.id, workOf(s)]));
    const order = rankOrder.filter((id) => work.has(id));
    for (const id of [...work.keys()].filter((id) => !order.includes(id)).sort((a, b) => work.get(b) - work.get(a))) {
      let i = order.length;
      while (i > 0 && work.get(id) > work.get(order[i - 1])) i -= 1;
      order.splice(i, 0, id);
    }
    for (let moved = true; moved;) {
      moved = false;
      for (let i = 1; i < order.length; i++) {
        if (work.get(order[i]) > work.get(order[i - 1]) * 1.1) {
          [order[i - 1], order[i]] = [order[i], order[i - 1]];
          moved = true;
        }
      }
    }
    rankOrder = order;
    return new Map(order.map((id, r) => [id, Math.max(3, Math.min(sizeCap(work.get(id)), 6 - r))]));
  }

  // Działka dla nowej sesji: pierwsza wolna, której kolor (TEAM[k % TEAM.length]) nie powiewa nad żadną budową ani nie
  // należał do sesji, która przed chwilą zniknęła (held: jej działka czeka GONE_MS); gdy takiej nie ma — kolor wolny od
  // budów na działce, której nikt nie trzyma, potem sam kolor wolny od budów, potem działka, której nikt nie trzyma, na
  // końcu pierwsza wolna; -1, gdy wolnej nie ma. Kolor ważniejszy niż wpis: dwie żywe budowy pod tą samą flagą mylą
  // bardziej niż kolor sesji zamkniętej kilka minut temu.
  function freeSlot(held) {
    const n = TEAM.length;
    const live = new Set([...sites.values()].map((x) => x.slot % n));
    const heldColor = new Set([...held].map((k) => k % n));
    const rules = [(k) => !live.has(k % n) && !heldColor.has(k % n), (k) => !live.has(k % n) && !held.has(k), (k) => !live.has(k % n), (k) => !held.has(k)];
    for (const ok of rules) {
      const k = slotOwner.findIndex((o, i) => o === null && ok(i));
      if (k >= 0) return k;
    }
    return slotOwner.indexOf(null);
  }

  // Place budowy dostają najpierw sesje czekające na decyzję i pracujące; gdy brak miejsca,
  // najdłużej bezczynna sesja oddaje swój plac.
  function syncSites(sessions) {
    const cur = new Map(sessions.map((s) => [s.id, s]));
    for (const id of [...sites.keys()]) if (!cur.has(id)) removeSite(id);
    const sizes = siteSizes(sessions);
    const order = [...sessions].sort((a, b) => (STATUS_ORDER[a.status] ?? 1) - (STATUS_ORDER[b.status] ?? 1) || (a.startedAt || 0) - (b.startedAt || 0));
    // Nowa sesja (bez budowy i bez wpisu), a działka wolna: może ją już postawiła inna karta (czytamy wspólny zapis raz).
    if (memoMode === 'live' && slotOwner.includes(null)) {
      const fresh = sessions.filter((s) => !sites.has(s.id) && !slotMemo.has(s.id)).map((s) => s.id);
      if (fresh.length) adoptStored(fresh);
    }
    // Najpierw sesje z zapamiętaną działką (o ile wolna; po przeładowaniu i po chwilowym zniknięciu), potem reszta.
    for (const s of order) {
      const k = slotMemo.get(s.id);
      if (k != null && !sites.has(s.id) && slotOwner[k] === null) createSite(s, k, sizes.get(s.id));
    }
    // Działki zapamiętane dla sesji, których nie ma w migawce (wpis czeka GONE_MS): nowe sesje ich unikają.
    const held = new Set([...slotMemo].filter(([id]) => !cur.has(id)).map(([, k]) => k));
    for (const s of order) {
      if (!sites.has(s.id)) {
        let slot = freeSlot(held);
        if (slot < 0 && s.status !== 'idle') {
          const victim = [...sites.values()].filter((x) => cur.get(x.id)?.status === 'idle').sort((p, q) => (cur.get(p.id).lastTs || 0) - (cur.get(q.id).lastTs || 0))[0];
          if (victim) {
            removeSite(victim.id);
            slot = slotOwner.indexOf(null);
          }
        }
        if (slot < 0) continue;
        createSite(s, slot, sizes.get(s.id));
      }
      updateSite(sites.get(s.id), s, sizes.get(s.id));
    }
  }

  // Pusta działka: wytyczony plac (paliki, sznur i tablica ze structures.js) na oczyszczonej ziemi,
  // schowany, gdy stoi na nim budowa.
  const LOT_W = 7; // tyle mniej więcej zajmuje oczyszczona ziemia działki
  const lots = SLOTS.map(() => []);
  function buildLots() {
    if (typeof THEME.structures.lot !== 'function') return;
    let ground = '';
    SLOTS.forEach(([x0, y0], i) => {
      let out;
      try { out = THEME.structures.lot(x0, y0, LOT_W, A); } catch (e) { console.error('[sparta] działka', e); return; }
      // Działka jako napis SVG albo lista kawałków jak w miejscach pracy ({ d, s } / { ground, s }).
      const pieces = typeof out === 'string' ? [{ d: x0 + y0 + LOT_W, s: out }] : Array.isArray(out) ? out : [];
      for (const p of pieces) {
        if (!p || !p.s) continue;
        if (p.ground) ground += `<g class="lot-ground" data-slot="${i}">${p.s}</g>`;
        else lots[i].push(addStatic(p.d ?? x0 + y0 + LOT_W, p.s, { class: 'lot', 'data-slot': i }));
      }
    });
    layers.ground.insertAdjacentHTML('afterbegin', ground);
  }
  function showLot(slot, on) {
    for (const g of lots[slot]) g.setAttribute('display', on ? 'inline' : 'none');
    layers.ground.querySelectorAll(`.lot-ground[data-slot="${slot}"]`).forEach((g) => g.setAttribute('display', on ? 'inline' : 'none'));
  }

  function createSite(s, slot, size) {
    fading.get(slot)?.();
    const site = { id: s.id, slot, type: null, key: '', data: s, color: TEAM[slot % TEAM.length], size: 0, ver: 0, shownVer: 0, want: null, drawn: null, dead: false };
    const attrs = { class: 'site', 'data-kind': 'site', 'data-id': s.id };
    site.item = { d: 0, el: svgEl('g', attrs) };
    site.front = { d: 0, el: svgEl('g', attrs) };
    site.shadow = svgEl('g', { class: 'site-shadow' });
    layers.ground.append(site.shadow);
    // Wstęga czeka na pierwszą bitmapę budowy (do tego czasu na działce stoją paliki ze sznurem).
    site.ribbon = svgEl('g', { class: 'ribbon', 'data-kind': 'site', 'data-id': s.id, display: 'none' });
    site.ribbon.innerHTML = '<g class="shape"></g><text class="t" text-anchor="middle" y="3.9"></text><g class="sealpos" visibility="hidden"><g class="wax"><circle r="8.5"/><text text-anchor="middle" y="4">!</text></g></g>';
    layers.labels.append(site.ribbon);
    slotOwner[slot] = s.id;
    sites.set(s.id, site);
    resizeSite(site, size || 3);
    site.item.d = site.loc.cx + site.loc.cy;
    site.front.d = site.item.d + 0.05;
    insertStatic(site.item);
    insertStatic(site.front);
  }

  // Zmiana rozmiaru budowy (projekt urósł): nowa geometria, blokada pól i stanowiska drużyny. Rysunek, cień
  // i głębokość zmieniają się dopiero razem z nową bitmapą (showSite), bez wyjmowania budowy z mapy.
  function resizeSite(site, size) {
    if (site.loc) rect(site.loc.x0, site.loc.y0, site.size, site.size, (x, y) => { SITEBLOCK[idx(x, y)] = 0; });
    const loc = siteGeometry(site.slot, size);
    loc.key = `site:${site.id}`;
    site.loc = loc;
    site.size = size;
    rect(loc.x0, loc.y0, size, size, (x, y) => { SITEBLOCK[idx(x, y)] = 1; });
    site.key = '';
    for (const sp of sprites.values()) {
      if (sp.loc !== loc.key) continue;
      releaseSpot(sp);
      sp.holdUntil = 0;
    }
  }

  const fading = new Map(); // działka -> dokończenie gaśnięcia budowy, która z niej znika
  function removeSite(id) {
    const site = sites.get(id);
    if (!site) return;
    // Wypiek w toku idzie do kosza; budowla gaśnie (zamiast zniknąć w jednej klatce), a pod nią wraca wytyczona
    // działka. Bitmapy zwalniamy po wygaszeniu (inaczej zostają w pamięci do końca strony).
    site.dead = true;
    siteQueue.delete(site);
    slotOwner[site.slot] = null;
    showLot(site.slot, true);
    rect(site.loc.x0, site.loc.y0, site.size, site.size, (x, y) => { SITEBLOCK[idx(x, y)] = 0; });
    sites.delete(id);
    layoutRibbons();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(t);
      if (fading.get(site.slot) === finish) fading.delete(site.slot);
      for (const el of [site.item.el, site.front.el]) dropBake(el);
      removeStatic(site.item);
      removeStatic(site.front);
      site.shadow.remove();
      site.ribbon.remove();
    };
    let t = 0;
    if (REDUCED) return finish();
    fading.get(site.slot)?.();
    fading.set(site.slot, finish);
    for (const el of [site.item.el, site.front.el, site.shadow, site.ribbon]) {
      el.classList.remove('rise');
      el.classList.add('fall');
    }
    site.item.el.addEventListener('animationend', (e) => { if (e.animationName === 'fall') finish(); });
    t = setTimeout(finish, 1200);
  }

  // Rysunek budowy zaczyna od widocznego etapu (wykop, pierwsze warstwy muru), żeby nie stała długo jako
  // sam zarys: postęp 0..1 idzie na etapy 0,18..1. Podpowiedź i lista pokazują prawdziwy postęp (site.p).
  const DRAW_FLOOR = 0.18;
  const drawProgress = (p) => DRAW_FLOOR + (1 - DRAW_FLOOR) * p;

  // Nowy rysunek budowy do podwójnego bufora: napisy SVG obu grup i cienia, głębokość i stan. Na ekran trafia
  // dopiero po wypieczeniu (showSite); późniejsza zmiana unieważnia wcześniejszy, jeszcze niepokazany rysunek.
  function drawSite(site, type, dp, busy, status) {
    type = drawType(type);
    const S = structureOf(type);
    const id = `s${site.slot}`;
    const { cx, cy, f } = site.loc;
    // Budowle są rysowane na 4×4 i skalowane o s/4 wokół środka działki.
    const x0 = cx - 2;
    const y0 = cy - 2;
    const [px, py] = iso(cx, cy);
    const scaled = (svg) => (f === 1 ? svg : `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${f}) translate(${(-px).toFixed(1)} ${(-py).toFixed(1)})">${svg}</g>`);
    let body = '';
    let decor = { back: '', front: '' };
    try {
      // opts.busy: czy drużyna pracuje (budowla może wtedy ożywić swoje części; zmiana stanu i tak przerysowuje budowę)
      body = S ? S.draw(x0, y0, dp, site.color, id, A, { busy }) : siteArt(type, x0, y0, dp, site.color, id);
      if (THEME.structures.decor) decor = THEME.structures.decor(x0, y0, dp, site.color, busy, A, { crane: craneLeft(site.slot) ? 'left' : 'right', type }) || decor;
    } catch (e) {
      console.error('[sparta] budowa', type, e);
      body = siteArt(type, x0, y0, dp, site.color, id);
    }
    const h = ((S && S.height) || A.STRUCT_HEIGHT?.[type] || 100) * f;
    const s = site.size;
    const grow = Math.min(1, dp + 0.2);
    // Tył dekoracji jest płaski (ubita ziemia, wykop, cień żurawia): leży w warstwie gruntu pod wszystkimi obiektami,
    // więc nie zamalowuje agentów, którzy przechodzą obok budowy za jej środkiem.
    // Cień z prawdziwego kształtu budowli (Structures.<typ>.shadow), przeskalowany jak rysunek.
    const shadow = scaled(decor.back || '') + (S && Array.isArray(S.shadow)
      ? S.shadow.map(([sx, sy, sw, sd, sh]) => A.shadowBox(cx + (sx - 2) * f, cy + (sy - 2) * f, sw * f, sd * f, sh * f * grow, 0.2)).join('')
      : A.shadowBox(site.loc.x0 + 0.15 * f, site.loc.y0 + 0.15 * f, s - 0.3 * f, s - 0.3 * f, h * grow, 0.2));
    site.want = {
      ver: ++site.ver, type, dp, f, cx, cy, d: cx + cy, status,
      item: scaled(body), front: scaled(decor.front || ''), back: decor.back || '', shadow,
    };
    queueSite(site);
  }

  function updateSite(site, s, size = site.size) {
    site.data = s;
    if (size !== site.size) resizeSite(site, size);
    const type = STRUCT_OF[s.task?.id] || 'fort';
    // Postęp z planu sesji (etapy plan.md albo lista zadań), a bez planu — z liczby akcji. Rozmiar zostaje z rankingu.
    const pv = planView(s);
    const p = pv?.progress ?? progressOf(workOf(s));
    const dp = drawProgress(p);
    const busy = s.status === 'busy';
    const key = `${type}|${Math.floor(dp * 40)}|${busy}|${size}`;
    site.p = p;
    site.pFrom = pv?.progress != null ? pv.kind : 'work';
    site.type = type;
    if (key !== site.key) {
      site.key = key;
      drawSite(site, type, dp, busy, s.status);
    } else if (site.want && site.want.ver !== site.shownVer) {
      site.want.status = s.status; // stan wejdzie razem z czekającą bitmapą
    } else {
      applyStatus(site, s.status);
    }
    if (site.title !== s.title) layoutRibbon(site);
    site.ribbon.classList.toggle('waiting', s.status === 'waiting');
    site.ribbon.querySelector('.sealpos').setAttribute('visibility', s.status === 'waiting' ? 'visible' : 'hidden');
  }

  function layoutRibbon(site) {
    const s = site.data;
    site.title = s.title;
    const r = site.ribbon;
    const t = r.querySelector('.t');
    t.textContent = clipWords(s.title, 26).toUpperCase();
    const w = Math.max(70, textMeter.width(t, t.textContent, 'ribbon') + 18);
    r.querySelector('.shape').innerHTML = ribbonShape(w, site.color);
    t.setAttribute('fill', UI.inkOn(site.color) || '#f6ead0');
    r.querySelector('.sealpos').setAttribute('transform', `translate(${(w / 2 - 1).toFixed(1)},-9)`);
    // Wstęga wisi tuż nad tym, co naprawdę stoi na działce (wierzch narysowanej budowli z rusztowaniem; żuraw jest
    // w osobnej grupie), nie niżej niż nad głowami drużyny i nie wyżej, niż trzeba (żeby nie siadała na żurawiu
    // sąsiada). Zanim budowa się pokaże — szacunek z wysokości typu.
    const g = site.drawn || site.want || { type: site.type, f: site.loc.f, dp: drawProgress(site.p || 0), cx: site.loc.cx, cy: site.loc.cy };
    const [gx, gy] = iso(g.cx, g.cy);
    const S = structureOf(drawType(g.type));
    // Szacunek wysokości z typu i etapu budowy: ozdobne drzewa na działce (np. cyprys za teatrem) nie podnoszą wstęgi.
    const est = gy - ((S && S.height) || A.STRUCT_HEIGHT?.[drawType(g.type)] || 100) * g.f * Math.min(1, 0.45 + g.dp);
    let top = est;
    if (site.drawn) {
      try {
        const bb = site.item.el.getBBox();
        if (bb.height > 4) top = Math.max(bb.y, est - 10);
      } catch { /* grupa jeszcze bez treści */ }
    }
    site.box = { x: gx, y: Math.min(top - 14, gy - 72), w: w + 24, h: 18 };
    layoutRibbons();
  }

  // Czy wypieczony obraz jest nieprzezroczysty w punkcie świata (maska z wypieku; bez maski — nie wiadomo, więc nie).
  function opaqueWorld(img, x, y) {
    const m = img?.mask;
    if (!m) return false;
    const i = Math.floor((x - m.x) / m.sx);
    const j = Math.floor((y - m.y) / m.sy);
    if (i < 0 || j < 0 || i >= m.mw || j >= m.mh) return false;
    const k = j * m.mw + i;
    return (m.data[k >> 3] & (1 << (k & 7))) !== 0;
  }
  // Jaka część wstęgi zasłania inne budowy (budowlę albo żuraw sąsiada): komórki masek wypieków pod prostokątem
  // wstęgi (komórka ≈ jednostka mapy), więc cienkie maszty i koła żurawi też się liczą.
  function overSites(site, box) {
    const x0 = box.x - box.w / 2;
    const x1 = box.x + box.w / 2;
    const y0 = box.y - box.h / 2;
    const y1 = box.y + box.h / 2;
    let hit = 0;
    for (const o of sites.values()) {
      if (o === site) continue;
      for (const el of [o.item.el, o.front.el]) {
        const m = el.firstChild?.mask;
        if (!m) continue;
        const i0 = Math.max(0, Math.floor((x0 - m.x) / m.sx));
        const i1 = Math.min(m.mw, Math.ceil((x1 - m.x) / m.sx));
        const j0 = Math.max(0, Math.floor((y0 - m.y) / m.sy));
        const j1 = Math.min(m.mh, Math.ceil((y1 - m.y) / m.sy));
        for (let j = j0; j < j1; j++) {
          for (let i = i0; i < i1; i++) {
            const k = j * m.mw + i;
            if (m.data[k >> 3] & (1 << (k & 7))) hit += m.sx * m.sy;
          }
        }
      }
    }
    return Math.min(1, hit / Math.max(1, box.w * box.h));
  }
  // Zasięg nieprzezroczystych komórek maski wypieku (jednostki świata): kolumny od–do, wierzch i spód. Liczony raz
  // na maskę — nowa bitmapa budowy ma nową maskę.
  function maskExtent(m) {
    if (!m) return null;
    if (m.ext !== undefined) return m.ext;
    let i0 = Infinity;
    let i1 = -1;
    let j0 = Infinity;
    let j1 = -1;
    for (let b = 0; b < m.data.length; b++) {
      const v = m.data[b];
      if (!v) continue;
      for (let bit = 0; bit < 8; bit++) {
        if (!(v & (1 << bit))) continue;
        const c = b * 8 + bit;
        const i = c % m.mw;
        const j = (c - i) / m.mw;
        if (i < i0) i0 = i;
        if (i > i1) i1 = i;
        if (j < j0) j0 = j;
        if (j > j1) j1 = j;
      }
    }
    m.ext = i1 < 0 ? null : { x0: m.x + i0 * m.sx, x1: m.x + (i1 + 1) * m.sx, top: m.y + j0 * m.sy, bottom: m.y + (j1 + 1) * m.sy };
    return m.ext;
  }
  // Gdzie na obrazie stoi budowa: zasięg w poziomie całej budowy (budowla, żuraw, składy — x0..x1, środek cx, wierzch
  // ctop: z tym punktem oko łączy wstęgę) i wysokość samej budowli (top..bottom). Przed pierwszym wypiekiem — szacunek
  // z geometrii działki.
  function siteSpan(site) {
    const own = maskExtent(site.item.el.firstChild?.mask);
    const all = [own, maskExtent(site.front.el.firstChild?.mask)].filter(Boolean);
    if (!own) {
      const [gx, gy] = iso(site.loc.cx, site.loc.cy);
      const half = site.size * 26;
      const top = site.box ? site.box.y + 14 : gy - 100;
      return { x0: gx - half, x1: gx + half, top, bottom: gy + site.size * 16, cx: gx, ctop: top };
    }
    const x0 = Math.min(...all.map((e) => e.x0));
    const x1 = Math.max(...all.map((e) => e.x1));
    return { x0, x1, top: own.top, bottom: own.bottom, cx: (x0 + x1) / 2, ctop: Math.min(...all.map((e) => e.top)) };
  }
  // Miejsca próbowane po kolei: [w bok jako ułamek szerokości wstęgi, w pionie w jednostkach napisu, koszt ruchu].
  // Najtaniej niżej — na własną budowlę (własne piksele nie zasłaniają) — drożej wyżej (wstęga odchodzi od budowy
  // w głąb sąsiada za nią) i w bok. Wybór: najmniejsze zasłonięcie plus koszt ruchu (bliska wstęga przy lekko
  // zasłoniętym murze sąsiada czyta się lepiej niż daleka nad nim).
  const ribbonCost = (fx, step) => 0.32 * Math.abs(fx) + (step > 0 ? 0.02 : 0.06) * Math.abs(step) / 22;
  const RIBBON_TRIES = [[0, 0], [0, 22], [0, 44], [0, 66], [0, -22], [0, -44], [-0.25, 0], [0.25, 0], [-0.25, 22],
    [0.25, 22], [-0.25, 44], [0.25, 44], [-0.25, -22], [0.25, -22], [-0.5, 0], [0.5, 0], [-0.5, 22], [0.5, 22],
    [-0.5, -22], [0.5, -22]]
    .map(([fx, step]) => [fx, step, ribbonCost(fx, step)]).sort((a, b) => a[2] - b[2]);
  // Czy wstęga w tym miejscu dalej należy do swojej budowy: środek nad budową (w poziomie), w bok najwyżej o ćwierć
  // wstęgi — chyba że i po przesunięciu leży prawie cała nad swoją budową (przy przybliżeniu wstęga jest węższa od
  // budowy) — nie niżej niż górna połowa budowli (niżej stoi drużyna) i bliżej wierzchu własnej budowy niż innej.
  // Miejsce bez ruchu jest zawsze dobre.
  function ownsSpot(site, span, spans, cand, fx, step) {
    if (!fx && !step) return true;
    if (cand.x < span.x0 || cand.x > span.x1) return false;
    if (Math.abs(fx) > 0.25 && Math.min(cand.x + cand.w / 2, span.x1) - Math.max(cand.x - cand.w / 2, span.x0) < 0.8 * cand.w) return false;
    if (step > 0 && cand.y > span.top + (span.bottom - span.top) * 0.45) return false;
    const d = (s) => Math.hypot(cand.x - s.cx, cand.y - s.ctop);
    const mine = d(span);
    for (const [o, s] of spans) if (o !== site && d(s) < mine) return false;
    return true;
  }
  // Widoczny prostokąt mapy (jednostki świata) z marginesem 6 px. Wstęga budowy, której wierzch widać, wsuwa się
  // przy krawędzi ekranu do środka (telefon, cała mapa), ale najwyżej o tyle, żeby środek budowy został pod napisem
  // (reach). Budowa za krawędzią ekranu ma wstęgę uciętą tak jak siebie.
  function visibleRect() {
    const m = 6 * (view.w / (svgSize().width || 1));
    return { x0: view.x + m, x1: view.x + view.w - m, y0: view.y + m, y1: view.y + view.h - m };
  }
  // Kontrolka „Styl mapy” leży na mapie (lewy górny róg): wstęga dosuwana do górnej krawędzi ekranu nie chowa się pod nią.
  // Prostokąt w jednostkach mapy (środek, szerokość, wysokość — jak w layoutRibbons) z zapasem 4 px; null, gdy kontrolki
  // nie widać (jeden styl).
  const themePick = $('#themePick');
  function pickBox() {
    if (!themePick || themePick.hidden || themePick.closest('#viewMenu')) return null;
    const r = themePick.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const sr = svg.getBoundingClientRect();
    const k = (sr.width || 1) / view.w;
    const w = (r.width + 8) / k;
    const h = (r.height + 8) / k;
    return { x: view.x + (r.left - 4 - sr.left) / k + w / 2, y: view.y + (r.top - 4 - sr.top) / k + h / 2, w, h };
  }
  // r: widoczny prostokąt (visibleRect), r.pick: kontrolka stylu (pickBox) albo nic.
  function clampInto(cand, r, span, reach) {
    const { pick } = r;
    // Dosunięcie słabnie płynnie, gdy wierzch budowy zbliża się do krawędzi ekranu: wstęga nie odskakuje w chwili,
    // w której budowa ją mija (najwyżej o tyle, ile zostało miejsca między wierzchem budowy a krawędzią).
    const roomX = Math.min(span.cx - r.x0, r.x1 - span.cx);
    const roomY = Math.min(span.ctop - r.y0, r.y1 - span.ctop);
    if (roomX <= 0 || roomY <= 0) return cand;
    const fit = (v, half, lo, hi) => (hi - lo < 2 * half ? v : Math.min(Math.max(v, lo + half), hi - half));
    const limX = Math.min(reach, roomX);
    const x = Math.min(Math.max(fit(cand.x, cand.w / 2, r.x0, r.x1), cand.x - limX), cand.x + limX);
    // Pod kontrolką stylu (wstęga sięga pod nią w poziomie) górną granicą jest jej dolna krawędź (z pieczęcią czekającej
    // sesji, która wystaje nad wstęgę), a wstęga może zejść o wysokość kontrolki dalej (na górę własnej budowli):
    // przy krawędzi ekranu nie chowa się pod kontrolką.
    const under = pick && Math.abs(x - pick.x) * 2 < cand.w + pick.w && pick.y + pick.h / 2 > r.y0;
    const y0 = under ? pick.y + pick.h / 2 + (cand.seal || 0) : r.y0;
    const y = Math.min(Math.max(fit(cand.y, cand.h / 2, y0, r.y1), cand.y - roomY), cand.y + roomY + (y0 - r.y0));
    return { ...cand, x, y };
  }
  // Jaka część wstęgi (z pieczęcią) leży pod kontrolką stylu albo nad nią (tam jest już krawędź ekranu): 0–1.
  function underPick(c, pick) {
    if (!pick) return 0;
    const h = c.h + (c.seal || 0);
    const ix = Math.min(c.x + c.w / 2, pick.x + pick.w / 2) - Math.max(c.x - c.w / 2, pick.x - pick.w / 2);
    const iy = Math.min(h, pick.y + pick.h / 2 - (c.y + c.h / 2 - h));
    return ix > 0 && iy > 0 ? (ix * iy) / (c.w * h) : 0;
  }
  // Czy po ruchu widoku trzeba ułożyć wstęgi znowu: któraś była dosunięta, teraz przecina krawędź widoku albo wjechała
  // pod kontrolkę stylu.
  function ribbonsAtEdge() {
    const r = visibleRect();
    const pick = pickBox();
    for (const site of sites.values()) {
      const p = site.ribPos;
      if (!p) continue;
      if (site.ribClamped) return true;
      const [x0, x1, y0, y1] = [p.x - p.w / 2, p.x + p.w / 2, p.y - p.h / 2, p.y + p.h / 2];
      if (x1 > r.x0 && x0 < r.x1 && y1 > r.y0 && y0 < r.y1 && (x0 < r.x0 || x1 > r.x1 || y0 < r.y0 || y1 > r.y1)) return true;
      if (pick && y1 > r.y0 && underPick(p, pick) > 0) return true;
    }
    return false;
  }
  // Najlepsze wolne miejsce wstęgi (najmniejsze zasłonięcie plus koszt ruchu). strict: tylko miejsca, w których wstęga
  // należy do swojej budowy (ownsSpot); bez strict wystarczy, że wisi choć częściowo nad nią.
  // Zasłonięcie liczymy na miejscu przed dosunięciem do ekranu — zależy wtedy tylko od mapy, nie od widoku, więc wybór
  // nie przeskakuje przy przybliżaniu i przesuwaniu; dotychczasowe miejsce ma lekką przewagę (wstęga nie skacze między
  // prawie równymi). Do ekranu dosuwamy tylko zwycięskie miejsce.
  function bestSpot(site, box, span, spans, vis, placed, strict) {
    const k = labelScale;
    const hit = (a, b) => Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
    const reach = Math.max(0, ((box.w - 24 * k) / 2) * 0.9);
    const STICK = 0.04;
    const out = { best: Infinity, off: 0, offX: 0, clamped: false, tried: null };
    for (const [fx, step, cost] of RIBBON_TRIES) {
      // Miejsca idą od najtańszego ruchu: dalsze nie mogą już wygrać.
      if (cost - STICK >= out.best) break;
      const free = { ...box, x: box.x + fx * box.w, y: box.y + step * k };
      if (strict ? !ownsSpot(site, span, spans, free, fx, step) : free.x + free.w / 2 <= span.x0 || free.x - free.w / 2 >= span.x1) continue;
      const cand = clampInto(free, vis, span, reach);
      if (placed.some((p) => hit(p, cand))) continue;
      // Zasłonięcie do 2% się nie liczy (krawędź dachu, maszt). Kontrolka stylu chowa wstęgę jak sąsiednia budowa
      // (liczone na miejscu po dosunięciu): wstęga wybiera wtedy miejsce niżej albo obok.
      const cover = overSites(site, free);
      const same = site.ribSpot && site.ribSpot[0] === fx && site.ribSpot[1] === step;
      const total = Math.max(0, cover - 0.02) + underPick(cand, vis.pick) + cost - (same ? STICK : 0);
      if (total < out.best) Object.assign(out, { best: total, off: cand.y - box.y, offX: cand.x - box.x, clamped: cand.x !== free.x || cand.y !== free.y, tried: [fx, step] });
    }
    return out;
  }
  // Wstęgi nie mogą nachodzić na siebie ani zasłaniać sąsiednich budów: przy kolizji idą niżej, wyżej albo trochę
  // w bok. Przynależność do budowy (ownsSpot) to reguła twarda, zasłonięcie — miękka: gdy nie ma czystego miejsca,
  // wygrywa z dozwolonych to, które najmniej zasłania (z kosztem ruchu, RIBBON_TRIES). Tylko gdy wszystkie takie
  // miejsca zajmują inne wstęgi (telefon: wstęgi kilka razy szersze od budów), wstęga może odejść dalej — byle nie
  // na inną wstęgę, bo nieczytelny napis jest gorszy niż trochę przesunięty.
  function layoutRibbons(keep = false) {
    const placed = [];
    const k = labelScale;
    const vis = visibleRect();
    vis.pick = pickBox(); // dosuwanie do górnej krawędzi zatrzymuje się pod kontrolką stylu (clampInto)
    const shown = [...sites.values()].filter((s) => s.box && s.shownVer);
    const spans = new Map(shown.map((s) => [s, siteSpan(s)]));
    for (const site of shown.sort((a, b) => a.box.y - b.box.y)) {
      // Kolizje liczymy w rozmiarze, w jakim wstęga naprawdę jest narysowana (labelScale); seal: o tyle pieczęć
      // czekającej sesji wystaje nad wstęgę (liczy się tylko przy kontrolce stylu).
      const box = { ...site.box, w: site.box.w * k, h: site.box.h * k, seal: site.data?.status === 'waiting' ? 9 * k : 0 };
      const span = spans.get(site);
      let spot = null;
      if (keep && site.ribSpot) {
        // W ruchu bez dosuwania do krawędzi ekranu: przy szybkim przejściu budowa mija krawędź w jednej klatce
        // i wstęga skakałaby tam i z powrotem. Dosuwamy, gdy widok stanie.
        const [fx, step] = site.ribSpot;
        spot = { best: 0, off: step * k, offX: fx * box.w, clamped: false, tried: site.ribSpot };
      }
      spot ||= bestSpot(site, box, span, spans, vis, placed, true);
      if (spot.best === Infinity) spot = bestSpot(site, box, span, spans, vis, placed, false);
      if (spot.best === Infinity) {
        // Każde miejsce zajmuje już inna wstęga: zostaje miejsce bez ruchu (dosunięte do ekranu).
        const cand = clampInto(box, vis, span, Math.max(0, ((box.w - 24 * k) / 2) * 0.9));
        spot = { best: Infinity, off: cand.y - box.y, offX: cand.x - box.x, clamped: cand.x !== box.x || cand.y !== box.y };
      }
      const { off, offX, clamped } = spot;
      site.ribSpot = spot.tried;
      placed.push({ ...box, x: box.x + offX, y: box.y + off });
      site.ribPos = placed[placed.length - 1];
      site.ribClamped = clamped;
      site.ribbon.dataset.x = site.box.x + offX;
      site.ribbon.dataset.y = site.box.y + off;
      placeLabel(site.ribbon);
    }
  }

  // ---------- agenci ----------
  const sprites = new Map();
  let spriteSeq = 0; // kolejność utworzenia: przy remisie w marszu pierwszy idzie starszy (headroom)
  const occupancy = new Map();
  const names = new Map();
  let byId = new Map();
  let selected = null;
  let focus = null;

  function nameFor(a) {
    if (names.has(a.id)) return names.get(a.id);
    const vendorNames = THEME.names?.byVendor?.[a.vendor];
    const list = vendorNames || (a.kind === 'session' ? HERO_NAMES : PELTAST_NAMES);
    const used = new Set([...sprites.values()].map((s) => s.name));
    let i = hashStr(a.id) % list.length;
    for (let k = 0; k < list.length && used.has(list[i]); k++) i = (i + 1) % list.length;
    names.set(a.id, list[i]);
    return list[i];
  }
  const teamOf = (a) => (a.kind === 'session' ? a.id : a.parentId);
  // Kolor drużyny to kolor jej budowy (działki), a nie produktu: pięć sesji KIS List to pięć różnych flag i strojów.
  const teamColor = (id) => sites.get(id)?.color || TEAM[hashStr(String(id)) % TEAM.length];

  function targetLoc(a) {
    if (a.kind === 'session' && a.status === 'waiting') return 'palace';
    if (a.kind === 'session' && a.status === 'idle') return 'camp';
    if (ZONE_LOC[a.zone]) return ZONE_LOC[a.zone];
    return sites.has(teamOf(a)) ? `site:${teamOf(a)}` : 'agora';
  }
  function getLoc(key) {
    if (LOCS[key]) return LOCS[key];
    if (key?.startsWith('site:')) return sites.get(key.slice(5))?.loc || AGORA;
    return AGORA;
  }

  function takeSpot(key, id) {
    const arr = occupancy.get(key) || [];
    let i = arr.indexOf(null);
    if (i < 0) i = arr.length;
    arr[i] = id;
    occupancy.set(key, arr);
    return i;
  }
  function releaseSpot(sp) {
    const arr = sp.loc && occupancy.get(sp.loc);
    if (arr) {
      const i = arr.indexOf(sp.id);
      if (i >= 0) arr[i] = null;
      while (arr.length && arr[arr.length - 1] == null) arr.pop();
    }
    sp.loc = null;
  }
  function spotOf(L, i) {
    const base = L.spots[i % L.spots.length];
    const k = Math.floor(i / L.spots.length);
    if (!k) return { ...base };
    // Nadmiarowi pracownicy stają obok stanowiska, a nie na nim: najpierw w poziomie ekranu, potem w rzędach bliżej
    // widza (nigdy za stanowiskiem, gdzie zasłaniałby ich dach albo stół). Każdy nadmiarowy bierze kolejne wolne pole
    // z tej samej listy, więc przy tłumie dwie postacie nie stoją w jednym miejscu (dawniej, gdy pole obok było
    // zajęte ścianą, wszyscy stawali w kółku 0,34 pola wokół stanowiska, jeden w drugim).
    const camp = base.act === 'camp';
    if (camp) {
      const d = Math.ceil(k / 2) * 0.62;
      const side = { ...base, x: base.x + d * 1.1, y: base.y + d * 1.1 };
      if (walkAgent(Math.floor(side.x), Math.floor(side.y))) return side;
    } else {
      let n = 0;
      for (const [a, b] of OVERFLOW) {
        const dx = a * 0.62 + b * 0.6;
        const dy = -a * 0.62 + b * 0.6;
        const x = base.x + dx;
        const y = base.y + dy;
        if (!walkAgent(Math.floor(x), Math.floor(y))) continue;
        if (++n < k) continue;
        return { ...base, x, y, loop: base.loop ? base.loop.map(([lx, ly]) => [lx + dx, ly + dy]) : null };
      }
    }
    const a = k * 2.1;
    return { ...base, x: base.x + Math.cos(a) * 0.34, y: base.y + Math.sin(a) * 0.34, loop: base.loop ? base.loop.map(([x, y]) => [x + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3]) : null };
  }
  // Miejsca dla nadmiarowych: a — krok w poziomie ekranu, b — rząd bliżej widza; od najbliższych.
  const OVERFLOW = (() => {
    const out = [];
    for (let b = 0; b <= 3; b++) for (let a = -4; a <= 4; a++) if (a || b) out.push([a, b]);
    return out.sort((p, q) => (Math.abs(p[0]) * 0.62 + p[1] * 0.8) - (Math.abs(q[0]) * 0.62 + q[1] * 0.8) || q[0] - p[0]);
  })();

  // Effort agenta: sesja ma go z transkrypcji, jej pomocnik dziedziczy po sesji (pomocnik nie niesie własnego poziomu).
  const effortOf = (a) => a?.effort || (a?.parentId ? byId.get(a.parentId)?.effort : '') || '';

  // Postać rysuje motyw (THEME.figure.render: szkielet z themes/CONTRACT.md, łódź na rejs); silnik dokłada pierścień wyboru.
  function paintSprite(sp) {
    const color = teamColor(teamOf(sp.data));
    sp.color = color;
    sp.model = sp.data.model || '';
    sp.effort = effortOf(sp.data);
    let fig = '';
    const vendor = sp.data.vendor || 'claude';
    // tier (poor|modest|rich|royal) z core/model-info.js, żeby motyw nie liczył go sam (CONTRACT §3.1).
    let tier = '';
    try { tier = window.modelInfo?.(vendor, sp.model)?.tier || ''; } catch (e) { /* bez modelInfo: pusty tier */ }
    try { fig = FIG.render({ color, hero: sp.hero, toolKey: sp.toolKey, seed: hashStr(sp.id), vendor, model: sp.model, effort: sp.effort, tier, lite: LITE }) || ''; } catch (e) { console.error('[sparta] postać', e); }
    sp.tier = tier; // repaintSprites: królewskie (orszak) przerysowuje najpierw
    sp.g.innerHTML = `<ellipse class="ring" rx="${FIG.ring[0]}" ry="${FIG.ring[1]}"/>${fig}`;
    sp.tool = sp.g.querySelector('.tool');
    // Lektyka nie hamuje za idącymi (tragarze dreptaliby w miejscu); inni czekają za nią jak zwykle.
    sp.noBrake = !!sp.g.querySelector('.rig-litter');
  }

  function createSprite(a) {
    const hero = a.kind === 'session';
    const vCls = `v-${a.vendor || 'claude'}`;
    const g = svgEl('g', { class: `w enter ${hero ? 'hero' : 'peltast'} act-walk ${vCls}`, 'data-kind': 'agent', 'data-id': a.id, 'data-face': '1' });
    const parent = !hero && sprites.get(a.parentId);
    let start;
    if (parent) start = { x: parent.x, y: parent.y, z: parent.z };
    else {
      const L = getLoc(targetLoc(a));
      start = { x: L.door[0] + 0.5, y: L.door[1] + 0.5, z: 0 };
    }
    const tag = svgEl('g', { class: `atag atag-${a.vendor || 'claude'}` });
    tag.innerHTML = '<rect/><text text-anchor="middle" y="3.8"></text>';
    layers.labels.append(tag);
    // „zzz” nad śpiącym w obozie: w warstwie napisów (skala jak opisy), więc czytelne także na całej mapie.
    const zzz = svgEl('g', { class: 'zzz-l', display: 'none' });
    zzz.innerHTML = '<text class="z1">z</text><text class="z2" x="9" y="-11">z</text><text class="z3" x="19" y="-25">Z</text>';
    layers.labels.append(zzz);
    layers.objects.append(g);
    const sp = {
      id: a.id, n: ++spriteSeq, fresh: true, data: a, hero, name: nameFor(a), g, tool: null, tag, tagText: '', color: null, model: '', zzz, zzzOn: false, zzzAt: '',
      x: start.x, y: start.y, z: start.z, path: [], loc: null, spotIdx: -1, spot: null, spotFace: 1, spotAct: 'site',
      wantLoc: null, holdUntil: 0, face: 1, act: 'walk', toolKey: 'spear', leaving: false, depth: 0,
      loopIdx: 0, loopNext: 0, carrying: false, sailing: false, returning: false, sailIdx: 0, sailRoute: null,
    };
    paintSprite(sp);
    sprites.set(a.id, sp);
    setTimeout(() => g.classList.remove('enter'), 700);
    return sp;
  }

  function upsertSprite(a) {
    const sp = sprites.get(a.id) || createSprite(a);
    if (sp.leaving) {
      // Wrócił do migawki, zanim zdążył odejść: wraca do pracy zamiast znikać.
      sp.leaving = false;
      sp.path = [];
      sp.loc = null;
      sp.holdUntil = 0;
      sp.g.classList.remove('leaving');
      delete sp.g.dataset.returning;
    }
    sp.data = a;
    sp.wantLoc = targetLoc(a);
    // Model pojawia się w danych później niż agent (dopiero po pierwszej odpowiedzi) i może się zmienić w trakcie sesji.
    if (teamColor(teamOf(a)) !== sp.color || (a.model || '') !== sp.model || effortOf(a) !== sp.effort) paintSprite(sp);
    sp.g.classList.toggle('alert', a.status === 'waiting');
    // Stan postaci dla motywu (CONTRACT §4.3): busy | waiting | idle | dormant (uśpiona sesja, jak w panelu).
    const status = a.dormant ? 'dormant' : STATUS_ORDER[a.status] != null ? a.status : 'busy';
    if (sp.g.dataset.status !== status) sp.g.dataset.status = status;
    const who = a.model ? `${vendorTag(a.vendor)} ${modelOf(a).label}` : vendorTag(a.vendor);
    const text = a.kind === 'session' && a.status === 'idle' ? `${who} · ${sp.name}` : `${who} · ${sp.name}: ${clip(a.bubble, 36)}`;
    if (text !== sp.tagText) {
      sp.tagText = text;
      sp.tag.querySelector('text').textContent = text;
      fitTag(sp);
    }
  }
  // Prostokąt opisu pod napisem (szerokość z textMeter, bez wymuszania układu).
  function fitTag(sp) {
    const w = textMeter.width(sp.tag.querySelector('text'), sp.tagText, sp.tag.getAttribute('class')) + 14;
    sp.tagW = w;
    const r = sp.tag.querySelector('rect');
    r.setAttribute('x', (-w / 2).toFixed(1));
    r.setAttribute('y', '-8');
    r.setAttribute('width', w.toFixed(1));
    r.setAttribute('height', '16');
    r.setAttribute('rx', '3');
  }
  textMeter.onFonts(() => {
    for (const g of signs.values()) layoutSign(g);
    for (const site of sites.values()) if (site.ribbon && site.data) layoutRibbon(site);
    for (const sp of sprites.values()) if (sp.tagText) fitTag(sp);
  });

  function leave(sp) {
    sp.leaving = true;
    releaseSpot(sp);
    const parent = !sp.hero && sprites.get(sp.data.parentId);
    // Peltast wraca do swojego wodza po drogach; w tle karty (bez animacji) znika od razu.
    if (document.hidden || !parent || parent.leaving || sp.sailing) {
      finishLeave(sp);
      return;
    }
    const tiles = route([Math.floor(sp.x), Math.floor(sp.y)], [Math.floor(parent.x), Math.floor(parent.y)]);
    if (!tiles) {
      finishLeave(sp);
      return;
    }
    sp.path = tiles.slice(1).map(([x, y]) => ({ x: x + 0.5, y: y + 0.5, z: 0 }));
    sp.path.push({ x: parent.x + 0.15, y: parent.y + 0.15, z: parent.z });
    // Pomocnik wraca do swojej sesji, zanim zniknie (CONTRACT §4.3): motyw może pokazać „wracam z raportem”.
    sp.g.dataset.returning = '1';
  }
  document.addEventListener('visibilitychange', () => {
    for (const sp of [...sprites.values()]) if (sp.leaving) finishLeave(sp);
  });
  function finishLeave(sp) {
    if (sprites.get(sp.id) === sp) sprites.delete(sp.id);
    sp.g.classList.add('leaving');
    sp.tag.remove();
    sp.zzz.remove();
    if (selected === sp.id) selected = null;
    setTimeout(() => sp.g.remove(), 650);
  }

  function retarget(sp) {
    if (sp.sailing) {
      // Najpierw powrót łodzią do pomostu, dopiero potem dalsza droga.
      if (!sp.returning) {
        sp.returning = true;
        sp.path = [{ x: sp.spot.x, y: sp.spot.y, z: 0 }];
      }
      return;
    }
    const from = sp.loc ? getLoc(sp.loc) : null;
    releaseSpot(sp);
    const key = sp.wantLoc;
    const L = getLoc(key);
    const i = takeSpot(key, sp.id);
    const spot = spotOf(L, i);
    const path = [];
    let sx = sp.x;
    let sy = sp.y;
    if (sp.z > 0.5 && from) {
      sx = from.door[0] + 0.5;
      sy = from.door[1] + 0.5;
      path.push({ x: sx, y: sy, z: 0 });
    }
    const tiles = route([Math.floor(sx), Math.floor(sy)], L.door);
    if (tiles) for (let j = 1; j < tiles.length; j++) path.push({ x: tiles[j][0] + 0.5, y: tiles[j][1] + 0.5, z: 0 });
    // Od drzwi do stanowiska też po polach, które da się przejść (nie przez ściany i rekwizyty).
    const st = [Math.floor(spot.x), Math.floor(spot.y)];
    if (tiles && walkAgent(st[0], st[1]) && (st[0] !== L.door[0] || st[1] !== L.door[1])) {
      const t2 = route(L.door, st);
      if (t2) for (let j = 1; j < t2.length; j++) path.push({ x: t2[j][0] + 0.5, y: t2[j][1] + 0.5, z: 0 });
    }
    path.push({ x: spot.x, y: spot.y, z: spot.z || 0 });
    sp.path = path;
    sp.loc = key;
    sp.spotIdx = i;
    sp.spot = spot;
    sp.spotAct = spot.act || L.act;
    sp.spotRole = spot.role || ''; // rola stanowiska (CONTRACT §4): data-role na postaci, gdy przy nim pracuje
    sp.spotFace = sp.spotAct === 'camp' ? 1 : spot.face || 1;
    sp.loopIdx = 0;
    sp.loopNext = 0;
    sp.carrying = false;
  }

  function setPose(sp, walking) {
    let act;
    if (sp.sailing) act = 'sail';
    else if (walking) act = sp.carrying ? 'carry' : 'walk';
    else act = sp.spotAct;
    if (act !== sp.act) {
      sp.g.classList.replace(`act-${sp.act}`, `act-${act}`);
      sp.act = act;
    }
    const role = act === sp.spotAct ? sp.spotRole || '' : '';
    if (role !== (sp.g.dataset.role || '')) {
      if (role) sp.g.dataset.role = role;
      else delete sp.g.dataset.role;
    }
    const key = act === 'carry' ? TOOL_OF[sp.spotAct] || 'spear' : TOOL_OF[act] || 'spear';
    if (key !== sp.toolKey) {
      if (sp.tool) sp.tool.innerHTML = FIG.tool(key) || '';
      sp.toolKey = key;
    }
  }

  // Po dojściu na stanowisko: praca w miejscu, noszenie w pętli albo rejs łodzią.
  function arrive(sp, now) {
    const L = getLoc(sp.loc);
    if (sp.returning) {
      sp.sailing = false;
      sp.returning = false;
      if (sp.wantLoc !== sp.loc) {
        sp.holdUntil = 0;
        return;
      }
    }
    if (L.sail && !sp.sailing && sp.loc === 'boats' && !REDUCED) {
      sp.sailing = true;
      const k = sp.spotIdx % 3;
      sp.sailRoute = L.sail.map(([x, y]) => [x + k * 0.45, y - k * 0.45]);
      let best = 0;
      sp.sailRoute.forEach(([x, y], i) => { if (Math.hypot(x - sp.x, y - sp.y) < Math.hypot(sp.sailRoute[best][0] - sp.x, sp.sailRoute[best][1] - sp.y)) best = i; });
      sp.sailIdx = best;
      sp.path = [{ x: sp.sailRoute[best][0], y: sp.sailRoute[best][1], z: 0 }];
      sp.holdUntil = now + DWELL_MS;
      return;
    }
    // Kolejne punkty rejsu nie odnawiają postoju — inaczej zwiadowca nigdy nie wróciłby na ląd.
    if (sp.sailing) return;
    if (sp.carrying) {
      sp.carrying = false;
      sp.loopNext = now + CARRY_PAUSE_MS;
      return;
    }
    sp.holdUntil = now + DWELL_MS;
    sp.loopNext = now + WORK_PAUSE_MS;
    sp.face = sp.spotFace;
  }

  // Odstęp w marszu. Postacie z tym samym startem i celem (pomocnicy jednej sesji ruszają z jej pola w tej samej klatce)
  // szły co do piksela jedna na drugiej, każda w innej fazie kroku: wyglądało to jak jedna postać z czterema nogami.
  // Idący za kimś w tę samą stronę zbliża się najwyżej na GAP pola (przy remisie pierwszy idzie utworzony wcześniej),
  // więc idą gęsiego. Zwraca, ile pola wolno przejść w tej klatce (ux, uy: kierunek kroku); mijanki nie hamują.
  const GAP = 0.9;
  function headroom(sp, ux, uy) {
    let room = Infinity;
    for (const o of sprites.values()) {
      if (o === sp || !o.path.length || o.leaving || o.sailing) continue;
      const rx = o.x - sp.x;
      const ry = o.y - sp.y;
      const along = rx * ux + ry * uy;
      if (along >= GAP || along < -1e-3 || Math.abs(rx * uy - ry * ux) > 0.4) continue;
      if (along < 1e-3 && o.n > sp.n) continue;
      const q = o.path[0];
      const ox = q.x - o.x;
      const oy = q.y - o.y;
      const ol = Math.hypot(ox, oy);
      if (ol > 1e-6 && (ox * ux + oy * uy) / ol < 0.5) continue;
      room = Math.min(room, Math.max(0, along - GAP));
    }
    return room;
  }

  function step(sp, dt, now) {
    if (!sp.leaving && sp.wantLoc !== sp.loc && now >= sp.holdUntil && !sp.returning) retarget(sp);
    if (!sp.path.length && !sp.leaving) {
      if (sp.sailing && !sp.returning) {
        sp.sailIdx = (sp.sailIdx + 1) % sp.sailRoute.length;
        const [x, y] = sp.sailRoute[sp.sailIdx];
        sp.path = [{ x, y, z: 0 }];
      } else if (!REDUCED && sp.spot?.loop && now >= sp.loopNext && sp.loc === sp.wantLoc) {
        sp.loopIdx = (sp.loopIdx + 1) % sp.spot.loop.length;
        const [x, y] = sp.spot.loop[sp.loopIdx];
        sp.path = [{ x, y, z: 0 }];
        sp.carrying = true;
      }
    }
    let walking = false;
    let halt = false;
    if (!sp.path.length) sp.fresh = false;
    // Ograniczony ruch: bez spacerów, od razu na miejsce.
    if (REDUCED && sp.path.length > 1) sp.path.splice(0, sp.path.length - 1);
    if (sp.path.length) {
      walking = true;
      const p = sp.path[0];
      const dx = p.x - sp.x;
      const dy = p.y - sp.y;
      const dz = p.z - sp.z;
      const dist = Math.hypot(dx, dy) + Math.abs(dz) / 60;
      const F = MOTION.factor;
      const v = sp.sailing ? F.sail : sp.carrying ? F.carry : sp.hero ? F.hero : F.helper;
      let len = REDUCED ? Infinity : SPEED * v * dt;
      const flat = Math.hypot(dx, dy);
      let wait = false;
      if (!REDUCED && !sp.sailing && !sp.leaving && !sp.noBrake && flat > 1e-6 && now >= (sp.passUntil || 0)) {
        const room = headroom(sp, dx / flat, dy / flat);
        if (room < len) len = room;
        wait = room < 1e-3;
        // Stoi za kimś dłużej niż 1,5 s (nowy w grupie: 4 s): przechodzi przez sekundę bez odstępu, żeby nic nie utknęło.
        sp.waitMs = wait ? (sp.waitMs || 0) + dt * 1000 : 0;
        if (sp.waitMs > (sp.fresh ? 4000 : 1500)) {
          sp.waitMs = 0;
          sp.passUntil = now + 1000;
          wait = false;
        }
      }
      // Nowy, który czeka na starcie, stoi w tym samym punkcie co poprzednik: do chwili, gdy ruszy, nie ma go na mapie,
      // potem wchodzi zwykłym pojawieniem (.enter rusza od nowa po display:none).
      if (sp.fresh) {
        if (wait !== !!sp.held) {
          sp.held = wait;
          sp.g.style.display = wait ? 'none' : '';
          if (!wait && !sp.g.classList.contains('enter')) {
            sp.g.classList.add('enter');
            setTimeout(() => sp.g.classList.remove('enter'), 700);
          }
        }
        if (!wait) sp.fresh = false;
      }
      if (dist <= len) {
        sp.x = p.x;
        sp.y = p.y;
        sp.z = p.z;
        sp.path.shift();
      } else {
        const k = len / dist;
        sp.x += dx * k;
        sp.y += dy * k;
        sp.z += dz * k;
      }
      if (Math.abs(dx - dy) > 0.02) sp.face = dx - dy < 0 ? -1 : 1;
      // Stoi za kimś: klip chodu pauzuje (.halt w style.css), zamiast dreptać w miejscu; po 0,2 s, żeby nie migało.
      sp.haltMs = wait && !sp.fresh ? (sp.haltMs || 0) + dt * 1000 : 0;
      halt = sp.haltMs > 200;
      if (!sp.path.length) {
        if (sp.leaving) {
          finishLeave(sp);
          return;
        }
        arrive(sp, now);
        walking = !!sp.path.length;
      }
    }
    setPose(sp, walking);
    if (halt !== !!sp.halted) {
      sp.halted = halt;
      sp.g.classList.toggle('halt', halt);
    }
    const [sx, sy] = iso(sp.x, sp.y, sp.z);
    const k = (sp.hero ? FIG.scale.hero : FIG.scale.helper) * figBoost;
    // Kierunek także jako atrybut (CONTRACT §4.3), nie tylko znak w scale(): data-face="1" w prawo, "-1" w lewo.
    const face = sp.face < 0 ? '-1' : '1';
    if (sp.g.dataset.face !== face) sp.g.dataset.face = face;
    // Ten sam napis co w poprzedniej klatce (postać stoi przy pracy): bez zapisu, bo każdy zapis transform unieważnia
    // układ i malowanie całego poddrzewa postaci.
    const at = `translate(${sx.toFixed(1)},${sy.toFixed(1)}) scale(${(sp.face * k).toFixed(2)},${k})`;
    if (at !== sp.at) {
      sp.at = at;
      sp.g.setAttribute('transform', at);
    }
    sp.scrX = sx; // położenie i skala na mapie: prostokąt postaci przy układaniu warstwy (sortAgents)
    sp.scrY = sy;
    sp.scrK = k;
    sp.tagX = sx;
    sp.tagY = sy - FIG.tagLift * k;
    sp.depth = sp.x + sp.y + (sp.z > 0.5 ? 5 : 0) + 0.03;
    // Śpi tylko ten, kto leży w obozie (nie w drodze do niego ani z niego).
    const sleeping = sp.act === 'camp' && !sp.leaving;
    if (sleeping !== sp.zzzOn) {
      sp.zzzOn = sleeping;
      sp.zzz.setAttribute('display', sleeping ? 'inline' : 'none');
    }
    if (sleeping) {
      // Leżący ma głowę po lewej stronie (poza act-camp w style.css); „zzz” wznosi się znad niej (THEME.figure.sleepHead).
      const at = `translate(${(sx + FIG.sleepHead[0] * k).toFixed(1)},${(sy + FIG.sleepHead[1] * k).toFixed(1)}) scale(${labelScale.toFixed(3)})`;
      if (at !== sp.zzzAt) {
        sp.zzzAt = at;
        sp.zzz.setAttribute('transform', at);
      }
    }
  }

  // Agentów wstawiamy między statyczne obiekty według głębokości (malarz: dalsze najpierw).
  // Z moveBefore warstwę przestawiamy tylko wtedy, gdy widać różnicę, i to, co najtańsze:
  // 1) Kolejność rysowania ma znaczenie tylko dla rzeczy, które na siebie zachodzą. Wojownik mijający drzewo po drugiej
  //    stronie ulicy może zostać w dokumencie „przed” nim — obraz jest ten sam. Układamy więc warstwę dopiero, gdy
  //    w złej kolejności są dwie rzeczy, których prostokąty na mapie się nakładają (z dużym zapasem, niżej), i to
  //    w tej samej klatce, przed malowaniem. Każda zmiana w drzewie mapy (przestawienie, wstawienie) kosztuje
  //    przeliczenie stylu dużej części mapy (reguły :has() motywów), więc liczy się, w ilu klatkach coś ruszamy.
  // 2) Kiedy już układamy, kolejność docelowa jest ta sama co dawniej (agent przed pierwszym obiektem statycznym
  //    o większej głębokości, agenci między sobą po głębokości), ale zostaje najcięższy podzbiór już ułożony
  //    (najcięższy rosnący podciąg rang, waga = liczba węzłów), a resztę wstawiamy przed następnika: lalka ma kilkaset
  //    węzłów, wypieczone drzewo — kilka, więc zwykle to drzewo przechodzi na drugą stronę wojownika.
  // Dawniej co klatkę przenosiliśmy lalki (2–3 na klatkę przy kilkunastu postaciach): ok. 1/3 czasu klatki w Pokazie.
  // Zasięg postaci we własnym układzie (przed transform: translate + scale postaci): zmierzone getBBox wszystkich póz
  // trzech motywów w Pokazie (×4 obsady) mieściły się w x −92…53, y −88…43; zapas niemal dwukrotny (odbicie: ±x).
  const FIG_BOX = { x: 160, y0: -170, y1: 80 };
  const orderRank = new Map(); // węzeł -> ranga w kolejności docelowej (bieżąca klatka)
  // Prostokąt obiektu statycznego na mapie albo null, gdy nie wiadomo (rysuj zawsze we właściwej kolejności). Wypieczony
  // obraz obejmuje cały rysunek z chwili wypieku (getBBox w bakeGroup/bakeSite, z ruchomymi częściami). Ruchome części
  // (ukryta kopia nad obrazem) wychodzą poza niego najwyżej o drogę animacji: dym wznosi się ok. 75 j. (smoke w style.css:
  // --ry −56 × 1,06 plus rozdęty kłąb), iskry, kurz, wciągarka, obroty i kołysanie — o kilkanaście. Zapas: 90 w górę,
  // 40 w bok, 20 w dół. Niewypieczony rysunek albo z własnym transform — null.
  const ANIM_PAD = [40, 90, 40, 20];
  function staticBox(el) {
    if (el.sortBoxUrl === el.bakedUrl && el.sortBoxN === el.childElementCount) return el.sortBox;
    let box = null;
    const img = el.firstElementChild;
    if (el.bakedUrl && img?.tagName === 'image' && !el.hasAttribute('transform') && !img.hasAttribute('transform')) {
      const x = +img.getAttribute('x');
      const y = +img.getAttribute('y');
      const p = el.childElementCount > 1 ? ANIM_PAD : [0, 0, 0, 0];
      box = [x - p[0], y - p[1], x + +img.getAttribute('width') + p[2], y + +img.getAttribute('height') + p[3]];
      if (!box.every(Number.isFinite)) box = null;
    }
    el.sortBoxUrl = el.bakedUrl;
    el.sortBoxN = el.childElementCount;
    el.sortBox = box;
    return box;
  }
  const figBox = (sp) => {
    if (sp.scrX === undefined) return null;
    const k = Math.abs(sp.scrK) || 1;
    return [sp.scrX - FIG_BOX.x * k, sp.scrY + FIG_BOX.y0 * k, sp.scrX + FIG_BOX.x * k, sp.scrY + FIG_BOX.y1 * k];
  };
  const boxesMeet = (a, b) => !a || !b || (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]);
  function sortAgents() {
    if (!layers.objects.moveBefore) return sortAgentsPlain();
    const objs = layers.objects;
    const list = [...sprites.values()].sort((a, b) => a.depth - b.depth);
    const seq = [];
    const agentAt = []; // ranga -> sprite (dla agentów)
    let si = 0;
    for (const a of list) {
      const ub = upperBound(a.depth);
      while (si < ub) seq.push(statics[si++].el);
      agentAt[seq.length] = a;
      seq.push(a.g);
    }
    while (si < statics.length) seq.push(statics[si++].el);
    // Węzeł, któremu od poprzedniej klatki zmieniły się klasy (poza, wejście, wyjście, wyróżnienie, stan budowy),
    // nie jest w tej klatce przenoszony: moveBefore tuż po zmianie klas gubi w Chrome przeliczenie stylu (leżący
    // w obozie zostawał narysowany na stojąco). Dostaje wagę „nie ruszać”; gdyby i tak musiał się przesunąć, czeka klatkę.
    orderRank.clear();
    for (let i = 0; i < seq.length; i++) {
      const el = seq[i];
      orderRank.set(el, i);
      const cls = el.getAttribute('class');
      el.sortChg = cls !== el.sortCls;
      el.sortCls = cls;
    }
    // Ranga węzłów w obecnej kolejności dokumentu (inne dzieci warstwy pomijamy); pos[ranga] = miejsce w dokumencie.
    const cur = [];
    const pos = new Int32Array(seq.length).fill(-1);
    let sorted = true;
    for (let c = objs.firstElementChild; c; c = c.nextElementSibling) {
      const r = orderRank.get(c);
      if (r === undefined) continue;
      if (cur.length && r < orderRank.get(cur[cur.length - 1])) sorted = false;
      pos[r] = cur.length;
      cur.push(c);
    }
    if (cur.length === seq.length) {
      if (sorted) return;
      // Czy jakaś para w złej kolejności (z udziałem agenta; obiekty statyczne są zawsze ułożone między sobą)
      // na siebie zachodzi? Jeśli nie — nic nie przestawiamy.
      let clash = false;
      for (let ra = 0; ra < seq.length && !clash; ra++) {
        const a = agentAt[ra];
        if (!a) continue;
        const pa = pos[ra];
        let ba;
        for (let rb = 0; rb < seq.length; rb++) {
          if (rb === ra || (rb < ra) === (pos[rb] < pa)) continue;
          const b = agentAt[rb];
          if (b && rb < ra) continue; // para dwóch agentów: sprawdzona od strony tego z mniejszą rangą
          ba ||= figBox(a);
          if (boxesMeet(ba, b ? figBox(b) : staticBox(seq[rb]))) { clash = true; break; }
        }
      }
      if (!clash) return;
    }
    // Najcięższy rosnący podciąg rang (drzewo Fenwicka po randze: najlepsza suma wag kończąca się na randze < r).
    const n = seq.length;
    const bit = new Float64Array(n + 1);
    const arg = new Int32Array(n + 1).fill(-1);
    const best = new Float64Array(cur.length);
    const prev = new Int32Array(cur.length);
    let top = -1;
    for (let i = 0; i < cur.length; i++) {
      const el = cur[i];
      const r = orderRank.get(el);
      const w = el.sortChg ? 1e9 : 1 + el.getElementsByTagName('*').length;
      let b = 0;
      let bi = -1;
      for (let j = r; j > 0; j -= j & -j) if (bit[j] > b) { b = bit[j]; bi = arg[j]; }
      best[i] = b + w;
      prev[i] = bi;
      for (let j = r + 1; j <= n; j += j & -j) if (best[i] > bit[j]) { bit[j] = best[i]; arg[j] = i; }
      if (top < 0 || best[i] > best[top]) top = i;
    }
    const keep = new Set();
    for (let i = top; i >= 0; i = prev[i]) keep.add(cur[i]);
    // Od końca: każdy nieułożony węzeł staje tuż przed swoim następnikiem w kolejności docelowej.
    let ref = null;
    for (let i = n - 1; i >= 0; i--) {
      const el = seq[i];
      if (!keep.has(el)) {
        if (el.sortChg && el.isConnected) continue; // czeka klatkę (patrz wyżej); następnik zostaje ten sam
        moveNode(objs, el, ref, !el.isConnected);
      }
      ref = el;
    }
  }
  // Bez moveBefore (starsza przeglądarka): zwykłe wstawienie lalek, jak dawniej.
  function sortAgentsPlain() {
    const list = [...sprites.values()].sort((a, b) => a.depth - b.depth);
    for (let i = list.length - 1; i >= 0; i--) {
      const a = list[i];
      const si = upperBound(a.depth);
      const anchor = statics[si] || null;
      const b = list[i + 1];
      const next = b && !b.sortWait && (!anchor || b.depth < anchor.d) ? b.g : anchor ? anchor.el : null;
      // moveNode: wojownik mijający drzewo nie zaczyna kroku od nowa. Gdy od poprzedniej klatki zmieniły mu się
      // klasy (poza, wejście, wyjście, wyróżnienie), przestawienie czeka jedną klatkę: moveBefore tuż po zmianie klas
      // gubi w Chrome przeliczenie stylu, a zwykłe wstawienie zaczyna od zera wszystkie animacje lalki (szarpnięcie
      // kroku, przy tłumie kilka razy na klatkę). Bez moveBefore — zwykłe wstawienie jak dawniej.
      const cls = a.g.getAttribute('class');
      a.sortWait = cls !== a.movedCls && !!layers.objects.moveBefore && a.g.isConnected;
      if (!a.sortWait) moveNode(layers.objects, a.g, next, cls !== a.movedCls);
      a.movedCls = cls;
    }
  }

  // Tabliczki miejsc w jednostkach mapy (środek, szerokość, wysokość): deska z nazwą, a gdy widać — krążek z liczbą
  // pracujących w prawym górnym rogu.
  function signBoxes() {
    const k = labelScale;
    const out = [];
    for (const g of signs.values()) {
      const w = g.signW || 100;
      const coin = g.querySelector('.coin')?.getAttribute('display') !== 'none';
      const [x0, x1, y0, y1] = [-w / 2, coin ? w / 2 + 11.5 : w / 2, coin ? -22.5 : -14, 15];
      out.push({ x: +g.dataset.x + ((x0 + x1) / 2) * k, y: +g.dataset.y + ((y0 + y1) / 2) * k, w: (x1 - x0) * k, h: (y1 - y0) * k, sign: true });
    }
    return out;
  }
  // Opisy nad wojownikami: przednie zostają na miejscu, tylne przesuwają się w górę, żeby się nie nakładały. Przy „Opisach”
  // widać też tabliczki miejsc: opis, który wszedłby tylko na tabliczkę, przesuwa się najpierw w bok (najwyżej o pół
  // swojej szerokości, więc dalej wisi nad postacią), a dopiero gdy to nie wystarcza — wyżej.
  function layoutTags() {
    const all = document.body.classList.contains('show-tags');
    const list = [...sprites.values()].filter((sp) => all || sp.id === selected).sort((a, b) => b.tagY - a.tagY);
    const placed = all ? signBoxes() : [];
    for (const sp of list) {
      const w = (sp.tagW || 60) * labelScale;
      const h = 16 * labelScale;
      const hits = (x, y) => placed.filter((p) => Math.abs(p.x - x) * 2 < p.w + w && Math.abs(p.y - y) * 2 < p.h + h);
      let x = sp.tagX;
      let y = sp.tagY;
      for (let n = 0; n < 6; n++) {
        y = sp.tagY - n * 17 * labelScale;
        const hit = hits(sp.tagX, y);
        if (!hit.length) break;
        if (!hit.every((p) => p.sign)) continue;
        const gap = 2 * labelScale;
        const dx = hit.flatMap((p) => [p.x - p.w / 2 - w / 2 - gap, p.x + p.w / 2 + w / 2 + gap].map((c) => c - sp.tagX))
          .filter((d) => Math.abs(d) <= w / 2).sort((a, b) => Math.abs(a) - Math.abs(b))
          .find((d) => !hits(sp.tagX + d, y).length);
        if (dx !== undefined) {
          x = sp.tagX + dx;
          break;
        }
      }
      placed.push({ x, y, w, h });
      // Bez zapisu, gdy opis stoi w miejscu: zapis transform co klatkę unieważnia styl i malowanie mapy.
      const at = `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${labelScale.toFixed(3)})`;
      if (at !== sp.tagAt) {
        sp.tagAt = at;
        sp.tag.setAttribute('transform', at);
      }
    }
  }

  // Pętla klatek idzie dalej mimo błędu: jedna postać z błędem nie zatrzymuje pozostałych ani animacji całej mapy.
  let lastT = performance.now();
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - lastT) / 1000);
    lastT = t;
    const now = Date.now();
    for (const sp of [...sprites.values()]) {
      try { step(sp, dt, now); } catch (e) { oops('ruch postaci', e); }
    }
    try {
      sortAgents();
      layoutTags();
    } catch (e) {
      oops('układ postaci i opisów', e);
    }
    liteFps(t);
  }

  // Warsztaty, w których ktoś pracuje, ożywają (dym, iskry, żar); łodzie w rejsie znikają z przystani.
  setInterval(() => {
    const count = {};
    let sailing = 0;
    for (const sp of sprites.values()) {
      if (sp.sailing && !sp.returning) sailing += 1;
      if (sp.loc && !sp.leaving && (sp.sailing || !sp.path.length || sp.carrying)) count[sp.loc] = (count[sp.loc] || 0) + 1;
    }
    for (const [key, groups] of locGroups) {
      const n = count[key] || 0;
      for (const g of groups) g.classList.toggle('active', n > 0 || key === 'camp');
      const coin = signs.get(key)?.querySelector('.coin');
      if (coin) {
        // display (nie visibility), bo widoczność dziecka nadpisałaby ukrycie całej tabliczki. Zapis tylko przy zmianie:
        // każdy zapis (także tej samej wartości) unieważnia styl tabliczki, a nowy tekst — kształtowanie i układ napisu.
        const disp = n ? 'inline' : 'none';
        if (coin.getAttribute('display') !== disp) coin.setAttribute('display', disp);
        const txt = coin.querySelector('text');
        if (txt.textContent !== String(n)) txt.textContent = n;
      }
    }
    document.querySelectorAll('.loc-boats .moored').forEach((m) => {
      const k = Number((/\bm(\d)\b/.exec(m.getAttribute('class')) || [0, 9])[1]);
      m.classList.toggle('away', k < sailing);
    });
  }, 400);

  // ---------- widok: przesuwanie, przybliżanie, płótno terenu, minimapa ----------
  const WORLD = (() => {
    const pts = [];
    for (const L of Object.values(LOCS)) {
      pts.push(iso(L.x0, L.y0, 200), iso(L.x0 + L.w, L.y0), iso(L.x0, L.y0 + L.d), iso(L.x0 + L.w, L.y0 + L.d));
      for (const [x, y] of L.sail || []) pts.push(iso(x, y));
    }
    for (const [x0, y0] of SLOTS) pts.push(iso(x0, y0, 160), iso(x0 + 8, y0), iso(x0, y0 + 8), iso(x0 + 8, y0 + 8));
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const m = 40;
    return { x: Math.min(...xs) - m, y: Math.min(...ys) - m, w: Math.max(...xs) - Math.min(...xs) + 2 * m, h: Math.max(...ys) - Math.min(...ys) + 2 * m };
  })();
  const view = { ...WORLD };
  const aspect = () => {
    const r = svgSize();
    return r.width && r.height ? r.width / r.height : 1.6;
  };
  function applyView() {
    svg.setAttribute('viewBox', `${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.w.toFixed(1)} ${view.h.toFixed(1)}`);
    const k = (svgSize().width || 1) / view.w;
    for (const t of [terrainImg, terrainImg?.far]) {
      if (t) t.canvas.style.transform = `translate(${((t.x - view.x) * k).toFixed(2)}px,${((t.y - view.y) * k).toFixed(2)}px) scale(${(k / t.scale).toFixed(5)})`;
    }
    // Napisy trzymają w miarę stały rozmiar na ekranie, niezależnie od przybliżenia. Wstęgi układamy znowu po zmianie
    // skali, a przy samym przesunięciu — gdy któraś jest przy krawędzi widoku (dosuwa się do środka ekranu).
    // Postacie przy oddaleniu rosną według stylu (krok 0,02; pozycje i skale przelicza następna klatka).
    if (typeof FIG.farScale === 'function') figBoost = Math.max(1, Math.round((Number(FIG.farScale(k)) || 1) * 50) / 50);
    const s = Math.min(1.1, Math.max(0.72, k)) / k;
    if (Math.abs(s - labelScale) / labelScale > 0.02) {
      labelScale = s;
      for (const g of signs.values()) placeLabel(g);
      layoutRibbonsMoving();
    } else if (ribbonsAtEdge()) layoutRibbonsMoving();
    drawMinimap();
    window.dispatchEvent(new CustomEvent('kis-view', { detail: { k, svg } })); // lalka Aten: oddalenie, poza ekranem, ostrość
  }
  // W ruchu widoku (kółko, przeciąganie, płynne przejście) każda wstęga trzyma wybrane miejsce i jedzie z mapą;
  // nowe miejsca i dosunięcie do krawędzi ekranu liczymy dopiero, gdy widok stanie (bez przeskoków w trakcie ruchu).
  let ribbonTimer = 0;
  function layoutRibbonsMoving() {
    layoutRibbons(true);
    clearTimeout(ribbonTimer);
    ribbonTimer = setTimeout(() => layoutRibbons(), 160);
  }
  function fitRect() {
    const ar = aspect();
    let w = WORLD.w;
    let h = WORLD.h;
    if (w / h > ar) h = w / ar;
    else w = h * ar;
    return clearOfChronicle({ x: WORLD.x + (WORLD.w - w) / 2, y: WORLD.y + (WORLD.h - h) / 2, w, h, fit: true });
  }
  // Kronika leży na dole mapy; na niskim oknie (np. 1366×768) wypadał pod nią obóz ze śpiącymi. Widok całej mapy omija
  // ją: najpierw podnosi świat w pustym pasie nad nim (bez zmiany skali), a gdy to za mało — lekko oddala (najwyżej
  // o 20%), aż stopy postaci na stanowiskach pracy (miejsca, plac, rejs, zajęte działki budów) staną co najmniej 10 px
  // nad kroniką. Gdy nic nie wypada pod kroniką, widok zostaje dokładnie ten sam.
  const chronicleEl = $('#chronicle');
  const PLACE_PTS = (() => {
    const pts = [];
    for (const L of Object.values(LOCS)) {
      for (const s of L.spots) pts.push([s.x, s.y], ...(s.loop || []));
      pts.push(...(L.sail || []));
    }
    for (const s of AGORA.spots) pts.push([s.x, s.y]);
    return pts.map(([x, y]) => iso(x, y));
  })();
  const SLOT_PTS = SLOTS.map((_, i) => {
    const pts = [];
    for (let s = 3; s <= 6; s++) for (const p of siteGeometry(i, s).spots) pts.push(iso(p.x, p.y));
    return pts;
  });
  const workPts = () => [...PLACE_PTS, ...SLOT_PTS.filter((_, i) => slotOwner[i] !== null).flat()];
  function clearOfChronicle(f) {
    const sr = svg.getBoundingClientRect();
    const pr = chronicleEl?.getBoundingClientRect();
    if (!pr || !sr.width || !pr.width || !pr.height) return f;
    const T = pr.top - sr.top - 10; // granica stóp (piksele od góry mapy)
    const left = pr.left - sr.left - 8;
    const right = pr.right - sr.left + 8;
    const top = WORLD.y + 40; // wierzch treści świata (bez marginesu): wyżej widoku nie przesuwamy
    const pts = workPts();
    let best = null;
    for (let s = 1; s >= 0.799; s -= 0.05) {
      const w = f.w / s;
      const h = f.h / s;
      const k = sr.width / w;
      const x = f.x + (f.w - w) / 2;
      const y = f.y + (f.h - h) / 2;
      let need = 0;
      for (const [px, py] of pts) {
        const sx = (px - x) * k;
        if (sx >= left && sx <= right) need = Math.max(need, py - y - T / k);
      }
      if (s === 1 && need <= 0) return f;
      const lift = Math.min(need, Math.max(0, top - y));
      best = { x, y: y + lift, w, h, fit: true };
      if (lift >= need) break;
    }
    return best;
  }
  // fitted: widok pokazuje całą mapę (po zmianie rozmiaru okna dopasowujemy go znowu do całości).
  let fitted = false;
  function fit() {
    const f = fitRect();
    for (const key of ['x', 'y', 'w', 'h']) view[key] = f[key];
    fitted = true;
    applyView();
  }
  // Płynne przejście widoku. Naraz trwa jedno i to ono rządzi widokiem: nowe przejście albo ruch użytkownika je
  // przerywa, a zmiana rozmiaru mapy w trakcie (panel boczny, okno) wchodzi do niego, zamiast przestawiać widok obok
  // (wtedy mapa pokazywała na klatkę widok końcowy i wracała). Przejście prowadzi środek i szerokość widoku, wysokość
  // idzie za proporcjami mapy; cel „cała mapa” liczymy w każdej klatce od nowa, więc trafia w nowy rozmiar.
  let tween = null;
  function stopTween() {
    if (tween) cancelAnimationFrame(tween.raf);
    tween = null;
  }
  // Krzywe przejścia: zwykła rusza od razu (odpowiedź na klik), łagodna rusza z miejsca (po przesunięciu panelu
  // mapa stoi — łagodny start nie szarpie widokiem).
  const EASE_OUT = (k) => 1 - (1 - k) ** 3;
  const EASE_SOFT = (k) => (1 - Math.cos(Math.PI * k)) / 2;
  function tweenView(to, ms = 650, ease = EASE_OUT) {
    stopTween();
    keepScale = null; // widok trzymany przy przesuwaniu panelu przejmuje przejście
    fitted = to.fit === true;
    const from = { cx: view.x + view.w / 2, cy: view.y + view.h / 2, w: view.w };
    const end = to.fit ? null : { cx: to.x + to.w / 2, cy: to.y + to.h / 2, w: to.w };
    const t0 = performance.now();
    const tw = { raf: 0 };
    // Widok w chwili t; zwraca, jaka część przejścia minęła (1 = koniec).
    tw.apply = (t) => {
      const k = REDUCED ? 1 : Math.min(1, Math.max(0, (t - t0) / ms));
      const e = ease(k);
      let goal = end;
      if (!goal) {
        const f = fitRect();
        goal = { cx: f.x + f.w / 2, cy: f.y + f.h / 2, w: f.w };
      }
      const cx = from.cx + (goal.cx - from.cx) * e;
      const cy = from.cy + (goal.cy - from.cy) * e;
      view.w = from.w + (goal.w - from.w) * e;
      view.h = view.w / aspect();
      view.x = cx - view.w / 2;
      view.y = cy - view.h / 2;
      applyView();
      return k;
    };
    const tick = (t) => {
      if (tween !== tw) return;
      if (tw.apply(t) < 1) tw.raf = requestAnimationFrame(tick);
      else tween = null;
    };
    tween = tw;
    tw.raf = requestAnimationFrame(tick);
  }
  // Najbliżej: 4 piksele ekranu na jednostkę mapy, żeby dało się podejść do flagi i odczytać model. Teren jest płótnem
  // 1 px na jednostkę, więc tak blisko robi się miękki, a postacie i napisy (SVG) zostają ostre.
  // Granica liczona w pikselach ekranu, więc na każdym monitorze ta sama ostrość. Na wąskim ekranie (telefon)
  // widok nie schodzi poniżej 225 jednostek (ok. 7 pól), żeby zostało coś z otoczenia; 900 px mapy ma już pełne 4×.
  const MAX_ZOOM = 4;
  const MIN_VIEW_W = 225;
  const minViewW = () => {
    const px = svgSize().width || 1;
    return Math.max(px / MAX_ZOOM, Math.min(MIN_VIEW_W, px));
  };
  const LAND_MARGIN = 3; // o ile pól środek przybliżonego widoku może wyjść poza ląd
  function clampView() {
    const f = fitRect();
    view.w = Math.min(Math.max(view.w, minViewW()), f.w * 1.3);
    view.h = view.w / aspect();
    let cx = Math.min(Math.max(view.x + view.w / 2, WORLD.x), WORLD.x + WORLD.w);
    let cy = Math.min(Math.max(view.y + view.h / 2, WORLD.y), WORLD.y + WORLD.h);
    // Przybliżony widok trzyma środek nad lądem (romb mapy z małym zapasem), a nie w pustych górnych rogach
    // prostokąta świata, gdzie cały ekran wypełniłyby dalekie góry w niskiej rozdzielczości.
    // Między 3/4 a całym widokiem mapy granica płynnie przechodzi w prostokąt świata (bez skoku przy przybliżaniu).
    const t = Math.min(1, Math.max(0, (view.w / f.w - 0.75) / 0.25));
    if (t < 1) {
      const u = cx / 32; // gx − gy
      const v = cy / 16; // gx + gy
      const lim = (g) => Math.min(N + LAND_MARGIN, Math.max(-LAND_MARGIN, g));
      const [lx, ly] = iso(lim((v + u) / 2), lim((v - u) / 2));
      cx = lx + (cx - lx) * t;
      cy = ly + (cy - ly) * t;
    }
    view.x = cx - view.w / 2;
    view.y = cy - view.h / 2;
  }
  function centerOn(x, y, w = view.w) {
    const h = w / aspect();
    return { x: x - w / 2, y: y - h / 2, w, h };
  }
  // Przy zwijaniu i rozwijaniu panelu: ta sama skala i ten sam brzeg mapy po drugiej stronie niż panel — lewy górny róg
  // przy panelu Budowy (prawym), prawy brzeg przy panelu Tematy (lewym); mapa nie skacze, tylko odsłania albo chowa teren
  // od strony panelu. r — prawy brzeg widoku, edge — który panel się przesuwa; fit — czy przed przesunięciem widać było
  // całą mapę.
  let keepScale = null;
  // Ruch użytkownika (kółko, przeciąganie, minimapa) przerywa przejście; w trakcie przesuwania panelu nowy widok
  // staje się tym trzymanym (bez skoku z powrotem), a na końcu panel nie wraca już do całej mapy.
  function userView() {
    stopTween();
    fitted = false;
    if (keepScale) Object.assign(keepScale, { k: (svgSize().width || 1) / view.w, x: view.x, y: view.y, r: view.x + view.w, fit: false });
  }
  new ResizeObserver(() => {
    // Trwające przejście rządzi widokiem: nowy rozmiar wchodzi do niego od razu, w tej samej klatce.
    if (tween) {
      if (tween.apply(performance.now()) >= 1) stopTween();
      return;
    }
    if (keepScale) {
      const r = svg.getBoundingClientRect();
      view.w = (r.width || 1) / keepScale.k;
      view.h = view.w / aspect();
      view.x = keepScale.edge === 'left' ? keepScale.r - view.w : keepScale.x;
      view.y = keepScale.y;
      applyView();
      return;
    }
    if (fitted) {
      fit();
      return;
    }
    const cx = view.x + view.w / 2;
    const cy = view.y + view.h / 2;
    // Szersze okno przy największym przybliżeniu nie może przekroczyć granicy ostrości (środek zostaje).
    const narrow = view.w < minViewW();
    if (narrow) view.w = minViewW();
    view.h = view.w / aspect();
    view.x = cx - view.w / 2;
    view.y = cy - view.h / 2;
    if (narrow) clampView();
    applyView();
  }).observe(svg);
  // Kronika zmienia wysokość (pierwsze wpisy, zwinięcie, rozwinięcie) albo działka pod nią dostaje budowę: widok całej
  // mapy płynnie omija ją od nowa (clearOfChronicle) — tylko gdy coś się zmienia.
  function refit() {
    if (!fitted || tween || keepScale) return;
    const f = fitRect();
    if (Math.abs(f.y - view.y) > 0.5 || Math.abs(f.w - view.w) > 0.5) tweenView(f, 420, EASE_SOFT);
  }
  new ResizeObserver(refit).observe(chronicleEl);

  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = svg.getBoundingClientRect();
    const mx = (e.clientX - r.left) / r.width;
    const my = (e.clientY - r.top) / r.height;
    stopTween();
    const px = view.x + mx * view.w;
    const py = view.y + my * view.h;
    view.w *= Math.exp(e.deltaY * 0.0015);
    clampView();
    view.x = px - mx * view.w;
    view.y = py - my * view.h;
    clampView();
    userView();
    applyView();
  }, { passive: false });

  let drag = null;
  svg.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false, id: e.pointerId };
  });
  svg.addEventListener('pointermove', (e) => {
    if (drag && e.pointerId === drag.id) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 4) {
        drag.moved = true;
        // Przeciąganie w trakcie przejścia: ruszamy od widoku z tej chwili, nie od tego sprzed przejścia.
        if (tween) {
          stopTween();
          const s = view.w / svgSize().width;
          drag.vx = view.x + dx * s;
          drag.vy = view.y + dy * s;
        }
        svg.setPointerCapture(e.pointerId);
        svg.classList.add('dragging');
        hideTip(true);
      }
      if (drag.moved) {
        const s = view.w / svgSize().width;
        view.x = drag.vx - dx * s;
        view.y = drag.vy - dy * s;
        clampView();
        userView();
        applyView();
        return;
      }
    }
    hover(e);
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const wasDrag = drag.moved;
    drag = null;
    svg.classList.remove('dragging');
    if (!wasDrag) {
      // Na ekranie dotykowym nie ma najechania: dotknięcie też pokazuje szczegóły.
      if (e.pointerType !== 'mouse') hover(e);
      click(e);
    }
  };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', () => { drag = null; svg.classList.remove('dragging'); });
  // Puszczenie przycisku poza mapą (nad kroniką, minimapą) też kończy przeciąganie.
  const clearDrag = (e) => {
    if (drag && e.pointerId === drag.id) {
      drag = null;
      svg.classList.remove('dragging');
    }
  };
  window.addEventListener('pointerup', clearDrag);
  window.addEventListener('pointercancel', clearDrag);
  svg.addEventListener('pointerleave', (e) => { if (!drag && e.pointerType === 'mouse') hideTip(); });
  svg.addEventListener('dblclick', (e) => { e.preventDefault(); tweenView(fitRect()); });

  // Minimapa: miniatura terenu, budowy, agenci i prostokąt widoku; klik przenosi widok.
  const mini = $('#minimap');
  const miniCtx = mini.getContext('2d');
  let miniBase = null;
  const miniMap = () => {
    const w = mini.width;
    const h = mini.height;
    const s = Math.min(w / WORLD.w, h / WORLD.h);
    return { s, ox: (w - WORLD.w * s) / 2 - WORLD.x * s, oy: (h - WORLD.h * s) / 2 - WORLD.y * s };
  };
  function buildMiniBase() {
    const c = document.createElement('canvas');
    c.width = mini.width;
    c.height = mini.height;
    const g = c.getContext('2d');
    const m = miniMap();
    g.fillStyle = LOOK.minimap.bg;
    g.fillRect(0, 0, c.width, c.height);
    for (const t of [terrainImg.far, terrainImg]) {
      if (t) g.drawImage(t.canvas, m.ox + t.x * m.s, m.oy + t.y * m.s, (t.canvas.width / t.scale) * m.s, (t.canvas.height / t.scale) * m.s);
    }
    g.fillStyle = LOOK.minimap.place;
    for (const L of Object.values(LOCS)) {
      const [x, y] = iso(L.center[0], L.center[1]);
      g.fillRect(m.ox + x * m.s - 2.5, m.oy + y * m.s - 2.5, 5, 5);
    }
    miniBase = c;
  }
  function drawMinimap() {
    // Karta w tle: minimapy nie widać, a rysunek na płótnie to praca procesu GPU; po powrocie rysuje się w ≤ 0,3 s.
    if (!miniBase || document.hidden) return;
    const m = miniMap();
    miniCtx.drawImage(miniBase, 0, 0);
    for (const site of sites.values()) {
      const [x, y] = iso(site.loc.cx, site.loc.cy);
      miniCtx.fillStyle = site.color;
      miniCtx.fillRect(m.ox + x * m.s - 4, m.oy + y * m.s - 4, 8, 8);
      miniCtx.strokeStyle = LOOK.minimap.siteStroke;
      miniCtx.strokeRect(m.ox + x * m.s - 4, m.oy + y * m.s - 4, 8, 8);
    }
    for (const sp of sprites.values()) {
      const [x, y] = iso(sp.x, sp.y);
      miniCtx.fillStyle = sp.color || '#fff';
      miniCtx.beginPath();
      miniCtx.arc(m.ox + x * m.s, m.oy + y * m.s, sp.hero ? 2.6 : 1.8, 0, Math.PI * 2);
      miniCtx.fill();
    }
    miniCtx.strokeStyle = LOOK.minimap.view;
    miniCtx.lineWidth = 1.5;
    miniCtx.strokeRect(m.ox + view.x * m.s, m.oy + view.y * m.s, view.w * m.s, view.h * m.s);
  }
  setInterval(drawMinimap, 300);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) drawMinimap(); });
  const miniJump = (e) => {
    const r = mini.getBoundingClientRect();
    const m = miniMap();
    const x = ((e.clientX - r.left) * (mini.width / r.width) - m.ox) / m.s;
    const y = ((e.clientY - r.top) * (mini.height / r.height) - m.oy) / m.s;
    stopTween();
    Object.assign(view, centerOn(x, y));
    clampView();
    userView();
    applyView();
  };
  let miniDrag = false;
  mini.addEventListener('pointerdown', (e) => { miniDrag = true; mini.setPointerCapture(e.pointerId); miniJump(e); });
  mini.addEventListener('pointermove', (e) => { if (miniDrag) miniJump(e); });
  mini.addEventListener('pointerup', () => { miniDrag = false; });

  // ---------- podpowiedzi ----------
  let tipTarget = null;
  let tipPos = { x: 0, y: 0 };
  // Czy wypieczony obraz jest w tym punkcie ekranu nieprzezroczysty (maska z wypieku; bez maski — tak).
  function opaqueAt(img, x, y) {
    const m = img.mask;
    const ctm = m && svg.getScreenCTM();
    if (!ctm) return true;
    const p = new DOMPoint(x, y).matrixTransform(ctm.inverse());
    const i = Math.floor((p.x - m.x) / m.sx);
    const j = Math.floor((p.y - m.y) / m.sy);
    if (i < 0 || j < 0 || i >= m.mw || j >= m.mh) return false;
    const k = j * m.mw + i;
    return (m.data[k >> 3] & (1 << (k & 7))) !== 0;
  }
  // Co jest pod kursorem. Wypieczony obraz łapie wskaźnik w całym prostokącie, więc w jego przezroczystym
  // miejscu szukamy głębiej — np. wojownika widocznego między kolumnami albo za narożnikiem budowy.
  function pick(e) {
    let t = e.target;
    if (t?.tagName === 'image' && t.mask && !opaqueAt(t, e.clientX, e.clientY)) {
      t = null;
      for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
        if (el === svg || !svg.contains(el)) break;
        if (el.tagName === 'g') continue; // grupa nie ma własnego kształtu, liczą się jej dzieci
        if (el.tagName === 'image' && el.mask && !opaqueAt(el, e.clientX, e.clientY)) continue;
        t = el;
        break;
      }
    }
    return t?.closest?.('[data-kind]') || null;
  }
  function hover(e) {
    const t = pick(e);
    for (const [key, g] of signs) g.classList.toggle('show', t?.dataset.kind === 'loc' && t.dataset.id === key);
    if (!t) {
      hideTip();
      return;
    }
    tipTarget = { kind: t.dataset.kind, id: t.dataset.id };
    tipPos = { x: e.clientX, y: e.clientY };
    renderTip();
  }
  // Dymek z przyciskiem („VS Code”) zostaje po zjechaniu z agenta jeszcze chwilę, żeby dało się do niego dojechać
  // wskaźnikiem; zostaje też, dopóki wskaźnik jest nad nim. Dymek bez przycisku znika od razu, jak dotąd.
  const TIP_LINGER = 900;
  let tipTimer = 0;
  let tipOver = false;
  const clearTipTimer = () => { clearTimeout(tipTimer); tipTimer = 0; };
  function hideTip(now = false) {
    clearTipTimer();
    if (!now && !tip.hidden && tip.classList.contains('live') && tipTarget) {
      tipTimer = setTimeout(() => hideTip(true), TIP_LINGER);
      return;
    }
    tipTarget = null;
    tipOver = false;
    tip.hidden = true;
    tip.classList.remove('live');
    for (const sp of sprites.values()) sp.g.classList.remove('hover');
  }
  tip.addEventListener('pointerenter', () => { if (tip.classList.contains('live')) { tipOver = true; clearTipTimer(); } });
  tip.addEventListener('pointerleave', () => { if (tipOver) { tipOver = false; hideTip(true); } });
  tip.addEventListener('click', (e) => {
    const b = e.target.closest('.tip-code');
    if (b) openInCode(b.dataset.id, b);
  });
  // Podpowiedź nie łapie wskaźnika, więc nie da się jej przewinąć: musi zmieścić się w mapie. Gdy jest za wysoka,
  // rysujemy ją ciaśniej, stopień po stopniu (lvl 0–3: krótsze listy, bez wskazówek, bez ostatnich ruchów, w końcu
  // bez listy drużyny i rozkazu). Ostatnia zapora to max-height w style.css.
  const TIP_LEVELS = 4;
  function tipHtml(t, lvl) {
    return t.kind === 'agent' ? agentTip(t.id) : t.kind === 'site' ? siteTip(t.id, lvl) : locTip(t.id, lvl);
  }
  let tipHtmlNow = '';
  function renderTip() {
    if (!tipTarget || tipOver) return; // nad dymkiem z przyciskiem nic się nie przebudowuje (klik nie ginie)
    clearTipTimer();
    const wr = wrap.getBoundingClientRect();
    let html = '';
    for (let lvl = 0; lvl < TIP_LEVELS; lvl++) {
      const next = tipHtml(tipTarget, lvl);
      if (lvl && next === html) continue; // ten stopień niczego nie skraca
      html = next;
      if (!html) break;
      if (html !== tipHtmlNow) {
        tip.innerHTML = html;
        tipHtmlNow = html;
      }
      tip.hidden = false;
      // scrollHeight: pełna wysokość treści (offsetHeight ucina max-height).
      if (tip.scrollHeight <= wr.height - 16) break;
    }
    if (!html) {
      hideTip();
      return;
    }
    tip.classList.toggle('live', !!tip.querySelector('.tip-code'));
    for (const sp of sprites.values()) sp.g.classList.toggle('hover', tipTarget.kind === 'agent' && sp.id === tipTarget.id);
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    // Otwarty plan zasłania prawą część mapy: podpowiedź mieści się na lewo od niego.
    const dr = planBox.hidden ? null : planBox.getBoundingClientRect();
    const room = dr && dr.left - wr.left > 240 && dr.left < wr.right ? dr.left - wr.left : wr.width;
    let x = tipPos.x - wr.left + 18;
    let y = tipPos.y - wr.top + 18;
    if (x + tw > room - 8) x = tipPos.x - wr.left - tw - 18;
    x = Math.min(x, room - tw - 8);
    if (y + th > wr.height - 8) y = Math.max(8, wr.height - th - 8);
    tip.style.left = `${Math.max(8, x)}px`;
    tip.style.top = `${y}px`;
  }

  const teamOfSite = (id) => [...byId.values()].filter((a) => a.kind !== 'session' && a.parentId === id);
  const swatch = (c) => `<i class="sw" style="background:${esc(c)}"></i>`;
  function placeName(key) {
    if (LOCS[key]) return LOCS[key].name;
    if (key?.startsWith('site:')) return WORDS.placeSite;
    return WORDS.placeAgora;
  }
  const whereText = (a) => {
    const sp = sprites.get(a.id);
    if (!sp) return '';
    if (sp.sailing) return ACT_TEXT.sail;
    if (sp.loc === 'agora' && !sp.path.length) return WORDS.atAgora;
    if (sp.path.length && !sp.carrying) return `${WORDS.goingTo}${placeName(sp.wantLoc)}`;
    return ACT_TEXT[sp.spotAct] || '';
  };

  // Pełna nazwa modelu i status postaci.
  function modelLine(a) {
    const m = modelOf(a);
    const ef = effortOf(a);
    return `<p class="meta">model: ${m.id ? `<b>${esc(m.label)}</b> (${esc(m.id)})` : 'nieznany'} · status: ${esc(WORDS.tiers[m.tier])}${ef ? ` · effort: <b>${esc(ef)}</b>` : ''}</p>`;
  }

  function agentTip(id) {
    const a = byId.get(id);
    if (!a) return '';
    const sp = sprites.get(id);
    const hero = a.kind === 'session';
    const team = hero ? a : byId.get(a.parentId);
    const role = hero ? WORDS.heroRole : a.kind === 'workflow' ? WORDS.helperRoleWorkflow : WORDS.helperRole;
    const vT = vendorTag(a.vendor);
    const pv = hero ? planView(a) : null;
    return `<h3>${swatch(sp?.color || '#888')}${esc(sp?.name || nameFor(a))} <span class="v-tag v-${esc(String(a.vendor || 'claude').toLowerCase())}">${esc(vT)}</span></h3>
      <div class="sub">${role}: „${esc(team?.title || '')}”</div>
      <p class="now"><span class="v-tag-mini">[${esc(modelOf(a).label)}]</span> <b>${esc(whereText(a))}</b><br>${esc(a.bubble)}</p>
      ${modelLine(a)}
      ${!hero ? `<p class="meta"><span class="v-tag v-${esc(String(a.vendor || 'claude').toLowerCase())}">${esc(vT)}</span> · ${esc([a.agentType, a.phase && `faza: ${a.phase}`, a.workflow && `workflow: ${a.workflow}`].filter(Boolean).join(' · '))}<br>zadanie: ${esc(a.title)}</p>` : `<p class="meta"><span class="v-tag v-${esc(String(a.vendor || 'claude').toLowerCase())}">${esc(vT)}</span> · ${esc(a.product.name)}${a.feature ? ` · gałąź ${esc(a.feature)}` : ''} · sesja ${esc(a.name)}</p>`}
      ${pv ? `<p class="meta">${esc(planLine(pv))}</p>` : ''}
      ${hero ? spendLine(a) : ''}
      ${(() => { const s = team && sourceOf(team); return s ? `<p class="meta src-line"><span class="src-chip src-${s.cls}">${esc(s.label)}</span> ${esc(s.how)}</p>` : ''; })()}
      <p class="meta">ostatni ruch ${ago(a.lastTs)}</p>
      ${codeButtonHtml(team)}`;
  }
  // „VS Code” w dymku: dla sesji z VS Code (agent pomocniczy prowadzi do sesji, której służy), tylko na żywo.
  function codeButtonHtml(session) {
    if (!session || session.app !== 'claude-vscode' || dataMode !== 'live') return '';
    return `<p class="tip-act"><button type="button" class="plan-btn tip-code${session.status === 'waiting' ? ' alarm' : ''}" data-id="${esc(session.id)}" aria-label="${esc(`Otwórz w VS Code: ${session.title}`)}">VS Code</button></p>`;
  }

  // Lista w podpowiedzi: najwyżej max wierszy, reszta jako „i N innych” (zamiast dopisku o jednym — ten jeden wiersz).
  function capList(items, max, row) {
    const n = items.length > max + 1 ? max : items.length;
    return `<ul class="team">${items.slice(0, n).map(row).join('')}${n < items.length ? `<li class="more">i ${items.length - n} innych</li>` : ''}</ul>`;
  }

  // lvl: stopień ścieśnienia (renderTip) — 0 zwykła, 1 drużyna do trzech wierszy i bez wskazówki, 2 bez ostatnich
  // ruchów i ostatniego słowa, 3 drużyna i rozkaz tylko jednym wierszem.
  function siteTip(id, lvl = 0) {
    const a = byId.get(id);
    const site = sites.get(id);
    if (!a || !site) return '';
    const hero = sprites.get(id);
    const team = teamOfSite(id);
    const pv = planView(a);
    const flows = flowsOf(a);
    // Blok planu zajmuje miejsce: krótszy rozkaz, drużyna do trzech wierszy i dwa ostatnie ruchy zamiast pięciu.
    const tight = !!pv || flows.length > 0;
    const recent = lvl >= 2 ? [] : a.actions.slice(tight || lvl ? -2 : -5).reverse();
    const sname = structName(site.type);
    const pct = Math.round(site.p * 100);
    const teamRow = (s) => `<li><span class="v-tag-mini">[${esc(modelOf(s).label)}]</span> <b>${esc(nameFor(s))}</b> <i>${esc(clip(s.name, 28))}</i> — ${esc(clip(s.bubble, 46))}</li>`;
    const teamHtml = !team.length ? ''
      : lvl >= 3 ? `<p class="meta">${esc(WORDS.squad)}: ${team.length} ${plural(team.length, WORDS.helper)}</p>`
        : capList(team, tight || lvl ? 3 : 12, teamRow);
    return `<h3>${swatch(site.color)}${esc(a.title)}</h3>
      <div class="sub">${esc(sname)}: ${esc(TASK_TEXT[a.task?.id] || 'zadanie')} · produkt ${esc(a.product.name)}${a.feature ? ` · gałąź ${esc(a.feature)}` : ''} · <span class="v-tag v-${esc(String(a.vendor || 'claude').toLowerCase())}">${esc(vendorTag(a.vendor))}</span></div>
      ${a.status === 'waiting' ? `<p class="alarm">${esc(WORDS.alarm)}</p>` : ''}
      ${a.prompt ? `<p class="order"><span>${esc(WORDS.orderLabel)}</span>„${esc(clip(a.prompt, lvl >= 3 ? 60 : tight || lvl ? 110 : 260))}”</p>` : ''}
      ${a.lastWord && lvl < 2 ? `<p class="meta">ostatnio: „${esc(a.lastWord)}”</p>` : ''}
      <p class="now"><span class="v-tag-mini">[${esc(modelOf(a).label)}]</span> <b>${esc(hero?.name || nameFor(a))}</b> ${esc(whereText(a))}<br>${esc(a.bubble)}</p>
      ${teamHtml}
      ${tight ? planTipHtml(pv, flows, lvl) : ''}
      ${pv?.steps.length ? '' : `<div class="bar"><i style="width:${pct}%"></i></div>`}
      ${spendLine(a)}
      <p class="meta">Postęp budowy ${pct}%${PROGRESS_FROM[site.pFrom] || ''} · budowla ${site.size}×${site.size} · ${a.toolUses || 0} ${plural(a.toolUses || 0, ['akcja', 'akcje', 'akcji'])} ${esc(WORDS.leaderOf)}${a.teamToolUses ? `, ${a.teamToolUses} ${esc(WORDS.squadOf)}` : ''}</p>
      ${recent.length ? `<ol class="recent">${recent.map((x) => `<li><time>${clock(x.ts)}</time> <span class="v-tag-mini">[${esc(modelOf(a).label)}]</span> ${esc(clip(x.label, 54))}</li>`).join('')}</ol>` : ''}
      ${codeButtonHtml(a)}`;
  }

  function locTip(key, lvl = 0) {
    const L = LOCS[key];
    if (!L) return '';
    const here = [...sprites.values()].filter((sp) => sp.loc === key && !sp.leaving);
    const row = (sp) => `<li>${swatch(sp.color)}<span class="v-tag-mini">[${esc(modelOf(sp.data).label)}]</span> <b>${esc(sp.name)}</b> — ${esc(clip(sp.data.bubble, 50))}</li>`;
    return `<h3>${esc(L.name)}</h3><div class="sub">${esc(L.sub)}</div>
      ${!here.length ? '<p class="meta">Nikogo tu teraz nie ma.</p>'
        : lvl >= 3 ? `<p class="meta">${here.length} ${esc(plural(here.length, WORDS.worker))}</p>`
          : capList(here, [12, 8, 5][lvl], row)}`;
  }

  // ---------- kliknięcia: wybór agenta, skupienie na budowie ----------
  function click(e) {
    const t = pick(e);
    if (t?.dataset.kind === 'agent') {
      selected = selected === t.dataset.id ? null : t.dataset.id;
      applySelection();
      return;
    }
    if (t?.dataset.kind === 'site') {
      focusSite(t.dataset.id);
      return;
    }
    if (selected || focus) {
      selected = null;
      focus = null;
      applySelection();
      applyFocus();
    }
  }
  function applySelection() {
    for (const sp of sprites.values()) {
      sp.g.classList.toggle('sel', sp.id === selected);
      sp.tag.classList.toggle('on', sp.id === selected);
    }
  }
  // keep: budowa, która już jest w skupieniu, zostaje w nim („pokaż na mapie” z panelu Tematy), zamiast z niego wyjść.
  function focusSite(id, keep = false) {
    id = String(id);
    const turningOff = focus === id && !keep;
    focus = turningOff ? null : id;
    applyFocus();
    if (turningOff) {
      if (selected === id) {
        selected = null;
        applySelection();
      }
      return false;
    }
    selected = id;
    applySelection();
    const sp = sprites.get(id);
    const site = sites.get(id);
    let cx, cy;
    if (sp && !sp.leaving) {
      [cx, cy] = iso(sp.x, sp.y, 20);
    } else if (site) {
      [cx, cy] = iso(site.loc.cx, site.loc.cy, 40);
    }
    if (cx != null && cy != null) {
      tweenView(centerOn(cx, cy, Math.min(fitRect().w, 950)));
      return true;
    }
    return false;
  }
  function applyFocus() {
    for (const sp of sprites.values()) sp.g.classList.toggle('dim', !!focus && teamOf(sp.data) !== focus);
    for (const site of sites.values()) {
      for (const el of [site.item.el, site.front.el, site.ribbon]) el.classList.toggle('dim', !!focus && site.id !== focus);
      site.shadow.setAttribute('opacity', focus && site.id !== focus ? 0.3 : 1);
    }
    document.querySelectorAll('.site-row').forEach((r) => r.classList.toggle('on', r.dataset.id === focus));
  }

  // Skąd jest sesja (pole app z kolektora: entrypoint Claude Code albo nazwa innego agenta) i jak ją obsługujemy.
  // Znaczek w Budowach ma „?” z tym wyjaśnieniem, dymek na mapie pokazuje je jedną linijką.
  const SOURCES = {
    'claude-vscode': { cls: 'vsc', label: 'VS Code', head: 'Rozszerzenie Claude Code w VS Code.', how: 'Status (pracuje, czeka, drzemie) przychodzi wprost od Claude Code, więc jest dokładny. Przycisk „VS Code” przełącza na okno tej sesji.' },
    'claude-desktop': { cls: 'dsk', label: 'Desktop', head: 'Code w aplikacji Claude.', how: 'Aplikacja trzyma sesję w tle także po zamknięciu okna rozmowy i nie zawsze podaje status. Wtedy zgadujemy go z ostatnich zapisów, a po 15 min ciszy sesja jest uśpiona i wyszarzona. Do okna aplikacji nie przełączymy.' },
    cli: { cls: 'trm', label: 'Terminal', head: 'Komenda claude w terminalu.', how: 'Sesja znika z mapy od razu po /exit albo po zamknięciu terminala. Do okna terminala nie przełączymy; wrócisz do niej przez claude --resume.' },
  };
  const OTHER_SOURCE = { cls: 'oth', head: 'Inny agent.', how: 'Czytamy jego pliki z dysku. Mniej szczegółów niż w Claude Code: bez planów i części statusów. Tylko podgląd.' };
  function sourceOf(a) {
    if (a.vendor && a.vendor !== 'claude') return { ...OTHER_SOURCE, label: a.app || vendorTag(a.vendor) };
    return SOURCES[a.app] || (a.app ? { cls: 'oth', label: a.app, head: 'Sesja Claude Code.', how: 'Status czytamy z pliku sesji Claude Code.' } : null);
  }
  function sourceChip(a) {
    const s = sourceOf(a);
    if (!s) return '';
    const tip = `${s.head} ${s.how}${a.statusKnown === false ? ' Ta sesja nie podaje statusu: ten na mapie jest wyliczony z ostatnich zapisów.' : ''}`;
    return `<span class="src-chip src-${s.cls}" data-tip="${esc(tip)}" aria-label="${esc(`${s.label}: ${tip}`)}">${esc(s.label)}<i class="src-q" aria-hidden="true">?</i></span>`;
  }
  const quietText = (a) => {
    const min = a.lastTs ? Math.round((Date.now() - a.lastTs) / 60_000) : null;
    if (min == null) return 'uśpiona';
    return `uśpiona · ${min < 120 ? `${min} min` : `${Math.round(min / 60)} h`} ciszy`;
  };

  // ---------- panele ----------
  // Ikony statystyk (THEME.ui.icons: sesje, przy pracy, czekają na decyzję, czekają na wiadomość, pomocnicy).
  // Trzy liczniki w górnym pasku mają wspólne znaki we wszystkich stylach (wybór z płótna „Znaki stanów”):
  // pracuje — młot i kowadło, czeka na decyzję — klepsydra, drzemie — żar ogniska. Jeden kolor (currentColor, CSS .stat > svg).
  const STAT_SVG = (inner) => `<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
  const STAT_F = 'fill="currentColor" fill-opacity=".28"';
  const STAT_DOT = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
  const ICONS = {
    ...UI.icons,
    busy: STAT_SVG(`<path d="M5 18h16c3 0 5.5-1.5 7-3-.6 3.6-3 5.5-6.5 5.5H19l1 4h4v3H9.5v-3h4l1-4H9c-2.4 0-4-1.1-4-2.5Z" ${STAT_F}/><path d="M7.5 13.5l8-8"/><path d="M13 3l5.5 5.5 2-2L15 1" ${STAT_F}/>${STAT_DOT(22, 11.5, 0.9)}${STAT_DOT(24.6, 9.3, 0.7)}${STAT_DOT(20.5, 8.8, 0.6)}`),
    waiting: STAT_SVG(`<path d="M8 4h16M8 28h16" stroke-width="2"/><path d="M10 4.6c0 6 6 7.4 6 11.4S10 21.4 10 27.4M22 4.6c0 6-6 7.4-6 11.4s6 5.4 6 11.4"/><path d="M12.4 9h7.2c-.8 2-2.4 3.4-3.6 4.4-1.2-1-2.8-2.4-3.6-4.4ZM11.4 27c.4-2.4 2.4-4 4.6-4.4 2.2.4 4.2 2 4.6 4.4Z" ${STAT_F}/><path d="M16 16v5" stroke-width=".9" stroke-dasharray="1 1.2"/>`),
    idle: STAT_SVG(`<path d="M6 27L26 22M6 22L26 27" stroke-width="2.6"/><path d="M12.5 21.5c0-1.6 1.2-2.4 2-3.2.6 1 1.6 1.4 2.6.2.8 1.2 2.2 1.6 2.4 3" ${STAT_F}/>${STAT_DOT(14, 20.3, 0.8)}${STAT_DOT(18.3, 20.6, 0.7)}<path d="M16 16c-2-2.5 2-4 0-6.5c-1.6-2 1-3.2 0-5" stroke-width="1.2" opacity=".75"/>`),
  };
  function renderStats(agents) {
    const sessions = agents.filter((a) => a.kind === 'session');
    const subs = agents.length - sessions.length;
    const busy = agents.filter((a) => a.status === 'busy').length;
    const waiting = sessions.filter((a) => a.status === 'waiting').length;
    const idle = sessions.filter((a) => a.status === 'idle' && !a.dormant).length;
    const st = WORDS.stats;
    const stat = (icon, n, label, cls = '', title = '') => `<div class="stat ${cls}" title="${esc(title)}">${ICONS[icon] || ''}<b>${n}</b><span>${esc(label)}</span></div>`;
    // Trzy liczniki: najpierw to, co czeka na Ciebie. Liczba sesji i pomocników jest w dymku „przy pracy”
    // (widać ich też na mapie i w Budowach). Licznik z zerem gaśnie, żeby nie konkurował z tymi, które coś znaczą.
    const crew = `${sessions.length} ${plural(sessions.length, WORDS.hero)} · ${subs} ${plural(subs, WORDS.helper)}`;
    $('#stats').innerHTML = [
      stat('waiting', waiting, st.waiting, waiting ? 'alarm' : 'zero', st.waitingTitle),
      stat('busy', busy, st.busy, busy ? '' : 'zero', `${st.busyTitle || ''} (${crew})`),
      stat('idle', idle, st.idle, idle ? '' : 'zero', st.idleTitle),
    ].join('');
  }

  // Znak drużyny w wierszu panelu (THEME.ui.shield; antyk: tarcza z lambdą).
  const shieldSvg = (c) => UI.shield(esc(c)) || '';

  // Flaga projektu w panelu: płat w kolorze drużyny z nazwą modelu głównego agenta (rodzina nad wersją), pod nią pięć
  // kresek poziomu effort (low … max) i liczba osób przy zadaniu (sesja i jej pomocnicy).
  const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
  // Skala „żaru”: od bladego żółtego (low) przez bursztyn i pomarańcz do czerwieni (max). Ta sama w flagach postaci (ateny/rig/flag.js).
  const EFFORT_HEAT = ['#e9dc9c', '#e8b84a', '#e08a35', '#cf4f2b', '#a3201b'];
  const EFFORT_LABEL = { low: 'niski', medium: 'średni', high: 'wysoki', xhigh: 'bardzo wysoki', max: 'maksymalny' };
  function panelFlag(a, helpers) {
    const color = teamColor(a.id);
    const ink = UI.inkOn?.(color) || '#f6ead0';
    const [fam, ...rest] = String(modelOf(a).label || '').split(' ');
    const ver = rest.join(' ');
    const fit = (t) => (t.length > 6 ? ` textLength="35" lengthAdjust="spacingAndGlyphs"` : '');
    const lvl = EFFORTS.indexOf(a.effort);
    const pips = lvl < 0 ? '' : EFFORTS.map((_, i) => `<i${i <= lvl ? ` class="on" style="--c:${EFFORT_HEAT[i]}"` : ''}></i>`).join('');
    const total = helpers + 1;
    const who = `${nameFor(a)}${helpers ? ` i ${helpers} ${plural(helpers, WORDS.helper)}` : ''}`;
    const title = `${a.model ? modelOf(a).label : vendorTag(a.vendor)}${lvl < 0 ? '' : `, effort: ${a.effort} (${EFFORT_LABEL[a.effort]})`} · ${total} ${plural(total, ['osoba', 'osoby', 'osób'])} (${who})`;
    // Stan pracy widać po znaku: pracuje — flaga powiewa; czeka na decyzję — zamiast flagi gong w kolorze drużyny,
    // w który uderza pałka; drzemie (albo uśpiona) — flaga zwisa w ciszy, nad nią „zzz”. Sesja skończyła turę,
    // ale w tle pracują jej pomocnicy — flaga powiewa słabo i wolno (opuszczona sugerowałaby, że nikt nie pracuje).
    const resting = a.dormant || a.status === 'idle';
    const st = resting ? (helpers ? 'low' : 'down') : a.status === 'waiting' ? 'ask' : 'up';
    const stWord = st === 'down' ? WORDS.statusIdle : st === 'ask' ? WORDS.statusWaiting
      : st === 'low' ? `${WORDS.statusIdle}; w tle: ${helpers} ${plural(helpers, WORDS.helper)} przy pracy` : WORDS.statusBusy;
    const uid = `pf-${String(a.id).replace(/[^\w-]/g, '_')}`;
    const shade = (k) => `color-mix(in srgb, ${color} ${k}%, #1a0f06)`;
    let sign;
    if (st === 'down') {
      // Wisząca flaga z symulacji tkaniny (tools/flag-sim): PNG niesie światło i cień (szarość) oraz sylwetkę (alfa);
      // kolor drużyny pod spodem, cień mnożony na wierzch. Nad masztem powoli unoszą się trzy litery „z”.
      // Przesunięcie ox = 13 centruje wiszącą flagę bezpośrednio w osi kolumny nad licznikiem osób.
      const img = 'core/flag-hang.png';
      const ox = 13;
      sign = `<defs><mask id="${uid}-h" style="mask-type:alpha"><image href="${img}" x="${-6 + ox}" y="0" width="30" height="34"/></mask></defs>
        <g class="pf-hang"><rect x="${-6 + ox}" y="0" width="30" height="34" fill="${esc(color)}" mask="url(#${uid}-h)"/><image href="${img}" x="${-6 + ox}" y="0" width="30" height="34" class="pf-mul"/></g>
        <g class="pf-zzz"><text x="${11 + ox}" y="12" font-size="5">z</text><text x="${14.5 + ox}" y="8" font-size="6.2">z</text><text x="${19 + ox}" y="4" font-size="7.4">z</text></g>`;
    } else if (st === 'ask') {
      // Gong: światło, odblask metalu i brązowe obrzeże wypalone z bryły (tools/flag-sim/gong.mjs), lico w kolorze
      // drużyny. Pałka uderza, tarcza drży, rozchodzą się kręgi dźwięku.
      const box = 'x="11.5" y="6.5" width="21" height="21"';
      sign = `<defs><mask id="${uid}-s" style="mask-type:alpha"><image href="core/gong-shade.png" ${box}/></mask><mask id="${uid}-r" style="mask-type:alpha"><image href="core/gong-rim.png" ${box}/></mask>
</defs>
        <path d="M3.2 3 H33" style="stroke:var(--flag-wood)" stroke-width="1.6" stroke-linecap="round"/><path d="M3.6 2.6 H32.6" style="stroke:var(--flag-wood-hi)" stroke-width=".45" stroke-linecap="round"/><circle cx="33.2" cy="3" r="1" style="fill:var(--flag-knob)"/>
        <circle class="pf-ripple" cx="22" cy="17" r="10" fill="none" stroke-width=".8"/>
        <g class="pf-gong"><path d="M15.6 3.4 L18.6 8.6 M28.4 3.4 L25.4 8.6" style="stroke:var(--flag-cord)" stroke-width=".55"/><circle cx="18.6" cy="8.6" r=".6" style="fill:var(--flag-bronze-d)"/><circle cx="25.4" cy="8.6" r=".6" style="fill:var(--flag-bronze-d)"/>
          <g class="pf-iso"><rect ${box} fill="${esc(color)}" mask="url(#${uid}-s)"/><rect ${box} style="fill:var(--flag-bronze)" mask="url(#${uid}-r)"/>
          <image href="core/gong-shade.png" ${box} class="pf-mul"/><image href="core/gong-spec.png" ${box} class="pf-scr"/></g></g>
        <g class="pf-mallet"><path d="M41 30 L34.4 20.6" style="stroke:var(--flag-wood)" stroke-width="1.2" stroke-linecap="round"/>
          <ellipse cx="33.6" cy="19.4" rx="2.1" ry="1.7" style="fill:var(--flag-mallet);stroke:var(--flag-bronze-d)" stroke-width=".45"/><path d="M32 18.6 Q33.6 19.8 35.2 18.6 M31.8 20 Q33.6 21.2 35.4 20" fill="none" style="stroke:color-mix(in srgb, var(--flag-bronze-d) 50%, transparent)" stroke-width=".35"/></g>`;
    } else {
      // Flaga na wietrze: płachta z napisem pocięta na pionowe paski. Każdy pasek jedzie po dwóch falach (głównej
      // i drobnej zmarszczce) z fazą opóźnioną od masztu, więc fala biegnie do końca płachty i wygina napis; paski
      // pochylają się zgodnie ze spadkiem fali (gładka krawędź), a pasy światła i cienia biegną razem z nią.
      // Słaby wiatr (st-low): fala niższa i wolniejsza; czasy cyklu w CSS (.st-low) mnożone przez ten sam SLOW.
      const calm = st === 'low' ? .4 : 1, SLOW = st === 'low' ? 1.8 : 1;
      const N = 20, x0 = 4, x1 = 45.4, w = (x1 - x0) / N, D1 = 1.5 * SLOW, D2 = .8 * SLOW;
      const deg = (v) => (Math.atan(v) * 180 / Math.PI).toFixed(2);
      const slices = Array.from({ length: N }, (_, k) => {
        const x = x0 + k * w, cx = (x + w / 2).toFixed(2), t = (k + .5) / N;
        const a = calm * (.1 + 1.05 * t ** 1.15), b = calm * .28 * t, kk = 2 * Math.PI * .8 / 41, k2 = 2 * Math.PI * 1.7 / 41;
        const d1 = (-(1 - t) * D1 * .8).toFixed(3), d2 = (-(1 - t) * D2 * 1.7).toFixed(3);
        const droop = (.55 * t * t).toFixed(2);
        return `<g clip-path="url(#${uid}-k${k})"><g transform="translate(0 ${droop})"><g class="pf-sl" style="--a:${a.toFixed(2)};--s:${deg(a * kk)};--k:${Math.min(1, .25 + t).toFixed(2)};transform-origin:${cx}px 11.5px;animation-delay:${d1}s">
          <g class="pf-rp" style="--a:${b.toFixed(2)};--s:${deg(b * k2)};transform-origin:${cx}px 11.5px;animation-delay:${d2}s"><use href="#${uid}-c"/></g></g></g></g>`;
      }).join('');
      const clips = Array.from({ length: N }, (_, k) => `<clipPath id="${uid}-k${k}"><rect x="${(x0 + k * w - .4).toFixed(2)}" y="-4" width="${(w + .8).toFixed(2)}" height="32"/></clipPath>`).join('');
      const clothD = 'M4.4 3 H44 L40.8 11.5 L44 20 H4.4 Z';
      sign = `<defs><linearGradient id="${uid}-v" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>
        <g id="${uid}-c"><path d="${clothD}" fill="${esc(color)}"/><path d="${clothD}" fill="url(#${uid}-v)"/>
        <text x="25" y="10.6" text-anchor="middle" fill="${esc(ink)}" font-size="7.4" font-weight="700"${fit(fam)}>${esc(fam.toUpperCase())}</text>
        <text x="25" y="18" text-anchor="middle" fill="${esc(ink)}" font-size="7.4" font-weight="600"${fit(ver)}>${esc(ver)}</text>
        <path d="${clothD}" fill="none" style="stroke:var(--flag-line)" stroke-width=".8" stroke-linejoin="round"/></g>
        <clipPath id="${uid}-m"><path d="${clothD}"/></clipPath>${clips}
        <linearGradient id="${uid}-b" gradientUnits="userSpaceOnUse" x1="4.4" x2="55.6" y1="0" y2="0" spreadMethod="repeat">
          <stop offset="0" stop-color="#fff8e8" stop-opacity=".28"/><stop offset=".25" stop-color="#fff8e8" stop-opacity="0"/><stop offset=".25" stop-color="#1a0f06" stop-opacity="0"/>
          <stop offset=".5" stop-color="#1a0f06" stop-opacity=".34"/><stop offset=".75" stop-color="#1a0f06" stop-opacity="0"/><stop offset=".75" stop-color="#fff8e8" stop-opacity="0"/><stop offset="1" stop-color="#fff8e8" stop-opacity=".28"/>
          ${REDUCED ? '' : `<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="51.2 0" dur="${D1}s" repeatCount="indefinite"/>`}</linearGradient>
        <linearGradient id="${uid}-f" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff"/></linearGradient>
        <mask id="${uid}-fm"><rect x="4" y="0" width="42" height="24" fill="url(#${uid}-f)"/></mask></defs>${slices}
        <g clip-path="url(#${uid}-m)" mask="url(#${uid}-fm)"><rect class="pf-bands" x="4" y="-2" width="42" height="26" fill="url(#${uid}-b)"/></g>
        <rect x="4.2" y="2.8" width="1.6" height="17.4" rx=".5" style="fill:var(--flag-sleeve)"/><circle cx="5" cy="4.2" r=".55" style="fill:var(--flag-knob)"/><circle cx="5" cy="18.8" r=".55" style="fill:var(--flag-knob)"/>`;
    }
    const mx = st === 'down' ? 16.2 : 3.2;
    return `<div class="site-sign st-${st}" title="${esc(`${stWord} · ${title}`)}" aria-label="${esc(`${stWord} · ${title}`)}" role="img">
      <div class="pflag-box"><svg class="pflag" viewBox="0 0 46 34" aria-hidden="true">
        <path d="M${mx} 1 V33" style="stroke:var(--flag-wood)" stroke-width="1.8" stroke-linecap="round"/><circle cx="${mx}" cy="1.3" r="1.5" style="fill:var(--flag-knob)"/>
        ${sign}
      </svg></div>
      ${pips ? `<span class="effort">${pips}</span>` : ''}
      <span class="crew">×${total}</span>
    </div>`;
  }

  // Wiersz budowy: przycisk „Plan” stoi obok wiersza (role="button"), nie w nim — przycisk w przycisku
  // byłby dla czytnika ekranu niewidoczny. Wskaźnik planu: „Plan 3/10”, bieżący etap i pasek z odcinkiem na etap.
  let listPress = 0; // chwila wciśnięcia przycisku myszy na liście
  let relisting = false; // lista właśnie się przebudowuje (fokus znika i wraca)
  function renderSideList(sessions, agents) {
    // Lista przebudowana między wciśnięciem a puszczeniem przycisku gubi kliknięcie (np. w „Plan”): czeka na puszczenie.
    if (Date.now() - listPress < 1500) return;
    // Uśpione (najpewniej zamknięte w aplikacji) idą na sam dół, za drzemiącymi.
    const rank = (a) => (a.dormant ? 3 : STATUS_ORDER[a.status] ?? 1);
    const rows = [...sessions].sort((a, b) => (rank(a) - rank(b)) || ((b.lastTs || 0) - (a.lastTs || 0)));
    const list = $('#siteList');
    const items = rows.map((a) => {
      const site = sites.get(a.id);
      const type = site?.type || STRUCT_OF[a.task?.id] || 'fort';
      const n = agents.filter((s) => s.parentId === a.id).length;
      const sp = sprites.get(a.id);
      const doing = a.dormant ? quietText(a) : a.status === 'waiting' ? WORDS.statusWaiting : a.status === 'idle' ? WORDS.statusIdle : sp ? whereText(a) || WORDS.statusBusy : WORDS.statusBusy;
      const p = site ? Math.round(site.p * 100) : 0;
      const pv = planView(a);
      const open = !planBox.hidden && plan.id === a.id;
      const planBadge = pv
        ? `<button type="button" class="plan-btn plan-btn--mini" data-id="${esc(a.id)}" aria-controls="planDrawer" aria-expanded="${open}" title="${esc(`Otwórz plan: ${pv.title || a.title}`)}" aria-label="${esc(`Plan: ${a.title}`)}"><svg class="plan-mini-icon" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg><span class="plan-mini-lbl">Plan</span></button>`
        : '';
      const ind = !pv ? ''
        : pv.steps.length ? `<div class="plan-ind plan-clickable" data-id="${esc(a.id)}" role="button" tabindex="0" title="${esc(planIndTitle(pv))} · kliknij, aby otworzyć plan"><span class="pi-k">${esc(pv.short)}</span><span class="pi-cur">${esc(pv.curText)}</span></div>${segsHtml(pv)}`
          // Pełne „Plan (zatwierdzony w trybie planowania)” nie mieści się obok przycisku: krótko, całość w dymku.
          : pv.fixed ? `<div class="plan-ind plan-clickable" data-id="${esc(a.id)}" role="button" tabindex="0" title="${esc(`${STATIC_PLAN}${pv.title ? `: ${pv.title}` : ''}. ${STATIC_NOTE}`)} · kliknij, aby otworzyć plan"><span class="pi-k">Plan</span><span class="pi-cur">${tr('z trybu planowania', 'from plan mode')}</span></div>`
            : `<div class="plan-ind plan-clickable" data-id="${esc(a.id)}" role="button" tabindex="0" title="Kliknij, aby otworzyć plan"><span class="pi-k">Plan</span><span class="pi-cur">${esc(pv.title || 'bez wyodrębnionych etapów')}</span></div>`;
      const bar = !site ? '<div class="meta">bez placu budowy (wszystkie zajęte)</div>'
        : pv?.steps.length ? '' : `<div class="bar" title="Postęp budowy ${p}% (wg liczby akcji)"><i style="width:${p}%"></i></div>`;
      const code = dataMode === 'live' && (a.app === 'claude-vscode' || a.vendor === 'antigravity');
      const isAgy = a.vendor === 'antigravity';
      const codeLbl = isAgy ? 'Antigravity' : 'VS Code';
      const codeTitle = isAgy ? 'Otwórz tę sesję w oknie Antigravity' : 'Otwórz tę sesję w jej oknie VS Code';
      // Flaga osobno (pf-slot): wiersz ze zmienionym napisem dostaje tę samą flagę, bez nowych animacji i definicji.
      return { id: String(a.id), flag: panelFlag(a, n), html: `<div class="site-item" data-id="${esc(a.id)}">
        <div class="site-row ${esc(a.status)}${a.dormant ? ' dormant' : ''}${focus === a.id ? ' on' : ''}${code ? ' has-code' : ''}" data-id="${esc(a.id)}" role="button" tabindex="0">
        <i class="pf-slot"></i>
        <div>
          <h4>${esc(a.title)} ${planBadge}</h4>
          <div class="meta">${esc(structName(type))} · ${esc(a.product.name)}${a.feature ? ` · ${esc(a.feature)}` : ''} · <span class="v-tag v-${esc(String(a.vendor || 'claude').toLowerCase())}">${esc(vendorTag(a.vendor))}</span> ${sourceChip(a)} ${spendChip(a)}</div>
          <div class="now">${a.status === 'waiting' ? '<span class="seal">!</span>' : ''}<span class="v-tag-mini">[${esc(modelOf(a).label)}]</span> <b>${esc(nameFor(a))}</b> ${esc(doing)}${n ? ` · ${n} ${esc(plural(n, WORDS.helper))}` : ''}</div>
          ${ind}${bar}
        </div>
        </div>
        ${code ? `<button type="button" class="code-btn${a.status === 'waiting' ? ' alarm' : ''}${isAgy ? ' code-btn--agy' : ''}" data-id="${esc(a.id)}" title="${esc(codeTitle)}" aria-label="${esc(`${codeLbl}: ${a.title}`)}">${esc(codeLbl)}</button>` : ''}
      </div>` };
    });
    // Bez zmian nie ruszamy listy (kliknięcia i fokus nie giną w połowie).
    const sig = items.map((it) => `${it.id}\u0001${it.html}\u0001${it.flag}`).join('\u0002');
    if (sig === listSig) return;
    listSig = sig;
    // Fokus wraca na ten sam wiersz albo ten sam przycisk „Plan”.
    const ae = list.contains(document.activeElement) ? document.activeElement : null;
    const fsel = ae?.classList.contains('plan-btn') ? `.plan-btn[data-id="${CSS.escape(ae.dataset.id)}"]`
      : ae?.closest('.site-row') ? `.site-row[data-id="${CSS.escape(ae.closest('.site-row').dataset.id)}"]` : null;
    // Utrata i powrót fokusu przy przebudowie to nie ruch użytkownika: podpowiedź (np. z najechania na mapę) zostaje.
    relisting = true;
    try {
      // Wiersze po kluczu: zostaje każdy wiersz bez zmian (i jego flaga z bieżącą fazą animacji), podmieniamy tylko
      // zmienione. Dawniej cała lista szła od nowa przez innerHTML co migawkę: 28 flag × 40 animacji od zera,
      // dwa odczyty układu na wiersz i nowe definicje SVG. Przestawienie wierszy: moveBefore (animacje zostają).
      const ids = items.map((it) => it.id);
      const prevIds = [...listRows.keys()].filter((id) => ids.includes(id));
      const kept = ids.filter((id) => listRows.has(id));
      const reorder = kept.some((id, i) => id !== prevIds[i]);
      // Płynna zmiana kolejności (FLIP), gdy kolejność naprawdę się zmieniła i listę widać; nowe wiersze wjeżdżają
      // z przezroczystości. Położenia wierszy liczymy z wysokości (rowSize, ResizeObserver po układzie), a nie
      // z getBoundingClientRect: kolejność zmienia się prawie co migawkę (ostatnia aktywność), a każdy odczyt przed
      // i po zmianie wymuszał układ całej strony (ok. 1,3 s na 8 s przy tłumie).
      const anim = !REDUCED && !document.hidden && listRows.size > 0;
      const flip = anim && reorder && !document.body.classList.contains('side-collapsed');
      const hOf = new Map();
      for (const [id, r] of listRows) hOf.set(id, rowH.get(r.el));
      const tops = (order) => {
        const known = [...hOf.values()].filter((h) => h != null);
        const avg = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 0;
        const out = new Map();
        let y = 0;
        for (const id of order) {
          out.set(id, y);
          y += (hOf.get(id) ?? avg) + rowGap;
        }
        return out;
      };
      const before = flip ? tops([...listRows.keys()]) : null;
      for (const [id, r] of listRows) {
        if (ids.includes(id)) continue;
        flagSeen.unobserve(r.flagEl);
        rowSize.unobserve(r.el);
        r.el.remove();
        listRows.delete(id);
      }
      list.querySelector(':scope > .none')?.remove();
      const added = [];
      let prev = null;
      for (const it of items) {
        let r = listRows.get(it.id);
        if (!r || r.html !== it.html) {
          const el = htmlNode(it.html);
          const slot = el.querySelector('.pf-slot');
          // Najpierw nowy wiersz w dokumencie, potem flaga przenosi się do niego (moveBefore działa między węzłami
          // w dokumencie), na końcu stary wiersz znika — bez chwili z podwójnymi id definicji flagi.
          moveNode(list, el, r ? r.el : (prev ? prev.nextSibling : list.firstChild), true);
          if (r && r.flag === it.flag && r.flagEl?.isConnected) moveNode(slot.parentNode, r.flagEl, slot);
          else {
            if (r?.flagEl) flagSeen.unobserve(r.flagEl);
            r = { ...r, flagEl: null };
          }
          if (!r.flagEl) {
            r.flagEl = htmlNode(it.flag);
            slot.parentNode.insertBefore(r.flagEl, slot);
            flagSeen.observe(r.flagEl);
          }
          slot.remove();
          if (r.el) {
            rowSize.unobserve(r.el);
            rowH.set(el, rowH.get(r.el)); // do pierwszego pomiaru nowego wiersza
            r.el.remove();
          } else added.push(el);
          r = { el, html: it.html, flag: it.flag, flagEl: r.flagEl };
          listRows.set(it.id, r);
          rowSize.observe(el);
        } else if (r.flag !== it.flag) {
          // Zmiana stanu (pracuje, czeka, drzemie) albo liczby osób: nowa flaga w tym samym miejscu.
          const f = htmlNode(it.flag);
          flagSeen.unobserve(r.flagEl);
          r.flagEl.replaceWith(f);
          r.flagEl = f;
          r.flag = it.flag;
          flagSeen.observe(f);
        }
        const want = prev ? prev.nextSibling : list.firstChild;
        if (r.el !== want) moveNode(list, r.el, want);
        prev = r.el;
      }
      // Kolejność w mapie = kolejność na liście (porównanie przy następnej migawce).
      if (reorder || added.length) {
        const order = new Map(ids.map((id) => [id, listRows.get(id)]));
        listRows.clear();
        for (const [id, r] of order) listRows.set(id, r);
      }
      if (!items.length) list.insertAdjacentHTML('beforeend', '<p class="none">Nikt teraz nie buduje.</p>');
      if (anim) {
        for (const el of added) el.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
        if (before) {
          const after = tops(ids);
          for (const [id, r] of listRows) {
            const was = before.get(id);
            if (was == null) continue;
            const dy = was - after.get(id);
            if (Math.abs(dy) < 1) continue;
            r.el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
          }
        }
      }
      if (fsel && !list.contains(document.activeElement)) list.querySelector(fsel)?.focus({ preventScroll: true });
    } finally {
      relisting = false;
    }
  }
  let listSig = '';
  const listRows = new Map(); // id sesji → { el, html, flag, flagEl } (kolejność jak na liście)
  // Wysokości wierszy i odstęp między nimi do FLIP. ResizeObserver woła po układzie, więc odczyt odstępu tutaj nic
  // nie kosztuje (układ jest świeży).
  const rowH = new WeakMap();
  let rowGap = 0;
  const rowSize = typeof ResizeObserver === 'function'
    ? new ResizeObserver((entries) => {
      for (const e of entries) {
        if (!e.target.isConnected) continue;
        rowH.set(e.target, e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height);
      }
      const a = $('#siteList').querySelector(':scope > .site-item');
      const b = a?.nextElementSibling;
      if (a && b && rowH.has(a)) rowGap = Math.max(0, b.offsetTop - a.offsetTop - rowH.get(a));
    })
    : { observe() {}, unobserve() {} };
  const htmlNode = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  // Flaga w panelu animuje się tylko pod kursorem nad panelem (#siteList.pf-live) i tylko wtedy, gdy jej wiersz widać
  // (przewijana lista, zwinięty panel): animacja w SVG osadzonym w HTML kosztuje co klatkę przeliczenie stylu, układ
  // panelu i przerysowanie, a ok. 40 pasków na flagę to większość ruchu na ekranie. Bez kursora flaga stoi w pozie
  // z fali (opóźnienia pasków), więc dalej wygląda jak na wietrze. Gong „czeka” bije zawsze (sygnał stanu).
  // W lekkiej grafice flagi stoją zawsze.
  let panelHot = false;
  function flagRun(svgF) {
    const still = LITE || !panelHot || svgF.closest('.pf-still');
    try { if (still) svgF.pauseAnimations(); else svgF.unpauseAnimations(); } catch { /* bez SMIL */ }
  }
  function flagsRun() {
    $('#siteList').classList.toggle('pf-live', panelHot && !LITE);
    for (const f of document.querySelectorAll('#siteList svg.pflag')) flagRun(f);
  }
  $('#sidePanel')?.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { panelHot = true; flagsRun(); } });
  $('#sidePanel')?.addEventListener('pointerleave', () => { if (panelHot) { panelHot = false; flagsRun(); } });
  const flagSeen = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((entries) => {
      for (const e of entries) {
        e.target.classList.toggle('pf-still', !e.isIntersecting);
        const svgF = e.target.querySelector('svg.pflag');
        if (svgF) flagRun(svgF);
      }
    })
    : { observe() {}, unobserve() {} };
  const refreshSideList = () => {
    if (byId.size) renderSideList([...byId.values()].filter((a) => a.kind === 'session'), [...byId.values()]);
  };

  function renderProducts(agents) {
    const map = new Map();
    for (const a of agents) {
      const p = map.get(a.product.name) || { name: a.product.name, heroes: 0, peltasts: 0 };
      if (a.kind === 'session') p.heroes += 1;
      else p.peltasts += 1;
      map.set(a.product.name, p);
    }
    $('#products').innerHTML = [...map.values()].sort((a, b) => b.heroes + b.peltasts - a.heroes - a.peltasts).map((p) => `<div class="product"><b>${esc(p.name)}</b><span>${p.heroes} ${esc(plural(p.heroes, WORDS.hero))}${p.peltasts ? `, ${p.peltasts} ${esc(plural(p.peltasts, WORDS.helper))}` : ''}</span></div>`).join('')
      || '<p class="none">—</p>';
  }

  function renderChronicle(agents) {
    const items = [];
    for (const a of agents) {
      for (const x of a.actions.slice(-10)) items.push({
        ...x,
        who: nameFor(a),
        vendor: a.vendor,
        color: teamColor(teamOf(a)),
        place: ZONE_LOC[x.zone] ? LOCS[ZONE_LOC[x.zone]].name : WORDS.placeSite,
      });
    }
    items.sort((p, q) => q.ts - p.ts);
    $('#log').innerHTML = items.slice(0, 5).map((x) =>
      `<li><time>${clock(x.ts)}</time><i style="background:${esc(x.color)}"></i>`
      + `<span class="v-tag v-${esc(String(x.vendor || 'claude').toLowerCase())}">${esc(vendorTag(x.vendor))}</span> `
      + `<b>${esc(x.who)}</b><span class="where">${esc(x.place)}</span><span class="what">${esc(x.label)}</span></li>`
    ).join('')
      || `<li class="none">${esc(WORDS.page.chronicleEmpty)}</li>`;
  }

  // Wiersz reaguje na wciśnięcie (lista odświeża się co sekundę, klik mógłby się zgubić) i na klawiaturę.
  $('#siteList').addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    listPress = Date.now();
    const row = e.target.closest('.site-row');
    if (row) focusSite(row.dataset.id);
  });
  for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, () => { listPress = 0; });
  // „VS Code”: link vscode://file/<folder sesji> z kliknięcia w przeglądarce. VS Code otwiera wtedy okno, które ma już ten
  // folder (z kilku otwartych), i je aktywuje; sesja działa w nim od początku, więc nic więcej nie trzeba. Aktywację
  // okna system (Wayland) przyznaje tylko akcji z przeglądarki po kliknięciu, dlatego nie robi tego serwer.
  // Przy pierwszym razie Chrome pyta o zgodę na otwarcie VS Code (można zaznaczyć „zawsze”).
  function openInCode(id, btn) {
    const a = byId.get(String(id));
    if (!a?.cwd) return;
    const edId = a.vendor === 'antigravity' ? 'antigravity' : undefined;
    openFolderInCode(a.cwd, btn, edId);
  }
  // Otwiera folder w skonfigurowanym edytorze kodu (VS Code / Antigravity / Cursor / etc. przez KISEditors).
  function openFolderInCode(dir, btn, editorId) {
    if (!dir || typeof dir !== 'string' || !dir.startsWith('/')) return;
    if (window.KISEditors) {
      window.KISEditors.open(dir, btn, editorId);
      return;
    }
    const was = btn?.textContent;
    if (btn) {
      btn.textContent = 'Otwieram…';
      setTimeout(() => { if (btn.isConnected) btn.textContent = was; }, 1500);
    }
    const a = document.createElement('a');
    a.href = `vscode://file${encodeURI(dir)}`;
    a.click();
  }
  // „Plan” otwiera plan budowy (klik i klawiatura: Enter, spacja).
  $('#siteList').addEventListener('click', (e) => {
    const b = e.target.closest('.plan-btn, .plan-clickable');
    if (b) {
      e.stopPropagation();
      openPlan(b.dataset.id);
      return;
    }
    const c = e.target.closest('.code-btn');
    if (c) openInCode(c.dataset.id, c);
  });
  $('#siteList').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const row = e.target.closest('.site-row');
    if (!row) return;
    e.preventDefault();
    focusSite(row.dataset.id);
  });
  // Podpowiedź z fokusu wiersza (klawiatura) znika z fokusem; ta z najechania na mapę zostaje.
  $('#siteList').addEventListener('focusin', (e) => {
    if (relisting) return;
    const row = e.target.closest('.site-row');
    const site = row && sites.get(row.dataset.id);
    if (!site) return;
    const wr = wrap.getBoundingClientRect();
    tipTarget = { kind: 'site', id: row.dataset.id, via: 'focus' };
    tipPos = { x: wr.right - 400, y: Math.min(row.getBoundingClientRect().top, wr.bottom - 300) };
    renderTip();
  });
  $('#siteList').addEventListener('focusout', () => { if (!relisting && tipTarget?.via === 'focus') hideTip(); });
  $('#toggleLabels').addEventListener('click', (e) => {
    const on = document.body.classList.toggle('show-tags');
    e.currentTarget.setAttribute('aria-pressed', String(on));
  });
  $('#toggleNames').addEventListener('click', (e) => {
    const off = document.body.classList.toggle('hide-names');
    e.currentTarget.setAttribute('aria-pressed', String(!off));
  });
  // Lekka grafika: postacie rysują się od nowa (bez orszaków royal), resztę przełącza html[data-lite] w style.css.
  // Ręczny wybór (przełącznik, ?lite=) wygrywa zawsze; „auto” obok przełącznika oddaje decyzję automatowi.
  // Automat (liteUser null) włącza ją, gdy: słaby sprzęt (liteHw), mapa zwalnia (liteFps: mediana klatki z dwóch
  // kolejnych okien 5 s poniżej 24 kl./s, liczona dopiero 10 s po starcie i 3 s po powrocie karty; zostaje do
  // przeładowania, bo w lekkiej grafice mapa i tak przyspiesza) albo przez 3 min nie było ruchu myszy, kółka ani
  // klawisza (liteIdle; pierwszy ruch ją zdejmuje). Postacie przerysowują się po kilka na klatkę (repaintStep),
  // królewskie najpierw, więc przełączenie w trakcie pracy nie przycina mapy.
  const SLOW_FPS = 24;
  const IDLE_MS = 3 * 60 * 1000;
  let liteSlow = 0; // kl./s, przy których automat włączył lekką grafikę (0: nie włączył)
  let liteIdle = false;
  let repaintQ = [];
  function repaintStep() {
    const t0 = performance.now();
    while (repaintQ.length && performance.now() - t0 < 6) {
      const sp = repaintQ.shift();
      if (sprites.get(sp.id) === sp) paintSprite(sp);
    }
    if (repaintQ.length) requestAnimationFrame(repaintStep);
  }
  function repaintSprites() {
    const idle = !repaintQ.length;
    repaintQ = [...sprites.values()].sort((a, b) => (b.tier === 'royal') - (a.tier === 'royal'));
    if (idle && repaintQ.length) requestAnimationFrame(repaintStep);
  }
  function applyLite() {
    const on = liteUser ?? (liteHw || !!liteSlow || liteIdle);
    if (on !== LITE) {
      LITE = on;
      document.documentElement.toggleAttribute('data-lite', LITE);
      flagsRun();
      repaintSprites();
      if (!LITE) fpsSettle = performance.now() + 5000; // przerysowanie postaci to nie zwolnienie mapy
    }
    liteUi();
  }
  function liteUi() {
    const b = $('#toggleLite');
    if (!b) return;
    const en = window.KISI18n?.lang === 'en';
    const auto = liteUser == null;
    b.setAttribute('aria-pressed', String(LITE));
    b.textContent = (en ? 'Light graphics' : 'Lekka grafika') + (auto ? ' (auto)' : '');
    const base = en
      ? 'Lighter map for a slower computer: Fable without its retinue (litter, escort, palanquin), map decorations and panel flags stand still, sleepers in camp do not move'
      : 'Lżejsza mapa dla słabszego komputera: Fable bez orszaku (lektyka, eskorta, palankin), ozdoby mapy i flagi w panelu stoją, śpiący w obozie się nie ruszają';
    const why = !auto ? (en ? 'Your choice (remembered). “auto” hands it back to the automatic switch.' : 'Twój wybór (zapamiętany). „auto” oddaje decyzję automatowi.')
      : liteSlow ? (en ? `Switched on by itself: the map was slow (about ${liteSlow} fps). Stays on until the page reloads.` : `Włączona sama: mapa zwalniała (ok. ${liteSlow} kl./s). Zostaje do przeładowania strony.`)
        : liteIdle ? (en ? 'Switched on by itself: nobody has used the map for 3 min. Moving the mouse or a key turns it off.' : 'Włączona sama: od 3 min nikt nie używa mapy. Ruch myszy albo klawisz ją wyłącza.')
          : liteHw ? (en ? 'Switched on by itself: slower computer (≤ 4 cores or ≤ 4 GB memory).' : 'Włączona sama: słabszy komputer (≤ 4 rdzenie albo ≤ 4 GB pamięci).')
            : (en ? 'Turns on by itself when the map gets slow (under 24 fps) or nobody uses it for 3 min.' : 'Włącza się sama, gdy mapa zwalnia (poniżej 24 kl./s) albo przez 3 min nikt jej nie używa.');
    b.title = `${base}. ${why}`;
    const ab = $('#liteAuto');
    if (ab) {
      ab.hidden = auto;
      ab.title = en ? 'Let the map decide: light graphics turn on when it gets slow or nobody uses it' : 'Niech decyduje mapa: lekka grafika włączy się, gdy mapa zwalnia albo nikt jej nie używa';
    }
  }
  $('#toggleLite').addEventListener('click', () => {
    liteUser = !LITE;
    try { localStorage.setItem(LITE_KEY, liteUser ? '1' : '0'); } catch { /* wybór tylko do przeładowania */ }
    applyLite();
  });
  $('#liteAuto')?.addEventListener('click', () => {
    liteUser = null;
    try { localStorage.removeItem(LITE_KEY); } catch { /* bez pamięci */ }
    applyLite();
  });
  // Mapa zwalnia: odstępy klatek z pętli frame (bez własnej pętli). Karta w tle nie ma klatek (odstęp > 1 s zeruje okno).
  let fpsBuf = [];
  let fpsFrom = 0;
  let fpsLastT = 0;
  let fpsSettle = 0; // do tej chwili nie liczymy (start mapy, powrót karty)
  let fpsSlowWins = 0;
  function liteFps(t) {
    const dt = t - fpsLastT;
    fpsLastT = t;
    if (!fpsSettle) fpsSettle = t + 10000;
    if (LITE || liteUser != null || liteSlow) return;
    if (t < fpsSettle || dt > 1000) {
      fpsBuf = [];
      fpsFrom = t;
      return;
    }
    fpsBuf.push(dt);
    if (t - fpsFrom < 5000) return;
    const med = fpsBuf.sort((x, y) => x - y)[fpsBuf.length >> 1];
    fpsBuf = [];
    fpsFrom = t;
    fpsSlowWins = med > 1000 / SLOW_FPS ? fpsSlowWins + 1 : 0;
    if (fpsSlowWins >= 2) {
      liteSlow = Math.max(1, Math.round(1000 / med));
      applyLite();
    }
  }
  // Bezczynność: ruch myszy, kółko, dotyk albo klawisz w ciągu IDLE_MS; powrót do karty liczy się jak ruch.
  let lastInput = performance.now();
  function liteWake() {
    lastInput = performance.now();
    if (liteIdle) {
      liteIdle = false;
      applyLite();
    }
  }
  for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown']) window.addEventListener(ev, liteWake, { capture: true, passive: true });
  setInterval(() => {
    if (!liteIdle && !document.hidden && performance.now() - lastInput > IDLE_MS) {
      liteIdle = true;
      applyLite();
    }
  }, 10000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    fpsSettle = performance.now() + 3000;
    liteWake();
  });
  liteUi();
  // Ozdoby w lekkiej grafice (błyski wody, dym, iskry, kurz, flagi budów i flagi panelu) zatrzymuje sam CSS
  // (style.css, html[data-lite]): zostają postacie i sygnały stanu (wyrastanie i znikanie budowy, pieczęć „czeka”, „zzz”).
  // Dawniej robił to co sekundę document.getAnimations() na ok. 3000 animacjach: samo wywołanie przeliczało styl
  // całego dokumentu (300–450 ms na sekundę przy tłumie), więc lekka grafika była wolniejsza od zwykłej.
  $('#fitView').addEventListener('click', () => tweenView(fitRect()));

  // ---------- górny pasek: menu „Widok” i „?” ----------
  // Na wierzchu zostają liczniki, „Nowy cel”, „Legenda”, „Widok” i „?”. Wygląd mapy (styl, nazwy, opisy), dźwięk,
  // źródło danych, język i wejście do Ustawień są w menu „Widok”; „Cała mapa” leży na samej mapie.
  const tr = (pl, en) => (window.KISI18n?.lang === 'en' ? en : pl);
  if (window.KISI18n?.lang === 'en') {
    for (const el of document.querySelectorAll('.hud [data-i18n-en]')) el.textContent = el.dataset.i18nEn;
    const vl = $('#toggleView .lbl');
    if (vl) vl.textContent = 'View';
    $('#toggleView')?.setAttribute('title', 'Map look, sound, data source and language');
    $('#toggleHelp')?.setAttribute('aria-label', 'Help: what is what');
    $('#toggleHelp')?.setAttribute('title', 'Help: what is what');
  }
  // Wybór stylu mapy z rogu mapy do menu (pickBox() zwraca wtedy null: wstęgi nie muszą go omijać).
  $('#viewMenu .vm-theme')?.append($('#themePick'));
  const HELP_HTML = () => `
    <p class="vm-h">${tr('Liczniki', 'Counters')}</p>
    <p>${tr('<b>Czeka na decyzję</b>: sesja stoi, dopóki nie odpowiesz (zgoda, wybór). Świeci na czerwono, gdy jest ktoś taki.', '<b>Awaiting decision</b>: the session is blocked until you answer (permission, choice). Glows red when anyone is waiting.')}</p>
    <p>${tr('<b>Przy pracy</b>: sesje i ich pomocnicy, którzy właśnie coś robią. <b>Drzemie</b>: sesja skończyła i czeka na Twoją wiadomość.', '<b>Working</b>: sessions and helpers doing something right now. <b>Dozing</b>: the session finished and waits for your message.')}</p>
    <p class="vm-h">${tr('Skarbiec', 'Treasury')}</p>
    <p>${tr('Moneta z sową: ile zostało z limitów planu (Claude: okno 5 h i tydzień, Codex: jego okna). Kliknij po szczegóły i listę, kto wydaje. Przy budowie kopczyk złota pokazuje jej udział w wydatkach z ostatnich 5 h.', 'Owl coin: what is left of the plan limits (Claude: 5 h window and week, Codex: its windows). Click for details and who spends. A gold heap at a site shows its share of the last 5 h spending.')}</p>
    <p class="vm-h">${tr('Skąd są sesje', 'Where sessions come from')}</p>
    <p><span class="src-chip src-vsc">VS Code</span> ${tr('dokładny status, przycisk przełącza na okno.', 'exact status, the button switches to its window.')}</p>
    <p><span class="src-chip src-dsk">Desktop</span> ${tr('aplikacja Claude: status bywa zgadywany, po 15 min ciszy sesja jest uśpiona.', 'Claude app: status may be inferred, after 15 min of silence the session is dormant.')}</p>
    <p><span class="src-chip src-trm">Terminal</span> ${tr('znika po /exit albo zamknięciu terminala.', 'disappears after /exit or closing the terminal.')}</p>
    <p class="vm-note">${tr('Najedź na „?” przy znaczku sesji w Budowach, żeby zobaczyć szczegóły. Postacie i budynki objaśnia Legenda.', 'Hover the “?” next to a session badge in Sites for details. Characters and buildings are explained in the Legend.')}</p>`;
  const pops = [['#toggleView', '#viewMenu'], ['#toggleHelp', '#helpMenu'], ['#treasury', '#treasuryMenu']].map(([b, m]) => ({ btn: $(b), menu: $(m) })).filter((p) => p.btn && p.menu);
  function closePops(except) {
    for (const p of pops) {
      if (p === except || p.menu.hidden) continue;
      p.menu.hidden = true;
      p.btn.setAttribute('aria-expanded', 'false');
    }
  }
  for (const p of pops) {
    p.btn.addEventListener('click', () => {
      closePops(p);
      const open = p.menu.hidden;
      if (open && p.menu.id === 'helpMenu') p.menu.innerHTML = HELP_HTML();
      if (open && p.menu.id === 'treasuryMenu') p.menu.innerHTML = treasuryMenuHtml();
      p.menu.hidden = !open;
      p.btn.setAttribute('aria-expanded', String(open));
    });
  }
  // „Wszystkie ustawienia…” otwiera panel Ustawień (core/settings.js), więc menu się zamyka.
  $('#toggleSettings')?.addEventListener('click', () => closePops());
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest?.('.hud-pop-wrap')) closePops();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = pops.find((p) => !p.menu.hidden);
    if (!open) return;
    closePops();
    open.btn.focus();
  });
  // ---------- Skarbiec: ile zostało z limitów planu (lib/treasury.mjs) ----------
  // Tabliczka w pasku: moneta i jedna linijka „ile zostało” (Claude: 5 h i tydzień, Codex: jego okna). Po kliknięciu
  // szczegóły: stosy monet, godzina odnowienia, tempo tygodnia i kto wydaje. Dane Claude daje skarbnik (skrypt paska
  // stanu), Codex czytamy z jego plików. Przy budowie: kopczyk złota i „≈ X% z 5 h” w dymku i w wierszu Budów.
  let treasury = null;
  const T_LOW = 15;
  const tpct = (v) => `${Math.round(v)}%`;
  const DAYS = tr(['niedz.', 'pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.'], ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  const hhmm = (ms) => new Date(ms).toLocaleTimeString(tr('pl-PL', 'en-GB'), { hour: '2-digit', minute: '2-digit' });
  // Chwila odczytu: dziś sama godzina, inny dzień z nazwą dnia (stary odczyt nie udaje dzisiejszego).
  const whenRead = (ms) => (new Date(ms).toDateString() === new Date().toDateString() ? hhmm(ms) : `${DAYS[new Date(ms).getDay()]} ${hhmm(ms)}`);
  function untilText(ms) {
    const m = Math.max(0, Math.round((ms - Date.now()) / 60_000));
    if (m < 60) return tr(`za ${m} min`, `in ${m} min`);
    const h = Math.floor(m / 60);
    if (h < 24) return tr(`za ${h} h ${String(m % 60).padStart(2, '0')} min`, `in ${h} h ${String(m % 60).padStart(2, '0')} min`);
    const d = Math.round(h / 24);
    return tr(`za ${d} ${plural(d, ['dzień', 'dni', 'dni'])}`, `in ${d} day${d === 1 ? '' : 's'}`);
  }
  const resetText = (ms) => {
    if (!ms) return '';
    const sameDay = new Date(ms).toDateString() === new Date().toDateString();
    return `${tr('odnowi się', 'resets')} ${sameDay ? `${tr('o', 'at')} ${hhmm(ms)}` : `${DAYS[new Date(ms).getDay()]} ${hhmm(ms)}`} · ${untilText(ms)}`;
  };
  const winName = (k) => (k === '5h' ? tr('5 h', '5 h') : k === 'week' ? tr('tydz.', 'week') : k);
  const winTitle = (k, w) => (k === '5h' ? tr('Okno 5 godzin', '5-hour window') : k === 'week' ? tr('Tydzień', 'Week') : w?.label || k);
  // Moneta z sową (ateńska drachma): złoty krążek, sowa i gałązka oliwna.
  const COIN = `<svg class="drach" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#e2ad3e" stroke="#7a5214" stroke-width="1.2"/><circle cx="12" cy="12" r="8.6" fill="none" stroke="#a8741c" stroke-width=".7" stroke-dasharray="1 1.2"/><path d="M8 15.5 C8 11 9.3 8.6 12 8.6 C14.7 8.6 16 11 16 15.5 C14.6 16.8 9.4 16.8 8 15.5Z" fill="#c79533" stroke="#7a5214" stroke-width=".6"/><circle cx="10.4" cy="11.3" r="1.5" fill="#fff6d6" stroke="#7a5214" stroke-width=".5"/><circle cx="13.6" cy="11.3" r="1.5" fill="#fff6d6" stroke="#7a5214" stroke-width=".5"/><circle cx="10.4" cy="11.3" r=".6" fill="#3b2608"/><circle cx="13.6" cy="11.3" r=".6" fill="#3b2608"/><path d="M11.4 12.6 L12 13.7 L12.6 12.6Z" fill="#7a5214"/></svg>`;
  // Skarb na tabliczce: dwa stosiki złotych monet i drachma z sową na przedzie (od razu widać, że to pieniądze).
  const HOARD = `<svg class="hoard" viewBox="0 0 40 30" aria-hidden="true">
    <defs><linearGradient id="hg-side" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c8902a"/><stop offset="1" stop-color="#8a5d14"/></linearGradient>
    <radialGradient id="hg-face" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#fff3b8"/><stop offset=".5" stop-color="#f0c04e"/><stop offset="1" stop-color="#b27d1e"/></radialGradient></defs>
    ${[0, 1, 2, 3].map((i) => `<rect x="2" y="${21 - i * 3.6}" width="15" height="3.6" fill="url(#hg-side)"/><ellipse cx="9.5" cy="${21 - i * 3.6}" rx="7.5" ry="2.3" fill="url(#hg-face)" stroke="#7a5214" stroke-width=".6"/>`).join('')}
    <rect x="2" y="21" width="15" height="2.2" fill="url(#hg-side)"/><ellipse cx="9.5" cy="23.2" rx="7.5" ry="2.3" fill="#8a5d14"/>
    ${[0, 1].map((i) => `<rect x="24" y="${23 - i * 3.6}" width="14" height="3.6" fill="url(#hg-side)"/><ellipse cx="31" cy="${23 - i * 3.6}" rx="7" ry="2.2" fill="url(#hg-face)" stroke="#7a5214" stroke-width=".6"/>`).join('')}
    <g transform="translate(12 9)"><circle cx="9" cy="9" r="9" fill="url(#hg-face)" stroke="#7a5214" stroke-width="1"/><circle cx="9" cy="9" r="6.9" fill="none" stroke="#a8741c" stroke-width=".6" stroke-dasharray="1 1"/>
    <path d="M6 11.6 C6 8.2 7 6.5 9 6.5 C11 6.5 12 8.2 12 11.6 C11 12.6 7 12.6 6 11.6Z" fill="#c79533" stroke="#7a5214" stroke-width=".5"/>
    <circle cx="7.8" cy="8.5" r="1.1" fill="#fff6d6" stroke="#7a5214" stroke-width=".4"/><circle cx="10.2" cy="8.5" r="1.1" fill="#fff6d6" stroke="#7a5214" stroke-width=".4"/>
    <circle cx="7.8" cy="8.5" r=".45" fill="#3b2608"/><circle cx="10.2" cy="8.5" r=".45" fill="#3b2608"/><path d="M8.6 9.5 L9 10.3 L9.4 9.5Z" fill="#7a5214"/></g>
  </svg>`;
  // Stos monet: wysokość = ile zostało; puste miejsca to kropkowany ślad.
  function coinStack(left, n = 8) {
    const k = Math.round((left / 100) * n);
    const w = 34;
    const h = n * 5 + 10;
    let out = `<svg class="stack${left < T_LOW ? ' low' : ''}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">`;
    for (let i = 0; i < n; i++) {
      const y = h - 8 - i * 5;
      out += i < k
        ? `<ellipse cx="17" cy="${y + 2}" rx="15" ry="4" fill="#a8741c"/><ellipse class="c" cx="17" cy="${y}" rx="15" ry="4" stroke="#7a5214" stroke-width=".8"/>`
        : `<ellipse cx="17" cy="${y}" rx="15" ry="4" fill="none" stroke="rgba(122,82,20,.35)" stroke-width=".8" stroke-dasharray="2 2"/>`;
    }
    return `${out}</svg>`;
  }
  // Stosik złotych monet przy budowie: monety leżą jedna na drugiej. Wysokość wiersza to 100%,
  // wierzch stosika stoi na wysokości pokazanego procentu (ostatnia moneta bywa cieńsza).
  let heapSeq = 0;
  function goldHeap(pct) {
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    const H = 40, base = 37, rx = 9, ry = 2.6, thick = 3;
    const hh = Math.max(1.2, (p / 100) * (base - ry - 0.5));
    const id = `gh${++heapSeq}`;
    let seed = Math.round(p * 131) + 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let coins = '';
    for (let y = base, n = 0; y > base - hh + 0.01; n++) {
      const t = Math.min(thick, y - (base - hh));
      const x = 22 + (n ? (rnd() - 0.5) * 1.6 : 0); // monety leżą trochę krzywo
      coins += `<rect x="${(x - rx).toFixed(2)}" y="${(y - t).toFixed(2)}" width="${rx * 2}" height="${t.toFixed(2)}" fill="url(#${id}s)"/>`
        + `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${rx}" ry="${ry}" fill="url(#${id}s)"/>`
        + `<path d="M${(x - rx).toFixed(2)} ${(y - t).toFixed(2)}v${t.toFixed(2)}A${rx} ${ry} 0 0 0 ${(x + rx).toFixed(2)} ${y.toFixed(2)}v${(-t).toFixed(2)}" fill="none" stroke="#6b4510" stroke-width=".5"/>`;
      y -= t;
      if (y <= base - hh + 0.01) coins += `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${rx}" ry="${ry}" fill="url(#${id}f)" stroke="#7a5214" stroke-width=".6"/><ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${rx - 2}" ry="${ry - .7}" fill="none" stroke="#b27d1e" stroke-width=".4" stroke-dasharray=".8 .8"/>`;
    }
    return `<span class="heap" aria-hidden="true"><svg viewBox="0 0 44 ${H}" preserveAspectRatio="xMidYMax meet"><defs>`
      + `<linearGradient id="${id}s" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#9a6716"/><stop offset=".3" stop-color="#f3c955"/><stop offset=".55" stop-color="#d9a637"/><stop offset="1" stop-color="#7f5512"/></linearGradient>`
      + `<radialGradient id="${id}f" cx=".35" cy=".35" r=".9"><stop offset="0" stop-color="#fff3b8"/><stop offset=".5" stop-color="#f0c04e"/><stop offset="1" stop-color="#b27d1e"/></radialGradient></defs>`
      + `<ellipse cx="22" cy="${base + 1}" rx="${rx + 4}" ry="1.8" fill="rgba(60,30,0,.22)"/>${coins}</svg></span>`;
  }
  const usedBar = (left) => `<span class="tbar used${left < T_LOW ? ' low' : ''}"><i style="width:${Math.max(0, Math.min(100, 100 - left))}%"></i></span>`;
  const tbar = (left) => `<span class="tbar${left < T_LOW ? ' low' : ''}"><i style="width:${Math.max(0, Math.min(100, left))}%"></i></span>`;
  const claudeStale = (c) => c?.at && Date.now() - c.at > 3600_000;
  // Ile zostało „na teraz”: szacunek między odczytami (leftNow), a bez niego ostatni odczyt.
  const leftOf = (w) => w.leftNow ?? w.left;
  // Zużycie do pokazania. Odczyt sprzed odnowienia okna (afterReset) nie mówi, ile zużyto od odnowienia: „?”, nie 0%.
  const usedTxt = (w) => (w.afterReset ? '?' : `${w.leftNow != null ? '≈ ' : ''}${tpct(100 - leftOf(w))}`);
  const AFTER_RESET = () => tr('odczyt sprzed odnowienia okna, obecne zużycie nieznane', 'reading from before the window reset, current use unknown');
  // Dymek okna: ile zostało, z jakiego odczytu i kiedy się odnowi.
  function winTip(label, v, w) {
    const name = w.key === 'week' ? tr('tydzień', 'week') : w.key === '5h' ? tr('okno 5 h', '5 h window') : w.label || w.key;
    const est = w.leftNow != null;
    return [
      `${label}, ${name}: ${tr('zużyte', 'used')} ${est ? '≈ ' : ''}${tpct(100 - leftOf(w))} (${tr('zostało', 'left')} ${est ? '≈ ' : ''}${tpct(leftOf(w))})`,
      v.at ? (est ? `${tr('odczyt z', 'reading at')} ${whenRead(v.at)}: ${tr('zużyte', 'used')} ${tpct(100 - w.left)}, ${tr('potem szacunek z tokenów', 'then estimated from tokens')}` : `${tr('stan z', 'as of')} ${whenRead(v.at)}`) : '',
      w.resetsAt ? resetText(w.resetsAt) : '',
    ].filter(Boolean).join('\n');
  }
  function plateWins(label, v) {
    if (!v) return '';
    const one = v.windows.length === 1;
    return `<span class="tv"><b>${label}</b>${v.windows.map((w) => {
      const l = leftOf(w);
      // Okno wyczerpane: zamiast paska godzina odnowienia (pozostałe okna tego dostawcy dalej widać).
      // Podpis okna tylko, gdy dostawca ma ich kilka (Claude 5 h i tydzień, rodziny Antigravity); pełny opis w dymku.
      const cap = w.label || (one ? '' : winName(w.key));
      if (w.afterReset) return `<span class="tw" title="${esc(`${label}: ${AFTER_RESET()}`)}">${cap ? `<small>${esc(cap)}</small>` : ''}${usedBar(100)}<em>?</em></span>`;
      if (l <= 0) return `<span class="tw" title="${esc(winTip(label, v, w))}">${cap ? `<small>${esc(cap)}</small>` : ''}<span class="tz">${tr('do', 'until')} ${w.resetsAt ? whenRead(w.resetsAt) : '…'}</span></span>`;
      // Pasek się zapełnia, więc pokazuje zużycie (jak /usage); czerwony, gdy zostało mniej niż T_LOW.
      return `<span class="tw" title="${esc(winTip(label, v, w))}">${cap ? `<small>${esc(cap)}</small>` : ''}${usedBar(l)}<em class="${l < T_LOW ? 'low' : ''}">${w.leftNow != null ? '≈ ' : ''}${tpct(100 - l)}</em></span>`;
    }).join('')}</span>`;
  }
  function renderTreasury(t) {
    treasury = t || null;
    const btn = $('#treasury');
    if (!btn) return;
    const c = t?.claude;
    // Tylko dostawcy, których ktoś ma: Codex i Antigravity, gdy są ich dane, Claude także bez odczytu, gdy jest
    // zainstalowany (wtedy podpowiedź /usage). Bez żadnego: tabliczki nie ma.
    if (!t || (!c && !t.claudeInstalled && !t.codex && !t.antigravity)) { if (btn) btn.hidden = true; return; }
    // Czerwona obwódka tylko dla głównych narzędzi (Claude Code, Codex); w Antigravity czerwienieje sam pasek.
    const low = [c, t.codex].some((v) => v?.windows.some((w) => leftOf(w) < T_LOW));
    const claudePart = c ? plateWins('Claude', c)
      : t.claudeInstalled ? `<span class="tv"><b>Claude</b><span class="tz">${tr('wpisz /usage', 'type /usage')}</span></span>` : '';
    btn.hidden = false;
    btn.classList.toggle('low', low);
    btn.classList.toggle('stale', Boolean(claudeStale(c)));
    // Godzina odczytu zawsze na wierzchu: bez niej nie wiadomo, czy to stan sprzed chwili, czy sprzed pół dnia.
    const est = c?.windows.some((w) => w.leftNow != null);
    const age = c?.at ? `<span class="tage${claudeStale(c) ? ' old' : ''}">${est ? '≈ ' : ''}${whenRead(c.at)}</span>` : '';
    const parts = [claudePart && `${claudePart}${age}`, t.codex && plateWins('Codex', t.codex), t.antigravity && plateWins('Antigravity', t.antigravity)].filter(Boolean);
    btn.innerHTML = `${HOARD}<span class="tcap">${tr('zużyte', 'used')}</span>${parts.join('<span class="tsep" aria-hidden="true"></span>')}`;
    const summary = [['Claude', c], ['Codex', t.codex], ['Antigravity', t.antigravity]].filter(([, v]) => v)
      .map(([n, v]) => `${n} ${v.windows.map((w) => `${w.label || winName(w.key)} ${usedTxt(w)}`).join(', ')}`).join(' · ');
    btn.setAttribute('aria-label', `${tr('Skarbiec, zużyte', 'Treasury, used')}: ${summary || tr('brak danych', 'no data')}`);
    // Dymek całej tabliczki: każde okno z godziną odnowienia (najechanie na pasek pokazuje tylko jego okno).
    const tips = [['Claude', c], ['Codex', t.codex], ['Antigravity', t.antigravity]].filter(([, v]) => v)
      .flatMap(([n, v]) => v.windows.map((w) => winTip(n, v, w)));
    btn.title = `${tips.join('\n\n') || tr('Skarbiec: brak danych o limitach', 'Treasury: no limit data')}\n\n${tr('Kliknij po szczegóły.', 'Click for details.')}`;
    btn.setAttribute('aria-description', tips.join('. ').replace(/\n/g, ', '));
    if (!$('#treasuryMenu').hidden) $('#treasuryMenu').innerHTML = treasuryMenuHtml();
  }
  // Tempo okna tygodniowego: przy obecnym tempie czy starczy do odnowienia, a jeśli nie, do kiedy i ile dziennie.
  function paceHtml(w) {
    if (w.key !== 'week' || !w.resetsAt) return '';
    const WEEK = 7 * 86400_000;
    const now = Date.now();
    const elapsed = WEEK - (w.resetsAt - now);
    const used = 100 - leftOf(w);
    if (elapsed < 12 * 3600_000 || used <= 0) return '';
    const rate = used / elapsed; // % na ms
    const endAt = now + leftOf(w) / rate;
    if (endAt >= w.resetsAt) return `<div class="pace ok">${tr('W tym tempie wystarczy do odnowienia.', 'At this pace it lasts until the reset.')}</div>`;
    const daysLeft = Math.max(0.5, (w.resetsAt - now) / 86400_000);
    return `<div class="pace">${tr('W tym tempie wystarczy do', 'At this pace it lasts until')} <b>${DAYS[new Date(endAt).getDay()]} ${hhmm(endAt)}</b>. ${tr('Żeby starczyło do odnowienia: około', 'To last until the reset: about')} ${tpct(leftOf(w) / daysLeft)} ${tr('dziennie', 'a day')}.</div>`;
  }
  function vendorHtml(cls, label, v, extra) {
    const head = `<div class="tp-v"><span class="v-tag v-${cls}">${label}</span>${v?.plan ? `<span class="pl">plan ${esc(v.plan)}</span>` : ''}${extra || ''}</div>`;
    if (!v) return head;
    return head + v.windows.map((w) => `<div class="tp-w">${coinStack(leftOf(w))}<div><div class="k">${winTitle(w.key, w)}</div><div class="big">${usedTxt(w)} ${w.afterReset ? `<small>${AFTER_RESET()}</small>` : `<small>${tr('zużyte', 'used')} · ${tr('zostało', 'left')} ${w.leftNow != null ? '≈ ' : ''}${tpct(leftOf(w))}</small>`}</div>${w.leftNow != null ? `<div class="r">${tr('odczyt z', 'reading at')} ${whenRead(v.at)}: ${tr('zużyte', 'used')} ${tpct(100 - w.left)}, ${tr('potem szacunek z tokenów', 'then estimated from tokens')}</div>` : ''}${w.resetsAt ? `<div class="r">${esc(resetText(w.resetsAt))}</div>` : ''}</div></div>${paceHtml(w)}`).join('')
      + (v.credits ? `<div class="r">${tr('kredyty', 'credits')}: ${v.credits.unlimited ? tr('bez limitu', 'unlimited') : esc(String(v.credits.balance ?? '–'))}</div>` : '');
  }
  function treasuryMenuHtml() {
    const t = treasury;
    if (!t) return '';
    const c = t.claude;
    const showClaude = Boolean(c || t.claudeInstalled);
    const age = c?.at ? `<span class="age${claudeStale(c) ? ' old' : ''}">${tr('stan z', 'as of')} ${whenRead(c.at)}</span>` : '';
    let claudeBody = vendorHtml('claude', 'Claude', c, age);
    if (c && claudeStale(c) && !c.windows.some((w) => w.leftNow != null)) {
      claudeBody += `<p class="tp-note">${tr('Odczyt jest stary. Świeży dostaniesz, wpisując <b>/usage</b> w dowolnej sesji Claude Code (także w VS Code). Po dwóch odczytach skarbiec sam szacuje stan między nimi.', 'The reading is old. Type <b>/usage</b> in any Claude Code session (VS Code too) for a fresh one. After two readings the treasury estimates the state in between.')}</p>`;
    }
    // Odczyt na żywo (zapytanie jak /usage, lib/treasury.mjs): gdy nie działa, mówimy od kiedy i dlaczego.
    const lv = t.claudeLive;
    if (lv && !lv.ok) {
      claudeBody += `<p class="tp-note">${lv.error === 'no-token'
        ? tr('Odczyt na żywo nie działa: w <b>~/.claude/.credentials.json</b> nie ma ważnego tokenu Claude Code. Claude Code odnawia go sam przy pracy; do tego czasu zostaje ostatni zapisany stan.', 'The live reading is off: <b>~/.claude/.credentials.json</b> has no valid Claude Code token. Claude Code renews it while working; until then the last saved state stays.')
        : `${tr('Odczyt na żywo nie działa od', 'The live reading has failed since')} ${whenRead(lv.since)} (${esc(lv.error)}). ${tr('Następna próba', 'Next try')} ${lv.next ? whenRead(lv.next) : '…'}.`}</p>`;
    }
    if (!c) {
      claudeBody += t.skarbnik
        ? `<p class="tp-note">${tr('Skarbnik jest włączony. Dane pojawią się po następnej odpowiedzi Claude w terminalu. Rozszerzenie VS Code może nie uruchamiać skryptu paska stanu: wtedy dane przyjdą dopiero z sesji w terminalu.', 'The treasurer is on. Data appears after the next Claude reply in a terminal. The VS Code extension may not run status line scripts: then data comes only from terminal sessions.')}</p>`
        : `<p class="tp-note">${tr('Brak odczytu limitów Claude. Wpisz <b>/usage</b> w dowolnej sesji Claude Code: Claude Code zapisze stan, a skarbiec go przeczyta. W sesjach w terminalu dane może też zapisywać skarbnik (skrypt paska stanu) przy każdej odpowiedzi; nic nie wysyła, Twój pasek stanu dalej działa.', 'No Claude limit reading yet. Type <b>/usage</b> in any Claude Code session: Claude Code saves the state and the treasury reads it. In terminal sessions the treasurer (a status line script) can also save it on every reply; it sends nothing and your status line keeps working.')}</p>
           <button type="button" class="plan-btn tp-fprimary" data-skarbnik="on">${tr('Włącz skarbnika', 'Turn on the treasurer')}</button>`;
    }
    // Kto wydaje: sesje z mapy z udziałem w wydatkach z ostatnich 5 h (szacunek z tokenów), reszta zbiorczo.
    const rows = Object.entries(t.sessions || {}).map(([id, s]) => ({ id, ...s, a: byId.get(id) })).sort((x, y) => y.share - x.share);
    const shown = rows.filter((r) => r.a).slice(0, 5);
    const restShare = rows.filter((r) => !shown.includes(r)).reduce((n, r) => n + r.share, 0);
    const est = (r) => r.pct5h ?? r.pctWeek;
    const val = (r) => { const v = est(r) ?? r.share * 100; return v < 1 ? '< 1%' : `${est(r) != null ? '≈ ' : ''}${tpct(v)}`; };
    const who = rows.length ? `<section><div class="k">${tr('Kto wydaje (ostatnie 5 h)', 'Who spends (last 5 h)')} <span class="qm-i" title="${esc(tr('Szacunek z tokenów zapisanych w rozmowach, z pomocnikami. Procent okna 5 h liczymy tylko, gdy znamy jego zużycie.', 'Estimate from tokens recorded in transcripts, helpers included. Percent of the 5 h window only when its usage is known.'))}">?</span></div>
      ${shown.map((r) => `<div class="who"><i class="sw2" style="background:${esc(teamColor(r.id))}"></i><span class="n">${esc(r.a.title)}</span>${tbar(r.share * 100)}<em>${val(r)}</em></div>`).join('')}
      ${restShare >= 0.005 ? `<div class="who dim"><i class="sw2"></i><span class="n">${tr('sesje już zamknięte', 'closed sessions')}</span>${tbar(restShare * 100)}<em>${restShare * 100 < 1 ? '< 1%' : tpct(restShare * 100)}</em></div>` : ''}
      <div class="tp-foot">${rows.some((r) => r.pct5h != null) ? tr('Procent okna 5 h, który zjadła budowa razem z pomocnikami.', 'Share of the 5 h window used by each site with its helpers.')
        : rows.some((r) => r.pctWeek != null) ? tr('Procent tygodnia wydany przez budowę (z pomocnikami) w ostatnich 5 h. Szacunek.', 'Percent of the week each site (with helpers) spent in the last 5 h. Estimate.')
          : tr('Udział budowy w wydatkach z ostatnich 5 h. Procent tygodnia pokażemy, gdy skarbiec nauczy się ceny tokenów (po dwóch odczytach limitu).', 'Share of the last 5 h spending. Percent of the week once the treasury learns the token price (after two limit readings).')}</div></section>` : '';
    return `<div class="tp-h">${COIN}<h3>${tr('Skarbiec', 'Treasury')}</h3><span class="age">${tr('ile zostało', 'what is left')}</span></div>
      ${showClaude ? `<section>${claudeBody}</section>` : ''}
      ${t.codex ? `<section>${vendorHtml('codex', 'Codex', t.codex)}</section>` : ''}
      ${t.antigravity ? `<section>${vendorHtml('other', 'Antigravity', t.antigravity)}<p class="tp-note">${tr('Z bazy stanu Antigravity: aplikacja odświeża ją sama, gdy działa.', 'From the Antigravity state database: the app refreshes it while running.')}</p></section>` : ''}
      ${who}
      ${t.skarbnik ? `<p class="tp-off"><button type="button" class="tp-link" data-skarbnik="off">${tr('Wyłącz skarbnika', 'Turn off the treasurer')}</button></p>` : ''}`;
  }
  $('#treasuryMenu')?.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-skarbnik]');
    if (!b) return;
    b.disabled = true;
    try {
      const r = await fetch('/api/treasury/skarbnik', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enable: b.dataset.skarbnik === 'on' }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || r.status);
      if (treasury) treasury.skarbnik = b.dataset.skarbnik === 'on';
      $('#treasuryMenu').innerHTML = treasuryMenuHtml();
    } catch (err) {
      b.disabled = false;
      b.insertAdjacentHTML('afterend', `<p class="tp-err">${esc(String(err.message || err))}</p>`);
    }
  });
  // Linijka wydatków budowy: kopczyk złota i „≈ X% z 5 h” (albo udział w wydatkach, gdy okna nie znamy).
  function spendLine(a) {
    const s = a?.spend;
    if (!s || s.share < 0.001) return '';
    const main = s.pct5h != null ? `≈ ${tpct(s.pct5h)} ${tr('okna 5 h', 'of the 5 h window')}`
      : s.pctWeek != null ? `≈ ${s.pctWeek < 1 ? '< 1%' : tpct(s.pctWeek)} ${tr('tygodnia w ostatnich 5 h', 'of the week in the last 5 h')}`
        : `${tpct(s.share * 100)} ${tr('wydatków z 5 h', 'of 5 h spending')}`;
    return `<p class="meta spend-line">${goldHeap(s.pct5h ?? s.pctWeek ?? s.share * 100)}<span>${tr('Wydała', 'Spent')}: <b>${main}</b><br><small>${(s.tokens / 1e6).toFixed(1)} ${tr('mln tokenów z pomocnikami', 'M tokens with helpers')}</small></span></p>`;
  }
  function spendChip(a) {
    const s = a?.spend;
    if (!s || s.share < 0.01) return '';
    const txt = s.pct5h != null ? `≈ ${tpct(s.pct5h)} z 5 h`
      : s.pctWeek != null ? `≈ ${s.pctWeek < 1 ? '< 1%' : tpct(s.pctWeek)} ${tr('tygodnia', 'of week')}`
        : `${tpct(s.share * 100)} ${tr('wydatków', 'spend')}`;
    return `<span class="spend-chip" title="${esc(tr(`Ta budowa z pomocnikami: ${txt} w ostatnich 5 h, ${(s.tokens / 1e6).toFixed(1)} mln tokenów (szacunek)`, `This site with helpers: ${txt} in the last 5 h, ${(s.tokens / 1e6).toFixed(1)} M tokens (estimate)`))}">${COIN}${txt}</span>`;
  }

  // Pasek pod nagłówkiem: tylko gdy trzeba o czymś wiedzieć (tryb Pokaz albo brak połączenia z serwerem).
  function setBanner(kind) {
    const b = $('#hudBanner');
    if (!b) return;
    b.className = `hud-banner${kind ? ` ${kind}` : ''}`;
    b.hidden = !kind;
    b.innerHTML = kind === 'demo'
      ? `<span>◎ <b>${tr('Tryb Pokaz:', 'Demo mode:')}</b> ${tr('mapa pokazuje przykładowe dane, nie Twoje sesje.', 'the map shows sample data, not your sessions.')}</span><button type="button" class="plate" data-mode="live">${tr('Wróć na żywo', 'Back to live')}</button>`
      : kind === 'down'
        ? `<span>⚠ <b>${tr('Brak połączenia z serwerem.', 'No connection to the server.')}</b> ${tr('Mapa pokazuje ostatni znany stan. Próbuję ponownie…', 'The map shows the last known state. Retrying…')}</span>`
        : '';
  }

  // Panele po bokach mapy — prawy (budowy i produkty) i lewy (tematy, core/topics.js) — można zwinąć; mapa zajmuje
  // wtedy ich miejsce. Oba przesuwają się tym samym przejściem siatki .stage: w trakcie skala zostaje (mapa odsłania
  // albo chowa teren od strony panelu), a na końcu widok całej mapy dopasowuje się do nowej szerokości.
  // slidePanel(edge) woła się tuż przed zmianą klasy panelu na <body> (lewy panel: przez window.KISMap).
  // Przeciąganie brzegu lewego panelu (szerokość, core/topics.js): slidePanel('left', { hold: true }) trzyma skalę tak
  // samo, ale bez końca przesuwania (bez zegara i bez transitionend — kolumna zmienia się wtedy bez przejścia),
  // a panelDone() kończy je jak koniec przesuwania: cała mapa płynnie dopasowuje się do nowej szerokości.
  let panelTimer = 0;
  let panelEnd = null;
  function slidePanel(edge, { hold = false } = {}) {
    // Przejście w toku (np. do całej mapy) staje tam, gdzie jest; dalej widok trzyma przesuwanie panelu.
    stopTween();
    // Bez animacji (prefers-reduced-motion) kolumny zmieniają się od razu i widok całej mapy dopasowuje się w tej samej
    // klatce (ResizeObserver → fit); trzymanie skali dałoby dwa skoki: przyciętą mapę, a po chwili całą. Przy
    // przeciąganiu skala zostaje i tutaj: mapa dopasowuje się raz, po puszczeniu brzegu (przejście bez animacji).
    if (REDUCED && fitted && !hold) {
      clearTimeout(panelTimer);
      panelEnd = null;
      keepScale = null;
      return;
    }
    const r = svg.getBoundingClientRect();
    const held = { k: (r.width || 1) / view.w, x: view.x, y: view.y, r: view.x + view.w, edge, fit: fitted };
    keepScale = held;
    clearTimeout(panelTimer);
    // Koniec przesuwania (transitionend albo zapasowy zegar): cała mapa dopasowuje się do nowej szerokości,
    // a przybliżony widok płynnie wraca w granice lądu (bez skoku na końcu). Ostatnią zmianę rozmiaru, która
    // przychodzi już po transitionend, przejście bierze do siebie (ResizeObserver). Przeciąganie kończy tylko
    // panelDone() (done = true): transitionend przejścia sprzed chwytu go nie przerywa.
    panelEnd = (done = false) => {
      if (hold && !done) return;
      panelEnd = null;
      clearTimeout(panelTimer);
      // W trakcie przesuwania widok przejęło przejście („Cała mapa”, klik w budowę) — ono doprowadzi go do końca.
      if (keepScale !== held) return;
      keepScale = null;
      if (held.fit) tweenView(fitRect(), 650, EASE_SOFT);
      else {
        const cur = { ...view };
        clampView();
        const to = { ...view };
        Object.assign(view, cur);
        tweenView(to, 320, EASE_SOFT);
      }
    };
    if (!hold) panelTimer = setTimeout(() => panelEnd?.(), REDUCED ? 80 : 700);
  }
  // Panel Budowy: wybór jest zapamiętany (localStorage 'sparta-side').
  const sideBtn = $('#toggleSide');
  function setSide(collapsed, animate = true) {
    if (animate) slidePanel('right');
    document.body.classList.toggle('side-collapsed', collapsed);
    const label = collapsed ? 'Rozwiń panel boczny' : 'Zwiń panel boczny';
    sideBtn.setAttribute('aria-expanded', String(!collapsed));
    sideBtn.title = label;
    sideBtn.setAttribute('aria-label', label);
  }
  sideBtn.addEventListener('click', () => {
    const collapsed = !document.body.classList.contains('side-collapsed');
    setSide(collapsed);
    try { localStorage.setItem('sparta-side', collapsed ? 'collapsed' : 'open'); } catch (e) { /* bez zapamiętania */ }
    // Panel Tematy (core/topics.js): Budowy zmienione z ręki — na ciasnym ekranie otwarte zwijają Tematy.
    window.dispatchEvent(new CustomEvent('kis:side', { detail: { collapsed } }));
  });
  $('.stage').addEventListener('transitionend', (e) => {
    if (e.target === e.currentTarget && e.propertyName === 'grid-template-columns') panelEnd?.();
  });
  // Zapamiętany zwinięty panel ustawiamy bez animacji, zanim mapa dopasuje się do szerokości przy starcie.
  try {
    if (localStorage.getItem('sparta-side') === 'collapsed') {
      document.body.classList.add('no-anim');
      setSide(true, false);
      requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('no-anim')));
    }
  } catch (e) { /* bez pamięci przeglądarki */ }

  // ---------- dźwięk (public/core/sound.js): gong pod pałacem, trzask ogniska w obozie ----------
  // Na widocznej karcie sygnał pada, gdy wojownik doszedł (klęczy pod pałacem, leży w obozie) — dźwięk zgrany
  // z obrazem; na karcie w tle wystarcza sam stan sesji, bo tła się nie rysuje.
  const soundBtn = $('#toggleSound');
  const soundLabel = (st) => (!st.wanted ? WORDS.sound.off : !st.running ? WORDS.sound.blocked : WORDS.sound.on);
  function renderSoundBtn() {
    const S = window.SpartaSound;
    const st = S?.state();
    if (!st || !st.supported) { soundBtn.hidden = true; return; }
    soundBtn.setAttribute('aria-pressed', String(st.wanted));
    soundBtn.classList.toggle('blocked', st.wanted && !st.running);
    soundBtn.title = soundLabel(st);
    soundBtn.setAttribute('aria-label', soundLabel(st));
  }
  // Od kiedy sesja jest w obecnym stanie: z pliku sesji (statusSince), a gdy go brak — od chwili, w której ta strona
  // zobaczyła zmianę; stan zastany przy otwarciu mapy liczy się od ostatniego wpisu w transkrypcji (stary nie dzwoni).
  const statusSeen = new Map();
  function sinceOf(a) {
    if (a.statusSince) return a.statusSince;
    let r = statusSeen.get(a.id);
    if (!r) statusSeen.set(a.id, (r = { status: a.status, t: a.lastTs || Date.now() }));
    else if (r.status !== a.status) {
      r.status = a.status;
      r.t = Date.now();
    }
    return r.t;
  }
  function syncSound() {
    const S = window.SpartaSound;
    if (!S) return;
    const lists = { palace: [], camp: [], demo: dataMode === 'demo' };
    for (const a of byId.values()) {
      if (a.kind !== 'session') continue;
      const since = sinceOf(a);
      const kind = a.status === 'waiting' ? 'palace' : a.status === 'idle' ? 'camp' : null;
      if (!kind) continue;
      const sp = sprites.get(a.id);
      const here = document.hidden || (!!sp && sp.act === kind && !sp.leaving);
      // Strona ekranu, po której jest pałac / obóz (stereo).
      const [gx, gy] = sp ? [sp.x, sp.y] : getLoc(kind).center;
      const sx = iso(gx, gy)[0];
      lists[kind].push({ id: a.id, since, here, pan: ((sx - (view.x + view.w / 2)) / (view.w / 2)) * 0.7 });
    }
    S.update(lists);
    renderSoundBtn();
  }
  setInterval(syncSound, 500);
  soundBtn.addEventListener('click', async () => {
    const S = window.SpartaSound;
    if (!S) return;
    const st = S.state();
    if (st.wanted && !st.running) {
      await S.unlock();
      // Przeglądarka dalej nie pozwala grać: przycisk nie może utknąć w „czeka na kliknięcie” — wyłączamy.
      if (!S.state().running) await S.setWanted(false);
    } else await S.setWanted(!st.wanted);
    syncSound();
  });
  // Przeglądarka pozwala grać dopiero po geście użytkownika: pierwsze kliknięcie, dotknięcie lub klawisz
  // odblokowuje dźwięk (dotyk liczy się dopiero przy oderwaniu palca — stąd pointerup i touchend).
  for (const ev of ['pointerup', 'click', 'touchend', 'keydown']) {
    document.addEventListener(ev, (e) => {
      if (e.target.closest?.('#toggleSound')) return;
      window.SpartaSound?.unlock().then(syncSound);
    }, { capture: true, passive: true });
  }
  renderSoundBtn();
  $('#toggleChronicle').addEventListener('click', () => $('#chronicle').classList.toggle('collapsed'));

  // ---------- plany: plan.md, lista zadań Claude Code, workflowy ----------
  // Serwer podaje przy każdej sesji: plan (etapy z .ai/tasks/<zadanie>/plan.md w katalogu sesji), todos (ostatnia
  // lista zadań z TodoWrite) i flows (żywe workflowy sesji). Pełną treść plan.md pobieramy dopiero po otwarciu planu.
  const STEP_STATE = { done: 'done', completed: 'done', active: 'active', in_progress: 'active', todo: 'todo', pending: 'todo' };
  const STATE_TEXT = { done: 'ukończony', active: 'w toku', todo: 'do zrobienia' };
  const PROGRESS_FROM = { plan: ' wg planu', todos: ' wg listy zadań' };
  // Tekst z Markdownu tam, gdzie nie ma formatowania (podpowiedź, lista): bez znaczników kodu, pogrubień i odnośników.
  const plainMd = (s) => String(s ?? '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<((?:https?|mailto):[^>\s]+)>/gi, '$1')
    .replace(/\*\*|__|~~|`/g, '')
    .replace(/\\([\\`*_{}[\]()#+\-.!|~<>])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  const planTitle = (P) => plainMd(P?.title).replace(/^plan\s*[:—–-]\s*/i, '');
  const stepLabel = (st) => (st.id && !st.name.startsWith(st.id) ? `${st.id} · ${st.name}` : st.name);
  const flowsOf = (a) => (Array.isArray(a?.flows) ? a.flows.filter((f) => f && f.name) : []);
  // Chwila zmiany pliku: dziś sama godzina, wcześniej z datą.
  const stamp = (ts) => (new Date(ts).toDateString() === new Date().toDateString() ? clock(ts)
    : new Date(ts).toLocaleString('pl-PL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }));
  // Ścieżka planu względem katalogu sesji (albo od .ai/), pełna w podpowiedzi.
  function shortPath(file, cwd) {
    const f = String(file || '');
    if (cwd && f.startsWith(`${cwd}/`)) return f.slice(cwd.length + 1);
    const i = f.indexOf('/.ai/');
    return i >= 0 ? f.slice(i + 1) : f.split('/').slice(-3).join('/');
  }

  // Plan z trybu planowania (~/.claude/plans) Claude Code zapisuje raz, przy zatwierdzeniu, i potem go nie zmienia,
  // więc jego etapy stałyby wiecznie „do zrobienia”: nie pokazujemy z niego licznika etapów ani postępu (postęp idzie
  // wtedy z listy zadań albo z liczby akcji). Serwer oznacza taki plan polem static; starsze dane go nie mają —
  // wtedy poznajemy plan po katalogu pliku.
  const PLAN_MODE_FILE = /\/\.claude\/plans\/[^/]+\.md$/;
  const isStaticPlan = (P) => !!P && (typeof P.static === 'boolean' ? P.static : PLAN_MODE_FILE.test(String(P.file || '')));
  const STATIC_PLAN = 'Plan (zatwierdzony w trybie planowania)';
  const STATIC_NOTE = 'Claude Code zapisuje taki plik raz, przy zatwierdzeniu, i potem go nie zmienia, więc nie liczymy z niego etapów ani postępu budowy — postęp idzie z listy zadań albo z liczby akcji.';

  // Widok planu sesji: etapy z plan.md, a gdy ich nie ma (albo plan jest z trybu planowania) — lista zadań Claude Code.
  // null: ani planu, ani listy. Postęp = (ukończone + połowa w toku) / wszystkie; z niego rośnie rysunek budowy,
  // ale tylko wtedy, gdy w planie coś ruszyło — plan z samymi „do zrobienia” zostawia budowę przy postępie z akcji.
  function planView(a) {
    const P = a?.plan || null;
    const T = a?.todos?.items?.length ? a.todos : null;
    if (!P && !T) return null;
    const fixed = isStaticPlan(P);
    const stages = !fixed && P?.stages?.length ? P.stages : null;
    const kind = stages || !T ? 'plan' : 'todos';
    const steps = (stages || (kind === 'todos' ? T.items : [])).map((s) => ({
      id: stages ? plainMd(s.id) : '',
      name: plainMd(stages ? s.name : s.text) || '—',
      state: STEP_STATE[s.state] || 'todo',
      note: stages ? plainMd(s.note) : '',
    }));
    const total = steps.length;
    const done = steps.filter((s) => s.state === 'done').length;
    const active = steps.filter((s) => s.state === 'active').length;
    let cur = steps.findIndex((s) => s.state === 'active');
    if (cur < 0) cur = steps.findIndex((s) => s.state !== 'done');
    const at = cur >= 0 ? steps[cur] : null;
    // Plan z trybu planowania bez listy zadań: bez licznika („Etap 1/N” byłby nieprawdą).
    const counter = !total ? (fixed ? '' : 'bez etapów') : !at ? `${kind === 'plan' ? 'Ukończony' : 'Gotowe'} ${total}/${total}` : `${kind === 'plan' ? 'Etap' : 'Zadanie'} ${cur + 1}/${total}`;
    const curText = !total ? (fixed ? '' : plainMd(P?.current))
      : !at ? 'wszystko ukończone'
        : at.state === 'active' ? (kind === 'todos' && T.current ? plainMd(T.current) : stepLabel(at))
          : `dalej: ${stepLabel(at)}`;
    const ratio = total ? (done + 0.5 * active) / total : 0;
    return {
      kind, fixed, plan: P, todos: T, title: planTitle(P), steps, total, done, active, cur, counter, curText, ratio,
      short: total ? `${kind === 'plan' ? 'Plan' : tr('Zadania', 'Tasks')} ${done}/${total}` : 'Plan',
      progress: total && (done || active) ? ratio : null,
    };
  }
  const planIndTitle = (pv) => `${pv.kind === 'plan' ? 'Plan' : 'Lista zadań'}: ukończono ${pv.done} z ${pv.total}${pv.active ? `, w toku ${pv.active}` : ''} — ${pv.progress == null ? 'nic jeszcze nie ruszyło, postęp budowy wg liczby akcji' : `postęp budowy ${Math.round(pv.progress * 100)}%`}${pv.fixed ? ` · ${STATIC_PLAN}` : ''}`;
  // Pasek planu: odcinek na etap (ukończony, w toku, do zrobienia); przy bardzo długiej liście — zwykły pasek.
  function segsHtml(pv) {
    if (!pv.steps.length) return '';
    if (pv.steps.length > 24) return `<div class="bar" aria-hidden="true"><i style="width:${Math.round(pv.ratio * 100)}%"></i></div>`;
    return `<div class="segs" aria-hidden="true">${pv.steps.map((s) => `<i class="${s.state}"></i>`).join('')}</div>`;
  }
  function stepLi(st, pv, full) {
    const text = st.state === 'active' && pv.kind === 'todos' && pv.todos?.current ? plainMd(pv.todos.current) : st.name;
    const note = st.note && (full || st.state === 'active') ? `<small class="note">${esc(st.note)}</small>` : '';
    return `<li class="${st.state}"><i class="mk" aria-hidden="true"></i><span>${full ? `<span class="vh">${STATE_TEXT[st.state]}: </span>` : ''}${st.id ? `<b class="sid">${esc(st.id)}</b> ` : ''}${esc(text)}${note}</span></li>`;
  }
  function flowText(f, full = false) {
    const n = (v) => (Number.isFinite(v) ? v : 0);
    const count = Number.isFinite(f.total) && f.total > 0
      ? `${n(f.done)}/${f.total} ${plural(f.total, ['agenta', 'agentów', 'agentów'])}${full && n(f.running) ? `, w toku ${n(f.running)}` : ''}`
      : `agenci: skończyli ${n(f.done)}, w toku ${n(f.running)}`;
    return `Workflow ${plainMd(f.name)}${f.phase ? `: ${plainMd(f.phase)}` : ''} · ${count}`;
  }
  const flowsHtml = (flows, full = false) => (flows.length ? `<ul class="flows${full ? ' full' : ''}">${flows.map((f) => `<li><i class="mk wf" aria-hidden="true"></i><span>${esc(flowText(f, full))}</span></li>`).join('')}</ul>` : '');

  // Blok planu w podpowiedzi budowy: nagłówek (tytuł planu i licznik), pasek, trzy etapy wokół bieżącego, workflowy.
  // Plan z trybu planowania: „Plan (zatwierdzony w trybie planowania)” i jego tytuł, bez licznika etapów.
  // lvl > 0: podpowiedź nie mieści się na mapie — bez wskazówki o panelu planu, przy lvl ≥ 3 tylko bieżący etap.
  function planTipHtml(pv, flows, lvl = 0) {
    let h = '';
    if (pv) {
      const n = pv.steps.length;
      const rows = lvl >= 3 ? 1 : 3;
      const end = Math.min(n, Math.max(0, (pv.cur >= 0 ? pv.cur : n - 1) - (rows > 1 ? 1 : 0)) + rows);
      const start = Math.max(0, end - rows);
      const fixedOnly = pv.fixed && pv.kind === 'plan';
      const head = fixedOnly ? '<span>Plan</span><span class="pm">(zatwierdzony w trybie planowania)</span>'
        : `<span>${pv.kind === 'plan' ? 'Plan' : 'Lista zadań'}</span>${pv.title && !pv.fixed ? `<span class="pt">${esc(pv.title)}</span>` : ''}`;
      h += `<div class="pk">${head}${pv.counter ? `<b>${esc(pv.counter)}</b>` : ''}</div>
        ${segsHtml(pv)}
        ${n ? `<ol class="steps">${pv.steps.slice(start, end).map((st) => stepLi(st, pv, false)).join('')}</ol>` : ''}
        ${pv.fixed && (pv.title || !fixedOnly) ? `<p class="pfix">${fixedOnly ? '' : `${STATIC_PLAN}: `}${esc(pv.title || '')}</p>` : ''}`;
    }
    h += flowsHtml(flows);
    if (pv && !lvl) h += '<p class="phint">Cały plan: przycisk „Plan” w panelu Budowy</p>';
    return `<div class="ptip">${h}</div>`;
  }
  // Jeden wiersz o planie (podpowiedź wojownika): rodzaj, licznik i bieżący etap albo tytuł planu z trybu planowania.
  function planLine(pv) {
    const kind = pv.kind === 'todos' ? 'Lista zadań' : pv.fixed ? STATIC_PLAN : 'Plan';
    const text = pv.curText || (pv.fixed && pv.kind === 'plan' ? pv.title : '');
    return `${kind}${pv.counter ? `: ${pv.counter}` : ''}${text ? ` — ${clip(text, 64)}` : ''}`;
  }

  // ---------- plan.md: bezpieczny Markdown ----------
  // Mały renderer na potrzeby planów: nagłówki, akapity, listy (także zadaniowe [ ] i [x]), tabele, cytaty, bloki kodu,
  // pogrubienie, kursywa, przekreślenie i kod w linii. Cały tekst z pliku przechodzi przez esc(), a znaczniki tworzy tylko
  // ten kod: surowy HTML z pliku zostaje tekstem, odnośniki są zwykłym tekstem (adres w podpowiedzi), obrazki — samym
  // opisem, więc plan nie wczytuje niczego z sieci i nie wykonuje skryptów.
  const MD_MAX = 400000;
  const MD_FENCE = /^ {0,3}(`{3,}|~{3,})[ \t]*([\w+#.-]*)/;
  const MD_HEAD = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
  const MD_HR = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
  const MD_ITEM = /^( {0,3})([-*+]|\d{1,9}[.)])([ \t]+|$)/;
  const MD_QUOTE = /^ {0,3}> ?/;
  const LETTER = 'A-Za-z0-9\\u00C0-\\u024F';
  const MD_EM = [
    [/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>'],
    [new RegExp(`(^|[^${LETTER}])__(?=\\S)([\\s\\S]*?\\S)__(?![${LETTER}])`, 'g'), '$1<strong>$2</strong>'],
    [/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>'],
    [/(^|[^*\w])\*(?=[^\s*])([^*]*?[^\s*])\*(?![*\w])/g, '$1<em>$2</em>'],
    [new RegExp(`(^|[^${LETTER}_])_(?=[^\\s_])([^_]*?[^\\s_])_(?![${LETTER}_])`, 'g'), '$1<em>$2</em>'],
  ];
  function mdInline(src) {
    const keep = [];
    const put = (html) => `\uE000${keep.push(html) - 1}\uE001`;
    let s = String(src).replace(/[\uE000\uE001]/g, '');
    s = s.replace(/(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g, (_, t, code) => put(`<code>${esc(/^ .* $/.test(code) ? code.slice(1, -1) : code)}</code>`));
    s = s.replace(/\\([!-/:-@[-`{-~])/g, (_, c) => put(esc(c)));
    s = s.replace(/<((?:https?|ftp|mailto):[^\s<>]*)>/gi, (_, u) => put(esc(u)));
    s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, (_, alt) => put(`<span class="md-img">[${esc(alt || 'obraz')}]</span>`));
    s = s.replace(/\[([^\]]+)\]\(\s*<?([^)\s>]*)>?(?:\s+"[^"]*")?\s*\)/g, (_, text, url) => `${put(`<span class="md-link" title="${esc(url)}">`)}${text}${put('</span>')}`);
    s = esc(s);
    for (const [re, to] of MD_EM) s = s.replace(re, to);
    return s.replace(/\uE000(\d+)\uE001/g, (_, i) => keep[+i]);
  }
  // Komórki wiersza tabeli: dzielimy na niezabezpieczonych „|” (także w kodzie, jak GFM), „\|” to sam znak.
  function mdCells(line) {
    let t = line.trim();
    if (t.startsWith('|')) t = t.slice(1);
    if (t.endsWith('|') && !t.endsWith('\\|')) t = t.slice(0, -1);
    return t.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
  }
  const mdTableSep = (line) => line.includes('|') && mdCells(line).every((c) => /^:?-+:?$/.test(c));
  const mdBlank = (l) => !l || !l.trim();
  const mdStarts = (l) => MD_FENCE.test(l) || MD_HEAD.test(l) || MD_HR.test(l) || MD_QUOTE.test(l) || MD_ITEM.test(l);
  function mdBlocks(lines) {
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (mdBlank(line)) { i++; continue; }
      let m = MD_FENCE.exec(line);
      if (m) {
        const close = new RegExp(`^ {0,3}${m[1][0] === '`' ? '`' : '~'}{${m[1].length},}[ \\t]*$`);
        const body = [];
        for (i++; i < lines.length && !close.test(lines[i]); i++) body.push(lines[i]);
        i++;
        out.push(`<pre${m[2] ? ` data-lang="${esc(m[2])}"` : ''}><code>${esc(body.join('\n'))}</code></pre>`);
        continue;
      }
      if ((m = MD_HEAD.exec(line))) {
        // Tytuł panelu to h2, więc # w pliku to h3, ## — h4 i tak dalej.
        const n = Math.min(6, m[1].length + 2);
        out.push(`<h${n}>${mdInline(m[2] || '')}</h${n}>`);
        i++;
        continue;
      }
      if (MD_HR.test(line)) { out.push('<hr>'); i++; continue; }
      if (line.includes('|') && i + 1 < lines.length && mdTableSep(lines[i + 1])) {
        const head = mdCells(line);
        const align = mdCells(lines[i + 1]).map((c) => (c.endsWith(':') ? (c.startsWith(':') ? ' class="al-c"' : ' class="al-r"') : ''));
        const rows = [];
        for (i += 2; i < lines.length && !mdBlank(lines[i]) && lines[i].includes('|'); i++) rows.push(mdCells(lines[i]));
        const cell = (tag, c, k) => `<${tag}${align[k] || ''}>${mdInline(c ?? '')}</${tag}>`;
        out.push(`<div class="md-table"><table><thead><tr>${head.map((c, k) => cell('th', c, k)).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${head.map((_, k) => cell('td', r[k], k)).join('')}</tr>`).join('')}</tbody></table></div>`);
        continue;
      }
      if (MD_QUOTE.test(line)) {
        const inner = [];
        for (; i < lines.length && !mdBlank(lines[i]) && (MD_QUOTE.test(lines[i]) || !mdStarts(lines[i])); i++) inner.push(lines[i].replace(MD_QUOTE, ''));
        out.push(`<blockquote>${mdBlocks(inner)}</blockquote>`);
        continue;
      }
      if ((m = MD_ITEM.exec(line))) {
        const ordered = /\d/.test(m[2]);
        const kindOf = (mm) => (/\d/.test(mm[2]) ? mm[2].slice(-1) : mm[2]);
        const mark = kindOf(m);
        const items = [];
        for (let im = m; im && kindOf(im) === mark; im = i < lines.length ? MD_ITEM.exec(lines[i]) : null) {
          // Treść pozycji: wiersze wcięte co najmniej do początku jej tekstu, puste i ciąg dalszy akapitu bez wcięcia.
          const w = im[0].length || im[1].length + im[2].length + 1;
          const body = [lines[i].slice(im[0].length)];
          let gap = false;
          for (i++; i < lines.length; i++) {
            const l = lines[i];
            if (mdBlank(l)) { body.push(''); gap = true; continue; }
            if (l.match(/^ */)[0].length >= w) { body.push(l.slice(w)); gap = false; continue; }
            if (!gap && !mdStarts(l) && !(l.includes('|') && i + 1 < lines.length && mdTableSep(lines[i + 1]))) { body.push(l.trim()); continue; }
            break;
          }
          const task = /^\[([ xX])\](?:[ \t]+|$)/.exec(body[0]);
          if (task) body[0] = body[0].slice(task[0].length);
          items.push({ body, task: task ? task[1] !== ' ' : null });
        }
        const tag = ordered ? 'ol' : 'ul';
        const start = ordered ? parseInt(m[2], 10) : 1;
        out.push(`<${tag}${start !== 1 ? ` start="${start}"` : ''}${items.some((x) => x.task !== null) ? ' class="tasks"' : ''}>${items.map((x) => (x.task === null
          ? `<li>${mdBlocks(x.body)}</li>`
          : `<li class="task ${x.task ? 'done' : 'todo'}"><i class="mk" aria-hidden="true"></i><span class="vh">${x.task ? 'zrobione' : 'do zrobienia'}: </span>${mdBlocks(x.body)}</li>`)).join('')}</${tag}>`);
        continue;
      }
      // Akapit: kolejne wiersze aż do pustego albo początku innego bloku; złamania wierszy zostają (<br>).
      const para = [];
      for (; i < lines.length && !mdBlank(lines[i]); i++) {
        const l = lines[i];
        if (para.length && (mdStarts(l) || (l.includes('|') && i + 1 < lines.length && mdTableSep(lines[i + 1])))) break;
        para.push(l.trim().replace(/[ \t]*\\$/, ''));
      }
      out.push(`<p>${mdInline(para.join('\n')).replace(/\n/g, '<br>')}</p>`);
    }
    return out.join('');
  }
  function mdToHtml(src) {
    const text = String(src ?? '');
    const cut = text.length > MD_MAX;
    const lines = (cut ? text.slice(0, MD_MAX) : text).replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n');
    return mdBlocks(lines) + (cut ? '<p class="pd-none">… plik jest bardzo długi, dalsza część pominięta.</p>' : '');
  }

  // ---------- plan budowy: panel z planem sesji ----------
  // Otwiera go przycisk „Plan” w panelu Budowy. Na górze etapy, lista zadań i workflowy, niżej cały plan.md.
  // Fokus wchodzi do panelu i wraca na przycisk; zamyka Esc albo krzyżyk. Gdy plik się zmieni (mtime w danych sesji),
  // otwarty plan wczytuje się znowu, w tym samym miejscu przewinięcia.
  const planBox = $('#planDrawer');
  const planEl = { kicker: $('#planKicker'), title: $('#planTitle'), meta: $('#planMeta'), body: $('#planBody'), summary: $('#planSummary'), doc: $('#planDoc') };
  const plan = { id: null, last: null, mtime: null, req: 0, busy: false, retryAt: 0, shown: {} };
  const showPart = (key, html) => {
    if (plan.shown[key] === html) return;
    planEl[key].innerHTML = html;
    plan.shown[key] = html;
  };
  // Miejsce czytania planu: blok przy górnej krawędzi panelu i ułamek tego bloku, który jest już nad nią. Po zmianie
  // stylu (inne czcionki, inna szerokość panelu) wracamy do tego samego miejsca w treści, a nie do tej samej liczby
  // pikseli. planRestore: miejsce do przywrócenia po przeładowaniu, raz, gdy treść planu stanie na miejscu.
  let planRestore = null;
  const planBlocks = () => [...planEl.summary.children, ...planEl.doc.children];
  function planAnchor() {
    const top = planEl.body.scrollTop;
    if (top <= 0) return null;
    const edge = planEl.body.getBoundingClientRect().top;
    const list = planBlocks();
    for (let i = 0; i < list.length; i++) {
      const r = list[i].getBoundingClientRect();
      if (r.bottom > edge) return { i, f: r.height ? Math.min(1, Math.max(0, (edge - r.top) / r.height)) : 0, top };
    }
    return { i: -1, f: 0, top };
  }
  function applyPlanRestore() {
    const a = planRestore;
    if (!a || a.id !== plan.id) return;
    planRestore = null;
    const el = planBlocks()[a.i];
    if (!el) {
      planEl.body.scrollTop = a.top || 0;
      return;
    }
    const r = el.getBoundingClientRect();
    planEl.body.scrollTop += r.top + a.f * r.height - planEl.body.getBoundingClientRect().top;
  }

  // takeFocus: fokus wchodzi do panelu (otwarcie przyciskiem); po zmianie stylu plan wraca bez zabierania fokusu.
  function openPlan(id, takeFocus = true) {
    if (!planBox.hidden && plan.id === id) {
      closePlan();
      return;
    }
    const a = byId.get(id);
    if (!a) return;
    Object.assign(plan, { id, last: a, mtime: null, busy: false, retryAt: 0, shown: {} });
    plan.req += 1;
    planBox.hidden = false;
    planEl.body.scrollTop = 0;
    syncPlan();
    refreshSideList(); // aria-expanded przycisków (fokus zostaje na przycisku, zanim wejdzie do panelu)
    if (takeFocus) planEl.body.focus({ preventScroll: true });
    renderTip();
  }
  function closePlan(restoreFocus = true) {
    if (planBox.hidden) return;
    const id = plan.id;
    const ae = document.activeElement;
    const inside = !ae || ae === document.body || planBox.contains(ae);
    planBox.hidden = true;
    Object.assign(plan, { id: null, last: null, busy: false });
    plan.req += 1; // wczytywanie w toku idzie do kosza
    planRestore = null;
    refreshSideList();
    if (restoreFocus && inside && id) {
      const sel = `[data-id="${CSS.escape(id)}"]`;
      ($(`#siteList .plan-btn${sel}`) || $(`#siteList .site-row${sel}`))?.focus();
    }
    renderTip();
  }

  function planSummaryHtml(a, flows, ended) {
    const out = [];
    if (ended) out.push('<p class="pd-ended">Sesja zakończyła pracę — poniżej jej ostatni stan.</p>');
    const sec = (title, side, inner) => `<section class="pd-sec"><h3>${title}${side ? `<span>${esc(side)}</span>` : ''}</h3>${inner}</section>`;
    const steps = (v) => `${segsHtml(v)}<ol class="steps full">${v.steps.map((st) => stepLi(st, v, true)).join('')}</ol>`;
    // Plan z trybu planowania: zamiast etapów (stałyby wiecznie „do zrobienia”) krótka uwaga; plan bez wyodrębnionych
    // etapów — od razu sama treść niżej.
    if (isStaticPlan(a.plan)) out.push(`<p class="pd-static">${esc(STATIC_NOTE)}</p>`);
    else if (a.plan?.stages?.length) {
      const v = planView({ plan: a.plan });
      out.push(sec('Etapy', `${v.counter} · ukończono ${v.done} z ${v.total}${v.active ? `, w toku ${v.active}` : ''}`, steps(v)));
    }
    if (a.todos?.items?.length) {
      const v = planView({ todos: a.todos });
      out.push(sec('Lista zadań Claude Code', `ukończono ${v.done} z ${v.total}`, steps(v)));
    }
    if (flows.length) out.push(sec('Workflowy', '', flowsHtml(flows, true)));
    return out.join('');
  }

  // Panel za danymi: nagłówek, podsumowanie, a plan.md — po zmianie pliku. Wołane przy każdej migawce.
  function syncPlan() {
    if (planBox.hidden || !plan.id) return;
    const live = byId.get(plan.id);
    if (live) plan.last = live;
    const a = plan.last;
    const P = a.plan || null;
    showPart('kicker', isStaticPlan(P) ? esc(STATIC_PLAN) : 'Plan budowy');
    const title = (P && planTitle(P)) || a.title || '';
    showPart('title', esc(title));
    const file = P?.file ? shortPath(P.file, a.cwd) : '';
    showPart('meta', [
      title !== a.title && esc(a.title),
      esc(a.product?.name || ''),
      file && `<span class="pd-file" title="${esc(P.file)}">${esc(file)}</span>`,
      P?.mtime && `zmieniony ${esc(stamp(P.mtime))}${Date.now() - P.mtime < 86400000 ? `, ${esc(ago(P.mtime))}` : ''}`,
    ].filter(Boolean).join(' · '));
    showPart('summary', planSummaryHtml(a, flowsOf(a), !live));
    if (!P) {
      plan.mtime = null;
      showPart('doc', `<p class="pd-none">${a.todos?.items?.length ? 'Ta sesja nie ma pliku planu — wyżej lista zadań, którą prowadzi Claude Code.' : 'Ta sesja nie ma teraz planu ani listy zadań.'}</p>`);
      applyPlanRestore();
      return;
    }
    if (plan.busy) return;
    if (P.mtime !== plan.mtime || (plan.retryAt && Date.now() > plan.retryAt)) loadPlanDoc(a);
  }
  async function loadPlanDoc(a) {
    const req = ++plan.req;
    const { id } = a;
    plan.mtime = a.plan.mtime;
    plan.busy = true;
    plan.retryAt = 0;
    if (!plan.shown.doc) showPart('doc', '<p class="pd-none">Wczytywanie planu…</p>');
    let res = null;
    let fail = '';
    try {
      if (dataMode === 'demo') {
        res = window.DemoPlans?.doc(id) || null;
        if (!res) fail = 'gone';
      } else {
        const r = await fetch(`/api/plan?session=${encodeURIComponent(id)}`, { cache: 'no-store' });
        if (r.ok) res = await r.json();
        else fail = r.status === 404 ? 'gone' : 'error';
      }
    } catch {
      fail = 'error';
    }
    if (req !== plan.req) return; // w międzyczasie inny plan albo zamknięcie
    plan.busy = false;
    if (res && typeof res.markdown === 'string') {
      // Pierwszy nagłówek pliku to zwykle tytuł planu, który panel już pokazuje — bez powtórki.
      const md = res.markdown.replace(/^\s*#[ \t]+(.*)\r?\n/, (line, h) => (planTitle({ title: h }) === planTitle({ title: res.title || a.plan.title }) ? '' : line));
      let body;
      try { body = mdToHtml(md); } catch { body = `<pre>${esc(md.slice(0, MD_MAX))}</pre>`; }
      const top = planEl.body.scrollTop;
      const name = String(res.file || a.plan.file || 'plan.md').split('/').pop();
      showPart('doc', `<div class="pd-doc-head"><span>${esc(name)}${res.mtime ? ` · ${esc(stamp(res.mtime))}` : ''}</span></div>${body}`);
      planEl.body.scrollTop = top; // odświeżony plan zostaje w tym samym miejscu
      applyPlanRestore(); // a po zmianie stylu — tam, gdzie czytałeś
    } else {
      // Spróbujemy znowu po zmianie pliku albo za 15 s.
      plan.retryAt = Date.now() + 15000;
      planRestore = null;
      showPart('doc', `<p class="pd-none">${fail === 'gone' ? 'Plan nie jest już dostępny (plik zniknął albo sesja się skończyła).' : 'Nie udało się wczytać planu, spróbuję za chwilę.'}</p>`);
    }
    syncPlan(); // dane mogły się zmienić w trakcie wczytywania
  }
  $('#planClose').addEventListener('click', () => closePlan());
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || planBox.hidden) return;
    e.preventDefault();
    closePlan();
  });

  // ---------- render ----------
  let awaitingFirst = true;
  function render(snap) {
    renderTreasury(snap?.treasury);
    const agents = snap.agents || [];
    byId = new Map(agents.map((a) => [a.id, a]));
    const sessions = agents.filter((a) => a.kind === 'session');
    // Pamięć działek trybu (na żywo albo Pokaz) wczytuje jego pierwsza migawka z danymi; pusta migawka przy zmianie
    // źródła danych niczego nie wczytuje ani nie zapisuje.
    if (!awaitingFirst && memoMode !== dataMode) loadSites(dataMode);
    syncSites(sessions);
    if (!awaitingFirst) saveSites(sessions);
    refit(); // nowa budowa mogła stanąć pod kroniką
    for (const a of [...agents].sort((p, q) => (p.parentId ? 1 : 0) - (q.parentId ? 1 : 0))) upsertSprite(a);
    for (const sp of [...sprites.values()]) if (!byId.has(sp.id) && !sp.leaving) leave(sp);
    if (focus && !sites.has(focus)) focus = null;
    applySelection();
    applyFocus();
    renderStats(agents);
    renderSideList(sessions, agents);
    renderProducts(agents);
    renderChronicle(agents);
    $('#empty').hidden = awaitingFirst || agents.length > 0;
    renderTip();
    syncPlan();
    // Dźwięk od razu z danymi: karta w tle budzi zegary rzadko (nawet raz na minutę), a wiadomości z serwera nie.
    syncSound();
    if (pendingRestore && !awaitingFirst) {
      if (agents.length) restoreAfterData();
      else pendingRestore = null;
    }
  }
  setInterval(() => {
    renderTip();
    refreshSideList();
    syncPlan();
  }, 1500);

  // ---------- źródło danych ----------
  let source = null;
  let dataMode = 'live';
  function setConn(kind, text) {
    const c = $('#conn');
    if (!c) return;
    c.className = `conn ${kind}`;
    // Stan połączenia pokazuje pasek pod nagłówkiem (setBanner); ta kropka zostaje tylko dla zgodności (i18n).
    c.hidden = true;
    setBanner(kind === 'down' || kind === 'demo' ? kind : null);
    const sp = c.querySelector('span');
    if (sp) sp.textContent = text;
  }
  function setMode(mode) {
    dataMode = mode;
    // Panel Tematy (core/topics.js) bierze dane z tego samego źródła: Pokaz albo serwer.
    window.dispatchEvent(new CustomEvent('kis:mode', { detail: { mode } }));
    document.querySelectorAll('.seg [data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    const ms = $('#modeSelect');
    if (ms && ms.value !== mode) ms.value = mode;
    source?.close();
    source = null;
    window.AgentDemo.stop();
    closePlan(false);
    awaitingFirst = true;
    render({ agents: [] });
    if (mode === 'demo') {
      setConn('demo', 'pokaz, dane przykładowe');
      awaitingFirst = false;
      // Plany pokazu (public/core/demo-plans.js) dochodzą do sesji z core/demo.js w tym samym kształcie co z serwera.
      window.DemoPlans?.reset();
      window.AgentDemo.start((snap) => render(window.DemoPlans ? window.DemoPlans.decorate(snap) : snap));
      return;
    }
    setConn('', 'łączenie…');
    source = new EventSource('/api/stream');
    source.onopen = () => {
      setConn('live', 'na żywo');
      // Po (ponownym) połączeniu, np. po restarcie usługi, panel Tematy sprawdza swoje dane od nowa.
      window.dispatchEvent(new Event('kis:live'));
    };
    source.onerror = () => setConn('down', 'brak połączenia z serwerem');
    source.onmessage = (e) => {
      awaitingFirst = false;
      render(JSON.parse(e.data));
    };
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-mode]');
    if (b) setMode(b.dataset.mode);
  });
  $('#modeSelect')?.addEventListener('change', (e) => {
    setMode(e.target.value);
  });

  // ---------- hak dla panelu Tematy (core/topics.js) ----------
  // Panel wczytuje się przed silnikiem i pyta o mapę dopiero w użyciu: tryb danych, sesja na mapie (kolor drużyny
  // z jej budowy, imię, stan), „pokaż na mapie” (budowa sesji w skupieniu, a sesja bez działki — jej przywódca)
  // i wspólne zwijanie paneli (slidePanel), przeciąganie brzegu lewego panelu (slidePanel z hold, panelDone), a na
  // ciasnym ekranie także panel Budowy (sideOpen, setSide). Zdarzenia na window: 'kis:mode' (setMode), 'kis:live'
  // (strumień połączony), 'kis:side' (Budowy zmienione z ręki).
  window.KISMap = {
    mode: () => dataMode,
    session(id) {
      const a = byId.get(String(id));
      if (!a || a.kind !== 'session') return null;
      return { id: a.id, color: teamColor(a.id), name: nameFor(a), status: a.status, title: a.title, vendor: a.vendor, vscode: a.app === 'claude-vscode' || a.vendor === 'antigravity' };
    },
    openInCode: (id, btn) => openInCode(id, btn),
    openFolderInCode: (dir, btn) => openFolderInCode(dir, btn),
    colorOf: (id) => (byId.get(String(id))?.kind === 'session' ? teamColor(String(id)) : null),
    // Dane legendy (core/legend.js): strefy i ich miejsca z tej samej tabeli co ruch agentów, modele obecnych na mapie.
    legend: () => ({
      theme: THEME,
      zones: Object.entries(ZONE_LOC).map(([zone, loc]) => ({ zone, loc })),
      agents: [...byId.values()].map((a) => ({ vendor: a.vendor, model: a.model })),
    }),
    focusSession(id) {
      return focusSite(id, true);
    },
    slidePanel: (edge, opts) => slidePanel(edge === 'left' ? 'left' : 'right', { hold: !!opts?.hold }),
    // Koniec przeciągania brzegu (po slidePanel(edge, { hold: true })): cała mapa płynnie dopasowuje się do szerokości.
    panelDone: () => panelEnd?.(true),
    // Budowy zwijane i przywracane przez panel Tematy (ciasny ekran: jeden panel naraz). Bez zapisu w localStorage —
    // zapamiętany wybór użytkownika zostaje; instant: bez animacji (przy starcie strony).
    sideOpen: () => !document.body.classList.contains('side-collapsed'),
    setSide(open, { instant = false } = {}) {
      if (Boolean(open) === !document.body.classList.contains('side-collapsed')) return;
      if (!instant) {
        setSide(!open);
        return;
      }
      document.body.classList.add('no-anim');
      setSide(!open, false);
      requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('no-anim')));
    },
  };

  // ---------- styl mapy: kontrolka „Styl mapy” i stan po przełączeniu ----------
  // Przyciski z katalogu stylów (themes/catalog.js); style ukryte tylko przy ?theme= w adresie (do prób). Zmiana stylu
  // przeładowuje stronę (silnik buduje świat raz, z rysunków jednego stylu), a ten sam widok, przełączniki, tryb danych,
  // otwarty plan (z miejscem czytania), budowa w skupieniu, wybrany agent, grający dźwięk i fokus klawiatury na
  // kontrolce wracają po przeładowaniu (sessionStorage 'kis-switch', ≤ 15 s). Działki budów pamięta saveSites()
  // (localStorage 'kis-sites', Pokaz: sessionStorage 'kis-sites-demo').
  const switched = window.KISThemes.takeSwitchState?.() || null;
  let pendingRestore = switched && (switched.plan || switched.focus || switched.selected) ? switched : null;
  function switchState() {
    return {
      view: { x: view.x, y: view.y, w: view.w, h: view.h },
      fitted,
      mode: dataMode,
      hideNames: document.body.classList.contains('hide-names'),
      showTags: document.body.classList.contains('show-tags'),
      chronicleCollapsed: $('#chronicle').classList.contains('collapsed'),
      plan: planBox.hidden ? null : plan.id,
      planScroll: planBox.hidden ? null : planAnchor(),
      focus,
      selected,
      sound: !!window.SpartaSound?.state().running,
    };
  }
  // Po pierwszej migawce z danymi: plan, skupienie i wybór — tylko jeśli te sesje i agenci dalej są (bez przejścia widoku).
  function restoreAfterData() {
    const s = pendingRestore;
    pendingRestore = null;
    if (s.focus && sites.has(s.focus)) {
      focus = s.focus;
      applyFocus();
      // Zapas: budowa w skupieniu stoi poza przywróconym widokiem (inny układ działek) — widok jedzie do niej.
      const site = sites.get(focus);
      const [cx, cy] = iso(site.loc.cx, site.loc.cy, 40);
      if (cx < view.x || cx > view.x + view.w || cy < view.y || cy > view.y + view.h) tweenView(centerOn(cx, cy, Math.min(fitRect().w, view.w)));
    }
    if (s.selected && sprites.has(s.selected)) {
      selected = s.selected;
      applySelection();
    }
    if (s.plan && byId.has(s.plan) && planBox.hidden) {
      planRestore = s.planScroll ? { ...s.planScroll, id: s.plan } : null;
      openPlan(s.plan, false);
    }
  }
  function restoreView(v) {
    const cx = v.x + v.w / 2;
    const cy = v.y + v.h / 2;
    view.w = v.w;
    view.h = view.w / aspect();
    view.x = cx - view.w / 2;
    view.y = cy - view.h / 2;
    clampView();
    fitted = false;
    applyView();
  }
  function buildThemePick() {
    const box = $('#themePick');
    const seg = $('#themeSeg');
    if (!box || !seg) return;
    let all = false;
    try { all = new URLSearchParams(location.search).has('theme'); } catch { /* bez adresu */ }
    const list = window.KISThemes.list({ all });
    if (list.length < 2) return;
    // Znak stylu (page.icon z katalogu) i nazwa; na wąskiej mapie (≤ 800 px) znak i krótka nazwa (short), bez napisu
    // „Styl mapy” — pełna nazwa w dymku i dla czytnika ekranu.
    seg.innerHTML = list.map((t) => `<button type="button" data-theme-key="${esc(t.key)}" aria-pressed="${t.key === THEME.key}" aria-label="${esc(`Styl mapy: ${t.label}`)}" title="${esc(`Styl mapy: ${t.label}`)}">${t.icon ? `<span class="ti">${t.icon}</span>` : ''}<span class="tl">${esc(t.label)}</span><span class="ts" aria-hidden="true">${esc(t.short)}</span></button>`).join('');
    box.hidden = false;
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-theme-key]');
      if (!b || b.dataset.themeKey === THEME.key) return;
      seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      // Klawiatura (Enter, spacja: klik bez detail): po przeładowaniu fokus wraca na kontrolkę, a nie na początek strony.
      window.KISThemes.choose(b.dataset.themeKey, { ...switchState(), focusPick: e.detail === 0 });
    });
  }
  // Napisy strony ze słownika motywu (antyk: te same co w index.html, więc nic się nie zmienia).
  function applyPageWords() {
    const P = WORDS.page || {};
    const text = (el, t) => { if (el && t != null && el.textContent !== t) el.textContent = t; };
    const attr = (el, k, t) => { if (el && t != null && el.getAttribute(k) !== t) el.setAttribute(k, t); };
    if (P.title && document.title !== P.title) document.title = P.title;
    text($('.brand h1'), P.brand);
    text($('.brand p'), P.tagline);
    text($('#empty h2'), P.emptyTitle);
    const ep = $('#empty p')?.firstChild;
    if (ep?.nodeType === 3 && P.emptyText != null && ep.nodeValue !== P.emptyText) ep.nodeValue = P.emptyText;
    attr($('#toggleNames'), 'title', P.namesTitle);
    attr($('#toggleLabels'), 'title', P.labelsTitle);
    attr($('#toggleSound'), 'title', P.soundTitle);
    text($('#toggleChronicle'), P.chronicle);
    attr(svg, 'aria-label', P.mapLabel);
    text($('.hint'), P.hint);
  }

  // ---------- start ----------
  async function start() {
    applyPageWords();
    buildThemePick();
    if (switched) {
      document.body.classList.toggle('hide-names', !!switched.hideNames);
      $('#toggleNames').setAttribute('aria-pressed', String(!switched.hideNames));
      document.body.classList.toggle('show-tags', !!switched.showTags);
      $('#toggleLabels').setAttribute('aria-pressed', String(!!switched.showTags));
      $('#chronicle').classList.toggle('collapsed', !!switched.chronicleCollapsed);
      if (switched.focusPick) $('#themeSeg button[aria-pressed="true"]')?.focus();
      // Dźwięk grał przed zmianą stylu: próbujemy od razu (przeglądarka zwykle pozwala po przeładowaniu z kliknięcia;
      // jeśli nie — przycisk dalej prosi o kliknięcie w stronę).
      if (switched.sound) window.SpartaSound?.unlock().then(syncSound);
    }
    // Faktury: z pamięci podręcznej przeglądarki (IndexedDB) albo liczone raz, zanim namalujemy teren.
    try { await THEME.textures?.prepare?.(undefined, 7); } catch { /* bez pamięci podręcznej też działa */ }
    placeNature();
    buildTerrain();
    buildWorld();
    buildMiniBase();
    requestAnimationFrame(() => setTimeout(bakeAll, 50));
    if (switched?.view && !switched.fitted) restoreView(switched.view);
    else fit();
    requestAnimationFrame(frame);
    document.fonts?.ready.then(() => {
      for (const g of signs.values()) layoutSign(g);
      for (const site of sites.values()) layoutRibbon(site);
      for (const sp of sprites.values()) sp.tagText = '';
    });
    const startDemo = location.protocol === 'file:' || new URLSearchParams(location.search).has('demo');
    setMode(switched?.mode === 'demo' || switched?.mode === 'live' ? switched.mode : 'live');
  }
  start();
})();
