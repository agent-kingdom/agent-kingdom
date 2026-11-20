'use strict';
// Ateny: Metroon — Stary Buleuterion (ok. 500 p.n.e.) z porosu, od ok. 405 archiwum państwa i sanktuarium Matki
// Bogów: długa hala z doryckim przedsionkiem ku +x (rekonstrukcja gry), w przedsionku szafy z przegródkami na zwoje,
// zapieczętowane dzbany z dokumentami, bielone tablice i siedząca Matka Bogów z lwem; na dziedzińcu czytelnicy przy
// wysokich stołach na kozłach. Bez jońskiej fasady (ta jest hellenistyczna). Geometria 1:1 z modułu Antyku;
// rysunek na zestawie AtKit (places/kit.js). Bez zestawu (albo gdy rysunek się nie uda) zostaje Biblioteka Antyku.
// Biblia: .ai/ateny/BIBLIA.md §2.0, §2.2.
(() => {
  const AK = window.AtKit;
  if (!AK) return;
  const NEED = ['plot', 'wall', 'slabs', 'krepis', 'doric', 'entablature', 'roof', 'door', 'win', 'table', 'bench', 'capsa', 'herm', 'planter', 'vaseSVG', 'fig', 'capDepth'];
  if (NEED.some((k) => typeof AK[k] !== 'function')) return;
  const base = window.Places && window.Places.archive; // moduł Antyku — zapas
  const { C } = AK;

  // ---------- wymiary ----------
  const ZS = 7; // krepidoma (3 stopnie)
  const CH = 70; // kolumny doryckie z porosu
  const CR = CH / 11;
  const CX = 2.68; // linia kolumn (jak w Antyku)
  const COLS = [0.62, 1.365, 2.11, 2.855, 3.6, 4.345, 5.09];
  const ZE = ZS + CH; // 77 — góra kapiteli
  const EH = 22; // belkowanie
  const ZR = ZE + EH; // 99 — okap
  const WX = 2.2; // ściana hali za kolumnami (tył przedsionka)
  const R = { x0: 0.26, y0: 0.26, x1: CX + AK.capDepth('doric', CR), y1: 5.74 };
  const XF = R.x1; // lico ścian bocznych przedsionka (w licu architrawu)
  const TOP = 29; // blat stołów do czytania (BIBLIA §2.2: 28–30 px)
  const POROS = C.poros;

  // Lew siedzący z profilu (sylwetka płaskorzeźby w układzie wysokości 1, łapy w 0,0, pyskiem w prawo): zad, proste
  // przednie łapy, grzywa, ogon podwinięty przy zadzie.
  const LION = 'M-0.42,0 C-0.52,-0.18 -0.5,-0.42 -0.33,-0.52 C-0.19,-0.6 0,-0.62 0.12,-0.66 C0.1,-0.84 0.22,-1 0.38,-1 C0.5,-1 0.58,-0.93 0.6,-0.83 L0.69,-0.77 L0.61,-0.69 C0.56,-0.61 0.47,-0.57 0.41,-0.57 L0.39,-0.08 L0.47,0 L0.24,0 L0.24,-0.36 C0.12,-0.3 -0.02,-0.22 -0.1,-0.1 L-0.06,0 Z M-0.44,-0.12 C-0.66,-0.1 -0.75,-0.28 -0.65,-0.43 L-0.6,-0.41 C-0.66,-0.28 -0.6,-0.17 -0.42,-0.18 Z';
  const lionSil = (h, col, flip) => {
    const sx = (flip ? -h : h).toFixed(2);
    const sy = h.toFixed(2);
    return `<g transform="translate(-.35,.3) scale(${sx},${sy})" fill="rgba(16,24,40,.3)"><path d="${LION}"/></g><g transform="scale(${sx},${sy})" fill="${col}"><path d="${LION}"/></g>`;
  };
  // Tympanon Metroonu (rzeźby w układzie frontonu: u od lewego naroża, v w górę ujemne): Matka Bogów na tronie
  // między dwoma siedzącymi lwami zwróconymi ku niej. Liczby jak w AtKit.pediment (listwa, gzyms, cień gzymsu).
  const pedFig = (L, rh) => {
    const k = (2 * rh) / L;
    const t = Math.max(1.8, Math.min(3.4, rh * 0.17));
    const sd = Math.max(0.9, Math.min(1.8, t * 0.55));
    const hb = Math.max(1.6, Math.min(2.6, rh * 0.12));
    const avail = (u) => k * Math.min(u, L - u) - t - sd - hb;
    const col = '#dcd4c6';
    const hc = avail(L / 2) * 0.9;
    if (hc < 3) return '';
    // tron z wysokim oparciem i siedząca bogini (sylwetka 'seat' ma głowę na 0.73 wysokości)
    const fh = hc / 0.74;
    let s = `<g transform="translate(${(L / 2 - fh * 0.06).toFixed(1)},${(-hb).toFixed(1)})"><path d="M${(-fh * 0.2).toFixed(1)},0 V${(-hc * 0.82).toFixed(1)} H${(-fh * 0.12).toFixed(1)} V${(-fh * 0.18).toFixed(1)} H${(fh * 0.3).toFixed(1)} V0 Z" fill="rgba(16,24,40,.22)"/>${AK.fig('seat', fh, { c: col })}</g>`;
    for (const side of [-1, 1]) {
      const u = L / 2 + side * hc * 1.15;
      const hl = Math.max(1.6, Math.min(hc * 0.72, avail(u + side * hc * 0.35) * 0.95));
      s += `<g transform="translate(${u.toFixed(1)},${(-hb).toFixed(1)})">${lionSil(hl, col, side > 0)}</g>`;
    }
    return s;
  };

  // Siedząca Matka Bogów (marmur, ok. 30 px): tron z oparciem, peplos i płaszcz, polos na głowie, w dalszej dłoni
  // tympanon, w bliższej fiala; u stóp leżący lew. Rysunek 2D twarzą w prawo, stopy na cokole w (0,0).
  const meter = () => {
    const ed = ' stroke="#8f8470" stroke-width=".38" stroke-linejoin="round"';
    let s = '';
    // tympanon (bęben ramowy) w dalszej dłoni, za torsem
    s += '<ellipse cx="-3.6" cy="-15.6" rx="2" ry="4.3" fill="#d7cfbf" stroke="#8f8470" stroke-width=".4"/><ellipse cx="-3.3" cy="-15.6" rx="1.3" ry="3.4" fill="#c4baa6"/>';
    // tron: oparcie, siedzisko, nogi
    s += `<path d="M-6.4,-8.6 L-6.6,-23.4 L-4.6,-23.6 L-4.2,-8.6 Z" fill="#cfc6b4"${ed}/>`;
    s += `<path d="M-6.6,-8.8 L3.2,-8.8 L3.4,-7 L-6.4,-7 Z" fill="#e7e0d2"${ed}/>`;
    s += `<path d="M-6.2,-7 L-6,0 L-4.8,0 L-4.9,-7 Z M1.8,-7 L2,0 L3.2,0 L3.3,-7 Z" fill="#bdb39f"${ed}/>`;
    // nogi okryte peplosem, fałdy spływają na stopy
    s += `<path d="M-1.4,-11.6 C1.4,-12.4 4,-12 5.2,-10.8 C5.8,-7.4 6.2,-3.4 6.6,-0.6 L1.4,-0.4 C1.8,-3.4 1.6,-6.6 1,-8.8 L-1.8,-8.6 Z" fill="url(#at-kit-col)"${ed}/>`;
    s += '<path d="M3.2,-9.6 C3.8,-6.6 4,-3.6 4.2,-0.8 M5,-9.4 C5.5,-6.4 5.8,-3.6 6,-0.9 M2.2,-8 C2.6,-5.4 2.6,-3 2.6,-0.8" fill="none" stroke="rgba(110,95,70,.5)" stroke-width=".4"/>';
    s += '<path d="M1.6,-0.4 L6.8,-0.6 L7.2,0 L1.4,0 Z" fill="#c8bea9"/>';
    // tors w chitonie, płaszcz przez kolana
    s += `<path d="M-3.8,-11.4 C-4.2,-15 -3.8,-18.6 -2.6,-20.4 L0.6,-20.6 C1.6,-18.6 1.8,-15 1.4,-11.6 Z" fill="url(#at-kit-col)"${ed}/>`;
    s += `<path d="M-4,-11.6 C-1.6,-13.4 2.6,-13 5.4,-10.8 C3.2,-9.8 -1.4,-9.6 -4,-10.2 Z" fill="#ddd6c8"${ed}/>`;
    s += '<path d="M-2.2,-19.4 C-1.6,-17 -1.4,-14.4 -1.6,-12.4 M-0.4,-19.6 C0.1,-17.2 0.2,-14.6 0,-12.6" fill="none" stroke="rgba(110,95,70,.45)" stroke-width=".38"/>';
    // bliższe ramię z fialą (płaska czara ofiarna)
    s += `<path d="M0.4,-19.6 C1.6,-18 2.2,-16.2 3.2,-15.4 L4.2,-15.8 L4.4,-14.8 L2.8,-14.4 C1.2,-15.2 0,-16.8 -0.6,-18.4 Z" fill="url(#at-kit-col)"${ed}/>`;
    s += '<ellipse cx="5" cy="-15.4" rx="2" ry=".7" fill="#e9e3d6" stroke="#8f8470" stroke-width=".35"/>';
    // głowa, welon i polos (cylindryczna korona)
    s += `<path d="M-3.4,-20 C-3.8,-22.6 -3.2,-25.4 -1.6,-25.8 L-0.6,-25.6 L-2.6,-20.2 Z" fill="#d2c9b7"${ed}/>`;
    s += `<path d="M-2,-21 C-2.4,-23.2 -1.4,-25 0.2,-25 C1.6,-25 2.2,-24 2.2,-23 L2.7,-22.2 L2.2,-21.9 L2.3,-21.4 C2,-20.8 1.4,-20.6 0.8,-20.6 Z" fill="url(#at-kit-col)"${ed}/>`;
    s += `<path d="M-2.1,-25.2 L-1.8,-28 L1.8,-28 L2,-25.2 Z" fill="#e3dccd"${ed}/><path d="M-1.9,-27.2 H1.85" stroke="rgba(110,95,70,.5)" stroke-width=".35"/>`;
    // lew u stóp tronu (leży przodem do widza, pyskiem w prawo)
    s += `<g transform="translate(-1.4,0)"><path d="M-4.4,0 C-4.6,-1 -4.1,-2 -3,-2.2 L1.6,-2.3 C2,-3.4 2.9,-4.3 4,-4.2 C5,-4.1 5.4,-3.3 5.2,-2.5 L5.7,-2.1 L5.2,-1.7 C5.4,-1 5.6,-.4 6.2,0 Z" fill="url(#at-kit-col)"${ed}/><path d="M2.2,-2.2 C2.6,-3.4 3.6,-3.8 4.4,-3.4" fill="none" stroke="rgba(110,95,70,.5)" stroke-width=".4"/><circle cx="4.5" cy="-3.3" r=".3" fill="#6f6553"/></g>`;
    return s;
  };

  // Zapieczętowany dzban na dokumenty sprawy (echinos): pękate naczynie z pokrywką przewiązaną sznurem, pieczęć.
  const echinos = (k = 1) => {
    const s = '<path d="M-3.2,0 C-4.6,-1.6 -5.2,-4.6 -4.6,-7 C-4.2,-8.4 -3,-9.2 -2,-9.4 L2,-9.4 C3,-9.2 4.2,-8.4 4.6,-7 C5.2,-4.6 4.6,-1.6 3.2,0 Z" fill="#b66a3c" stroke="#6e3a1c" stroke-width=".45"/>'
      + '<path d="M-3.2,0 C-4.6,-1.6 -5.2,-4.6 -4.6,-7 C-4.2,-8.4 -3,-9.2 -2,-9.4 L2,-9.4 C3,-9.2 4.2,-8.4 4.6,-7 C5.2,-4.6 4.6,-1.6 3.2,0 Z" fill="url(#at-kit-vase)"/>'
      + '<path d="M-2.6,-9.4 C-2.6,-11 2.6,-11 2.6,-9.4 Z" fill="#c9b48c" stroke="#7d6a4c" stroke-width=".4"/>'
      + '<path d="M-3.4,-8.8 C-1,-8 1,-8 3.4,-8.8 M0,-10.6 L0.4,-6.8" fill="none" stroke="#6b5537" stroke-width=".5"/>'
      + '<circle cx="0.5" cy="-6.6" r="1" fill="#a3201b" stroke="#6e140f" stroke-width=".3"/>'
      + '<path d="M-4.5,-5 Q0,-3.8 4.5,-5" fill="none" stroke="#2a1a0c" stroke-width=".6" opacity=".45"/>';
    return k === 1 ? s : `<g transform="scale(${k})">${s}</g>`;
  };

  // Szafa z przegródkami na zwoje (na licu x = X): rama z desek, wnęki, końce zwojów, gdzieniegdzie zwisające
  // kartki z tytułem (sillyboi) — rysunek 2D w układzie lica (u w prawo, v w górę ujemne).
  const shelves = (W, H, seed) => {
    const cols = 3;
    const rows = 5;
    const fw = 1.3;
    const cw = (W - fw * (cols + 1)) / cols;
    const rh = (H - fw * (rows + 1) - 2) / rows;
    let s = `<rect x="0" y="${(-H).toFixed(1)}" width="${W.toFixed(1)}" height="${H.toFixed(1)}" fill="#8b5a2b"/>`;
    s += `<rect x="-0.6" y="${(-H - 1.4).toFixed(1)}" width="${(W + 1.2).toFixed(1)}" height="1.6" fill="#a06a36"/>`;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = fw + c * (cw + fw);
        const y = -H + 1 + fw + r * (rh + fw);
        s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cw.toFixed(1)}" height="${rh.toFixed(1)}" fill="#2a1a0d"/>`;
        const h = AK.hash(seed + r * 3.1, c + 0.7);
        const n = 2 + Math.floor(h * 3);
        for (let i = 0; i < n; i++) {
          const ex = x + cw * (0.2 + 0.6 * AK.hash(seed + i, r + c * 1.7));
          const ey = y + rh * (0.35 + 0.42 * AK.hash(seed + i * 2.3, c + r));
          const tone = AK.hash(seed + i + r, c) > 0.75 ? '#d4bb86' : '#efe4c6';
          s += `<ellipse cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" rx="1.25" ry="1.1" fill="${tone}" stroke="#8a6b3c" stroke-width=".3"/>`;
        }
        if (h > 0.62) {
          const tx = x + cw * 0.55;
          s += `<path d="M${tx.toFixed(1)},${(y + rh - 0.8).toFixed(1)} v1.8" stroke="#8a6b3c" stroke-width=".3"/><rect x="${(tx - 0.8).toFixed(1)}" y="${(y + rh + 0.6).toFixed(1)}" width="1.6" height="1.5" fill="#ece0bf"/>`;
        }
      }
    }
    s += `<path d="M0.4,${(-H + 0.6).toFixed(1)} V-0.4" stroke="rgba(255,226,180,.25)" stroke-width=".5"/>`;
    return s;
  };

  // Bielona tablica z ogłoszeniem (leukoma): biel na desce, rama, pismo jako kreski (bez liter), kołki.
  const board = (W, H, seed) => {
    let s = `<rect x="-0.8" y="${(-H - 0.8).toFixed(1)}" width="${(W + 1.6).toFixed(1)}" height="${(H + 1.6).toFixed(1)}" fill="#6b4421"/>`;
    s += `<rect x="0" y="${(-H).toFixed(1)}" width="${W.toFixed(1)}" height="${H.toFixed(1)}" fill="#eee8d8"/>`;
    let d = '';
    let r2 = '';
    for (let v = -H + 2.2, row = 0; v < -1.6; v += 1.7, row++) {
      let u = 1.2;
      const end = W - 1.2 - (row % 4 === 3 ? W * 0.3 : 0);
      for (let k = 0; u < end && k < 30; k++) {
        const u2 = Math.min(end, u + 1 + AK.hash(seed + row, k) * 2.4);
        if (row === 0) r2 += `M${u.toFixed(1)},${v.toFixed(1)}H${u2.toFixed(1)}`;
        else d += `M${u.toFixed(1)},${v.toFixed(1)}H${u2.toFixed(1)}`;
        u = u2 + 0.55;
      }
    }
    s += `<path d="${d}" stroke="rgba(40,30,20,.6)" stroke-width=".45"/><path d="${r2}" stroke="#9b3a26" stroke-width=".6"/>`;
    s += `<circle cx="1" cy="${(-H + 0.9).toFixed(1)}" r=".45" fill="#3a2a1a"/><circle cx="${(W - 1).toFixed(1)}" cy="${(-H + 0.9).toFixed(1)}" r=".45" fill="#3a2a1a"/>`;
    return s;
  };

  // Rzeczy na blacie stołu do czytania: zwinięte zwoje, zamknięty dyptyk, kałamarz z trzciną (bez rozwiniętego
  // zwoju — ten trzyma czytelnik).
  const desk = (K, gx, gy, ax, z, seed) => {
    const { P, n1 } = K;
    const along = (t) => (ax === 'x' ? [gx + t, gy] : [gx, gy + t]);
    const side = (t) => (ax === 'x' ? [0, t] : [t, 0]);
    let s = '';
    // dyptyk (dwie deski z woskiem, zamknięte, z rzemykiem)
    {
      const [cx, cy] = along(seed > 0.5 ? -0.13 : 0.12);
      s += K.box(cx - 0.055, cy - 0.04, 0.11, 0.08, 1.4, '#7a4e28', z);
      const a = P(cx - 0.055, cy, z + 1.5);
      const b = P(cx + 0.055, cy, z + 1.5);
      s += `<path d="M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}" stroke="#d9c9a0" stroke-width=".45"/>`;
    }
    // dwa zwinięte zwoje
    for (const [t, o] of [[seed > 0.5 ? 0.1 : -0.12, -0.045], [seed > 0.5 ? 0.16 : -0.05, 0.05]]) {
      const [cx, cy] = along(t);
      const [ox, oy] = side(o);
      const a = P(cx + ox - (ax === 'x' ? 0 : 0.06), cy + oy - (ax === 'x' ? 0.06 : 0), z + 1.1);
      const b = P(cx + ox + (ax === 'x' ? 0 : 0.06), cy + oy + (ax === 'x' ? 0.06 : 0), z + 1.1);
      s += `<path d="M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}" stroke="#a88a5a" stroke-width="2.5" stroke-linecap="round"/><path d="M${n1(a[0])},${n1(a[1] - 0.4)}L${n1(b[0])},${n1(b[1] - 0.4)}" stroke="#efe4c6" stroke-width="1.7" stroke-linecap="round"/>`;
      s += K.ell(b, 0.85, 1, '#d4bb86', ' stroke="#8a6b3c" stroke-width=".3"');
    }
    // kałamarz z trzcinowym piórem
    {
      const [cx, cy] = along(seed > 0.5 ? -0.02 : 0.03);
      const [ox, oy] = side(0.06);
      const p = P(cx + ox, cy + oy, z);
      s += K.ell([p[0], p[1] - 0.8], 1.3, 0.6, '#1e1712') + `<rect x="${n1(p[0] - 1.3)}" y="${n1(p[1] - 2.2)}" width="2.6" height="1.4" fill="#2a211a"/>` + K.ell([p[0], p[1] - 2.2], 1.3, 0.55, '#3a2e24');
      s += `<path d="M${n1(p[0] + 0.3)},${n1(p[1] - 2.4)} L${n1(p[0] + 2.6)},${n1(p[1] - 6.4)}" stroke="#c9b27a" stroke-width=".5" stroke-linecap="round"/>`;
    }
    return s;
  };

  function draw(x0, y0, A) {
    const K = AK.plot(A, x0, y0);
    const { P, poly, n1, shade } = K;
    const pieces = [];

    // ---------- ziemia: cień hali, dziedziniec z płyt hymettyjskich, droga od bramy, cienie rekwizytów ----------
    let g = K.sh(0.1, 0.1, 2.95, 5.8, 118, 0.18);
    g += AK.slabs(K, 3.05, 0, 2.95, 6, { c: C.hym, size: 0.5, along: 'y', vary: 0.06 });
    g += AK.slabs(K, 3.05, 2.96, 2.95, 1.04, { c: '#d8d0bf', size: 0.52, along: 'x', vary: 0.035 });
    g += poly([P(3.05, 2.96), P(6, 2.96), P(6, 3.0), P(3.05, 3.0)], 'rgba(60,44,24,.22)') + poly([P(3.05, 3.96), P(6, 3.96), P(6, 4.0), P(3.05, 4.0)], 'rgba(60,44,24,.18)');
    // cienie: herma, ławy, stoły, kapsy, donice (pod wszystkim)
    g += K.sh(5.37, 0.9, 0.16, 0.16, 34, 0.16);
    g += K.sh(5.05, 0.25, 0.85, 0.26, 9, 0.16) + K.sh(4.72, 5.5, 0.8, 0.26, 9, 0.16);
    for (const [gx, gy, ax] of [[3.96, 1.4, 'y'], [4.04, 2.06, 'x'], [3.96, 4.1, 'y'], [3.94, 4.72, 'x']]) {
      const w = ax === 'x' ? 0.5 : 0.24;
      const d = ax === 'x' ? 0.24 : 0.5;
      g += K.sh(gx - w / 2, gy - d / 2, w, d, TOP * 0.5, 0.15);
    }
    for (const [gx, gy] of [[3.62, 1.75], [5.35, 1.75], [5.55, 1.95], [3.58, 5.72]]) { const [x, y] = P(gx, gy); g += K.ell([x - 2.2, y + 0.4], 6.2, 2.4, `rgba(${AK.SH},.24)`); }
    for (const [gx, gy, k] of [[3.22, 5.74, 1.05], [5.7, 1.25, 0.95]]) { const [x, y] = P(gx, gy); g += K.ell([x - 5 * k, y + 0.8], 11 * k, 4 * k, `rgba(${AK.SH},.22)`); }
    pieces.push(K.ground(g));

    // ---------- hala z przedsionkiem ----------
    let s = AK.krepis(K, 0.1, 0.1, 2.95, 5.8, 3, ZS, C.hym, { top: shade(POROS, 0.12), size: 0.46 });
    // hala: ciosy z porosu na ortostatach z jaśniejszego porosu
    s += AK.wall(K, 0.26, 0.26, WX - 0.26, 5.48, CH, 'ashlar', { z: ZS, c: POROS, orthoC: '#d9c8a2', oh: 13, ch: 7.5, blk: 28 });
    // ---- tył przedsionka (lico x = WX): szafy, tablice, dzbany, posąg ----
    // półcień pod stropem przedsionka na ścianie i posadzce
    s += poly(K.fR(WX + 0.003, 0.44, 5.42, ZS, ZE), 'rgba(30,20,8,.12)') + poly(K.fR(WX + 0.003, 0.44, 5.42, ZE - 30, ZE), 'rgba(30,20,8,.22)');
    s += poly(K.topQ(WX, 0.44, XF, 5.42, ZS), 'rgba(40,28,12,.15)');
    // bielone tablice z ogłoszeniami na ścianie
    s += K.onR(WX + 0.004, 2.5, ZS + 30, board(0.62 * AK.U, 15, 3.3));
    s += K.onR(WX + 0.004, 3.92, ZS + 29, board(0.6 * AK.U, 16, 7.1));
    // szafy z przegródkami (bryła z desek, przód z wnękami)
    const cab = (ya, yb, seed) => {
      let t = K.box(WX, ya, 0.14, yb - ya, 42, '#7a4e28', ZS);
      t += K.onR(WX + 0.142, yb, ZS, shelves((yb - ya) * AK.U, 42, seed));
      return t;
    };
    s += cab(0.52, 1.08, 1.3) + cab(1.16, 1.72, 4.1);
    // zapieczętowane dzbany z dokumentami (od tyłu do przodu)
    for (const [gy, k] of [[1.9, 0.95], [2.15, 1.05], [2.4, 0.9]]) s += K.at(P(WX + 0.16, gy, ZS), echinos(k));
    // Matka Bogów na cokole w środkowym przęśle (widać ją między kolumnami)
    s += K.box(WX + 0.02, 2.82, 0.32, 0.36, 7, '#e3dccd', ZS) + K.box(WX, 2.8, 0.36, 0.4, 1.4, '#cfc6b4', ZS + 7);
    s += K.at(P(WX + 0.2, 3.0, ZS + 8.4), meter());
    for (const [gy, k] of [[3.42, 1], [3.66, 0.9]]) s += K.at(P(WX + 0.16, gy, ZS), echinos(k));
    s += cab(4.0, 4.56, 6.7) + cab(4.64, 5.2, 9.2);
    // dalsza ściana boczna przedsionka (anta)
    s += AK.wall(K, WX, 0.26, XF - WX, 0.18, CH, 'ashlar', { z: ZS, c: POROS, orthoC: '#d9c8a2', oh: 13, ch: 7.5, blk: 28 });
    // kolumnada: 7 kolumn doryckich z porosu
    for (const gy of COLS) s += AK.doric(K, CX, gy, ZS, CH, CR, { fill: 'url(#at-kit-poros)', abC: shade(POROS, 0.1) });
    // bliższa ściana boczna przedsionka (lico szczytowe y = 5.74 przechodzi w ścianę hali)
    s += AK.wall(K, WX, 5.42, XF - WX, 0.32, CH, 'ashlar', { z: ZS, c: POROS, orthoC: '#d9c8a2', oh: 13, ch: 7.5, blk: 28 });
    // ściana szczytowa: zamknięte drewniane drzwi archiwum z ryglem i małe okno wysoko
    s += AK.door(K, 'L', 5.74, 0.92, 1.5, ZS, 46, { mat: 'wood', bolt: true, frame: '#d8c9a6' });
    s += AK.win(K, 'L', 5.74, 1.86, 2.1, ZS + 48, 11, { shut: 'closed', frame: '#d8c9a6' });
    // belkowanie doryckie z porosu (tryglify nad kolumnami i środkami przęseł)
    s += AK.entablature(K, R, ZE, 'doric', { h: EH, c: POROS, cols: { y: COLS }, span: 0.36 });
    // dach z dachówki, kalenica wzdłuż y; fronton ku +y z Matką Bogów między lwami
    s += AK.roof(K, R, ZR, 'y', { ped: { fig: pedFig, akro: 0.95 } });
    pieces.push(K.piece(1.5, 3, s));

    // ---------- dziedziniec: stoły do czytania, kapsy, ławy, herma, wawrzyny ----------
    // Pas x 4.4–5.6 zostaje wolny: tamtędy silnik prowadzi od bramy przez środki pól.
    for (const [gx, gy, ax, sd] of [[3.96, 1.4, 'y', 0.3], [4.04, 2.06, 'x', 0.7], [3.96, 4.1, 'y', 0.8], [3.94, 4.72, 'x', 0.2]]) {
      pieces.push(K.piece(gx, gy, AK.table(K, gx, gy, { axis: ax, h: TOP, shadow: false }) + desk(K, gx, gy, ax, TOP, sd)));
    }
    pieces.push(K.piece(3.62, 1.75, AK.capsa(K, 3.62, 1.75, { shadow: false })));
    pieces.push(K.piece(5.35, 1.75, AK.capsa(K, 5.35, 1.75, { shadow: false }) + AK.capsa(K, 5.55, 1.95, { shadow: false, k: 0.9, c: '#6b4426' })));
    pieces.push(K.piece(3.58, 5.72, AK.capsa(K, 3.58, 5.72, { shadow: false, k: 1.05 })));
    // ławy z marmuru ze zwojem i dzbanem (drugi dzban stoi w cieniu przy ławie); herma Hermesa z wieńcem
    const benchScroll = (gx, gy, z) => {
      const a = P(gx - 0.1, gy, z);
      const b = P(gx + 0.1, gy, z);
      return `<path d="M${n1(a[0])},${n1(a[1] - 1.2)}L${n1(b[0])},${n1(b[1] - 1.2)}" stroke="#a88a5a" stroke-width="2.6" stroke-linecap="round"/><path d="M${n1(a[0])},${n1(a[1] - 1.6)}L${n1(b[0])},${n1(b[1] - 1.6)}" stroke="#efe4c6" stroke-width="1.8" stroke-linecap="round"/>` + K.ell([b[0], b[1] - 1.2], 0.9, 1.1, '#d4bb86', ' stroke="#8a6b3c" stroke-width=".3"');
    };
    {
      let b = AK.bench(K, 5.05, 0.25, 0.85, { shadow: false }) + benchScroll(5.3, 0.38, 9);
      b += AK.amphora(K, 5.7, 0.37, 0.75, 'oinochoe', { z: 9, shadow: false });
      b += AK.herm(K, 5.45, 0.98, 'hermes', { face: 'y', wreath: true, shadow: false });
      pieces.push(K.piece(5.05, 0.62, b));
    }
    {
      let b = AK.bench(K, 4.72, 5.5, 0.8, { shadow: false }) + benchScroll(5.05, 5.62, 9);
      b += AK.amphora(K, 4.62, 5.86, 0.9, 'oinochoe', { shadow: false });
      pieces.push(K.piece(4.72, 5.62, b));
    }
    pieces.push(K.piece(3.22, 5.74, AK.planter(K, 3.22, 5.74, { kind: 'laurel', k: 1.05, shadow: false })));
    pieces.push(K.piece(5.7, 1.25, AK.planter(K, 5.7, 1.25, { kind: 'laurel', k: 0.95, shadow: false })));
    return pieces;
  }

  let failed = false;
  (window.Places = window.Places || {}).archive = {
    name: 'Metroon',
    sub: 'czytanie i szukanie',
    plot: [6, 6],
    ground: [{ rect: [3, 0, 3, 6], type: 'paved' }],
    block: [[0, 0, 3, 6], [5, 0, 1, 1]],
    door: [5, 3],
    // czytelnicy przy wysokich stołach (stół przed nimi, lekko z tyłu)
    spots: [
      { x: 4.32, y: 1.08, face: -1, act: 'archive' },
      { x: 3.72, y: 2.42, face: 1, act: 'archive' },
      { x: 4.32, y: 3.78, face: -1, act: 'archive' },
      { x: 3.62, y: 5.08, face: 1, act: 'archive' },
    ],
    sign: [1.5, 3.0, 145],
    draw(x0, y0, A) {
      if (!failed) {
        try {
          return draw(x0, y0, A);
        } catch (e) {
          failed = true;
          console.error('[ateny] Metroon (places/archive.js): błąd rysunku, zostaje moduł Antyku', e);
        }
      }
      return base && typeof base.draw === 'function' ? base.draw(x0, y0, A) : [];
    },
  };
})();
