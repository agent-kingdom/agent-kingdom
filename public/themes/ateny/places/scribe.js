'use strict';
// Ateny: Stoa Królewska (Stoa Basileios) — mała dorycka hala frontem ku +y: osiem kolumn między antami, w głębi
// kolumny w osi pod kalenicą i ściana tylna z bielonymi tablicami (leukomata) na kołkach, dach dwuspadowy
// z dachówki z frontonami na krótkich bokach i terakotowymi grupami akroterialnymi (Tezeusz ze Skironem, Hemera
// z Kefalosem, Pauzaniasz 1.3.1), przed kolumnami stele z prawami. Na placu stoły pisarzy na kozłach ze zwojem,
// kałamarzem z sepią i trzcinowymi piórami, kapsy ze zwojami, pomnik Herosów Eponimów w skrócie (tablica
// ogłoszeń ludu), herma i „kamień” przysiąg (lithos). Biblia: .ai/ateny/BIBLIA.md §2.5. Geometria (działka,
// bloki, drzwi, stanowiska, tabliczka) 1:1 z antyk/places/scribe.js. Bez zestawu window.AtKit zostaje moduł Antyku.
(() => {
  const AK = window.AtKit;
  const ART = window.Art;
  if (!AK || !ART || typeof AK.plot !== 'function') return;
  const BASE = (window.Places || {}).scribe; // moduł Antyku: zapas, gdyby rysunek Aten zawiódł
  const { C } = AK;
  const { n1, shade } = ART;
  const SH = AK.SH;
  // Trzon kolumny w głębi hali, w cieniu dachu (ciemniejszy niż at-kit-colS ganków); raz do A.DEFS.
  if (!/id="at-scr-colD"/.test(ART.DEFS || '')) {
    ART.DEFS = (ART.DEFS || '') + '<linearGradient id="at-scr-colD" x1="0" x2="1"><stop offset="0" stop-color="#5b544a"/><stop offset=".34" stop-color="#736b5e"/><stop offset=".7" stop-color="#958c7b"/><stop offset="1" stop-color="#7d7466"/></linearGradient>';
  }

  // ---------- wymiary stoi (współrzędne działki) ----------
  const KX0 = 0.3; // krepida: dolny stopień jak w Antyku
  const KX1 = 5.7;
  const KY0 = 0.3;
  const KY1 = 2.35;
  const ZS = 9; // stylobat (trzy stopnie po 3 px, każdy cofnięty o 0.08)
  const SX0 = KX0 + 0.16; // stylobat 0.46…5.54 × 0.46…2.19
  const SX1 = KX1 - 0.16;
  const SY0 = KY0 + 0.16;
  const CH = 66; // kolumny
  const CR = 4.2; // promień trzonu: smukła dorycka stoi
  const ZT = ZS + CH; // 75: góra kapiteli
  const EH = 0.3 * CH; // belkowanie
  const ZE = ZT + EH; // okap
  const WT = 0.24; // grubość ścian
  const BY1 = SY0 + 0.02 + 0.22; // lico ściany tylnej (wnętrze hali)
  const CY = 1.93; // oś kolumnady
  const FY = CY + AK.capDepth('doric', CR); // lico belkowania = czoło ant
  const IY = (SY0 + 0.02 + FY) / 2; // oś kolumn wewnętrznych pod kalenicą
  const AX = [SX0 + WT / 2, SX1 - WT / 2]; // osie ant
  const COLS = Array.from({ length: 8 }, (_, i) => AX[0] + ((i + 1) * (AX[1] - AX[0])) / 9);
  const ICOLS = [0, 2, 4, 6].map((i) => (COLS[i] + COLS[i + 1]) / 2);
  const SEG = [KX0, (COLS[1] + COLS[2]) / 2, (COLS[5] + COLS[6]) / 2, KX1 + 0.05]; // odcinki głębi (przerwy w przęsłach)
  const STELES = [SEG[1], (COLS[3] + COLS[4]) / 2, SEG[2]]; // stele przed przęsłami

  // Stanowiska pisarzy: stół z prawej, lekko z tyłu (pisarz jest rysowany przed nim).
  const SPOTS = [
    { x: 1.05, y: 3.35, face: 1, act: 'scribe' },
    { x: 2.45, y: 3.1, face: 1, act: 'scribe' },
    { x: 3.85, y: 3.25, face: 1, act: 'scribe' },
    { x: 5.2, y: 3.05, face: 1, act: 'scribe' },
  ];

  // Pomnik Eponimów: obrys w polach [0,3,1,3] (x 0.1–0.9, y 3.4–5.6, najwyżej 40 px).
  const EP = { x0: 0.2, x1: 0.62, y0: 3.52, y1: 5.48, zb: 18 };
  // Posążki herosów: ziarno (warianty głowy bez petasosu), kąt ramienia, laska.
  const HEROES = [[1, -18, 0], [7, 0, 1], [11, -34, 0], [17, -8, 0], [2, 4, 1], [35, -46, 0], [6, -22, 0], [27, 2, 1], [40, -12, 0], [9, -30, 0]];

  // Wiersze pisma jako kreskowanie (bez liter): n linijek o różnej długości, w układzie 2D lica.
  const hatch = (u0, v0, w, n, dv, seed, col = 'rgba(70,52,32,.55)', sw = 0.45) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      let u = u0;
      const end = u0 + w * (i === n - 1 ? 0.55 : 0.92 + AK.hash(seed, i) * 0.08);
      for (let k = 0; k < 12 && u < end; k++) {
        const u2 = Math.min(end, u + 0.8 + AK.hash(seed + i * 3.1, k) * 2.2);
        d += `M${n1(u)},${n1(v0 + i * dv)}H${n1(u2)}`;
        u = u2 + 0.45 + AK.hash(seed + k, i) * 0.4;
      }
    }
    return d ? `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}"/>` : '';
  };

  // Grupy akroterialne z terakoty (2D, stopy w 0,0, ok. 12 px): sylwetki bez twarzy z kończyn (kreski o okrągłych
  // końcach), tułowia i głowy; dalsze kończyny ciemniejsze, glina z jasnym brzegiem od słońca.
  const CLAY = '#c4703a';
  const CLAY_D = '#9a5530';
  const CLAY_E = '#7a3d1e';
  const limb = (pts, w, c) => `<path d="M${pts.map(([x, y]) => `${x},${y}`).join(' L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const headC = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${CLAY_E}" stroke-width=".25"/>`;
  // niska płyta, na której stoi grupa na szczycie frontonu
  const plinth = (w) => `<path d="M${-w / 2},0.9 L${w / 2},0.9 L${w / 2 - 0.4},-0.1 L${-w / 2 + 0.4},-0.1 Z" fill="#a85a30" stroke="${CLAY_E}" stroke-width=".25"/>`;
  // Tezeusz w wykroku chwyta Skirona za stopy i zrzuca go głową w dół (Pauzaniasz 1.3.1; jak na wazach).
  const groupTheseus = () => plinth(7.4) + limb([[-0.2, -6.3], [-1.6, -3.4], [-3, -0.5], [-3.7, -0.4]], 1.15, CLAY_D)
    + limb([[0.8, -9.3], [2.1, -8.7], [3.3, -7.9]], 0.85, CLAY_D)
    // Skiron: stopy w dłoniach Tezeusza, ciało spada ku dołowi z przodu, ręce rozrzucone
    + limb([[3.5, -7.8], [4.3, -5.6], [4.7, -4.6]], 0.95, CLAY_D) + limb([[4.7, -4.6], [5.8, -6.2], [5.6, -7.6]], 0.95, CLAY_D)
    + limb([[4.7, -4.6], [5.3, -2]], 2.2, CLAY) + limb([[5.1, -2.5], [6.6, -2.8]], 0.75, CLAY) + limb([[5.1, -2.5], [3.9, -1.6]], 0.75, CLAY_D)
    + headC(5.55, -1.05, 0.8, CLAY)
    // Tezeusz: tułów pochylony naprzód, bliższa noga, bliższe ramię, głowa
    + limb([[-0.2, -6.3], [0.8, -9.9]], 2.7, CLAY) + limb([[-0.1, -6.3], [1.3, -3.4], [2.1, -0.5], [2.8, -0.4]], 1.3, CLAY)
    + limb([[0.8, -9.4], [2.4, -8.3], [3.6, -7.5]], 0.9, CLAY) + headC(1.15, -11, 0.95, CLAY)
    + '<path d="M1.4,-9.8 L-.1,-6.6" fill="none" stroke="#e08a52" stroke-width=".4" stroke-linecap="round" opacity=".8"/>';
  // Hemera (skrzydlata, w peplosie) w biegu porywa młodego Kefalosa, trzymając go przed sobą.
  const groupHemera = () => plinth(6.4) + '<path d="M-.3,-9.1 C-2.6,-10.4 -4.4,-12.7 -5,-15.4 C-3.7,-14.1 -2.5,-13.7 -1.5,-13.7 C-2.4,-12.6 -1.7,-11.1 -.1,-9.9 Z" fill="#b0603a" stroke="#7a3d1e" stroke-width=".3"/>'
    + '<path d="M.2,-9.4 C-1.2,-11.5 -1.6,-13.6 -1,-16 C-.4,-14.6 .4,-13.9 1.1,-13.6 C.5,-12.5 .7,-11 1.5,-9.8 Z" fill="#a85a34" stroke="#7a3d1e" stroke-width=".3"/>'
    + limb([[-0.4, -6], [-1.9, -3.1], [-2.8, -0.4]], 1.05, CLAY_D)
    + '<path d="M-.7,-9.8 L1.3,-9.7 L1.7,-7.4 L2.5,-3.2 L3.2,-.4 L.9,-.5 L.3,-2.6 L-1.6,-.4 L-2.6,-.6 L-1.5,-4.3 L-1.1,-7.5 Z" fill="' + CLAY + '" stroke="' + CLAY_E + '" stroke-width=".25" stroke-linejoin="round"/>'
    + '<path d="M.9,-9.3 L1.6,-6.8 L2.2,-3.3" fill="none" stroke="#e08a52" stroke-width=".35" opacity=".8"/>'
    + headC(0.35, -10.8, 0.9, CLAY) + headC(-0.45, -11.2, 0.5, CLAY_D)
    // Kefalos: mniejszy, odchylony, nogi zwisają
    + limb([[2.7, -5.6], [3.5, -3.8], [3.2, -2.2]], 0.8, CLAY_D) + limb([[2.7, -5.6], [2.3, -3.6], [2.6, -2.1]], 0.8, CLAY_D)
    + limb([[2.7, -5.6], [2.6, -8.4]], 1.6, CLAY_D) + headC(2.85, -9.35, 0.7, CLAY_D) + limb([[2.6, -8], [3.8, -9.6]], 0.6, CLAY_D)
    // ramiona Hemery obejmują Kefalosa
    + limb([[0.9, -9.1], [2.3, -7.9], [3.2, -6.9]], 0.75, CLAY);

  function draw(x0, y0, A) {
    const K = AK.plot(A, x0, y0);
    const { P, poly, seg } = K;
    const pieces = [];
    const add = (gx, gy, s) => pieces.push(K.piece(gx, gy, s));
    const xy = (p) => `${n1(p[0])},${n1(p[1])}`;

    // ---------- teren ----------
    {
      let g = K.sh(KX0, KY0, KX1 - KX0, KY1 - KY0, 100, 0.15);
      // cień kontaktowy u stóp krepidy
      g += seg(P(KX0, KY1), P(KX1, KY1), `rgba(${SH},.3)`, 3) + seg(P(KX1, KY0), P(KX1, KY1), `rgba(${SH},.24)`, 3);
      // ścieżka z płyt od wejścia ku schodom stoi
      for (let i = 0; i < 6; i++) {
        const gy = 5.62 - i * 0.5;
        const gx = 3.42 - i * 0.1;
        g += poly([P(gx - 0.24, gy - 0.22), P(gx + 0.24, gy - 0.22), P(gx + 0.24, gy + 0.22), P(gx - 0.24, gy + 0.22)], i % 2 ? '#c6c0b0' : '#bdb8aa', ' stroke="rgba(90,84,70,.35)" stroke-width=".6"');
      }
      // wytarte płyty przy stołach i plamy sepii
      for (const sp of SPOTS) {
        g += K.ell(P(sp.x + 0.12, sp.y - 0.1), 22, 9, 'rgba(120,98,66,.12)');
        g += K.ell(P(sp.x + 0.4, sp.y - 0.12), 1.7, 0.85, 'rgba(48,34,24,.42)') + K.ell(P(sp.x + 0.47, sp.y - 0.2), 0.9, 0.45, 'rgba(48,34,24,.36)');
      }
      // cienie: pomnik Eponimów, herma, kamień
      g += K.sh(EP.x0 - 0.04, EP.y0 - 0.04, EP.x1 - EP.x0 + 0.08, EP.y1 - EP.y0 + 0.08, 34, 0.17);
      g += K.sh(2.62 - 0.12, 5.58 - 0.12, 0.24, 0.24, 34, 0.16);
      g += K.sh(4.55, 5.22, 0.9, 0.6, 16, 0.2);
      pieces.push(K.ground(g));
    }

    // ---------- krepida i stylobat (niski kawałek, rysowany przed wszystkim) ----------
    {
      let s = AK.krepis(K, KX0, KY0, KX1 - KX0, KY1 - KY0, 3, ZS, C.hym, { top: '#c2c5c2', size: 0.4 });
      // posadzka hali w cieniu dachu, ciemniej w głębi
      s += poly(K.topQ(SX0 + WT, BY1, SX1 - WT, FY, ZS), `rgba(${SH},.44)`) + poly(K.topQ(SX0 + WT, BY1, SX1 - WT, (BY1 + FY) / 2, ZS), `rgba(${SH},.22)`);
      add(0, 2.25, s);
    }

    // ---------- elementy hali ----------
    // Ściana tylna od wnętrza (w głębokim cieniu): widać ją tylko do ok. 30 px nad stylobatem.
    const backWall = (wa, wb) => {
      let s = poly(K.fL(BY1, wa, wb, ZS, ZT), shade(C.poros, -0.56));
      s += poly(K.fL(BY1, wa, wb, ZS, ZS + 4), shade(C.hym, -0.55));
      // bielone tablice z drewna (leukomata) z kreskowaniem pisma, na kołkach
      for (let t = 0.85; t < 5.2; t += 0.62) {
        const xa = t + AK.hash(t, 2) * 0.06;
        const w = 0.3 + AK.hash(t, 5) * 0.08;
        if (xa < wa || xa + w > wb) continue;
        const za = ZS + 6 + AK.hash(t, 7) * 2;
        const zb = za + 11 + AK.hash(t, 9) * 3;
        s += poly(K.fL(BY1 + 0.004, xa - 0.02, xa + w + 0.02, za - 1, zb + 1), '#3a2818');
        s += poly(K.fL(BY1 + 0.006, xa, xa + w, za, zb), '#aaa293');
        s += K.onL(BY1 + 0.008, xa, zb, hatch(1.2, 2.4, w * 35.78 - 2.4, Math.floor((zb - za - 3.4) / 1.9), 1.9, Math.round(t * 13), 'rgba(40,28,16,.55)', 0.4));
        // kołek i sznurek nad tablicą
        const pg = P(xa + w / 2, BY1 + 0.01, zb + 4);
        s += seg(P(xa + w / 2, BY1 + 0.01, zb + 1), pg, '#2a1d12', 0.4) + K.circ(pg, 0.75, '#2a1d12');
      }
      // wieniec z mirtu na kołku w przerwie między tablicami (ślad życia)
      if (wa < 2.6 && wb > 2.6) {
        const [wx, wy] = P(2.6, BY1 + 0.01, ZS + 20);
        s += `<ellipse cx="${n1(wx)}" cy="${n1(wy + 2.6)}" rx="2.4" ry="2.8" fill="none" stroke="#3f5a33" stroke-width="1.3"/>` + K.circ([wx, wy - 0.2], 0.7, '#2a1d12');
      }
      // mrok pod stropem
      s += poly(K.fL(BY1 + 0.01, wa, wb, ZS + 14, ZT), `rgba(${SH},.34)`);
      return s;
    };
    // Kolumna wewnętrzna w osi (w cieniu, bez żłobków); jej góra chowa się za belkowaniem frontu.
    const inner = (gx) => AK.doric(K, gx, IY, ZS, 84, 3.9, { fill: 'url(#at-scr-colD)', flutes: false, shadow: false, abC: '#8a8274' });
    // Ściana boczna z antą (z porosu z ortostatami, kapitel anty z marmuru); lewa pokazuje lico wewnętrzne.
    const sideWall = (xa) => {
      let s = AK.wall(K, xa, SY0 + 0.02, WT, FY - SY0 - 0.02, CH - 3, 'ashlar', { z: ZS });
      if (xa < 1) s += poly(K.fR(xa + WT + 0.002, BY1, FY - 0.03, ZS, ZT), `rgba(${SH},.5)`) + poly(K.fR(xa + WT + 0.003, BY1, FY - 0.03, ZT - 30, ZT), `rgba(${SH},.2)`);
      const zc = ZS + CH - 3;
      s += K.box(xa - 0.025, FY - 0.3, WT + 0.05, 0.325, 3, C.marbleL, zc);
      const a = P(xa - 0.025, FY + 0.027, zc + 1.4);
      const b = P(xa + WT + 0.025, FY + 0.027, zc + 1.4);
      const c = P(xa + WT + 0.027, FY - 0.3, zc + 1.4);
      const pl = `M${xy(a)}L${xy(b)}L${xy(c)}`;
      return s + `<path d="${pl}" fill="none" stroke="${C.red}" stroke-width=".8" stroke-dasharray="1.1 1.1" opacity=".78"/><path d="${pl}" fill="none" stroke="${C.blue}" stroke-width=".8" stroke-dasharray="1.1 1.1" stroke-dashoffset="1.1" opacity=".78"/>`;
    };
    // Stela z prawem na stylobacie przed przęsłem (napis to kreskowanie).
    const stele = (gx, i) => AK.stele(K, gx, (CY + 0.1 + KY1 - 0.16) / 2 + 0.01, 30 + (i % 2) * 3, { z: ZS, face: 'y', base: false, crown: i === 1 ? 'pediment' : 'palmette', w: 0.19 });

    const R = { x0: SX0 - 0.02, y0: SY0, x1: SX1 + 0.02, y1: FY };
    const cols = { x: [AX[0], ...COLS, AX[1]] };

    // ---------- stoa w trzech odcinkach głębi (agenci za stoą i przed nią rysują się we właściwej kolejności) ----------
    for (let k = 0; k < 3; k++) {
      const a = SEG[k];
      const b = SEG[k + 1];
      let s = '';
      const wa = Math.max(a, SX0 + WT);
      const wb = Math.min(b, SX1 - WT);
      if (wb > wa) s += backWall(wa, wb);
      for (const gx of ICOLS) if (gx >= a && gx < b) s += inner(gx);
      if (k === 0) s += sideWall(SX0);
      for (const gx of COLS) if (gx >= a && gx < b) s += AK.doric(K, gx, CY, ZS, CH, CR);
      if (k === 2) s += sideWall(SX1 - WT);
      STELES.forEach((gx, i) => { if (gx >= a && gx < b) s += stele(gx, i); });
      s += AK.entablature(K, R, ZT, 'doric', { cols, colH: CH, cut: { x: [Math.max(a, R.x0), Math.min(b, R.x1)] } });
      add(a, 2.0, s);
    }

    // ---------- dach w jednym kawałku, z frontonem od +x i grupami akroterialnymi na obu szczytach ----------
    // Dach jest wyżej niż znaki pisarzy na placu, więc może iść po całej stoi.
    {
      let s = AK.roof(K, R, ZE, 'x', { ped: { fig: 'none', akro: 0 } });
      const ap = AK.pedApex(K, 'x', R, ZE);
      const oh = 0.06;
      const far = P(R.x0 - oh, (R.y0 + R.y1) / 2, ZE + ap.rh + 1);
      s += AK.palmette(K, [ap.left[0], ap.left[1] - 0.8], 0.42) + AK.palmette(K, [ap.right[0], ap.right[1] - 0.8], 0.42);
      s += K.at(far, `<g transform="scale(.95)">${groupHemera()}</g>`);
      s += K.at(ap.apex, groupTheseus());
      add(0, 6.3, s);
    }

    // ---------- stoły pisarzy na kozłach: zwój, kałamarz z sepią, trzcinowe pióra ----------
    const desk = (gx, gy, i) => {
      const h = 16;
      let c = AK.table(K, gx, gy, { axis: 'x', len: 0.46, dep: 0.26, h });
      if (i % 2) {
        // rozwinięty zwój papirusu z dwoma zwiniętymi końcami
        c += poly(K.topQ(gx - 0.15, gy - 0.07, gx + 0.11, gy + 0.08, h + 0.3), '#e4d6b2', ' stroke="#a08a5c" stroke-width=".35"');
        for (const t of [-0.03, 0.01, 0.05]) c += seg(P(gx - 0.12, gy + t, h + 0.4), P(gx + 0.07, gy + t, h + 0.4), 'rgba(60,40,20,.42)', 0.42);
        c += seg(P(gx - 0.155, gy - 0.08, h + 1), P(gx - 0.155, gy + 0.09, h + 1), '#c9b07a', 1.9) + seg(P(gx + 0.115, gy - 0.08, h + 1), P(gx + 0.115, gy + 0.09, h + 1), '#d4bb86', 1.9);
      } else {
        // zwinięte zwoje na blacie
        c += seg(P(gx - 0.16, gy - 0.02, h + 1), P(gx + 0.04, gy - 0.06, h + 1), '#d4bb86', 2) + seg(P(gx - 0.12, gy + 0.06, h + 1), P(gx + 0.06, gy + 0.03, h + 1), '#c9b07a', 2);
        c += K.ell(P(gx + 0.045, gy - 0.06, h + 1), 0.8, 1, '#a08a5c') + K.ell(P(gx + 0.065, gy + 0.03, h + 1), 0.8, 1, '#a08a5c');
      }
      // kałamarz (czarny połysk) z sepią i dwa trzcinowe pióra
      const ink = P(gx + 0.17, gy - 0.06, h);
      c += `<path d="M${n1(ink[0] - 1.6)},${n1(ink[1])} L${n1(ink[0] - 1.6)},${n1(ink[1] - 2.6)} L${n1(ink[0] + 1.6)},${n1(ink[1] - 2.6)} L${n1(ink[0] + 1.6)},${n1(ink[1])} Q${n1(ink[0])},${n1(ink[1] + 0.8)} ${n1(ink[0] - 1.6)},${n1(ink[1])} Z" fill="${C.glaze}"/>`;
      c += K.ell([ink[0], ink[1] - 2.6], 1.6, 0.6, '#3a2418') + K.ell([ink[0] + 0.5, ink[1] - 1.6], 0.5, 0.9, 'rgba(255,255,255,.28)');
      c += seg([ink[0] + 0.3, ink[1] - 2.8], [ink[0] + 3.2, ink[1] - 9], '#c9b58a', 0.7) + seg(P(gx + 0.02, gy + 0.1, h + 0.4), P(gx + 0.2, gy + 0.08, h + 0.4), '#b9a274', 0.6);
      return c;
    };
    SPOTS.forEach((sp, i) => {
      const dx = sp.x + 0.32;
      const dy = sp.y - 0.36;
      add(dx, dy, desk(dx, dy, i));
    });
    add(1.72, 2.7, AK.capsa(K, 1.72, 2.7));
    add(4.52, 2.62, AK.capsa(K, 4.52, 2.62, { k: 0.92, c: '#6e4528' }));

    // ---------- pomnik Herosów Eponimów (skrót): cokół, posążki z brązu, tablice ogłoszeń, ogrodzenie ----------
    {
      const { x0: ex0, x1: ex1, y0: ey0, y1: ey1, zb } = EP;
      let s = '';
      // tylne ogrodzenie (prawie niewidoczne za cokołem)
      const post = (px, py, h = 9) => K.box(px - 0.025, py - 0.025, 0.05, 0.05, h, C.lime) + K.box(px - 0.032, py - 0.032, 0.064, 0.064, 1.2, shade(C.lime, 0.1), h);
      const FX0 = 0.15;
      const FX1 = 0.7;
      const FY0 = ey0 - 0.08;
      const FY1 = ey1 + 0.08;
      const ys = [];
      for (let t = FY0; t <= FY1 + 0.001; t += (FY1 - FY0) / 6) ys.push(t);
      for (const py of ys) s += post(FX0, py);
      s += seg(P(FX0, FY0, 6.6), P(FX0, FY1, 6.6), C.woodD, 1);
      s += post(FX0 + (FX1 - FX0) / 2, FY0);
      s += seg(P(FX0, FY0, 6.6), P(FX1, FY0, 6.6), C.woodD, 1);
      // płyta, trzon cokołu z porosu, gzyms z marmuru
      s += K.box(ex0, ey0, ex1 - ex0, ey1 - ey0, 3, C.hym);
      s += K.box(ex0 + 0.04, ey0 + 0.04, ex1 - ex0 - 0.08, ey1 - ey0 - 0.08, zb - 5, C.poros, 3);
      s += K.box(ex0 + 0.01, ey0 + 0.01, ex1 - ex0 - 0.02, ey1 - ey0 - 0.02, 2, C.marbleL, zb - 2);
      // bielone tablice pod posążkami, na licu od placu (x = ex1 − 0.04)
      const XF = ex1 - 0.04;
      for (let i = 0; i < 10; i++) {
        const gy = ey0 + 0.13 + (i * (ey1 - ey0 - 0.26)) / 9;
        const za = 6.5 + (i % 3) * 0.5;
        s += poly(K.fR(XF + 0.004, gy - 0.065, gy + 0.065, za, za + 6.5), '#5a4028') + poly(K.fR(XF + 0.006, gy - 0.055, gy + 0.055, za + 0.4, za + 6.1), '#ece6d6');
        s += K.onR(XF + 0.008, gy + 0.05, za + 6.1, hatch(0.6, 1.4, 2.6, 3, 1.5, i * 7, 'rgba(60,44,26,.6)', 0.35));
      }
      // posążki herosów z brązu (ok. 15 px), wszyscy patrzą ku placowi (+x)
      const T = A.AT_TOOLS || {};
      const staff = T.bakteria || '';
      const hand = staff.replace(/^<path[^>]*\/>/, '');
      const list = HEROES.map(([seed, arm, st], i) => ({ seed, arm, st, gy: ey0 + 0.14 + (i * (ey1 - ey0 - 0.28)) / 9 }));
      for (const h of list) {
        const [sx, sy] = P((ex0 + ex1) / 2 - 0.01, h.gy, zb);
        let fig;
        if (typeof A.atCitizen === 'function') {
          fig = A.atCitizen({ color: '#888888', hero: true, palette: 'bronze', seed: h.seed, pose: { arm: h.arm }, face: false, tool: h.st ? staff : hand });
        } else fig = AK.fig('stand', 30, { c: C.statue });
        s += `<ellipse cx="${n1(sx - 1)}" cy="${n1(sy + 0.3)}" rx="3.6" ry="1.2" fill="rgba(${SH},.3)"/>`;
        s += `<g transform="translate(${n1(sx)},${n1(sy)}) scale(.5)">${fig}</g>`;
      }
      // przednie ogrodzenie: kamienne słupki z drewnianą poręczą
      s += seg(P(FX1, FY0, 6.6), P(FX1, FY1, 6.6), C.wood, 1.1);
      for (const py of ys) s += post(FX1, py);
      s += post(FX0 + (FX1 - FX0) / 2, FY1) + seg(P(FX0, FY1, 6.6), P(FX1, FY1, 6.6), C.wood, 1.1);
      // głębokość bliższego końca pomnika: pisarz z (1.05, 3.35) i pomocnik, którego silnik stawia obok
      // (ok. (0.88, 3.64)), są przed nim i rysują się na wierzchu
      add(0.4, 3.9, s);
    }

    // ---------- herma Hermesa przy wejściu ----------
    add(2.62, 5.58, AK.herm(K, 2.62, 5.58, 'hermes', { face: 'x', wreath: true }));

    // ---------- „kamień” przysiąg (lithos): płaski blok płowego wapienia, wtórnie użyte nadproże ----------
    {
      const x = 4.55;
      const y = 5.22;
      const w = 0.9;
      const d = 0.6;
      const h = 15;
      const LIME = '#b9a074';
      const hc = h - 2; // pod zaokrągloną krawędzią
      let s = K.box(x, y, w, d, hc, LIME);
      // zaokrąglone, wytarte krawędzie: pochyłe pasy między licami a wierzchem, z obtłuczonym rogiem
      const t = 0.05;
      s += poly([P(x, y + d, hc), P(x + w, y + d, hc), P(x + w - t, y + d - t, h), P(x + t, y + d - t, h)], shade(LIME, -0.06));
      s += poly([P(x + w, y, hc), P(x + w, y + d, hc), P(x + w - t, y + d - t, h), P(x + w - t, y + t, h)], shade(LIME, 0.04));
      s += poly([P(x + t, y + t, h), P(x + w - t, y + t, h), P(x + w - t, y + d - t, h), P(x + t, y + d - t, h)], shade(LIME, 0.12));
      s += poly([P(x + w - 0.2, y + d, hc - 1), P(x + w, y + d, hc - 0.5), P(x + w, y + d - 0.16, hc), P(x + w - 0.06, y + d - 0.05, h)], shade(LIME, -0.2));
      // wtarte miejsce pośrodku wierzchu (tu stawali przysięgający archonci), jasne brzegi od słońca
      s += K.ell(P(x + w * 0.52, y + d * 0.5, h), 10, 4, 'rgba(255,246,226,.2)');
      s += seg(P(x + t, y + d - t, h), P(x + w - t, y + d - t, h), 'rgba(255,246,226,.4)', 0.5) + seg(P(x + w - t, y + d - t, h), P(x + w - t, y + t, h), 'rgba(255,246,226,.5)', 0.5);
      // pory, smugi i spękania wapienia na obu licach
      let pits = '';
      for (let i = 0; i < 18; i++) {
        const onLeft = i % 3 !== 2;
        const p = onLeft ? P(x + 0.05 + AK.hash(i, 1.1) * (w - 0.1), y + d, 1.5 + AK.hash(i, 2.3) * (hc - 3)) : P(x + w, y + 0.05 + AK.hash(i, 1.7) * (d - 0.1), 1.5 + AK.hash(i, 2.9) * (hc - 3));
        pits += `M${n1(p[0])},${n1(p[1])}h${n1(0.6 + AK.hash(i, 4) * 0.8)}`;
      }
      s += `<path d="${pits}" stroke="rgba(80,62,36,.42)" stroke-width=".65" stroke-linecap="round"/>`;
      s += poly(K.fL(y + d + 0.002, x + 0.15, x + 0.42, 1, hc - 4), 'rgba(70,52,30,.1)') + poly(K.fR(x + w + 0.002, y + 0.1, y + 0.3, 1, hc - 3), 'rgba(70,52,30,.08)');
      s += `<path d="M${xy(P(x + w * 0.62, y + d, hc))} L${xy(P(x + w * 0.58, y + d, hc - 4))} L${xy(P(x + w * 0.6, y + d, hc - 9))}" fill="none" stroke="rgba(70,52,30,.5)" stroke-width=".5"/>`;
      s += seg(P(x + w, y + d * 0.3, hc), P(x + w, y + d * 0.42, hc - 7), 'rgba(70,52,30,.42)', 0.5);
      add(x + w / 2, y + d / 2, s);
    }
    return pieces;
  }

  // Rysunek Aten, a gdyby zawiódł — moduł Antyku na tej samej działce (błąd zostaje w konsoli).
  function safeDraw(x0, y0, A) {
    try {
      return draw(x0, y0, A);
    } catch (e) {
      console.error('[ateny] Stoa Królewska: rysunek zawiódł, zostaje rysunek Antyku', e);
      if (BASE && typeof BASE.draw === 'function') return BASE.draw(x0, y0, A);
      throw e;
    }
  }

  try {
    if (typeof AK.krepis !== 'function' || typeof AK.roof !== 'function') return;
    // próbny rysunek (ok. 1 ms): gdy zestaw albo rysunek rzuca, moduł się nie rejestruje i zostaje Antyk
    draw(0, 0, ART);
    (window.Places = window.Places || {}).scribe = {
      name: 'Stoa Królewska',
      sub: 'teksty i dokumenty',
      plot: [6, 6],
      ground: [{ rect: [0, 0, 6, 6], type: 'paved' }],
      block: [[0, 0, 6, 2], [1, 2, 2, 1], [4, 2, 2, 1], [0, 3, 1, 3], [2, 5, 1, 1], [4, 5, 2, 1]],
      door: [3, 5],
      spots: SPOTS.map(({ x, y, face, act }) => ({ x, y, face, act })),
      sign: [3.0, 1.24, 120],
      draw: safeDraw,
    };
  } catch (e) {
    console.warn('[ateny] Stoa Królewska niedostępna — zostaje Pisarnia Antyku', e);
  }
})();
