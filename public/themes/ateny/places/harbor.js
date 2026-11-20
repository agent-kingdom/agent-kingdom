'use strict';
// Ateny: Pireus (git i wdrożenia) — nabrzeże emporionu z kamienną stoą-magazynem, sztaple amfor w ramach
// i chruście, worki zboża z Pontu, molo z ciosów z greckim dźwigiem na kołowrót i neutralna trirema przy molo,
// na którą tragarze noszą ładunek. Geometria 1:1 z antyk/places/harbor.js (CONTRACT §4); rysunek na zestawie
// window.AtKit (places/kit.js), trirema z ships.js (A.trireme). Biblia stylu: .ai/ateny/BIBLIA.md §2.9 i §4.3.
// Bez zestawu (albo bez potrzebnych funkcji) plik niczego nie rejestruje i zostaje moduł Antyku.
(() => {
  const AK = window.AtKit;
  const NEED = ['plot', 'krepis', 'wall', 'anta', 'doric', 'entablature', 'roof', 'door', 'win', 'amphora', 'vaseSVG', 'herm', 'table', 'diphros', 'slabs', 'capDepth'];
  if (!AK || NEED.some((k) => typeof AK[k] !== 'function') || !window.Art) return;
  const { C } = AK;
  const ART = window.Art;
  const { n1, shade } = ART;
  const ANTYK = (window.Places || {}).harbor; // zapas: gdyby rysunek Aten rzucił wyjątkiem, rysuje Antyk
  const WL = -10; // poziom wody pod nabrzeżem (px)
  const SHIP = { xs: 6.9, xe: 12.7, yc: 3.78, zg: 8 };
  const ROPE = '#6b5233';
  const ROPE_D = '#4f3f2a';

  // Definicje miejsca (przedrostek at-hrb-): kamień pachołków (cień z lewej, światło z prawej), płótno worków.
  const DEFS = '<linearGradient id="at-hrb-bol" x1="0" x2="1"><stop offset="0" stop-color="#8a7a60"/><stop offset=".35" stop-color="#b9a986"/><stop offset=".7" stop-color="#ddd0b0"/><stop offset="1" stop-color="#b3a37f"/></linearGradient>'
    + '<linearGradient id="at-hrb-col" x1="0" x2="1"><stop offset="0" stop-color="#9c8a68"/><stop offset=".28" stop-color="#c6b694"/><stop offset=".64" stop-color="#ece2cc"/><stop offset=".85" stop-color="#e0d4ba"/><stop offset="1" stop-color="#c4b597"/></linearGradient>'
    + '<linearGradient id="at-hrb-sack" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".24"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset=".72" stop-color="#fff8e6" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".08"/></linearGradient>';
  if (!String(ART.DEFS || '').includes('id="at-hrb-bol"')) ART.DEFS = (ART.DEFS || '') + DEFS;

  const P2 = (q) => `${n1(q[0])},${n1(q[1])}`;
  const rope = (a, b, sag, c = ROPE, w = 0.9) => `<path d="M${P2(a)} Q${P2([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag])} ${P2(b)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

  // Zwarta amfora do żywych warstw (kołyszący się pokład, siatka dźwigu): ucha, brzusiec z obrysem i odblask —
  // trzy ścieżki zamiast pięciu w AtKit.vaseSVG, bo te części rysują się w SVG w każdej klatce, nie z wypieku.
  const JAR = {
    attic: ['M-0.8,0 L-1.1,-2.4 C-3.8,-5 -5.8,-9.4 -5.6,-12.6 C-5.4,-15.2 -3.8,-16.6 -2,-17 L-1.8,-20.2 L-2.6,-20.4 L-2.6,-21.8 L2.6,-21.8 L2.6,-20.4 L1.8,-20.2 L2,-17 C3.8,-16.6 5.4,-15.2 5.6,-12.6 C5.8,-9.4 3.8,-5 1.1,-2.4 L0.8,0 Z', 'M-1.9,-19.6 C-5,-20.2 -5.9,-17.4 -4.7,-15.4 M1.9,-19.6 C5,-20.2 5.9,-17.4 4.7,-15.4', '#b9673a'],
    chian: ['M-0.9,0 L-1.2,-2.2 C-3.6,-4.6 -5.4,-8.6 -5.3,-11.8 C-5.2,-14.2 -3.9,-15.4 -2.5,-15.9 C-3.3,-17.3 -3.2,-19.2 -2,-20.4 L-2.2,-21.6 L2.2,-21.6 L2,-20.4 C3.2,-19.2 3.3,-17.3 2.5,-15.9 C3.9,-15.4 5.2,-14.2 5.3,-11.8 C5.4,-8.6 3.6,-4.6 1.2,-2.2 L0.9,0 Z', 'M-2.4,-19.8 C-4.6,-20 -5.2,-17.6 -4.3,-15.6 M2.4,-19.8 C4.6,-20 5.2,-17.6 4.3,-15.6', '#d6b88f'],
  };
  function jar(q, k, type = 'attic', rot = 0) {
    const [d, h, c] = JAR[type] || JAR.attic;
    return `<g transform="translate(${P2(q)})${rot ? ` rotate(${n1(rot)})` : ''} scale(${n1(k * 100) / 100})"><path d="${h}" fill="none" stroke="${shade(c, -0.25)}" stroke-width="1.2" stroke-linecap="round"/><path d="${d}" fill="${c}" stroke="${shade(c, -0.45)}" stroke-width=".5"/><path d="${d}" fill="url(#at-kit-vase)"/></g>`;
  }

  // ---------- drobne rekwizyty ----------
  // Pachołek z porosu: walec z zaokrągloną głowicą (cumy zarzuca się na niego z obu stron).
  function bollard(K, x, y, o = {}) {
    const q = K.P(x, y, o.z || 0);
    const r = o.r ?? 2.9;
    const h = o.h ?? 7.5;
    const [cx, cy] = q;
    let s = K.ell([cx - 1.4, cy + 0.4], r * 1.6, r * 0.62, 'rgba(40,28,12,.26)');
    s += `<path d="M${n1(cx - r)},${n1(cy)} V${n1(cy - h)} A${n1(r)},${n1(r * 0.5)} 0 0 1 ${n1(cx + r)},${n1(cy - h)} V${n1(cy)} A${n1(r)},${n1(r * 0.5)} 0 0 1 ${n1(cx - r)},${n1(cy)} Z" fill="url(#at-hrb-bol)"/>`;
    // szyjka pod głowicą i głowica (spłaszczona kopułka)
    s += `<path d="M${n1(cx - r)},${n1(cy - h + 2.2)} A${n1(r)},${n1(r * 0.5)} 0 0 0 ${n1(cx + r)},${n1(cy - h + 2.2)}" fill="none" stroke="rgba(60,44,22,.45)" stroke-width=".7"/>`;
    s += `<path d="M${n1(cx - r * 1.12)},${n1(cy - h)} Q${n1(cx - r * 1.05)},${n1(cy - h - 2.6)} ${n1(cx)},${n1(cy - h - 3)} Q${n1(cx + r * 1.05)},${n1(cy - h - 2.6)} ${n1(cx + r * 1.12)},${n1(cy - h)} A${n1(r * 1.12)},${n1(r * 0.56)} 0 0 1 ${n1(cx - r * 1.12)},${n1(cy - h)} Z" fill="url(#at-hrb-bol)" stroke="rgba(70,52,28,.4)" stroke-width=".45"/>`;
    s += `<path d="M${n1(cx + r * 0.1)},${n1(cy - h - 2.5)} Q${n1(cx + r * 0.75)},${n1(cy - h - 2)} ${n1(cx + r * 0.95)},${n1(cy - h - 0.6)}" fill="none" stroke="rgba(255,250,232,.5)" stroke-width=".6"/>`;
    if (o.rope) s += `<path d="M${n1(cx - r)},${n1(cy - h + 3.6)} Q${n1(cx)},${n1(cy - h + 5.6)} ${n1(cx + r)},${n1(cy - h + 3.6)}" fill="none" stroke="${ROPE}" stroke-width="1.3"/>`;
    return s;
  }
  // Kamień cumowniczy z przewierconym otworem, osadzony w krawędzi nabrzeża (otwór widać od strony morza).
  function ringStone(K, x, y) {
    let s = K.sh(x - 0.12, y - 0.1, 0.24, 0.2, 6, 0.2);
    s += K.box(x - 0.12, y - 0.1, 0.24, 0.2, 5.5, '#bba98a');
    const c = K.P(x + 0.12, y, 2.9);
    s += `<path d="M${n1(c[0] - 1.9)},${n1(c[1] + 0.6)} A1.9,1.5 0 1 1 ${n1(c[0] + 1.9)},${n1(c[1] - 1.3)} A1.9,1.5 0 1 1 ${n1(c[0] - 1.9)},${n1(c[1] + 0.6)} Z" fill="#2c2117"/>`;
    s += `<path d="M${n1(c[0] - 1.6)},${n1(c[1] + 1)} Q${n1(c[0] + 0.4)},${n1(c[1] + 2.2)} ${n1(c[0] + 2)},${n1(c[1] - 0.6)}" fill="none" stroke="rgba(255,248,226,.4)" stroke-width=".5"/>`;
    return s;
  }
  // Worek zboża (len) z zawiązaną szyjką; q — stopa na ekranie, k — skala, lean — przechył w stopniach.
  function sack(q, k = 1, lean = 0, c = '#d6c597', lite = false) {
    const g = `<path d="M-6.2,0 C-7.4,-3.4 -7,-8.6 -4.6,-11 L-2.4,-12.4 L-1.6,-14.6 L1.6,-14.6 L2.4,-12.4 L4.6,-11 C7,-8.6 7.4,-3.4 6.2,0 Q0,1.8 -6.2,0 Z" fill="${c}" stroke="${shade(c, -0.42)}" stroke-width=".55" stroke-linejoin="round"/>`
      + '<path d="M-6.2,0 C-7.4,-3.4 -7,-8.6 -4.6,-11 L-2.4,-12.4 L-1.6,-14.6 L1.6,-14.6 L2.4,-12.4 L4.6,-11 C7,-8.6 7.4,-3.4 6.2,0 Q0,1.8 -6.2,0 Z" fill="url(#at-hrb-sack)"/>'
      + `<path d="M-2.6,-12.6 Q0,-11.6 2.6,-12.6" fill="none" stroke="${shade(c, -0.55)}" stroke-width="1"/>`
      + (lite ? '' : `<path d="M-3.4,-9.4 Q-1.6,-6 -2.4,-2 M2.2,-9.8 Q3.6,-6.4 3,-2.6" fill="none" stroke="${shade(c, -0.3)}" stroke-width=".5" opacity=".7"/>`
      + `<path d="M-1.4,-14.6 L-2.2,-16.2 M.2,-14.6 L.6,-16.6 M1.4,-14.6 L2.4,-16" fill="none" stroke="${shade(c, -0.2)}" stroke-width=".6" stroke-linecap="round"/>`);
    return `<g transform="translate(${P2(q)}) rotate(${lean}) scale(${n1(k * 100) / 100})">${g}</g>`;
  }
  // Kosz z wikliny (stożkowy, splot w poziome pasy), z zawartością: 'figs' (suszone figi), 'fish', null.
  function basket(q, k = 1, fill = 'figs') {
    const c = '#b39060';
    let g = '<ellipse cx="-1" cy=".6" rx="7.6" ry="2.6" fill="rgba(40,28,12,.26)"/>';
    g += `<path d="M-5.4,-9.6 L5.4,-9.6 L4.2,0 Q0,1.3 -4.2,0 Z" fill="${c}" stroke="${shade(c, -0.45)}" stroke-width=".5"/>`;
    g += '<path d="M-5.2,-7.4 Q0,-6.4 5.2,-7.4 M-4.9,-4.8 Q0,-3.8 4.9,-4.8 M-4.6,-2.3 Q0,-1.3 4.6,-2.3" fill="none" stroke="#7a5a34" stroke-width=".6"/>';
    g += '<path d="M-3.6,-9.4 L-2.8,0 M0,-9.4 L0,.6 M3.6,-9.4 L2.8,0" fill="none" stroke="rgba(90,62,30,.35)" stroke-width=".45"/>';
    g += '<path d="M-5.4,-9.6 L5.4,-9.6 L4.2,0 Q0,1.3 -4.2,0 Z" fill="url(#at-hrb-sack)"/>';
    g += `<ellipse cx="0" cy="-9.6" rx="5.4" ry="1.9" fill="${shade(c, -0.25)}" stroke="#6b4c2c" stroke-width=".6"/>`;
    if (fill === 'figs') g += '<g fill="#5a3a3e"><circle cx="-2.6" cy="-10" r="1.3"/><circle cx="-.2" cy="-10.6" r="1.4"/><circle cx="2.4" cy="-10.1" r="1.3"/><circle cx="1" cy="-9.4" r="1.2"/><circle cx="-1.4" cy="-9.3" r="1.1"/></g><g fill="#8a6060"><circle cx="-.6" cy="-11" r=".45"/><circle cx="2.8" cy="-10.5" r=".4"/></g>';
    else if (fill === 'fish') g += '<g fill="#a8a294" stroke="#6e695e" stroke-width=".3"><path d="M-3.6,-9.6 q2.4,-1.8 5.6,-.6 l1.2,-.9 v1.8 l-1.2,-.9 q-3.2,1.4 -5.6,.6 Z"/><path d="M-2,-10.4 q2.4,-1.6 5,-.2 l1.1,-.8 v1.6 l-1.1,-.8 q-2.8,1.2 -5,.2 Z"/></g>';
    return `<g transform="translate(${P2(q)}) scale(${n1(k * 100) / 100})">${g}</g>`;
  }
  // Pitos, wielka gliniana stągiew na zapasy (w miejscu beczek Antyku): kitowy pitos z drewnianą pokrywą na wylocie.
  function pithos(K, x, y, k) {
    let s = AK.amphora(K, x, y, k, 'pithos');
    const q = K.P(x, y);
    const m = [q[0], q[1] - 30.6 * k];
    s += K.ell([m[0], m[1] - 0.4], 7.6 * k, 2.9 * k, '#7a5634', ' stroke="#4a3018" stroke-width=".5"');
    s += K.ell([m[0], m[1] - 1.3], 7.4 * k, 2.8 * k, '#946a40');
    s += `<path d="M${n1(m[0] - 5 * k)},${n1(m[1] - 2)} L${n1(m[0] + 4 * k)},${n1(m[1] - 0.2)}" stroke="rgba(50,30,12,.45)" stroke-width=".5"/>`;
    s += K.ell([m[0] + 0.4, m[1] - 2], 1.3, 0.8, '#5a3b1c');
    return s;
  }
  // Wiosło leżące wzdłuż x od xa do xb na wysokości z; blade 1 — pióro przy xb, −1 — przy xa.
  function oarFlat(K, xa, xb, y, z, blade = 1) {
    const a = K.P(xa, y, z);
    const b = K.P(xb, y, z);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const nr = [-u[1] * 0.45 + 0.2, u[0] * 0.45 + 0.9]; // pióro leży płasko: na ekranie szerokie w pionie
    const at = (t, w) => [a[0] + u[0] * L * t + nr[0] * w, a[1] + u[1] * L * t + nr[1] * w];
    const t0 = blade > 0 ? 0.68 : 0.32;
    const t1 = blade > 0 ? 1 : 0;
    const shaft = blade > 0 ? [a, at(t0, 0)] : [at(t0, 0), b];
    let s = `<path d="M${P2(shaft[0])}L${P2(shaft[1])}" stroke="#9a7650" stroke-width="1.5" stroke-linecap="round"/>`;
    s += `<path d="M${P2(shaft[0])}L${P2(shaft[1])}" stroke="rgba(255,240,210,.35)" stroke-width=".45" transform="translate(0,-.45)"/>`;
    s += `<path d="M${P2(at(t0, 0.7))} L${P2(at(t1, 1.9))} Q${P2(at(t1 + (blade > 0 ? 0.02 : -0.02), 0))} ${P2(at(t1, -1.9))} L${P2(at(t0, -0.7))} Z" fill="#a8835a" stroke="#5f4428" stroke-width=".4" stroke-linejoin="round"/>`;
    // uchwyt (krótszy, ciemniejszy od potu rąk) na drugim końcu
    const g0 = blade > 0 ? at(0, 0) : at(1, 0);
    const g1 = blade > 0 ? at(0.08, 0) : at(0.92, 0);
    return s + `<path d="M${P2(g0)}L${P2(g1)}" stroke="#6b4c2c" stroke-width="1.7" stroke-linecap="round"/>`;
  }

  // ---------- magazyn: stoa-magazyn emporionu ----------
  // Jedna wysoka kondygnacja z porosu pod tynkiem z ortostatami, od +y portyk z czterema kolumnami doryckimi
  // między antami, w tylnej ścianie portyku wielkie wrota; dach dwuspadowy z dachówki, fronton od morza (+x).
  function warehouse(K) {
    const Z0 = 6; // stylobat (dwa stopnie po 3 px)
    const H = 62; // kolumny i ściany
    const r = 5;
    const xa = 0.25;
    const xb = 3.8;
    const ya = 0.25;
    const yw = 1.18; // lico ściany z wrotami (tył portyku)
    const yk = 1.6; // oś kolumn
    const cols = [1.09, 1.715, 2.335, 2.96];
    const R = { x0: xa - 0.02, y0: ya - 0.02, x1: xb + 0.02, y1: yk + AK.capDepth('doric', r) };
    const ZE = Z0 + H;
    const EH = 0.3 * H;
    const plaster = '#e0d1b2'; // tynk na porosie, cieplejszy niż marmur gmachów
    const stucco = '#e2d6bc';
    let s = AK.krepis(K, 0.13, 0.13, 3.82, 1.84, 2, Z0, C.poros, { top: '#d8c8a2', size: 0.4 });
    // cień dachu na posadzce portyku
    s += K.poly(K.topQ(xa, yw, xb, yk + 0.12, Z0), 'rgba(40,28,14,.2)');
    s += AK.wall(K, xa, ya, xb - xa, yw - ya, H, 'ashlar', { z: Z0, plaster: true, c: plaster, oh: 13, seed: 41 });
    // cień portyku na tylnej ścianie (pod stropem ciemniej)
    s += K.poly(K.fL(yw, xa, xb, Z0, ZE), 'rgba(40,28,14,.18)') + K.poly(K.fL(yw, xa, xb, ZE - 20, ZE), 'rgba(40,28,14,.16)');
    // wielkie wrota otwarte do środka: w półmroku amfory w rzędach i worki
    const da = 1.79;
    const db = 2.28;
    s += AK.door(K, 'L', yw, da, db, Z0, 47, { mat: 'wood', open: 1, frame: '#d9ceb6', fw: 2.2 });
    {
      const W = (db - da) * K.U;
      let g = '';
      for (const [u, k, c] of [[4.4, 0.62, '#4a2e1c'], [8.6, 0.6, '#53341f'], [12.6, 0.62, '#4a2e1c'], [6.4, 0.66, '#5e3b22'], [10.6, 0.66, '#5a3920']]) {
        g += `<g transform="translate(${n1(u)},${k > 0.64 ? -1.2 : -4.6}) scale(${k})" opacity="${k > 0.64 ? 0.85 : 0.6}">${AK.vaseSVG('attic', { c })}</g>`;
      }
      g += `<path d="M${n1(W * 0.62)},-1.2 C${n1(W * 0.6)},-6 ${n1(W * 0.72)},-8 ${n1(W * 0.84)},-7.6 C${n1(W * 0.94)},-7 ${n1(W * 0.96)},-3 ${n1(W * 0.9)},-1.2 Z" fill="#6e5a3a" opacity=".75"/>`;
      g += `<rect x="2" y="-${n1(41)}" width="${n1(W - 4)}" height="16" fill="rgba(10,6,2,.45)"/>`;
      s += K.onL(yw + 0.004, da + 0.07, Z0 + 0.6, g);
    }
    // skrzydła wrót odchylone do wnętrza: widać ich krawędzie przy ościeżach
    s += K.poly(K.fL(yw + 0.005, da + 0.07, da + 0.1, Z0 + 1, Z0 + 42), '#5a3a1e') + K.poly(K.fL(yw + 0.005, db - 0.1, db - 0.07, Z0 + 1, Z0 + 42), '#4a2f18');
    // małe okna wysoko w tylnej ścianie portyku
    for (const [a, b] of [[0.66, 0.82], [3.25, 3.41]]) s += AK.win(K, 'L', yw, a, b, Z0 + 40, 10, { shut: 'closed' });
    // amfory oparte o tylną ścianę portyku (widać je między kolumnami)
    for (const [x, y, k, t] of [[0.62, 1.3, 0.78, 'chian'], [0.84, 1.33, 0.82, 'attic'], [1.32, 1.3, 0.8, 'thasian'], [2.62, 1.31, 0.8, 'attic'], [2.84, 1.33, 0.76, 'chian'], [3.33, 1.3, 0.82, 'thasian']]) {
      s += AK.amphora(K, x, y, k, t, { z: Z0 });
    }
    // lico od morza (x = xb): dwa małe okna i boczne drzwi do schodków przy wodzie
    s += AK.win(K, 'R', xb, 0.33, 0.48, Z0 + 42, 10, { shut: 'open' }) + AK.win(K, 'R', xb, 0.95, 1.1, Z0 + 42, 10, { shut: 'open' });
    s += AK.door(K, 'R', xb, 0.58, 0.86, Z0, 38, { mat: 'wood', frame: '#ddd2bb' });
    // anty i cztery kolumny doryckie (od tyłu do przodu: po x)
    s += AK.anta(K, xa, yw, 0.22, R.y1 - yw, Z0, H, { c: stucco, baseC: C.poros });
    for (const gx of cols) s += AK.doric(K, gx, yk, Z0, H, r, { fill: 'url(#at-hrb-col)', abC: stucco });
    s += AK.anta(K, xb - 0.22, yw, 0.22, R.y1 - yw, Z0, H, { c: stucco, baseC: C.poros });
    s += AK.entablature(K, R, ZE, 'doric', { cols: { x: [xa + 0.11, ...cols, xb - 0.11] }, colH: H, c: stucco });
    s += AK.roof(K, R, ZE + EH, 'x', { ped: { fig: 'none', akro: 0.72 } });
    return s;
  }

  // ---------- grecki dźwig na kołowrót (koniec mola) ----------
  // Dwunóg z dwóch belek zbiegających się nad lukiem triremy, odciągi do pachołków, krążek na szczycie; lina schodzi
  // do kołowrotu z czterema drągami na kozłach. Ładunek (siatka z amforami) ma klasę hoist.
  function crane(K) {
    const W2 = '#8b5a2b';
    const W3 = '#6b4421';
    let s = '';
    // podkłady pod stopy i kozły kołowrotu (belki na kamieniu mola)
    s += K.boxM(10.4, 2.63, 1.2, 0.18, 3, '#7a5230', 0, 'plank', 'plank');
    s += K.boxM(11.28, 2.18, 0.62, 0.14, 2.5, '#6e4a2a', 0, 'plank', 'plank') + K.boxM(11.28, 2.66, 0.62, 0.14, 2.5, '#6e4a2a', 0, 'plank', 'plank');
    // kołowrót: bęben wzdłuż x na dwóch kozłach, lina nawinięta, na końcu od morza piasta z czterema drągami
    const zc = 13;
    const yd = 2.42;
    const ka = 11.36;
    const kb = 11.8;
    for (const kx of [ka, kb]) {
      s += K.seg(K.P(kx, yd - 0.2, 2.5), K.P(kx, yd, zc + 1.5), W3, 2) + K.seg(K.P(kx, yd + 0.2, 2.5), K.P(kx, yd, zc + 1.5), W2, 2);
    }
    {
      const a = K.P(ka - 0.04, yd, zc);
      const b = K.P(kb + 0.04, yd, zc);
      s += `<path d="M${P2([a[0], a[1] - 2.6])} L${P2([b[0], b[1] - 2.6])} L${P2([b[0], b[1] + 2.6])} L${P2([a[0], a[1] + 2.6])} Z" fill="#7a5230" stroke="#4a2e14" stroke-width=".5"/>`;
      let w = '';
      for (let t = 0.2; t < 0.85; t += 0.09) {
        const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        w += `M${n1(q[0] - 1.1)},${n1(q[1] - 2.4)} L${n1(q[0] + 1.1)},${n1(q[1] + 2.4)}`;
      }
      s += `<path d="${w}" fill="none" stroke="${ROPE}" stroke-width="1.1"/>`;
      s += `<path d="M${P2([a[0], a[1] - 2.2])} L${P2([b[0], b[1] - 2.2])}" stroke="rgba(255,236,200,.3)" stroke-width=".6"/>`;
    }
    // piasta i drągi (w płaszczyźnie x = const: osie y i z) — ruszają się lekko, gdy ktoś pracuje
    {
      const hub = K.P(kb + 0.07, yd, zc);
      const arm = (ang, len = 0.27) => {
        const dy = Math.cos(ang) * len;
        const dz = Math.sin(ang) * len * 36;
        const e = K.P(kb + 0.07, yd + dy, zc + dz);
        return [e[0] - hub[0], e[1] - hub[1]];
      };
      let g = '';
      for (const a of [0.35, 0.35 + Math.PI / 2, 0.35 + Math.PI, 0.35 + 1.5 * Math.PI]) {
        const e = arm(a);
        g += `<path d="M0,0 L${P2(e)}" stroke="${W2}" stroke-width="1.6" stroke-linecap="round"/><path d="M0,0 L${P2(e)}" stroke="rgba(255,236,200,.28)" stroke-width=".5" stroke-linecap="round" transform="translate(-.3,-.5)"/>`;
      }
      g += '<ellipse cx="0" cy="0" rx="2.4" ry="2.9" fill="#5a3b1c" stroke="#3a2410" stroke-width=".5"/><ellipse cx=".3" cy="-.4" rx=".9" ry="1.1" fill="#45464e"/>';
      s += `<g transform="translate(${P2(hub)})"><g class="turn">${g}</g></g>`;
    }
    // dwunóg: stopy szeroko na podkładzie, belki zbiegają się nad lukiem triremy
    const tip = K.P(10.95, 3.6, 100);
    const fa = K.P(10.5, 2.72, 3);
    const fb = K.P(11.5, 2.72, 3);
    // belka zwężona ku szczytowi: dalsza w cieniu, bliższa w słońcu (z jasną krawędzią od prawej)
    const leg = (f, c, lit) => {
      const d = [tip[0] - f[0], tip[1] - f[1]];
      const L = Math.hypot(d[0], d[1]);
      const nr = [-d[1] / L, d[0] / L];
      const w0 = 2.2;
      const w1 = 1.2;
      let r = `<path d="M${P2([f[0] + nr[0] * w0, f[1] + nr[1] * w0])} L${P2([tip[0] + nr[0] * w1, tip[1] + nr[1] * w1])} L${P2([tip[0] - nr[0] * w1, tip[1] - nr[1] * w1])} L${P2([f[0] - nr[0] * w0, f[1] - nr[1] * w0])} Z" fill="${c}" stroke="#3a2410" stroke-width=".45" stroke-linejoin="round"/>`;
      if (lit) r += `<path d="M${P2([f[0] - nr[0] * 1.1, f[1] - nr[1] * 1.1])} L${P2([tip[0] - nr[0] * 0.6, tip[1] - nr[1] * 0.6])}" stroke="rgba(255,236,200,.35)" stroke-width=".7"/>`;
      return r;
    };
    s += leg(fa, '#5e3c20', false) + leg(fb, W2, true);
    // jedna poprzeczka nisko (rozpórka stóp) przywiązana linami
    {
      const f = 0.16;
      const p = [fa[0] + (tip[0] - fa[0]) * f, fa[1] + (tip[1] - fa[1]) * f];
      const q = [fb[0] + (tip[0] - fb[0]) * f, fb[1] + (tip[1] - fb[1]) * f];
      s += K.seg(p, q, W3, 2);
      s += `<path d="M${P2([p[0] - 1, p[1] - 1.2])} L${P2([p[0] + 1, p[1] + 1.2])} M${P2([q[0] - 1, q[1] - 1.2])} L${P2([q[0] + 1, q[1] + 1.2])}" stroke="${ROPE_D}" stroke-width=".9"/>`;
    }
    // wiązanie belek na szczycie i krążek (blok z kołem)
    s += `<path d="M${P2([tip[0] - 2.4, tip[1] + 1.4])} L${P2([tip[0] + 2.4, tip[1] + 2.6])} M${P2([tip[0] - 2.2, tip[1] + 3.2])} L${P2([tip[0] + 2.2, tip[1] + 4.2])}" stroke="${ROPE_D}" stroke-width="1"/>`;
    // odciągi do pachołków za dźwigiem
    const back1 = K.P(10.6, 2.08, 7);
    const back2 = K.P(11.95, 2.12, 2);
    s += rope(tip, back1, 2.5, ROPE_D, 0.8) + rope(tip, back2, 3, ROPE_D, 0.8);
    // lina od bębna do krążka
    s += K.seg(K.P(11.5, yd + 0.02, zc + 2.4), [tip[0] + 0.4, tip[1] + 6], ROPE, 0.9);
    s += `<rect x="${n1(tip[0] - 2)}" y="${n1(tip[1] + 4.2)}" width="4" height="5" rx="1.2" fill="#5a3b1c" stroke="#33200f" stroke-width=".4"/><circle cx="${n1(tip[0])}" cy="${n1(tip[1] + 6.7)}" r="1.4" fill="#8a6a44" stroke="#33200f" stroke-width=".35"/>`;
    // lina z ładunkiem nad lukiem (podnosi się o 18 px, gdy ktoś pracuje)
    const bot = K.P(10.95, 3.6, 34);
    s += K.seg([tip[0], tip[1] + 8], [bot[0], bot[1] - 18], ROPE, 1);
    let load = K.seg([bot[0], bot[1] - 21], [bot[0], bot[1] - 2], ROPE, 1);
    load += `<path d="M${n1(bot[0] - 2.2)},${n1(bot[1] - 3)} Q${P2([bot[0], bot[1] - 4.4])} ${n1(bot[0] + 2.2)},${n1(bot[1] - 3)} Q${P2([bot[0], bot[1] - 0.6])} ${n1(bot[0] - 2.2)},${n1(bot[1] - 3)} Z" fill="none" stroke="#5a4428" stroke-width=".8"/>`;
    // siatka z trzema amforami
    let net = '';
    for (const [u, v, k, t] of [[-4.6, 17.5, 0.62, 'attic'], [4.4, 17.2, 0.6, 'chian'], [0, 19, 0.66, 'attic']]) net += jar([bot[0] + u, bot[1] + v], k, t, u * 2.2);
    net += `<path d="M${n1(bot[0])},${n1(bot[1] - 2)} L${n1(bot[0] - 8.6)},${n1(bot[1] + 6)} M${n1(bot[0])},${n1(bot[1] - 2)} L${n1(bot[0] + 8.4)},${n1(bot[1] + 6)} M${n1(bot[0])},${n1(bot[1] - 2)} L${n1(bot[0] - 1)},${n1(bot[1] + 5)}" fill="none" stroke="${ROPE_D}" stroke-width=".7"/>`;
    net += `<path d="M${n1(bot[0] - 8.6)},${n1(bot[1] + 6)} Q${n1(bot[0] - 10.6)},${n1(bot[1] + 15)} ${n1(bot[0] - 4)},${n1(bot[1] + 19.6)} Q${n1(bot[0])},${n1(bot[1] + 21)} ${n1(bot[0] + 4)},${n1(bot[1] + 19.6)} Q${n1(bot[0] + 10.6)},${n1(bot[1] + 15)} ${n1(bot[0] + 8.4)},${n1(bot[1] + 6)}" fill="none" stroke="${ROPE_D}" stroke-width=".75"/>`;
    let mesh = '';
    for (let i = 0; i < 5; i++) {
      const u = -8 + i * 4;
      mesh += `M${n1(bot[0] + u)},${n1(bot[1] + 6.4)} L${n1(bot[0] + u + 5)},${n1(bot[1] + 19.4)} M${n1(bot[0] + u + 4)},${n1(bot[1] + 6.4)} L${n1(bot[0] + u - 1)},${n1(bot[1] + 19.4)}`;
    }
    net += `<path d="${mesh}" fill="none" stroke="rgba(70,52,30,.75)" stroke-width=".45"/>`;
    net += `<path d="M${n1(bot[0] - 9.8)},${n1(bot[1] + 11.5)} Q${n1(bot[0])},${n1(bot[1] + 13.6)} ${n1(bot[0] + 9.6)},${n1(bot[1] + 11.5)}" fill="none" stroke="rgba(70,52,30,.75)" stroke-width=".5"/>`;
    load += net;
    s += `<g class="hoist">${load}</g>`;
    return s;
  }

  // ---------- trirema (ładunek na pokładzie, luk pod dźwigiem) ----------
  function shipCargo(K) {
    // za masztem (t < 0.45): worki z jęczmieniem i amfory w drewnianej ramie
    const cargo = (G) => {
      let s = '';
      const at = (t, k) => G.S(t, k, G.zD(t));
      for (const [t, k, sc, ln, c] of [[0.2, -0.4, 0.62, -8, '#d3c193'], [0.235, 0.2, 0.64, 4, '#c9b788'], [0.27, -0.2, 0.6, 9, '#d8c89c']]) s += sack(at(t, k), sc, ln, c, true);
      // rama z desek na amfory (dwa rzędy po dwie), chrust między naczyniami
      const ta = 0.33;
      const tb = 0.43;
      s += `<path d="M${P2(at(ta, -0.62))} L${P2(at(tb, -0.62))} L${P2(at(tb, 0.62))} L${P2(at(ta, 0.62))} Z" fill="rgba(60,36,14,.35)" stroke="#5a3b1c" stroke-width=".7"/>`;
      for (const [t, k, ty] of [[0.35, -0.3, 'attic'], [0.36, 0.34, 'chian'], [0.41, -0.32, 'chian'], [0.415, 0.3, 'attic']]) {
        const q = at(t, k);
        s += jar([q[0], q[1] + 1.4], 0.56, ty);
      }
      let br = '';
      for (const [t, k] of [[0.34, -0.2], [0.36, 0.28], [0.39, -0.62], [0.395, 0.66], [0.43, -0.14], [0.43, 0.26]]) {
        const q = at(t, k);
        br += `M${n1(q[0] - 2.6)},${n1(q[1] - 0.6)} l1.4,-1.2 l1.2,.9 l1.6,-1.4 M${n1(q[0] - 1.6)},${n1(q[1] + 0.4)} l2.2,-.8 l1.4,.6`;
      }
      s += `<path d="${br}" fill="none" stroke="#7d6340" stroke-width=".55" stroke-linecap="round" opacity=".9"/>`;
      return s;
    };
    // przed masztem (t > 0.5): luk ładowni pod dźwigiem, odłożona pokrywa, amfory czekające na zejście pod pokład
    const cargoFore = (G) => {
      let s = '';
      const at = (t, k, dz = 0) => G.S(t, k, G.zD(t) + dz);
      const ta = 0.665;
      const tb = 0.735;
      const q = [at(ta, -0.46), at(tb, -0.46), at(tb, 0.46), at(ta, 0.46)];
      s += `<path d="M${q.map(P2).join(' L')} Z" fill="#8a6a44" stroke="#4a3018" stroke-width=".6" stroke-linejoin="round"/>`;
      const qi = [at(ta + 0.008, -0.36, 1.2), at(tb - 0.008, -0.36, 1.2), at(tb - 0.008, 0.36, 1.2), at(ta + 0.008, 0.36, 1.2)];
      s += `<path d="M${qi.map(P2).join(' L')} Z" fill="#1c130b"/>`;
      s += `<path d="M${P2(qi[3])} L${P2(qi[2])}" stroke="rgba(255,236,200,.35)" stroke-width=".6"/>`;
      // pokrywa luku z desek oparta o burtę
      const c0 = at(0.76, -0.5, 0.5);
      const c1 = at(0.8, -0.5, 0.5);
      s += `<path d="M${P2(c0)} L${P2(c1)} L${P2([c1[0] + 1.2, c1[1] - 5])} L${P2([c0[0] + 1.2, c0[1] - 5])} Z" fill="#9c7a50" stroke="#4a3018" stroke-width=".5"/>`;
      s += `<path d="M${P2([c0[0] + 0.4, c0[1] - 1.7])} L${P2([c1[0] + 0.4, c1[1] - 1.7])} M${P2([c0[0] + 0.8, c0[1] - 3.4])} L${P2([c1[0] + 0.8, c1[1] - 3.4])}" stroke="rgba(50,30,12,.45)" stroke-width=".45"/>`;
      for (const [t, k, ty] of [[0.6, -0.42, 'attic'], [0.615, 0.12, 'chian']]) {
        const p = at(t, k);
        s += jar([p[0], p[1] + 1.2], 0.56, ty);
      }
      s += sack(at(0.795, 0.28), 0.56, 8, '#d0bf91', true);
      return s;
    };
    return { cargo, cargoFore };
  }

  function draw(x0, y0, A) {
    const K = AK.plot(A, x0, y0);
    const out = [];
    // ---------- ziemia: cienie, ściana nabrzeża, molo, schodki do wody ----------
    let g = '';
    g += K.sh(0.08, 0.1, 3.9, 1.92, 96, 0.24);
    // ściana nabrzeża z ciosów porosu, schodząca do wody (od strony morza); mokry pas przy wodzie
    for (const [a, b] of [[0, 2], [3, 5]]) {
      g += AK.wall(K, 5.9, a, 0.1, b - a, -WL, 'ashlar', { z: WL, ortho: false, base: 0, top: false, faces: 'R', c: '#b3a17c', ch: 5, blk: 20, seed: 13 + a });
      g += K.poly(K.fR(6, a, b, -2.2, 0), '#d1c3a2') + K.seg(K.P(6, a, -0.2), K.P(6, b, -0.2), 'rgba(255,248,226,.5)', 0.7);
      g += K.poly(K.fR(6, a, b, WL, WL + 3.2), 'rgba(30,52,46,.4)');
    }
    // schodki do wody przy północnym nabrzeżu (wcięte w krawędź)
    for (let i = 0; i < 4; i++) g += K.box(5.55 + i * 0.12, 0.25, 0.12, 0.55, -2 - i * 2.2 - WL, i % 2 ? '#a8987a' : '#b0a080', WL);
    // molo z ciosów: lico od triremy i czoło od morza, płyty na wierzchu
    g += AK.wall(K, 6, 2, 6, 1, -WL, 'ashlar', { z: WL, ortho: false, base: 0, top: false, c: '#b3a17c', ch: 5, blk: 22, seed: 7 });
    g += K.poly(K.fL(3, 6, 12, WL, WL + 3.2), 'rgba(30,52,46,.4)') + K.poly(K.fR(12, 2, 3, WL, WL + 3.2), 'rgba(30,52,46,.36)');
    g += K.poly([K.P(6, 2), K.P(12, 2), K.P(12, 3), K.P(6, 3)], '#c5b799');
    g += AK.slabs(K, 6, 2, 6, 1, { c: '#c8ba9b', size: 0.5, along: 'x', vary: 0.05 });
    g += K.poly([K.P(6, 2.88), K.P(12, 2.88), K.P(12, 3), K.P(6, 3)], '#d8ccb0') + K.poly([K.P(11.88, 2), K.P(12, 2), K.P(12, 3), K.P(11.88, 3)], '#d8ccb0');
    g += K.seg(K.P(6, 3, -0.2), K.P(12, 3, -0.2), 'rgba(255,248,226,.45)', 0.7) + K.seg(K.P(12, 2, -0.2), K.P(12, 3, -0.2), 'rgba(255,248,226,.5)', 0.7);
    // cień triremy na wodzie
    g += K.poly([K.P(SHIP.xs + 0.2, 4.25, WL), K.P(SHIP.xe - 0.2, 4.1, WL), K.P(SHIP.xe - 0.5, 4.55, WL), K.P(SHIP.xs + 0.4, 4.7, WL)], 'rgba(20,40,50,.28)');
    // cienie dźwigu, sztapli i rekwizytów
    g += K.sh(10.65, 2.1, 1.2, 0.8, 30, 0.2) + K.sh(4.05, 0.28, 0.98, 0.76, 40, 0.2) + K.sh(5.02, 0.18, 0.76, 0.76, 26, 0.18);
    // zwój liny przy krawędzi nabrzeża
    {
      const q = K.P(5.35, 2.05);
      g += K.ell(q, 7, 3, 'none', ` stroke="${ROPE}" stroke-width="2"`) + K.ell(q, 4.4, 1.9, 'none', ` stroke="${shade(ROPE, 0.1)}" stroke-width="1.6"`) + K.ell(q, 1.9, 0.8, 'none', ` stroke="${ROPE}" stroke-width="1.2"`);
      g += `<path d="M${n1(q[0] + 6.4)},${n1(q[1] + 1)} Q${n1(q[0] + 10)},${n1(q[1] + 3)} ${n1(q[0] + 13)},${n1(q[1] + 2)}" fill="none" stroke="${ROPE}" stroke-width="1.6"/>`;
    }
    out.push(K.ground(g));

    // ---------- magazyn ----------
    out.push(K.piece(2.025, 1.1, warehouse(K)));

    // ---------- sztaple amfor w ramie z chrustem (w miejscu skrzyń Antyku) ----------
    {
      const xa = 4.08;
      const xb = 4.98;
      const ya = 0.3;
      const yb = 1.0;
      let s = '';
      const post = (x, y, h) => K.box(x - 0.035, y - 0.035, 0.07, 0.07, h, '#6b4421');
      s += post(xa, ya, 38) + post(xb, ya, 38) + post(xa, yb, 38);
      s += K.box(xa, ya, xb - xa, yb - ya, 1.6, '#7a5230', 0);
      for (const [tier, z] of [[0, 1.6], [1, 13.4], [2, 25.2]]) {
        if (tier) s += K.box(xa, ya, xb - xa, 0.05, 1.4, '#6b4421', z - 1.4) + K.box(xa, yb - 0.05, xb - xa, 0.05, 1.4, '#7a5230', z - 1.4);
        const n = tier === 2 ? 3 : 4;
        for (let i = 0; i < n; i++) {
          const x = xa + 0.13 + (i + (tier === 2 ? 0.5 : 0)) * 0.215;
          const ty = (i + tier) % 3 === 0 ? 'chian' : (i + tier) % 3 === 1 ? 'attic' : 'thasian';
          s += AK.amphora(K, x, ya + 0.04, 0.66, ty, { lie: 'y', z: z + 5.6 });
        }
        // chrust między warstwami (lekko wystaje z ramy)
        let br = '';
        for (let i = 0; i < 6; i++) {
          const q = K.P(xa + 0.08 + i * 0.15, yb + 0.01, z + 10.6);
          br += `M${n1(q[0] - 2.4)},${n1(q[1])} l1.6,-1.6 l1.2,1.2 l1.8,-1.8 M${n1(q[0] - 1)},${n1(q[1] + 0.6)} l2,-.6`;
        }
        if (tier < 2) s += `<path d="${br}" fill="none" stroke="#8a7048" stroke-width=".6" stroke-linecap="round"/>`;
      }
      s += post(xb, yb, 38);
      // górne listwy ramy (przód i bok)
      s += K.box(xa, yb - 0.05, xb - xa, 0.05, 1.6, '#7a5230', 36.4) + K.box(xb - 0.05, ya, 0.05, yb - ya, 1.6, '#6b4421', 36.4);
      out.push(K.piece(4.6, 0.8, s));
    }
    // ---------- amfory chiockie i tazyjskie w stojaku przy krawędzi nabrzeża ----------
    {
      let s = '';
      for (const y of [0.24, 0.86]) s += K.box(5.06, y - 0.03, 0.7, 0.06, 2, '#5a3b1c', 12) + K.box(5.06, y - 0.03, 0.06, 0.06, 12, '#6b4421') + K.box(5.7, y - 0.03, 0.06, 0.06, 12, '#6b4421');
      for (const [x, y, k, t] of [[5.24, 0.42, 0.95, 'thasian'], [5.54, 0.4, 0.9, 'chian'], [5.26, 0.7, 0.92, 'chian'], [5.58, 0.7, 0.96, 'thasian']]) s += AK.amphora(K, x, y, k, t);
      s += K.box(5.12, 0.22, 0.05, 0.66, 1.8, '#6b4421', 12.2) + K.box(5.66, 0.22, 0.05, 0.66, 1.8, '#7a5230', 12.2);
      out.push(K.piece(5.4, 0.62, s));
    }
    // ---------- worki zboża z Pontu i kosze z figami ----------
    {
      let s = '';
      for (const [x, y, k, l, c] of [[4.18, 1.4, 0.95, -6, '#d6c597'], [4.46, 1.42, 0.9, 4, '#cdb98a'], [4.2, 1.7, 1, 2, '#d9c99d'], [4.5, 1.72, 0.92, -9, '#d0bd8e']]) {
        const q = K.P(x, y);
        s += K.ell([q[0] - 2, q[1] + 0.6], 8, 3, 'rgba(40,28,12,.24)') + sack(q, k, l, c);
      }
      s += basket(K.P(4.82, 1.3), 0.95, 'figs') + basket(K.P(4.84, 1.66), 0.9, 'fish');
      out.push(K.piece(4.4, 1.6, s));
    }
    // ---------- towar przy wrotach: po bokach, żeby nie zasłaniał tragarzy ----------
    {
      let s = K.sh(2.74, 1.98, 0.42, 0.34, 18, 0.16);
      s += AK.amphora(K, 2.86, 2.08, 0.92, 'attic') + AK.amphora(K, 3.06, 2.06, 0.88, 'attic');
      s += AK.amphora(K, 2.72, 2.32, 0.82, 'chian', { lie: 'x' });
      s += sack(K.P(3.12, 2.26), 0.82, 10, '#d3c294');
      out.push(K.piece(2.95, 2.14, s));
    }
    {
      let s = basket(K.P(0.72, 2.1), 1, 'figs') + basket(K.P(0.9, 2.3), 0.92, 'figs');
      s += AK.amphora(K, 1.06, 2.14, 0.9, 'chian');
      out.push(K.piece(0.85, 2.2, s));
    }
    // dzban z wodą w cieniu magazynu (ślad życia)
    out.push(K.piece(0.32, 2.06, AK.amphora(K, 0.32, 2.06, 0.78, 'hydria')));
    out.push(K.piece(5.82, 1.6, bollard(K, 5.82, 1.6)));

    // ---------- przód nabrzeża: niskie rzeczy, które nie zasłaniają pracy ----------
    {
      // dwukołowy wózek z amforami (jak w Antyku), amfory leżą w skrzyni w chruście
      let s = K.sh(4.2, 3.42, 1.1, 0.58, 16, 0.16);
      s += A.wheel(x0 + 4.75, y0 + 3.47, 7, 0.2, '#5a3b1c');
      s += K.box(4.25, 3.45, 1.0, 0.5, 2.4, '#7a5230', 7.2);
      s += K.box(4.25, 3.45, 1.0, 0.05, 6, '#6b4421', 9.6) + K.box(5.2, 3.45, 0.05, 0.5, 6, '#7a5230', 9.6);
      s += K.seg(K.P(4.25, 3.6, 9), K.P(3.76, 3.6, 2.6), '#6b4421', 1.8) + K.seg(K.P(4.25, 3.82, 9), K.P(3.76, 3.82, 2.6), '#6b4421', 1.8);
      s += K.seg(K.P(3.8, 3.56, 2.6), K.P(3.8, 3.86, 2.6), '#5a3b1c', 1.4);
      for (const [y, z, k, t] of [[3.55, 10.6, 0.78, 'attic'], [3.7, 10.6, 0.8, 'chian'], [3.86, 10.6, 0.78, 'attic'], [3.62, 16.6, 0.76, 'thasian'], [3.79, 16.6, 0.78, 'attic']]) {
        s += AK.amphora(K, 4.34, y, k, t, { lie: 'x', z });
      }
      s += K.box(4.25, 3.9, 1.0, 0.05, 6, '#6b4421', 9.6);
      s += A.wheel(x0 + 4.75, y0 + 3.97, 7, 0.2, '#6b4421');
      out.push(K.piece(4.75, 3.7, s));
      // amfory na skraju nabrzeża, gotowe do załadunku
      let r = '';
      r += AK.amphora(K, 5.12, 4.18, 0.86, 'attic', { lie: 'x' });
      const lean = [[5.62, 4.16, 0.9, 'chian', 0], [5.42, 4.32, 0.95, 'thasian', 11], [5.6, 4.52, 1, 'attic', -9]];
      for (const [x, y, k] of lean) { const q = K.P(x, y); r += K.ell([q[0] - 2.6, q[1] + 0.3], 6.4 * k, 2.4 * k, 'rgba(40,28,12,.26)'); }
      for (const [x, y, k, t, a] of lean) r += `<g transform="translate(${P2(K.P(x, y))}) rotate(${a}) scale(${k})">${AK.vaseSVG(t)}</g>`;
      out.push(K.piece(5.5, 4.35, r));
      out.push(K.piece(5.82, 3.4, bollard(K, 5.82, 3.4, { rope: true })));
      out.push(K.piece(5.86, 0.95, ringStone(K, 5.86, 0.95)));
      out.push(K.piece(5.86, 4.78, ringStone(K, 5.86, 4.78)));
      // pitosy (zamiast beczek) w rogu
      out.push(K.piece(0.6, 3.5, pithos(K, 0.45, 3.36, 0.62) + pithos(K, 0.76, 3.66, 0.55)));
      // stół nadzorcy emporionu: waga belkowa, dyptyki woskowe, rylec; obok taboret
      {
        let t = AK.diphros(K, 0.62, 2.96, { h: 8.5, cushion: '#9a8466' });
        t += AK.table(K, 1.05, 2.94, { axis: 'x', len: 0.58, dep: 0.4, h: 15, wood: '#8b5a2b' });
        const zt = 15;
        // dwa dyptyki: zamknięty i otwarty (czarny wosk z rysami)
        t += K.poly(K.topQ(0.82, 2.82, 0.98, 2.96, zt + 0.6), '#6b4421') + K.poly(K.topQ(0.84, 2.84, 0.96, 2.94, zt + 0.9), '#8a5a2e');
        t += K.poly(K.topQ(0.86, 2.98, 1.08, 3.1, zt + 0.4), '#7a5230') + K.poly(K.topQ(0.875, 2.99, 0.965, 3.09, zt + 0.6), '#3a2e25') + K.poly(K.topQ(0.975, 2.99, 1.065, 3.09, zt + 0.6), '#3a2e25');
        {
          const a = K.P(0.89, 3.02, zt + 0.7);
          t += `<path d="M${n1(a[0])},${n1(a[1])} l2.2,1.1 M${n1(a[0] + 0.6)},${n1(a[1] + 1.2)} l2,1 M${n1(a[0] + 3.6)},${n1(a[1] - 0.6)} l2.1,1.1" stroke="rgba(230,214,180,.55)" stroke-width=".35"/>`;
        }
        t += K.seg(K.P(1.0, 2.86, zt + 0.8), K.P(1.12, 2.92, zt + 0.8), '#c99a45', 0.7);
        // waga belkowa z brązu: słupek, belka, dwie szalki na sznurkach, odważnik w kształcie żółwia (znak, nie litera)
        const b = K.P(1.2, 2.92, zt + 0.5);
        t += K.ell([b[0], b[1]], 2.2, 1, '#7a5420');
        t += `<path d="M${n1(b[0])},${n1(b[1])} V${n1(b[1] - 11.5)}" stroke="#8a6125" stroke-width="1.1"/><path d="M${n1(b[0] - 6.4)},${n1(b[1] - 10.6)} L${n1(b[0] + 6.4)},${n1(b[1] - 10.2)}" stroke="#8a6125" stroke-width="1"/>`;
        t += `<circle cx="${n1(b[0])}" cy="${n1(b[1] - 11.4)}" r=".8" fill="#ecc77d"/>`;
        for (const [u, dv] of [[-6.4, 0], [6.4, 0.4]]) {
          t += `<path d="M${n1(b[0] + u)},${n1(b[1] - 10.6 + dv)} L${n1(b[0] + u - 2)},${n1(b[1] - 5.6 + dv)} M${n1(b[0] + u)},${n1(b[1] - 10.6 + dv)} L${n1(b[0] + u + 2)},${n1(b[1] - 5.6 + dv)}" stroke="#8a6125" stroke-width=".4"/>`;
          t += `<path d="M${n1(b[0] + u - 2.6)},${n1(b[1] - 5.6 + dv)} Q${n1(b[0] + u)},${n1(b[1] - 3.4 + dv)} ${n1(b[0] + u + 2.6)},${n1(b[1] - 5.6 + dv)} Z" fill="url(#at-kit-brz)" stroke="#5e3f17" stroke-width=".3"/>`;
        }
        t += `<ellipse cx="${n1(b[0] - 6.4)}" cy="${n1(b[1] - 6.6)}" rx="1.4" ry=".9" fill="#7a5420"/><ellipse cx="${n1(b[0] - 6.4)}" cy="${n1(b[1] - 6.9)}" rx=".9" ry=".5" fill="#a8813f"/>`;
        t += `<path d="M${n1(b[0] + 5.2)},${n1(b[1] - 6.3)} q1.2,-1.6 2.4,0 Z" fill="#cdbb8f" stroke="#8a7650" stroke-width=".3"/>`;
        out.push(K.piece(1.05, 2.95, t));
      }
      // stos zapasowych wioseł na dwóch podkładach (w miejscu stosu desek Antyku)
      {
        let r = K.sh(0.95, 4.42, 1.02, 0.46, 10, 0.18);
        for (const x of [1.12, 1.74]) r += K.box(x - 0.05, 4.42, 0.1, 0.46, 2.6, '#6b4421');
        const rows = [[4.5, 1], [4.6, -1], [4.7, 1], [4.8, -1]];
        for (const [y, bl] of rows) r += oarFlat(K, 0.96, 1.96, y, 3.4, bl);
        for (const [y, bl] of [[4.55, -1], [4.65, 1], [4.75, -1]]) r += oarFlat(K, 0.98, 1.98, y, 5.4, bl);
        out.push(K.piece(1.4, 4.65, r));
      }
      // herma Hermesa (patrona kupców) z wieńcem i kamień graniczny emporionu (horos, napis jako kreskowanie)
      out.push(K.piece(0.55, 4.45, AK.herm(K, 0.55, 4.4, 'hermes', { h: 34, face: 'x', wreath: true })));
      {
        let h = K.sh(0.12, 4.74, 0.16, 0.14, 16, 0.16);
        h += K.box(0.12, 4.74, 0.16, 0.13, 15, '#cfc2a2');
        let d = '';
        for (const v of [-11.8, -9.8, -7.8, -5.8]) d += `M1.2,${v} H4.6`;
        h += K.onR(0.28, 4.87, 0, `<path d="${d}" stroke="rgba(70,52,32,.55)" stroke-width=".55"/>`);
        out.push(K.piece(0.2, 4.8, h));
      }
    }

    // ---------- molo: pachołki ----------
    for (const bx of [6.6, 8.9, 10.3]) out.push(K.piece(bx, 2.9, bollard(K, bx, 2.9, { rope: bx !== 8.9 })));

    // ---------- trirema przy molo (kołysze się), trap i cumy ----------
    {
      const { xs, xe, yc, zg } = SHIP;
      const { cargo, cargoFore } = shipCargo(K);
      const ship = A.trireme(x0 + xs, x0 + xe, y0 + yc, WL, zg, 1, null, { brail: 0, emblem: '#24496b', cargo, cargoFore });
      out.push(K.piece((xs + xe) / 2, yc, `<g class="bob">${ship}</g>`));
      // trap z mola na pokład przy rufie (apobathra) i liny cumownicze do pachołków
      const G = typeof A.atTriremeGeo === 'function' ? A.atTriremeGeo(x0 + xs, x0 + xe, y0 + yc, WL, zg) : null;
      const ga = 7.3;
      const gb = 7.62;
      const tg = ((ga + gb) / 2 - xs) / (xe - xs);
      const yg = G ? G.yc - G.wK(tg) - y0 + 0.03 : yc - 0.47;
      const zd = G ? G.zD(tg) : zg;
      let t = '';
      t += K.poly([K.P(ga, yg, zd + 1), K.P(ga, yg, zd - 1.5), K.P(ga, 2.95, -1.5), K.P(ga, 2.95, 0.5)], '#5a3b1c');
      t += K.poly([K.P(ga, 2.95, 0.5), K.P(gb, 2.95, 0.5), K.P(gb, yg, zd + 1), K.P(ga, yg, zd + 1)], '#c09a68', ' stroke="#5a3b1c" stroke-width=".8" stroke-linejoin="round"');
      for (let k = 1; k < 5; k++) {
        const f = k / 5;
        const yy = 2.95 + f * (yg - 2.95);
        const zz = 0.5 + f * (zd + 0.5);
        t += K.seg(K.P(ga + 0.03, yy, zz + 0.5), K.P(gb - 0.03, yy, zz + 0.5), '#7a5230', 1.1);
      }
      t += K.seg(K.P(gb, 2.97, 0.5), K.P(gb, 2.97, 15), '#5a3b1c', 1.3) + K.seg(K.P(gb, yg, zd + 1), K.P(gb, yg, zd + 15), '#5a3b1c', 1.3);
      t += rope(K.P(gb, 2.97, 14), K.P(gb, yg, zd + 14), 5, '#8a6b3c', 0.9);
      // cumy: od rufy i od dziobu do pachołków mola
      const stern = G ? G.S(0.05, -0.8, G.zD(0.05) + 3) : K.P(7.15, yc - 0.2, zg + 4);
      const bow = G ? G.S(0.82, -0.9, G.zD(0.82) + 3) : K.P(11.6, yc - 0.32, zg + 4);
      t += rope(K.P(6.6, 2.9, 6.5), stern, 6) + rope(K.P(10.3, 2.9, 6.5), bow, 8);
      out.push(K.piece((xs + xe) / 2 + 0.02, yc, t));
    }

    // ---------- dźwig grecki na końcu mola ----------
    out.push(K.piece(11.3, 3.1, crane(K)));
    return out;
  }

  try {
    (window.Places = window.Places || {}).harbor = {
      name: 'Pireus',
      sub: 'git i wdrożenia',
      plot: [6, 5],
      ground: [{ rect: [0, 0, 6, 5], type: 'quay' }],
      block: [[0, 0, 4, 2], [4, 0, 2, 1], [4, 1, 1, 1], [10, 2, 2, 1], [0, 3, 1, 2], [1, 4, 1, 1], [4, 3, 2, 2]],
      walk: [[6, 2, 6, 1]],
      water: [[6, 3, 8, 2]],
      door: [2, 4],
      spots: [
        { x: 2.05, y: 2.42, face: 1, act: 'harbor', loop: [[2.05, 2.42], [7.32, 2.7]] },
        { x: 3.35, y: 2.55, face: 1, act: 'harbor', loop: [[3.35, 2.55], [7.62, 2.62]] },
        { x: 3.9, y: 2.58, face: 1, act: 'harbor', loop: [[1.6, 2.48], [7.05, 2.78]] },
      ],
      sign: [2.0, 1.05, 115],
      draw(x0, y0, A) {
        try {
          return draw(x0, y0, A);
        } catch (e) {
          console.error('[ateny] Pireus: błąd rysunku, zostaje Przystań Antyku', e);
          return ANTYK && typeof ANTYK.draw === 'function' ? ANTYK.draw(x0, y0, A) : [];
        }
      },
    };
  } catch (e) {
    console.warn('[ateny] Pireus niedostępny — zostaje moduł Antyku', e);
  }
})();
