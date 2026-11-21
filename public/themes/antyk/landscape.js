'use strict';
// Antyk: pasma gór Tajgetu za tylnymi krawędziami mapy (Landscape.mountains). Linia brzegu i teren poza mapą
// są w rdzeniu (core/landscape.js); silnik dokleja góry do warstwy terenu w buildTerrain.
(() => {
  const L = window.Landscape;
  const { seaAt } = L;
  const ss = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  /**
   * Pasma gór jako napis SVG do warstwy terenu (pod obiektami).
   * Pomocnicze z silnika: A = window.Art, iso(gx, gy, h), hash(x, y, s), vnoise(x, y, s), isLand(x, y) — pole lądu na mapie.
   */
  function mountains({ A, iso, hash, vnoise }) {
    // Tajget jak prawdziwe pasmo: bliski grzbiet tuż za krawędziami (gromady szczytów, przełęcze, kilka wysokich),
    // za nim środkowe pasmo z kilkoma panującymi szczytami, dalej szerokie grzbiety coraz głębiej w mgle.
    // Odstępy i głębokość losowe (bez rzędów), wielkość z wolnego szumu wzdłuż krawędzi; mgiełka wg odległości od mapy.
    // Pozycja: edge 0 — za prawą tylną krawędzią (gy < 0, a = gx), edge 1 — za lewą (gx < 0, a = gy); d — pola za krawędzią.
    const H = (a, b, s) => hash(Math.round(a * 37), Math.round(b * 37), s);
    const at = (edge, a, d) => (edge ? [-d, a] : [a, -d]);
    const list = [];
    // Stopa i połowa szerokości (w polach) nie mogą wejść w morze.
    const dry = (gx, gy, half) => !seaAt(gx + half + 1.2, gy - half) && !seaAt(gx + 1, gy);
    const add = (band, gx, gy, w, h, kind, lean, extra = {}) => {
      if (!dry(gx, gy, Math.max(w, h * 0.75) / 64)) return;
      list.push({ band, gx, gy, d: Math.max(-gx, -gy), w, h, kind, lean, ...extra });
    };

    // Bliski grzbiet: gromady 2–3 szczytów na zakładkę, między gromadami przełęcze 2.5–5.5 pola, każdy szczyt
    // w innej odległości od krawędzi; kilka znacznie wyższych (2–3 wysokości pałacu).
    for (const edge of [0, 1]) {
      const len = edge ? 60 : 44;
      let a = edge ? 1.2 : 2;
      while (a < len) {
        const n = 2 + (H(a, edge, 71) > 0.5 ? 1 : 0);
        const lead = Math.floor(H(a, edge, 72) * n);
        const big = vnoise(a / 8, edge * 5.3 + 1, 63);
        for (let i = 0; i < n && a < len; i++) {
          const r = H(a, edge + 2, 73);
          let k = 0.5 + 1.45 * big * (0.5 + 0.5 * r) + (i === lead ? 0.35 : 0);
          if (H(a, edge + 4, 74) > 0.86) k = 2.9 + r * 1.1;
          // im wyższy, tym dalej od krawędzi: stopa góry nie może wejść na miasto; niskie stożki nie siadają
          // na samej łące mapy (od 0,25 pola za krawędzią)
          const dMin = Math.max(k < 0.85 ? 0.25 : -0.35, (13 * k - 24) / 32);
          const d = dMin + (2.6 - dMin) * Math.pow(H(a, edge + 6, 75), 1.6);
          const [gx, gy] = at(edge, a, d);
          // niskie stożki przy brzegu (do 1,5 pola od morza) wyglądały jak babeczki bez podgórza: pomijamy
          if (k < 0.85 && [0, 0.75, 1.5].some((t) => seaAt(gx + t, gy) || seaAt(gx, gy + t) || seaAt(gx + t, gy + t))) {
            a += 1 + H(a, edge + 8, 76) * 1.4;
            continue;
          }
          add(0, gx, gy, (62 + 30 * r) * k, (92 + 44 * r) * k, 'massif', (r - 0.5) * 0.6, { k });
          a += 1 + H(a, edge + 8, 76) * 1.4;
        }
        a += 2.5 + H(a, edge, 77) * 3;
      }
    }
    // narożnik za tylnym rogiem mapy
    add(0, -1.3, -1.1, 190, 300, 'massif', 0.15, { k: 2.4 });

    // Środkowe pasmo (3–9 pól za krawędzią): masywy i grzbiety, krok i głębokość losowe.
    for (const edge of [0, 1]) {
      const len = edge ? 70 : 46;
      let a = edge ? 0 : -6;
      while (a < len) {
        const r = H(a, edge + 10, 81);
        const big = vnoise(a / 11, edge * 3.1 + 20, 64);
        const d = 3 + 6 * H(a, edge + 12, 82);
        const kind = H(a, edge + 14, 83) < 0.42 ? 'ridge' : 'massif';
        const h = 210 + 330 * big * (0.55 + 0.45 * r);
        const [gx, gy] = at(edge, a, d);
        add(1, gx, gy, kind === 'ridge' ? h * (1.3 + 0.6 * r) : h * (0.62 + 0.3 * r), h, kind, (r - 0.5) * 0.7);
        a += 4.5 + 5.5 * H(a, edge + 16, 84);
      }
    }
    // Panujące szczyty: po dwa na krawędź i najwyższy za narożnikiem (Profitis Ilias).
    for (const [edge, a, d, h] of [[0, 9, 7.5, 760], [0, 25, 5, 560], [1, 13, 7.5, 820], [1, 34, 5.5, 620], [1, 52, 7, 700]]) {
      const j = H(a, edge, 85);
      const [gx, gy] = at(edge, a + (j - 0.5) * 4, d + (H(a, edge, 86) - 0.5) * 1.5);
      add(1, gx, gy, h * (0.6 + 0.2 * j), h * (0.92 + 0.16 * j), 'massif', (j - 0.5) * 0.5);
    }
    add(2, -10.5, -9.5, 640, 980, 'massif', -0.12);

    // Dalekie grzbiety (9–19 pól): szerokie, wielowierzchołkowe, coraz bledsze.
    for (const edge of [0, 1]) {
      const len = edge ? 78 : 50;
      let a = edge ? -4 : -12;
      while (a < len) {
        const r = H(a, edge + 20, 91);
        const big = vnoise(a / 16, edge * 7.7 + 40, 65);
        const d = 9.5 + 9.5 * H(a, edge + 22, 92);
        const kind = H(a, edge + 24, 93) < 0.78 ? 'ridge' : 'massif';
        const h = 360 + 440 * big * (0.55 + 0.45 * r);
        const [gx, gy] = at(edge, a, d);
        add(2, gx, gy, kind === 'ridge' ? h * (1.35 + 0.7 * r) : h * 0.72, h, kind, (r - 0.5) * 0.6);
        a += 8 + 8 * H(a, edge + 26, 94);
      }
    }
    // Najdalsze sylwetki (19–27 pól) — górny skraj ekranu przy największym oddaleniu.
    for (const [gx, gy, h] of [[-24, -19, 900], [-8, -26, 860], [12, -24, 820], [-27, 6, 880], [-25, 30, 840], [-23, 56, 820]]) {
      add(3, gx, gy, h * 1.7, h, 'ridge', 0);
    }

    // Kolejność rysowania: od najdalszych pasm; w pasmach dalszych wg odległości od mapy (bledsze zawsze za
    // wyraźniejszymi), w bliskim grzbiecie wg głębokości na ekranie.
    list.sort((p, q) => q.band - p.band || (p.band ? q.d - p.d : 0) || p.gx + p.gy - q.gx - q.gy);
    let s = '';
    for (const m of list) {
      const { band, gx, gy, d, w, h, kind, lean } = m;
      const foot = iso(gx, gy, -4);
      let opt;
      if (band === 0) {
        // bliskie: ok. 1.5 piksela obrazu na piksel mapy (najwyższe trochę mniej), rysowane w skali k
        const k = m.k;
        const den = 1.5 - 0.3 * ss(2, 4, k);
        // stopa może wejść na skalny pas krawędzi (pole 0), dalej nie
        opt = { scale: k, rs: Math.round(den * k * 10) / 10, dist: Math.max(0, d), fog: 0.03, foot: 1.3, pri: 0, clip: [14, 34] };
      } else {
        // dalsze: obraz mniejszy i powiększony (żleby rosną z górą); gęstość pikseli maleje z odległością,
        // ale nie mniej niż ok. 0.5 piksela obrazu na piksel mapy (bez schodków przy największym przybliżeniu)
        const ks = Math.round(Math.min(4.2, Math.max(1.4, h / (band === 1 ? 190 : 175))) * 100) / 100;
        const den = band === 1 ? 0.85 : band === 2 ? 0.58 : 0.48;
        // podgórza dalszych pasm gasną jeszcze przed krawędzią mapy (bliski grzbiet i tak je zasłania)
        opt = { scale: ks, rs: Math.round(den * ks * 10) / 10, dist: d, fog: [0, 0.07, 0.12, 0.16][band], kind, pri: band, clip: [-40, -6] };
      }
      s += A.mountain(foot, w, h, lean, opt);
    }
    return s;
  }

  // [g-antyk-grunt] Detal gruntu przy dużym przybliżeniu: płótno terenu ma 1 px na px świata, więc przy z3–z4
  // malowana łąka i bruk są rozmyte. Nad płótnem kładziemy jedną ścieżkę lądu (do linii brzegu) z wzorem
  // img/gr-detail.webp (ziarno pędzla RGBA, 4 px obrazu na px świata). Bez filtrów i animacji; ukryta (display:none)
  // poniżej k ≈ 1,9 i w trybie lekkim. Przezroczystość rośnie z przybliżeniem, zmieniana tylko co 0,1.
  if (document.documentElement.dataset.theme === 'antyk') {
    const root = window.KISBoot?.root || document.baseURI;
    const href = new URL('themes/antyk/img/gr-detail.webp', root).href;
    const detail = ({ iso }) => {
      if (document.documentElement.hasAttribute('data-lite')) return '';
      const E = 30;
      const G = 220;
      const pts = [iso(-E, -E)];
      for (let gy = -E; gy <= G; gy += 0.5) pts.push(iso(L.coastX(gy) + 0.1, gy));
      pts.push(iso(-E, G));
      const d = 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z';
      return `<pattern id="akDetail" patternUnits="userSpaceOnUse" width="128" height="64"><image href="${href}" width="128" height="64"/></pattern>` +
        `<path class="ak-detail" d="${d}" fill="url(#akDetail)" style="display:none" pointer-events="none"/>`;
    };
    const base = mountains;
    L.mountains = (h) => detail(h) + base(h);
    let lastOp = -1;
    window.addEventListener('kis-view', (e) => {
      const el = e.detail?.svg?.querySelector('.ak-detail');
      if (!el) return;
      const lite = document.documentElement.hasAttribute('data-lite');
      const op = lite ? 0 : Math.round(ss(1.9, 3.2, e.detail.k) * 10) / 10;
      if (op === lastOp) return;
      lastOp = op;
      el.style.display = op > 0 ? '' : 'none';
      el.style.opacity = op;
    });
  } else L.mountains = mountains;
})();
