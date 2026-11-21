'use strict';
// Antyk: rekwizyty lalki (AkRig.prop) — broń, narzędzia stanowisk, rzeczy kładzione przy postaci i ładunki slotu .tool.
// Wszystko wektorowe, bez liter i cyfr, bez filtrów. Barwa drużyny tylko tam, gdzie niesie tożsamość (tarcza, grzebień
// leżącego hełmu, sznurek worka).
//
// ============================================ UKŁAD DŁONI (sloty toolN / toolF) ============================================
// Rekwizyt w slocie dłoni rysuje się w układzie DŁONI: początek (0,0) = chwyt (AkRig.bones.grip, 1,1 od nadgarstka),
// +y wzdłuż palców (w dół, gdy ręka zwisa), +x po stronie kciuka (w przód, gdy ręka zwisa). Kąt dłoni handNa/handFa
// obraca ten układ: 0 = zwisa, −90 = palce w przód (wtedy +x rekwizytu patrzy w górę), 180 = palce w górę.
// Pięść ma ok. 2,3 u szerokości (x −1,16…1,22) i sięga od −1,1 do +1,65 w y — drzewce chowa się w niej, gdy rekwizyt
// jest w slocie za dłonią (toolN / toolF); front: true rysuje go nad dłonią.
//
// Dwie rodziny:
//   • drzewca w poprzek pięści (dory, oszczepy, sznur): drzewce wzdłuż +x, grot w +x;
//   • narzędzia z trzonkiem w linii palców (młot, motyka, pałka, rylec…): trzonek wzdłuż +y, głowica na końcu,
//     płaszczyzna uderzenia po stronie −x (tak jak młot Aten: przy ciosie łukiem w dół i ku sobie −x idzie przodem).
// Pole tip = punkt kontaktu w układzie dłoni (przed rot i at klipu); testy liczą: nadgarstek + R(handNa)·(grip +
// R(rot)·tip + at). Dodatkowe metadane (butt, face, centre, rest, toe, grip2, mouth) są opisane przy rekwizycie;
// silnik ich nie czyta.
//
// Rekwizyty na ziemi albo na stanowisku (z: 'propsB' | 'propsF', at w układzie lalki): początek = punkt oparcia
// (spód na ziemi albo na blacie), y w górę ujemne.
//
// Ładunki (load: true, figure.tool → slot .tool w bliższej dłoni, nad dłonią): amphora (Skarbiec) i crate (Przystań:
// skrzynia, worek albo amfora wg data-v). Rysunki w układzie ładunku (podstawa w (0,0), góra −y, AkRig.kit.loads),
// ułożenie na głowie z pozy noszenia w clips/carry.js (AkRig.loco.PLACE). Metadane base/mouth w układzie dłoni.
//
// Użycie w klipie: props: { dory: { src: 'dory', slot: 'toolN', rot: …, at: … }, ham: { src: 'hammer', slot: 'toolN' } }.
// Tarcza na ramieniu stoi pionowo przy rot = −handFa (oś długa wzdłuż +y dłoni, lico po +x).
// =================================================================================================================================
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.prop) return;
  const r2 = (v) => Math.round(v * 100) / 100;
  const rad = (d) => (d * Math.PI) / 180;
  const rotP = ([x, y], deg) => [r2(x * Math.cos(rad(deg)) - y * Math.sin(rad(deg))), r2(x * Math.sin(rad(deg)) + y * Math.cos(rad(deg)))];

  // ---------- materiały ----------
  const WOOD = '#7a5634';
  const WOOD_D = '#3a2612';
  const WOOD_L = '#a7804f';
  const IRON = '#585a62';
  const IRON_D = '#232428';
  const IRON_L = '#a2a6ae';
  const BRZ = '#b48640';
  const BRZ_D = '#56390f';
  const BRZ_L = '#efcd7f';
  const GOLD = '#e2b84a';
  const LEATH = '#6e4320';
  const LEATH_D = '#2e1a0c';
  const CLAY = '#b0623a';
  const CLAY_D = '#5e2c12';
  const WICKER = '#a88a58';
  const WICKER_D = '#5a4422';
  const EARTH = '#6b4a2e';
  const EARTH_D = '#3a2716';

  // Drążek z obrysem i połyskiem (walec): trzy pociągnięcia jednej linii.
  const rod = (d, w, col = WOOD, ol = WOOD_D, hi = WOOD_L) => `<path d="${d}" fill="none" stroke="${ol}" stroke-width="${r2(w + 0.32)}" stroke-linecap="round"/>`
    + `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`
    + (hi ? `<path d="${d}" fill="none" stroke="${hi}" stroke-width="${r2(w * 0.26)}" stroke-linecap="round" opacity=".8"/>` : '');
  const tierOf = (c) => c?.tier || 'modest';

  // ---------- malowane rekwizyty (img/prop-<nazwa>.webp, gpt-image-2 jak Ateny) ----------
  // Rekwizyt rysuje jeden <image> zamiast kilku ścieżek; wektor zostaje zapasem (?paint=0, KISRig.collecting przy
  // bake.cjs). Ramka [x, y, w, h] w układzie rekwizytu (chwyt, ziemia albo podstawa ładunku jak wektor). Piąte pole 1:
  // plik ma maskę -m (szara wełna, lico tarczy, sznurek) barwioną drużyną na płótnie raz na drużynę, jak części lalki
  // w engine.js; do czasu barwienia widać szary malunek.
  const PAINTED = {
    dory: [-29.5, -0.891, 39.0, 1.95], doryR: [-29.5, -0.925, 39.0, 1.951],
    javelin: [-15, -0.753, 26, 3.07], javelin2: [-15, -0.799, 26, 3.256],
    xiphos: [-1.031, -1.7, 2.111, 11.3], club: [-1.43, -1.6, 2.859, 13.1], sling: [-0.666, -1.0, 1.333, 6.45],
    pointer: [-0.211, -0.8, 1.022, 6.75], hammer: [-1.513, -1.1, 3.487, 10.3], tongs: [-0.563, -1.1, 1.127, 8.5],
    tongsHot: [-2.1, -1.1, 3.685, 8.8], mattock: [-2.85, -1.0, 5.823, 11.4], mallet: [-0.859, -0.8, 2.024, 7.1],
    maul: [-3.093, -1.0, 6.319, 11.9], stylus: [-0.29, -2.1, 0.626, 6.4], reed: [-0.178, -2.2, 0.474, 6.8],
    brush: [-0.721, -1.0, 1.443, 8.6], skytale: [-0.438, -1.6, 0.876, 6.0], peg: [-0.197, -0.5, 0.371, 3.3],
    mstake: [-0.372, -6.5, 1.126, 6.7], stake: [-1.552, -12.5, 3.105, 12.6], stakeP: [-1.3, -12.5, 2.6, 12.6],
    amphora: [-2.572, -10.6, 5.143, 10.7], crate: [-4.2, -7.208, 8.4, 7.308], sack: [-3.402, -7.7, 6.803, 7.85],
    basket: [-2.5, -0.485, 5.0, 4.085], pouch: [-1.868, 0.6, 3.736, 4.25], tablet: [-1.85, 1.494, 3.7, 2.506],
    inkpot: [-0.904, -1.95, 1.808, 2.0], pot: [-2.3, -0.007, 4.6, 2.357], ropeCoil: [-1.3, 0.2, 2.6, 4.0],
    weight: [-0.487, -1.4, 1.323, 1.45], discus: [-0.15, -0.65, 2.1, 4.1], halteres: [-1.75, -0.75, 3.7, 1.75],
    coin: [-0.6, -0.55, 1.2, 1.1], coinS: [-0.6, -0.55, 1.2, 1.1], // coinS: srebrna drachma (skarbiec)
    hotbar: [-0.66, -0.4, 1.32, 1.3], // rozżarzona sztaba w szczypcach (clips/forge.js), środek szczęk w (0, 0)
    // tarcze, łódź i koc: ramkę podaje wołający (lico w środku [−1, 1])
    aspisFace: [-1, -1, 2, 2, 1], aspisSide: [-2.6, -12.1, 7.8, 17.4, 1], peltaFace: [-1, -1, 2, 2, 1],
    aspisFaceR: [-1, -1, 2, 2, 1], aspisSideR: [-2.6, -12.1, 7.8, 17.4, 1], // król: złocona obręcz
    peltaSide: [-1.2, -8.8, 4.8, 12.0, 1], wickerSide: [-1.6, -10.4, 5.8, 14.0], boat: [-1, -1, 2, 2],
    boatFront: [-1, -1, 2, 2], cover: [-1, -1, 2, 2, 1], knees: [-1, -1, 2, 2, 1],
    // kamienie muru budowy (clips/site.js): 0–3 dwa razy szersze niż wysokie, 4–7 półtora raza, 8–11 prawie kwadratowe
    ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`stone${i}`, [-1, -1, 2, 2]])),
    trench: [-1, -1, 2, 2], heap: [-1, -1, 2, 2], trough: [-1, -1, 2, 2], mound: [-2.7, -1.25, 5.4, 1.75], // ziemia budowy
  };
  const KR = window.KISRig;
  const noPaint = typeof location !== 'undefined' && new URLSearchParams(location.search || '').get('paint') === '0';
  const painted = () => !noPaint && !KR?.collecting;
  let root = '';
  try { root = new URL('../../../', document.currentScript.src).href; } catch (e) { /* ścieżki względne */ }
  const fileOf = (name, m = '') => `${root}themes/antyk/img/prop-${name}${m}.webp`;
  const n3 = (v) => Math.round(v * 1000) / 1000;
  // Barwienie maski jak tintPixels w engine.js (odcień = jasność malunku względem mediany maski, fałdy zostają).
  const dyeUrl = new Map();
  const dyeSeen = new Set();
  const dyeQ = [];
  let dyePump = null;
  const bmps = new Map();
  const bmp = (u) => {
    if (!bmps.has(u)) bmps.set(u, fetch(u).then((r) => r.blob()).then((b) => createImageBitmap(b)));
    return bmps.get(u);
  };
  function tintPx(px, mask, team) {
    const v = parseInt(team.slice(1), 16);
    let T = [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
    let g = 0.299 * T[0] + 0.587 * T[1] + 0.114 * T[2];
    T = T.map((x) => x * 0.84 + g * 0.16);
    if (g > 0.8) { T = T.map((x) => (x * 0.8) / g); g = 0.8; }
    const lift = Math.max(0, 0.32 - g) * 0.5;
    const L = [];
    for (let i = 0; i < px.length; i += 4) if (mask[i + 3] > 128) L.push(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    if (!L.length) return;
    L.sort((a, b) => a - b);
    const med = Math.max(24, L[L.length >> 1]);
    for (let i = 0; i < px.length; i += 4) {
      const m = mask[i + 3] / 255;
      if (!m) continue;
      const s = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / med;
      for (let k = 0; k < 3; k++) {
        let o = s <= 1 ? T[k] * s : T[k] + (1 - T[k]) * Math.min(1, (s - 1) * 0.55);
        o += lift * (s - 0.6);
        px[i + k] = px[i + k] * (1 - m) + Math.max(0, Math.min(1, o)) * 255 * m;
      }
    }
  }
  async function dyeOne({ name, team }) {
    const [a, b] = await Promise.all([bmp(fileOf(name)), bmp(fileOf(name, '-m'))]);
    const { width: w, height: h } = a;
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(b, 0, 0, w, h);
    const mask = g.getImageData(0, 0, w, h).data;
    g.clearRect(0, 0, w, h);
    g.drawImage(a, 0, 0);
    const img = g.getImageData(0, 0, w, h);
    tintPx(img.data, mask, team);
    g.putImageData(img, 0, 0);
    const blob = cv.convertToBlob ? await cv.convertToBlob({ type: 'image/webp', quality: 0.9 }) : await new Promise((r) => cv.toBlob(r, 'image/webp', 0.9));
    const u = URL.createObjectURL(blob);
    dyeUrl.set(`${name}|${team}`, u);
    return [name, team, u];
  }
  function pump() {
    if (dyePump) return;
    dyePump = (async () => {
      while (dyeQ.length) {
        const done = (await Promise.all(dyeQ.splice(0, 16).map((j) => dyeOne(j).catch(() => null)))).filter(Boolean);
        const want = new Map(done.map(([n, t, u]) => [`${n}|${t}`, u]));
        if (want.size) for (const el of document.querySelectorAll('image[data-akq]')) {
          const u = want.get(`${el.dataset.akq}|${el.dataset.tc}`);
          if (u) el.setAttribute('href', u);
        }
      }
      dyePump = null;
    })();
  }
  // <image> malowanego rekwizytu; box nadpisuje ramkę, c.team barwi maskę, extra — dodatkowe atrybuty.
  function pimg(name, box, c, extra = '') {
    const P = PAINTED[name];
    if (!P) return '';
    const [x, y, w, h] = box || P;
    let href = fileOf(name);
    let data = '';
    const team = P[4] && /^#[0-9a-f]{6}$/i.test(c?.team || '') ? c.team.toLowerCase() : '';
    if (team) {
      const k = `${name}|${team}`;
      if (dyeUrl.has(k)) href = dyeUrl.get(k);
      else if (!dyeSeen.has(k)) { dyeSeen.add(k); dyeQ.push({ name, team }); pump(); }
      data = ` data-akq="${name}" data-tc="${team}"`;
    }
    return `<image${data} href="${href}" x="${n3(x)}" y="${n3(y)}" width="${n3(w)}" height="${n3(h)}" preserveAspectRatio="none"${extra}/>`;
  }
  // Rekwizyt z malunkiem albo wektorem: vec — rysunek (napis albo funkcja c), cls — klasa grupy (te same reguły CSS),
  // more — wektorowe dodatki nad malunkiem (np. barwnik .paint, który przełącza style.css).
  const pv = (name, cls, vec, more = '') => (c) => (painted()
    ? `<g class="${cls}">${pimg(name, null, c)}${typeof more === 'function' ? more(c) : more}</g>`
    : typeof vec === 'function' ? vec(c) : vec);
  R.kit.pimg = pimg;
  R.kit.painted = painted;
  // dev/rig.html i bake czekają na whenBaked: także na barwienie rekwizytów
  const bakedParts = R.whenBaked;
  R.whenBaked = async () => { await bakedParts?.(); while (dyePump) await dyePump; }; // eslint-disable-line no-await-in-loop
  R.kit.paintedBox = (name) => PAINTED[name]?.slice(0, 4) || null;

  // ---------- broń ----------
  // Dory (bohater): 39 u, chwyt nadręczny 9,5 u za grotem. Drzewce wzdłuż +x: grot (liść z brązu) do x 9,5, stopka
  // sauroter (2,2 u) na x −29,5. Królewska ma złocone okucia.
  const DORY = { tip: [9.5, 0], butt: [-29.5, 0], len: 39 };
  function dory(c) {
    const t = tierOf(c);
    const fit = t === 'royal' ? GOLD : BRZ;
    return '<g class="ak-dory">'
      + rod('M-27.3,0 L6.2,0', 0.72)
      + `<path d="M-27.2,-.5 L-29.5,0 L-27.2,.5 Z" fill="${fit}" stroke="${BRZ_D}" stroke-width=".2" stroke-linejoin="round"/>`
      + `<path d="M5.7,-.46 L6.9,-.44 C7.7,-1 8.7,-.72 9.5,0 C8.7,.72 7.7,1 6.9,.44 L5.7,.46 Z" fill="url(#w-tip)" stroke="${BRZ_D}" stroke-width=".22" stroke-linejoin="round"/>`
      + `<path d="M6.9,0 L9.1,0" stroke="${BRZ_D}" stroke-width=".16" opacity=".8"/>`
      + (t === 'royal' || t === 'rich' ? `<path d="M5.5,-.5 L5.5,.5" stroke="${fit}" stroke-width=".42"/>` : '')
      + '</g>';
  }
  R.prop('dory', { svg: dory, slot: 'toolN', ...DORY });

  // Oszczepy (pomocnik): dwa po 26 u, drzewce wzdłuż +x, chwyt za środkiem (grot x 11, stopka −15), pętla rzemienia
  // ankyle przy chwycie. javelin = jeden (rzut).
  const JAV = { tip: [11, 0], butt: [-15, 0], len: 26 };
  const javOne = (dx = 0, dy = 0, a = 0) => `<g transform="translate(${dx},${dy})${a ? ` rotate(${a})` : ''}">`
    + rod('M-15,0 L9.4,0', 0.46, '#8a6a40', '#3a2612', '#b89464')
    + '<path d="M9.2,-.36 C9.9,-.6 10.5,-.4 11,0 C10.5,.4 9.9,.6 9.2,.36 Z" fill="#7d8088" stroke="#2c2d31" stroke-width=".18"/>'
    + '<ellipse cx="-1.7" cy=".55" rx=".62" ry=".42" fill="none" stroke="#5a3418" stroke-width=".2"/></g>';
  R.prop('javelins', { svg: javOne(-1.4, -0.55, -3) + javOne(), slot: 'toolN', ...JAV });
  R.prop('javelin', { svg: javOne(), slot: 'toolN', ...JAV });

  // Maczuga (ubogi bohater, rhopalon): sękata oliwka, trzonek wzdłuż +y, głowica ok. y 10.
  R.prop('club', {
    svg: '<g class="ak-club"><path d="M-.45,-1.4 Q0,-1.75 .45,-1.4 L.62,3 Q1.25,5.4 1.02,7.2 Q1.55,8.2 1.28,9.4 Q1.45,10.6 .62,11.3 Q-.2,11.75 -.92,11.2 Q-1.55,10.3 -1.22,9.2 Q-1.6,8 -1.06,7.1 Q-1.12,5 -.62,3 Z" fill="#6e4a28" stroke="#2f1d0c" stroke-width=".3" stroke-linejoin="round"/>'
      + '<path d="M.3,-1 L.4,3 Q.9,5.4 .7,7.4" fill="none" stroke="#9c7448" stroke-width=".26" stroke-linecap="round" opacity=".85"/>'
      + '<path d="M1.05,8.1 L1.55,7.9 M-1.15,9.6 L-1.7,9.75 M.75,10.5 L1.3,10.75 M-.95,7 L-1.4,6.7" stroke="#2f1d0c" stroke-width=".32" stroke-linecap="round"/></g>',
    slot: 'toolN',
    tip: [0, 10],
  });

  // Proca (ubogi pomocnik): pętla na nadgarstku, dwa rzemienie, kieszeń z kamieniem.
  R.prop('sling', {
    svg: '<g class="ak-sling"><ellipse cx="0" cy="-.5" rx=".95" ry=".45" fill="none" stroke="#7a5a34" stroke-width=".24"/>'
      + '<path d="M-.25,0 Q-.6,2.4 -.5,4.5 M.25,0 Q.6,2.4 .5,4.5" fill="none" stroke="#7a5a34" stroke-width=".24" stroke-linecap="round"/>'
      + `<ellipse cx="0" cy="4.85" rx=".78" ry=".58" fill="${LEATH}" stroke="${LEATH_D}" stroke-width=".2"/><circle cx=".1" cy="4.7" r=".3" fill="#9a958a"/></g>`,
    slot: 'toolN',
    tip: [0, 4.85],
  });

  // Ksyfos dobyty: krótki miecz liściowy, głownia wzdłuż +y (sztych y 9,6), jelec z brązu.
  R.prop('xiphos', {
    svg: (c) => {
      const fit = tierOf(c) === 'royal' ? GOLD : BRZ;
      return '<g class="ak-xiphos"><path d="M-.42,1.85 L.42,1.85 C.52,4 .82,6.3 .58,7.8 L0,9.6 L-.58,7.8 C-.82,6.3 -.52,4 -.42,1.85 Z" fill="#a4a9b1" stroke="#34363b" stroke-width=".22" stroke-linejoin="round"/>'
        + '<path d="M0,2.1 L0,8.6" stroke="#6c7078" stroke-width=".16"/>'
        + `<path d="M0,-.9 L0,1.4" stroke="${LEATH_D}" stroke-width=".72"/><path d="M-1.15,1.42 L1.15,1.42 L1,1.9 L-1,1.9 Z" fill="${fit}" stroke="${BRZ_D}" stroke-width=".2"/>`
        + `<circle cx="0" cy="-1.2" r=".48" fill="${fit}" stroke="${BRZ_D}" stroke-width=".2"/></g>`;
    },
    slot: 'toolN',
    tip: [0, 9.6],
  });

  // Aspis na ramieniu (slot toolF): tarcza z ukosa, środek (1,3; −3,4) w układzie dłoni (imadło porpax w połowie
  // przedramienia, dłoń na uchwycie antilabe przy obręczy), owal rx 3,1 × ry 7,9 — oś długa wzdłuż +y dłoni, lico
  // w barwie drużyny z kopułą połysku i ściśniętą maczugą Heraklesa (episema), obręcz z brązu (gradient w-rim przez klasę wrm, odbicie działa).
  // Pionowo przy rot = −handFa. tip = przód lica (punkt najdalej w +x). Ubogi: pleciona tarcza bez barwienia z łatą drużyny.
  const ASP_C = [1.3, -3.4];
  function aspisArm(c) {
    const [x, y] = ASP_C;
    const t = tierOf(c);
    if (t === 'poor') {
      let weave = '';
      for (let i = -5; i <= 5; i++) {
        const yy = r2(y + i * 1.2);
        const w = r2(2.6 * Math.sqrt(Math.max(0, 1 - ((i * 1.2) / 6.6) ** 2)));
        weave += `M${r2(x - w)},${yy} Q${x},${r2(yy + 0.35)} ${r2(x + w)},${yy} `;
      }
      return `<g class="ak-aspis-arm"><ellipse cx="${x}" cy="${y}" rx="2.75" ry="6.8" fill="${WICKER}" stroke="${WICKER_D}" stroke-width=".55"/>`
        + `<path d="${weave}" fill="none" stroke="#7d6436" stroke-width=".26"/>`
        + `<ellipse cx="${r2(x + 0.3)}" cy="${y}" rx=".95" ry="1.7" fill="${c.team}" stroke="${WICKER_D}" stroke-width=".22"/></g>`;
    }
    const rim = t === 'royal' ? GOLD : 'url(#w-rim)';
    const dark = c.light ? '#2a1a08' : '#3a2410';
    return `<g class="ak-aspis-arm"><ellipse cx="${x}" cy="${y}" rx="3.1" ry="7.9" fill="${c.team}"${t === 'royal' ? '' : ' class="wrm"'} stroke="${rim}" stroke-width="1.4"/>`
      + `<ellipse cx="${x}" cy="${y}" rx="3.82" ry="8.62" fill="none" stroke="${dark}" stroke-width=".34"/>`
      + (t === 'rich' || t === 'royal' ? `<ellipse cx="${x}" cy="${y}" rx="3.1" ry="7.9" fill="none" stroke="#5a3c12" stroke-width=".2" opacity=".8"/>` : '')
      + `<ellipse class="wdm" cx="${r2(x + 0.25)}" cy="${y}" rx="2.45" ry="7.05" fill="url(#w-dm)" stroke="${c.light ? 'rgba(30,10,2,.7)' : 'rgba(40,14,4,.4)'}" stroke-width=".3"/>`
      + R.kit.episema(r2(x + 0.2), y, 0.42, 0.95)
      + `<path d="M${r2(x - 2.3)},${r2(y - 5.6)} Q${r2(x - 3.05)},${y} ${r2(x - 2.3)},${r2(y + 5.6)}" fill="none" stroke="rgba(20,8,2,.35)" stroke-width=".55" stroke-linecap="round"/></g>`;
  }
  R.prop('aspisArm', { svg: aspisArm, slot: 'toolF', tip: [r2(ASP_C[0] + 3.1), ASP_C[1]], centre: ASP_C, rx: 3.1, ry: 7.9 });

  // Pelta na ramieniu (pomocnik, slot toolF): półksiężyc z wikliny obciągnięty skórą w barwie drużyny, z ukosa (ściśnięty
  // w x do 0,42), środek (1,2; −2,8), wcięcie u góry (−y), pionowo przy rot = −handFa. Bogaty i królewski: obręcz z brązu.
  const PELTA = 'M-10.5,-21.5 Q-4.8,-16.5 .8,-21.5 Q0,-10.2 -4.8,-9.6 Q-9.6,-10.2 -10.5,-21.5 Z';
  const PEL_C = [1.2, -2.8];
  const peltaD = PELTA.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, px, py) => `${r2(PEL_C[0] + (+px + 4.85) * 0.42)},${r2(PEL_C[1] + (+py + 15.55))}`);
  const peltaRim = 'M-9.6,-20.5 Q-4.8,-15.6 0,-20.5'.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, px, py) => `${r2(PEL_C[0] + (+px + 4.85) * 0.42)},${r2(PEL_C[1] + (+py + 15.55))}`);
  function peltaArm(c) {
    const t = tierOf(c);
    const face = t === 'poor' ? '#8a6a44' : c.team;
    return `<g class="ak-pelta-arm"><path d="${peltaD}" fill="${face}" stroke="${c.light ? '#2a1a08' : '#4a2f14'}" stroke-width=".7" stroke-linejoin="round"/>`
      + `<path class="wdm" d="${peltaD}" fill="url(#w-dm)"/>`
      + (t === 'poor' ? `<ellipse cx="${r2(PEL_C[0] + 0.3)}" cy="${r2(PEL_C[1] + 0.6)}" rx=".8" ry="1.5" fill="${c.team}"/>` : '')
      + (t === 'rich' || t === 'royal' ? `<path d="${peltaRim}" fill="none" stroke="${t === 'royal' ? GOLD : '#b98a3c'}" stroke-width=".55"/>` : '')
      + '</g>';
  }
  R.prop('peltaArm', { svg: peltaArm, slot: 'toolF', tip: [r2(PEL_C[0] + 5.65 * 0.42), r2(PEL_C[1] + 0.6)], centre: PEL_C });

  // ---------- kuźnia ----------
  // Młot: trzonek 8,5 u wzdłuż +y, żelazny obuch 2,2 × 1,2; płaszczyzna uderzenia po −x (tip (−1,15; 8,5)).
  R.prop('hammer', {
    svg: '<g class="ak-hammer">' + rod('M0,-1.1 L0,8.2', 0.62, '#6b4a2a', WOOD_D, '#9c7448')
      + `<path d="M-1.15,7.85 L.62,7.85 L1.12,8.22 L1.12,8.78 L.62,9.15 L-1.15,9.15 Z" fill="${IRON}" stroke="${IRON_D}" stroke-width=".26" stroke-linejoin="round"/>`
      + `<path d="M-1,8 L.58,8" stroke="${IRON_L}" stroke-width=".22" stroke-linecap="round"/><path d="M-1.15,7.95 L-1.15,9.05" stroke="#c9ccd2" stroke-width=".2"/></g>`,
    slot: 'toolN',
    tip: [-1.15, 8.5],
  });

  // Szczypce: dwa ramiona ze sworzniem, szczęki w (0; 7,3). tongsHot — w szczękach rozżarzony pręt brązu (rola blade).
  const TONGS = `<path d="M-.42,-1.1 L-.36,4.7 L.12,7.3 M.42,-1.1 L.36,4.7 L-.12,7.3" fill="none" stroke="${IRON_D}" stroke-width=".52" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="M-.3,-.9 L-.26,4.4" stroke="#6f727a" stroke-width=".16"/><circle cx="0" cy="4.7" r=".36" fill="#7a7d85" stroke="${IRON_D}" stroke-width=".12"/>`;
  R.prop('tongs', { svg: `<g class="ak-tongs">${TONGS}</g>`, slot: 'toolF', tip: [0, 7.3] });
  R.prop('tongsHot', {
    svg: `<g class="ak-tongs">${TONGS}<path d="M-.5,6.95 L2.6,6.85 Q3,7.1 2.6,7.42 L-.5,7.62 Z" fill="#ff9838" stroke="#8a3a10" stroke-width=".18"/>`
      + '<path d="M-.2,7.2 L2.3,7.12" stroke="#ffe7a0" stroke-width=".22" stroke-linecap="round"/></g>',
    slot: 'toolF',
    tip: [0, 7.3],
  });

  // Iskry przy trafieniu (z: 'propsF', at = punkt trafienia w układzie lalki): rozbłysk, promienie i odpryski, pięć układów.
  function sparks(seed = 0) {
    let rays = '';
    let bits = '';
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = rad(-170 + (i + (seed % 3) * 0.33) * (160 / (n - 1)));
      const l = 1.6 + ((i * 7 + seed * 5) % 5) * 0.3;
      rays += `M${r2(Math.cos(a) * 0.45)},${r2(Math.sin(a) * 0.45)} L${r2(Math.cos(a) * l)},${r2(Math.sin(a) * l)} `;
      if (i % 2 === seed % 2) bits += `<circle cx="${r2(Math.cos(a) * (l + 0.85))}" cy="${r2(Math.sin(a) * (l + 0.85))}" r=".17" fill="#ffc861"/>`;
    }
    return `<g class="ak-sparks"><ellipse rx="1.1" ry=".6" fill="#fff0b8" opacity=".9"/><path d="${rays}" fill="none" stroke="#ffb53a" stroke-width=".3" stroke-linecap="round"/>${bits}</g>`;
  }
  for (let i = 0; i < 5; i++) R.prop(`spark${i}`, { svg: sparks(i), z: 'propsF', tip: [0, 0] });

  // ---------- pulpit, pisarnia, sztaluga ----------
  // Wskaźnik do czytania: cienki pręt, końcówka z kości (tip (0,5; 5,6)).
  R.prop('pointer', {
    svg: '<g class="ak-pointer">' + rod('M-.1,-.8 L.5,5.4', 0.66, '#6a4422', '#2e1a0a', '#9a6a3a') + '<circle cx=".5" cy="5.55" r=".42" fill="#efe1bd" stroke="#6e5a34" stroke-width=".12"/></g>',
    slot: 'toolN',
    tip: [0.5, 5.6],
  });
  // Rylec z brązu: ostrze w (0; 4,3), płaska łopatka do wygładzania wosku na drugim końcu (flat (0; −1,9)).
  R.prop('stylus', {
    svg: '<g class="ak-stylus">' + rod('M0,-1.3 L0,3.9', 0.62, '#a87a35', '#4f340d', '#e9c675')
      + '<path d="M-.32,3.75 L.32,3.75 L0,4.3 Z" fill="#7a5422"/><path d="M-.7,-2.1 L.7,-2.1 L.32,-1.2 L-.32,-1.2 Z" fill="#c99a45" stroke="#4f340d" stroke-width=".14"/></g>',
    slot: 'toolN',
    tip: [0, 4.3],
    flat: [0, -1.9],
  });
  // Kalamos (pióro z trzciny) z atramentem na ostrzu (tip (0; 4,6)).
  const REED = {
    svg: '<g class="ak-reed">' + rod('M-.06,-2.2 L0,4.1', 0.62, '#cdb76c', '#6e5a24', '#efe2a8')
      + '<path d="M-.22,-.4 L.2,-.4 M-.22,2 L.2,2" stroke="#8a7434" stroke-width=".14"/><path d="M-.3,3.9 L.3,3.9 L0,4.6 Z" fill="#1a120c"/></g>',
    slot: 'toolN',
    tip: [0, 4.6],
  };
  R.prop('reed', REED);
  R.prop('kalamos', REED);
  // Kałamarz na blacie (z: 'propsF', początek = spód na blacie): czarny pokost, atrament w wylocie (mouth (0; −1,6)).
  const INK = {
    svg: '<g class="ak-inkpot"><path d="M-.95,0 Q-1.25,-.9 -.75,-1.45 L-.62,-1.62 L.62,-1.62 L.75,-1.45 Q1.25,-.9 .95,0 Z" fill="#2a1e16" stroke="#0e0906" stroke-width=".18"/>'
      + `<path d="M-.75,-.75 Q0,-.55 .75,-.75" fill="none" stroke="${CLAY}" stroke-width=".22"/><ellipse cx="0" cy="-1.62" rx=".62" ry=".2" fill="#07050a" stroke="#4a3a2a" stroke-width=".1"/></g>`,
    z: 'propsF',
    tip: [0, -1.6],
    mouth: [0, -1.6],
  };
  R.prop('inkpot', INK);
  R.prop('inkPot', INK);
  // Pędzel: trzonek, owijka, kępka włosia z klasą paint (barwę zmienia style.css w act-painter) — tip (0; 7,6).
  R.prop('brush', {
    svg: '<g class="ak-brush">' + rod('M0,-1 L0,6.2', 0.68, '#7a5230', '#3a2414', '#a8794a')
      + '<path d="M-.42,5.85 L.42,5.85 L.46,6.4 L-.46,6.4 Z" fill="#3a2414"/><path class="paint" d="M-.55,6.35 Q-.75,7 0,7.6 Q.75,7 .55,6.35 Z" fill="#a3241f"/></g>',
    slot: 'toolN',
    tip: [0, 7.6],
  });
  // Kotyle z barwnikiem (slot toolF, powiększona ×1,45 wokół wylotu, żeby czytała się na mapie): stoi prosto, gdy palce patrzą w przód (handFa −90; +x dłoni = góra), wylot
  // w (0,4; 1,2), czarka na dłoni, ucha poziomo; barwnik ma klasę paint.
  R.prop('pot', {
    svg: '<g class="ak-pot" transform="translate(.4,1.2) rotate(90) scale(1.45)">'
      + `<path d="M-1.5,0 Q-1.55,1.35 -.72,1.95 L-.58,2.3 L.58,2.3 L.72,1.95 Q1.55,1.35 1.5,0 Z" fill="${CLAY}" stroke="${CLAY_D}" stroke-width=".26" stroke-linejoin="round"/>`
      + '<path d="M-1.45,.75 Q0,1.05 1.45,.75" fill="none" stroke="#1f1510" stroke-width=".42"/>'
      + `<path d="M-1.48,.28 Q-2.25,.15 -2.12,-.38 M1.48,.28 Q2.25,.15 2.12,-.38" fill="none" stroke="${CLAY_D}" stroke-width=".28" stroke-linecap="round"/>`
      + '<ellipse cx="0" cy="0" rx="1.5" ry=".36" fill="#3a1a0a"/><ellipse class="paint" cx="0" cy=".04" rx="1.12" ry=".24" fill="#a3241f"/></g>',
    slot: 'toolF',
    tip: [0.4, 1.2],
    mouth: [0.4, 1.2],
  });

  // ---------- Pałac ----------
  // Skytale: drewniana pałeczka 5 u wzdłuż +y z rzemieniem nawiniętym spiralnie (bez liter), gałki na końcach.
  let spiral = '';
  for (let yy = -0.5; yy < 3.2; yy += 0.62) spiral += `M-.36,${r2(yy)} L.36,${r2(yy + 0.42)} `;
  R.prop('skytale', {
    svg: '<g class="ak-skytale">' + rod('M0,-1 L0,3.8', 0.66, '#7a5634', WOOD_D, '')
      + `<path d="${spiral}" stroke="#d2a868" stroke-width=".3" stroke-linecap="round"/>`
      + `<circle cx="0" cy="-1.15" r=".42" fill="${WOOD}" stroke="${WOOD_D}" stroke-width=".16"/><circle cx="0" cy="3.95" r=".42" fill="${WOOD}" stroke="${WOOD_D}" stroke-width=".16"/></g>`,
    slot: 'toolN',
    tip: [0, 3.95],
  });
  // Hełm zdjęty, postawiony na ziemi przed klęczącym (z: 'propsF', początek = spód): koryncki z grzebieniem drużyny
  // (wariant z ziarna jak na głowie), złocony u króla; ubogi i pomocnik — czapka (pilos / alopekis) na ziemi.
  function helmetGround(c) {
    const A = c.ak7;
    if (!A) return '';
    const t = tierOf(c);
    const place = (d, deg = -8) => A.placeD(d, deg, [0.9, -25.9], [0, 0]);
    if (c.kind === 'peltast' || t === 'poor') {
      // czapka postawiona na ziemi: filcowy pilos (ubogi helota — psia skóra kynē), u Skirity pilos z brązu
      const bronze = c.kind === 'peltast' && (t === 'rich' || t === 'royal');
      const mat = bronze ? A.HELM7 : t === 'poor' && c.kind === 'peltast' ? ' fill="#6a4a2c" stroke="#24150a" stroke-width=".4" stroke-linejoin="round"'
        : ' fill="#9a7a52" stroke="#3e2a12" stroke-width=".4" stroke-linejoin="round"';
      const cap = A.placeD(A.PILOS7, -6, [0.87, -29.1], [0, 0]);
      return `<g class="ak-cap-ground"><ellipse cx=".1" cy=".1" rx="2.4" ry=".5" fill="#1e1408" opacity=".35"/><path d="${cap}"${mat}/>`
        + `<path d="${A.placeD('M-.9,-29.4 Q.9,-30 2.7,-29.5', -6, [0.87, -29.1], [0, 0])}" fill="none" stroke="rgba(30,16,6,.45)" stroke-width=".3"/></g>`;
    }
    const L = c.kit?.looks ? c.kit.looks(c) : { crest: 0 };
    const mat = t === 'royal' ? A.fill7('ak-gild', 'ak-gild', '#5a3c0c', 0.4) : A.HELM7;
    const ol = A.shade(c.team, c.light ? -0.62 : -0.5);
    const crest = place(A.CREST7[L.crest || 0]);
    return `<g class="ak-helm-ground"><ellipse cx=".2" cy=".1" rx="2.6" ry=".55" fill="#1e1408" opacity=".35"/>`
      + `<path d="${crest}" fill="${c.team}" stroke="${ol}" stroke-width=".42"/><path d="${crest}" fill="url(#w-cr)"/>`
      + `<path d="${place(A.HELMET7)}"${mat}/><path d="${place(A.EYEHOLE7)}" fill="#1d0f06"/></g>`;
  }
  R.prop('helmetGround', { svg: helmetGround, z: 'propsF', tip: [0, 0] });

  // ---------- budowa ----------
  // Motyka dwuzębna (dikella): trzonek 9,8 u wzdłuż +y, żelazne zęby w stronę −x (tip = koniec zęba (−3,2; 10,2)).
  const MATTOCK = {
    svg: '<g class="ak-mattock">' + rod('M0,-1 L0,9.8', 0.66)
      + `<path d="M.55,9 L-.35,9.05 L-3.1,9.85 L-3.25,10.3 L-.35,10 L.55,9.95 Z" fill="${IRON}" stroke="${IRON_D}" stroke-width=".24" stroke-linejoin="round"/>`
      + `<path d="M-.4,9.5 L-2.9,9.95" stroke="${IRON_L}" stroke-width=".16"/><path d="M-.35,9.3 L-2.7,9.45 L-2.8,9.75" fill="none" stroke="${IRON_D}" stroke-width=".2"/></g>`,
    slot: 'toolN',
    tip: [-3.2, 10.2],
  };
  R.prop('mattock', MATTOCK);
  R.prop('dikella', MATTOCK);
  // Kosz z ziemią trzymany za brzeg (dłoń nad brzegiem): brzeg w y 0,3, dno 3,6; wysyp (tip) — przednia krawędź.
  R.prop('basket', {
    svg: `<g class="ak-basket"><path d="M-2.1,.3 Q-.8,-1.15 .4,-.65 Q1.5,-1.05 2.1,.3 Z" fill="${EARTH}" stroke="${EARTH_D}" stroke-width=".2"/>`
      + `<path d="M-2.35,.3 L2.35,.3 L1.85,3.35 Q0,3.85 -1.85,3.35 Z" fill="${WICKER}" stroke="${WICKER_D}" stroke-width=".3" stroke-linejoin="round"/>`
      + `<path d="M-2.2,1.3 Q0,1.6 2.2,1.3 M-2,2.35 Q0,2.65 2,2.35 M-.8,.4 L-.65,3.6 M.8,.4 L.68,3.6" fill="none" stroke="#7d6436" stroke-width=".2"/>`
      + `<path d="M-2.45,.3 L2.45,.3" stroke="${WICKER_D}" stroke-width=".45" stroke-linecap="round"/></g>`,
    slot: 'toolN',
    tip: [2.35, 0.3],
  });
  // Pobijak (młotek drewniany do kamieni): trzonek 5,4 u, walcowa głowica; płaszczyzna po −x (tip (−1,3; 5,4)).
  R.prop('mallet', {
    svg: '<g class="ak-mallet">' + rod('M0,-.8 L0,4.8', 0.52)
      + '<rect x="-1.3" y="4.6" width="2.6" height="1.6" rx=".35" fill="#8a6038" stroke="#3d2914" stroke-width=".24"/>'
      + '<ellipse cx="-1.22" cy="5.4" rx=".28" ry=".74" fill="#b08458" stroke="#3d2914" stroke-width=".14"/><path d="M-.9,4.78 L1.1,4.78" stroke="#b08458" stroke-width=".18"/></g>',
    slot: 'toolN',
    tip: [-1.3, 5.4],
  });
  // Ubijak (dwuręczny pobijak do pali): trzonek 9,8 u, kloc z dwiema żelaznymi obręczami; płaszczyzna −x (tip
  // (−1,9; 9,6)); druga dłoń chwyta trzonek w grip2 (0; 4,2).
  R.prop('maul', {
    svg: '<g class="ak-maul">' + rod('M0,-1 L0,8.6', 0.78)
      + '<rect x="-1.9" y="8.35" width="3.8" height="2.5" rx=".45" fill="#7d5532" stroke="#3a2410" stroke-width=".28"/>'
      + `<path d="M-1.25,8.35 L-1.25,10.85 M1.25,8.35 L1.25,10.85" stroke="${IRON_D}" stroke-width=".38"/>`
      + '<ellipse cx="-1.82" cy="9.6" rx=".34" ry="1.15" fill="#a9805a" stroke="#3a2410" stroke-width=".16"/><path d="M-1,8.55 L1.6,8.55" stroke="#a9805a" stroke-width=".2"/></g>',
    slot: 'toolN',
    tip: [-1.9, 9.6],
    grip2: [0, 4.2],
  });
  // Pal ostrokołu (z: propsB/propsF, początek = ziemia): okorowany kloc 12,4 u, płaski wierzch (tip (0; −12,4)).
  // Wbijanie: anim klipu scaleY wokół ziemi (pal krótszy z każdym ciosem) — ostry koniec nigdy nie wychodzi pod ziemię.
  R.prop('stake', {
    svg: '<g class="ak-stake"><path d="M-.72,0 L-.68,-12.2 L.68,-12.2 L.72,0 Z" fill="#8a6038" stroke="#3a2410" stroke-width=".26"/>'
      + '<path d="M-.3,-1 L-.25,-11.6 M.35,-3 L.4,-7.5" stroke="#5e3f20" stroke-width=".2"/><path d="M.42,-1 L.45,-11.8" stroke="#b08458" stroke-width=".18"/>'
      + '<ellipse cx="0" cy="-12.2" rx=".7" ry=".26" fill="#c9a06c" stroke="#3a2410" stroke-width=".14"/></g>',
    z: 'propsF',
    tip: [0, -12.4],
  });
  // Kopczyk ziemi u stóp pala albo palika (z: 'propsF', początek = ziemia).
  R.prop('mound', { svg: `<path d="M-2.6,.35 Q-1.4,-1.05 -.2,-.9 Q1.2,-1.3 2.6,.35 Z" fill="${EARTH}" stroke="${EARTH_D}" stroke-width=".2"/>`, z: 'propsF', tip: [0, -1] });
  // Grudka ziemi (rzut motyką).
  R.prop('clod', { svg: `<path d="M-.5,-.1 Q-.4,-.55 .1,-.5 Q.6,-.4 .5,.1 Q.3,.5 -.15,.42 Q-.6,.3 -.5,-.1 Z" fill="${EARTH}" stroke="${EARTH_D}" stroke-width=".14"/>`, z: 'propsF', tip: [0, 0] });
  // Kamień na mur: na ziemi / na murze (stone, początek = spód) i w dłoni (stoneHand: blok pod palcami, spód w (0,6; 3,6)).
  const STONE = '<path d="M-1.6,0 L-1.75,-1.7 L-1.1,-2.25 L1.3,-2.15 L1.75,-1.5 L1.6,0 Z" fill="#9a9284" stroke="#3e3a33" stroke-width=".24" stroke-linejoin="round"/>'
    + '<path d="M-1.6,-1.75 L1.5,-1.65" stroke="#c4bcac" stroke-width=".2"/><path d="M-.3,-.9 L.4,-.6" stroke="#6a6458" stroke-width=".16"/>';
  R.prop('stone', { svg: `<g class="ak-stone">${STONE}</g>`, z: 'propsF', tip: [0, -2.2] });
  R.prop('stoneHand', { svg: `<g class="ak-stone" transform="translate(.6,3.6)">${STONE}</g>`, slot: 'toolN', tip: [0.6, 3.6] });
  // Palik mierniczy (z: propsF, początek = ziemia, wierzch (0; −6,5)) z węzłem sznura i kołek w dłoni (peg, ostrze (0; 2,8)).
  const MSTAKE = {
    svg: '<g class="ak-mstake"><path d="M-.36,0 L-.34,-6.4 L.34,-6.4 L.36,0 Z" fill="#9a7048" stroke="#3a2410" stroke-width=".2"/>'
      + '<path d="M-.5,-5.2 L.5,-5" stroke="#d8c08a" stroke-width=".4" stroke-linecap="round"/><circle cx=".48" cy="-5.05" r=".26" fill="#d8c08a"/></g>',
    z: 'propsF',
    tip: [0, -6.5],
    knot: [0.48, -5.05],
  };
  R.prop('mstake', MSTAKE);
  R.prop('measureStake', MSTAKE);
  R.prop('peg', {
    svg: '<g class="ak-peg"><path d="M-.3,-.5 L.3,-.5 L.3,2.2 L0,2.8 L-.3,2.2 Z" fill="#a37a50" stroke="#3a2410" stroke-width=".18"/></g>',
    slot: 'toolN',
    tip: [0, 2.8],
  });
  // Sznur mierniczy z węzłami co 3,3 u: napięty, w dłoni wzdłuż +x do (40, 0) (klip celuje rot); kit.rope(a, b, sag)
  // rysuje dowolny odcinek z ugięciem (układ lalki, propsF), np. od dłoni do punktu poza postacią.
  function rope([ax, ay], [bx, by], sag = 0.6) {
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2 + sag * 2;
    const d = `M${r2(ax)},${r2(ay)} Q${r2(mx)},${r2(my)} ${r2(bx)},${r2(by)}`;
    return `<g class="ak-rope"><path d="${d}" fill="none" stroke="#6e5a34" stroke-width=".42" stroke-linecap="round"/>`
      + `<path d="${d}" fill="none" stroke="#d8c08a" stroke-width=".26"/>`
      + `<path d="${d}" fill="none" stroke="#c9a96a" stroke-width=".55" stroke-dasharray=".01 3.3" stroke-linecap="round"/></g>`;
  }
  R.prop('rope', { svg: rope([0, 0], [40, 0], 0), slot: 'toolN', tip: [40, 0] });
  R.prop('ropeCoil', {
    svg: '<g class="ak-rope-coil"><ellipse cx="0" cy="2.2" rx="1.25" ry="1.9" fill="none" stroke="#6e5a34" stroke-width=".55"/>'
      + '<ellipse cx="0" cy="2.2" rx="1.25" ry="1.9" fill="none" stroke="#d8c08a" stroke-width=".32"/><ellipse cx=".2" cy="2.35" rx=".95" ry="1.6" fill="none" stroke="#c9a96a" stroke-width=".3"/></g>',
    slot: 'toolF',
    tip: [0, 4.1],
  });

  // ---------- skarbiec ----------
  // Odważnik z ołowiu (z: 'propsF' na szali, początek = spód), w dłoni: weightHand (spód (0,1; 2,5) pod palcami).
  const WEIGHT = '<path d="M-.85,0 L.85,0 L.85,-.95 L-.85,-.95 Z" fill="#676a72" stroke="#26282c" stroke-width=".2"/>'
    + '<path d="M-.85,-.95 L-.5,-1.28 L1.2,-1.28 L.85,-.95 Z" fill="#9da1a9" stroke="#26282c" stroke-width=".16" stroke-linejoin="round"/>'
    + '<path d="M.85,0 L1.2,-.33 L1.2,-1.28 L.85,-.95 Z" fill="#45474d" stroke="#26282c" stroke-width=".16" stroke-linejoin="round"/>';
  R.prop('weight', { svg: `<g class="ak-weight">${WEIGHT}</g>`, z: 'propsF', tip: [0, 0] });
  R.prop('weights', { svg: `<g class="ak-weight">${WEIGHT}</g>`, z: 'propsF', tip: [0, 0] });
  R.prop('weightHand', { svg: `<g class="ak-weight" transform="translate(.1,2.5)">${WEIGHT}</g>`, slot: 'toolN', tip: [0.1, 2.5] });
  // Sakiewka ze ściągaczem (slot toolF): wisi z pięści, wylot w (0; 1,0) — tam sięga druga dłoń.
  R.prop('pouch', {
    svg: `<g class="ak-pouch"><path d="M-.4,1 L.4,1 L.55,1.6 Q1.75,2.2 1.62,3.5 Q1.42,4.72 0,4.78 Q-1.42,4.72 -1.62,3.5 Q-1.75,2.2 -.55,1.6 Z" fill="${LEATH}" stroke="${LEATH_D}" stroke-width=".28" stroke-linejoin="round"/>`
      + '<path d="M.9,2.3 Q1.25,3.2 .95,4.1" fill="none" stroke="#9c6a3c" stroke-width=".26" stroke-linecap="round"/>'
      + `<path d="M-.5,1.55 Q0,1.8 .5,1.55 M.3,1.6 Q.9,2.3 .7,2.9" fill="none" stroke="${LEATH_D}" stroke-width=".2"/></g>`,
    slot: 'toolF',
    tip: [0, 1],
    mouth: [0, 1],
  });
  // Tabliczka woskowa (slot toolF): rama z drewna, ciemny wosk z rysami (bez znaków), środek (0; 2,6); tip — punkt pisania.
  R.prop('tablet', {
    svg: '<g class="ak-tablet"><rect x="-1.7" y="1.3" width="3.4" height="2.6" rx=".2" fill="#8a6034" stroke="#3d2914" stroke-width=".22"/>'
      + '<rect x="-1.32" y="1.66" width="2.64" height="1.88" fill="#2f2219"/>'
      + '<path d="M-1.05,2.1 Q-.6,1.95 -.2,2.12 T.7,2.08 M-1.05,2.7 Q-.5,2.55 0,2.7 M-1.05,3.2 Q-.7,3.1 -.4,3.2" fill="none" stroke="#c9a46a" stroke-width=".14" opacity=".85"/></g>',
    slot: 'toolF',
    tip: [0.4, 2.4],
  });
  // Moneta (złoty krążek) i błysk (cztery krótkie promienie) — z: 'propsF'.
  R.prop('coin', { svg: `<g class="ak-coin"><ellipse rx=".58" ry=".5" fill="${GOLD}" stroke="#7a5420" stroke-width=".16"/><path d="M-.25,-.18 L.2,-.25" stroke="#fff0b0" stroke-width=".14"/></g>`, z: 'propsF', tip: [0, 0] });
  R.prop('glint', { svg: '<g class="ak-glint"><path d="M0,-1 L.13,-.13 L1,0 L.13,.13 L0,1 L-.13,.13 L-1,0 L-.13,-.13 Z" fill="#fff6d8"/><circle r=".2" fill="#fff"/></g>', z: 'propsF', tip: [0, 0] });

  // ---------- lekkoatletyka (strój athlete) ----------
  // Dysk z brązu przyciśnięty do dłoni i przedramienia (z ukosa), środek (0,9; 1,4).
  R.prop('discus', {
    svg: '<g class="ak-discus"><ellipse cx=".9" cy="1.4" rx="1" ry="2" fill="#c99a45" stroke="#56390f" stroke-width=".24"/><ellipse cx="1.05" cy="1.2" rx=".45" ry="1.2" fill="#efcd7f" opacity=".7"/></g>',
    slot: 'toolN',
    tip: [0.9, 1.4],
  });
  // Halteres (ciężarki do skoku z kamienia): bryła w pięści, końce wystają w ±x.
  R.prop('halteres', {
    svg: '<g class="ak-halter"><path d="M-1.55,-.55 Q-1.9,.2 -1.4,.85 Q-.6,1 0,.55 Q.7,1 1.6,.95 Q2.15,.3 1.75,-.6 Q.8,-.8 0,-.4 Q-.8,-.85 -1.55,-.55 Z" fill="#8c8578" stroke="#3a3630" stroke-width=".22" stroke-linejoin="round"/>'
      + '<path d="M-1.3,-.35 Q-.6,-.55 0,-.25 Q.8,-.6 1.5,-.4" fill="none" stroke="#bcb4a4" stroke-width=".16"/></g>',
    slot: 'toolN',
    tip: [1.9, 0.2],
  });

  // ---------- rejs i obóz ----------
  // Wiosło (z: 'propsF', klip liczy at i rot z dulki): wzdłuż +x od końca rękojeści (0,0) do końca pióra (24, 0),
  // dulka w x 7 (inboard 7,0).
  R.prop('oar', {
    svg: '<g class="ak-oar">' + rod('M0,0 L18.6,0', 0.62, '#7a5634', WOOD_D, WOOD_L)
      + `<path d="M18.3,-.38 L23.6,-.78 Q24.15,0 23.6,.78 L18.3,.38 Z" fill="#8a6038" stroke="${WOOD_D}" stroke-width=".24" stroke-linejoin="round"/></g>`,
    z: 'propsF',
    tip: [24, 0],
    thole: [7, 0],
  });
  // Piana przy piórze (z: 'propsF', at = pióro na wodzie).
  R.prop('foam', { svg: '<g class="ak-foam"><ellipse cx="0" cy="0" rx="2.2" ry=".45" fill="#eef6f4" opacity=".85"/><ellipse cx="-1.6" cy="-.35" rx=".7" ry=".22" fill="#fff" opacity=".9"/><ellipse cx="1.4" cy=".25" rx=".55" ry=".18" fill="#fff" opacity=".8"/></g>', z: 'propsF', tip: [0, 0] });
  // Aspis zawieszona na burcie (lico do widza: wyraźna maczuga Heraklesa i barwa drużyny), środek w (0,0).
  function aspisFace(c, sx = 1, sy = 1) {
    const t = tierOf(c);
    const rim = t === 'royal' ? GOLD : 'url(#w-rim)';
    const rx = r2(7.1 * sx);
    const ry = r2(7.7 * sy);
    return `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="${c.team}"${t === 'royal' ? '' : ' class="wrm"'} stroke="${rim}" stroke-width="1.6"/>`
      + `<ellipse cx="0" cy="0" rx="${r2(rx + 0.85)}" ry="${r2(ry + 0.85)}" fill="none" stroke="${c.light ? '#2a1a08' : '#3a2410'}" stroke-width=".4"/>`
      + (t === 'rich' || t === 'royal' ? `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="none" stroke="#5a3c12" stroke-width=".22" opacity=".8"/>` : '')
      + `<ellipse class="wdm" cx="0" cy="0" rx="${r2(rx - 0.85)}" ry="${r2(ry - 0.85)}" fill="url(#w-dm)" stroke="${c.light ? 'rgba(30,10,2,.8)' : 'rgba(40,14,4,.45)'}" stroke-width=".42"/>`
      + R.kit.episema(0, 0, r2(sx), r2(sy));
  }
  R.prop('aspisHung', { svg: (c) => `<g class="ak-aspis-hung">${aspisFace(c, 0.92, 0.82)}</g>`, z: 'propsF', tip: [0, 0] });
  // Aspis położona płasko na ziemi, licem do góry (rzut izometryczny 2:1), środek w (0,0).
  R.prop('aspisFlat', { svg: (c) => `<g class="ak-aspis-flat">${aspisFace(c, 0.94, 0.42)}</g>`, z: 'propsF', tip: [0, 0] });
  R.kit.sparks = sparks;
  R.kit.rope = rope;
  R.kit.aspisFace = aspisFace;

  // ---------- ładunki slotu .tool (figure.tool) ----------
  // Rysunki w układzie ŁADUNKU: podstawa (stopka, dno) w (0,0), góra w −y. Ułożenie na postaci bierze z clips/carry.js
  // (AkRig.loco: PLACE [x, y, kąt] podstawy w układzie postaci przy pozie dłoni HAND_A, chwyt GRIP0, inHand) — czytane
  // leniwie przy rysowaniu, bo carry.js wczytuje się po props.js. Bez loco: poza noszenia ze specyfikacji (handN
  // [3,0; −27,4], handNa −160), wszystko na głowie. base = podstawa w układzie dłoni.
  const LOADS = {
    // amfora transportowa 10,5 u: stopka w (0,0), wylew w (0; −10,5), dwa ucha, połysk wypalonej gliny z prawej
    amphora: '<path d="M-.95,-9.4 C-2.4,-9.5 -2.7,-8.4 -2.3,-7.4 M.95,-9.4 C2.4,-9.5 2.7,-8.4 2.3,-7.4" fill="none" stroke="#6a3418" stroke-width=".55" stroke-linecap="round"/>'
      + '<path d="M-.4,0 L-.55,-.85 C-1.9,-2.2 -2.45,-4.3 -2.35,-5.9 C-2.25,-7.2 -1.6,-7.9 -.8,-8.1 L-.72,-9.85 L-1.02,-9.95 L-1.02,-10.5 L1.02,-10.5 L1.02,-9.95 L.72,-9.85 L.8,-8.1 C1.6,-7.9 2.25,-7.2 2.35,-5.9 C2.45,-4.3 1.9,-2.2 .55,-.85 L.4,0 Z" fill="#a3542b" stroke="#5e2c12" stroke-width=".36" stroke-linejoin="round"/>'
      + '<path d="M-2.35,-5.9 C-2.4,-4.3 -1.9,-2.2 -.55,-.85 L-.4,0 L.1,0 C-.9,-1.6 -1.6,-3.6 -1.45,-6 Z" fill="rgba(40,14,4,.3)"/>'
      + '<path d="M1.45,-7.2 C2,-6.1 1.95,-4.2 1.2,-2.6" fill="none" stroke="#e0a37a" stroke-width=".42" stroke-linecap="round" opacity=".75"/>'
      + '<path d="M-2.3,-6.6 Q0,-6.1 2.3,-6.6 M-2.2,-5.2 Q0,-4.7 2.2,-5.2" fill="none" stroke="#3a1a0a" stroke-width=".26" opacity=".7"/>',
    // skrzynia 8 × 5,6 u z listew: rama, ukośne zastrzały, jasny wierzch
    crate: '<path d="M-4,-5.6 L4,-5.6 L4,0 L-4,0 Z" fill="#a8763f" stroke="#5c3a17" stroke-width=".42" stroke-linejoin="round"/>'
      + '<path d="M-3.6,-5.2 L3.6,-.4 M3.6,-5.2 L-3.6,-.4" fill="none" stroke="#6e4820" stroke-width=".36"/>'
      + '<path d="M-4,-5.6 L4,-5.6 L4,-4.9 L-4,-4.9 Z M-4,-.7 L4,-.7 L4,0 L-4,0 Z" fill="#8a5c2c" stroke="#5c3a17" stroke-width=".2"/>'
      + '<path d="M-3.8,-5.42 L3.8,-5.42" stroke="#d6a66a" stroke-width=".22" opacity=".9"/><path d="M3.55,-4.8 L3.55,-.8" stroke="#c9955a" stroke-width=".22" opacity=".7"/>',
    // worek z płótna, szyjka związana sznurkiem w barwie drużyny (klasa w7tm: wełna drużyny z korzenia lalki)
    sack: '<path d="M-3.4,0 C-4.7,-.5 -4.6,-3.7 -3.2,-5.1 C-2.2,-6 -.9,-6 -.1,-5.4 C.9,-6 2.4,-6 3.3,-4.9 C4.6,-3.4 4.4,-.4 3.2,0 Z" fill="#c4ab7c" stroke="#5e4a28" stroke-width=".32" stroke-linejoin="round"/>'
      + '<path d="M-3.4,0 C-4.7,-.5 -4.6,-3.7 -3.2,-5.1 C-3.6,-3 -3.2,-1 -1.6,-.1 Z" fill="rgba(60,40,14,.3)"/>'
      + '<path d="M-1.7,-4.5 Q-.7,-3 -1.1,-1 M1.7,-4.4 Q2.6,-2.6 2,-.7" fill="none" stroke="#8a7248" stroke-width=".24" stroke-linecap="round"/>'
      + '<path d="M-.7,-5.5 L-.95,-6.85 Q0,-7.35 .95,-6.85 L.7,-5.5 Z" fill="#b39868" stroke="#5e4a28" stroke-width=".22"/>'
      + '<path class="w7tm" d="M-1.05,-5.95 Q0,-5.45 1.05,-5.95 L1.1,-5.45 Q0,-4.95 -1.1,-5.45 Z" fill="#a3241f" stroke="#3a1008" stroke-width=".12"/>',
  };
  // Zapasowa poza noszenia (spec C.carry): [x, y, kąt] podstawy w układzie postaci, dłoń (3,0; −27,4) pod −160.
  const SPEC_A = -160;
  const SPEC_GRIP = [r2(3.0 - 1.1 * Math.sin(rad(SPEC_A))), r2(-27.4 + 1.1 * Math.cos(rad(SPEC_A)))];
  // Wszystko na głowie (twarz zostaje odsłonięta): skrzynia i worek stoją na pilosie, amfora leży brzuścem na czubku
  // głowy szyjką w przód i 30° w dół, wylew przed czołem tuż nad palcami.
  const SPEC_PLACE = { amphora: [-3.13, -36.18, 120], crate: [0.7, -30.6, 0], sack: [0.5, -30.6, -8] };
  function loadFrame() {
    const L = R.loco;
    if (L?.PLACE && L.GRIP0 && Number.isFinite(L.HAND_A)) return { place: L.PLACE, grip: L.GRIP0, a: L.HAND_A };
    return { place: SPEC_PLACE, grip: SPEC_GRIP, a: SPEC_A };
  }
  const inHand = (key, body) => {
    const F = loadFrame();
    const [x, y, a] = F.place[key] || SPEC_PLACE[key];
    return `<g transform="rotate(${r2(-F.a)}) translate(${r2(-F.grip[0])},${r2(-F.grip[1])}) translate(${x},${y}) rotate(${a})">${body}</g>`;
  };
  // Ładunek malowany (ta sama podstawa w (0,0)); sznurek worka zostaje szary — ładunek rysuje się bez barwy drużyny.
  const loadArt = (key) => (painted() ? pimg(key) : LOADS[key]);
  // Punkt ładunku (układ ładunku) w układzie dłoni — dla klipów odstawiania.
  const handPt = (key, p = [0, 0]) => {
    const F = loadFrame();
    const [x, y, a] = F.place[key] || SPEC_PLACE[key];
    const w = rotP(p, a);
    return rotP([x + w[0] - F.grip[0], y + w[1] - F.grip[1]], -F.a);
  };
  R.prop('amphora', {
    svg: () => `<g class="ak-load ak-ld-amph">${inHand('amphora', loadArt('amphora'))}</g>`,
    load: true,
    slot: 'toolN',
    get base() { return handPt('amphora'); },
    get mouth() { return handPt('amphora', [0, -10.5]); },
    get tip() { return handPt('amphora'); },
    // kąt dłoni (handNa), przy którym amfora stoi pionowo na stopce
    get upright() { const F = loadFrame(); return r2((((F.a - (F.place.amphora || SPEC_PLACE.amphora)[2]) % 360) + 540) % 360 - 180); },
  });
  // Przystań: v0 i v2 skrzynia, v1 worek, v3 amfora (data-v na korzeniu lalki) — trzy rysunki w jednym slocie.
  R.prop('crate', {
    svg: () => `<g class="ak-load"><g class="ak-ld-crate">${inHand('crate', loadArt('crate'))}</g><g class="ak-ld-sack">${inHand('sack', loadArt('sack'))}</g>`
      + `<g class="ak-ld-amph">${inHand('amphora', loadArt('amphora'))}</g></g>`,
    load: true,
    slot: 'toolN',
    get base() { return handPt('crate'); },
    get tip() { return handPt('crate'); },
  });
  R.css('html[data-theme="antyk"] .ak-rig:is([data-v="1"],[data-v="3"]) .ak-load .ak-ld-crate,'
    + 'html[data-theme="antyk"] .ak-rig:not([data-v="1"]) .ak-load .ak-ld-sack,'
    + 'html[data-theme="antyk"] .ak-rig:not([data-v="3"]) .ak-load > .ak-ld-amph{display:none}');
  R.kit.loads = LOADS;

  // ---------- malunek zamiast wektora w zarejestrowanych rekwizytach ----------
  // [nazwa malunku, klasa grupy, wektorowe dodatki nad malunkiem]. Klucze bez wpisu (iskry, sznur, kopczyk, hełm
  // na ziemi — część stroju z własnym malunkiem) zostają wektorowe.
  const WRAP = {
    javelin: ['javelin', 'ak-jav'],
    club: ['club', 'ak-club'],
    sling: ['sling', 'ak-sling'],
    xiphos: ['xiphos', 'ak-xiphos'],
    hammer: ['hammer', 'ak-hammer'],
    tongs: ['tongs', 'ak-tongs'],
    tongsHot: ['tongsHot', 'ak-tongs'],
    pointer: ['pointer', 'ak-pointer'],
    stylus: ['stylus', 'ak-stylus'],
    reed: ['reed', 'ak-reed'],
    kalamos: ['reed', 'ak-reed'],
    inkpot: ['inkpot', 'ak-inkpot'],
    inkPot: ['inkpot', 'ak-inkpot'],
    skytale: ['skytale', 'ak-skytale'],
    mattock: ['mattock', 'ak-mattock'],
    dikella: ['mattock', 'ak-mattock'],
    basket: ['basket', 'ak-basket'],
    mallet: ['mallet', 'ak-mallet'],
    maul: ['maul', 'ak-maul'],
    stake: ['stake', 'ak-stake'],
    mstake: ['mstake', 'ak-mstake'],
    measureStake: ['mstake', 'ak-mstake'],
    peg: ['peg', 'ak-peg'],
    ropeCoil: ['ropeCoil', 'ak-rope-coil'],
    weight: ['weight', 'ak-weight'],
    weights: ['weight', 'ak-weight'],
    pouch: ['pouch', 'ak-pouch'],
    tablet: ['tablet', 'ak-tablet'],
    coin: ['coin', 'ak-coin'],
    discus: ['discus', 'ak-discus'],
    halteres: ['halteres', 'ak-halter'],
    mound: ['mound', 'ak-mound'],
  };
  for (const [key, [name, cls]] of Object.entries(WRAP)) {
    const q = R.props[key];
    if (q) q.svg = pv(name, cls, q.svg);
  }
  // Pędzel: malowany trzonek i włosie, nad nimi kępka barwnika .paint (kolor przełącza style.css w act-painter).
  if (R.props.brush) {
    const vec = R.props.brush.svg;
    R.props.brush.svg = pv('brush', 'ak-brush', vec, '<path class="paint" d="M-.5,6.55 Q-.66,7.05 0,7.55 Q.66,7.05 .5,6.55 Z" fill="#a3241f" opacity=".85"/>');
  }
  // Kotyle: ten sam obrót co wektor (stoi prosto przy palcach w przód), barwnik .paint w wylocie.
  if (R.props.pot) {
    const vec = R.props.pot.svg;
    R.props.pot.svg = (c) => (painted() ? `<g class="ak-pot" transform="translate(.4,1.2) rotate(90) scale(1.45)">${pimg('pot', [-2.3, -0.62, 4.6, 2.36])}`
      + '<ellipse class="paint" cx="0" cy="-.06" rx="1.02" ry=".2" fill="#a3241f"/></g>' : vec);
  }
  // Odważnik i kamień w dłoni: ten sam rysunek przesunięty pod palce.
  if (R.props.weightHand) {
    const vec = R.props.weightHand.svg;
    R.props.weightHand.svg = (c) => (painted() ? `<g class="ak-weight" transform="translate(.1,2.5)">${pimg('weight')}</g>` : vec);
  }
  // Dory: królewska ze złoconym grotem i stopką.
  {
    const vec = R.props.dory.svg;
    R.props.dory.svg = (c) => (painted() ? `<g class="ak-dory">${pimg(tierOf(c) === 'royal' ? 'doryR' : 'dory')}</g>` : vec(c));
  }
  // Para oszczepów: dwa malunki, drugi przesunięty i obrócony jak w wektorze.
  {
    const vec = R.props.javelins.svg;
    R.props.javelins.svg = () => (painted() ? `<g class="ak-jav"><g transform="translate(-1.4,-.55) rotate(-3)">${pimg('javelin2')}</g>${pimg('javelin')}</g>` : vec);
  }
  // Tarcze na ramieniu: aspis z ukosa (lico drużyny z lambdą, obręcz z brązu), ubogi — pleciona z łatą drużyny; pelta.
  {
    const vecA = R.props.aspisArm.svg;
    R.props.aspisArm.svg = (c) => {
      if (!painted()) return vecA(c);
      const [x, y] = ASP_C;
      if (tierOf(c) === 'poor') {
        return `<g class="ak-aspis-arm">${pimg('wickerSide', [r2(x - 2.9), r2(y - 7.0), 5.8, 14.0])}`
          + `<ellipse cx="${r2(x + 0.7)}" cy="${y}" rx=".8" ry="1.5" fill="${c.team}" opacity=".9"/></g>`;
      }
      return `<g class="ak-aspis-arm">${pimg(tierOf(c) === 'royal' ? 'aspisSideR' : 'aspisSide', [r2(x - 3.9), r2(y - 8.7), 7.8, 17.4], c)}</g>`;
    };
    const vecP = R.props.peltaArm.svg;
    R.props.peltaArm.svg = (c) => (painted() ? `<g class="ak-pelta-arm">${pimg('peltaSide', [r2(PEL_C[0] - 2.4), r2(PEL_C[1] - 6.0), 4.8, 12.0], c)}</g>` : vecP(c));
  }
  // Lico aspis (zawieszona, płasko, eskorta): malowana tarcza w ramce elipsy z obręczą; wektor bez malunku.
  {
    const vecF = aspisFace;
    // malunek ma proporcje wektora (rx 7,1 × ry 7,7 z obręczą): ramka ±8,0 × ±8,6
    const faceP = (c, sx = 1, sy = 1) => (painted() ? pimg(tierOf(c) === 'royal' ? 'aspisFaceR' : 'aspisFace', [r2(-8 * sx), r2(-8.6 * sy), r2(16 * sx), r2(17.2 * sy)], c) : vecF(c, sx, sy));
    R.kit.aspisFace = faceP;
    R.props.aspisHung.svg = (c) => `<g class="ak-aspis-hung">${faceP(c, 0.92, 0.82)}</g>`;
    R.props.aspisFlat.svg = (c) => `<g class="ak-aspis-flat">${faceP(c, 0.94, 0.42)}</g>`;
  }
})();
