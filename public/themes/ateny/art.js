'use strict';
// Ateny: postacie. Sesja to architekt (chiton i himation w kolorze drużyny, semejon z sową na plecach), subagent to
// rzemieślnik (eksomis w kolorze drużyny, proporczyk). Obaj w kanonie 7 głów na szkielecie sk7 (.ai/postacie/SPEC.md):
// oś biodra w y −11 pod rąbkiem, bark (1,2; −24,4), dłoń (0; 11,2) jako część narzędzia. Klęk i sen to osobne
// rysunki przełączane przez display (reguły w themes/ateny/figure.css). Kim są, co noszą i co trzymają:
// .ai/ateny/BIBLIA.md §3. Ta sama funkcja rysuje ubrane posągi (paleta marble albo bronze). Gradienty mają
// przedrostek at-w- (raz w A.DEFS). Łódź przy rejsie i wiosło daje ships.js (A.boatBack, A.boatFront, A.atOar);
// znak ateński, flagi i pomnik — monument.js. Czego ten plik nie podmienia, zostaje z Antyku.
(() => {
  const A = window.Art;
  if (!A || !window.KISThemes) return;
  const shade = A.shade;
  const f = (v) => Math.round(v * 100) / 100;
  const team6 = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c.toLowerCase() : '#b3261e');
  const lum = (hex) => { const v = parseInt(hex.slice(1), 16); return (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255; };
  // Tusz znaku na tle drużyny (zapas, gdy monument.js nie dał A.atInk): ciemny na jasnym kolorze.
  const ink = (c) => (typeof A.atInk === 'function' ? A.atInk(c) : lum(c) > 0.62 ? '#4a2c14' : '#f3e5c4');

  // ---------- geometria ----------
  // Gładka kończyna wzdłuż łamanej pts o szerokościach ws: krzywe Catmulla-Roma i zaokrąglone końce, jedna ścieżka
  // (kopia tube() z posągu Antyku; własna, żeby postacie Aten nie zależały od zmian w antyk/art.js).
  function tube(pts, ws) {
    const L = [];
    const R = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l;
      const ny = (b[0] - a[0]) / l;
      L.push([p[0] + (nx * ws[i]) / 2, p[1] + (ny * ws[i]) / 2]);
      R.push([p[0] - (nx * ws[i]) / 2, p[1] - (ny * ws[i]) / 2]);
    });
    const q = (p) => `${f(p[0])},${f(p[1])}`;
    const curve = (s) => {
      let d = '';
      for (let i = 0; i < s.length - 1; i++) {
        const p0 = s[Math.max(0, i - 1)];
        const p1 = s[i];
        const p2 = s[i + 1];
        const p3 = s[Math.min(s.length - 1, i + 2)];
        d += ` C${q([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${q([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${q(p2)}`;
      }
      return d;
    };
    const cap = (p, o, w, b) => {
      const l = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1;
      return ` Q${q([p[0] + ((p[0] - o[0]) / l) * w * 0.8, p[1] + ((p[1] - o[1]) / l) * w * 0.8])} ${q(b)}`;
    };
    const n = pts.length - 1;
    return `M${q(L[0])}${curve(L)}${cap(pts[n], pts[n - 1], ws[n], R[n])}${curve(R.slice().reverse())}${cap(pts[0], pts[1], ws[0], L[0])} Z`;
  }

  // Ścieżka z poleceniami bezwzględnymi (M L Q C Z) przesunięta i przeskalowana: znak w polu −10…10 kładziemy na płat
  // bez dodatkowej grupy z transform.
  const place = (d, s, dx, dy) => d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (m, x, y) => `${f(+x * s + dx)},${f(+y * s + dy)}`);
  // Okrąg jako ścieżka (otwory na źrenice w wycięciach sowy daje reguła evenodd).
  const circ = (cx, cy, r) => {
    const k = r * 0.5523;
    return `M${f(cx + r)},${f(cy)} C${f(cx + r)},${f(cy + k)} ${f(cx + k)},${f(cy + r)} ${f(cx)},${f(cy + r)} C${f(cx - k)},${f(cy + r)} ${f(cx - r)},${f(cy + k)} ${f(cx - r)},${f(cy)} C${f(cx - r)},${f(cy - k)} ${f(cx - k)},${f(cy - r)} ${f(cx)},${f(cy - r)} C${f(cx + k)},${f(cy - r)} ${f(cx + r)},${f(cy - k)} ${f(cx + r)},${f(cy)} Z`;
  };
  // Sowa ateńska (BIBLIA §8.6) w dwóch ścieżkach: tusz (tułów, głowa, nogi) i wycięcia w kolorze tła (oczy
  // z otworem na źrenicę, dziób, skrzydło, pióra na piersi; reguła evenodd). Bez gałązki — to znak na semejonie.
  const OWL_INK = 'M-1.9,-2.2 C-3.9,-1.2 -4.6,1.6 -4,3.9 L-6.4,6.9 L-2.7,6.1 C-1.4,6.9 0.9,7.1 2.3,6.3 C3.9,5.3 4.5,2.7 3.9,0.4 C3.5,-1.2 2.7,-2.2 1.7,-2.6 Z'
    + ' M-2.1,-4.3 C-2.1,-6.5 -0.6,-7.4 1,-7.4 C2.6,-7.4 4.1,-6.5 4.1,-4.3 C4.1,-2.6 2.8,-1.4 1,-1.4 C-0.8,-1.4 -2.1,-2.6 -2.1,-4.3 Z'
    + ' M0,6.5 L0.8,6.5 L0.8,7.9 L0,7.9 Z M1.5,6.3 L2.3,6.3 L2.3,7.7 L1.5,7.7 Z';
  const OWL_CUT = `${circ(-0.25, -4.5, 1.2)} ${circ(-0.1, -4.5, 0.5)} ${circ(2.25, -4.5, 1.2)} ${circ(2.4, -4.5, 0.5)}`
    + ' M0.55,-3.3 L1.45,-3.3 L1,-2.3 Z M-3.22,-0.2 C-2.82,2.05 -2.22,4 -0.86,5.62 L-0.34,5.18 C-1.58,3.8 -2.18,1.95 -2.58,-0.2 Z'
    + ' M0.9,0.3 Q1.6,0.98 2.3,0.3 Q1.6,0.66 0.9,0.3 Z M0.6,2 Q1.3,2.68 2,2 Q1.3,2.36 0.6,2 Z M1.3,3.7 Q1.9,4.26 2.5,3.7 Q1.9,4.02 1.3,3.7 Z';

  // Ziarno z seed: te same cechy dla tego samego agenta przy każdym rysunku (mulberry32).
  function rng(seed) {
    let s = (seed >>> 0) ^ 0x9e3779b9;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, list) => list[Math.min(list.length - 1, Math.floor(r * list.length))];
  const wpick = (r, list) => {
    let acc = 0;
    for (const [w, v] of list) {
      acc += w;
      if (r < acc) return v;
    }
    return list[list.length - 1][1];
  };

  // ---------- barwy (BIBLIA §1.3, §3.8) ----------
  const SKIN = ['#c58f62', '#b67c52', '#d39f72', '#a8714a', '#9a6643'];
  // Drużyny, których szata zlewa się z częścią odcieni skóry (BIBLIA §3.8).
  const SKIN_FOR = { '#8b4513': [0, 1, 2], '#d2691e': [2, 0], '#c9a227': [3, 4] };
  const HAIR = ['#2a1d14', '#3b2a1d', '#4a3424', '#5a3a22'];
  const GREY = '#6f655a';
  const CHITON = ['#ece4d2', '#e3d6b6', '#d9d4c8', '#4c1940', '#1c2e4a'];
  const LEATHER = '#6b4a2e';
  const LEATHER_D = '#3f2a18';

  function traits(seed, hero, team, vendor = 'claude') {
    const r = rng(seed * 31 + (hero ? 17 : 5));
    const skins = SKIN_FOR[team] || [0, 1, 2, 3, 4];
    const t = {
      skin: pick(r(), skins),
      hair: pick(r(), HAIR),
      build: r() < 0.5 ? 0.95 : 1.05,
      vendor,
    };
    if (vendor === 'codex') {
      t.vendor = 'codex';
      t.skin = 3;
      t.hair = '#120b06';
      t.beard = 'point';
      t.hat = 'cowl';
      t.straw = false;
      t.chiton = 3; // Fenicka purpura tyryjska
      t.shoe = 'krepis';
      t.build = 1.05;
      return t;
    }
    if (vendor === 'antigravity') {
      t.vendor = 'antigravity';
      t.skin = 1;
      t.hair = '#ffd54f'; // Złociste gwiezdne włosy Dioskura
      t.beard = 'none';
      t.hat = 'dioskuros_halo';
      t.straw = false;
      t.chiton = 4; // Kosmiczny błękit / indygo
      t.shoe = 'bare';
      t.build = 0.95;
      t.floating = true;
      return t;
    }
    if (vendor === 'gemini') {
      t.vendor = 'gemini';
      t.skin = 1;
      t.hair = '#c084fc'; // Gwiezdne fioletowe włosy
      t.beard = 'none';
      t.hat = 'gemini_halo';
      t.straw = false;
      t.chiton = 4;
      t.shoe = 'bare';
      t.build = 0.95;
      t.floating = true;
      return t;
    }
    if (String(vendor).includes('grok') || String(vendor).includes('grog')) {
      t.vendor = 'grok';
      t.skin = 0;
      t.hair = '#18181b';
      t.beard = 'none';
      t.hat = 'cyber_visor';
      t.straw = false;
      t.chiton = 4;
      t.shoe = 'krepis';
      t.build = 1.05;
      return t;
    }
    if (String(vendor).includes('deepseek')) {
      t.vendor = 'deepseek';
      t.skin = 1;
      t.hair = '#0369a1';
      t.beard = 'none';
      t.hat = 'deepseek_beret';
      t.straw = false;
      t.chiton = 4;
      t.shoe = 'krepis';
      t.build = 1.0;
      return t;
    }
    if (String(vendor).includes('mistral')) {
      t.vendor = 'mistral';
      t.skin = 2;
      t.hair = '#2a1d14';
      t.beard = 'point';
      t.hat = 'mistral_plume';
      t.straw = false;
      t.chiton = 3;
      t.shoe = 'krepis';
      t.build = 1.0;
      return t;
    }
    if (String(vendor).includes('llama') || String(vendor).includes('meta')) {
      t.vendor = 'llama';
      t.skin = 1;
      t.hair = '#312e81';
      t.beard = 'none';
      t.hat = 'llama_hat';
      t.straw = false;
      t.chiton = 3;
      t.shoe = 'krepis';
      t.build = 1.0;
      return t;
    }
    if (String(vendor).includes('qwen')) {
      t.vendor = 'qwen';
      t.skin = 0;
      t.hair = '#0f172a';
      t.beard = 'none';
      t.hat = 'qwen_crown';
      t.straw = false;
      t.chiton = 4;
      t.shoe = 'krepis';
      t.build = 0.95;
      return t;
    }
    if (hero) {
      if (r() < 0.25) t.hair = GREY;
      t.beard = pick(r(), ['round', 'point', 'square']);
      t.hat = wpick(r(), [[0.5, 'band'], [0.25, 'petasos'], [0.15, 'wreath'], [0.1, 'bare']]);
      t.straw = r() < 0.5;
      t.chiton = r() < 0.2 ? -1 : pick(r(), [0, 1, 2]);
      t.shoe = r() < 0.6 ? 'sandal' : 'krepis';
    } else {
      t.beard = r() < 0.7 ? 'short' : 'none';
      t.hat = wpick(r(), [[0.45, 'pilos'], [0.35, 'bare'], [0.2, 'band']]);
      t.chiton = -1;
      t.shoe = r() < 0.6 ? 'sandal' : 'bare';
    }
    return t;
  }

  // Wypełnienia części. Żywa postać: klasy z gradientami (zmienne CSS w figure.css przełączają bliźniaki -m dla
  // postaci odbitych), skóra i chiton w odcieniu z klasy at-k*/at-c* na .fig. Posąg: płaskie tony materiału.
  const STATUE = {
    marble: { skin: '#ebe5d8', skinL: '#b9ae99', cloth: '#e3dccc', clothL: '#a99f8c', fold: '#c6bba6', hair: '#dad1bf', hairL: '#a99f8c', lea: '#d5ccb9', dark: '#b5ab97', ink: '#9d927e' },
    bronze: { skin: 'url(#at-w-bz)', skinL: '#3a2716', cloth: 'url(#at-w-bz)', clothL: '#3a2716', fold: '#4a3320', hair: '#5a3f22', hairL: '#2e1f10', lea: '#5e4326', dark: '#3a2716', ink: '#2e1f10' },
  };
  function paints(palette, team, t) {
    const S = STATUE[palette];
    if (S) {
      return {
        statue: true,
        sk: ` fill="${S.skin}" stroke="${S.skinL}" stroke-width=".3"`,
        ch: ` fill="${S.cloth}" stroke="${S.clothL}" stroke-width=".3"`,
        tm: ` fill="${S.cloth}" stroke="${S.clothL}" stroke-width=".32"`,
        fd: '',
        foldC: S.fold,
        bandC: S.fold,
        hr: ` fill="${S.hair}" stroke="${S.hairL}" stroke-width=".25"`,
        hro: '',
        lea: ` fill="${S.lea}"`,
        eye: S.ink,
        felt: ` fill="${S.cloth}" stroke="${S.clothL}" stroke-width=".3"`,
        lt: '',
        wool: S.cloth,
        green: S.fold,
        green2: S.cloth,
        weight: S.fold,
        cord: S.dark,
      };
    }
    const sk = SKIN[t.skin];
    const ch = t.chiton >= 0 ? CHITON[t.chiton] : sk;
    const hat = t.hat === 'cowl' ? '#3d1637' : t.hat === 'pilos' ? '#8a6e4b' : t.straw ? '#c9a86a' : '#7a6650';
    return {
      statue: false,
      sk: ` class="ask" fill="${sk}" stroke="${shade(sk, -0.48)}" stroke-width=".34"`,
      ch: t.chiton >= 0 ? ` class="ach" fill="${ch}" stroke="${shade(ch, -0.42)}" stroke-width=".32"` : ` class="ask" fill="${sk}" stroke="${shade(sk, -0.48)}" stroke-width=".34"`,
      tm: ` fill="${team}" stroke="${shade(team, -0.45)}" stroke-width=".38"`,
      fd: ' class="afd" fill="url(#at-w-fd)"',
      foldC: shade(team, -0.38),
      bandC: shade(team, -0.48),
      hr: ` fill="${t.hair}" stroke="${shade(t.hair, -0.35)}" stroke-width=".22"`,
      hro: ' class="ahr" fill="url(#at-w-hr)"',
      lea: ` fill="${LEATHER}" stroke="${LEATHER_D}" stroke-width=".22"`,
      eye: '#24160c',
      felt: ` fill="${hat}" stroke="${shade(hat, -0.42)}" stroke-width=".3"`,
      lt: ' class="ahr" fill="url(#at-w-hr)"',
      wool: '#e2d6b8',
      green: '#56713f',
      green2: '#7f985a',
      weight: '#7a6a50',
      cord: '#5a3f24',
    };
  }

  // ---------- części ----------
  const line = (d, c, w, op = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  // Szerokość budowy (szczupła / krępa, tors ±5%): współrzędne x części tułowia i szat w napisie ścieżki.
  const W = (b, d) => (typeof d === 'number' ? d * b : b === 1 ? d : d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (m, x, y) => `${f(+x * b)},${y}`));

  // Noga w układzie biodra (oś w 0,0, podeszwa w y 11): kolano y 2,7, łydka, kostka y 9,9, stopa 4,3 długości.
  // Architekt: widać tylko łydkę spod himationu, więc noga zaczyna się tuż nad rąbkiem (przy skrajnym kroku ±24° jej
  // góra zostaje pod szatą); dalsza noga o ton ciemniejsza. Rzemieślnik: udo widać od rąbka eksomidy.
  const FOOT_GROUND = 'M-1.1,9.6 Q-1.4,10.6 -0.9,11.0 L3.3,11.0 Q3.8,10.8 3.5,10.3 Q2.6,9.8 1.3,9.5 L0.8,9.2 Q-0.1,9.2 -1.1,9.6 Z';
  const FOOT_POINTED = 'M-0.8,9.4 Q-1.1,10.2 -0.6,11.0 L1.8,12.2 Q2.4,12.3 2.5,11.7 Q2.1,10.6 1.4,9.8 L0.7,9.3 Q0.0,9.1 -0.8,9.4 Z';

  const LEG_HERO = `${tube([[0.42, 5.4], [0.55, 7.0], [0.45, 8.3], [0.25, 9.3], [0.12, 9.9]], [2.5, 2.5, 2.1, 1.62, 1.35])} ${FOOT_GROUND}`;
  const LEG_HELPER = `${tube([[0, -0.6], [0.15, 2.7], [0.55, 5.1], [0.28, 8.3], [0.12, 9.9]], [3.05, 2.3, 2.55, 1.65, 1.32])} ${FOOT_GROUND}`;

  // Gładkie, dopracowane anatomicznie spodnie i wysokie buty dla agentów (bez koślawych załamań):
  const LEG_PANTS = `${tube([[0, -1.0], [0.12, 2.5], [0.38, 5.0], [0.26, 7.8], [0.12, 9.6]], [3.0, 2.45, 2.55, 2.05, 1.65])} ${FOOT_GROUND}`;
  const LEG_BOOT_OVERLAY = `${tube([[0.38, 5.0], [0.28, 7.6], [0.12, 9.6]], [2.65, 2.15, 1.75])} ${FOOT_GROUND}`;

  // Płynne, dynamiczne nogi w stanie nieważkości (zero-G lewitacja ze stopami zgiętymi w locie):
  const FLOAT_LEG_R = `${tube([[0.2, -1.0], [0.4, 2.5], [0.65, 5.2], [0.55, 8.0], [0.45, 9.5]], [2.8, 2.3, 2.3, 1.85, 1.45])} ${FOOT_POINTED}`;
  const FLOAT_LEG_L = `${tube([[-0.2, -1.0], [-0.7, 2.4], [-0.5, 4.8], [-0.1, 7.0], [0.1, 8.8]], [2.8, 2.4, 2.2, 1.8, 1.4])} ${FOOT_POINTED}`;

  // Sandał: podeszwa, pięta, dwa rzemienie na podbiciu, pętla przy palcach; krepida: do tego siatka rzemieni do kostki.
  const SANDAL = 'M-1.2,10.82 L3.42,10.82 Q3.55,11.02 3.3,11.12 L-1.05,11.12 Q-1.3,11.02 -1.2,10.82 Z'
    + ' M-1.12,10.0 L-0.72,9.62 L-0.42,10.66 L-0.85,10.82 Z M0.55,9.42 L1.0,9.38 L1.4,10.82 L0.95,10.82 Z'
    + ' M1.55,9.78 L2.0,9.92 L2.35,10.82 L1.9,10.82 Z M2.6,10.2 L3.0,10.36 L2.95,10.82 L2.6,10.82 Z';
  const KREPIS = `${SANDAL} M-0.75,8.6 L1.05,8.75 L1.0,9.15 L-0.8,9.0 Z M-0.6,9.0 L0.6,9.85 L0.35,10.15 L-0.75,9.35 Z M1.15,9.1 L-0.1,9.95 L-0.35,9.65 L0.9,8.85 Z`;

  function leg(x, cls, hero, P, t) {
    const far = cls === 'l';
    const isClaude = !t.vendor || t.vendor === 'claude';
    if (isClaude && hero) {
      const skin = far && !P.statue ? ` fill="${shade(SKIN[t.skin], -0.16)}" stroke="${shade(SKIN[t.skin], -0.5)}" stroke-width=".34"` : P.sk;
      const shoe = t.shoe === 'bare' ? '' : `<path d="${t.shoe === 'krepis' ? KREPIS : SANDAL}"${P.lea}/>`;
      return `<g transform="translate(${x},-11)"><g class="leg ${cls}"><path d="${LEG_HERO}"${skin}/>${shoe}</g></g>`;
    }
    if (isClaude && !hero) {
      const skin = far && !P.statue ? ` fill="${shade(SKIN[t.skin], -0.16)}" stroke="${shade(SKIN[t.skin], -0.5)}" stroke-width=".34"` : P.sk;
      const shoe = t.shoe === 'bare' ? '' : `<path d="${t.shoe === 'krepis' ? KREPIS : SANDAL}"${P.lea}/>`;
      return `<g transform="translate(${x},-11)"><g class="leg ${cls}"><path d="${LEG_HELPER}"${skin}/>${shoe}</g></g>`;
    }

    const vNorm = String(t.vendor || '').toLowerCase();
    const isFloating = vNorm === 'antigravity' || vNorm === 'gemini';

    if (isFloating) {
      const suitC = vNorm === 'gemini' ? (far ? '#1e1b4b' : '#2e1065') : (far ? '#09182d' : '#0f294d');
      const trimC = vNorm === 'gemini' ? '#c084fc' : '#38bdf8';
      const legD = far ? FLOAT_LEG_L : FLOAT_LEG_R;
      const trimY = far ? 'M-1.4,6.2 H1.6' : 'M-1.0,7.0 H2.2';
      return `<g transform="translate(${x},-11)"><g class="leg ${cls}">`
        + `<path d="${legD}" fill="${suitC}" stroke="#000" stroke-width=".35"/>`
        + `<path d="${trimY}" stroke="${trimC}" stroke-width=".6"/>`
        + `</g></g>`;
    }

    // Dla wszystkich innych agentów chodzących po ziemi:
    let pantsC = far ? '#22302b' : '#30423c';
    let bootC = '#141c19';
    let trimC = '#10a37f';

    if (vNorm === 'grok' || vNorm === 'grog') {
      pantsC = far ? '#18181b' : '#27272a';
      bootC = '#09090b';
      trimC = '#71717a';
    } else if (vNorm === 'deepseek') {
      pantsC = far ? '#0c2340' : '#133560';
      bootC = '#071628';
      trimC = '#38bdf8';
    } else if (vNorm === 'mistral') {
      pantsC = far ? '#1e1e2e' : '#2a2a3e';
      bootC = '#141420';
      trimC = '#f97316';
    } else if (vNorm === 'llama' || vNorm === 'meta') {
      pantsC = far ? '#1e1b4b' : '#2e1065';
      bootC = '#170f2f';
      trimC = '#a855f7';
    } else if (vNorm === 'qwen') {
      pantsC = far ? '#063024' : '#064e3b';
      bootC = '#04241b';
      trimC = '#34d399';
    } else if (vNorm === 'codex') {
      pantsC = far ? '#1c2826' : '#283834';
      bootC = '#131b19';
      trimC = '#10a37f';
    }

    return `<g transform="translate(${x},-11)"><g class="leg ${cls}">`
      + `<path d="${LEG_PANTS}" fill="${pantsC}" stroke="#000" stroke-width=".34"/>`
      + `<path d="${LEG_BOOT_OVERLAY}" fill="${bootC}" stroke="#000" stroke-width=".36"/>`
      + `<path d="M-1.8,5.0 H2.4" stroke="${trimC}" stroke-width=".6" stroke-linecap="round"/>`
      + (!far ? `<circle cx="0.3" cy="5.0" r="0.6" fill="#fef08a"/>` : '')
      + `</g></g>`;
  }

  // Klęk przed Buleuterionem (act-palace): .fig opada o 8,5, więc ziemia jest w y −8,5. Dalsza noga: udo prawie
  // pionowo do kolana na ziemi, goleń do tyłu po ziemi, palce wbite w ziemię; bliższa: udo poziomo, goleń pionowo,
  // stopa płasko. Architekt: himation leży na kolanie i spływa na posadzkę (nic poniżej −8,5).
  function kneel(hero, P, t) {
    const g = -8.5;
    const far = `${tube([[-1.5, -15.6], [-1.7, -12.6], [-2.0, -9.75], [-4.7, -9.72], [-7.3, -9.6]], [3.3, 3.0, 2.35, 2.25, 1.45])}`
      + ` M-7.0,-10.35 Q-8.5,-10.7 -9.3,-9.7 L-9.55,${g} L-7.4,${g} Q-6.9,-9.5 -7.0,-10.35 Z`;
    const near = `${tube([[1.6, -15.7], [4.8, -15.45], [7.75, -15.0], [8.3, -12.6], [8.15, -9.75]], [3.4, 3.1, 2.5, 2.45, 1.4])}`
      + ` M7.0,-9.42 Q7.35,-10.32 8.75,-10.12 Q10.55,-9.75 11.3,-8.95 L11.25,${g} L7.0,${g} Z`;
    let s = `<path d="${far}" fill="${shade(SKIN[t.skin], -0.16)}" stroke="${shade(SKIN[t.skin], -0.5)}" stroke-width=".34"/><path d="${near}"${P.sk}/>`;
    if (t.shoe !== 'bare') {
      s += `<path d="M-9.7,-8.82 L-7.3,-8.82 L-7.3,${g} L-9.75,${g} Z M-8.6,-10.2 L-8.2,-10.4 L-7.6,-9.1 L-8.0,-8.9 Z M7.0,-8.82 L11.3,-8.82 L11.32,${g} L6.95,${g} Z M8.4,-10.15 L8.85,-10.1 L9.25,-8.82 L8.8,-8.82 Z M9.6,-9.85 L10.0,-9.7 L10.35,-8.82 L9.9,-8.82 Z"${P.lea}/>`;
    }
    if (hero) {
      // Himation na udzie bliższej nogi, z kolana fałdami na posadzkę; dalsze kolano pod tkaniną.
      const d = 'M-4.4,-12.4 C-4.75,-11.2 -4.9,-10.0 -4.45,-9.12 Q-3.9,-8.52 -2.8,-8.52 L3.3,-8.52 Q4.55,-8.6 5.3,-10.1 C5.95,-11.5 6.85,-12.25 8.42,-12.3 Q9.18,-13.35 8.98,-14.7 C8.4,-16.0 6.4,-16.3 4.2,-16.4 Z';
      s += `<path d="${d}"${P.tm}/>` + (P.fd ? `<path d="${d}"${P.fd}/>` : '')
        + line('M-3.4,-11.6 Q-3.6,-10.2 -3.1,-8.9 M-1.0,-11.0 Q-1.0,-9.8 -0.6,-8.8 M1.6,-11.0 Q1.8,-9.8 2.4,-8.9 M5.0,-15.6 C6.1,-14.6 7.4,-13.7 8.6,-13.4 M-4.3,-9.05 Q0.3,-9.15 4.7,-9.25', P.foldC, 0.34, 0.75);
    }
    return `<g class="kneel">${s}</g>`;
  }

  // Semejon na plecach architekta: drzewce z poprzeczką, prostokątny płat w kolorze drużyny z obwódką i frędzlami,
  // na fladze czytelna, wyrazista litera vendora (C dla Claude, A dla Antigravity, G dla Gemini, X dla Codex, 𝕏 dla Grok),
  // oraz opcjonalny dyskretny badge wersji modelu na dole flagi.
  function standard(hero, team, vendor = 'claude', model = '') {
    const dk = shade(team, -0.42);
    if (!hero) {
      const c = 'M0,0 L12,3.6 L0,7.6 Z';
      return `<g class="std"><path d="M-3,-13 V-44" stroke="#5a3b1c" stroke-width="1.15" stroke-linecap="round" fill="none"/><g transform="translate(-3,-44)"><g class="cloth"><path d="${c}" fill="${team}" stroke="${dk}" stroke-width=".5"/><path d="${c}" class="afd" fill="url(#at-w-fd)"/></g></g></g>`;
    }
    const k = ink(team);

    let vLetter = 'C';
    let vCol = '#fff';
    let vBg = 'rgba(25,12,6,.65)';
    let vBrd = 'rgba(251,191,36,.9)';
    let finial = '<circle cx="-3.6" cy="-55.0" r="1.4" fill="#c99a45" stroke="#7a5420" stroke-width=".3"/>';

    const vNorm = String(vendor || 'claude').toLowerCase();
    if (vNorm === 'antigravity') {
      vLetter = 'A';
      vCol = '#38bdf8';
      vBg = 'rgba(15,23,42,.85)';
      vBrd = 'rgba(56,189,248,.95)';
      finial = `<path d="M-3.6,-58.0 L-2.7,-55.8 L-0.5,-55.0 L-2.7,-54.2 L-3.6,-52.0 L-4.5,-54.2 L-6.7,-55.0 L-4.5,-55.8 Z" fill="#ffd54f" stroke="#b28900" stroke-width=".3"/>`;
    } else if (vNorm === 'gemini') {
      vLetter = 'G';
      vCol = '#c084fc';
      vBg = 'rgba(30,27,75,.85)';
      vBrd = 'rgba(168,85,247,.95)';
      finial = `<path d="M-3.6,-58.5 L-2.6,-55.5 L0,-54.5 L-2.6,-53.5 L-3.6,-50.5 L-4.6,-53.5 L-7.2,-54.5 L-4.6,-55.5 Z" fill="#38bdf8" stroke="#0284c7" stroke-width=".3"/>`;
    } else if (vNorm === 'codex') {
      vLetter = 'X';
      vCol = '#34d399';
      vBg = 'rgba(6,43,31,.85)';
      vBrd = 'rgba(52,211,153,.95)';
      finial = `<circle cx="-3.6" cy="-55.2" r="2.1" fill="none" stroke="#c99a45" stroke-width=".7"/><circle cx="-3.6" cy="-55.2" r="0.9" fill="#10a37f"/>`;
    } else if (vNorm.includes('grok') || vNorm.includes('grog')) {
      vLetter = '𝕏';
      vCol = '#ffffff';
      vBg = 'rgba(10,10,10,.85)';
      vBrd = 'rgba(255,255,255,.95)';
      finial = `<polygon points="-3.6,-57.8 -1.5,-54.2 -5.7,-54.2" fill="#e4e4e7"/>`;
    } else if (vNorm === 'deepseek') {
      vLetter = 'D';
      vCol = '#38bdf8';
      vBg = 'rgba(2,44,79,.88)';
      vBrd = 'rgba(56,189,248,.95)';
      finial = `<circle cx="-3.6" cy="-55.0" r="1.8" fill="#0284c7" stroke="#38bdf8" stroke-width=".5"/><path d="M-3.6,-57.5 L-3.6,-52.5 M-6.1,-55.0 L-1.1,-55.0" stroke="#bae6fd" stroke-width=".4"/>`;
    } else if (vNorm === 'mistral') {
      vLetter = 'M';
      vCol = '#fdba74';
      vBg = 'rgba(30,20,50,.88)';
      vBrd = 'rgba(249,115,22,.95)';
      finial = `<path d="M-3.6,-58.5 Q-1.5,-56.0 -3.6,-53.5 Q-5.7,-56.0 -3.6,-58.5 Z" fill="#f97316" stroke="#fdba74" stroke-width=".3"/>`;
    } else if (vNorm.includes('llama') || vNorm.includes('meta')) {
      vLetter = 'L';
      vCol = '#c084fc';
      vBg = 'rgba(30,27,75,.88)';
      vBrd = 'rgba(168,85,247,.95)';
      finial = `<polygon points="-3.6,-58.0 -1.8,-54.5 -5.4,-54.5" fill="#a855f7"/>`;
    } else if (vNorm.includes('qwen')) {
      vLetter = 'Q';
      vCol = '#34d399';
      vBg = 'rgba(6,35,25,.88)';
      vBrd = 'rgba(52,211,153,.95)';
      finial = `<circle cx="-3.6" cy="-55.0" r="1.8" fill="#059669" stroke="#fbbf24" stroke-width=".5"/>`;
    }

    const flagW = 16.5;
    const flagH = 15.0;
    const flagD = `M${-flagW/2},0 H${flagW/2} V${flagH} H${-flagW/2} Z`;

    let modelBadge = '';
    if (model) {
      const cleanM = String(model).replace(/^(claude|gemini|codex|grok|deepseek|mistral)-?/i, '').slice(0, 6);
      if (cleanM) {
        modelBadge = `<g class="flag-ver" transform="translate(0, 13.2)">`
          + `<rect x="-5.2" y="-2.2" width="10.4" height="3.6" rx="1.5" fill="rgba(10,10,15,0.88)" stroke="${vBrd}" stroke-width=".45"/>`
          + `<text x="0" y="0.45" text-anchor="middle" font-family="'Inter', sans-serif" font-weight="900" font-size="2.7" fill="#fff">${cleanM}</text>`
          + `</g>`;
      }
    }

    const emblem = `<g class="flag-emblem">`
      + `<circle cx="0" cy="6.8" r="5.6" fill="${vBg}" stroke="${vBrd}" stroke-width=".75"/>`
      + `<text x="0" y="10.4" text-anchor="middle" font-family="'Cinzel', 'Inter', monospace, sans-serif" font-weight="900" font-size="10.5" fill="${vCol}" stroke="#000" stroke-width=".7" paint-order="stroke fill">${vLetter}</text>`
      + modelBadge
      + `</g>`;

    let fr = '';
    for (let i = 0; i < 7; i++) fr += ` M${f(-7.2 + i * 2.4)},15.0 L${f(-7.3 + i * 2.4)},16.8`;

    return '<g class="std"><path d="M-3.6,-13 V-54.0 M-12.0,-52.6 H4.5" stroke="#5a3b1c" stroke-width="1.3" stroke-linecap="round" fill="none"/>'
      + `<g transform="translate(-3.6,-52.6)"><g class="cloth"><path d="${flagD}" fill="${team}" stroke="${dk}" stroke-width=".55"/>`
      + `<path d="${flagD}" class="afd" fill="url(#at-w-fd)"/>`
      + `<path d="M-7.5,0.7 H7.5 V14.3 H-7.5 Z${fr}" fill="none" stroke="${k}" stroke-width=".4" opacity=".65"/>`
      + emblem
      + `</g></g>${finial}</g>`;
  }

  // Głowa: czaszka z profilem greckim (czoło przechodzi w nos bez wcięcia), ucho, włosy i broda jedną masą,
  // oko-migdał z łukiem brwi. .hm-on: otwarte oko i nakrycie; .hm-off: zamknięte oko (sen); .helmoff: zdjęte nakrycie
  // przy głowie leżącego (przeciwobrót do obrotu −84° w act-camp). Opaska i wieniec zostają na głowie śpiącego.
  const FACE = 'M1,-30.45 C2.1,-30.45 2.9,-30 3.05,-29.25 L3.75,-27.75 Q3.7,-27.4 3.28,-27.42 Q3.2,-27.16 3.24,-26.98 Q3.12,-26.83 3.0,-26.79 Q3.15,-26.63 3.11,-26.43 Q3.18,-26.2 3.04,-26.0 Q2.8,-25.72 2.15,-25.72 Q1,-25.7 0.25,-26.35 C-0.7,-27 -1.15,-27.6 -1.15,-28.4 C-1.15,-29.7 -0.1,-30.45 1,-30.45 Z';
  const EAR = 'M0.42,-28.72 Q-0.42,-28.98 -0.38,-28.1 Q-0.32,-27.32 0.42,-27.58 Q0.12,-28.14 0.42,-28.72 Z';
  const HAIR_TOP = 'M2.2,-30.12 Q2.25,-30.92 1.55,-31.02 Q1.05,-31.36 0.5,-31.06 Q-0.1,-31.26 -0.55,-30.86 Q-1.18,-30.86 -1.36,-30.24 Q-1.88,-29.94 -1.76,-29.32 Q-2.06,-28.7 -1.74,-28.18 Q-1.94,-27.48 -1.52,-27.06 Q-1.42,-26.46 -0.9,-26.36 L-0.58,-26.92 Q-0.28,-27.5 -0.12,-28.24 Q0.02,-29.2 0.62,-29.5 Q1.42,-29.62 2.2,-30.12 Z';
  const BEARD = {
    round: 'M0.42,-27.62 Q1.3,-27.92 2.02,-27.66 Q2.72,-27.5 3.32,-27.3 Q3.48,-27.04 3.36,-26.78 Q3.52,-26.28 3.32,-25.78 Q3.02,-24.98 2.2,-24.84 Q1,-24.9 0.38,-25.62 Q0.04,-26.52 0.42,-27.62 Z',
    point: 'M0.42,-27.62 Q1.3,-27.92 2.02,-27.66 Q2.72,-27.5 3.32,-27.3 Q3.48,-27.04 3.36,-26.78 Q3.5,-26.1 3.25,-25.5 Q3.1,-24.75 2.85,-24.35 Q2.1,-24.55 1.2,-24.95 Q0.42,-25.4 0.3,-26.1 Q0.18,-26.9 0.42,-27.62 Z',
    square: 'M0.42,-27.62 Q1.3,-27.92 2.02,-27.66 Q2.72,-27.5 3.32,-27.3 Q3.48,-27.04 3.36,-26.78 Q3.5,-26.1 3.38,-25.3 L3.2,-25.06 L1.25,-25.0 Q0.45,-25.35 0.32,-26.0 Q0.2,-26.85 0.42,-27.62 Z',
    short: 'M0.45,-27.55 Q1.3,-27.7 2.05,-27.5 Q2.75,-27.42 3.3,-27.28 Q3.44,-27.05 3.32,-26.82 Q3.42,-26.3 3.18,-25.9 Q2.9,-25.42 2.15,-25.38 Q1.05,-25.42 0.4,-25.95 Q0.12,-26.7 0.45,-27.55 Z',
  };
  const EYE = 'M1.94,-28.76 Q2.26,-29.0 2.62,-28.74 Q2.3,-28.6 1.94,-28.76 Z M1.78,-29.2 Q2.32,-29.58 2.92,-29.22 Q2.34,-29.36 1.78,-29.2 Z';
  const EYE_SHUT = 'M1.94,-28.72 Q2.28,-28.5 2.64,-28.7 Q2.28,-28.58 1.94,-28.72 Z M1.78,-29.18 Q2.32,-29.5 2.92,-29.2 Q2.34,-29.32 1.78,-29.18 Z';
  const HAT = {
    // Petasos: szerokie, płaskie rondo (ok. 2,2 szerokości głowy) i niska, okrągła główka; sznurek pod brodą.
    petasos: {
      d: 'M-3.92,-30.12 Q0.9,-31.08 5.82,-30.5 Q6.02,-30.2 5.62,-30.06 Q0.92,-30.42 -3.66,-29.66 Q-4.1,-29.82 -3.92,-30.12 Z M-1.32,-30.6 C-1.32,-31.92 -0.1,-32.42 1.0,-32.42 C2.1,-32.42 3.28,-31.9 3.2,-30.66 Q1,-31.08 -1.32,-30.6 Z',
      band: 'M-1.3,-30.6 Q1,-31.08 3.2,-30.66 L3.18,-31.06 Q1,-31.46 -1.31,-31.0 Z',
      cord: 'M0.86,-30.3 Q0.92,-28.6 1.42,-27.66',
    },
    // Pilos: sztywny stożek z filcu, czubek prosto w górę.
    pilos: {
      d: 'M-1.62,-29.18 Q-1.36,-31.3 0.36,-33.56 Q0.58,-33.88 0.8,-33.56 Q2.36,-31.38 2.66,-29.86 Q0.5,-29.92 -1.62,-29.18 Z',
      band: 'M-1.66,-29.2 Q0.5,-29.98 2.7,-29.86 L2.66,-29.42 Q0.5,-29.52 -1.6,-28.8 Z',
    },
    // Głęboki kaptur fenickiego mędrca / burnus dla Codexa
    cowl: {
      d: 'M-4.2,-23.5 C-4.8,-28.5 -3.2,-34.5 0.5,-35.8 C3.5,-34.2 4.6,-30.8 3.8,-27.2 C3.2,-27.0 2.2,-28.0 1.4,-29.0 C0.2,-30.0 -1.8,-29.5 -2.8,-26.5 C-3.2,-25.0 -3.4,-23.8 -4.2,-23.5 Z',
      band: 'M-4.2,-23.5 Q-1.0,-24.8 3.8,-27.2 L3.5,-26.4 Q-1.0,-24.0 -4.0,-22.8 Z',
    },
    // Aureola gwiezdna Dioskura dla Antigravity
    dioskuros_halo: {
      d: '',
      band: '',
      halo: true,
    },
    // Aureola kosmiczna dla Gemini
    gemini_halo: {
      d: '',
      band: '',
      geminiHalo: true,
    },
    // Wizjer cybernetyczny dla Groka
    cyber_visor: {
      d: '',
      band: '',
      visor: true,
    },
    deepseek_beret: {
      d: 'M-3.0,-30.2 Q1.0,-33.5 4.5,-29.8 L3.5,-28.5 Q0.5,-30.5 -2.5,-28.5 Z',
      band: 'M-2.0,-30.0 Q-4.5,-34.5 -2.5,-37.0 Q-1.5,-33.5 -1.0,-30.0',
      feather: '#38bdf8',
      fill: '#0369a1',
      stroke: '#0284c7',
    },
    mistral_plume: {
      d: 'M-4.0,-29.5 Q1.0,-34.0 5.5,-29.2 L4.2,-28.0 Q0.5,-30.5 -3.2,-28.0 Z',
      band: 'M-1.5,-30.5 Q-5.0,-36.0 -3.0,-39.0 Q-1.0,-35.0 -0.5,-30.5',
      feather: '#f97316',
      fill: '#1e3a8a',
      stroke: '#1e40af',
    },
    llama_hat: {
      d: 'M-4.5,-29.5 Q1.0,-34.5 5.5,-29.5 L4.5,-28.5 Q0.5,-30.0 -3.5,-28.5 Z',
      band: 'M-1.5,-30.5 Q-4.0,-34.5 -2.0,-37.0 Q-0.5,-33.5 0.0,-30.5',
      feather: '#c084fc',
      fill: '#3730a3',
      stroke: '#4338ca',
    },
    qwen_crown: {
      d: 'M-2.5,-30.5 L-2.0,-34.0 L-0.5,-31.5 L1.0,-34.5 L2.5,-31.5 L3.0,-34.0 L3.5,-30.5 Z',
      band: 'M-2.5,-30.5 H3.5',
      feather: '#fde047',
      fill: '#047857',
      stroke: '#d97706',
    },
  };
  const BAND = 'M2.46,-29.96 Q0.9,-30.3 -1.56,-29.22 L-1.62,-28.66 Q0.9,-29.72 2.52,-29.42 Z M-1.5,-29.02 Q-2.42,-28.52 -2.52,-27.36 L-2.16,-27.32 Q-2.02,-28.3 -1.38,-28.68 Z';
  const WREATH = [
    'M2.42,-30.18 Q2.0,-30.88 1.4,-30.62 Q1.86,-30.2 2.42,-30.18 Z M1.3,-30.82 Q0.82,-31.42 0.22,-31.12 Q0.72,-30.76 1.3,-30.82 Z M0.12,-31.02 Q-0.46,-31.48 -1.0,-31.04 Q-0.4,-30.78 0.12,-31.02 Z M-0.9,-30.72 Q-1.56,-31.02 -1.92,-30.42 Q-1.28,-30.34 -0.9,-30.72 Z M-1.62,-30.08 Q-2.32,-30.08 -2.42,-29.4 Q-1.8,-29.56 -1.62,-30.08 Z',
    'M1.92,-30.44 Q1.84,-31.08 1.22,-31.2 Q1.32,-30.66 1.92,-30.44 Z M0.62,-30.92 Q0.42,-31.6 -0.22,-31.56 Q0.02,-31.02 0.62,-30.92 Z M-0.42,-30.82 Q-0.74,-31.46 -1.4,-31.3 Q-1.0,-30.82 -0.42,-30.82 Z M-1.32,-30.46 Q-1.8,-30.96 -2.36,-30.68 Q-1.92,-30.28 -1.32,-30.46 Z',
  ];
  function head(hero, P, t, face = true) {
    let s = `<path d="${FACE}"${P.sk}/>`;
    const beard = t.beard !== 'none' ? ` ${BEARD[t.beard]}` : '';
    s += `<path d="${HAIR_TOP}${beard}"${P.hr}/>`;
    if (P.hro) s += `<path d="${HAIR_TOP}${beard}"${P.hro}/>`;
    s += `<path d="${EAR}"${P.sk}/>`;
    if (face && !P.statue) {
      // Kreski brody i usta w zaroście (u młodego bez brody: same usta) i kreska małżowiny ucha (BIBLIA §3.10).
      const ear = ' M0.12,-28.52 Q-0.2,-28.42 -0.17,-28.1 Q-0.13,-27.84 0.1,-27.8';
      s += line((t.beard !== 'none' ? 'M2.72,-26.84 L3.14,-26.86 M1.4,-26.7 Q1.62,-26.0 1.45,-25.35' : 'M2.62,-26.74 Q2.82,-26.8 2.96,-26.78') + ear, shade(t.hair, t.hair === GREY ? -0.3 : -0.42), 0.22, 0.8);
    }
    const always = t.hat === 'band' ? `<path d="${BAND}" fill="${P.wool}" stroke="${P.statue ? STATUE.marble.clothL : '#8f7f5c'}" stroke-width=".22"/>`
      : t.hat === 'wreath' ? `<path d="${WREATH[0]}" fill="${P.green}"/><path d="${WREATH[1]}" fill="${P.green2}"/>` : '';
    s += always;
    const H = HAT[t.hat];
    const hatC = t.hat === 'cowl' ? '#3d1637' : t.hat === 'pilos' ? '#8a6e4b' : t.straw ? '#c9a86a' : '#7a6650';
    let hat = '';
    if (H && H.d) {
      if (H.feather) {
        hat = `<path d="${H.d}" fill="${H.fill}" stroke="${H.stroke}" stroke-width=".35"/>`
          + `<path d="${H.band}" fill="${H.feather}" stroke="${shade(H.feather, -0.2)}" stroke-width=".25"/>`;
      } else {
        hat = `<path d="${H.d}"${P.felt}/>${P.lt ? `<path d="${H.d}"${P.lt}/>` : ''}<path d="${H.band}" fill="${P.statue ? STATUE.marble.fold : shade(hatC, -0.32)}"/>${H.cord && !P.statue ? line(H.cord, '#4a3424', 0.18, 0.9) : ''}`;
      }
    }
    if (P.statue) return `<g class="head">${s}${hat}</g>`;
    let star = '';
    if (H?.halo) {
      star = '<g class="agy-halo"><circle cx="0.6" cy="-38.5" r="5.5" fill="#38bdf8" opacity=".35"/><path d="M0.6,-44 L1.8,-39.8 L6,-38.5 L1.8,-37.2 L0.6,-33 L-0.6,-37.2 L-4.8,-38.5 L-0.6,-39.8 Z" fill="#ffd54f" stroke="#eab308" stroke-width=".35"/><circle cx="0.6" cy="-38.5" r="1.4" fill="#ffffff"/></g>';
    } else if (H?.geminiHalo) {
      star = '<g class="agy-halo"><circle cx="0.6" cy="-38.5" r="5.5" fill="#c084fc" opacity=".35"/><path d="M0.6,-44 L1.8,-39.8 L6,-38.5 L1.8,-37.2 L0.6,-33 L-0.6,-37.2 L-4.8,-38.5 L-0.6,-39.8 Z" fill="#a855f7" stroke="#38bdf8" stroke-width=".35"/><circle cx="0.6" cy="-38.5" r="1.4" fill="#ffffff"/></g>';
    } else if (H?.star) {
      star = '<path d="M0.58,-36.2 L0.85,-35.1 L1.95,-35.1 L1.05,-34.4 L1.35,-33.3 L0.58,-33.9 L-0.19,-33.3 L0.11,-34.4 L-0.79,-35.1 L0.31,-35.1 Z" fill="#ffd54f" stroke="#b28900" stroke-width=".2"/>';
    }
    const ocular = t.vendor === 'codex' && face ? '<circle cx="2.5" cy="-28.6" r="0.95" fill="#10a37f" stroke="#6ee7b7" stroke-width=".3"/>'
      : (t.vendor === 'grok' || H?.visor) && face ? '<path d="M0.5,-29.5 H3.6 V-27.8 H0.5 Z" fill="#09090b" stroke="#e4e4e7" stroke-width=".4"/><line x1="0.8" y1="-28.6" x2="3.3" y2="-28.6" stroke="#22d3ee" stroke-width=".6"/>'
      : '';
    s += `<g class="hm-on">${face ? `<path d="${EYE}" fill="${P.eye}"/>${ocular}` : ''}${hat}${star}</g>`;
    s += `<g class="hm-off"><path d="${EYE_SHUT}" fill="${P.eye}"/></g>`;
    if (H && H.d) {
      // Zdjęte nakrycie leży na ziemi przy głowie śpiącego (grupa ma przeciwobrót do pozy leżenia).
      const off = t.hat === 'pilos'
        ? `<path d="M-4.2,-0.35 Q-1.9,-2.5 0.2,-4.15 Q1.15,-2.1 0.2,0.02 Q-1.9,-0.05 -4.2,-0.35 Z"${P.felt}/><path d="M0.2,-4.15 Q1.15,-2.1 0.2,0.02 Q-0.45,-2.1 0.2,-4.15 Z" fill="${shade('#8a6e4b', -0.45)}"/>`
        : `<path d="M-4.6,0.1 Q0,-1.0 4.6,0.1 Q4.8,0.55 4.3,0.72 Q0,1.4 -4.3,0.72 Q-4.8,0.55 -4.6,0.1 Z M-2.1,-0.12 C-2.1,-1.6 -0.9,-2.1 0,-2.1 C1,-2.1 2.1,-1.6 2.1,-0.12 Q0,0.32 -2.1,-0.12 Z"${P.felt}/>`;
      s += `<g class="helmoff" transform="translate(-6.6,-27.6) rotate(84)">${off}</g>`;
    }
    return `<g class="head">${s}</g>`;
  }

  // Ramię w układzie barku (oś w 0,0, zwisa w +y): bark z mięśniem naramiennym, łokieć z lekkim zgięciem w przód,
  // nadgarstek; dłoń jest w narzędziu. Narzędzie leży pod ramieniem (trzonek i drzewce chowają się za przedramieniem).
  // Rękaw chitonu nie obraca się z ramieniem (SLEEVE niżej). Grupa at-arm pozwala dołożyć stały kąt do animacji
  // silnika (klęk).
  const ARM = tube([[0, -0.4], [-0.15, 1.2], [-0.28, 2.9], [-0.42, 5.6], [-0.06, 8.3], [0.15, 10.2]], [2.55, 2.8, 2.4, 1.96, 1.8, 1.42]);
  function arm(P, t, toolSvg) {
    const vNorm = String(t.vendor || 'claude').toLowerCase();
    let sleeveC = null;
    let armTrim = '';
    if (vNorm === 'codex') { sleeveC = '#3d2617'; armTrim = line('M-0.6,5.2 H1.6', '#d97706', 0.6); }
    else if (vNorm === 'antigravity') { sleeveC = '#09182d'; armTrim = line('M-0.6,5.2 H1.6', '#38bdf8', 0.6); }
    else if (vNorm === 'gemini') { sleeveC = '#1e1b4b'; armTrim = line('M-0.6,5.2 H1.6', '#c084fc', 0.6); }
    else if (vNorm === 'grok' || vNorm === 'grog') { sleeveC = '#18181b'; armTrim = line('M-0.6,5.2 H1.6', '#71717a', 0.6); }
    else if (vNorm === 'deepseek') { sleeveC = '#071e3d'; armTrim = line('M-0.6,5.2 H1.6', '#38bdf8', 0.6); }
    else if (vNorm === 'mistral') { sleeveC = '#1e3a8a'; armTrim = line('M-0.6,5.2 H1.6', '#f97316', 0.6); }
    else if (vNorm === 'llama' || vNorm === 'meta') { sleeveC = '#3730a3'; armTrim = line('M-0.6,5.2 H1.6', '#c084fc', 0.6); }
    else if (vNorm === 'qwen') { sleeveC = '#047857'; armTrim = line('M-0.6,5.2 H1.6', '#fbbf24', 0.6); }

    let armHtml = `<path d="${ARM}"${P.sk}/>`;
    if (sleeveC && !P.statue) {
      const sleevePath = tube([[0, -0.4], [-0.15, 1.2], [-0.28, 2.9], [-0.42, 5.2]], [2.7, 2.9, 2.5, 2.1]);
      armHtml = `<path d="${ARM}"${P.sk}/><path d="${sleevePath}" fill="${sleeveC}" stroke="#000" stroke-width=".32"/>${armTrim}`;
    } else if (t.chiton < 0 && !P.statue) {
      armHtml += line('M-1.1,2.4 Q-0.1,3.1 1.05,2.35', shade(SKIN[t.skin], -0.42), 0.22, 0.65);
    }
    return `<g transform="translate(1.2,-24.4)"><g class="at-arm"><g class="arm"><g class="tool">${toolSvg}</g>${armHtml}</g></g></g>`;
  }
  // Rękaw chitonu leży nieruchomo na barku, nad ramieniem: przy ramieniu uniesionym (klęk z gałązką, młot w górze,
  // noszenie amfory, wskazywanie) tkanina zostaje na barku, a ramię wychodzi spod niej, więc jasny len nie kładzie się
  // na brodzie ani na karku. Zakrywa staw barku przy każdym kącie. Obrys tylko z przodu, u dołu i z tyłu (u góry rękaw
  // przechodzi w chiton na piersi), trzy drobne plisy i tkany pas w ciemnej ochrze przy brzegu (BIBLIA §3.4).
  const SLEEVE = 'M-0.42,-25.2 Q1.15,-25.95 2.6,-25.0 Q3.0,-24.1 2.95,-23.15 Q2.92,-22.5 2.72,-22.02 Q1.55,-21.36 0.3,-21.6'
    + ' Q-0.3,-21.72 -0.6,-22.05 Q-0.78,-23.2 -0.66,-24.2 Q-0.6,-24.8 -0.42,-25.2 Z';
  // obrys (przód, rąbek, tył) i trzy miękkie plisy od barku
  const SLEEVE_LN = 'M2.6,-25.0 Q3.0,-24.1 2.95,-23.15 Q2.92,-22.5 2.72,-22.02 Q1.55,-21.36 0.3,-21.6 Q-0.3,-21.72 -0.6,-22.05 Q-0.78,-23.2 -0.66,-24.2'
    + ' M0.5,-24.98 Q0.38,-23.3 0.1,-21.92 M1.46,-25.16 Q1.5,-23.4 1.34,-21.62 M2.36,-24.82 Q2.56,-23.5 2.4,-22.2';
  const SLEEVE_BAND = 'M-0.5,-22.42 Q-0.2,-22.1 0.32,-22.0 Q1.55,-21.76 2.62,-22.4';
  const sleeve = (t) => `<path d="${SLEEVE}" class="ach" fill="${CHITON[t.chiton]}"/>`
    + line(SLEEVE_LN, shade(CHITON[t.chiton], -0.38), 0.26, 0.6)
    + line(SLEEVE_BAND, '#8a6a3a', 0.32, 0.85);

  // Tułów pod szatami (pierś, plecy z łopatką, talia, biodro) w ¾ widoku z profilu: chiton architekta albo naga skóra.
  // Dół ucięty ukośnie nad dolną krawędzią górnej części himationu, żeby w klęku (bez dolnego pasa) nie wystawał.
  const TORSO = 'M-1.0,-25.45 C-2.1,-25.35 -2.85,-24.6 -2.95,-23.4 C-3.12,-21.6 -2.72,-19.6 -2.52,-18.2 C-2.62,-16.8 -3.1,-15.8 -3.28,-14.9 L3.58,-12.9 L3.52,-14.6 C3.42,-16.0 3.12,-17.4 3.22,-18.6 C3.52,-20.0 4.12,-21.0 4.17,-22.4 C4.12,-23.6 3.32,-24.62 2.22,-25.02 Q0.6,-25.62 -1.0,-25.45 Z';
  // Goły bark nad stawem ramienia (bez chitonu i u posągów), bez obrysu: zakrywa szew ramienia przy obrocie.
  const CAP = 'M0.0,-25.1 Q1.2,-25.68 2.36,-24.92 Q2.58,-24.32 2.2,-23.82 L0.26,-23.82 Q-0.2,-24.42 0.0,-25.1 Z';

  // ---------- architekt: chiton i himation ----------
  // Himation idzie z dalszego (lewego) barku przez plecy, pod prawą pachą i ukośnie przez pierś z powrotem na lewy bark
  // (zawój); prawe ramię i bark zostają wolne (rękaw chitonu). Górna część nie ma obrysu na dolnej krawędzi, więc
  // przechodzi w dolny pas bez szwu; dolny pas (at-hem) znika w klęku, a himation leży wtedy na kolanie w .kneel.
  // Dalsza dłoń wychodzi z fałd przy talii.
  const HIM_UP = 'M-0.4,-25.85 C-2.1,-26.0 -3.4,-25.1 -3.65,-23.5 C-3.95,-21.2 -3.55,-18.6 -3.75,-16.0 L-3.92,-14.2 C-1.6,-13.2 1.8,-12.2 4.72,-11.6 L4.55,-13.6 C4.3,-15.2 4.0,-16.6 4.05,-17.6 C4.1,-18.6 4.2,-19.4 4.35,-20.0 L4.55,-20.7 C3.1,-21.4 1.2,-23.4 -0.4,-25.85 Z';
  // obrys górnej części: plecy, bark, ukośny zawój przez pierś i przód (bez dolnej krawędzi, która leży na dolnym pasie)
  const HIM_EDGE = 'M-3.92,-14.2 L-3.75,-16.0 C-3.55,-18.6 -3.95,-21.2 -3.65,-23.5 C-3.4,-25.1 -2.1,-26.0 -0.4,-25.85 C1.2,-23.4 3.1,-21.4 4.55,-20.7 L4.35,-20.0 C4.2,-19.4 4.1,-18.6 4.05,-17.6 C4.0,-16.6 4.3,-15.2 4.55,-13.6 L4.72,-11.6';
  // zawój (gruby brzeg przez pierś) i fałdy łańcuchowe od lewego barku ku prawemu biodru
  const HIM_LN = 'M4.42,-19.86 C2.9,-20.5 1.0,-22.5 -1.2,-25.0 M-1.6,-24.4 C-0.8,-21.0 1.4,-18.4 4.1,-17.0 M-2.9,-22.6 C-2.4,-19.2 -0.4,-16.4 3.0,-14.6 M-3.5,-19.0 C-3.2,-16.8 -1.8,-14.9 0.6,-13.6';
  // dolny pas: od bioder do połowy łydki, pionowe fałdy przy dole, ciemny tkany pas nad brzegiem i ciężarek w rogu
  const HIM_LO = 'M-3.85,-16.6 C-4.1,-13.2 -4.4,-9.6 -5.2,-4.7 Q-5.32,-4.36 -4.98,-4.28 Q-2.6,-4.06 -0.2,-4.18 Q2.6,-4.3 5.0,-4.08 Q5.52,-4.02 5.56,-4.42 C5.1,-8.0 4.8,-11.4 4.5,-16.6 Z';
  const HIM_LO_LN = 'M-3.2,-12.4 C-3.5,-9.6 -3.7,-7.2 -4.0,-4.6 M-1.0,-11.6 C-1.1,-9.0 -1.2,-6.8 -1.3,-4.4 M1.5,-11.0 C1.6,-8.6 1.8,-6.6 2.0,-4.4 M3.8,-11.2 C4.0,-8.8 4.3,-6.8 4.6,-4.4 M-0.2,-12.4 Q1.6,-11.2 3.4,-10.8';
  function heroBody(P, t, team) {
    const b = t.build;
    const vNorm = String(t.vendor || 'claude').toLowerCase();

    if (vNorm !== 'claude') {
      // 100% BEZ KIECKI DLA CODEX, ANTIGRAVITY, GEMINI, GROK, DEEPSEEK, MISTRAL!
      let pelvisCol = '#30423c';
      let torsoCol = '#382516';
      let beltCol = '#b45309';
      let buckleCol = '#fde047';
      let details = '';

      if (vNorm === 'codex') {
        pelvisCol = '#283834';
        torsoCol = '#3d2617';
        beltCol = '#b45309';
        buckleCol = '#fde047';
        details = line(W(b, 'M-2.2,-24.5 L3.2,-16.0'), '#78350f', 1.2, 1)
          + `<circle cx="${f(-0.8 * b)}" cy="-22.0" r="0.5" fill="#fde047"/>`
          + `<circle cx="${f(0.6 * b)}" cy="-20.0" r="0.5" fill="#fde047"/>`
          + `<circle cx="${f(2.0 * b)}" cy="-18.0" r="0.5" fill="#fde047"/>`
          + `<circle cx="${f(1.4 * b)}" cy="-22.5" r="0.55" fill="#d97706"/>`
          + `<circle cx="${f(1.6 * b)}" cy="-19.5" r="0.55" fill="#d97706"/>`
          + `<rect x="${f(2.6 * b)}" y="-15.8" width="2.4" height="3.2" rx="0.5" fill="#543015" stroke="#1c1008" stroke-width=".3"/>`;
      } else if (vNorm === 'antigravity') {
        pelvisCol = '#0f294d';
        torsoCol = '#09182d';
        beltCol = '#0284c7';
        buckleCol = '#38bdf8';
        details = line(W(b, 'M0.3,-24.5 V-16.0'), '#38bdf8', 0.8, 1)
          + line(W(b, 'M-1.8,-22.0 L0.3,-19.5 L2.4,-22.0'), '#38bdf8', 0.6, 1)
          + `<circle cx="${f(0.3 * b)}" cy="-20.5" r="1.1" fill="#38bdf8"/>`;
      } else if (vNorm === 'gemini') {
        pelvisCol = '#2e1065';
        torsoCol = '#1e1b4b';
        beltCol = '#7c3aed';
        buckleCol = '#c084fc';
        details = `<circle cx="${f(0.4 * b)}" cy="-20.5" r="1.6" fill="#a855f7"/>`
          + `<circle cx="${f(0.4 * b)}" cy="-20.5" r="0.8" fill="#38bdf8"/>`
          + line(W(b, 'M-1.4,-20.5 L2.2,-20.5'), '#c084fc', 0.5, 1);
      } else if (vNorm.includes('grok') || vNorm.includes('grog')) {
        pelvisCol = '#27272a';
        torsoCol = '#18181b';
        beltCol = '#3f3f46';
        buckleCol = '#f4f4f5';
        details = `<path d="${W(b, 'M-2.2,-23.8 H3.2 V-18.0 H-2.2 Z')}" fill="#27272a" stroke="#52525b" stroke-width=".35"/>`
          + line(W(b, 'M-1.2,-20.8 L0.5,-19.0 L2.2,-20.8'), '#22d3ee', 0.6, 1);
      } else if (vNorm === 'deepseek') {
        pelvisCol = '#133560';
        torsoCol = '#071e3d';
        beltCol = '#0284c7';
        buckleCol = '#38bdf8';
        details = `<path d="${W(b, 'M-1.5,-21.5 Q0.5,-23.5 2.5,-21.5 Q0.5,-19.5 -1.5,-21.5 Z')}" fill="#0284c7" stroke="#38bdf8" stroke-width=".4"/>`
          + `<circle cx="${f(0.5 * b)}" cy="-21.5" r="0.7" fill="#fff"/>`;
      } else if (vNorm === 'mistral') {
        pelvisCol = '#2a2a3e';
        torsoCol = '#1e3a8a';
        beltCol = '#c2410c';
        buckleCol = '#fb923c';
        details = line(W(b, 'M-1.8,-24.5 L0.5,-16.5 L2.8,-24.5'), '#f59e0b', 0.6, 1)
          + `<circle cx="${f(0.5 * b)}" cy="-20.5" r="0.8" fill="#f59e0b"/>`;
      } else if (vNorm === 'llama' || vNorm === 'meta') {
        pelvisCol = '#2e1065';
        torsoCol = '#3730a3';
        beltCol = '#7c3aed';
        buckleCol = '#c084fc';
        details = line(W(b, 'M-1.8,-24.5 L0.5,-16.5 L2.8,-24.5'), '#c084fc', 0.6, 1);
      } else if (vNorm === 'qwen') {
        pelvisCol = '#064e3b';
        torsoCol = '#047857';
        beltCol = '#d97706';
        buckleCol = '#fde047';
        details = line(W(b, 'M-2.0,-23.5 H3.0 M-2.0,-19.5 H3.0'), '#fbbf24', 0.5, 0.9);
      }

      const pelvisD = W(b, 'M -2.8,-16.2 C -3.0,-14.2 -2.7,-12.2 -2.2,-10.8 Q 0.3,-9.6 2.8,-10.8 C 3.1,-12.2 3.2,-14.2 3.0,-16.2 Z');
      const torsoD = W(b, 'M-1.0,-25.45 C-2.1,-25.35 -2.85,-24.6 -2.95,-23.4 C-3.12,-21.6 -2.72,-19.6 -2.52,-18.2 L-2.8,-16.2 H3.0 L3.3,-18.2 C3.52,-20.0 4.12,-21.0 4.17,-22.4 C4.12,-23.6 3.32,-24.62 2.22,-25.02 Z');

      return `<path d="${pelvisD}" fill="${pelvisCol}" stroke="#000" stroke-width=".34"/>`
        + line(W(b, 'M0.3,-15.8 V-10.4'), '#000', 0.4, 0.6)
        + `<path d="${torsoD}" fill="${torsoCol}" stroke="#000" stroke-width=".35"/>`
        + details
        + `<rect x="${f(-3.0 * b)}" y="-16.2" width="${f(6.1 * b)}" height="1.8" rx="0.3" fill="${beltCol}" stroke="#000" stroke-width=".3"/>`
        + `<rect x="${f(-0.4 * b)}" y="-16.5" width="1.6" height="2.4" rx="0.3" fill="${buckleCol}" stroke="#000" stroke-width=".3"/>`;
    }

    // Claude: klasyczny dostojny grecki architekt w pełnym himationie ze spódnicą HIM_LO
    const lo = W(b, HIM_LO);
    let s = `<path d="${W(b, TORSO)}"${P.ch}/>`;
    if (t.chiton >= 0 && !P.statue) s += line(W(b, 'M2.4,-24.8 L2.62,-22.9 M3.22,-24.6 L3.55,-22.42'), shade(CHITON[t.chiton], -0.32), 0.24, 0.75);
    else if (!P.statue) s += line(W(b, 'M0.8,-24.9 Q2.0,-24.5 3.2,-24.8 M2.5,-22.8 Q3.5,-22.1 4.15,-22.6'), shade(SKIN[t.skin], -0.38), 0.24, 0.7);
    s += `<g class="at-hem"><path d="${lo}"${P.tm}/>${P.fd ? `<path d="${lo}"${P.fd}/>` : ''}`
      + line(W(b, HIM_LO_LN), P.foldC, 0.34, 0.7)
      + line(W(b, 'M-5.02,-4.76 Q-2.6,-4.54 -0.2,-4.66 Q2.6,-4.78 5.08,-4.56'), P.bandC, 0.45, 0.95)
      + `<path d="${W(b, 'M5.46,-4.42 Q5.92,-3.72 5.6,-3.4 Q5.22,-3.76 5.46,-4.42 Z')}" fill="${P.weight}"/></g>`;
    const up = W(b, HIM_UP);
    s += `<path d="${up}" fill="${P.statue ? STATUE[t.palette].cloth : team}"/>${P.fd ? `<path d="${up}" class="afe" fill="url(#at-w-fe)"/>` : ''}`;
    s += line(W(b, HIM_EDGE), P.statue ? STATUE[t.palette].clothL : shade(team, -0.45), 0.38, 1);
    s += line(W(b, HIM_LN), P.foldC, 0.34, 0.72);
    s += `<path d="${W(b, 'M3.9,-18.9 Q4.85,-19.15 5.0,-17.95 Q4.85,-16.95 4.25,-17.1 Q3.85,-17.7 3.9,-18.9 Z')}"${P.sk}/>`;
    return s;
  }

  // ---------- rzemieślnik: eksomis ----------
  // Eksomis spięta na lewym (dalszym) barku: prawy bark, ramię i prawa połowa piersi gołe; przepasana sznurem na talii
  // (nad nim bufa), rąbek tuż pod osią biodra (nad kolanem). Dalsze ramię gołe, w cieniu za torsem.
  const EXO = 'M-0.5,-25.75 C-1.85,-25.85 -3.12,-25.0 -3.27,-23.4 C-3.45,-21.4 -3.02,-19.6 -2.85,-18.9 Q-3.25,-18.5 -2.98,-18.0 L-2.92,-17.7 C-3.3,-15.6 -3.75,-13.0 -3.95,-10.42 Q0.15,-9.95 4.22,-10.52 C4.0,-13.2 3.65,-15.6 3.55,-17.6 L3.6,-17.95 Q3.95,-18.5 3.75,-18.95 C3.95,-19.6 4.25,-20.3 4.32,-20.85 C2.8,-21.6 0.9,-23.6 -0.5,-25.75 Z';
  const EXO_LN = 'M4.2,-20.3 C2.7,-21.0 0.9,-22.9 -0.9,-25.2 M-2.2,-23.8 C-2.0,-21.8 -1.6,-20.2 -1.0,-19.0 M-2.6,-17.2 L-3.1,-10.9 M-0.6,-17.3 L-0.8,-10.5 M1.6,-17.3 L1.8,-10.4 M3.2,-17.2 L3.6,-10.8';
  function helperBody(P, t, team) {
    const vNorm = String(t.vendor || 'claude').toLowerCase();
    if (vNorm !== 'claude') {
      return heroBody(P, t, team);
    }
    const b = t.build;
    let s = '';
    if (!P.statue) s += `<path d="${tube([[-0.4, -24.0], [-1.1, -21.2], [-1.8, -18.6], [-2.5, -16.0], [-3.0, -13.8]], [2.3, 2.15, 1.85, 1.7, 1.5])}" fill="${shade(SKIN[t.skin], -0.2)}" stroke="${shade(SKIN[t.skin], -0.52)}" stroke-width=".32"/>`;
    s += `<path d="${W(b, TORSO)}"${P.sk}/>`;
    if (!P.statue) s += line(W(b, 'M0.8,-24.9 Q2.0,-24.5 3.2,-24.8 M2.5,-22.8 Q3.5,-22.1 4.15,-22.6'), shade(SKIN[t.skin], -0.38), 0.24, 0.7);
    s += `<path d="${W(b, EXO)}"${P.tm}/>${P.fd ? `<path d="${W(b, EXO)}"${P.fd}/>` : ''}`;
    s += line(W(b, EXO_LN), P.foldC, 0.32, 0.72)
      + line(W(b, 'M-3.75,-10.95 Q0.15,-10.5 4.02,-11.05'), P.bandC, 0.42, 0.95)
      + line(W(b, 'M-2.95,-18.05 Q0.3,-17.6 3.62,-18.0'), P.cord, 0.6, 1);
    return s;
  }

  // ---------- narzędzia (BIBLIA §3.7) ----------
  // Rysowane wzdłuż +y od barku, dłoń-mitenka z kciukiem w (0; 11,2) na końcu (obejmuje trzonek). Wymiary w kanonie 7
  // (1 j. ≈ 5,8 cm), najwyżej 1,3 raza większe dla czytelności. Dłoń ma klasę ask: odcień skóry daje .fig postaci.
  const HAND = '<path d="M-0.8,10.34 Q-1.12,11.6 -0.42,12.4 Q0.44,12.86 1.0,12.1 Q1.3,11.2 0.9,10.34 Q0.04,9.98 -0.8,10.34 Z M0.82,10.62 Q1.56,10.98 1.42,11.82 Q1.06,11.54 0.72,11.22 Z" class="ask" fill="#c58f62" stroke="#6a4428" stroke-width=".3"/>';
  const T = {
    // laska (bakteria) z zakrzywioną rączką nad dłonią, wsparta o ziemię przed stopą
    bakteria: '<path d="M1.7,8.9 Q1.8,7.7 0.8,7.6 Q-0.3,7.7 -0.15,9.2 L1.15,24.5" fill="none" stroke="#6e4b2a" stroke-width=".82" stroke-linecap="round" stroke-linejoin="round"/>' + HAND,
    // młot brązownika: trzonek, żelazna głowa z węższym obuchem; obuch od strony ruchu (−x)
    sfyra: `<g class="t7"><path d="M0,9.4 L0,20.3" stroke="#6b4a2a" stroke-width=".85" stroke-linecap="round"/><path d="M-1.42,18.92 L0.28,18.92 L1.32,19.3 L1.36,20.14 L0.28,20.5 L-1.42,20.5 Z" fill="#5b5d63" stroke="#2c2d31" stroke-width=".3"/>${HAND}</g>`,
    // zwój papirusu: arkusz z trzema liniami pisma między dwoma zwiniętymi końcami; dłoń trzyma dolny koniec
    biblion: '<path d="M-0.2,9.1 L8.2,9.1 L8.2,13.3 L-0.2,13.3 Z" fill="#e9dcb8" stroke="#a08a5c" stroke-width=".28"/>'
      + '<path d="M-0.95,8.72 Q-0.2,8.5 0.55,8.72 L0.55,13.68 Q-0.2,13.9 -0.95,13.68 Z M7.45,8.72 Q8.2,8.5 8.95,8.72 L8.95,13.68 Q8.2,13.9 7.45,13.68 Z" fill="#d6c08e" stroke="#8a7244" stroke-width=".28"/>'
      + '<path d="M2.1,9.8 L2.1,12.6 M3.9,9.8 L3.9,12.6 M5.7,9.8 L5.7,12.2" stroke="#6b5a3e" stroke-width=".26" stroke-dasharray=".9 .35" opacity=".85"/>' + HAND,
    // pięść owinięta rzemieniami (himantes) do połowy przedramienia; z odcinkiem przedramienia, który przy ciosie
    // wysuwa się spod ramienia (silnik przesuwa całe .tool o 7)
    himas: `<path d="${tube([[0, 2.8], [-0.42, 5.6], [-0.06, 8.3], [0.15, 10.2]], [2.36, 1.96, 1.8, 1.42])}" class="ask" fill="#c58f62" stroke="#6a4428" stroke-width=".32"/>`
      + '<path d="M-0.98,7.9 L1.02,7.9 L1.2,10.3 Q1.58,11.0 1.36,12.02 Q1.04,12.66 0.02,12.66 Q-1.02,12.66 -1.28,11.82 Q-1.44,10.9 -1.04,10.3 Z" fill="#8a5a32" stroke="#4a2e16" stroke-width=".3"/>'
      + '<path d="M-1.02,8.85 L1.06,9.35 M-1.06,9.85 L1.12,10.35 M-1.2,11.2 L1.4,11.5" stroke="#4a2e16" stroke-width=".26" opacity=".8"/>',
    // sakwa: prawie okrągły skórzany worek ściągnięty rzemieniem tuż pod dłonią (obrót w lift go nie przewraca)
    sakwa: '<g class="t7s"><path d="M-2.42,14.62 C-2.62,12.62 -1.22,12.22 -0.62,12.42 L0.62,12.42 C1.22,12.22 2.62,12.62 2.52,14.62 C2.62,16.62 1.62,17.92 0.02,17.92 C-1.62,17.92 -2.62,16.62 -2.42,14.62 Z" fill="#6f4c2e" stroke="#3a2614" stroke-width=".32"/>'
      + '<path d="M-0.95,12.62 L0.95,12.62 M-0.7,11.5 L-0.95,12.62 M0.62,11.42 L0.95,12.62 M-1.6,14.0 Q0,14.62 1.7,14.0" fill="none" stroke="#3a2614" stroke-width=".3" stroke-linecap="round"/>'
      + `${HAND}</g>`,
    // tabliczka woskowa (dyptyk): drewniana rama, czarny wosk z jasnymi rysami, rylec z brązu dotyka wosku. Boki
    // tabliczki leżą wzdłuż osi ekranu przy kącie pisania (−65°), więc rysy są poziome i nie układają się w znaki.
    deltos: (() => {
      const u = [0.423, 0.906]; // poziomo na ekranie
      const v = [0.906, -0.423]; // w górę na ekranie
      const c = [0.3, 13.6];
      const at = (a, b) => `${f(c[0] + a * u[0] + b * v[0])},${f(c[1] + a * u[1] + b * v[1])}`;
      const quad = (a, b) => `M${at(-a, b)} L${at(a, b)} L${at(a, -b)} L${at(-a, -b)} Z`;
      let lines = '';
      [[1.2, 0.9], [0.6, 1.05], [0.0, 0.55], [-0.6, 1.0], [-1.2, 0.35]].forEach(([b, a]) => { lines += ` M${at(-1.05, b)} L${at(a, b)}`; });
      return `<path d="${quad(2.0, 2.5)}" fill="#8b5a2b" stroke="#4e3014" stroke-width=".3"/><path d="${quad(1.4, 1.9)}" fill="#3a2e25"/>`
        + `<path d="${lines.trim()}" stroke="#a8977a" stroke-width=".18" stroke-dasharray=".55 .22 .85 .25" opacity=".85"/>`
        + `<path d="M0.55,11.0 L${at(0.55, -0.75)}" stroke="#b98a45" stroke-width=".42" stroke-linecap="round"/>${HAND}`;
    })(),
    // pędzel: trzonek, włos, na końcu farba (.paint, barwy w figure.css)
    pedzel: '<path d="M0,9.6 L0,16.2" stroke="#7a5230" stroke-width=".62" stroke-linecap="round"/><path d="M-0.42,16.0 L0.42,16.0 L0.2,17.7 L-0.2,17.7 Z" fill="#3a2a1c"/><circle cx="0" cy="17.95" r=".52" class="paint" fill="#1e1712"/>' + HAND,
    // amfora transportowa z dwoma uchami: szyjka w dłoni uniesionej nad głowę, brzusiec na plecach za głową
    amfora: '<g transform="translate(0,11.2) rotate(-146) translate(0,-1.05)"><path d="M-0.95,0 L0.95,0 L0.8,0.55 L0.72,2.5 Q2.3,2.9 2.22,4.6 Q2.12,7.4 0.62,9.6 L0.36,10.9 Q0,11.2 -0.36,10.9 L-0.62,9.6 Q-2.12,7.4 -2.22,4.6 Q-2.3,2.9 -0.72,2.5 L-0.8,0.55 Z" fill="#b8693c" stroke="#5e2f14" stroke-width=".32"/>'
      + '<path d="M0.72,0.9 Q2.25,0.85 2.12,3.1 M-0.72,0.9 Q-2.25,0.85 -2.12,3.1 M-1.6,5.2 Q0,5.6 1.6,5.2" fill="none" stroke="#5e2f14" stroke-width=".5" stroke-linecap="round"/></g>' + HAND,
    // pręt mierniczy 26 j. z nacięciami co 2 j. (bez cyfr), trzymany przy końcu, lekko w przód od ramienia
    kanon: (() => {
      const a = (25 * Math.PI) / 180;
      const p = (u) => [f(-0.9 * Math.sin(a) + u * Math.sin(a)), f(10.6 + u * Math.cos(a))];
      let ticks = '';
      for (let u = 2; u < 26; u += 2) {
        const [px, py] = p(u);
        ticks += ` M${px},${py} l${f(0.55 * Math.cos(a))},${f(-0.55 * Math.sin(a))}`;
      }
      const [x0, y0] = p(0);
      const [x1, y1] = p(26);
      return `<path d="M${x0},${y0} L${x1},${y1}" stroke="#b58e57" stroke-width=".72" stroke-linecap="round"/><path d="${ticks.trim()}" stroke="#4a3018" stroke-width=".28"/>${HAND}`;
    })(),
    // kyliks: płaska czara na nóżce w czarnym połysku, trzymana za nóżkę; u śpiącego leży na brzuchu
    kyliks: '<path d="M0.05,10.4 L0.45,10.4 L0.45,10.95 L1.15,11.02 Q1.4,9.7 2.25,8.95 L2.5,8.95 Q2.3,11.2 2.5,13.45 L2.25,13.45 Q1.4,12.7 1.15,11.38 L0.45,11.45 L0.45,12.0 L0.05,12.0 Z" fill="#1e1712" stroke="#000" stroke-width=".14"/>'
      + '<path d="M2.1,9.1 Q3.05,8.5 2.75,7.95 M2.1,13.3 Q3.05,13.9 2.75,14.45" fill="none" stroke="#2a201a" stroke-width=".34" stroke-linecap="round"/>'
      + '<path d="M2.42,9.1 Q2.25,11.2 2.42,13.3" fill="none" stroke="#b5552e" stroke-width=".22"/>' + HAND,
    // hiketeria: gałązka oliwna (5 par liści) owinięta białą wełną (3 zwoje)
    hiketeria: (() => {
      let lite = '';
      let dark = '';
      const leaf = (y, sx, len) => `M0,${f(y)} Q${f(sx * 0.9)},${f(y + 0.35)} ${f(sx * 1.25)},${f(y + len)} Q${f(sx * 0.35)},${f(y + len * 0.7)} 0,${f(y)} Z `;
      [[13.6, 2.4], [16.2, 2.5], [18.8, 2.4], [21.4, 2.3], [23.9, 2.1]].forEach(([y, len]) => {
        lite += leaf(y, 1, len);
        dark += leaf(y + 0.5, -1, len * 0.95);
      });
      lite += 'M0,26.1 Q0.5,27.0 0.1,28.4 Q-0.35,27.1 0,26.1 Z';
      return '<path d="M0,9.6 L0,26.6" stroke="#6b5232" stroke-width=".5" stroke-linecap="round"/>'
        + `<path d="${dark.trim()}" fill="#5f7040"/><path d="${lite.trim()}" fill="#7d8f55"/>`
        + '<path d="M-0.8,14.9 Q0.1,14.5 0.85,15.15 Q0.95,15.65 0.1,15.75 Q-0.75,15.65 -0.8,14.9 Z M-0.8,17.5 Q0.1,17.1 0.85,17.75 Q0.95,18.25 0.1,18.35 Q-0.75,18.25 -0.8,17.5 Z M-0.8,20.1 Q0.1,19.7 0.85,20.35 Q0.95,20.85 0.1,20.95 Q-0.75,20.85 -0.8,20.1 Z M0.55,15.6 Q1.1,16.9 0.75,18.0 L0.45,17.95 Q0.7,16.9 0.3,15.75 Z" fill="#f4efe2" stroke="#b5aa90" stroke-width=".16"/>'
        + HAND;
    })(),
  };
  // Wiosło łodzi postaci (zapas, zanim ships.js wystawi A.atOar): drzewce z dłoni w dół, przez burtę, pióro w wodzie.
  const OAR = '<g class="t7o"><path d="M2.42,12.15 L-19.55,3.56" stroke="#7a5a36" stroke-width="1.0" stroke-linecap="round"/><path d="M-19.6,2.6 L-27.4,-0.45 L-28.3,0.8 L-27.2,1.9 L-19.5,4.6 Z" fill="#7a5a36" stroke="#4f3a24" stroke-width=".28"/></g>' + HAND;
  // Klucze narzędzi Antyku (strony podglądu i zapasy rdzenia) prowadzą do odpowiedników ateńskich.
  const ALIAS = { spear: 'bakteria', hammer: 'sfyra', scroll: 'biblion', thrust: 'himas', amphora: 'amfora', tablet: 'deltos', brush: 'pedzel', crate: 'amfora', sealed: 'hiketeria', kope: 'oar' };
  function tool(key) {
    const k = ALIAS[key] || key;
    if (k === 'oar') {
      const o = typeof A.atOar === 'function' ? A.atOar() : '';
      // grupa t7o: w większej łodzi rzemieślnika wiosło jest dłuższe (stały transform w figure.css)
      return o ? `<g class="t7o">${o}</g>${o.includes('class="ask"') ? '' : HAND}` : OAR;
    }
    return T[k] || HAND;
  }

  // ---------- postać ----------
  // Stopy w (0,0), twarzą w prawo. Kolejność w .fig (BIBLIA §3.2): znak, nogi, klęk, szaty, głowa, ramię z narzędziem,
  // bark, pole trafienia. Łódź przy rejsie: tył przed postacią, przednia burta w .fig tuż przed ramieniem (wiosło w dłoni
  // rysuje się nad burtą). palette: live (żywa postać), marble i bronze (posągi: płaskie tony, bez znaku, bez wariantów
  // póz, bez klas animacji; pose.arm — stały kąt ramienia w stopniach, face: false — bez rysów twarzy).
  function atCitizen({ color, hero = true, tool: toolSvg = '', seed = 0, zzz = false, palette = 'live', front = '', pose = null, face = true, vendor = 'claude', model = '' } = {}) {
    const team = team6(color);
    const t = traits(seed >>> 0, hero, team, vendor);
    t.model = model;
    t.palette = palette;
    const P = paints(palette, team, t);
    const live = !P.statue;
    let ts = toolSvg || '';
    // Posąg trzyma narzędzie z tego samego materiału: bez klas animacji i odcienia skóry, barwy materiału posągu.
    if (!live) ts = ts.replace(/ class="(paint|ask)"/g, '').replace(/fill="(#[0-9a-f]{6}|url\([^)]*\))"/gi, `fill="${STATUE[palette].cloth}"`).replace(/stroke="#[0-9a-f]{6}"/gi, `stroke="${STATUE[palette].clothL}"`);
    let s = '';
    if (live) {
      if (t.floating) {
        const glowC = t.vendor === 'gemini' ? '#c084fc' : '#38bdf8';
        s = '<ellipse class="shadow" cx="0" cy="0" rx="7.5" ry="2.6" fill="rgba(20,20,40,.24)"/>'
          + `<ellipse class="agy-portal" cx="0" cy="0" rx="14" ry="5.2" fill="none" stroke="${glowC}" stroke-width="1.2" stroke-dasharray="3.5 2" opacity="0.85"/>`
          + `<ellipse class="agy-glow" cx="0" cy="0" rx="8.5" ry="3.2" fill="${glowC}" opacity="0.25"/>`;
      } else if (t.vendor === 'codex') {
        s = '<ellipse class="shadow" cx="0" cy="0" rx="9" ry="3.4" fill="rgba(30,20,8,.32)"/>'
          + '<ellipse class="codex-ring" cx="0" cy="0" rx="12.5" ry="4.6" fill="none" stroke="#10a37f" stroke-width=".85" stroke-dasharray="2.5 2" opacity=".65"/>';
      } else {
        s = '<ellipse class="shadow" cx="0" cy="0" rx="9" ry="3.4" fill="rgba(30,20,8,.32)"/>';
      }
    }
    s += `<g class="fig sk7${live ? ` at-k${t.skin}${t.chiton >= 0 ? ` at-c${t.chiton}` : ''}` : ''}"${t.floating ? ' transform="translate(0,-9.5)"' : ''}>`;
    if (live && t.floating) {
      const capeFill = t.vendor === 'gemini' ? '#7c3aed' : '#0284c7';
      const capeStrk = t.vendor === 'gemini' ? '#c084fc' : '#38bdf8';
      s += `<path class="agy-cape" d="M-3.2,-24 C-8.5,-25.5 -13.5,-18 -11,-10 C-11.8,-16.5 -7.5,-22.5 -2.2,-21.8 Z" fill="${capeFill}" stroke="${capeStrk}" stroke-width=".45" opacity=".9"/>`;
    }
    if (live) s += standard(hero, team, t.vendor, t.model || model);
    s += leg(-1.5, 'l', hero, P, t) + leg(1.7, 'r', hero, P, t);
    if (live && !t.floating) s += kneel(hero, P, t);
    s += `<path d="${tube([[0.55, -24.6], [0.8, -25.7], [1.0, -26.6]], [2.1, 1.9, 1.8])}"${P.sk}/>`;
    s += hero ? heroBody(P, t, team) : helperBody(P, t, team);
    if (t.vendor === 'codex') {
      s += '<g class="codex-drone" transform="translate(-7.5,-23)">'
        + '<circle cx="0" cy="0" r="3.4" fill="#2d1c10" stroke="#d97706" stroke-width=".45"/>'
        + '<circle cx="0" cy="0" r="2.2" fill="none" stroke="#10a37f" stroke-width=".5" stroke-dasharray="1.6 1"/>'
        + '<circle cx="0" cy="0" r="0.9" fill="#34d399"/>'
        + '</g>'
        + '<g class="codex-book"><rect x="3.4" y="-18.8" width="4.4" height="6.0" rx="0.6" fill="#6d4c2b" stroke="#3e2713" stroke-width=".32"/><path d="M3.4,-15.8 H7.8 M3.4,-14.2 H7.8" stroke="#10a37f" stroke-width=".35"/></g>';
    }
    s += head(hero, P, t, face);
    s += front;
    const armSvg = arm(P, t, ts);
    s += pose && pose.arm != null ? armSvg.replace('<g class="arm">', `<g class="arm" transform="rotate(${f(pose.arm)})">`) : armSvg;
    // bark nad stawem ramienia: rękaw chitonu albo goła skóra bez obrysu (zakrywa szew przy obrocie ramienia)
    if (live && t.chiton >= 0) s += sleeve(t);
    else s += `<path d="${CAP}"${P.statue ? ` fill="${STATUE[palette].skin}"` : ` class="askn" fill="${SKIN[t.skin]}"`}/>`;
    if (live) s += '<rect x="-4.6" y="-31" width="9.2" height="31" fill="transparent"/>';
    s += '</g>';
    if (zzz && live) s += '<g class="zzz"><text x="-27" y="-12">z</text><text x="-20" y="-21">z</text><text x="-12" y="-31">Z</text></g>';
    return s;
  }

  const VENDOR_LETTERS = {
    claude: 'C',
    codex: 'X',
    antigravity: 'A',
    gemini: 'G',
    grok: '𝕏',
    deepseek: 'D',
    mistral: 'M',
    llama: 'L',
    qwen: 'Q',
  };

  // ---------- szata w kolorze drużyny ----------
  // Sprity ról (sprites/*.webp) to jeden rysunek: granatowy himation, biały chiton z niebieskimi obramowaniami.
  // Żeby każdy projekt miał swoją szatę (zwłaszcza śpiący w obozie, u których sztandar jest schowany), każdy sprite
  // jest raz na kolor drużyny przekolorowywany na canvasie i podmieniany w <image data-sp data-tc>:
  //  - piksele niebieskie (himation, pasy, meander) dostają odcień i nasycenie drużyny, światłocień zostaje
  //    (jasność = jasność drużyny + odchyłka piksela od średniej himationu);
  //  - kremowa wełna (niski chroma, jasna) jest farbowana mnożeniem przez kolor drużyny (poza sprite'ami bez chitonu
  //    do farbowania: archiwista ma biały podszyty chiton i zwój);
  //  - skóra, włosy, brąz, złoto i cienie nie są ruszane. Do czasu wypieczenia (kilkadziesiąt ms) jest oryginał.
  const SPRITE_DIR = '/themes/ateny/sprites/';
  const SPRITES = { role_archive: false, walk_0: true, walk_1: true, walk_2: true, walk_3: true, role_forge_strike: true, role_painter_stroke: true, role_sail: true, role_boxer: true, role_kneel: true };
  const BAKE_H = 620; // wysokość wypieczonego sprite'a w px (na ekranie najwyżej ok. 2 × 38 × 1,45 × zoom 4)
  const spriteSrc = new Map(); // nazwa → Promise<HTMLImageElement>
  const baked = new Map(); // kolor → Map(nazwa → blob URL)
  const loadSprite = (name) => {
    if (!spriteSrc.has(name)) {
      spriteSrc.set(name, new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = `${SPRITE_DIR}${name}.webp`;
      }));
    }
    return spriteSrc.get(name);
  };
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hslOf = (r, g, b) => {
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const d = mx - mn;
    const l = (mx + mn) / 2;
    const s = d ? d / (1 - Math.abs(2 * l - 1) + 1e-9) : 0;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l, d, mx];
  };
  const hue2rgb = (p, q, t) => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  function recolorPixels(data, team, dyeCloth) {
    const v = parseInt(team.slice(1), 16);
    const T = [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
    const [Ht, St, Lt0] = hslOf(T[0], T[1], T[2]);
    const Lt = Math.min(Lt0, 0.86); // biała wełna: bez tego jasność ginie w bieli i fałdy znikają
    const Sc = Lt0 > 0.85 ? Math.min(St, 0.28) : St;
    const lift = Math.min(1, Math.max(0, (0.3 - Lt0) / 0.3)); // czarna wełna: fałdy i światła nie zlewają się w czerń
    const hk = Ht / 360;
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;
      const [h, s, l, d, mx] = hslOf(r, g, b);
      const wb = smooth(185, 200, h) * (1 - smooth(255, 270, h)) * smooth(0.16, 0.3, s) * smooth(0.07, 0.12, d);
      let R = r;
      let G = g;
      let B = b;
      if (wb > 0) {
        const l2 = Math.min(0.97, Math.max(0.03, Lt + (l - 0.3)));
        const s2 = Math.min(1, Sc * Math.min(1.15, Math.max(0.55, s / 0.55)));
        const q = l2 < 0.5 ? l2 * (1 + s2) : l2 + s2 - l2 * s2;
        const p = 2 * l2 - q;
        R = r + (hue2rgb(p, q, hk + 1 / 3) - r) * wb;
        G = g + (hue2rgb(p, q, hk) - g) * wb;
        B = b + (hue2rgb(p, q, hk - 1 / 3) - b) * wb;
      }
      if (dyeCloth) {
        const wc = (1 - smooth(0.14, 0.24, d)) * smooth(0.38, 0.52, mx) * (1 - wb);
        if (wc > 0) {
          // ton = jasność piksela względem bieli wełny (0,93): fałdy zostają ciemniejsze
          const tr = Math.min(1, r / 0.93);
          const tg = Math.min(1, g / 0.93);
          const tb = Math.min(1, b / 0.93);
          const lf = lift * 0.22;
          R += (Math.min(1, T[0] * tr + lf * tr * tr) - R) * wc;
          G += (Math.min(1, T[1] * tg + lf * tg * tg) - G) * wc;
          B += (Math.min(1, T[2] * tb + lf * tb * tb) - B) * wc;
        }
      }
      data[i] = Math.round(R * 255);
      data[i + 1] = Math.round(G * 255);
      data[i + 2] = Math.round(B * 255);
    }
  }
  async function bakeSprite(name, team) {
    const im = await loadSprite(name);
    const k = Math.min(1, BAKE_H / im.naturalHeight);
    const w = Math.max(1, Math.round(im.naturalWidth * k));
    const h = Math.max(1, Math.round(im.naturalHeight * k));
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(im, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h);
    recolorPixels(px.data, team, SPRITES[name]);
    ctx.putImageData(px, 0, 0);
    const blob = await new Promise((res) => cv.toBlob(res, 'image/webp', 0.92)); // przeglądarka bez kodera daje PNG
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    baked.get(team).set(name, url);
    document.querySelectorAll(`image[data-sp="${name}"][data-tc="${team}"]`).forEach((el) => el.setAttribute('href', url));
  }
  // Pierwsze użycie koloru zleca wypieczenie wszystkich sprite'ów (po jednym na zadanie, żeby nie dławić mapy).
  function ensureTeamSprites(team) {
    if (baked.has(team) || typeof document === 'undefined') return;
    baked.set(team, new Map());
    (async () => {
      for (const name of Object.keys(SPRITES)) {
        try { await bakeSprite(name, team); } catch (e) { console.warn('[ateny] sprite', name, team, e); }
        await new Promise((res) => setTimeout(res, 0));
      }
      // postać zrobiona w trakcie pieczenia mogła jeszcze nie być w dokumencie: ostatnie domiatanie hrefów
      baked.get(team).forEach((url, name) => document.querySelectorAll(`image[data-sp="${name}"][data-tc="${team}"]`).forEach((el) => el.setAttribute('href', url)));
    })();
  }
  const SPRITE_SHADOW = 'filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));';
  const spriteTag = (cls, name, team, geo, style = '') => {
    const href = baked.get(team)?.get(name) || `${SPRITE_DIR}${name}.webp`;
    return `<image class="${cls}" data-sp="${name}" data-tc="${team}" href="${href}" ${geo} preserveAspectRatio="xMidYMax meet"${style ? ` style="${style}"` : ''}/>`;
  };

  const MOORED = 1.45;

  function renderHybridCitizen({ color, hero, toolKey, vendor = 'claude', model = '', zzz = false, boat = true }) {
    const letter = VENDOR_LETTERS[(vendor || '').toLowerCase()] || (vendor ? vendor.charAt(0).toUpperCase() : 'C');
    const teamColor = color;
    ensureTeamSprites(teamColor);

    // Łódź przy rejsie morskim (A.boatBack i A.boatFront ze ships.js)
    const withBoat = boat && typeof A.boatBack === 'function' && typeof A.boatFront === 'function';
    const k = hero ? 1 : Math.round((MOORED / 1.1) * 1000) / 1000;
    const sc = k === 1 ? '' : ` scale(${k})`;
    const back = withBoat ? (sc ? `<g transform="${sc.trim()}">${A.boatBack(teamColor)}</g>` : A.boatBack(teamColor)) : '';
    const front = withBoat ? `<g class="boat-front-wrap" transform="translate(0,-7)${sc}">${A.boatFront(teamColor)}</g>` : '';

    return `
      ${back}
      <g class="fig hybrid-citizen" data-vendor="${vendor}" data-tool="${toolKey}">
        <!-- Cień stóp na ziemi (automatycznie chowany na wodzie w .act-sail) -->
        <ellipse class="shadow" cx="2" cy="0.5" rx="10" ry="4" fill="rgba(10,14,24,0.48)"/>

        <!-- Sztandar SVG z kolorem projektu i literą modelu (chowa się w obozie) -->
        <g class="std standard" transform="translate(-11, 0)">
          <!-- Drzewce -->
          <line x1="0" y1="1" x2="0" y2="-48" stroke="#5a3818" stroke-width="1.3" stroke-linecap="round"/>
          <path d="M0,-52 L2,-47 L-2,-47 Z" fill="#fbbf24" stroke="#78350f" stroke-width="0.5"/>
          <circle cx="0" cy="-47" r="0.9" fill="#fde047"/>

          <!-- Poprzeczka -->
          <line x1="-1" y1="-45.5" x2="16" y2="-45.5" stroke="#d97706" stroke-width="1.2" stroke-linecap="round"/>
          <circle cx="16" cy="-45.5" r="1" fill="#fbbf24"/>

          <!-- Flaga w kolorze projektu -->
          <g class="banner-cloth" transform="translate(0.5, -45)">
            <path d="M0,0 H14 V20 C10.5,21 7,19 3.5,20.5 C1.5,21 0,20 0,20 Z" fill="${teamColor}" stroke="${shade(teamColor, -0.4)}" stroke-width="0.6"/>
            <!-- Frędzle -->
            <path d="M1,21 L1,22.5 M4,21 L4,22.5 M7,20.5 L7,22 M10,20.5 L10,22 M13,21 L13,22.5" stroke="#fbbf24" stroke-width="0.6" stroke-linecap="round"/>

            <!-- Litera vendora -->
            <g transform="translate(7, 8.5)">
              <circle cx="0" cy="0" r="5.2" fill="#0f172a" stroke="#fbbf24" stroke-width="0.8"/>
              <text x="0" y="3" text-anchor="middle" font-family="'Cinzel', system-ui, serif" font-weight="900" font-size="7.5" fill="#ffffff">${letter}</text>
            </g>

            <!-- Model badge jeśli jest -->
            ${model ? `
              <rect x="1" y="15" width="12" height="4.2" rx="1.5" fill="#0f172a" stroke="#fbbf24" stroke-width="0.5"/>
              <text x="7" y="18.2" text-anchor="middle" font-family="'Inter', sans-serif" font-weight="900" font-size="3.5" fill="#fde047">${model}</text>
            ` : ''}
          </g>
        </g>

        <!-- Duszki roli dla różnych aktywności (przełączane przez CSS) -->
        ${spriteTag('role-sprite role-archive', 'role_archive', teamColor, 'x="-8" y="-37" width="18" height="38"', SPRITE_SHADOW)}
        ${spriteTag('role-sprite role-forge', 'role_forge_strike', teamColor, 'x="-10" y="-37" width="20" height="38"', SPRITE_SHADOW)}
        ${spriteTag('role-sprite role-painter', 'role_painter_stroke', teamColor, 'x="-9" y="-37" width="21" height="38"', SPRITE_SHADOW)}
        ${spriteTag('role-sprite role-sail', 'role_sail', teamColor, 'x="-8" y="-37" width="18" height="38"', SPRITE_SHADOW)}
        ${spriteTag('role-sprite role-boxer', 'role_boxer', teamColor, 'x="-8" y="-37" width="17" height="38"', SPRITE_SHADOW)}
        ${spriteTag('role-sprite role-kneel', 'role_kneel', teamColor, 'x="-9" y="-31" width="20" height="32"', SPRITE_SHADOW)}

        <!-- Przednia burta łodzi (w rejsie zakrywa dół postaci, postać siedzi w łodzi) -->
        ${front}

        <!-- 4-klatkowa animacja chodu z faktycznym ruchem nóg (aktywna podczas .act-walk / .act-carry) -->
        <g class="walk-cycle" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));">
          ${spriteTag('wf wf0', 'walk_0', teamColor, 'x="-10" y="-37" width="22" height="38"')}
          ${spriteTag('wf wf1', 'walk_1', teamColor, 'x="-10" y="-37" width="22" height="38"')}
          ${spriteTag('wf wf2', 'walk_2', teamColor, 'x="-10" y="-37" width="22" height="38"')}
          ${spriteTag('wf wf3', 'walk_3', teamColor, 'x="-10" y="-37" width="22" height="38"')}
        </g>

        ${zzz ? '<g class="zzz"><text x="-20" y="-12">z</text><text x="-14" y="-21">z</text><text x="-8" y="-31">Z</text></g>' : ''}
      </g>
    `;
  }

  // Lalka ze stawami (rig/rig.js, .ai/ateny/RIG.md) zamiast sprite'ów ról; ?rig=0 w adresie przywraca stary wygląd do
  // porównania, a bez danych części też zostaje stary.
  const rigOn = () => {
    const R = window.AtRig;
    const P = window.AT_RIG_PARTS;
    if (!R || !P) return false;
    let q = null;
    try { q = new URLSearchParams(location.search); } catch (e) { /* bez adresu */ }
    if (q?.get('rig') === '0') return false;
    return !P.missing;
  };
  function render({ color, hero, toolKey, seed = 0, zzz = false, boat = true, vendor = 'claude', model = '', effort = '', lite = false }) {
    const team = team6(color);
    if (rigOn()) return window.AtRig.render({ color: team, hero, toolKey, seed, zzz, boat, vendor, model, effort, lite });
    return renderHybridCitizen({ color: team, hero, toolKey, vendor, model, zzz, boat });
  }

  // ---------- gradienty (at-w-, każdy kierunkowy z bliźniakiem -m dla postaci odbitych) ----------
  const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');
  const lin = (id, list, [x1, y1, x2, y2] = [0, 0, 1, 0]) => `<linearGradient id="at-w-${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`
    + `<linearGradient id="at-w-${id}-m" x1="${1 - x1}" y1="${y1}" x2="${1 - x2}" y2="${y2}">${stops(list)}</linearGradient>`;
  const rad = (id, cx, cy, r, list) => `<radialGradient id="at-w-${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`
    + `<radialGradient id="at-w-${id}-m" cx="${f(1 - cx)}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;
  const DEFS = [
    // skóra w pięciu odcieniach: „miękki walec” — cień z lewej, światło na 2/3 szerokości, lekki spadek przy prawym brzegu
    ...SKIN.map((c, i) => lin(`sk${i}`, [[0, shade(c, -0.36)], [0.3, shade(c, -0.13)], [0.64, shade(c, 0.12)], [0.86, shade(c, 0.07)], [1, shade(c, -0.05)]])),
    // chiton: len, surowa wełna, szara wełna
    ...CHITON.map((c, i) => lin(`ch${i}`, [[0, shade(c, -0.36)], [0.4, shade(c, -0.17)], [0.76, shade(c, -0.04)], [1, shade(c, -0.1)]])),
    // nakładka fałd wełny farbowanej (półprzezroczyste pasy, ciemniej z lewej)
    lin('fd', [[0, '#1a0d04', 0.34], [0.14, '#1a0d04', 0.12], [0.26, '#fff6e0', 0.08], [0.38, '#1a0d04', 0.14], [0.52, '#fff6e0', 0.12], [0.64, '#1a0d04', 0.05], [0.8, '#fff6e0', 0.16], [1, '#1a0d04', 0.1]]),
    // jaśniejsze pasmo włosów od góry z prawej
    rad('hr', 0.66, 0.26, 0.6, [[0, '#fff1d8', 0.34], [0.5, '#fff1d8', 0.1], [1, '#fff1d8', 0]]),
    // ukośna nakładka fałd górnej części himationu (od lewego barku ku prawemu biodru)
    lin('fe', [[0, '#1a0d04', 0.3], [0.18, '#1a0d04', 0.1], [0.32, '#fff6e0', 0.1], [0.46, '#1a0d04', 0.14], [0.6, '#fff6e0', 0.12], [0.74, '#1a0d04', 0.06], [0.88, '#fff6e0', 0.16], [1, '#1a0d04', 0.1]], [0, 0, 1, 0.7]),
    // brąz posągowy, przyciemniany (nie zielony)
    lin('bz', [[0, '#3f2c18'], [0.32, '#5a3f22'], [0.6, '#6e4f2e'], [0.84, '#b8935a'], [1, '#8a6a3c']]),
  ].join('');

  const FIGURE = {
    legend: () => window.AtRig?.legend?.() || null, // statusy i stanowiska w legendzie postaci (rig/legend.js)
    toolOf: { walk: 'bakteria', forge: 'sfyra', archive: 'biblion', drill: 'himas', treasury: 'sakwa', scribe: 'deltos', painter: 'pedzel', harbor: 'amfora', sail: 'oar', site: 'kanon', camp: 'kyliks', palace: 'hiketeria' },
    tool,
    render,
    scale: { hero: 1.45, helper: 1.1 },
    tagLift: 58,
    sleepHead: [-21.5, -15],
    ring: [13, 5.5],
    farScale: null,
  };

  // Narzędzie bez narysowanej dłoni (dłoń lalki to osobna część), do rekwizytów klipów; farbowanie części lalki.
  const atToolBare = (key) => {
    const k = ALIAS[key] || key;
    return k === 'oar' ? (typeof A.atOar === 'function' ? A.atOar() : '') : (T[k] || '').replaceAll(HAND, '');
  };
  // Kod farbowania jako tekst dla wątku roboczego lalki (rig.js), żeby jedna funkcja działała w obu wątkach.
  const atRecolorSrc = `const smooth = ${smooth};\nconst hslOf = ${hslOf};\nconst hue2rgb = ${hue2rgb};\nconst recolorPixels = ${recolorPixels};`;
  Object.assign(A, { atTube: tube, atCitizen, AT_TOOLS: T, atToolBare, atRecolor: recolorPixels, atRecolorSrc });
  A.DEFS += DEFS;

  // Część figure (scala się z bazą Antyku; słowa i UI rejestruje theme.js).
  KISThemes.register('ateny', { figure: FIGURE });
})();

// Ziarno wypieku Aten (look.bake.grainCanvas): malowana, bezszwowa faktura marmuru i tynku (AT_IMG.grain, 512 px)
// zamiast białego szumu z Terrain.noiseCanvas — przy z3–4 dachy, kolumny i piece nie wyglądają już jak papier
// ścierny, tylko jak kamień z plamami i porami. Silnik bierze płótno raz, przy pierwszym wypieku, a wzór robi z niego
// przy każdym wypieku, więc płótno oddajemy od razu (szare = bez ziarna), a obraz dorysowujemy, gdy się zdekoduje
// (dekodowanie trwa kilka ms, wypiek rusza po zbudowaniu świata). Koszt w klatce 0.
(() => {
  const src = window.AT_IMG?.grain;
  if (!src || !window.KISThemes) return;
  let cv = null;
  const img = new Image();
  const draw = () => {
    if (!cv || !img.naturalWidth) return;
    cv.width = img.naturalWidth;
    cv.height = img.naturalHeight;
    cv.getContext('2d').drawImage(img, 0, 0);
  };
  img.onload = draw;
  img.src = src[2];
  KISThemes.register('ateny', {
    look: {
      bake: {
        grainCanvas: () => {
          if (cv) return cv;
          cv = document.createElement('canvas');
          cv.width = cv.height = 8;
          const g = cv.getContext('2d');
          g.fillStyle = '#808080';
          g.fillRect(0, 0, 8, 8);
          draw();
          return cv;
        },
      },
    },
  });
})();

// Malowane faktury materiałów (AT_IMG mt-*: lico wapienia ze śladami dłuta, cegła suszona ze słomą, tynk wapienny,
// włókna sosnowych desek) dla ścian miejsc (places/kit.js), budów (structures.js) i triremy (ships.js): nakładki z ciemnymi i jasnymi plamkami w kryciu (barwę
// daje dalej rysunek), wzory w A.DEFS (at-tx-*, kafel 96 px). W układzie lica (onL/onR) wzór dostaje ukos ściany
// z transformacji grupy; wariant …T leży w rzucie wierzchu, …X na licu wzdłuż x w rzucie mapy. Przesunięcie wzoru ze skrótu położenia (seed), żeby
// sąsiednie ściany nie powtarzały tej samej plamy. Wszystko idzie do wypieku: w klatce 0.
(() => {
  const A = window.Art;
  const IMG = window.AT_IMG;
  if (!A || !IMG) return;
  const S = 96;
  const TEX = {};
  // kafel [szerokość, wysokość] w px mapy; drewno: same włókna wzdłuż u (szpary rysuje wektor)
  const SIZE = { stone: [S, S], mud: [S, S], plaster: [S, S], wood: [64, 16] };
  for (const [k, [w, hh]] of Object.entries(SIZE)) {
    const im = IMG[`mt-${k}`];
    if (!im) continue;
    const img = `<image href="${im[2]}" width="${w}" height="${hh}" preserveAspectRatio="none"/>`;
    TEX[k] = true;
    A.DEFS += `<pattern id="at-tx-${k}" patternUnits="userSpaceOnUse" width="${w}" height="${hh}">${img}</pattern>`
      + `<pattern id="at-tx-${k}T" patternUnits="userSpaceOnUse" width="${w}" height="${hh}" patternTransform="matrix(1,.5,-1,.5,0,0)">${img}</pattern>`
      // lico wzdłuż x w rzucie mapy (burty statków): ukos ściany lewej
      + `<pattern id="at-tx-${k}X" patternUnits="userSpaceOnUse" width="${w}" height="${hh}" patternTransform="matrix(1,.5,0,1,0,0)">${img}</pattern>`;
  }
  const h = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const r1 = (v) => Math.round(v * 10) / 10;
  // Nakładka na lico w układzie onL/onR (u w prawo, y = −z): pas od z1 do z2 długości len, krycie op.
  A.atMatTex = (len, z1, z2, kind, seed = 0, op = 1) => {
    if (!TEX[kind] || len < 2 || z2 - z1 < 1) return '';
    const ox = r1(h(seed, 9.1) * S);
    const oy = r1(h(seed, 4.7) * S);
    return `<g transform="translate(${-ox},${-oy})"><rect x="${ox}" y="${r1(oy - z2)}" width="${r1(len)}" height="${r1(z2 - z1)}" fill="url(#at-tx-${kind})"${op < 1 ? ` opacity="${op}"` : ''}/></g>`;
  };
  A.AT_TEX = TEX;
})();
