'use strict';
// Naparstkowo: stroje czynności (NP_RIG_PARTS.sets.<strój>; spec §B.2). Klip wybiera strój polem set; silnik pokazuje
// wtedy części stroju zamiast części statusu (te same klucze kości). Strój to NAKŁADKA, nie przebranie: każda część
// rysuje najpierw część statusu postaci (kit.tierPart: poor, modest, rich, royal) i dopiero na niej swój dodatek,
// więc ubogi zostaje w szarym lnie, a bogaty w kamizelce. Strona dalsza (side 'F') dostaje samą część statusu.
//   glove     forge: skórzana rękawica z mankietem na bliższej mitence (szew) i poduszeczka-pomidorek z czterema
//             mosiężnymi pinezkami na bliższym nadgarstku (z niej dalsza dłoń bierze pinezki)
//   tape      drill, fit: żółty centymetr przewieszony przez kark, dwa końce do pasa z mosiężnymi blaszkami, bez cyfr
//   paperhat  sail: czapka z gazety złożona w trójkąt (krem, szare linijki zamiast druku, bez liter) na naparstku, −8°
//   stained   painter: pięć plam akwareli (koral, malina, fiolet, szałwia, ochra; krycie .55) na fartuchu i napierśniku,
//             układ plam z ziarna postaci
(() => {
  const D = window.NpDraw;
  const P = window.NP_RIG_PARTS;
  const kit = P?.kit;
  if (!D || !kit) return;
  const { ell, r2, pathT, mRot } = D;
  const { W, T, tierPart, svgOf, olOf, band, ticksOn } = kit;
  const near = (c) => c.side !== 'F';
  // część statusu + nakładka; ol: kształt statusu i ewentualnie kształt nakładki
  const over = (key, add, addOl = null, only = near) => ({
    ol: (c) => {
      const o = olOf(tierPart(c, key), c);
      const extra = only(c) && addOl ? addOl(c) : '';
      if (!extra) return o;
      return o.trimStart().startsWith('<') ? `${o}${D.olP(extra)}` : `${o} ${extra}`;
    },
    svg: (c) => svgOf(tierPart(c, key), c) + (only(c) ? add(c) : ''),
  });
  const S = (P.sets ||= {});

  // ================= glove (forge) =================
  // Rękawica: mitenka z kciukiem w skórze, mankiet-kloszyk zachodzący na przedramię, jasny szew.
  const GLOVE = pathT('M-.95,8.55 C-1.38,9.05 -1.4,10.5 -1,11.05 C-.6,11.55 .66,11.55 .98,11 C1.24,10.5 1.18,9.2 .86,8.55 Z M.6,8.85 C1.4,8.88 1.75,9.6 1.58,10.32 C1.46,10.72 1.02,10.78 .78,10.48 Z', D.mMove(-0.04, -8.75));
  const GAUNT = 'M-1.55,-1.05 L1.6,-1.05 L1.08,.65 L-1.02,.65 Z';
  const SEAM = 'M-1.3,-.7 L1.35,-.7 M-.05,.75 C-.1,1.4 -.05,2 .05,2.45';
  const glove = {
    hand: over('hand', () => `<path d="${GAUNT}" fill="#8a5d3c" stroke="#3e2716" stroke-width=".38" stroke-linejoin="round"/>`
      + `<path d="${GLOVE}" fill="#7a5236" stroke="#3e2716" stroke-width=".45" stroke-linejoin="round"/>`
      + `<path d="${SEAM}" fill="none" stroke="#d8b07a" stroke-width=".2" stroke-dasharray=".35 .28"/>`
      + `<path d="M-.7,.95 Q-.95,1.6 -.75,2.1" fill="none" stroke="#a87a52" stroke-width=".26" stroke-linecap="round"/>`,
    () => `${GAUNT} ${GLOVE}`),
    fa: over('fa', () => {
      const [x, y, r] = [-0.55, 2.05, 1.3];
      const pins = [[-1.2, -1.15], [-0.15, -1.55], [0.85, -1.05], [-1.55, -0.1]];
      return `<path d="M-1.05,2.9 Q0,3.25 1.05,2.9" fill="none" stroke="#5c3f28" stroke-width=".55" stroke-linecap="round"/>`
        + `<circle cx="${x}" cy="${y}" r="${r}" fill="#d8473a" stroke="#7a2219" stroke-width=".3"/><circle cx="${x}" cy="${y}" r="${r}" class="nsh" fill="url(#n-sh)"/>`
        + `<path d="M${r2(x - 0.6)},${r2(y - 1.1)} Q${r2(x - 0.95)},${y} ${r2(x - 0.6)},${r2(y + 1.12)} M${r2(x + 0.4)},${r2(y - 1.2)} Q${r2(x + 0.6)},${y} ${r2(x + 0.4)},${r2(y + 1.2)}" fill="none" stroke="#9c2f24" stroke-width=".18"/>`
        + `<path d="M${r2(x - 0.55)},${r2(y - r + 0.08)} L${x},${r2(y - r - 0.38)} L${r2(x + 0.55)},${r2(y - r + 0.08)}" fill="#6f8a4a" stroke="#3e5226" stroke-width=".15"/>`
        + pins.map(([dx, dy]) => `<path d="M${r2(x + dx * 0.55)},${r2(y + dy * 0.55)} L${r2(x + dx)},${r2(y + dy)}" stroke="#8f8b82" stroke-width=".16"/>`).join('')
        + `<path class="npinb" d="${ell(pins.map(([dx, dy]) => [x + dx, y + dy, 0.3]))}" fill="url(#n-pinb)" stroke="#6b4a1e" stroke-width=".12"/>`;
    }, () => ell([[-0.55, 2.05, 1.45]])),
  };
  S.glove = { ...(S.glove || {}), ...glove };

  // ================= tape (drill, fit) =================
  // Centymetr przez kark: łuk nad barkami i dwa końce wiszące po piersi do pasa (bliższy chowa się pod ramieniem).
  const TAPE = [
    [[-2.7, -23.25], [-1.2, -24.15], [1.3, -24.3], [3.4, -23.95], [4.5, -23.3]],
    [[-1.55, -23.7], [-1.35, -20.5], [-1.05, -17.6], [-.85, -15.2]],
    [[3.05, -23.9], [3.0, -20.6], [2.85, -17.8], [2.75, -15.6]],
  ];
  const TW = 1.1;
  const TAPE_D = W(TAPE.map((p) => band(p, TW)).join(' '));
  const TAPE_T = W(TAPE.slice(1).map((p) => ticksOn(p, TW, 0.55)).join(' '));
  const TABS = W(TAPE.slice(1).map((p) => {
    const [x, y] = p[p.length - 1];
    return `M${r2(x - 0.62)},${r2(y - 0.15)} h1.24 v.95 h-1.24 Z`;
  }).join(' '));
  const tape = {
    torso: over('torso', () => `<path d="${TAPE_D}" fill="#f2cf5b" stroke="#8a6526" stroke-width=".3" stroke-linejoin="round"/>`
      + `<path d="${TAPE_T}" stroke="#4a3426" stroke-width=".22"/><path d="${TABS}" fill="#c99a45" stroke="#6e4a1a" stroke-width=".22"/>`
      + `<path d="${W(band(TAPE[0].slice(1, 4), 0.35))}" fill="#8a6526" fill-opacity=".35"/>`,
    () => `${TAPE_D} ${TABS}`, () => true),
  };
  S.tape = { ...(S.tape || {}), ...tape };

  // ================= paperhat (sail) =================
  // Czapka z gazety: trójkąt z wywiniętym otokiem, linijki „druku” jako szare kreski, środkowe zagięcie; w układzie
  // rysunku naparstka (T), przechylona o −8° wokół środka otoka.
  const HM = D.mMul(mRot(-8, [1.8, -35]), [0.86, 0, 0, 0.86, 1.8 * 0.14, -35 * 0.14]); // −8° i ×0,86 wokół środka otoka
  const H = (d) => T(pathT(d, HM));
  const HAT = 'M-4.9,-34.4 L2.1,-44.4 L8.6,-34.4 Z';
  const BRIM = 'M-5.6,-35.9 L9.3,-35.9 L9.1,-33.9 L-5.4,-33.9 Z';
  let print = '';
  for (let y = -42.6, i = 0; y < -36.5; y += 0.72, i++) {
    const hw = ((y + 44.4) / 10) * 6.75 - 0.75;
    if (hw < 0.6) continue;
    const cx = 1.85;
    const gap = i % 3 === 1 ? 0.5 : 0;
    print += `M${r2(cx - hw)},${r2(y)} L${r2(cx - 0.35 - gap)},${r2(y)} M${r2(cx + 0.35)},${r2(y)} L${r2(cx + hw - (i % 2) * 0.8)},${r2(y)} `;
  }
  let brimLines = '';
  for (const y of [-35.4, -34.8, -34.25]) brimLines += `M-4.8,${y} L${r2(-1 + (y + 35) * 3)},${y} M1,${y} L8.6,${y} `;
  const paper = `<path d="${H(HAT)}" fill="#f4ecdc" stroke="#6b5a48" stroke-width=".4" stroke-linejoin="round"/>`
    + `<path d="${H(print)}" stroke="#9a948a" stroke-width=".28" stroke-opacity=".8"/>`
    + `<path d="${H('M2.1,-44.4 L1.85,-36')}" stroke="#b7ab98" stroke-width=".3"/>`
    + `<path d="${H('M2.1,-44.4 L8.6,-34.4 L4.4,-35.9 Z')}" fill="#3a2440" fill-opacity=".08"/>`
    + `<path d="${H(BRIM)}" fill="#e9dfca" stroke="#6b5a48" stroke-width=".4" stroke-linejoin="round"/><path d="${H(brimLines)}" stroke="#9a948a" stroke-width=".24" stroke-opacity=".75"/>`;
  const paperhat = {
    thimble: {
      ol: (c) => {
        const o = olOf(tierPart(c, 'thimble'), c);
        return `${o} ${H(HAT)} ${H(BRIM)}`;
      },
      // ta sama grupa .hat co naparstek statusu: zdjęcie naparstka zdejmuje też czapkę
      svg: (c) => svgOf(tierPart(c, 'thimble'), c).replace(/<\/g>$/, `${paper}</g>`),
    },
  };
  S.paperhat = { ...(S.paperhat || {}), ...paperhat };

  // ================= stained (painter) =================
  // Plama akwareli: nieregularny wielokąt z ziarna wygładzony krzywymi, ciemniejsza obwódka (zasychający brzeg).
  const blob = (x, y, r, k) => {
    const n = 8;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k;
      const rr = r * (0.72 + 0.32 * (((Math.sin(k * 7.3 + i * 2.1) + 1) / 2)));
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.85]);
    }
    let d = '';
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % n];
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      d += `${i ? '' : `M${r2((pts[n - 1][0] + p[0]) / 2)},${r2((pts[n - 1][1] + p[1]) / 2)}`} Q${r2(p[0])},${r2(p[1])} ${r2(m[0])},${r2(m[1])}`;
    }
    return `${d} Z`;
  };
  const INKS = ['#e8705a', '#c23a6b', '#8f6fc0', '#8fae7a', '#d7a148'];
  // trzy układy (świat, poza stojąca): [x, y, r, gdzie] — gdzie 0: napierśnik, 1: fartuch
  const LAYOUTS = [
    [[-2.9, -19.6, 1.05, 0], [3.6, -21.2, 0.8, 0], [-3.6, -11.6, 1.2, 1], [2.3, -12.4, 0.95, 1], [5.2, -10.6, 0.75, 1]],
    [[2.2, -18.6, 0.95, 0], [-3.4, -21.6, 0.75, 0], [-1.9, -12.9, 1.1, 1], [4.4, -11.6, 1.05, 1], [-4.6, -10.4, 0.7, 1]],
    [[-1.4, -17.8, 1, 0], [4.3, -19.2, 0.85, 0], [0.4, -11.2, 1.25, 1], [-4.4, -12.6, 0.85, 1], [5.4, -12.9, 0.7, 1]],
  ];
  const stainsOf = (c, where) => {
    const sv = (c.seed >>> 0) || 0;
    const lay = LAYOUTS[(sv >>> 2) % LAYOUTS.length];
    return lay.map(([x, y, r, w], i) => {
      if (w !== where) return '';
      const col = INKS[(i + sv) % INKS.length];
      const d = W(blob(x, y, r * 1.35, i * 1.37 + (sv % 7)));
      const drip = i === 2 ? W(`M${r2(x - 0.15)},${r2(y + r * 0.6)} q.05,1 .3,1.6 q.25,-.6 .15,-1.6 Z`) : '';
      return `<path d="${d} ${drip}" fill="${col}" fill-opacity=".55" stroke="${D.shade(col, -0.25)}" stroke-width=".3" stroke-opacity=".75"/>`
        + `<path d="${W(ell([[x + r * 0.9, y - r * 0.7, r * 0.18]]))}" fill="${col}" fill-opacity=".5"/>`;
    }).join('');
  };
  const stained = {
    torso: over('torso', (c) => stainsOf(c, 0), null, () => true),
    apron: over('apron', (c) => stainsOf(c, 1), null, () => true),
  };
  S.stained = { ...(S.stained || {}), ...stained };
})();
