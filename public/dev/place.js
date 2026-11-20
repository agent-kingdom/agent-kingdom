'use strict';
// Podgląd jednego miejsca na łące z postaciami na stanowiskach (dla artystów i do testów).
// Styl mapy z ?theme=<klucz> (bez niego styl wybrany na mapie, a gdy żadnego — antyk); rysunki, moduły miejsc i postacie wczytuje core/boot.js.
(async () => {
  const THEME = await window.KISBoot.ready;
  const A = THEME.art;
  const FIG = THEME.figure;
  const q = new URLSearchParams(location.search);
  const key = q.get('key') || 'forge';
  const zoom = Number(q.get('zoom') || 1.3);
  const debug = q.has('debug');
  const info = document.getElementById('info');
  const NS = 'http://www.w3.org/2000/svg';
  // Podłoga podglądu w barwach stylu (THEME.look.preview; antyk: łąka i bruk).
  const PV = THEME.look.preview;
  const COLORS = { grass: PV.grass[0], paved: PV.paved, dirt: PV.dirt, sand: PV.sand, quay: PV.quay, sea: PV.sea, pier: PV.sea };
  if (PV.bg?.place) document.body.style.background = PV.bg.place;

  const P = THEME.places[key];
  if (!P) {
    info.textContent = `Brak modułu miejsca „${key}” w stylu ${THEME.key}`;
    return;
  }
  // Nazwy jak na mapie: słowa stylu mają pierwszeństwo przed nazwą z modułu.
  const [pName, pSub] = [THEME.words.places?.[key]?.[0] || P.name, THEME.words.places?.[key]?.[1] || P.sub];
  info.textContent = `${key}: ${pName} — ${pSub}`;
  document.getElementById('defs').innerHTML = A.DEFS + (A.NATURE_DEFS || '');

  const [W, D] = P.plot;
  const M = 3;
  const ox = M;
  const oy = M;
  const coastal = key === 'harbor' || key === 'boats';
  const inR = ([x, y, w, d], lx, ly) => lx >= x && lx < x + w && ly >= y && ly < y + d;
  const typeAt = (lx, ly) => {
    for (const r of P.water || []) if (inR(r, lx, ly)) return 'sea';
    for (const r of P.walk || []) if (inR(r, lx, ly)) return 'pier';
    for (const g of P.ground || []) if (inR(g.rect, lx, ly)) return g.type;
    if (coastal && lx >= W) return 'sea';
    return 'grass';
  };
  let x1 = W + M;
  let y0 = -M;
  if (coastal) x1 = W + 13;
  for (const [x, y] of P.sail || []) { x1 = Math.max(x1, x + 3); y0 = Math.min(y0, y - 3); }
  let ground = '';
  for (let ly = Math.floor(y0); ly < D + M; ly++) {
    for (let lx = -M; lx < x1; lx++) {
      const t = typeAt(lx, ly);
      const h = ((lx * 73856093) ^ (ly * 19349663)) & 7;
      const c = t === 'grass' ? PV.grass[(h & 3) % PV.grass.length] : COLORS[t];
      ground += A.poly([A.iso(ox + lx, oy + ly), A.iso(ox + lx + 1, oy + ly), A.iso(ox + lx + 1, oy + ly + 1), A.iso(ox + lx, oy + ly + 1)], c, ` stroke="${c}" stroke-width=".7"`);
    }
  }
  const pieces = P.draw(ox, oy, A) || [];
  for (const p of pieces) if (p.ground) ground += p.s;
  document.getElementById('ground').innerHTML = ground;

  const objs = pieces.filter((p) => !p.ground).map((p) => ({ d: p.d, s: p.s, cls: `loc loc-${key} active` }));
  const worker = (sp, act, i) => {
    const color = PV.useTeam ? THEME.team[i % THEME.team.length] : ['#1f5fa8', '#b3261e', '#2e8b3e', '#c9a227', '#6b3fa0'][i % 5];
    const hero = i % 2 === 0;
    const k = hero ? FIG.scale.hero : FIG.scale.helper;
    const [sx, sy] = A.iso(ox + sp.x, oy + sp.y, sp.z || 0);
    // Jak w silniku: śpiący w obozie zawsze leży głową w lewo.
    const face = act === 'camp' ? 1 : sp.face || 1;
    const inner = FIG.render({ color, hero, toolKey: FIG.toolOf[act] || 'spear', zzz: true, boat: act === 'sail', seed: i });
    return { d: sp.x + sp.y + ox + oy + ((sp.z || 0) > 0.5 ? 5 : 0) + 0.03, s: `<g transform="translate(${sx.toFixed(1)},${sy.toFixed(1)}) scale(${(face * k).toFixed(2)},${k})">${inner}</g>`, cls: `w ${hero ? 'hero' : 'peltast'} act-${act}` };
  };
  (P.spots || []).forEach((sp, i) => objs.push(worker(sp, sp.act || key, i)));
  if (P.sail && P.sail.length) objs.push(worker({ x: P.sail[0][0], y: P.sail[0][1], face: 1 }, 'sail', 1));
  objs.sort((a, b) => a.d - b.d);
  const layer = document.getElementById('objects');
  for (const o of objs) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', o.cls);
    g.innerHTML = o.s;
    layer.append(g);
  }

  // Tabliczka z nazwą w miejscu kotwicy (tak jak na mapie po najechaniu).
  if (P.sign) {
    const [sx, sy] = A.iso(ox + P.sign[0], oy + P.sign[1], P.sign[2]);
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'sign');
    g.setAttribute('transform', `translate(${sx.toFixed(1)},${sy.toFixed(1)})`);
    g.innerHTML = `<rect class="bg"/><text class="n" text-anchor="middle" y="-1.5">${pName.toUpperCase()}</text><text class="s" text-anchor="middle" y="10.5">${pSub}</text>`;
    document.getElementById('labels').append(g);
    await document.fonts?.ready;
    const w = Math.max(g.querySelector('.n').getComputedTextLength(), g.querySelector('.s').getComputedTextLength()) + 20;
    const r = g.querySelector('.bg');
    r.setAttribute('x', -w / 2); r.setAttribute('y', -14); r.setAttribute('width', w); r.setAttribute('height', 29); r.setAttribute('rx', 3);
  }

  if (debug) {
    let s = '';
    const quad = (x, y, w, d) => [A.iso(ox + x, oy + y), A.iso(ox + x + w, oy + y), A.iso(ox + x + w, oy + y + d), A.iso(ox + x, oy + y + d)];
    s += A.poly(quad(0, 0, W, D), 'none', ' stroke="#fff" stroke-dasharray="6 4" stroke-width="1.5"');
    for (const r of P.block || []) s += A.poly(quad(...r), 'rgba(220,40,30,.28)', ' stroke="#c0392b" stroke-width="1"');
    for (const r of P.walk || []) s += A.poly(quad(...r), 'rgba(40,200,90,.25)', ' stroke="#2e8b3e" stroke-width="1"');
    for (const r of P.water || []) s += A.poly(quad(...r), 'rgba(40,90,220,.25)', ' stroke="#1f5fa8" stroke-width="1"');
    if (P.door) s += A.poly(quad(P.door[0], P.door[1], 1, 1), 'rgba(255,215,0,.45)', ' stroke="#b8860b" stroke-width="1.5"');
    (P.spots || []).forEach((sp, i) => {
      const [x, y] = A.iso(ox + sp.x, oy + sp.y, sp.z || 0);
      s += `<circle cx="${x}" cy="${y}" r="4" fill="#1f5fa8" stroke="#fff"/><text x="${x + 6}" y="${y - 6}" font-size="11" fill="#fff" stroke="#000" stroke-width=".3">${i}</text>`;
      if (sp.loop) s += `<polyline points="${sp.loop.map(([lx, ly]) => A.iso(ox + lx, oy + ly).join(',')).join(' ')}" fill="none" stroke="#fff" stroke-dasharray="4 3" stroke-width="1.5"/>`;
    });
    if (P.sail) s += `<polygon points="${P.sail.map(([lx, ly]) => A.iso(ox + lx, oy + ly).join(',')).join(' ')}" fill="none" stroke="#fff" stroke-dasharray="6 4" stroke-width="1.5"/>`;
    if (P.sign) {
      const [x, y] = A.iso(ox + P.sign[0], oy + P.sign[1], P.sign[2]);
      s += `<path d="M${x - 6},${y} H${x + 6} M${x},${y - 6} V${y + 6}" stroke="#ff0" stroke-width="2"/>`;
    }
    document.getElementById('dbg').innerHTML = s;
  }

  const svg = document.getElementById('map');
  const bb = svg.getBBox();
  const m = 16;
  svg.setAttribute('viewBox', `${bb.x - m} ${bb.y - m} ${bb.width + 2 * m} ${bb.height + 2 * m}`);
  svg.setAttribute('width', String(Math.round((bb.width + 2 * m) * zoom)));
  svg.setAttribute('height', String(Math.round((bb.height + 2 * m) * zoom)));
  document.body.dataset.ready = '1';
})();
