'use strict';
// Podgląd budów: każdy rodzaj budowli na czterech etapach postępu, z dekoracją placu i drużyną na stanowiskach,
// obok gotowy warsztat do porównania i planowane działki (Structures.lot).
// Parametry adresu:
//   types=fort,stoa,lot   które wiersze (domyślnie wszystkie budowle i działki)
//   p=0.15,0.3,0.5,0.85,1 etapy budowy (kolumny; silnik rysuje od ok. 0.2 — DRAW_FLOOR w app.js)
//   s=4                   bok działki w polach (3..6) — rysunek skalowany o s/4 wokół środka, jak w silniku
//   place=treasury        warsztat do porównania w pierwszej kolumnie (place=0 — bez warsztatu; domyślnie różne)
//   zoom=0.9  idle  crane=left  bake=1 (wypiek jak w silniku: ziarno i światło na bitmapie;
//   budowy z ledwie śladem ziarna jak SITE_GRAIN w app.js, warsztaty i działki z pełnym — grain=0.2 nadpisuje budowy)
//   theme=naparstkowo     styl mapy (bez niego styl wybrany na mapie, a gdy żadnego — antyk); rysunki, budowy i miejsca wczytuje core/boot.js
(async () => {
  const THEME = await window.KISBoot.ready;
  const A = THEME.art;
  const FIG = THEME.figure;
  const q = new URLSearchParams(location.search);
  const zoom = Number(q.get('zoom') || 0.9);
  const busy = !q.has('idle');
  const levels = (q.get('p') || '0.15,0.3,0.5,0.85,1').split(',').map(Number);
  const size = Math.max(3, Math.min(6, Number(q.get('s') || 4)));
  const craneMode = q.get('crane') || 'right';
  const NS = 'http://www.w3.org/2000/svg';
  const S = THEME.structures;
  const ALL = ['fort', 'catapult', 'trireme', 'statue', 'theater', 'temple', 'stoa'];
  const types = (q.get('types') || [...ALL, 'lot'].join(',')).split(',').filter(Boolean);
  const colors = { fort: '#b3261e', catapult: '#1f5fa8', trireme: '#2e8b3e', statue: '#c9a227', theater: '#6b3fa0', temple: '#16807a', stoa: '#c2571a' };
  // Warsztaty do porównania: każdy wiersz inny (albo jeden wskazany w adresie).
  const PLACES = ['treasury', 'scribe', 'archive', 'forge', 'painter', 'palace', 'drill', 'camp'];
  const placeQ = q.get('place');
  const placeOf = (row) => (placeQ === '0' ? null : placeQ || PLACES[row % PLACES.length]);
  // Stanowiska budowy jak w silniku (lokalnie, przed skalowaniem); 0 = wódz przy stole planów.
  const SITE_SPOTS = [[5.2, 4.55], [4.7, 2.6], [2.6, 4.7], [4.7, 1.4], [1.4, 4.7], [4.55, 5.2]];
  document.getElementById('defs').innerHTML = A.DEFS + (A.NATURE_DEFS || '');
  const info = document.getElementById('info');
  info.textContent = `structures.js — s = ${size}, etapy ${levels.join(' / ')}${busy ? '' : ' (bezczynne)'}`;

  // Pole o boku 8 na każdą budowę; wiersze = rodzaje, kolumny = etapy (pierwsza kolumna: warsztat).
  const ground = [];
  const objs = [];
  const CELL = 9;
  const ROW = 30;
  const cellAt = (c, r) => [4 + c * CELL + (r * ROW) / 2, 4 - c * CELL + (r * ROW) / 2];
  // Podłoga podglądu w barwach stylu (THEME.look.preview; antyk: łąka i ubita ziemia działki).
  const PV = THEME.look.preview;
  if (PV.bg?.structures) document.body.style.background = PV.bg.structures;
  const meadow = (ox, oy, n, earth = null) => {
    for (let y = -1; y < n; y++) {
      for (let x = -1; x < n; x++) {
        const h = ((x * 73856093) ^ (y * 19349663)) & 3;
        const inLot = earth && x >= 0 && y >= 0 && x < earth && y < earth;
        const c = inLot ? PV.lot[h % PV.lot.length] : PV.grass[h % PV.grass.length];
        ground.push(A.poly([A.iso(ox + x, oy + y), A.iso(ox + x + 1, oy + y), A.iso(ox + x + 1, oy + y + 1), A.iso(ox + x, oy + y + 1)], c, ` stroke="${c}" stroke-width=".7"`));
      }
    }
  };
  const label = (gx, gy, h, text) => {
    const [lx, ly] = A.iso(gx, gy, h);
    objs.push({ d: 9999, s: `<text x="${lx.toFixed(1)}" y="${(ly - 10).toFixed(1)}" text-anchor="middle" font-size="13" fill="#fff" stroke="#000" stroke-width=".4">${text}</text>`, cls: '' });
  };
  const warrior = (gx, gy, face, color, hero) => {
    const [x, y] = A.iso(gx, gy);
    const k = hero ? FIG.scale.hero : FIG.scale.helper;
    return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${(face * k).toFixed(2)},${k})">${FIG.render({ color, hero, toolKey: 'scroll', boat: false })}</g>`;
  };
  const placeName = (key, P) => THEME.words.places?.[key]?.[0] || P.name;
  const structName = (type, st) => THEME.words.structures?.[type] || (st ? st.name : type);

  types.forEach((type, row) => {
    const place = placeOf(row);
    const P = place && THEME.places[place];
    if (P) {
      const [ox, oy] = cellAt(0, row);
      meadow(ox, oy, 8);
      for (const piece of P.draw(ox + 1, oy + 1, A) || []) {
        if (piece.ground) ground.push(piece.s);
        else objs.push({ d: piece.d, s: piece.s, cls: `loc loc-${place} active` });
      }
      label(ox + 4, oy + 4, 150, `${placeName(place, P)} (warsztat)`);
    }
    levels.forEach((p, li) => {
      const [ox, oy] = cellAt(li + 1, row);
      if (type === 'lot') {
        const s = [3, 4, 5, 6][li % 4];
        meadow(ox, oy, 8, s);
        // Jak w silniku (buildLots): działka jako napis SVG albo lista kawałków ({ d, s } / { ground, s }).
        const out = S.lot ? S.lot(ox, oy, s, A) : '';
        const pieces = typeof out === 'string' ? [{ d: ox + oy + s / 2, s: out }] : Array.isArray(out) ? out : [];
        for (const pc of pieces) {
          if (!pc || !pc.s) continue;
          if (pc.ground) ground.push(pc.s);
          else objs.push({ d: pc.d ?? ox + oy + s / 2, s: pc.s, cls: 'lot' });
        }
        label(ox + s / 2, oy + s / 2, 40, `działka ${s}×${s}`);
        return;
      }
      meadow(ox, oy, 8);
      const color = PV.useTeam ? THEME.team[ALL.indexOf(type) % THEME.team.length] : colors[type] || '#b3261e';
      const f = size / 4;
      const cx = ox + size / 2;
      const cy = oy + size / 2;
      const x0 = cx - 2;
      const y0 = cy - 2;
      const [px, py] = A.iso(cx, cy);
      const scaled = (svg) => (f === 1 ? svg : `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${f}) translate(${(-px).toFixed(1)} ${(-py).toFixed(1)})">${svg}</g>`);
      const id = `t${row}l${li}`;
      const st = S[type];
      const decor = S.decor ? S.decor(x0, y0, p, color, busy, A, { crane: craneMode, type }) : { back: '', front: '' };
      const body = st ? st.draw(x0, y0, p, color, id, A, { busy }) : typeof A.site === 'function' ? A.site(type, x0 + 0.5, y0 + 0.5, p, color, id) : '';
      const cls = `site ${busy ? 'busy' : 'idle'}`;
      // Jak w silniku: płaski tył dekoracji (ubita ziemia, wykop, cień żurawia) leży w warstwie gruntu
      // (nie idzie do wypieku), na nim cień z kształtu budowli.
      if (decor.back) ground.push(scaled(decor.back));
      if (st && Array.isArray(st.shadow)) {
        const grow = Math.min(1, p + 0.2);
        ground.push(st.shadow.map(([sx, sy, sw, sd, sh]) => A.shadowBox(cx + (sx - 2) * f, cy + (sy - 2) * f, sw * f, sd * f, sh * f * grow, 0.2)).join(''));
      }
      objs.push({ d: cx + cy, s: scaled(body), cls });
      // Jak w silniku: przednia dekoracja zaraz za budowlą, przed robotnikami.
      if (decor.front) objs.push({ d: cx + cy + 0.05, s: scaled(decor.front), cls });
      const table = [cx + 2.75 * f, cy + 2.75 * f];
      SITE_SPOTS.slice(0, 2 + li).forEach(([sx, sy], i) => {
        const gx = cx + (sx - 2) * f;
        const gy = cy + (sy - 2) * f;
        const t = i === 0 || i === 5 ? table : [cx, cy];
        const face = t[0] - t[1] >= gx - gy ? 1 : -1;
        objs.push({ d: gx + gy + 0.03, s: warrior(gx, gy, face, color, i === 0), cls: 'w act-site' });
      });
      label(cx, cy, ((st && st.height) || 110) * f, `${structName(type, st)} — ${Math.round(p * 100)}%`);
    });
  });
  document.getElementById('ground').innerHTML = ground.join('');
  const layer = document.getElementById('objects');
  for (const o of objs.sort((a, b) => a.d - b.d)) {
    const g = document.createElementNS(NS, 'g');
    if (o.cls) g.setAttribute('class', o.cls);
    g.innerHTML = o.s;
    layer.append(g);
  }
  const svg = document.getElementById('map');
  const bb = svg.getBBox();
  svg.setAttribute('viewBox', `${bb.x - 20} ${bb.y - 20} ${bb.width + 40} ${bb.height + 40}`);
  svg.setAttribute('width', String(Math.round((bb.width + 40) * zoom)));
  svg.setAttribute('height', String(Math.round((bb.height + 40) * zoom)));

  // Wypiek jak w silniku (app.js bakeGroup + postProcess): bitmapa z ziarnem materiału i światłem z prawej u góry.
  if (q.get('bake') === '1') {
    const ANIM = [...(A.ANIM || []), ...THEME.anim].map((c) => `.${c}`).join(','); // klasy animacji jak w silniku
    const noise = document.createElement('canvas');
    noise.width = noise.height = 128;
    const ng = noise.getContext('2d');
    const img = ng.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.floor(Math.random() * 255); img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    ng.putImageData(img, 0, 0);
    const shared = [...document.querySelectorAll('#objects linearGradient,#objects radialGradient,#objects pattern,#objects filter,#objects clipPath,#objects mask')].map((e) => e.outerHTML).join('');
    // Jak w silniku (bakeAll): wspólne definicje trafiają do <defs> strony, bo po wypieczeniu kawałka jego definicje
    // znikają z DOM, a animowane części innych kawałków (np. poświata w Pracowni, szkiełko latarenki) dalej ich używają.
    document.getElementById('defs').insertAdjacentHTML('beforeend', shared);
    const BK = THEME.look.bake; // ziarno i światło wypieku stylu (antyk: 0,2 / 0,05 / 0,3)
    const siteGrain = q.has('grain') ? Number(q.get('grain')) : BK.siteGrain;
    const post = (c, grainAlpha) => {
      const ctx = c.getContext('2d');
      const { width: w, height: h } = c;
      const m = document.createElement('canvas');
      m.width = w;
      m.height = h;
      const g = m.getContext('2d');
      g.drawImage(c, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = g.createPattern(noise, 'repeat');
      g.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = grainAlpha;
      if (grainAlpha > 0) ctx.drawImage(m, 0, 0);
      g.globalCompositeOperation = 'copy';
      g.drawImage(c, 0, 0);
      g.globalCompositeOperation = 'source-in';
      const lg = g.createLinearGradient(w, 0, 0, h);
      lg.addColorStop(0, '#fff');
      lg.addColorStop(1, '#000');
      g.fillStyle = lg;
      g.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'soft-light';
      ctx.globalAlpha = BK.light;
      ctx.drawImage(m, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    };
    for (const g of [...layer.children].filter((e) => /\b(site|loc|lot)\b/.test(e.getAttribute('class') || ''))) {
      const bb2 = g.getBBox();
      if (!bb2.width) continue;
      const x = Math.floor(bb2.x - 3);
      const y = Math.floor(bb2.y - 3);
      const w = Math.ceil(bb2.width + 6);
      const h = Math.ceil(bb2.height + 6);
      const tmp = document.createElementNS(NS, 'g');
      tmp.innerHTML = g.innerHTML;
      const anim = [...tmp.querySelectorAll(ANIM)];
      for (const e of anim) e.remove();
      const src = `<svg xmlns="${NS}" width="${w * 2}" height="${h * 2}" viewBox="${x} ${y} ${w} ${h}"><defs>${A.DEFS}${A.NATURE_DEFS || ''}${shared}</defs>${tmp.innerHTML}</svg>`;
      const url = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' }));
      const im = new Image();
      im.src = url;
      try { await im.decode(); } catch { continue; }
      const c = document.createElement('canvas');
      c.width = w * 2;
      c.height = h * 2;
      c.getContext('2d').drawImage(im, 0, 0);
      post(c, /\bsite\b/.test(g.getAttribute('class') || '') ? siteGrain : BK.grain);
      const original = g.innerHTML;
      g.innerHTML = `<image href="${c.toDataURL()}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>${anim.length ? `<g visibility="hidden">${original}</g>` : ''}`;
      if (anim.length) g.querySelectorAll(ANIM).forEach((e) => e.setAttribute('visibility', 'visible'));
    }
  }
  document.body.dataset.ready = '1';
})();
