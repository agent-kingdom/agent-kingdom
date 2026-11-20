'use strict';
// Naparstkowo: części statusu royal (Fable; NP_RIG_PARTS.sets.royal; spec §B.1). Dostojnik zwykle siedzi w palankinie
// (rig/palanquin.js), ale te same części nosi, gdy idzie pieszo, wysiada albo klęczy. Brakujący klucz bierze base.
//   naparstek  porcelana (#fbf6ee, malowane kwiatki z pięciu kropek: koral i fiolet) albo srebro n-ag — wybór z ziarna;
//              na czubku szklany koralik r 1,1 z blaskiem (przy pracy świeci, .nlamp); bez lampki i szpilki
//   tułów      kamizelka z brokatu (krem i złoto) obszyta galonem z pasmanterii; złoty pasek z perłą zamiast sprzączki;
//              szal z centymetra ze złotymi kreskami
//   peleryna   żakard: wzór w rombek na kolorze drużyny (jaśniejsze romby z ciemną kropką), też na naramienniku
//   stopy      haftowane pantofle (śliwkowy aksamit, złote wąsy haftu, perełka na nosku)
(() => {
  const D = window.NpDraw;
  const P = window.NP_RIG_PARTS;
  const kit = P?.kit;
  if (!D || !kit) return;
  const { ell, r2, OV, INK, olX, shade, toBone } = D;
  const { W, T, TM, far, tapeScarf } = kit;

  // ---------- naparstek: porcelana z kwiatkami albo srebro, szklany koralik ----------
  const PORC = { body: '#fbf6ee', cls: '', rim: 'url(#n-rim)', stroke: '#5c4a44', pit: '#c9b8a8', knurl: false };
  const SILV = { body: 'url(#n-ag)', cls: 'nag', rim: '#dfe3e8', rimCls: '', stroke: '#2f3338', pit: '#4a4f57' };
  const flower = (x, y, r, col) => {
    const pts = [];
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 - 90) * (Math.PI / 180);
      pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.62]);
    }
    return `<path d="${T(ell(pts))}" fill="${col}"/><path d="${T(ell([[x, y, r * 0.45]]))}" fill="#e4bd72"/>`;
  };
  const leaf = (x, y, a) => `<path d="${T(`M${x},${y} q${r2(Math.cos(a) * 1.1)},${r2(Math.sin(a) * 1.1 - 0.5)} ${r2(Math.cos(a) * 1.6)},${r2(Math.sin(a) * 1.6)} q${r2(-Math.cos(a) * 0.4)},.5 ${r2(-Math.cos(a) * 1.6)},${r2(-Math.sin(a) * 1.6)} Z`)}" fill="#8fae7a"/>`;
  function thimbleOf(hero, seed) {
    const [w, h] = hero ? [9.6, 7] : [9, 6.4];
    const silver = ((seed >>> 4) & 1) === 1;
    const th = D.thimble(1, -30.6, w, h, TM, [], [[3.6, -33.6, 0.32, 1.5]], silver ? SILV : PORC);
    const top = -30.6 - h;
    let paint = '';
    if (!silver) {
      paint = leaf(-0.6, -33.3, Math.PI * 0.85) + leaf(3.6, -32.6, 0.2)
        + flower(-1.4, -33.4, 0.62, '#e8705a') + flower(2.2, -34.2, 0.58, '#8f6fc0') + flower(4.15, -32.3, 0.5, '#e8705a')
        + `<path d="${T(`M-3.2,-31.6 Q1,${r2(-30.6 + 0.2)} 5.2,-31.6`)}" fill="none" stroke="#d6a64c" stroke-width=".3"/>`;
    }
    const bead = `<path class="nlamp" d="${T(ell([[1, top - 1.2, 3.4, 3.2]]))}" fill="url(#n-lamp)"/>`
      + `<path d="${T(ell([[1, top - 0.85, 1.1]]))}" fill="${silver ? '#7f9fd0' : '#d3546b'}" stroke="${silver ? '#2f4a7a' : '#7a2236'}" stroke-width=".3"/>`
      + `<path d="${T(ell([[0.65, top - 1.25, 0.38, 0.3]]))}" fill="#fff" fill-opacity=".9"/><path d="${T(ell([[1.45, top - 0.45, 0.22]]))}" fill="#fff" fill-opacity=".45"/>`;
    return { ol: `${th.ol} ${T(ell([[1, top - 0.85, 1.1]]))}`, svg: th.fill + paint + bead };
  }
  const TH = {};
  const thOf = (c) => (TH[`${!!c.hero}${((c.seed >>> 4) & 1)}`] ||= thimbleOf(!!c.hero, c.seed >>> 0));
  const thimble = {
    ol: (c) => thOf(c).ol,
    svg: (c) => `<g class="hat">${thOf(c).svg}</g>`,
  };

  // ---------- tułów: kamizelka z brokatu, galon, złoty pasek z perłą, szal ze złotymi kreskami ----------
  const TORSO = W(D.torsoD);
  const VEST = W('M-4.4,-23 C-3.6,-23.4 -2.9,-23.7 -2.2,-23.9 L.95,-18.4 L3.4,-23.95 C4.1,-23.65 4.7,-23.3 5.2,-23 C5.8,-19.8 6.4,-16.6 6.62,-14 L2.9,-14 L1.95,-13.2 L1,-14 L-5.67,-14 C-5.3,-17 -4.9,-20 -4.4,-23 Z');
  // wzór brokatu: drobne złote liliowe czwórki w rzędach przesuniętych o pół kroku
  let motif = '';
  for (let row = 0, y = -22.6; y < -14.4; y += 1.45, row++) {
    for (let x = -4.4 + (row % 2) * 0.9; x < 6.2; x += 1.8) {
      const edgeL = -4.4 - ((y + 23) / 9) * 1.2;
      const edgeR = 5.2 + ((y + 23) / 9) * 1.4;
      const inV = y < -18.4 && x > -2.2 + ((y + 23.9) / 5.5) * 3.15 - 0.4 && x < 3.4 - ((y + 23.95) / 5.55) * 2.45 + 0.4;
      if (x < edgeL + 0.5 || x > edgeR - 0.5 || inV) continue;
      motif += `M${r2(x)},${r2(y - 0.45)} L${r2(x + 0.3)},${r2(y)} L${r2(x)},${r2(y + 0.45)} L${r2(x - 0.3)},${r2(y)} Z `;
    }
  }
  const MOTIF = W(motif);
  const GALLOON = W('M-2.2,-23.9 L.95,-18.4 L3.4,-23.95 M.95,-18.4 L1.95,-13.25 M-5.6,-14.05 L1,-14.05 L1.95,-13.25 L2.9,-14.05 L6.6,-14.05');
  const BELT = W('M-5.25,-15.7 L6.05,-15.7 L6.15,-14.2 L-5.35,-14.2 Z');
  const BELT_DOTS = W(ell([-4.4, -3.2, -2, -0.8, 3.2, 4.4, 5.5].map((x) => [x, -14.95, 0.18])));
  const PEARL = W(ell([[1.35, -14.95, 0.85]]));
  const CHIN = W(D.pathT('M-2.7,-22.95 Q1.3,-19.5 5.15,-22.7 Q1.3,-21.15 -2.7,-22.95 Z', D.HEAD_M));
  const SC = { true: tapeScarf(true, '#b8892e', '#e4bd72'), false: tapeScarf(false, '#b8892e', '#e4bd72') };
  const torso = {
    ol: (c) => `${TORSO} ${SC[!!c.hero].ol}`,
    svg: (c) => `<path class="nln" d="${TORSO}" fill="url(#n-ln)" stroke="${INK}" stroke-width="1.15" stroke-linejoin="round" paint-order="stroke"/>`
      + `<path d="${VEST}" fill="#ead08a" stroke="#7a5420" stroke-width=".42" stroke-linejoin="round"/><path d="${MOTIF}" fill="#c99a45" fill-opacity=".8"/><path d="${VEST}"${OV} fill-opacity=".75"/>`
      + `<path d="${GALLOON}" fill="none" stroke="#a8792c" stroke-width=".7" stroke-linejoin="round"/><path d="${GALLOON}" fill="none" stroke="#f6e3a8" stroke-width=".26" stroke-dasharray=".25 .35"/>`
      + `<path d="${BELT}" fill="#d6a64c" stroke="#7a5420" stroke-width=".3"/><path d="${BELT_DOTS}" fill="#fff4cc"/>`
      + `<path class="nmop" d="${PEARL}" fill="url(#n-mop)" stroke="#8a7a6a" stroke-width=".2"/><path d="${W(ell([[1.1, -15.25, 0.25]]))}" fill="#fff"/>`
      + `<path d="${CHIN}" fill="#3a2440" fill-opacity=".17"/>`
      + SC[!!c.hero].svg,
  };

  // ---------- peleryna z żakardu: romby w punktach siatki leżących wewnątrz kształtu ----------
  // Spłaszczenie ścieżki z komend M L C Z (kształt peleryny z NpDraw.capeD) do wielokątów i test punktu w wielokącie.
  function polys(d) {
    const tok = d.match(/[MLCZ]|-?(?:\d+\.?\d*|\.\d+)/g) || [];
    const out = [];
    let cur = null;
    let cmd = '';
    let i = 0;
    const n = () => parseFloat(tok[i++]);
    while (i < tok.length) {
      if (/[MLCZ]/.test(tok[i])) cmd = tok[i++];
      if (cmd === 'Z') { cur = null; continue; }
      if (cmd === 'M') { cur = [[n(), n()]]; out.push(cur); cmd = 'L'; } else if (cmd === 'L') cur.push([n(), n()]);
      else if (cmd === 'C') {
        const p0 = cur[cur.length - 1];
        const [p1, p2, p3] = [[n(), n()], [n(), n()], [n(), n()]];
        for (let k = 1; k <= 10; k++) {
          const t = k / 10;
          const a = (1 - t) ** 3;
          const b = 3 * (1 - t) ** 2 * t;
          const e = 3 * (1 - t) * t * t;
          const f = t ** 3;
          cur.push([a * p0[0] + b * p1[0] + e * p2[0] + f * p3[0], a * p0[1] + b * p1[1] + e * p2[1] + f * p3[1]]);
        }
      } else i++;
    }
    return out;
  }
  const inside = (pl, [x, y]) => {
    let s = false;
    for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) {
      const [xi, yi] = pl[i];
      const [xj, yj] = pl[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s = !s;
    }
    return s;
  };
  const distEdge = (pl, [x, y]) => {
    let m = Infinity;
    for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) {
      const [ax, ay] = pl[j];
      const [bx, by] = pl[i];
      const L2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2));
      m = Math.min(m, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
    }
    return m;
  };
  function jacquard(d, step = 2.3, s = 0.62) {
    const pl = polys(d);
    const xs = pl.flat().map((p) => p[0]);
    const ys = pl.flat().map((p) => p[1]);
    let rh = '';
    let dot = '';
    for (let row = 0, y = Math.min(...ys) + step * 0.6; y < Math.max(...ys); y += step * 0.62, row++) {
      for (let x = Math.min(...xs) + (row % 2) * step * 0.5; x < Math.max(...xs); x += step) {
        const poly = pl.find((q) => inside(q, [x, y]));
        if (!poly || distEdge(poly, [x, y]) < s * 1.2) continue;
        rh += `M${r2(x)},${r2(y - s)} L${r2(x + s * 0.8)},${r2(y)} L${r2(x)},${r2(y + s)} L${r2(x - s * 0.8)},${r2(y)} Z `;
        dot += ell([[x, y, s * 0.28]]);
      }
    }
    return { rh, dot };
  }
  const JQ = {};
  for (const hero of [true, false]) {
    const j = jacquard(D.capeD(hero));
    JQ[hero] = { rh: toBone(j.rh, D.CAPE_AT), dot: toBone(j.dot, D.CAPE_AT), d: toBone(D.capeD(hero), D.CAPE_AT), folds: toBone(D.capeFolds(hero), D.CAPE_AT) };
  }
  const JQ_S = (() => {
    const j = jacquard(D.CAPE_S, 1.5, 0.42);
    return { rh: toBone(j.rh, [4, -21]), dot: toBone(j.dot, [4, -21]), d: toBone(D.CAPE_S, [4, -21]) };
  })();
  const cape = {
    ol: (c) => JQ[!!c.hero].d,
    svg: (c) => {
      const j = JQ[!!c.hero];
      return `<path class="ncape" d="${j.d}" fill="${c.team}" stroke="${c.teamD}" stroke-width="1.2" stroke-linejoin="round" paint-order="stroke"/>`
        + `<path d="${j.rh}" fill="${shade(c.team, 0.32)}" fill-opacity=".55"/><path d="${j.dot}" fill="${c.teamD}" fill-opacity=".7"/>`
        + `<path class="nsh" d="${j.d}" fill="url(#n-sh)"/>`
        + `<path d="${j.folds}" fill="none" stroke="${c.teamD}" stroke-width=".42" stroke-opacity=".5" stroke-linecap="round"/>`;
    },
  };
  const capeS = {
    ol: JQ_S.d,
    svg: (c) => `<path d="${JQ_S.d}" fill="${c.team}" stroke="${c.teamD}" stroke-width=".9" stroke-linejoin="round" paint-order="stroke"/>`
      + `<path d="${JQ_S.rh}" fill="${shade(c.team, 0.32)}" fill-opacity=".55"/><path d="${JQ_S.d}"${OV}/>`,
  };

  // ---------- haftowane pantofle ----------
  const SLIP = 'M-1.2,-.85 Q-1.95,-.1 -1.85,.85 Q-1.75,1.55 -1.05,1.55 L3.5,1.55 Q5,1.45 5.35,.2 Q5.55,-.45 5.15,-.6 Q5.1,-.05 4.55,.05 Q3,-.35 1.6,-.95 Q.2,-1.3 -1.2,-.85 Z';
  const SLIP_SOLE = 'M-1.82,.95 Q-1.75,1.55 -1.05,1.55 L3.5,1.55 Q4.7,1.48 5.1,.75 Q4.4,1.12 3.45,1.12 L-1.6,1.08 Z';
  const EMB = 'M.2,-.35 Q1.5,.35 2.9,-.1 Q3.7,-.35 4.3,.1';
  const EMB_DOTS = ell([[.75, -.35, .2], [1.6, .3, .2], [2.45, -.35, .2], [3.35, .1, .2], [4.1, -.32, .17]]);
  const slipC = ['#5f3f78', '#4f3466'];
  const foot = {
    ol: SLIP,
    svg: (c) => (far(c) ? '' : olX(SLIP))
      + `<path d="${SLIP}" fill="${slipC[far(c) ? 1 : 0]}" stroke="#2a1838" stroke-width=".8" stroke-linejoin="round" paint-order="stroke"/><path d="${SLIP}"${OV} fill-opacity=".7"/>`
      + `<path d="${SLIP_SOLE}" fill="#c99a45"/><path d="${EMB}" fill="none" stroke="#e8c272" stroke-width=".24" stroke-linecap="round"/><path d="${EMB_DOTS}" fill="#f6d98c"/>`
      + `<circle cx="5.2" cy="-.55" r=".42" fill="#fbf3e6" stroke="#8a7a6a" stroke-width=".14"/>`,
  };

  // dół szala: końce od paska do kolan wiszą na fartuchu
  const apron = {
    ol: (c) => `${kit.olOf(P.sets.base.apron, c)} ${SC[!!c.hero].low.ol}`,
    svg: (c) => kit.svgOf(P.sets.base.apron, c) + SC[!!c.hero].low.svg,
  };

  P.sets.royal = { ...(P.sets.royal || {}), thimble, torso, apron, cape, capeS, foot };
})();
