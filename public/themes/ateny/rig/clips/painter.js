'use strict';
// Ateny, lalka: malarz w Pracowni waz. Zanurza pędzel w misce, wraca do wazy, prowadzi długie pociągnięcia nadgarstkiem
// i przedramieniem, a dalsza ręka trzyma i obraca naczynie; odsuwa się pół kroku, przechyla głowę, ocenia, wraca,
// poprawia detal krótkimi dotknięciami, na końcu obraca wazę czystą stroną.
// Waza stoi na mapie w jednostkach mapy (places/painter.js), a postać ma skalę k, więc punkty pracy liczymy w pikselach
// mapy i dzielimy przez k: bohater i pomocnik mają osobne klucze (selektor .hero / .peltast) i ten sam ruch.
(() => {
  if (!window.AtRig || typeof window.AtRig.clip !== 'function') return;

  const DUR = 12.4;
  const BRUSH = 7.4 + (window.AtRig.skeleton?.palm?.[1] ?? 2.1); // czubek pędzla od nadgarstka (cel IK), wzdłuż dłoni: chwyt i pędzel 7,4
  const INK = '#1e1712';

  // Pędzel w układzie dłoni: +y to przedłużenie dłoni; drewniany trzonek, oprawa i włosie umoczone w czarnym połysku.
  const BRUSH_SVG = '<path d="M0,-3.2 L0,5.5" stroke="#7a5230" stroke-width=".42" stroke-linecap="round"/>'
    + '<path d="M0,-3.2 L0,5.5" stroke="#b58a58" stroke-width=".14" stroke-linecap="round" transform="translate(.09,0)"/>'
    + '<path d="M-.27,5.4 L.27,5.4 L.21,6 L-.21,6 Z" fill="#8a7040"/>'
    + `<path d="M-.22,6 C-.32,6.5 -.2,7 0,7.4 C.2,7 .32,6.5 .22,6 Z" fill="${INK}"/>`;

  // Niski stołek z miską czarnego połysku (w jednostkach postaci, stopa stołka w 0,0, wierzch na wysokości 11,4).
  const BOWL_TOP = 11.4;
  const BOWL_SVG = '<defs><linearGradient id="at-rp-stool" x1="0" x2="1"><stop offset="0" stop-color="#4a2e16"/><stop offset=".6" stop-color="#8b5a2b"/><stop offset="1" stop-color="#6b4421"/></linearGradient>'
    + '<linearGradient id="at-rp-bowl" x1="0" x2="1"><stop offset="0" stop-color="#6a3a1c"/><stop offset=".55" stop-color="#c4703a"/><stop offset=".85" stop-color="#d98c54"/><stop offset="1" stop-color="#8a5028"/></linearGradient></defs>'
    + '<ellipse cx="-.6" cy=".4" rx="5.6" ry="1.5" fill="rgba(30,20,12,.28)"/>'
    + '<path d="M-3.6,-10.6 L-4.2,0 M3.6,-10.6 L4.2,0" stroke="#5e3d1f" stroke-width=".85" stroke-linecap="round"/>'
    + '<path d="M-.6,-10.6 L-.8,.5" stroke="#4a2e16" stroke-width=".8" stroke-linecap="round"/>'
    + '<path d="M-3.9,-5 L3.9,-5" stroke="#4a2e16" stroke-width=".5"/>'
    + '<rect x="-5" y="-11.4" width="10" height="1.3" rx=".45" fill="url(#at-rp-stool)" stroke="#3e2812" stroke-width=".18"/>'
    + '<ellipse cx="0" cy="-11.4" rx="5" ry="1" fill="#a06a36"/>'
    + '<path d="M-2.9,-13.5 C-2.7,-11.9 -1.3,-11.4 0,-11.4 C1.3,-11.4 2.7,-11.9 2.9,-13.5 Z" fill="url(#at-rp-bowl)" stroke="#5a3018" stroke-width=".16"/>'
    + '<ellipse cx="0" cy="-13.5" rx="2.9" ry=".72" fill="#8a5028" stroke="#5a3018" stroke-width=".14"/>'
    + `<ellipse cx="0" cy="-13.45" rx="2.45" ry=".52" fill="${INK}"/>`
    + '<ellipse cx=".8" cy="-13.55" rx=".8" ry=".14" fill="rgba(255,240,215,.32)"/>';

  const rad = (d) => (d * Math.PI) / 180;
  const r2 = (v) => Math.round(v * 100) / 100;
  const standAt = (k) => (k > 1.3 ? 2.5 : 4.3); // o ile stopy stoją przed punktem stanowiska: pomocnik ma krótszy zasięg w pikselach mapy

  function keysFor(k) {
    const sx = standAt(k);
    const u = (px) => r2(px / k);
    // Dłoń tak, żeby czubek pędzla trafił w punkt mapy (px w przód, h w górę) przy kącie dłoni a.
    const tip = (px, h, a) => {
      const hx = px / k - -Math.sin(rad(a)) * BRUSH;
      const hy = -h / k - Math.cos(rad(a)) * BRUSH;
      return { handN: [r2(hx), r2(hy)], handNa: a };
    };
    // Dalsza dłoń oparta o naczynie, w pikselach mapy; 2,4 px bliżej ciała, bo pełny wyprost i tak nie sięgał punktu.
    const hold = (px, h, a = -66) => ({ handF: [u(px - 2.4), u(-h)], handFa: a });
    const dip = [sx + 7.4, -(BOWL_TOP + 0.7)]; // lustro farby w misce: BOWL_TOP + 2 minus 1,1 obniżenia stołka i 0,2 zanurzenia
    const dipKey = (dx, dy, a) => {
      const hx = dip[0] + dx - -Math.sin(rad(a)) * BRUSH;
      const hy = dip[1] + dy - Math.cos(rad(a)) * BRUSH;
      return { handN: [r2(hx), r2(hy)], handNa: a };
    };

    const footN = [sx + 1.6, 0];
    const footF = [sx - 3.2, 0];
    const hip = (dx = 0, dy = 0) => [r2(sx + 0.4 + dx), r2(-19.5 + dy)];
    const A = -102; // zwykły kąt dłoni przy wazie: pędzel w przód i lekko w górę
    const dA = k > 1.3 ? 0 : -10;
    // Pomocnik: w skłonie nad miską dalsza dłoń na wazie była wygięta o 74°, więc w skłonie obraca się bliżej linii
    // przedramienia (FDIP); po kroku w tył trzyma pędzel bardziej poziomo (BACK), bo do pozy przy wazie dłoń szła o 95° naraz.
    const FDIP = k > 1.3 ? -66 : -84;
    const BACK = k > 1.3 ? -118 : -102;

    return [
      // gotów przy wazie, patrzy na miejsce pracy
      { t: 0, hip: hip(), lean: 9, head: 8, ...tip(21.5, 34, A), ...hold(19, 30), footN, footF, ease: 'inout' },
      // miska: skłon z bioder, ręka w dół, głowa za pędzlem
      { t: 0.5, hip: hip(-0.1, 0.1), lean: 12, head: 12, ...tip(19.6, 30.4, -92), ease: 'inout' },
      { t: 1.15, hip: hip(-0.9, 1.7), lean: 25, head: 12, ...dipKey(0, -1.6, -40), handFa: FDIP, ease: 'inout' },
      { t: 1.42, ...dipKey(-0.5, 0.15, -32), ease: 'inout' }, // zanurza
      { t: 1.68, ...dipKey(0.6, 0.15, -38), ease: 'inout' }, // miesza w misce
      { t: 1.92, ...dipKey(-0.2, 0.1, -32), ease: 'inout' },
      { t: 2.16, ...dipKey(1.7, -0.5, -52), ease: 'inout' }, // ociera nadmiar o brzeg
      { t: 2.8, hip: hip(), lean: 11, head: 9, ...tip(20.6, 37, -112), handFa: -66, ease: 'inout' }, // prostuje się, celuje w górę brzuśca
      // pierwsze długie pociągnięcie: bark prawie stoi, pracuje nadgarstek i przedramię
      { t: 3.05, ...tip(21.2, 35.4, -106), show: ['s1a'], ease: 'inout' },
      { t: 3.55, hip: hip(0.05, 0.05), ...tip(22, 31.4, -94), head: 7, show: ['s1b'], ease: 'linear' },
      { t: 3.95, ...tip(22.6, 27.6, -80), head: 5, ease: 'inout' },
      { t: 4.2, ...tip(21.4, 28.4, -86), ...hold(18.6, 29.4), ease: 'inout' }, // odrywa pędzel
      // dalsza ręka przekręca naczynie
      { t: 4.5, ...tip(20.4, 32, -100), ...hold(20.4, 30.6), ease: 'inout' },
      { t: 4.8, ...tip(20.4, 36.4, -112), ...hold(18.4, 30.2), ease: 'inout' },
      // drugie pociągnięcie, w przeciwną stronę po krzywiźnie
      { t: 5.0, ...tip(23.4, 35.6, -108), head: 8, show: ['s2a'], ease: 'inout' },
      { t: 5.5, ...tip(23.2, 31.6, -96), head: 7, show: ['s2b'], ease: 'linear' },
      { t: 5.9, ...tip(23.8, 27.8, -82), head: 5, ease: 'inout' },
      { t: 6.15, ...tip(22, 28.8, -92), ease: 'inout' }, // odrywa
      // pół kroku w tył: ciężar na tylną nogę, bliższa stopa z uniesioną piętą cofa się, ręka z pędzlem opada
      { t: 6.6, hip: hip(-1.5, 0.15), lean: 2, head: 3, handN: [sx + 3.2, -22.6], handNa: -116, handF: [sx + 6, -22], handFa: -40, ease: 'inout' },
      { t: 6.9, hip: hip(-1.9, -0.25), lean: 0, footN: [sx + 0.2, -1.1], footNa: 22, handF: [sx - 0.4, -18.6], handFa: 0, ease: 'inout' },
      // pędzel uniesiony skosem, dłoń najwyżej 50° od linii przedramienia (przy -140° nadgarstek był wygięty o 70°)
      { t: 7.2, hip: hip(-2.5, 0.2), lean: -3, head: -2, footN: [sx - 1.4, 0], footNa: 0, handN: [sx + 2, -21.4], handNa: BACK, ease: 'inout' },
      // ocenia: przechyla głowę na jedną i drugą stronę, ręka z pędzlem nieruchomo
      { t: 7.65, head: -8, ease: 'inout' },
      { t: 8.3, head: 6, lean: -2, ease: 'inout' },
      { t: 8.7, head: 5, ease: 'inout' },
      // wraca
      { t: 9.0, hip: hip(-1.4, 0), lean: 3, footN: [sx + 0.2, -1.1], footNa: 22, ease: 'inout' },
      { t: 9.3, hip: hip(-0.1, 0.1), lean: 8, head: 8, footN, footNa: 0, ...tip(21, 33.4, -100), ...hold(19, 30), ease: 'inout' },
      // poprawia detal: krótkie dotknięcia samym nadgarstkiem. Pędzel lekko w dół (−80°…−88°), więc nadgarstek siedzi
      // wyżej i bliżej barku, a dotknięcie to mały obrót dłoni: przy −90°…−102° ręka była prawie prosta, a dłoń wygięta
      // o 60-80°, i łokieć migał przy każdym dotknięciu. Pomocnik stoi bliżej i ma krótsze cele, więc u niego te same
      // kąty wyginały dłoń w drugą stronę: dA podnosi jego pędzel o 10°.
      { t: 9.65, hip: hip(), lean: 12, head: 11, ...tip(24.3, 33.5, -86 + dA), ease: 'inout' },
      { t: 9.82, ...tip(24.9, 33.2, -82 + dA), show: ['d1'], ease: 'out' },
      { t: 10.02, ...tip(24.3, 32.3, -86 + dA), ease: 'inout' },
      { t: 10.2, ...tip(24.9, 32, -82 + dA), show: ['d2'], ease: 'out' },
      { t: 10.4, ...tip(24.1, 30.9, -86 + dA), ease: 'inout' },
      { t: 10.58, ...tip(24.7, 30.6, -80 + dA), show: ['d3'], ease: 'out' },
      { t: 10.82, ...tip(22.6, 31.6, -90 + dA), head: 8, lean: 10, ease: 'inout' },
      // obraca wazę czystą stroną: ślady farby odchodzą za łuk naczynia
      { t: 11.2, ...hold(21, 30.8), ease: 'inout' },
      { t: 11.75, ...hold(17.8, 30), hide: ['s1a', 's1b', 's2a', 's2b', 'd1', 'd2', 'd3'], ease: 'inout' },
      { t: DUR, hip: hip(), lean: 9, head: 8, ...tip(21.5, 34, A), ...hold(19, 30), footN, footF, ease: 'inout' },
    ];
  }

  function propsFor(k) {
    const sx = standAt(k);
    const u = (px) => r2(px / k);
    // Ślad pędzla: krzywa po brzuścu naczynia, w jednostkach postaci, na warstwie za postacią, a przed stojakiem.
    const line = (pts, w = 0.5) => {
      const p = pts.map(([x, h]) => [u(x), u(-h)]);
      return `<path d="M${p[0][0]},${p[0][1]} Q${p[1][0]},${p[1][1]} ${p[2][0]},${p[2][1]}" fill="none" stroke="${INK}" stroke-width="${r2(w / k * 1.2)}" stroke-linecap="round"/>`;
    };
    const dot = (x, h) => `<ellipse cx="${u(x)}" cy="${u(-h)}" rx="${r2(0.55 / k)}" ry="${r2(0.8 / k)}" fill="${INK}"/>`;
    const onVase = (svg) => ({ at: [0, 0], z: 'propsB', svg });
    return {
      brush: { slot: 'toolN', svg: BRUSH_SVG },
      bowl: { at: [r2(sx + 7.4), 1.1], z: 'propsF', svg: BOWL_SVG },
      s1a: onVase(line([[21.2, 35.4], [21.8, 33.4], [22, 31.4]])),
      s1b: onVase(line([[22, 31.4], [22.5, 29.5], [22.6, 27.6]])),
      s2a: onVase(line([[23.4, 35.6], [23.1, 33.6], [23.2, 31.6]])),
      s2b: onVase(line([[23.2, 31.6], [23.4, 29.7], [23.8, 27.8]])),
      d1: onVase(dot(24.9, 33.2)),
      d2: onVase(dot(24.9, 32)),
      d3: onVase(dot(24.7, 30.6)),
    };
  }

  const clip = (name, k, selector) => window.AtRig.clip(name, { act: 'painter', dur: DUR, selector, props: propsFor(k), keys: keysFor(k) });
  clip('painter', 1.45, '.w.hero.act-painter .rig');
  clip('painter-helper', 1.1, '.w.peltast.act-painter .rig');
})();
