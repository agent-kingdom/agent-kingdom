'use strict';
// Ateny: tło za tylnymi krawędziami mapy (Landscape.mountains) — Attyka ok. 410 p.n.e., ułożona jak widok z Pireusu.
// Za lewą tylną krawędzią (zachód) długi grzbiet Aigaleo w sosnach alepskich, przed nim niski Kolonos Agoraios
// z Hefajstejonem, za nim ciemny od jodeł Parnes. Przy tylnym narożniku stromy, nagi Likabettos i Akropol:
// Propyleje z lewej, Partenon na prawo od środka, Erechtejon z Portykiem Kor, Atena Promachos, której grot błyska
// (klasa .glint silnika), u podnóża teatr Dionizosa i Odejon. Za nimi piramida Pentelikonu z bliznami kamieniołomów,
// za prawą tylną krawędzią (północ) długi, płaski, bezleśny Hymettos. Tuż za krawędziami łagodne wapienne wzgórza
// z gajami oliwnymi na tarasach, wydłużone wzdłuż krawędzi jak brzeg kotliny; za nimi płaskie równiny z oliwkami
// (dolina Kefisosu, kotlina pod Akropolem), na horyzoncie blade sylwetki Kitajronu i gór Eubei. Góry są niższe
// i łagodniejsze niż Tajget Antyku, bez śniegu, w jasnym, srebrzystym powietrzu.
// Technika jak góry Antyku (antyk/nature.js): każda góra to pole wysokości malowane piksel po pikselu jedną fabryką
// bez DOM (atFactory) — w Workerach (KISCore.workerPool) albo, gdy ich brak, na stronie w kawałkach po ok. 8 ms.
// Rzeźba inna niż w Tajgecie: góra to kilka garbów na płaszczyźnie gruntu, każdy z własnym promieniem w cztery
// strony (opcjonalnie obrócony wzdłuż krawędzi mapy), z żebrami i żlebami promieniście od wierzchołka. Jeden przekrój
// powtórzony w każdej kolumnie (jak w Antyku) dawał tu „bochenki” z pionowymi pasami.
// Od razu oddajemy pusty <image> o właściwym obrysie, a gotowy obraz podmieniamy (płynnie dopiero po wypieku mapy,
// zob. show). Gotowe obrazy trzyma IndexedDB 'kis-nature-ateny' (KISCore.imageCache; wersja = skrót kodu fabryki),
// więc drugie wejście bierze je z pamięci. window.NatureMountainsPending — liczba obrazów w toku (na nią czekają
// zrzuty). Koszt (Node, ta sama fabryka): 51 obrazów, ok. 21 mln pikseli, ok. 10.8 s pracy Workerów (Antyk: 70
// obrazów, 29 mln, 11.3 s).
// A.mountain (ta sama sygnatura co w Antyku) maluje góry Attyki także na /dev/nature.html?mtn=1; Antyk swojej
// bazy 'sparta-nature' wtedy nie używa. Linia brzegu i teren poza mapą są w rdzeniu (core/landscape.js).
(() => {
  const L = window.Landscape;
  const Art = window.Art;
  const KC = window.KISCore;
  if (!L || !Art || !KC || typeof KC.imageCache !== 'function' || typeof KC.workerPool !== 'function') return;
  const { seaAt } = L;
  const f = (v) => Math.round(v * 10) / 10;

  // ---------- malarz: jedna fabryka bez DOM i bez odwołań na zewnątrz (trafia do Workera jako tekst) ----------
  function atFactory() {
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const lerp = (a, b, t) => a + (b - a) * t;
    const ss = (a, b, v) => {
      const t = clamp((v - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const s3 = (t) => t * t * (3 - 2 * t);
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
    const RS = 1.5; // pikseli obrazu na piksel mapy (bliskie wzgórza)
    // Słońce z prawej i z góry (cienie w lewo, jak u drzew i domów); niebo, odbicie od nagrzanej ziemi.
    const SUN = (() => {
      const v = [0.86, 0.06, 0.5];
      const l = Math.hypot(...v);
      return v.map((c) => c / l);
    })();
    const SUNC = [1.2, 1.04, 0.8];
    const SKY = [0.58, 0.66, 0.82];
    const BOUNCE = [0.62, 0.55, 0.46];
    const MIST = [0.8, 0.85, 0.9];
    const VIOLET = [0.6, 0.56, 0.65]; // „purpurowe wzgórza Hymettu” w cieniach
    // Mgiełka: barwa jak look.haze Aten (jaśniejsza i srebrniejsza niż w Lakonii), krzywa jak na ziemi (core/terrain.js).
    const HAZE = [192, 203, 208];
    const HAZE_FAR = [152, 168, 190];
    // Krzywa jak na ziemi do ok. 6 pól (airA(6.3) ≈ 0.24, jak w Antyku), dalej łagodniej: powietrze Attyki jest
    // przejrzyste, dalekie góry zostają niebieskawe, ale z rzeźbą.
    const airA = (d) => Math.min(0.5, d < 6.3 ? Math.max(0, (d - 1.5) * 0.05) : 0.24 + (d - 6.3) * 0.022);
    const smax = (a, b, k) => {
      const t = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
      return lerp(a, b, t) + k * t * (1 - t);
    };
    const rid = (v) => 1 - Math.abs(v);

    // Rodzaje rzeźby. Attyka ma łagodne, zaokrąglone formy, nie ostre granie Tajgetu. Góra to zbiór garbów na
    // płaszczyźnie gruntu (X — w poprzek ekranu, Y — w głąb, ujemne za linią podstawy); każdy garb ma własny promień
    // w lewo, w prawo, w przód i w tył, a stoki, żebra i żleby biegną od niego promieniście (bez „bochenków”, które
    // daje jeden przekrój powtórzony w każdej kolumnie). slope — nachylenie przedniego stoku (wysokość przez promień
    // w przód); back — promień w tył przez wysokość (tylny stok stromszy niż kąt widoku, więc grań rysuje się na tle
    // dalszych gór); pw — kształt garbu (> 1 smuklejszy wierzchołek); spur — żebra i doliny między nimi; fan — żleby
    // od wierzchołka; gul — drobne rynny; rough — skalna faktura; ledge — półki wapienia; scree — piargi.
    const KINDS = {
      hills: { slope: 0.42, back: 1.15, pw: 1, spur: 0.1, fan: 0.045, gul: 0.012, rough: 0.22, ledge: 0, scree: 0.08, veg: 'olive', rock: 'lime', salt: 11 },
      kolonos: { slope: 0.36, back: 1.2, pw: 0.8, spur: 0.07, fan: 0.03, gul: 0.02, rough: 0.2, ledge: 0, scree: 0.05, veg: 'olive', rock: 'lime', salt: 13 },
      ridge: { slope: 0.5, back: 1, pw: 1.05, spur: 0.16, fan: 0.08, gul: 0, rough: 0.3, ledge: 0, scree: 0.2, veg: 'phrygana', rock: 'grey', salt: 7919 },
      massif: { slope: 0.6, back: 0.9, pw: 1, spur: 0.2, fan: 0.1, gul: 0.015, rough: 0.4, ledge: 0.06, scree: 0.4, veg: 'pine', rock: 'lime', salt: 0 },
      cone: { slope: 0.8, back: 0.8, pw: 1.25, spur: 0.16, fan: 0.1, gul: 0.04, rough: 0.6, ledge: 0.4, scree: 0.38, veg: 'bare', rock: 'lime', salt: 17 },
      // równina z gajami oliwnymi (dolina Kefisosu, kotlina pod Akropolem): prawie płaska, między pasmami
      plain: { slope: 0.2, back: 9, pw: 1, spur: 0, fan: 0, gul: 0, rough: 0.12, ledge: 0, scree: 0, veg: 'grove', rock: 'lime', salt: 29 },
      akropol: { slope: 0.6, back: 1, pw: 1, spur: 0, fan: 0, gul: 0, rough: 0.6, ledge: 0, scree: 0, veg: 'maquis', rock: 'lime', salt: 23 },
    };
    // Roślinność: line — górna granica drzew (część wysokości), dens — ile kratek ma drzewo, r — promień korony
    // (część kratki), tree / lite — korona w cieniu i w słońcu, gap — co między koronami (0 ziemia gaju, 1 ściółka lasu),
    // scrub — frygana na otwartym gruncie, soil — ziemia (terra rossa) i sucha trawa na łagodnych stokach,
    // terr — tarasy z murkami, cyp — udział cyprysów, rocky — ile wapiennych wychodni, rockAlt — od jakiej wysokości
    // (część szczytu) skała przeważa nad trawą.
    const FLORA = {
      olive: { earth: [[0.62, 0.48, 0.34], [0.74, 0.67, 0.47]], line: 0.68, dens: 0.7, r: [0.4, 0.22], tree: [0.4, 0.45, 0.32], lite: [0.62, 0.66, 0.48], gap: 0, scrub: 0.32, soil: 1, terr: 1, cyp: 0.07, rocky: 0.6, rockAlt: 0.78 },
      pine: { earth: [[0.62, 0.48, 0.34], [0.78, 0.7, 0.5]], line: 0.97, dens: 0.95, r: [0.5, 0.3], tree: [0.2, 0.28, 0.14], lite: [0.36, 0.44, 0.21], gap: 1, scrub: 0.4, soil: 0.8, terr: 0, cyp: 0.02, rocky: 0.6, rockAlt: 0.8 },
      fir: { earth: [[0.52, 0.46, 0.38], [0.7, 0.66, 0.54]], line: 0.9, dens: 1, r: [0.52, 0.3], tree: [0.13, 0.18, 0.15], lite: [0.19, 0.25, 0.2], gap: 1, scrub: 0.3, soil: 0.6, terr: 0, cyp: 0, rocky: 0.7, rockAlt: 0.84 },
      phrygana: { earth: [[0.66, 0.6, 0.5], [0.78, 0.74, 0.6]], line: 0, dens: 0, r: [0.4, 0.2], tree: [0.3, 0.34, 0.24], lite: [0.4, 0.44, 0.3], gap: 0, scrub: 0.78, soil: 0.85, terr: 0, cyp: 0, rocky: 0.85, rockAlt: 0.62 },
      bare: { earth: [[0.7, 0.63, 0.52], [0.82, 0.77, 0.64]], line: 0.2, dens: 0.75, r: [0.5, 0.3], tree: [0.2, 0.28, 0.14], lite: [0.36, 0.44, 0.21], gap: 1, scrub: 0.25, soil: 0.5, terr: 0, cyp: 0.03, rocky: 1.5, rockAlt: 0.25 },
      grove: { earth: [[0.6, 0.49, 0.35], [0.72, 0.66, 0.46]], line: 1.2, dens: 0.78, r: [0.36, 0.2], tree: [0.36, 0.41, 0.29], lite: [0.6, 0.63, 0.46], gap: 0, scrub: 0.18, soil: 1, terr: 0, cyp: 0.04, rocky: 0.08, rockAlt: 1.5 },
      maquis: { earth: [[0.68, 0.5, 0.36], [0.82, 0.72, 0.52]], line: 0.95, dens: 0.52, r: [0.42, 0.25], tree: [0.21, 0.27, 0.16], lite: [0.33, 0.38, 0.22], gap: 0, scrub: 0.55, soil: 0.75, terr: 0, cyp: 0.1, rocky: 0.5, rockAlt: 0.8 },
    };
    // Skała: wapień (lime), szary wapień Hymettu (grey), marmur Pentelikonu (marble), blada skała szczytów Parnesu (pale).
    const ROCK = { lime: [0.79, 0.75, 0.67], grey: [0.7, 0.69, 0.65], marble: [0.84, 0.82, 0.76], pale: [0.63, 0.6, 0.54] };

    // Plan góry: garby, żebra, żleby i obrys obrazu. Tanie, liczone od razu (obrys potrzebny zastępczemu <image>).
    // o: { x, y — stopa na ekranie, w — połowa szerokości, h — wysokość szczytu nad stopą na ekranie, lean, rs, kind,
    //      veg, rock, slope, flat (0–1: równe wierzchołki grzbietu), violet, quarry (liczba blizn kamieniołomów),
    //      temple (Hefajstejon na szczycie), dist: pola od mapy, sc: skala obrazu, fog, haze, foot (szerokość podgórza),
    //      clip: [od, do] — piksele świata pod linią tylnych krawędzi mapy (y = |x| / 2), na których obraz gaśnie,
    //      rot: obrót garbów w płaszczyźnie gruntu (±π/4 — wzdłuż krawędzi mapy), cut: dalekie góry bez podgórza
    //      (część wysokości, poniżej której obraz jest przezroczysty: jego stopy i tak zasłaniają bliższe pasma) }
    function plan(o) {
      const { x, y, w, h } = o;
      const kind = KINDS[o.kind] ? o.kind : 'massif';
      const KD = KINDS[kind];
      const lean = o.lean || 0;
      const rs = o.rs || RS;
      const sc = o.sc || 1;
      const R = rng(hash32(Math.round(x * 7), Math.round(y * 7), Math.round(w * 13 + h * 17) + KD.salt));
      const n2 = perlin(R);
      const mh = hash32(Math.round(x * 3), Math.round(y * 3), 17);
      const common = {
        kind, rs, x, y, w, h, n2,
        seed: hash32(Math.round(x), Math.round(y), 91) & 0xffff,
        haze: o.haze || 0, dist: o.dist || 0, dk: sc / 64, fog: o.fog || 0, sc, clip: o.clip || null,
        fm: 0.2 + 0.9 * ((mh & 255) / 255), ah: 0.08 + 0.34 * (((mh >>> 8) & 255) / 255), am: 0.66 + 0.4 * (((mh >>> 16) & 255) / 255),
        // korony drzew mają stały rozmiar w świecie (ok. 4 px), tarasy ok. 6 px wysokości
        cs: clamp((o.veg === 'olive' || (!o.veg && KD.veg === 'olive') ? 5 : 4) / sc, 1, 3.2), tp: 6 / sc,
        terr: o.terr ?? 1, veg: FLORA[o.veg] ? o.veg : KD.veg, rock: ROCK[o.rock] || ROCK[KD.rock], violet: o.violet || 0, quarries: [],
        // drobna skalna faktura słabnie z odległością (z daleka „robaczki” zamiast skały)
        rk: clamp(1.6 - (o.dist || 0) / 11, 0, 1),
        // szerokość miękkiego brzegu obrysu (równina rozpływa się w terenie szerzej i nieregularnie)
        fe: kind === 'plain' ? 0.1 : 0.07,
        cut: o.cut || 0,
      };
      if (kind === 'akropol') return akroPlan(o, common);
      const slope = o.slope || KD.slope;
      const flat = clamp(o.flat || 0, 0, 1);
      // Obrót: oś długa garbów (X') może biec wzdłuż krawędzi mapy (±45° w płaszczyźnie gruntu); przód (Y') patrzy
      // wtedy na miasto, jak brzeg kotliny ateńskiej. Bez obrotu przód patrzy na widza.
      const rot = o.rot || 0;
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      // wysokość szczytu: na ekranie h = Z + 0.5 · |Y| (środek garbu za stopą o 0.72 promienia w przód)
      const Zs = h / (1 + (0.36 * cr) / slope);
      const blobs = [];
      // przekrój garbu (ten sam co w steps): kopuła albo stożek z zaokrąglonym wierzchołkiem
      const profP = (b, r) => {
        if (b.cone) {
          const q = (Math.sqrt(r * r + 0.0144) - 0.12) / (Math.sqrt(1.0144) - 0.12);
          return Math.pow(Math.max(0, 1 - q), b.pw) * (1 + 0.35 * q * (1 - q));
        }
        return Math.pow(1 - s3(r), b.pw);
      };
      // garb: X', Y' — środek w układzie obróconym (X' wzdłuż, Y' w przód); Z — wysokość; rl, rr — promień w lewo
      // i w prawo; rf, rb — w przód i w tył; pw — kształt
      const hump = (X, Z, rx, q = {}) => {
        const sl = q.slope || slope;
        const rf = Z / sl;
        const al = q.al || 1;
        const Yr = (q.dy || 0) - 0.72 * rf;
        const b = {
          X: X * cr - Yr * sr, Y: X * sr + Yr * cr, Z, rl: rx * al, rr: rx / al, rf, rb: Z * (q.back || KD.back), pw: q.pw || KD.pw, cone: !!q.cone,
          main: !!q.main, apron: !!q.apron, spurs: [], fk: 2.4 + R() * 1.3, fs: Math.floor(R() * 997), c: cr, s: sr, Xr: X, Yr,
        };
        blobs.push(b);
        return b;
      };
      const Xp = clamp(lean, -0.4, 0.4) * w;
      if (kind === 'ridge') {
        // grzbiet: garby w nierównych odstępach wzdłuż X, zachodzą na siebie — ciągła grań z płytkimi przełęczami;
        // flat: równiejsze wierzchołki i gęściej (Hymettos)
        const n = 3 + Math.floor(R() * 3) + (flat > 0.5 ? 2 : 0);
        const main = Math.floor(R() * n);
        const gaps = [];
        let tot = 0;
        for (let i = 0; i < n - 1; i++) {
          gaps.push(0.6 + R());
          tot += gaps[i];
        }
        let X = (-0.8 + (R() - 0.5) * 0.08) * w;
        for (let i = 0; i < n; i++) {
          const top = i === main;
          const Z = top ? Zs : Zs * lerp(0.5 + R() * 0.38, 0.84 + R() * 0.12, flat);
          const gap = ((gaps[Math.min(i, n - 2)] || 1) / (tot || 1)) * 1.6 * w;
          // garby zachodzą na siebie (odstęp najwyżej ok. 0.55 promienia), więc przełęcze są płytkie
          const rx = Math.max(gap / (0.5 + 0.1 * R()), (Z / slope) * (1.05 + 0.25 * R()));
          hump(X, Z, rx, { main: top, al: 0.8 + R() * 0.4, dy: (R() - 0.5) * 0.3 * (Z / slope), pw: lerp(KD.pw * (0.9 + R() * 0.3), 0.62, flat) });
          if (i < n - 1) X += gaps[i] / tot * 1.6 * w;
        }
      } else if (kind === 'massif' || kind === 'cone') {
        // masyw (Parnes) albo stożek (Likabettos, Pentelikon): główny szczyt i ramiona różnej wysokości
        const cone = kind === 'cone';
        const rx = Math.max(w, (Zs / slope) * (cone ? 1 : 1.15));
        hump(Xp, Zs, rx, { main: true, cone, al: 1 - lean * 0.6, pw: cone ? KD.pw : KD.pw * (0.9 + R() * 0.25) });
        for (const side of [-1, 1]) {
          if (R() < (cone ? 0.6 : 0.85)) {
            const Z = Zs * (cone ? 0.3 + R() * 0.25 : 0.4 + R() * 0.42);
            hump(Xp + side * rx * (0.45 + R() * 0.4), Z, rx * (0.42 + R() * 0.3), { al: side < 0 ? 1.2 : 0.83, dy: (R() - 0.3) * 0.35 * (Z / slope), slope: slope * (0.75 + R() * 0.3), cone });
          }
        }
        if (!cone && R() < 0.55) {
          const sd = R() < 0.5 ? -1 : 1;
          hump(Xp + sd * rx * (0.22 + R() * 0.12), Zs * (0.8 + R() * 0.12), rx * 0.55, { dy: -0.12 * (Zs / slope) });
        }
      } else {
        // wzgórza i Kolonos: kopuła, czasem jedna–dwie niższe obok
        const rx = Math.max(w, (Zs / slope) * 1.1);
        hump(Xp, Zs, rx, { main: true, al: 1 - lean * 0.6 });
        if (kind === 'hills') {
          for (const side of [-1, 1]) {
            if (R() < 0.62) {
              const Z = Zs * (0.38 + R() * 0.36);
              hump(Xp + side * rx * (0.5 + R() * 0.4), Z, rx * (0.45 + R() * 0.3), { dy: (R() - 0.4) * 0.45 * (Z / slope) });
            }
          }
        }
      }
      // szerokie, niskie podgórze: sąsiednie góry zlewają się w jedno pasmo (równina go nie ma: sama jest płaska)
      if (kind !== 'plain') {
        let a = Infinity;
        let b = -Infinity;
        for (const q of blobs) {
          a = Math.min(a, q.Xr - q.rl);
          b = Math.max(b, q.Xr + q.rr);
        }
        const foot = o.foot || 1.25;
        const M = blobs[0];
        const ap = hump((a + b) / 2, Zs * 0.2, ((b - a) / 2) * foot, { slope: slope * 0.42, back: KD.back * 1.6, pw: 1.15, apron: true });
        const Yr = M.Yr * 0.7;
        ap.X = ap.Xr * cr - Yr * sr;
        ap.Y = ap.Xr * sr + Yr * cr;
        ap.Yr = Yr;
      }
      // żebra od garbów (kąt 0 — w stronę widza), głównie na przednich i bocznych stokach
      const Zt = Zs;
      for (const b of blobs) {
        if (b.apron || b.Z < 0.3 * Zt) continue;
        const n = (kind === 'hills' || kind === 'kolonos' ? 2 : 3) + Math.floor(R() * 3);
        for (let i = 0; i < n; i++) {
          b.spurs.push({ th: (R() - 0.5) * 3.7, w: 0.05 + R() * 0.07, r0: 0.05 + R() * 0.2, r1: 0.55 + R() * 0.42, a: 0.55 + R() * 0.45 });
        }
      }
      // blizny kamieniołomów marmuru na przednim stoku głównego garbu (Pentelikon)
      const quarries = [];
      {
        const M = blobs[0];
        for (let i = 0; i < (o.quarry || 0); i++) {
          const th = (R() - 0.55) * 1.3;
          const r = 0.3 + R() * 0.32;
          const Xq = M.Xr + Math.sin(th) * r * (th < 0 ? M.rl : M.rr);
          const Yq = M.Yr + Math.cos(th) * r * M.rf;
          quarries.push({
            X: Xq * cr - Yq * sr, Y: Xq * sr + Yq * cr, c: cr, s: sr,
            rx: (0.05 + R() * 0.04) * M.rl, ry: (0.035 + R() * 0.03) * M.rf, cut: (0.012 + R() * 0.01) * Zs,
          });
        }
      }
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let top = Infinity;
      for (const b of blobs) {
        // obrys obróconego garbu (zapas: największy promień w każdą stronę)
        const ra = Math.max(b.rl, b.rr);
        const rb2 = Math.max(b.rf, b.rb);
        const ex = Math.sqrt((ra * cr) ** 2 + (rb2 * sr) ** 2);
        const ey = Math.sqrt((ra * sr) ** 2 + (rb2 * cr) ** 2);
        b.x0 = rot ? b.X - ex : b.X - b.rl;
        b.x1 = rot ? b.X + ex : b.X + b.rr;
        b.y0 = rot ? b.Y - ey : b.Y - b.rb;
        b.y1 = rot ? b.Y + ey : b.Y + b.rf;
        b.k = 0.14 * Math.min(b.Z, Zs * 0.6) + 1;
        minX = Math.min(minX, b.x0);
        maxX = Math.max(maxX, b.x1);
        minY = Math.min(minY, b.y0);
        maxY = Math.max(maxY, b.y1);
        // najwyższy punkt na ekranie (0.5 · Y − Z): po promieniach garbu, z zapasem na rzeźbę
        for (let j = 0; j < 24; j++) {
          const a = (j / 24) * Math.PI * 2;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          for (let i = 0; i <= 10; i++) {
            const r = i / 10;
            const u = r * ca * (ca < 0 ? b.rl : b.rr);
            const v = r * sa * (sa > 0 ? b.rf : b.rb);
            const Yg = b.Y + u * b.s + v * b.c;
            top = Math.min(top, 0.5 * Yg - b.Z * profP(b, r) * 1.12);
          }
        }
      }
      const M = blobs[0];
      const X0 = Math.floor(minX) - 2;
      const NX = Math.ceil(maxX - X0) + 3;
      const Yf0 = Math.ceil(maxY) + 3;
      const NY = Yf0 - Math.floor(minY) + 3;
      const sx0 = x + X0;
      const sy0 = y + top - 2 - (o.temple ? 0.42 * h : 0);
      const CW = Math.ceil(NX * rs);
      const CH = Math.ceil((y + 0.5 * Yf0 + 2 - sy0) * rs);
      const Yc = -M.Y + 0.5 * M.rb;
      const P = Object.assign(common, { Ws: Math.max(w, M.rf), Yc, Zp: Zs, blobs, quarries, X0, NX, NY, Yf0, sx0, sy0, CW, CH });
      if (o.temple) {
        // Hefajstejon: dorycki peripteros 6 × 13 kolumn, dłuższym bokiem wzdłuż gy, na wyrównanym szczycie
        P.temple = { X: M.X, Y: M.Y + 0.06 * M.rf, z: Zs * 0.97, L: 1.02 / sc, Wd: 0.46 / sc, s: 1 / sc };
      }
      return P;
    }

    // Akropol: stół skalny wydłużony wzdłuż gx (na ekranie w prawo w dół), górna połowa urwisk prawie pionowa, niżej
    // stoki z czerwonawych łupków; na płaskowyżu budowle (rysowane na gotowym obrazie, od tyłu do przodu).
    // Układ: u wzdłuż gx, v wzdłuż gy, w polach od środka płaskowyżu; X = 32(u − v), Y = 32(u + v).
    function akroPlan(o, common) {
      const { x, y, h } = o;
      const rs = common.rs;
      const Hp = h * 0.8; // płaskowyż nad stopą (px)
      const ak = { Lu: 3.9, Lv: 1.55, Hp, Dc: 0.46, c1: 0.16, c2: 1.35, bastion: [-3.86, 0.4, -3.3, 1.2] };
      const umax = ak.Lu + ak.c1 * 1.3 + ak.c2 * 1.2 + 0.5;
      const vmax = ak.Lv + ak.c1 * 1.3 + ak.c2 * 1.2 + 0.5;
      const XR = 32 * (umax + vmax);
      const X0 = Math.floor(-XR) - 2;
      const NX = Math.ceil(2 * XR) + 5;
      const Yf0 = Math.ceil(XR) + 3;
      const NY = Yf0 + Math.ceil(XR) + 3;
      const top = Hp * 1.06 + 46; // budowle i grot Promachos
      const sx0 = x + X0;
      const sy0 = y - 0.5 * XR - top - 4;
      const CW = Math.ceil(NX * rs);
      const CH = Math.ceil((y + 0.5 * Yf0 + 2 - sy0) * rs);
      const zPl = (u) => Hp * (1 + 0.05 * (u / ak.Lu)); // płaskowyż lekko wznosi się na wschód
      // budowle (u0, u1, v0, v1 w polach; wysokości w px)
      const B = {
        pina: { u0: -3.6, u1: -3.06, v0: -0.98, v1: -0.46 },
        propy: { u0: -3.36, u1: -2.78, v0: -0.44, v1: 0.48 },
        swing: { u0: -3.5, u1: -3.06, v0: 0.48, v1: 0.8 },
        nike: { u0: -3.74, u1: -3.46, v0: 0.82, v1: 1.04 },
        prom: { u: -2.2, v: -0.32 },
        erech: { u0: -1.62, u1: -0.66, v0: -1.18, v1: -0.72 },
        kory: { u0: -1.48, u1: -1.2, v0: -0.72, v1: -0.54 },
        parth: { u0: -0.25, u1: 2.15, v0: 0.04, v1: 1.08 },
        odeion: { u0: 4.05, u1: 4.95, v0: 2.5, v1: 3.4 },
        theater: { u: 3.05, v: 1.95, r: 0.52 },
        brau: { u0: -2.45, u1: -1.55, v0: 0.62, v1: 0.9 },
        chalk: { u0: -1.35, u1: -0.5, v0: 0.6, v1: 0.98 },
        altar: { u0: -0.32, u1: -0.02, v0: -0.98, v1: -0.74 },
      };
      // grot włóczni Promachos: posąg 22 px na cokole 4 px, włócznia do 1.3 wysokości posągu
      const pz = zPl(B.prom.u) + 4 + 22 * 1.3;
      const gX = 32 * (B.prom.u - B.prom.v) + 2.2;
      const gY = 32 * (B.prom.u + B.prom.v);
      const glint = [x + gX, y + 0.5 * gY - pz];
      return Object.assign(common, {
        Zp: Hp, Yc: XR * 0.6, W: XR, Ws: XR, Wc: XR, Xc: 0, Xp: 0, peaks: [], spurs: [], quarries: [], ak, B, glint,
        minX: X0, maxX: X0 + NX, X0, NX, NY, Yf0, sx0, sy0, CW, CH, dk: 1 / 256, cs: 2.6,
      });
    }

    // Obraz góry: RGBA o wymiarach CW x CH. Generator: oddaje sterowanie co kilka wierszy pola wysokości
    // i co kilka kolumn obrazu — Worker przechodzi go od razu do końca, strona (zapas bez Workera) w krótkich kawałkach.
    function* steps(P) {
      const { y, Ws, n2, Yc, Zp, X0, NX, Yf0, sy0, CW, CH, seed } = P;
      // Wiersze pola wysokości co FY jednostek w głąb: na ekranie głębia jest skrócona o połowę, więc przy rzadkich
      // pikselach obrazu (rs ≤ 1.3) co drugi wiersz wystarcza (zAt i tak łączy sąsiednie wiersze liniowo).
      const FY = P.rs <= 1.3 && P.kind !== 'akropol' ? 2 : 1;
      const NY = Math.ceil(P.NY / FY);
      const RSm = P.rs;
      const KD = KINDS[P.kind];
      const FL = FLORA[P.veg];
      const RC = P.rock;
      const AK = P.kind === 'akropol';
      const ak = P.ak;
      const TP = P.temple || null;
      // Garby: wysokość to gładkie maksimum garbów; zapamiętujemy dwa najsilniejsze (od nich żebra i żleby,
      // na przełęczy przenikają się bez szwu). BX, BY — położenie względem garbu (promień 1 na brzegu).
      const BL = P.blobs || [];
      const NB = BL.length;
      let A1 = -1;
      let A2 = -1;
      let C1 = 0;
      let C2 = 0;
      let BX = 0;
      let BY = 0;
      const bnorm = (b, X, Y) => {
        const dx = X - b.X;
        const dy = Y - b.Y;
        const u = dx * b.c + dy * b.s;
        const w = dy * b.c - dx * b.s;
        BX = u / (u < 0 ? b.rl : b.rr);
        BY = w / (w > 0 ? b.rf : b.rb);
        return Math.sqrt(BX * BX + BY * BY);
      };
      // przekrój garbu: kopuła (płaski wierzch i łagodna stopa) albo stożek z zaokrąglonym wierzchołkiem
      const TIP = 0.12;
      const TIPN = Math.sqrt(1 + TIP * TIP) - TIP;
      const prof = (b, r) => {
        if (b.cone) {
          const q = (Math.sqrt(r * r + TIP * TIP) - TIP) / TIPN;
          return Math.pow(Math.max(0, 1 - q), b.pw) * (1 + 0.35 * q * (1 - q));
        }
        return Math.pow(1 - s3(r), b.pw);
      };
      let FPV = 0; // jak głęboko wewnątrz obrysu góry (1 − promień garbu, największy): stąd krycie stopy
      const baseAt = (X, Y) => {
        let z = 0;
        A1 = -1;
        A2 = -1;
        C1 = 0;
        C2 = 0;
        FPV = 0;
        for (let k = 0; k < NB; k++) {
          const b = BL[k];
          if (X <= b.x0 || X >= b.x1 || Y <= b.y0 || Y >= b.y1) continue;
          const r = bnorm(b, X, Y);
          if (r >= 1) continue;
          if (1 - r > FPV) FPV = 1 - r;
          const c = b.Z * prof(b, r);
          // Gładkie maksimum garbów. Promień łączenia maleje do zera, gdy któraś wysokość jest bliska zera: inaczej na
          // brzegu obrysu garbu (c → 0) wysokość skakała o k/4 i u stóp rysowała się ciemna kreska (uskok).
          const ke = Math.min(b.k, 2 * Math.min(z, c));
          z = ke > 0.01 ? smax(z, c, ke) : Math.max(z, c);
          if (b.apron) continue;
          if (c > C1) {
            C2 = C1;
            A2 = A1;
            C1 = c;
            A1 = k;
          } else if (c > C2) {
            C2 = c;
            A2 = k;
          }
        }
        return z;
      };
      // żebra garbu (promieniście od wierzchołka): 1 na osi żebra, 0 między żebrami
      const spurOf = (b, r, th) => {
        let s = 0;
        for (const sp of b.spurs) {
          let d = th - sp.th;
          if (d > Math.PI) d -= 2 * Math.PI;
          else if (d < -Math.PI) d += 2 * Math.PI;
          if (d > 1.3 || d < -1.3) continue;
          const pd = (r * Math.sin(d)) / sp.w;
          if (pd > 3 || pd < -3) continue;
          s += sp.a * Math.exp(-pd * pd) * ss(sp.r0, sp.r0 + 0.12, r) * (1 - ss(sp.r1 - 0.2, sp.r1, r));
        }
        return Math.min(1, s);
      };
      // Żleby od wierzchołka garbu: wachlarz sektorów; każdy żleb zaczyna się i kończy na innym promieniu, u góry
      // wąski, w dół szerszy, część rozwidla się u góry; głębokość zależna od numeru sektora (jak kuluary Antyku).
      const fanOf = (b, r, th, nz) => {
        const fu = th * b.fk + nz;
        const fs = Math.floor(fu);
        const hh = hash32(fs + b.fs, seed, 13);
        const ts = 0.08 + 0.4 * (((hh >>> 8) & 255) / 255);
        const te = ts + 0.2 + 0.3 * (((hh >>> 16) & 255) / 255);
        if (r <= ts || r >= te) return 0;
        const al = (r - ts) / (te - ts);
        let u = Math.abs(fu - fs - 0.5) * 2;
        if ((hh >>> 24) & 1) u = lerp(Math.abs(u * 2 - 1), u, ss(0.15, 0.55, al));
        const wd = 0.36 + 0.44 * ss(0, 0.8, al);
        const p = Math.max(0, 1 - u / wd);
        return p * p * (3 - 2 * p) * (0.25 + 0.75 * ((hh & 255) / 255)) * ss(ts, ts + 0.1, r) * (1 - ss(te - 0.14, te, r));
      };
      // Akropol: odległość od brzegu płaskowyżu (w polach, ujemna w środku) i szerokość urwiska w danym miejscu.
      let AE = 0;
      let AC1 = 0;
      const akroE = (u, v) => {
        const Lv = ak.Lv * (0.72 + 0.28 * ss(-1, -0.35, u / ak.Lu)) * (1 - 0.08 * ss(0.55, 1, u / ak.Lu));
        const q = Math.pow(Math.pow(Math.abs(u) / ak.Lu, 2.6) + Math.pow(Math.abs(v) / Lv, 2.6), 1 / 2.6);
        let e = (q - 1) * Math.min(Lv, ak.Lu * 0.5);
        const [bu0, bv0, bu1, bv1] = ak.bastion;
        e = Math.min(e, Math.max(bu0 - u, u - bu1, bv0 - v, v - bv1));
        return e + 0.07 * n2(u * 1.7 + 40, v * 1.7 + 40) + 0.025 * n2(u * 5 + 60, v * 5 + 60);
      };
      const akroH = (X, Y) => {
        const u = (X + Y) / 64;
        const v = (Y - X) / 64;
        const e = akroE(u, v);
        AE = e;
        const Hp = ak.Hp * (1 + 0.05 * (u / ak.Lu));
        AC1 = ak.c1 * (0.7 + 0.6 * (0.5 + 0.5 * n2(u * 1.3 + 9, v * 1.3 + 9)));
        // mur Kimona: parapet z ciosów na krawędzi płaskowyżu (od południa i od wschodu, od strony widza)
        if (e <= 0.004 && e > -0.065 && (v > -0.3 || u > 2.7) && u > -3.3) return Hp + 2.6;
        if (e <= 0) return Hp + 0.5 * n2(u * 3 + 5, v * 3 + 5) * ss(0, -0.25, e);
        // od zachodu podejście łagodniejsze (Święta Droga do Propylejów): niższe urwisko
        const Dc = ak.Dc * Hp * (0.55 + 0.45 * ss(-0.95, -0.7, u / ak.Lu));
        if (e < AC1) return Hp - Dc * Math.pow(ss(0, AC1, e), 0.55);
        const zl = Hp - Dc;
        const c2 = ak.c2 * (0.8 + 0.4 * (0.5 + 0.5 * n2(u * 0.9 + 19, v * 0.9 + 19)));
        const t = (e - AC1) / c2;
        if (t >= 1) return 0;
        let z = zl * Math.pow(1 - s3(t), 1.1);
        // żebra i żleby na stokach
        z *= 1 + 0.12 * n2(u * 2.1 + 70, v * 2.1 + 70) * ss(0, 0.25, t) + 0.05 * n2(u * 6 + 80, v * 6 + 80);
        return Math.max(0, z);
      };
      let VAL = 0; // „żlebowość” ostatniego punktu (piargi, jęzory lasu, mgła)
      let TER = 0; // ściana tarasu (murek) w ostatnim punkcie
      const height = (X, Y) => {
        VAL = 0;
        TER = 0;
        if (AK) return akroH(X, Y);
        let z = baseAt(X, Y);
        if (z <= 0.05 || A1 < 0) return Math.max(0, z);
        // pod progiem dalekiej góry (cut) obraz i tak jest przezroczysty: sama gładka bryła wystarczy
        if (P.cut > 0 && z < P.cut * 0.26 * Zp) return z;
        const v = 0.5 * Y - z;
        // żebra, doliny między nimi i żleby od dwóch najsilniejszych garbów
        const w2 = C1 > 0 && A2 >= 0 ? 0.5 * ss(0.72, 1, C2 / C1) : 0;
        // kręty bieg żlebów: wolny szum o małej amplitudzie (szybki dawał krótkie, wijące się „robaczki”)
        const nz = 0.45 * n2(X / (0.3 * Ws) + 7, Y / (0.3 * Ws) + 7) + 0.1 * n2(X / 23 + 17, Y / 23 + 17);
        let sp = 0;
        let fn = 0;
        let rr = 0;
        for (let q = 0; q < (w2 > 0 ? 2 : 1); q++) {
          const b = BL[q ? A2 : A1];
          const r = bnorm(b, X, Y);
          // kąt od wierzchołka (0 — w stronę widza), lekko kręty
          const th = Math.atan2(BX, BY) + 0.18 * n2(r * 2.4 + b.fs, BX * 1.1 + 9.7) * ss(0.05, 0.4, r);
          const wq = q ? w2 : 1 - w2;
          sp += wq * spurOf(b, r, th);
          fn += wq * fanOf(b, r, th, nz);
          rr += wq * r;
        }
        const mid = ss(0.05, 0.3, rr) * (1 - ss(0.8, 1, rr));
        // doliny między żebrami: stok niżej w połowie wysokości, na osi żebra pełny
        z *= 1 - KD.spur * mid * (1 - sp);
        z *= 1 - KD.fan * fn;
        // drobne rynny w dół stoku, płatami (wolny szum), nie na całej ścianie
        let gl = 0;
        if (KD.gul > 0) {
          const wv = n2(X / 23 + 5, v / 23 + 5) * 0.9;
          const g1 = rid(n2(X / (Ws * 0.14) + wv * 2.2, v / (Ws * 0.3) + 2.5));
          const gp = ss(-0.3, 0.35, n2(X / (Ws * 0.5) + 200, v / (Ws * 0.3) + 200));
          gl = Math.pow(1 - g1, 1.4) * gp * mid;
          z *= 1 - KD.gul * gl;
        }
        VAL = clamp(fn * 0.9 + gl * 0.5 + (1 - sp) * mid * 0.25, 0, 1);
        // falowanie stoków (garby średniej skali) i skalna faktura
        z *= 1 + 0.06 * n2(X / (0.38 * Ws) + 60, Y / (0.38 * Ws) + 60) + 0.03 * n2(X / 17 + 80, v / 17 + 80);
        if (KD.rough * P.rk > 0.04) {
          const rd = rid(n2(X / 9 + 20, v / 9 + 20)) * 0.6 + rid(n2(X / 4 + 40, v / 4 + 40)) * 0.4;
          z += Zp * 0.02 * KD.rough * P.rk * (rd - 0.55) * Math.sqrt(Math.max(0, z) / Zp);
        }
        // półki wapienia w górnej, skalistej części
        if (KD.ledge > 0) {
          const tp = 8 + 6 * (0.5 + 0.5 * n2(X / 37 + 80, 2.5));
          const ph = 1.2 * n2(X / 19 + 140, v / 27 + 140);
          const q = z / tp + ph;
          const fq = q - Math.floor(q);
          const tz = (Math.floor(q) + ss(0.55, 0.95, fq) * 0.7 + fq * 0.3 - ph) * tp;
          z = lerp(z, tz, 0.4 * KD.ledge * ss(0.25, 0.55, z / Zp) * (1 - ss(0.92, 1, z / Zp)) * (0.6 + 0.8 * Math.max(0, n2(X / 15 + 160, v / 15 + 160))));
        }
        // tarasy z murkami pod gajami oliwnymi (niżej na stoku, płatami): płaskie stopnie i krótkie strome murki
        if (FL.terr * P.terr > 0) {
          const za = z / Zp;
          const tm = FL.terr * P.terr * ss(0.04, 0.12, za) * (1 - ss(0.42, 0.6, za)) * ss(-0.1, 0.35, n2(X / 47 + 260, Y / 33 + 260));
          if (tm > 0.01) {
            const tp = P.tp;
            const tph = 0.6 * n2(X / 53 + 230, Y / 61 + 0.5); // poziomy tarasów idą po warstwicach
            const q = z / tp + tph;
            const fq = q - Math.floor(q);
            const tz = (Math.floor(q) + ss(0.8, 0.97, fq) * 0.88 + fq * 0.12 - tph) * tp;
            z = lerp(z, tz, 0.7 * tm);
            TER = tm * ss(0.76, 0.84, fq) * (1 - ss(0.95, 1, fq));
          }
        }
        // wyrobiska kamieniołomów: stopnie wcięte w stok
        for (const qq of P.quarries) {
          const dxq = ((X - qq.X) * qq.c + (Y - qq.Y) * qq.s) / qq.rx;
          const dyq = ((Y - qq.Y) * qq.c - (X - qq.X) * qq.s) / qq.ry;
          const ins = 1 - (dxq * dxq + dyq * dyq);
          if (ins > 0) {
            const cut = qq.cut * ss(0, 0.35, ins);
            const st = 3.2 / P.sc;
            const zq = Math.floor((z - cut) / st) * st;
            z = lerp(z - cut, zq, 0.75 * ss(0, 0.3, ins));
          }
        }
        // wyrównany szczyt pod świątynią: owalny, łagodnie przechodzi w stok (bez kanciastego stołu)
        if (TP) {
          const du = ((X - TP.X) + (Y - TP.Y)) / 64 / (TP.Wd * 0.75);
          const dv = ((Y - TP.Y) - (X - TP.X)) / 64 / (TP.L * 0.68);
          const dd = Math.sqrt(du * du + dv * dv);
          if (dd < 2.2) z = lerp(z, Math.min(TP.z, Math.max(z, TP.z - 2.5 * TP.s)), ss(2.2, 0.85, dd));
        }
        return Math.max(0, z);
      };
      // pole wysokości co 1 px mapy; wiersz j to Y = Yf0 - j (Y > 0 przed linią podstawy, ujemne w głąb)
      const Zg = new Float32Array(NX * NY);
      const Vg = new Float32Array(NX * NY);
      const Fg = AK ? null : new Float32Array(NX * NY);
      const Tg = FL.terr * P.terr > 0 ? new Float32Array(NX * NY) : null;
      for (let j = 0; j < NY; j++) {
        const Y = Yf0 - j * FY;
        for (let i = 0; i < NX; i++) {
          const k = j * NX + i;
          Zg[k] = height(X0 + i, Y);
          Vg[k] = VAL;
          if (Fg) Fg[k] = FPV;
          if (Tg) Tg[k] = TER;
        }
        if ((j & 3) === 3) yield;
      }
      // Kotliny (do mgły): wysokość uśredniona w poprzek stoku minus wysokość punktu.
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
      const gIdx = (X, Y) => {
        const i = Math.round(X - X0);
        const j = Math.round((Yf0 - Y) / FY);
        return i < 0 || j < 0 || i >= NX || j >= NY ? -1 : j * NX + i;
      };
      const hollowAt = (X, Y, Z) => {
        const k = gIdx(X, Y);
        return k < 0 ? 0 : Hb[k] - Z;
      };
      const valAt = (X, Y) => {
        const k = gIdx(X, Y);
        return k < 0 ? 0 : Vg[k];
      };
      const fpAt = (X, Y) => {
        const k = gIdx(X, Y);
        return k < 0 ? 0 : Fg[k];
      };
      const terAt = (X, Y) => {
        if (!Tg) return 0;
        const k = gIdx(X, Y);
        return k < 0 ? 0 : Tg[k];
      };
      const zAt = (X, Y) => {
        const fx = X - X0;
        const fy = (Yf0 - Y) / FY;
        const i = Math.floor(fx);
        const j = Math.floor(fy);
        if (i < 0 || j < 0 || i >= NX - 1 || j >= NY - 1) return 0;
        const u = fx - i;
        const v = fy - j;
        const k = j * NX + i;
        return (Zg[k] * (1 - u) + Zg[k + 1] * u) * (1 - v) + (Zg[k + NX] * (1 - u) + Zg[k + NX + 1] * u) * v;
      };
      // Cienie rzucane: słońce z prawej, w każdym wierszu od prawej „linia horyzontu”, potem miękki półcień.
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
        const fy = (Yf0 - Y) / FY;
        const i = Math.floor(fx);
        const j = Math.floor(fy);
        if (i < 0 || j < 0 || i >= NX - 1 || j >= NY - 1) return 1;
        const u = fx - i;
        const v = fy - j;
        const k = j * NX + i;
        return (Sg[k] * (1 - u) + Sg[k + 1] * u) * (1 - v) + (Sg[k + NX] * (1 - u) + Sg[k + NX + 1] * u) * v;
      };
      const out = [0, 0, 0, 0];
      const L = SUN;
      let MAT = 0; // 1 — płaskowyż Akropolu albo szczyt pod świątynią (tam kładą się cienie budowli)
      // Korony drzew i kępy: krople na siatce z drgnięciem (sx, sy — położenie na obrazie w pikselach mapy, korony
      // są okrągłe na ekranie), oświetlone z prawej. Wynik: CR = [jasność, rodzaj, cień na ziemi, trafienie].
      const CR = [0, 0, 0, 0];
      const crowns = (sx, sy, cs, dens, r0, r1, cypP, salt) => {
        const cx0 = Math.floor(sx / cs);
        const cy0 = Math.floor(sy / cs);
        let bestY = -1e9;
        let lit = 0;
        let kind = 0;
        let shd = 0;
        for (let a = -1; a <= 1; a++) {
          for (let b = -1; b <= 1; b++) {
            const hh = hash32(cx0 + a, cy0 + b, salt + seed);
            if (((hh >>> 4) & 255) / 255 >= dens) continue;
            const cyp = ((hh >>> 12) & 255) / 255 < cypP;
            const ccx = (cx0 + a + 0.15 + ((hh & 255) / 255) * 0.7) * cs;
            const ccy = (cy0 + b + 0.15 + (((hh >>> 8) & 255) / 255) * 0.7) * cs;
            const r = cs * (r0 + (((hh >>> 16) & 255) / 255) * r1);
            // cyprys: wąskie, wysokie wrzeciono (stopa w środku kratki)
            const rx = cyp ? r * 0.5 : r;
            const ry = cyp ? r * 1.9 : r;
            const cyc = cyp ? ccy - ry * 0.8 : ccy;
            const dx = (sx - ccx) / rx;
            const dy = (sy - cyc) / ry;
            const d2 = dx * dx + dy * dy * 1.15;
            if (d2 < 1) {
              if (ccy > bestY) {
                bestY = ccy;
                const nzc = Math.sqrt(1 - Math.min(1, d2));
                lit = clamp(dx * 0.7 - dy * 0.35 + nzc * 0.45, 0, 1);
                kind = cyp ? 256 : (hh >>> 24) & 255;
              }
            } else {
              // cień korony na ziemi: w lewo i trochę w dół (słońce z prawej)
              const ex = (sx - (ccx - r * 0.75)) / (r * 1.15);
              const ey = (sy - (ccy + r * 0.45)) / (r * 0.62);
              const e2 = ex * ex + ey * ey;
              if (e2 < 1) shd = Math.max(shd, 1 - e2);
            }
          }
        }
        CR[0] = lit;
        CR[1] = kind;
        CR[2] = shd;
        CR[3] = bestY > -1e8 ? 1 : 0;
      };
      // barwa punktu stoku
      const shade = (X, Y, Z, sx, sy) => {
        MAT = 0;
        // poza obrysem i pod progiem dalekich gór (cut) piksel i tak jest przezroczysty: bez liczenia barwy
        if (!AK && ((P.cut > 0 && Z < P.cut * 0.3 * Zp) || fpAt(X, Y) < 0.012)) {
          out[3] = 0;
          return out;
        }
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
        const val = valAt(X, Y);
        const vp = n2(X / 4.2 + 50, Y / 3.1 + 50);
        // --- skała: wapień, ciepłe i chłodne plamy, pasy warstw, drobna faktura
        let ar = RC[0];
        let ag = RC[1];
        let ab = RC[2];
        if (big > 0) {
          ar += big * 0.05;
          ab -= big * 0.06;
        } else {
          ar += big * 0.06;
          ag += big * 0.04;
          ab += big * 0.03;
        }
        const strata = 0.92 + 0.08 * Math.sin((Z + big * 14 + mid * 4) * 0.42);
        const rk = strata * (0.9 + 0.1 * mid + 0.07 * fine) * (slope > 0.62 ? 0.9 : 1);
        ar *= rk;
        ag *= rk;
        ab *= rk;
        // rdzawe zacieki na ścianach
        const rust = ss(0.25, 0.55, n2(X / 6 + 120, Z / 9 + 120)) * ss(0.35, 0.6, slope) * (AK ? 0.42 : 0.2);
        ar = lerp(ar, 0.65, rust);
        ag = lerp(ag, 0.48, rust);
        ab = lerp(ab, 0.33, rust);
        let flora = FL;
        let soilK = FL.soil;
        let treeLine = FL.line;
        let wall = 0;
        let cave = 0;
        let theater = 0;
        if (AK) {
          // Akropol: płaskowyż (jasna skała i ubita ziemia), urwiska z wapienia, mur Kimona u góry urwiska od strony
          // widza, niżej czerwonawe łupki z makią, oliwkami i sosnami; teatr Dionizosa — jasny wachlarz na stoku.
          const u = (X + Y) / 64;
          const v = (Y - X) / 64;
          akroH(X, Y);
          const e = AE;
          const Hp = ak.Hp * (1 + 0.05 * (u / ak.Lu));
          if (Z > Hp + 1 && e > -0.07 && e <= 0.006) {
            // parapet muru: jasny poros, wierzch w słońcu
            wall = 1;
            ar = 0.82;
            ag = 0.75;
            ab = 0.6;
            treeLine = 0;
            soilK = 0;
          } else if (e <= 0.02) {
            MAT = 1;
            // skała płaskowyżu: jasny wapień z wychodniami, ubita ziemia na ścieżkach, ciemne szczeliny
            const pv = n2(u * 2.2 + 300, v * 2.2 + 300) + 0.5 * n2(u * 7 + 320, v * 7 + 320);
            const g2 = ss(-0.5, 0.5, pv);
            ar = lerp(0.8, 0.74, g2) + fine * 0.04;
            ag = lerp(0.76, 0.67, g2) + fine * 0.04;
            ab = lerp(0.68, 0.55, g2) + fine * 0.03;
            if ((hash32(Math.round(sx * 1.4), Math.round(sy * 1.1), 43) & 31) === 0) {
              ar *= 0.82;
              ag *= 0.82;
              ab *= 0.84;
            }
            treeLine = 0;
            soilK = 0;
          } else if (e < AC1 * 1.05) {
            // urwisko; mur Kimona z ciosów (8 px) wzdłuż krawędzi od strony widza
            if (Z > Hp - 8 && v > -0.2 && u > -3.3) {
              wall = 1;
              const course = (Z % 2.2) / 2.2;
              const joint = (Math.floor(Z / 2.2) & 1 ? X + 3 : X) % 6;
              ar = 0.8;
              ag = 0.72;
              ab = 0.57;
              if (course < 0.22 || joint < 0.7) {
                ar *= 0.78;
                ag *= 0.78;
                ab *= 0.8;
              }
            } else {
              ar = 0.77 + fine * 0.03 + big * 0.03;
              ag = 0.71 + fine * 0.03;
              ab = 0.6 + fine * 0.02 - big * 0.03;
              // rdzawe i ochrowe zacieki (pionowo) i warstwy wapienia (poziomo)
              const st = ss(0.15, 0.6, n2(X / 2.6 + 40, Z / 30 + 40)) * 0.55;
              ar = lerp(ar, 0.68, st);
              ag = lerp(ag, 0.5, st);
              ab = lerp(ab, 0.35, st);
              const bed = Math.sin((Z + 3 * n2(X / 17 + 50, 3.3)) * 0.75);
              if (bed > 0.82) {
                ar *= 0.86;
                ag *= 0.86;
                ab *= 0.88;
              }
              // groty w zachodniej części urwisk (z lewej)
              if (u < -1 && u > -3.4) cave = ss(0.35, 0.55, n2(u * 4 + 90, Z / 9 + 90)) * ss(Hp - 6, Hp - 18, Z) * ss(Hp * 0.5, Hp * 0.62, Z);
            }
            treeLine = 0;
            soilK = 0;
          } else {
            // łupki: czerwonawa, rdzawa ziemia
            const sv = n2(u * 3 + 400, v * 3 + 400);
            ar = lerp(0.6, 0.52, ss(-0.4, 0.4, sv));
            ag = lerp(0.48, 0.42, ss(-0.4, 0.4, sv));
            ab = lerp(0.37, 0.32, ss(-0.4, 0.4, sv));
            const T = P.B.theater;
            const du = u - T.u;
            const dv = v - T.v;
            const tr = Math.hypot(du, dv);
            if (tr < T.r && dv < 0.12 && Math.abs(du) < T.r * 0.98) {
              // widownia na stoku: ziemne tarasy z drewnianymi ławami, rzędy po łuku; orchestra na dole
              theater = ss(T.r, T.r * 0.88, tr) * ss(0.12, 0.0, dv);
              ar = lerp(ar, 0.74, theater);
              ag = lerp(ag, 0.64, theater);
              ab = lerp(ab, 0.48, theater);
            }
            flora = FLORA.maquis;
            treeLine = 0.95;
          }
        }
        // piargi pod urwiskami
        if (!AK) {
          const scree = clamp(ss(0.5, 0.15, alt) * ss(0.18, 0.42, slope) * ss(0.82, 0.55, slope) * ss(-0.15, 0.35, mid) + val * ss(0.62, 0.3, alt) * ss(0.2, 0.5, slope) * 0.9, 0, 1) * KD.scree;
          ar = lerp(ar, 0.8 + fine * 0.05, scree * 0.55);
          ag = lerp(ag, 0.77 + fine * 0.05, scree * 0.55);
          ab = lerp(ab, 0.69 + fine * 0.05, scree * 0.55);
        }
        // --- grunt: sucha, złota trawa i terra rossa (Attyka późnym latem); wapień tylko w wychodniach — częściej
        // wyżej i na stromiznach, z ciemnymi szczelinami
        if (soilK > 0) {
          const sn = n2(X / 9 + 330, Y / 7 + 330) + 0.5 * n2(X / 3.4 + 350, Y / 2.6 + 350);
          const g = ss(-0.45, 0.35, sn);
          const [e0, e1] = flora.earth;
          let sr = lerp(e0[0], e1[0], g) + fine * 0.03;
          let sg = lerp(e0[1], e1[1], g) + fine * 0.03;
          let sb = lerp(e0[2], e1[2], g) + fine * 0.02;
          if (AK) {
            sr = lerp(ar, sr, 0.55);
            sg = lerp(ag, sg, 0.55);
            sb = lerp(ab, sb, 0.55);
          }
          const on = n2(X / 14 + 370, Y / 11 + 370) + 0.35 * n2(X / 5 + 390, Y / 4 + 390);
          const expo = AK ? ss(0.5, 0.75, slope) : clamp(ss(0.15, 0.55, on * 0.75 + (alt - flora.rockAlt) * 1.4 + (slope - 0.3) * 2.2) * flora.rocky + val * 0.25, 0, 1);
          const sk = soilK * (1 - expo) * (theater ? 0 : 1);
          const crack = expo > 0.3 && ((hash32(Math.round(sx * 1.3), Math.round(sy * 0.9), 41) & 15) === 0) ? 0.72 : 1;
          ar = lerp(ar * crack, sr, sk);
          ag = lerp(ag * crack, sg, sk);
          ab = lerp(ab * crack, sb, sk);
        }
        // --- frygana i tymianek: niskie, szarozielone kępy na otwartym gruncie (plamami)
        const scrub = flora.scrub * ss(0.86, 0.45, slope) * (0.5 + 0.5 * ss(-0.4, 0.5, n2(X / 7 + 210, Y / 6 + 210))) * (wall || theater || MAT === 1 ? 0 : 1);
        if (scrub > 0.03) {
          crowns(sx, sy, P.cs * 0.6, scrub, 0.42, 0.25, 0, 141);
          if (CR[3]) {
            const k2 = 0.8 + 0.42 * CR[0];
            ar = lerp(ar, 0.5 * k2, 0.85);
            ag = lerp(ag, 0.53 * k2, 0.85);
            ab = lerp(ab, 0.38 * k2, 0.85);
          } else if (CR[2] > 0) {
            const k2 = 1 - 0.22 * CR[2];
            ar *= k2;
            ag *= k2;
            ab *= k2;
          }
        }
        // --- tarasy z murkami (jasny kamień, pod nim cień)
        const ter = terAt(X, Y);
        if (ter > 0.05) {
          ar = lerp(ar, 0.78 + fine * 0.04, ter * 0.75);
          ag = lerp(ag, 0.74 + fine * 0.04, ter * 0.75);
          ab = lerp(ab, 0.65 + fine * 0.03, ter * 0.75);
        }
        // --- kamieniołomy marmuru (Pentelikon): jasne ściany wyrobisk (stopnie daje rzeźba stoku), pod nimi hałdy
        let quarry = 0;
        let spoil = 0;
        for (const q of P.quarries) {
          const dxq = ((X - q.X) * q.c + (Y - q.Y) * q.s) / q.rx;
          const dyq = ((Y - q.Y) * q.c - (X - q.X) * q.s) / q.ry;
          const nq = 0.3 * n2(X / 4 + q.X, Y / 4 + 77);
          const inside = 1 - (dxq * dxq + dyq * dyq) - nq;
          if (inside > 0) quarry = Math.max(quarry, ss(0, 0.3, inside));
          // języki odłamków w dół stoku, czyli w przód
          else if (dyq > 0.6 && dyq < 3.4 && Math.abs(dxq) < 0.5 * (1 - (dyq - 0.6) * 0.18)) spoil = Math.max(spoil, ss(3.4, 1.2, dyq) * ss(0.5, 0.15, Math.abs(dxq) + 0.15 * nq));
        }
        if (quarry > 0 || spoil > 0) {
          const qm = quarry * 0.8 + spoil * 0.45;
          ar = lerp(ar, 0.86, qm);
          ag = lerp(ag, 0.84, qm);
          ab = lerp(ab, 0.78, qm);
        }
        // --- drzewa: korony do linii (falistej, wyżej w żlebach), nie na urwiskach; gaje rzadkie, lasy gęste
        let tl = 1;
        let vegM = 0;
        if (treeLine > 0 && !wall && !theater && quarry < 0.35) {
          const line = treeLine + big * 0.08 + vp * 0.06 + clamp(curv, -2, 4) * 0.02 + val * 0.08;
          let veg = ss(line + 0.1, line - 0.1, alt) * ss(0.84, 0.5, slope) * (1 - quarry);
          veg = clamp(veg * (0.85 + 0.45 * (vp + 0.25)), 0, 1);
          if (veg > 0.02) {
            const forest = flora.gap === 1;
            crowns(sx, sy, P.cs, forest ? flora.dens : flora.dens * veg, flora.r[0], flora.r[1], flora.cyp, 77);
            let vr;
            let vg;
            let vb;
            if (CR[3]) {
              const cyp = CR[1] === 256;
              const k2 = cyp ? 0.75 : 0.85 + 0.12 * ((CR[1] & 7) / 7);
              vr = (cyp ? 0.13 : lerp(flora.tree[0], flora.lite[0], CR[0])) * k2;
              vg = (cyp ? 0.2 : lerp(flora.tree[1], flora.lite[1], CR[0])) * k2;
              vb = (cyp ? 0.13 : lerp(flora.tree[2], flora.lite[2], CR[0])) * k2;
              tl = 0.82 + 0.4 * CR[0];
              const m = forest ? veg : 1;
              ar = lerp(ar, vr, m);
              ag = lerp(ag, vg, m);
              ab = lerp(ab, vb, m);
              tl = lerp(1, tl, m);
              vegM = forest ? veg : 0.6;
            } else if (forest) {
              // szczelina: ziemia w cieniu koron
              const m = veg * 0.85;
              ar = lerp(ar, 0.29, m);
              ag = lerp(ag, 0.28, m);
              ab = lerp(ab, 0.2, m);
              tl = lerp(1, 0.6, m);
              vegM = veg;
            } else if (CR[2] > 0) {
              const k2 = 1 - 0.28 * CR[2];
              ar *= k2;
              ag *= k2;
              ab *= k2;
            }
          }
        }
        // sucha, płowa łąka u samych stóp (jak pastwisko na mapie)
        const dryF = ss(0.13, 0.0, alt + vp * 0.04) * 0.8 * (AK ? 0.6 : 1);
        ar = lerp(ar, 0.64 + big * 0.04, dryF);
        ag = lerp(ag, 0.59 + big * 0.03, dryF);
        ab = lerp(ab, 0.41, dryF);
        // światło: słońce z prawej (z cieniem rzucanym), niebo z góry, okluzja w żlebach; pod lasem gładsza normalna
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
        const lam = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) * lerp(1, shAt(X, Y), P.dist > 12 ? 0.55 : 1);
        const amb = 0.3 + 0.22 * nz;
        const bo = AK && slope > 0.5 ? 0.22 * (1 - nz) : 0; // jasne urwisko Akropolu w cieniu odbija światło z ziemi
        const ao = clamp(1 - curv * 0.1 * (1 - 0.7 * vegM), 0.62, 1.12) * tl * (1 - 0.75 * cave);
        let cr = ar * (SUNC[0] * lam + SKY[0] * amb + BOUNCE[0] * bo) * ao;
        let cg = ag * (SUNC[1] * lam + SKY[1] * amb + BOUNCE[1] * bo) * ao;
        let cb = ab * (SUNC[2] * lam + SKY[2] * amb + BOUNCE[2] * bo) * ao;
        // fiolet w cieniach (Hymettos)
        if (P.violet > 0) {
          const vk = P.violet * (1 - Math.min(1, lam * 1.6));
          cr = lerp(cr, VIOLET[0] * (cr + cg + cb) / 2.2, vk);
          cg = lerp(cg, VIOLET[1] * (cr + cg + cb) / 2.2, vk);
          cb = lerp(cb, VIOLET[2] * (cr + cg + cb) / 2.2, vk);
        }
        // lekka mgiełka: cała góra trochę za powietrzem (Attyka: przejrzyściej niż w Lakonii)
        const hz = 0.06 + 0.05 * alt;
        cr = lerp(cr, MIST[0], hz);
        cg = lerp(cg, MIST[1], hz);
        cb = lerp(cb, MIST[2], hz);
        // Powietrze: im dalej od mapy, tym bledziej i chłodniej; mgła tylko w kotlinach (jak w Antyku).
        const vv = 0.5 * Y - Z;
        const dpx = P.dist - Y * P.dk * (0.2 + 0.8 * ss(0.12, 0.6, alt));
        const patch = ss(-0.35, 0.45, n2(X / 43 + 300, Y / 21 + 300));
        let mist = 0;
        if (P.fog > 0) {
          const hol = ss(0, 0.03, hollowAt(X, Y, Z) / Zp) * ss(-0.55 * Yc, -0.2 * Yc, Y);
          if (hol > 0) {
            const cut = 0.06 + 0.22 * (0.5 + 0.5 * n2(X / 12 + 400, vv / 8 + 400)) + 0.12 * hol;
            const pX = ss(-0.1, 0.4, n2(X / (0.8 * Ws) + 600, vv / (0.5 * Ws) + 600));
            mist = P.fog * P.fm * 3.5 * hol * (1 - ss(0, cut, alt)) * pX * (0.6 + 0.6 * val);
          }
        }
        const air = airA(dpx) * P.am * (1 - P.ah * alt) * (0.86 + 0.24 * patch) + mist + P.haze;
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
        // stopa: Akropol — ostatnie ~11 px wysokości przechodzi w teren; pozostałe góry są kryte w całym obrysie,
        // a miękko (z poszarpanym brzegiem) gaśnie tylko zewnętrzny pas obrysu — także niskie podgórze i równina
        if (AK) out[3] = ss(0.3, 10 + 4 * (0.5 + 0.5 * n2(X / 6 + 90, Y / 4 + 90)), Z) * 255;
        else {
          const e0 = 0.01 + P.fe * (0.5 + 0.5 * n2(X / 7 + 90, Y / 5 + 90)) + 0.6 * P.fe * Math.max(0, n2(X / 41 + 130, Y / 37 + 130));
          // dalekie góry bez płaskiego podgórza: ich stopy i tak zasłaniają bliższe pasma, a w lukach widać teren
          out[3] = ss(e0, e0 + 0.13 + P.fe, fpAt(X, Y)) * ss(0.2, 2.5, Z) * (P.cut > 0 ? ss(P.cut * 0.3, P.cut, alt) : 1) * 255;
        }
        if (TP && MAT === 0 && Z > TP.z - 1.5 && slope < 0.2) MAT = 1;
        return out;
      };
      // Obraz: dla każdej kolumny marsz od przodu w głąb; bliższy stok zasłania dalszy. Na stromych miejscach
      // (urwiska, ściany) każdy wiersz dostaje własny punkt stoku — bez pionowych pasów jednej barwy.
      const img = new ImageData(CW, CH);
      const Dd = img.data;
      const M = P.B || TP ? new Uint8Array(CW * CH) : null;
      const dY = 0.5 / RSm / 1.1;
      const yBack = Yf0 - (NY - 2) * FY;
      const put = (r, cx, c) => {
        const k = (r * CW + cx) * 4;
        Dd[k] = c[0];
        Dd[k + 1] = c[1];
        Dd[k + 2] = c[2];
        Dd[k + 3] = c[3];
        if (M) M[r * CW + cx] = MAT;
      };
      for (let cx = 0; cx < CW; cx++) {
        const X = X0 + (cx + 0.5) / RSm;
        let horizon = -1;
        let top = -1;
        let topF = 0;
        let pY = 0;
        let pFr = 0;
        let have = false;
        for (let Y = Yf0; Y >= yBack; Y -= dY) {
          const Z = zAt(X, Y);
          if (Z <= 0.05) {
            have = false;
            continue;
          }
          const fr = (y + 0.5 * Y - Z - sy0) * RSm;
          const row = Math.floor(fr);
          if (horizon < 0) horizon = Math.min(CH, Math.floor((y + 0.5 * Y - sy0) * RSm) + 1);
          if (row >= horizon) {
            pY = Y;
            pFr = fr;
            have = true;
            continue;
          }
          const r0 = Math.max(0, row);
          if (have && horizon - r0 > 2 && pFr > fr + 0.5) {
            const step = Math.max(1, Math.ceil((horizon - r0) / 40));
            for (let r = horizon - 1; r >= r0; r -= step) {
              const t = clamp((r + 0.5 - fr) / (pFr - fr), 0, 1);
              const Yr = Y + t * (pY - Y);
              const c = shade(X, Yr, zAt(X, Yr), cx / RSm, (r + 0.5) / RSm);
              for (let q = 0; q < step && r - q >= r0; q++) put(r - q, cx, c);
            }
          } else {
            const c = shade(X, Y, Z, cx / RSm, fr / RSm);
            for (let r = r0; r < horizon; r++) put(r, cx, c);
          }
          horizon = r0;
          top = horizon;
          topF = fr - row;
          pY = Y;
          pFr = fr;
          have = true;
          if (horizon === 0) break;
        }
        // wygładzenie sylwetki: górny piksel kolumny częściowo przezroczysty
        if (top > 0) Dd[(top * CW + cx) * 4 + 3] *= 1 - topF;
        if ((cx & 7) === 7) yield;
      }
      // budowle na gotowym obrazie (Akropol, Hefajstejon)
      if (AK) {
        akroBuild(P, Dd, M, CW, CH, (u, v) => zAt(32 * (u - v), 32 * (u + v)));
        yield;
      } else if (TP) {
        hephBuild(P, Dd, M, CW, CH);
        yield;
      }
      // Podstawa obrazu jest pozioma, a tylne krawędzie mapy ukośne: pod linią krawędzi (y = |x| / 2) obraz gaśnie.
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

    // ---------- budowle: wielokąty wypukłe na obrazie (brzeg wygładzony odległością od krawędzi) ----------
    // ref: (X, Y) punktu u = v = 0; u, v w polach, z w px. Światło jak na skale: słońce, niebo, odbicie od ziemi;
    // mgiełka wg odległości od mapy. Ściany: +u (prawa, w słońcu), +v (lewa, w cieniu).
    function builder(P, D, M, CW, CH, refX, refY, scale = 1) {
      const { rs, X0, y, sy0 } = P;
      const proj = (u, v, z) => [(refX + 32 * (u - v) * scale - X0) * rs, (y + 0.5 * (refY + 32 * (u + v) * scale) - z * scale - sy0) * rs];
      const air = Math.min(0.9, airA(P.dist) * P.am * (1 - P.ah * 0.9) + P.haze);
      const fr0 = clamp((P.dist - 3) / 15, 0, 1);
      const HZ = [0, 1, 2].map((i) => (HAZE[i] + (HAZE_FAR[i] - HAZE[i]) * fr0) / 255);
      const light = (n) => {
        const l = Math.hypot(n[0], n[1], n[2]);
        const nx = n[0] / l;
        const ny = n[1] / l;
        const nz = n[2] / l;
        const lam = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]);
        const amb = 0.3 + 0.22 * nz;
        const bo = 0.34 * (1 - nz);
        return [SUNC[0] * lam * 0.86 + SKY[0] * amb + BOUNCE[0] * bo, SUNC[1] * lam * 0.86 + SKY[1] * amb + BOUNCE[1] * bo, SUNC[2] * lam * 0.86 + SKY[2] * amb + BOUNCE[2] * bo];
      };
      const C = [0, 0, 0, 1];
      // barwa: albedo · światło · k, potem mgiełka
      const col = (alb, Lt, k = 1, a = 1) => {
        C[0] = lerp(Math.min(1, alb[0] * Lt[0] * k), HZ[0], air);
        C[1] = lerp(Math.min(1, alb[1] * Lt[1] * k), HZ[1], air);
        C[2] = lerp(Math.min(1, alb[2] * Lt[2] * k), HZ[2], air);
        C[3] = a;
        return C;
      };
      // wielokąt (punkty obrazu), fr(px, py) → barwa [r, g, b, a] (0–1) albo null; keep(k) — czy wolno malować piksel
      function fill(pts, fr, keep = null) {
        let x0 = 1e9;
        let y0 = 1e9;
        let x1 = -1e9;
        let y1 = -1e9;
        for (const p of pts) {
          if (p[0] < x0) x0 = p[0];
          if (p[0] > x1) x1 = p[0];
          if (p[1] < y0) y0 = p[1];
          if (p[1] > y1) y1 = p[1];
        }
        x0 = Math.max(0, Math.floor(x0 - 1));
        y0 = Math.max(0, Math.floor(y0 - 1));
        x1 = Math.min(CW - 1, Math.ceil(x1 + 1));
        y1 = Math.min(CH - 1, Math.ceil(y1 + 1));
        const n = pts.length;
        let area = 0;
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          area += a[0] * b[1] - b[0] * a[1];
        }
        if (Math.abs(area) < 1e-6) return;
        const sg = area > 0 ? 1 : -1;
        const E = [];
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          const ex = b[0] - a[0];
          const ey = b[1] - a[1];
          const l = Math.hypot(ex, ey) || 1;
          E.push(a[0], a[1], (sg * ex) / l, (sg * ey) / l);
        }
        for (let py = y0; py <= y1; py++) {
          for (let px = x0; px <= x1; px++) {
            const qx = px + 0.5;
            const qy = py + 0.5;
            let dm = 1e9;
            for (let i = 0; i < E.length; i += 4) {
              const d = E[i + 2] * (qy - E[i + 1]) - E[i + 3] * (qx - E[i]);
              if (d < dm) dm = d;
            }
            if (dm <= -0.5) continue;
            const k = py * CW + px;
            if (keep && !keep(k)) continue;
            const c = fr(qx, qy);
            if (!c) continue;
            const a = Math.min(1, dm + 0.5) * c[3];
            if (a <= 0) continue;
            const o = k * 4;
            const oa = D[o + 3] / 255;
            const na = a + oa * (1 - a);
            const w = a / na;
            D[o] = D[o] * (1 - w) + c[0] * 255 * w;
            D[o + 1] = D[o + 1] * (1 - w) + c[1] * 255 * w;
            D[o + 2] = D[o + 2] * (1 - w) + c[2] * 255 * w;
            D[o + 3] = na * 255;
          }
        }
      }
      // równoległobok p0 + s·(p1 − p0) + t·(p3 − p0): punkty i odwrotne odwzorowanie (s, t) dla piksela
      const ST = [0, 0];
      function para(p0, p1, p3) {
        const e1x = p1[0] - p0[0];
        const e1y = p1[1] - p0[1];
        const e2x = p3[0] - p0[0];
        const e2y = p3[1] - p0[1];
        const det = e1x * e2y - e1y * e2x || 1e-6;
        return {
          pts: [p0, p1, [p1[0] + e2x, p1[1] + e2y], p3],
          st(qx, qy) {
            const dx = qx - p0[0];
            const dy = qy - p0[1];
            ST[0] = (dx * e2y - dy * e2x) / det;
            ST[1] = (e1x * dy - e1y * dx) / det;
            return ST;
          },
        };
      }
      // ściana bryły: 'v' — przy v = v1 (u od u0 do u1), 'u' — przy u = u1 (v od v1 do v0); fr(s, t, px, py)
      function wall(side, u0, u1, v0, v1, z0, z1, fr) {
        const F = side === 'v'
          ? para(proj(u0, v1, z0), proj(u1, v1, z0), proj(u0, v1, z1))
          : para(proj(u1, v1, z0), proj(u1, v0, z0), proj(u1, v1, z1));
        fill(F.pts, (qx, qy) => {
          const st = F.st(qx, qy);
          return fr(clamp(st[0], 0, 1), clamp(st[1], 0, 1) * (z1 - z0), qx, qy);
        });
      }
      const NU = [1, 1, 0];
      const NV = [-1, 1, 0];
      const NT = [0, 0, 1];
      const LU = light(NU);
      const LV = light(NV);
      const LT = light(NT);
      // prosta bryła: wierzch i dwie widoczne ściany jednej barwy (z drobnym ziarnem)
      function box(u0, u1, v0, v1, z0, z1, alb, o = {}) {
        const kt = o.kt ?? 1;
        wall('v', u0, u1, v0, v1, z0, z1, (s, t) => col(alb, LV, (o.kv ?? 1) * (t < 0.8 && o.ao ? 0.86 : 1)));
        wall('u', u0, u1, v0, v1, z0, z1, (s, t) => col(alb, LU, (o.ku ?? 1) * (t < 0.8 && o.ao ? 0.9 : 1)));
        if (o.top !== false) fill([proj(u0, v0, z1), proj(u1, v0, z1), proj(u1, v1, z1), proj(u0, v1, z1)], () => col(o.topAlb || alb, LT, kt));
      }
      // cień budowli na płaskowyżu: obrys podstawy i jego przesunięcie w stronę przeciwną do słońca
      function shadow(u0, u1, v0, v1, z0, Hh, k = 0.5) {
        if (!M) return;
        const dX = (-SUN[0] / SUN[2]) * Hh;
        const dY = (-SUN[1] / SUN[2]) * Hh;
        const du = (dX + dY) / 64;
        const dv = (dY - dX) / 64;
        const base = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
        const all = [];
        for (const [u, v] of base) {
          all.push(proj(u, v, z0));
          all.push(proj(u + du, v + dv, z0));
        }
        // otoczka wypukła (monotoniczny łańcuch)
        all.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const cross = (o2, a, b) => (a[0] - o2[0]) * (b[1] - o2[1]) - (a[1] - o2[1]) * (b[0] - o2[0]);
        const lo = [];
        for (const p of all) {
          while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
          lo.push(p);
        }
        const up = [];
        for (let i = all.length - 1; i >= 0; i--) {
          const p = all[i];
          while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
          up.push(p);
        }
        const hull = lo.slice(0, -1).concat(up.slice(0, -1));
        const SH = [0.16, 0.15, 0.17, k];
        fill(hull, () => SH, (kk) => M[kk] === 1);
      }
      return { proj, fill, para, wall, box, shadow, col, light, LU, LV, LT, NU, NV };
    }

    // Marmur pentelicki (ciepły, nie biel papieru), dach marmurowy, polichromia stonowana.
    const MARBLE = [0.86, 0.84, 0.79];
    const MARBLE_D = [0.8, 0.77, 0.71];
    const POROS = [0.8, 0.72, 0.56];
    const BLUE = [0.2, 0.32, 0.47];
    const TRIG = [0.16, 0.22, 0.31];
    const RED = [0.6, 0.25, 0.16];
    const GOLD = [0.85, 0.7, 0.36];
    const TILE = [0.73, 0.4, 0.24];
    const BRONZE = [0.36, 0.26, 0.16];
    const BRONZE_L = [0.6, 0.48, 0.3];

    // Kolumnada ściany: s — 0..1 wzdłuż ściany, t — px od dołu; n kolumn (oś co (1 − 2m) / (n − 1) od marginesu m),
    // hw — połowa grubości trzonu (część ściany), Hc — wysokość kolumn, E — belkowanie; dor — dorycki (tryglify)
    // albo joński (fascie i fryz z ciemnego wapienia). Między kolumnami cień ganku i ściany celli.
    function colonnade(B, Lt, lit, s, t, n, m, hw, Hc, E, dor) {
      if (t >= Hc) {
        const q = (t - Hc) / E;
        if (q > 0.84) return B.col(MARBLE, Lt, 1.06); // gzyms
        if (q > 0.78) return B.col(MARBLE, Lt, 0.62); // cień pod gzymsem (mutule)
        if (q > 0.42) {
          if (!dor) return B.col([0.36, 0.34, 0.33], Lt, 1); // fryz z wapienia eleuzyńskiego
          // tryglify nad każdą kolumną i nad środkiem przęsła
          const g = (s - m) / ((1 - 2 * m) / (n - 1)) * 2 + 0.5;
          const fg = g - Math.floor(g);
          return fg < 0.36 ? B.col(TRIG, Lt, 1) : B.col(MARBLE, Lt, 0.98);
        }
        if (q > 0.36) return B.col(dor ? MARBLE : MARBLE_D, Lt, dor ? 0.9 : 0.85); // tenia
        return B.col(MARBLE, Lt, dor ? 1 : 1 - 0.08 * Math.floor(q / 0.12)); // architraw (joński: trzy fascie)
      }
      const step = (1 - 2 * m) / (n - 1);
      const g = (s - m) / step;
      const i = Math.round(g);
      const off = (s - (m + clamp(i, 0, n - 1) * step)) / (hw || 0.01);
      const cap = t > Hc - (dor ? 1.4 : 1.1);
      const w = cap ? 1.35 : 1 - 0.06 * (t / Hc); // entaza: trzon zwęża się ku górze
      if (Math.abs(off) < w) {
        // trzon: walec oświetlony z prawej
        const k = lit ? 0.7 + 0.32 * off / w : 0.86 + 0.16 * off / w;
        return B.col(MARBLE, Lt, cap ? k * 1.04 : k);
      }
      // prześwit: w głębi ściana celli w cieniu ganku
      return B.col([0.62, 0.58, 0.52], B.LV, lit ? 0.62 : 0.55);
    }
    // Dach dwuspadowy: kalenica wzdłuż 'u' albo 'v'; marmurowe (Akropol) albo z terakoty płyty i gąsiory w rzędach;
    // fronton z błękitnym tympanonem i jasnymi sylwetkami rzeźb na widocznym końcu; akroteria.
    function gable(B, u0, u1, v0, v1, z1, hr, axis, o = {}) {
      const alb = o.alb || MARBLE;
      const ov = o.ov ?? 0.03;
      const rows = o.rows || 2.4; // odstęp rzędów dachówek (px świata)
      if (axis === 'u') {
        const vm = (v0 + v1) / 2;
        const a = 32 * (vm - v0 + ov);
        const nN = [hr, -hr, 2 * a];
        const nS = [-hr, hr, 2 * a];
        const lN = B.light(nN);
        const lS = B.light(nS);
        const len = 32 * Math.SQRT2 * (u1 - u0 + 2 * ov);
        // tylna połać (płn.), potem przednia (płd.)
        const FN = B.para(B.proj(u0 - ov, vm, z1 + hr), B.proj(u1 + ov, vm, z1 + hr), B.proj(u0 - ov, v0 - ov, z1 - 0.5));
        B.fill(FN.pts, (qx, qy) => {
          const st = FN.st(qx, qy);
          const tl = (st[0] * len) / rows;
          return B.col(alb, lN, 0.92 + 0.1 * (tl - Math.floor(tl) < 0.4 ? 1 : 0));
        });
        const FS = B.para(B.proj(u0 - ov, v1 + ov, z1 - 0.5), B.proj(u1 + ov, v1 + ov, z1 - 0.5), B.proj(u0 - ov, vm, z1 + hr));
        B.fill(FS.pts, (qx, qy) => {
          const st = FS.st(qx, qy);
          const tl = (st[0] * len) / rows;
          const eave = st[1] < 0.12 ? 0.9 : 1; // antefiksy i okap
          const ridge = st[1] > 0.94 ? 1.08 : 1;
          return B.col(alb, lS, (0.9 + 0.12 * (tl - Math.floor(tl) < 0.4 ? 1 : 0)) * eave * ridge);
        });
        // fronton od +u
        if (o.ped !== false) pediment(B, B.proj(u1 + ov * 0.5, v1 + ov, z1 - 0.5), B.proj(u1 + ov * 0.5, v0 - ov, z1 - 0.5), B.proj(u1 + ov * 0.5, vm, z1 + hr), B.LU, o);
      } else {
        const um = (u0 + u1) / 2;
        const a = 32 * (um - u0 + ov);
        const nE = [hr, hr, 2 * a];
        const nW = [-hr, -hr, 2 * a];
        const lE = B.light(nE);
        const lW = B.light(nW);
        const len = 32 * Math.SQRT2 * (v1 - v0 + 2 * ov);
        const FW = B.para(B.proj(u0 - ov, v1 + ov, z1 - 0.5), B.proj(um, v1 + ov, z1 + hr), B.proj(u0 - ov, v0 - ov, z1 - 0.5));
        B.fill(FW.pts, (qx, qy) => {
          const st = FW.st(qx, qy);
          const tl = (st[1] * len) / rows;
          return B.col(alb, lW, 0.92 + 0.1 * (tl - Math.floor(tl) < 0.4 ? 1 : 0));
        });
        const FE = B.para(B.proj(u1 + ov, v1 + ov, z1 - 0.5), B.proj(u1 + ov, v0 - ov, z1 - 0.5), B.proj(um, v1 + ov, z1 + hr));
        B.fill(FE.pts, (qx, qy) => {
          const st = FE.st(qx, qy);
          const tl = (st[0] * len) / rows;
          const eave = st[1] < 0.12 ? 0.9 : 1;
          const ridge = st[1] > 0.94 ? 1.08 : 1;
          return B.col(alb, lE, (0.9 + 0.12 * (tl - Math.floor(tl) < 0.4 ? 1 : 0)) * eave * ridge);
        });
        if (o.ped !== false) pediment(B, B.proj(u0 - ov, v1 + ov * 0.5, z1 - 0.5), B.proj(u1 + ov, v1 + ov * 0.5, z1 - 0.5), B.proj(um, v1 + ov * 0.5, z1 + hr), B.LV, o);
      }
    }
    // Fronton (trójkąt a–b–c, c to szczyt): gzyms marmurowy, tympanon błękitny z jasnymi plamami rzeźb (bez twarzy).
    function pediment(B, a, b, c, Lt, o = {}) {
      const ex = b[0] - a[0];
      const ey = b[1] - a[1];
      const fx = c[0] - a[0];
      const fy = c[1] - a[1];
      const det = ex * fy - ey * fx || 1e-6;
      const fig = o.figs ?? 7;
      B.fill([a, b, c], (qx, qy) => {
        const dx = qx - a[0];
        const dy = qy - a[1];
        const s = (dx * fy - dy * fx) / det; // wzdłuż podstawy
        const t = (ex * dy - ey * dx) / det; // ku szczytowi
        const edge = Math.min(t, (1 - s - t * 0.5) * 2, (s - t * 0.5) * 2);
        if (edge < 0.16 || t < 0.12) return B.col(MARBLE, Lt, 1.02);
        if (o.plain) return B.col(MARBLE_D, Lt, 0.92);
        // sylwetki rzeźb: jasne owale wzdłuż podstawy, wyższe w środku
        const xs = s + t * 0.5 - 0.5; // −0.5..0.5 od środka
        const hgt = 0.62 * (1 - Math.abs(xs) * 1.8);
        const fi = Math.floor((xs + 0.5) * fig);
        const fc = ((fi + 0.5) / fig) - 0.5;
        const dd = Math.abs(xs - fc) * fig;
        if (t < hgt && dd < 0.32) return B.col(MARBLE, Lt, 0.95);
        return B.col(BLUE, Lt, 1);
      });
      // akroterion w szczycie
      B.fill([[c[0] - 1.4, c[1] + 0.5], [c[0] + 1.4, c[1] + 0.5], [c[0], c[1] - 2.2]], () => B.col(GOLD, Lt, 1));
    }
    // Świątynia: krepidoma, kolumnada na widocznych bokach, belkowanie, dach z frontonem na widocznym końcu.
    // T: { u0, u1, v0, v1, z0, steps, stepH, Hc, E, hr, axis, nu (kolumny na boku +u), nv (na boku +v), dor, hw }
    function temple(B, T) {
      const { u0, u1, v0, v1, z0 } = T;
      let z = z0;
      const inS = T.stepIn ?? 0.03;
      for (let i = 0; i < T.steps; i++) {
        const d = (T.steps - 1 - i) * inS;
        B.box(u0 - d, u1 + d, v0 - d, v1 + d, z, z + T.stepH, T.stepAlb || [0.74, 0.75, 0.74], { kt: 1.04, kv: 0.92 });
        z += T.stepH;
      }
      const zc = z + T.Hc + T.E;
      const wv = (side, n) => B.wall(side, u0, u1, v0, v1, z, zc, (s, t) => colonnade(B, side === 'u' ? B.LU : B.LV, side === 'u', s, t, n, T.m ?? 0.04, (T.hw ?? 0.45) * (1 - 2 * (T.m ?? 0.04)) / (n - 1) / 2, T.Hc, T.E, T.dor));
      wv('v', T.nv);
      wv('u', T.nu);
      gable(B, u0, u1, v0, v1, zc, T.hr, T.axis, T);
      return zc + T.hr;
    }

    // Akropol: cienie, potem budowle od tyłu do przodu; posąg Promachos z grotem (błysk to <path class="glint">).
    function akroBuild(P, D, M, CW, CH, zUV) {
      const B = builder(P, D, M, CW, CH, 0, 0);
      const { ak, B: L } = P;
      const zPl = (u) => ak.Hp * (1 + 0.05 * (u / ak.Lu));
      const zp = (b) => zPl((b.u0 + b.u1) / 2) + 0.4;
      // cienie budowli na płaskowyżu (padają w lewo)
      B.shadow(L.pina.u0, L.pina.u1, L.pina.v0, L.pina.v1, zp(L.pina), 11, 0.42);
      B.shadow(L.propy.u0, L.propy.u1, L.propy.v0, L.propy.v1, zp(L.propy), 19, 0.42);
      B.shadow(L.erech.u0, L.erech.u1, L.erech.v0, L.erech.v1, zp(L.erech), 15, 0.42);
      B.shadow(L.parth.u0, L.parth.u1, L.parth.v0, L.parth.v1, zp(L.parth), 26, 0.45);
      B.shadow(L.prom.u - 0.04, L.prom.u + 0.04, L.prom.v - 0.04, L.prom.v + 0.04, zPl(L.prom.u), 22, 0.4);
      B.shadow(L.brau.u0, L.brau.u1, L.brau.v0, L.brau.v1, zp(L.brau), 8, 0.36);
      B.shadow(L.chalk.u0, L.chalk.u1, L.chalk.v0, L.chalk.v1, zp(L.chalk), 8, 0.36);
      // Pinakoteka (skrzydło północne Propylejów): niższa, z dachem dwuspadowym
      {
        const b = L.pina;
        const z0 = zp(b);
        B.box(b.u0, b.u1, b.v0, b.v1, z0, z0 + 9, MARBLE, { top: false, ao: true });
        gable(B, b.u0, b.u1, b.v0, b.v1, z0 + 9, 2.6, 'u', { ped: true, plain: true, ov: 0.02 });
      }
      // Propyleje: środkowy dorycki heksastylos (fronton od wschodu), ściany boczne gładkie
      {
        const b = L.propy;
        const z0 = zp(b);
        B.box(b.u0 - 0.03, b.u1 + 0.03, b.v0 - 0.03, b.v1 + 0.03, z0, z0 + 2, [0.74, 0.75, 0.74], { kt: 1.04 });
        const zt = z0 + 2 + 12 + 4;
        B.wall('v', b.u0, b.u1, b.v0, b.v1, z0 + 2, zt, (s, t) => (t > 12 ? colonnade(B, B.LV, false, s, t, 2, 0.1, 0.1, 12, 4, true) : B.col(MARBLE, B.LV, 0.95 - 0.04 * ((Math.floor(t / 1.6) & 1)))));
        B.wall('u', b.u0, b.u1, b.v0, b.v1, z0 + 2, zt, (s, t) => colonnade(B, B.LU, true, s, t, 6, 0.06, 0.036, 12, 4, true));
        gable(B, b.u0, b.u1, b.v0, b.v1, zt, 3.6, 'u', { figs: 0, plain: true });
      }
      // skrzydło południowe
      {
        const b = L.swing;
        const z0 = zp(b);
        B.box(b.u0, b.u1, b.v0, b.v1, z0, z0 + 8, MARBLE, { top: false, ao: true });
        B.wall('u', b.u0, b.u1, b.v0, b.v1, z0, z0 + 8, (s, t) => colonnade(B, B.LU, true, s, t, 3, 0.12, 0.07, 6, 2, true));
        gable(B, b.u0, b.u1, b.v0, b.v1, z0 + 8, 2, 'u', { plain: true, ov: 0.02 });
      }
      // świątyńka Ateny Nike na bastionie (jońska, 4 kolumny od wschodu)
      {
        const b = L.nike;
        const z0 = zp(b) + 1;
        B.box(b.u0 - 0.02, b.u1 + 0.02, b.v0 - 0.02, b.v1 + 0.02, z0 - 1, z0 + 1, [0.74, 0.75, 0.74]);
        B.wall('v', b.u0, b.u1, b.v0, b.v1, z0 + 1, z0 + 7.5, (s, t) => (t > 5.5 ? colonnade(B, B.LV, false, s, t, 2, 0.1, 0.1, 5.5, 2, false) : B.col(MARBLE, B.LV, 0.94)));
        B.wall('u', b.u0, b.u1, b.v0, b.v1, z0 + 1, z0 + 7.5, (s, t) => colonnade(B, B.LU, true, s, t, 4, 0.1, 0.07, 5.5, 2, false));
        gable(B, b.u0, b.u1, b.v0, b.v1, z0 + 7.5, 1.8, 'u', { figs: 3, ov: 0.015 });
      }
      // Atena Promachos: posąg z ciemnego brązu z włócznią i tarczą, na cokole
      {
        const { u, v } = L.prom;
        const z0 = zPl(u);
        B.box(u - 0.05, u + 0.05, v - 0.05, v + 0.05, z0, z0 + 4, POROS, { kt: 1.02 });
        const [bx, by] = B.proj(u, v, z0 + 4);
        const k = P.rs;
        const Hs = 22 * k;
        const LT = B.LU;
        const dark = (qx) => B.col(qx > bx + 0.6 * k ? BRONZE_L : BRONZE, LT, qx > bx + 0.6 * k ? 0.75 : 0.6);
        // szata (peplos) i tułów
        B.fill([[bx - 2.1 * k, by], [bx + 2.1 * k, by], [bx + 1.3 * k, by - Hs * 0.72], [bx - 1.2 * k, by - Hs * 0.72]], (qx) => dark(qx));
        // głowa w hełmie z grzebieniem
        B.fill([[bx - 1.1 * k, by - Hs * 0.72], [bx + 1.2 * k, by - Hs * 0.72], [bx + 1.0 * k, by - Hs * 0.86], [bx - 0.9 * k, by - Hs * 0.86]], (qx) => dark(qx));
        B.fill([[bx - 1.6 * k, by - Hs * 0.84], [bx + 0.6 * k, by - Hs * 0.84], [bx - 0.4 * k, by - Hs * 0.98]], () => B.col(BRONZE, LT, 0.55));
        // tarcza przy lewym boku (owal)
        const sx = bx - 2.2 * k;
        const sy = by - Hs * 0.4;
        const sh = [];
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          sh.push([sx + Math.cos(a) * 1.7 * k, sy + Math.sin(a) * 2.6 * k]);
        }
        B.fill(sh, (qx) => B.col(qx > sx + 0.8 * k ? BRONZE_L : BRONZE, LT, qx > sx + 0.8 * k ? 0.68 : 0.5));
        // włócznia w prawej dłoni, grot u góry
        const tx = bx + 2.2 * k;
        const tyTop = by - Hs * 1.3;
        B.fill([[tx - 0.3 * k, by - 2 * k], [tx + 0.3 * k, by - 2 * k], [tx + 0.24 * k, tyTop + 2 * k], [tx - 0.24 * k, tyTop + 2 * k]], () => B.col(BRONZE, LT, 0.55));
        B.fill([[tx - 0.65 * k, tyTop + 2.4 * k], [tx + 0.65 * k, tyTop + 2.4 * k], [tx, tyTop]], () => B.col(BRONZE_L, LT, 1.05));
        // ramię z włócznią
        B.fill([[bx + 0.6 * k, by - Hs * 0.66], [bx + 1.6 * k, by - Hs * 0.68], [tx + 0.3 * k, by - Hs * 0.5], [tx - 0.5 * k, by - Hs * 0.48]], (qx) => dark(qx));
      }
      // Erechtejon: joński, portyk wschodni 6 kolumn, fryz z ciemnego wapienia, Portyk Kor od strony widza
      {
        const b = L.erech;
        const z0 = zp(b);
        B.box(b.u0 - 0.03, b.u1 + 0.03, b.v0 - 0.03, b.v1 + 0.03, z0, z0 + 1.6, [0.74, 0.75, 0.74], { kt: 1.04 });
        const zt = z0 + 1.6 + 10 + 3.2;
        B.wall('v', b.u0, b.u1, b.v0, b.v1, z0 + 1.6, zt, (s, t) => (t > 10 ? colonnade(B, B.LV, false, s, t, 2, 0.1, 0.1, 10, 3.2, false) : B.col(MARBLE, B.LV, 0.95 - 0.035 * ((Math.floor(t / 1.5) & 1)))));
        B.wall('u', b.u0, b.u1, b.v0, b.v1, z0 + 1.6, zt, (s, t) => colonnade(B, B.LU, true, s, t, 6, 0.06, 0.03, 10, 3.2, false));
        gable(B, b.u0, b.u1, b.v0, b.v1, zt, 3.2, 'u', { figs: 5 });
        // Portyk Kor: podest, sześć kor (jasne kreski), płaskie belkowanie z płaskim dachem
        const c = L.kory;
        const zc0 = z0 + 1.6;
        B.box(c.u0, c.u1, c.v0, c.v1, zc0, zc0 + 2.8, MARBLE, { kt: 1.02 });
        B.wall('v', c.u0, c.u1, c.v0, c.v1, zc0 + 2.8, zc0 + 7.2, (s, t) => {
          if (t > 4.1) return B.col(MARBLE, B.LV, 1.02);
          const g = s * 4;
          const fg = g - Math.floor(g);
          return Math.abs(fg - 0.5) < 0.2 ? B.col(MARBLE, B.LV, 1.18) : B.col([0.6, 0.56, 0.5], B.LV, 0.55);
        });
        B.wall('u', c.u0, c.u1, c.v0, c.v1, zc0 + 2.8, zc0 + 7.2, (s, t) => {
          if (t > 4.1) return B.col(MARBLE, B.LU, 1.02);
          const g = s * 2;
          const fg = g - Math.floor(g);
          return Math.abs(fg - 0.5) < 0.22 ? B.col(MARBLE, B.LU, 1) : B.col([0.6, 0.56, 0.5], B.LV, 0.62);
        });
        B.fill([B.proj(c.u0, c.v0, zc0 + 7.2), B.proj(c.u1, c.v0, zc0 + 7.2), B.proj(c.u1, c.v1, zc0 + 7.2), B.proj(c.u0, c.v1, zc0 + 7.2)], () => B.col(MARBLE, B.LT, 1));
      }
      // ołtarz Ateny przed Erechtejonem, niskie stoe przy murze południowym (Brauronion, Chalkoteka), cokoły wotów
      {
        const a = L.altar;
        B.box(a.u0, a.u1, a.v0, a.v1, zp(a), zp(a) + 2.2, MARBLE, { kt: 1.04 });
        for (const b of [L.brau, L.chalk]) {
          const z0 = zp(b);
          B.box(b.u0, b.u1, b.v0, b.v1, z0, z0 + 6.5, [0.84, 0.8, 0.72], { top: false, ao: true });
          B.wall('u', b.u0, b.u1, b.v0, b.v1, z0, z0 + 6.5, (s2, t) => colonnade(B, B.LU, true, s2, t, 3, 0.14, 0.06, 5, 1.5, true));
          gable(B, b.u0, b.u1, b.v0, b.v1, z0 + 6.5, 1.6, 'u', { plain: true, ov: 0.015 });
        }
        // wota: małe cokoły z posągami z brązu i marmuru, rozsiane po płaskowyżu (bez budowli pod spodem)
        const occ = [L.pina, L.propy, L.swing, L.erech, L.kory, L.parth, L.brau, L.chalk, L.altar];
        const free = (u, v) => occ.every((b) => u < b.u0 - 0.12 || u > b.u1 + 0.12 || v < b.v0 - 0.12 || v > b.v1 + 0.12);
        for (let i = 0; i < 16; i++) {
          const h1 = hash32(i, 7, 911);
          const u = -2.6 + ((h1 & 1023) / 1023) * 5.4;
          const v = -1.0 + (((h1 >>> 10) & 1023) / 1023) * 1.9;
          if (!free(u, v) || Math.abs(u - L.prom.u) < 0.25) continue;
          const z0 = zPl(u) + 0.4;
          B.box(u - 0.035, u + 0.035, v - 0.035, v + 0.035, z0, z0 + 2.2, [0.74, 0.75, 0.74], { kt: 1.02 });
          const bronze = (h1 >>> 21) & 1;
          B.box(u - 0.016, u + 0.016, v - 0.016, v + 0.016, z0 + 2.2, z0 + 5.2, bronze ? BRONZE : MARBLE, { kt: 1 });
        }
      }
      // Partenon: oktastylos, 8 kolumn na fasadzie wschodniej w słońcu, 17 na długim boku południowym w cieniu
      {
        const b = L.parth;
        temple(B, { ...b, z0: zp(b), steps: 3, stepH: 0.9, stepIn: 0.025, Hc: 15, E: 5, hr: 5.5, axis: 'u', nu: 8, nv: 17, dor: true, hw: 0.44, m: 0.03, figs: 9 });
      }
      // teatr Dionizosa ok. 410: widownia z ziemnych tarasów z drewnianymi ławami (ikria) wachlarzem na stoku,
      // u dołu okrągła orchestra z ubitej ziemi, przed nią drewniana, malowana skene (kamienna jest z czasów Likurga)
      {
        const T = L.theater;
        const rows = 7;
        const ang = (k) => -Math.PI / 2 + (k / 14) * Math.PI; // pół koła ku górze stoku (−v)
        for (let r = rows - 1; r >= 0; r--) {
          const r0 = T.r * (0.3 + 0.7 * (r / rows));
          const r1 = T.r * (0.3 + 0.7 * ((r + 1) / rows));
          for (let k = 0; k < 14; k++) {
            const a0 = ang(k);
            const a1 = ang(k + 1);
            const P4 = [[r1, a0], [r1, a1], [r0, a1], [r0, a0]].map(([rr, aa]) => {
              const u = T.u + Math.sin(aa) * rr;
              const v = T.v - Math.cos(aa) * rr;
              return B.proj(u, v, zUV(u, v) + 0.6);
            });
            const shade2 = (k === 4 || k === 9) ? 0.86 : 1; // schody między klinami
            B.fill(P4, (qx, qy) => {
              const q = ((qy - P4[3][1]) / Math.max(1, P4[0][1] - P4[3][1]));
              return B.col(q < 0.24 ? [0.64, 0.52, 0.37] : [0.84, 0.75, 0.57], B.LT, shade2);
            });
          }
        }
        // orchestra
        const orc = [];
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          const u = T.u + Math.sin(a) * T.r * 0.26;
          const v = T.v + 0.06 + Math.cos(a) * T.r * 0.26;
          orc.push(B.proj(u, v, zUV(T.u, T.v + 0.06) + 0.6));
        }
        B.fill(orc, () => B.col([0.86, 0.78, 0.6], B.LT, 1.02));
        const sk = { u0: T.u - 0.26, u1: T.u + 0.26, v0: T.v + 0.24, v1: T.v + 0.33 };
        const zt = zUV(T.u, (sk.v0 + sk.v1) / 2);
        B.box(sk.u0, sk.u1, sk.v0, sk.v1, zt, zt + 3.6, [0.5, 0.36, 0.22], { kt: 0.9 });
      }
      // Odejon Peryklesa u prawego podnóża: kwadrat z dachem-namiotem (z terakoty, jak w mieście)
      {
        const b = L.odeion;
        const zc = [zUV(b.u0, b.v0), zUV(b.u1, b.v0), zUV(b.u1, b.v1), zUV(b.u0, b.v1)];
        const z0 = Math.max(...zc) + 0.5;
        const zl = Math.min(...zc);
        if (z0 - zl > 1) B.box(b.u0 - 0.04, b.u1 + 0.04, b.v0 - 0.04, b.v1 + 0.04, zl, z0, POROS, { kt: 1 });
        const um = (b.u0 + b.u1) / 2;
        const vm = (b.v0 + b.v1) / 2;
        {
          // miękki cień w lewo (słońce z prawej)
          const sd = 0.55;
          const SHD = [0.16, 0.14, 0.1, 0.3];
          B.fill([B.proj(b.u0 - sd * 0.2, b.v0 + sd, z0), B.proj(b.u0, b.v0, z0), B.proj(b.u1, b.v1, z0), B.proj(b.u0 - sd * 0.2, b.v1 + sd, z0)], () => SHD);
        }
        B.box(b.u0, b.u1, b.v0, b.v1, z0, z0 + 7, [0.84, 0.77, 0.64], { top: false, ao: true });
        const apex = B.proj(um, vm, z0 + 7 + 11);
        const lS = B.light([-11, 11, 32 * (vm - b.v0) * 2]);
        const lE = B.light([11, 11, 32 * (um - b.u0) * 2]);
        B.fill([B.proj(b.u0, b.v1, z0 + 7), B.proj(b.u1, b.v1, z0 + 7), apex], () => B.col(TILE, lS, 0.82));
        B.fill([B.proj(b.u1, b.v1, z0 + 7), B.proj(b.u1, b.v0, z0 + 7), apex], () => B.col(TILE, lE, 0.82));
        // latarnia na szczycie
        const [ax, ay] = apex;
        const k = P.rs;
        B.fill([[ax - 1.6 * k, ay + 1 * k], [ax + 1.6 * k, ay + 1 * k], [ax + 1.6 * k, ay - 2 * k], [ax - 1.6 * k, ay - 2 * k]], (qx) => B.col(TILE, qx > ax ? lE : lS, 0.9));
      }
    }

    // Hefajstejon na Kolonos Agoraios: dorycki peripteros 6 × 13 kolumn, dłuższym bokiem wzdłuż gy.
    function hephBuild(P, D, M, CW, CH) {
      const TP = P.temple;
      const s = TP.s;
      const B = builder(P, D, M, CW, CH, TP.X, TP.Y, 1);
      const hu = TP.Wd / 2;
      const hv = TP.L / 2;
      const T = { u0: -hu, u1: hu, v0: -hv, v1: hv, z0: TP.z };
      const sc = (v) => v * s;
      B.shadow(T.u0, T.u1, T.v0, T.v1, T.z0, sc(16), 0.38);
      temple(B, { ...T, steps: 3, stepH: sc(0.8), stepIn: 0.02 * s, Hc: sc(10), E: sc(3.4), hr: sc(3.6), axis: 'v', nu: 13, nv: 6, dor: true, hw: 0.44, m: 0.045, figs: 5, ov: 0.02 * s, rows: 2.4 * s });
    }

    function pixels(P) {
      const it = steps(P);
      let r = it.next();
      while (!r.done) r = it.next();
      return r.value;
    }

    return { plan, steps, pixels, RS };
  }

  // ---------- pamięć, Workery, kolejka (jak góry Antyku; własna baza 'kis-nature-ateny') ----------
  const AF = atFactory();
  const SRC = atFactory.toString();
  const VER = (() => {
    let h = 0x811c9dc5;
    for (let i = 0; i < SRC.length; i++) h = Math.imul(h ^ SRC.charCodeAt(i), 16777619);
    return `a${(h >>> 0).toString(36)}.${SRC.length}`;
  })();
  // Baza otwiera się dopiero przy pierwszej górze (strony bez tła nie dotykają IndexedDB).
  let STORE = null;
  const store = () => (STORE ||= KC.imageCache({ db: 'kis-nature-ateny', version: VER, wait: 600 }));
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const tag = (P, url, extra = '') => `<image class="at-bg" x="${f(P.sx0)}" y="${f(P.sy0)}" width="${f(P.CW / P.rs)}" height="${f(P.CH / P.rs)}" preserveAspectRatio="none"${extra} href="${url}"/>`;
  const hashKey = (s) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return (h >>> 0).toString(36);
  };

  const MTN = new Map();
  const MQ = []; // czekają na start (pamięć, kolejność), potem idą do Workerów
  const LQ = []; // do malowania na miejscu
  let mqRun = false;
  let mqLive = false;
  let lqRun = false;
  let inFlight = 0;
  const later = (fn) => setTimeout(fn, 0);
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
  let MW = null;
  const pendingNow = () => {
    const n = MQ.length + LQ.length + inFlight + (MW ? MW.queued + MW.busy : 0);
    window.NatureMountainsPending = n;
    if (!n) mqRun = mqLive = false;
  };
  // Płynne pojawienie (krycie 0.7 s) tylko po wypieczeniu mapy. Przejścia krycia w czasie wypieku opóźniały wypiek
  // mapy: zimne wczytanie Aten (timing.mjs) ok. 6.8 s z przejściami, ok. 5.3 s bez nich (Antyk ok. 5.2 s).
  function show(e) {
    const els = document.querySelectorAll(`image[data-at-bg="${e.id}"]`);
    const fade = document.body?.dataset.baked === '1';
    for (const el of els) {
      el.setAttribute('href', e.url);
      el.removeAttribute('data-at-bg');
      if (fade) {
        requestAnimationFrame(() => {
          el.style.opacity = '1';
        });
      } else {
        el.style.transition = 'none';
        el.style.opacity = '1';
      }
    }
    return els.length;
  }
  const urlOf = (v) => (typeof v === 'string' ? v : URL.createObjectURL(v));
  function done(e, url) {
    e.url = url;
    e.s = e.wrap[0] + tag(e.plan, url) + e.wrap[1];
    if (!show(e)) setTimeout(() => show(e), 1000); // zastępczy obraz jeszcze nie w dokumencie
  }
  const failed = (e, err) => {
    console.error('[ateny] tło', err);
    done(e, BLANK);
  };
  function encode(e, img, next, key = e.key) {
    try {
      const cv = document.createElement('canvas');
      cv.width = img.width;
      cv.height = img.height;
      cv.getContext('2d').putImageData(img, 0, 0);
      cv.toBlob((b) => {
        if (b) {
          store().put(key, b);
          done(e, URL.createObjectURL(b));
        } else done(e, cv.toDataURL('image/png'));
        next();
      }, 'image/webp', 0.88);
    } catch (err) {
      failed(e, err);
      next();
    }
  }
  // Na miejscu (zapas): piksele w kawałkach po ok. 8 ms, gęstość pikseli 0.7 (pod osobnym kluczem).
  const LO = '|lo';
  function paintLocal(e, next) {
    let it;
    try {
      it = AF.steps(AF.plan({ ...e.o, rs: Math.max(0.6, Math.round(e.o.rs * 7) / 10) }));
    } catch (err) {
      failed(e, err);
      next();
      return;
    }
    const step = () => {
      const t0 = performance.now();
      let r;
      try {
        do r = it.next(); while (!r.done && performance.now() - t0 < 8);
      } catch (err) {
        failed(e, err);
        next();
        return;
      }
      if (r.done) encode(e, r.value, next, e.key + LO);
      else soon(step);
    };
    step();
  }
  function localRun() {
    const e = LQ.shift();
    if (!e) {
      lqRun = false;
      pendingNow();
      return;
    }
    const st = store().get(e.key) || store().get(e.key + LO);
    if (st) {
      done(e, urlOf(st));
      pendingNow();
      later(localRun);
      return;
    }
    inFlight++;
    pendingNow();
    paintLocal(e, () => {
      inFlight--;
      pendingNow();
      later(localRun);
    });
  }
  function toLocal(e) {
    LQ.push(e);
    if (!lqRun) {
      lqRun = true;
      later(localRun);
    }
  }
  const MW_DOG = 25000;
  const MW_SRC = `'use strict';const M=(${SRC})();self.onmessage=(e)=>{const{id,o,raw}=e.data;let img;` +
    'try{img=M.pixels(M.plan(o));}catch(err){self.postMessage({id,err:String(err)});return;}' +
    'const back=()=>self.postMessage({id,px:img.data.buffer,w:img.width,h:img.height},[img.data.buffer]);' +
    'if(raw||typeof OffscreenCanvas!=="function"){back();return;}' +
    'try{const oc=new OffscreenCanvas(img.width,img.height);oc.getContext("2d").putImageData(img,0,0);' +
    'oc.convertToBlob({type:"image/webp",quality:0.88}).then((b)=>self.postMessage({id,b}),back);}catch(err){back();}};';
  let mwRaw = false;
  let mwWarned = false;
  const mwWarn = (why) => {
    if (mwWarned) return;
    mwWarned = true;
    console.warn(`[ateny] Worker tła zawiódł (${why}) — malujemy dalej bez niego`);
  };
  function submit(e) {
    const task = {
      msg: () => ({ id: e.id, o: e.o, raw: mwRaw }),
      ok(d) {
        if (d.id !== e.id) MW.run({ ...task, front: true });
        else if (d.b) {
          store().put(e.key, d.b);
          done(e, URL.createObjectURL(d.b));
        } else if (d.px) {
          mwRaw = true;
          inFlight++;
          try {
            encode(e, new ImageData(new Uint8ClampedArray(d.px), d.w, d.h), () => {
              inFlight--;
              pendingNow();
            });
          } catch (err) {
            inFlight--;
            failed(e, err);
          }
        } else toLocal(e);
        pendingNow();
      },
      fail(why, retry) {
        if (!retry) {
          if (why !== 'brak workerów') mwWarn(why);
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
  function start() {
    store().whenReady(() => {
      for (let i = MQ.length - 1; i >= 0; i--) {
        const st = store().get(MQ[i].key);
        if (st) done(MQ.splice(i, 1)[0], urlOf(st));
      }
      MQ.sort((a, b) => a.pri - b.pri || a.n - b.n);
      mqLive = true;
      if (MQ.length) {
        MW ||= KC.workerPool({ src: MW_SRC, size: 4, dog: MW_DOG });
        for (const e of MQ.splice(0)) submit(e);
      }
      pendingNow();
    });
  }
  // Góra do warstwy terenu (ta sama sygnatura co A.mountain Antyku). opt: kind, veg, rock, slope, flat, violet,
  // quarry, temple, dist, fog, haze, scale (góra malowana mniejsza i powiększona), rs, pri (kolejność), foot, clip,
  // rot, cut (zob. plan).
  let nMtn = 0;
  function mountain([x, y], w, h, lean = 0, opt = {}) {
    const k = opt.scale || 1;
    const rs = opt.rs || AF.RS;
    const kind = opt.kind || 'massif';
    const o = {
      x: x / k, y: y / k, w: w / k, h: h / k, lean, rs, kind, sc: k,
      dist: opt.dist || 0, fog: opt.fog || 0, haze: opt.haze || 0, foot: opt.foot || 0, clip: opt.clip || null,
      veg: opt.veg || null, rock: opt.rock || null, slope: opt.slope || 0, flat: opt.flat || 0, violet: opt.violet || 0,
      quarry: opt.quarry || 0, temple: !!opt.temple, terr: opt.terr ?? null, rot: opt.rot || 0, cut: opt.cut || 0,
    };
    const key = `${[x, y, w, h, lean].map((v) => f(v)).join(',')}|${rs}|${kind}|${k}|${JSON.stringify([o.dist, o.fog, o.haze, o.foot, o.clip, o.veg, o.rock, o.slope, o.flat, o.violet, o.quarry, o.temple, o.terr, o.rot, o.cut])}`;
    let e = MTN.get(key);
    if (e) return e.s;
    e = { key, o, pri: opt.pri ?? 1, n: nMtn++, id: `b${hashKey(key)}` };
    e.wrap = k === 1 ? ['', ''] : [`<g transform="scale(${k})">`, '</g>'];
    MTN.set(key, e);
    try {
      e.plan = AF.plan(o);
    } catch (err) {
      console.error('[ateny] tło', err);
      e.s = '';
      return e.s;
    }
    e.s = e.wrap[0] + tag(e.plan, BLANK, ` data-at-bg="${e.id}" style="opacity:0;transition:opacity .7s ease-out"`) + e.wrap[1];
    MQ.push(e);
    pendingNow();
    if (!mqRun) {
      mqRun = true;
      requestAnimationFrame(() => later(start)); // najpierw pierwsze malowanie mapy, potem góry
    } else if (mqLive) later(start);
    return e.s;
  }
  const planOf = (x, y) => [...MTN.values()].find((e) => e.o.kind === 'akropol' && Math.abs(e.o.x - x) < 0.01 && Math.abs(e.o.y - y) < 0.01)?.plan;

  // ---------- kompozycja: Attyka za tylnymi krawędziami ----------
  // Pozycja: edge 0 — za prawą tylną krawędzią (gy < 0, a = gx; północ), edge 1 — za lewą (gx < 0, a = gy; zachód);
  // d — pola za krawędzią. Pasma od najdalszego; w bliskim paśmie wg głębokości na ekranie.
  function mountains({ A, iso, hash, vnoise }) {
    const H = (a, b, s) => hash(Math.round(a * 37), Math.round(b * 37), s);
    const at = (edge, a, d) => (edge ? [-d, a] : [a, -d]);
    const list = [];
    // stopa i połowa szerokości (w polach) nie mogą wejść w morze
    const dry = (gx, gy, half) => !seaAt(gx + half + 1.2, gy - half) && !seaAt(gx + 1, gy);
    const add = (band, gx, gy, w, h, kind, lean, extra = {}) => {
      if (!dry(gx, gy, Math.max(w, h * 0.75) / 64)) return;
      list.push({ band, gx, gy, d: Math.max(-gx, -gy), w, h, kind, lean, ...extra });
    };
    // Akropol w narożniku, tuż na prawo od niego (Propyleje z lewej, Partenon na prawo od środka)
    const AKRO = [7.2, -5.1];
    // Bliskie pasmo: łagodne wapienne wzgórza z gajami oliwnymi (część na tarasach z murkami), wydłużone wzdłuż
    // krawędzi i zachodzące na siebie — brzeg kotliny ateńskiej, stokami w stronę miasta. Wielkość z wolnego szumu
    // wzdłuż krawędzi, odległość od krawędzi losowa. Nic ponad 160 px; przed Akropolem niższe, żeby odsłonić urwiska.
    for (const edge of [0, 1]) {
      const len = edge ? 60 : 44;
      const rot = edge ? -Math.PI / 4 : Math.PI / 4;
      let a = edge ? -0.5 : 0.5;
      while (a < len + 3) {
        const r = H(a, edge + 2, 73);
        const r2 = H(a, edge + 11, 74);
        const big = vnoise(a / 9, edge * 5.3 + 1, 63);
        let k = 0.5 + 0.65 * Math.pow(big, 0.8) * (0.4 + 0.6 * r);
        if (!edge && a > -1 && a < 14) k = Math.min(k, 0.5);
        const h = Math.min(158, (92 + 48 * r) * k);
        const w = h * (2 + 1.1 * r2);
        const d = 0.5 + 1.8 * H(a, edge + 6, 75) * (0.4 + 0.6 * k);
        const [gx, gy] = at(edge, a, d);
        const veg = H(a, edge + 9, 79) < 0.18 ? 'phrygana' : 'olive';
        const terr = H(a, edge + 13, 80) < 0.5 ? 1 : 0.2;
        add(0, gx, gy, w, h, 'hills', (r - 0.5) * 0.5, { k, veg, terr, rot });
        a += (w / 45) * (0.95 + 0.55 * H(a, edge, 77));
      }
    }
    // narożnik za tylnym rogiem mapy: szeroka, niska kopuła
    add(0, -1.2, -1.0, 230, 110, 'hills', 0.1, { k: 1, veg: 'olive' });

    // Równiny z gajami oliwnymi między bliskimi wzgórzami a dalszymi górami: na zachodzie dolina Kefisosu (święte
    // oliwki Akademii), na północy kotlina, z której wyrastają Akropol i Likabettos. Malowane przed resztą pasma.
    for (const [edge, a, d] of [[1, 4, 1.7], [1, 17, 1.9], [1, 30, 1.8], [1, 43, 1.9], [1, 56, 1.7], [0, 7, 1.8], [0, 20, 2.3], [0, 33, 2.1]]) {
      const j = H(a, edge, 89);
      const [gx, gy] = at(edge, a + (j - 0.5) * 2, d);
      add(1, gx, gy, 560 + 90 * j, 26 + 8 * j, 'plain', 0, { veg: 'grove', plain: true, rot: edge ? -Math.PI / 4 : Math.PI / 4 });
    }
    // Kolonos Agoraios z Hefajstejonem (przed Aigaleo)
    add(1, -4.5, 27, 150, 74, 'kolonos', 0.05, { veg: 'olive', temple: true, dist: 4.5, sc: 1, rot: -Math.PI / 4 });
    // Aigaleo: długi, niski grzbiet porośnięty sosną alepską (za lewą krawędzią)
    for (const [a, d, h] of [[8, 5.6, 210], [19, 7, 270], [30, 7.8, 300], [41, 6.6, 240], [52, 6.6, 220]]) {
      const j = H(a, 1, 86);
      const [gx, gy] = at(1, a + (j - 0.5) * 2, d);
      add(1, gx, gy, h * (1.55 + 0.35 * j), h, 'ridge', (j - 0.5) * 0.5, { veg: 'pine', flat: 0.25, slope: 0.48, rock: 'lime', rot: -Math.PI / 4 });
    }
    // Likabettos: stromy stożek z nagiego wapienia, za Akropolem z lewej (dalej w powietrzu niż wynika z położenia)
    add(1, 1.4, -6.6, 130, 222, 'cone', 0.1, { veg: 'bare', slope: 0.95, dist: 9.5, round: true });
    // Akropol
    add(1, AKRO[0], AKRO[1], 430, 128, 'akropol', 0, { dist: 6.3 });
    // Hymettos: długi, płaski, bezleśny grzbiet za prawą krawędzią, szarozielony, w cieniach lekki fiolet
    for (const [a, d, h] of [[15, 9.2, 400], [26, 10.4, 440], [36.5, 9.6, 400]]) {
      const j = H(a, 0, 87);
      const [gx, gy] = at(0, a + (j - 0.5) * 2, d);
      add(1, gx, gy, h * (1.25 + 0.2 * j), h, 'ridge', (j - 0.5) * 0.3, { veg: 'phrygana', flat: 0.85, slope: 0.42, rock: 'grey', violet: 0.1, rot: Math.PI / 4 });
    }
    // niskie wzgórza za narożnikiem (Turkowunia), w powietrzu dalej niż wynika z położenia
    add(1, -5.5, -3, 230, 140, 'hills', 0.1, { veg: 'olive', dist: 7.5 });
    add(1, -3, -6.2, 260, 150, 'hills', -0.1, { veg: 'phrygana', dist: 8.5 });
    add(1, -8.2, -0.8, 220, 125, 'hills', 0, { veg: 'olive', dist: 8 });
    add(1, -9, -6.5, 300, 210, 'ridge', 0.1, { veg: 'phrygana', flat: 0.4, slope: 0.5 });
    // Pentelikon: piramidalny masyw za narożnikiem z prawej, na stoku od miasta jasne blizny kamieniołomów
    add(2, 5, -16.5, 360, 540, 'cone', -0.05, { veg: 'pine', rock: 'marble', quarry: 3, slope: 0.6, round: false });
    // Parnes: najwyższy, ciemny od jodeł, blada skała w szczytach, bez śniegu
    for (const [a, d, h] of [[13, 15, 520], [24, 17.5, 620], [35, 16, 580], [46, 14.5, 540], [57, 15.5, 500]]) {
      const j = H(a, 1, 88);
      const [gx, gy] = at(1, a + (j - 0.5) * 3, d);
      add(2, gx, gy, h * (1 + 0.25 * j), h, 'massif', (j - 0.5) * 0.5, { veg: 'fir', rock: 'pale', slope: 0.46, rot: -Math.PI / 4 });
    }
    // niższe grzbiety między Parnesem a Pentelikonem (Dekeleia), dalej niż oba — w siodle między nimi
    add(2, -6, -17.5, 640, 360, 'ridge', 0, { veg: 'pine', flat: 0.4, slope: 0.5 });
    // horyzont: blade sylwetki — Kitajron na zachodzie, góry Eubei na północnym wschodzie
    for (const [gx, gy, h] of [[-24, -19, 780], [-8, -26, 730], [12, -24, 760], [-27, 6, 720], [-25, 30, 700], [-23, 54, 700]]) {
      add(3, gx, gy, h * 2.1, h, 'ridge', 0, { veg: 'phrygana', flat: 0.5, slope: 0.36, haze: 0.04 });
    }

    list.sort((p, q) => q.band - p.band || (p.band ? (q.plain ? 99 : q.d) - (p.plain ? 99 : p.d) : 0) || p.gx + p.gy - q.gx - q.gy);
    let s = '';
    let glint = null;
    for (const m of list) {
      const { band, gx, gy, d, w, h, kind, lean } = m;
      const foot = iso(gx, gy, -4);
      let opt;
      if (kind === 'plain') {
        opt = { kind, scale: 1, rs: 1.2, dist: d, fog: 0, pri: 1, clip: [14, 34], veg: m.veg, rot: m.rot, terr: 0 };
      } else if (kind === 'akropol' || kind === 'kolonos') {
        opt = { kind, scale: 1, rs: 1.5, dist: m.dist, fog: 0.02, pri: 0, clip: [14, 34], veg: m.veg, temple: m.temple, terr: kind === 'kolonos' ? 0.5 : null, rot: m.rot };
      } else if (band === 0) {
        // bliskie: ok. 1.5 piksela obrazu na piksel mapy, rysowane w skali k
        const k = m.k;
        opt = { kind, scale: k, rs: Math.round(1.5 * k * 10) / 10, dist: Math.max(0, d), fog: 0.02, foot: 1.3, pri: 0, clip: [14, 34], veg: m.veg, terr: m.terr ?? null, rot: m.rot };
      } else {
        // dalsze: obraz mniejszy i powiększony; gęstość pikseli maleje z odległością (nie mniej niż ok. 0.5)
        const ks = Math.round(Math.min(4.2, Math.max(1.3, h / (band === 1 ? 190 : 175))) * 100) / 100;
        const den = band === 1 ? 0.74 : band === 2 ? 0.5 : 0.32;
        opt = { kind, scale: ks, rs: Math.round(den * ks * 10) / 10, dist: m.dist ?? d, fog: [0, 0.012, 0.025, 0.04][band], pri: band, clip: [-40, -6], veg: m.veg, rock: m.rock, slope: m.slope, flat: m.flat, violet: m.violet, quarry: m.quarry, terr: 0.3, haze: m.haze, rot: m.rot, cut: [0, 0.04, 0.16, 0.32][band] };
      }
      s += mountain(foot, w, h, lean, opt);
      if (kind === 'akropol') glint = planOf(foot[0], foot[1])?.glint;
    }
    // Błysk grotu Atheny Promachos: czteroramienna gwiazdka z klasą .glint silnika (miga co 6 s; przy ograniczonym
    // ruchu nie widać jej wcale). Żeglarze widzieli grot i grzebień hełmu z morza (Pauzaniasz 1.28.2).
    if (glint) {
      const [gx, gy] = glint;
      const r = 2.6;
      const q = 0.55;
      s += `<path class="glint" style="fill:#fff6d8;animation-delay:-2.4s" d="M${f(gx)},${f(gy - r)}L${f(gx + q)},${f(gy - q)}L${f(gx + r)},${f(gy)}L${f(gx + q)},${f(gy + q)}L${f(gx)},${f(gy + r)}L${f(gx - q)},${f(gy + q)}L${f(gx - r)},${f(gy)}L${f(gx - q)},${f(gy - q)}Z"/>`;
    }
    return s;
  }

  L.mountains = mountains;
  Art.mountain = mountain;
  if (typeof window.NatureMountainsPending !== 'number') window.NatureMountainsPending = 0;
})();

// Drzewa, krzewy i skały Aten: malowane obrazy (AT_IMG tr-* i rk-*, gpt-image-2) zamiast rysunków z płótna Antyku —
// siedem oliwek, platan w miejscu dębu, sosna alepska, dwa cyprysy, pięć krzewów makii, pięć głazów wapienia. Ten plik
// idzie po antyk/nature.js, więc podmienia A.olive, A.oak, A.pine, A.cypress, A.bush i A.rock tylko w Atenach (Antyk
// zostaje przy swoich). Sygnatura jak w Antyku (gx, gy, k): skala gatunku z A.NATURE_SCALE, wysokości jak w Antyku
// (skały: szerokość), obraz stoi pniem w punkcie pola (stopa z AT_IMG), odmiana i lekki rozrzut wielkości ze skrótu
// położenia; bez odbić (światło zostaje z prawej). Silnik wypieka każde drzewo jak dotąd (jeden <image> z data URI),
// więc w klatce jest tyle samo obrazów. Odmiana: [klucz, mnożnik wysokości].
(() => {
  const A = window.Art;
  const IMG = window.AT_IMG;
  if (!A || !IMG || typeof A.iso !== 'function') return;
  const KINDS = {
    // oliwki: bez cienkich sadzonek (tr-olive6/7 ginęły na widoku całej mapy), trochę większe
    olive: { h: 54, v: [['tr-olive1', 1], ['tr-olive2', 0.9], ['tr-olive3', 1], ['tr-olive4', 1], ['tr-olive5', 0.82]] },
    oak: { h: 79, v: [['tr-plane', 1]] },
    // sosna alepska: wyższa i szersza (wk), żeby korona czytała się jak parasol przy całej mapie
    pine: { h: 91, wk: 1.15, v: [['tr-pine', 1.35]] },
    cypress: { h: 85, v: [['tr-cyp1', 1], ['tr-cyp2', 0.95]] },
    bush: { h: 21.5, v: [['tr-bush1', 1], ['tr-bush2', 1], ['tr-bush3', 0.95], ['tr-bush4', 1.1], ['tr-bush5', 0.9]] },
    // skały: w (szerokość w px mapy przy k = 1) zamiast wysokości, z cieniem kontaktowym pod spodem
    rock: { w: 25, v: [['rk-1', 1.05], ['rk-2', 1.1], ['rk-3', 1.05], ['rk-4', 0.9], ['rk-5', 0.8]] },
  };
  const SCALE = A.NATURE_SCALE || {};
  const f = (v) => Math.round(v * 10) / 10;
  const hash = (a, b, c) => {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c, 2147483647)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  for (const [kind, K] of Object.entries(KINDS)) {
    const old = A[kind];
    const list = K.v.filter(([k]) => IMG[k]);
    if (!list.length || typeof old !== 'function') continue;
    A[kind] = (gx, gy, k = 1) => {
      const ix = Math.round(gx * 1000);
      const iy = Math.round(gy * 1000);
      const [key, mul] = list[Math.floor(hash(ix, iy, 7) * list.length) % list.length];
      const [w, h, href, foot] = IMG[key];
      const s = (SCALE[kind] || 1) * k * mul * (0.92 + hash(ix, iy, 11) * 0.16);
      const W0 = K.w ? K.w * s : (K.h * s * w) / h;
      const H = (W0 * h) / w;
      const W = W0 * (K.wk || 1);
      const [x, y] = A.iso(gx, gy);
      const x0 = x - W * (foot ?? 0.5);
      const sh = K.w ? `<ellipse cx="${f(x - W * 0.08)}" cy="${f(y + 0.4)}" rx="${f(W * 0.55)}" ry="${f(W * 0.16)}" fill="rgba(29,23,11,.42)"/>` : '';
      return `${sh}<image x="${f(x0)}" y="${f(y + (K.w ? H * 0.12 : 1.2) - H)}" width="${f(W)}" height="${f(H)}" preserveAspectRatio="none" href="${href}"/>`;
    };
    A[kind].vector = old; // rysunek Antyku (podgląd porównawczy)
  }
})();
