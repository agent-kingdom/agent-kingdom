'use strict';
// Naparstkowo: flaga-szpilka drużyny (spec §D). Krawiecka szpilka z próbką materiału w barwie drużyny, wyszytym motywem
// dostawcy, wszywką z nazwą modelu (jedyny dozwolony napis w rysunku postaci) i krzyżykami wysiłku (effort).
//   NapRig.banner(o)     flaga wbita w podłogę za postacią (warstwa np-banner, klasa np-flag-planted),
//                        o = { color, vendor, model, effort, tier, hero, seed }
//   NapRig.flagHeld(c)   flaga w dalszej dłoni, w układzie chwytu (kość flagH: oś szpilki pionowo przez (0,0), grot 12 u
//                        niżej wg HELD_TIP); parts/base.js owija ją w .np-flag-held
//   NapRig.flagMotif(vendor, s)  sam wyszyty motyw (dla legendy), środek w (0,0), promień ok. s
//   NapRig.FLAG_MOTIFS   [{ key, pl, en }] słownik ściegów dla legendy (motyw → dostawca)
// Przełączanie kopii (w dłoni w marszu, wbita z opóźnieniem 1,8 s przy pracy, schowana we śnie i w rejsie) robi rig.css.
// Tu tylko wiatr: w marszu płat (z tyłu) unosi się skosem (projektant 6°, pomocnik w truchcie 9°, przy noszeniu 4°),
// a po zatrzymaniu wraca wahadłowo (przejście z odbiciem). Powiewanie to wspólna klasa .cloth ze style.css.
//
// Układ szpilki: grot w (0,0), szpilka w górę (−y). Płat przypięty pod główką, po stronie dir (+1 do przodu, −1 do tyłu).
// W dłoni i wbita flaga ma płat z tyłu, z dala od postaci (w dłoni drzewce odchylone do tyłu, płat nad peleryną),
// żeby wszywka nie chowała się za naparstkiem. Światło z prawej: każdy połysk albo idzie przez gradient z bliźniakiem -m
// (klasy nst, npin, npinb, nbt, nmop, nbr2), albo leży w grupie .np-noflip (rig.css odwraca ją razem z postacią).
// Bez liter i cyfr poza wszywką; bez filtrów; bez cudzych logo (motywy to ściegi hafciarskie).
(() => {
  const R = window.NapRig;
  const D = window.NpDraw;
  if (!R || !D) return;
  const { r2, L, pinked, ell, olP, shade, okColor } = D;
  const SCOPE = 'html:is([data-theme="naparstkowo"], [data-theme-base~="naparstkowo"])';

  const CREAM = '#f8eedb'; // nić haftu
  const TAPE = '#fbf5e6'; // taśma wszywki
  const TAPE_EDGE = '#8a6a4f';
  const INK = '#3a2416'; // napis na wszywce (kontrast z taśmą ok. 13 : 1)
  const CORAL = '#e8705a';
  const PALE = '#d9cbb0';
  const GOLD = '#e0b860';

  // Wymiary (u). pin — długość szpilki od grota do główki; cloth — przypięcie płata pod główką.
  const GEO = {
    hero: { pin: 44.5, w: 1.05, head: 2.05, top: 1.7, W: 12.6, H: 10.6, X: -1.2, motif: [3.5, 4.4], ms: 2.3, thread: 0.4 },
    helper: { pin: 33.1, w: 0.95, head: 1.6, top: 1.3, W: 12.4, H: 7.8, X: -1, motif: [3.1, 3.9], ms: 1.55, thread: 0.34 },
  };
  // Grot pod chwytem (kość flagH). Spec §D mówi 12 u (grot 1,5 u nad ziemią), ale wtedy płat projektanta stoi na wysokości
  // naparstka i chowa się za głową (dalsza dłoń jest za tułowiem). Skrzat trzyma więc szpilkę nisko, jak lancę: płat i
  // wszywka nad naparstkiem, grot nadal pod kolanem.
  // Grot tuż pod pięścią: płat i wszywka stoją wysoko nad naparstkiem i lampką (drzewce odchylone do tyłu, skeleton.js).
  const HELD_TIP = { hero: 3, helper: 0 };
  // Pomocnik ma krótszą szpilkę: odchyla ją o dalsze 16°, żeby wszywka przy szpilce wyszła zza naparstka.
  const HELD_TILT = { hero: 0, helper: -16 };
  const SUNK = 1.2; // grot wbity w deskę
  const PLATE_H = 3.2;

  // ---------- motywy dostawców (wyszywane kremową nicią) ----------
  // Każdy w (0,0), skala s ≈ promień motywu, grubość nici sw. Nigdy litera, nigdy znak firmowy.
  let THREAD = CREAM; // na jasnym płacie nić ciemna (ustawia swatch przed rysowaniem motywu)
  const st = (sw, extra = '') => ` fill="none" stroke="${THREAD}" stroke-width="${r2(sw)}" stroke-linecap="round" stroke-linejoin="round"${extra}`;
  const knot = (x, y, r) => `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(r)}" fill="${THREAD}"/><circle cx="${r2(x)}" cy="${r2(y + r * 0.25)}" r="${r2(r * 0.35)}" fill="#6b4a3a" fill-opacity=".25"/>`;
  const MOTIFS = {
    // kwiatek z sześciu supełków francuskich wokół środkowego
    claude: (s) => Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      return knot(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62, s * 0.24);
    }).join('') + knot(0, 0, s * 0.2),
    // pierścień ściegiem łańcuszkowym: ogniwa wzdłuż okręgu
    codex: (s, sw) => Array.from({ length: 9 }, (_, i) => {
      const a = (i * 360) / 9;
      return `<ellipse cx="0" cy="${r2(-s * 0.72)}" rx="${r2(s * 0.27)}" ry="${r2(s * 0.13)}" transform="rotate(${r2(a)})"${st(sw * 0.85)}/>`;
    }).join(''),
    // dwa romby na krzyżówkę
    gemini: (s, sw) => {
      const rh = (cx) => `M${r2(cx)},${r2(-s * 0.85)} L${r2(cx + s * 0.48)},0 L${r2(cx)},${r2(s * 0.85)} L${r2(cx - s * 0.48)},0 Z`;
      return `<path d="${rh(-s * 0.3)}${rh(s * 0.3)}"${st(sw)}/>`;
    },
    // ścieg piórkowy w łuku do góry: grzbiet i naprzemienne gałązki
    antigravity: (s, sw) => {
      const P = (t) => [(-0.9 + 1.8 * t) * s, (0.55 - 1.5 * t * (1 - t) * 2.2) * s * 0.75];
      let d = '';
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        const [x, y] = P(t);
        const [x2, y2] = P(Math.min(1, t + 0.01));
        const ang = Math.atan2(y2 - y, x2 - x);
        const side = i % 2 ? 1 : -1;
        const bx = x + Math.cos(ang + side * 2.3) * s * 0.36;
        const by = y + Math.sin(ang + side * 2.3) * s * 0.36;
        d += `M${r2(bx)},${r2(by)} L${r2(x)},${r2(y)}`;
      }
      const pts = Array.from({ length: 13 }, (_, i) => P(i / 12));
      return `<path d="M${L(pts)}${d}"${st(sw)}/>`;
    },
    // zygzak ściegiem stebnowym (przerywany jak ścieg za igłą)
    // (płaski i gęsty, żeby nie czytał się jak litera)
    grok: (s, sw) => {
      const pts = Array.from({ length: 10 }, (_, i) => [(-1 + (2 * i) / 9) * s, (i % 2 ? -0.3 : 0.3) * s]);
      return `<path d="M${L(pts)}"${st(sw, ` stroke-dasharray="${r2(s * 0.3)} ${r2(s * 0.08)}"`)}/>`;
    },
    // fala
    deepseek: (s, sw) => `<path d="M${r2(-s)},${r2(s * 0.1)} q${r2(s * 0.25)},${r2(-s * 0.6)} ${r2(s * 0.5)},0 t${r2(s * 0.5)},0 t${r2(s * 0.5)},0 t${r2(s * 0.5)},0"${st(sw)}/>`,
    // trójkąt ściegiem przed igłą
    mistral: (s, sw) => `<path d="M0,${r2(-s * 0.8)} L${r2(s * 0.85)},${r2(s * 0.6)} L${r2(-s * 0.85)},${r2(s * 0.6)} Z"${st(sw)}/>`,
    // pętelka
    llama: (s, sw) => `<path d="M${r2(-s)},${r2(s * 0.55)} C${r2(-s * 0.2)},${r2(s * 0.55)} ${r2(s * 0.55)},${r2(-s * 0.05)} ${r2(s * 0.25)},${r2(-s * 0.6)} C${r2(-s * 0.05)},${r2(-s * 1.05)} ${r2(-s * 0.55)},${r2(-s * 0.3)} ${r2(-s * 0.05)},${r2(s * 0.2)} C${r2(s * 0.3)},${r2(s * 0.55)} ${r2(s * 0.7)},${r2(s * 0.55)} ${r2(s)},${r2(s * 0.42)}"${st(sw)}/>`,
    // supeł (węzeł trójlistny)
    qwen: (s, sw) => {
      const pts = Array.from({ length: 49 }, (_, i) => {
        const t = (i / 48) * Math.PI * 2;
        return [(Math.sin(t) + 2 * Math.sin(2 * t)) * s * 0.29, (Math.cos(t) - 2 * Math.cos(2 * t)) * s * 0.29 - s * 0.12];
      });
      return `<path d="M${L(pts)} Z"${st(sw)}/>`;
    },
    // inny dostawca: kwadracik ściegu krzyżykowego (2×2), nie pojedynczy krzyż, żeby nie czytał się jak litera
    other: (s, sw) => {
      const h = s * 0.25;
      const d = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => {
        const x = i * s * 0.32;
        const y = j * s * 0.32;
        return `M${r2(x - h)},${r2(y - h)} L${r2(x + h)},${r2(y + h)} M${r2(x + h)},${r2(y - h)} L${r2(x - h)},${r2(y + h)}`;
      }).join('');
      return `<path d="${d}"${st(sw)}/>`;
    },
  };
  const FLAG_MOTIFS = [
    { key: 'claude', pl: 'kwiatek z supełków', en: 'flower of knots' },
    { key: 'codex', pl: 'pierścień łańcuszkiem', en: 'chain-stitch ring' },
    { key: 'gemini', pl: 'dwa romby na krzyżówkę', en: 'two crossed diamonds' },
    { key: 'antigravity', pl: 'ścieg piórkowy w łuku', en: 'feather stitch arc' },
    { key: 'grok', pl: 'zygzak stebnówką', en: 'back-stitch zigzag' },
    { key: 'deepseek', pl: 'fala', en: 'wave' },
    { key: 'mistral', pl: 'trójkąt', en: 'triangle' },
    { key: 'llama', pl: 'pętelka', en: 'loop' },
    { key: 'qwen', pl: 'supeł', en: 'knot' },
    { key: 'other', pl: 'krzyżyk (inny dostawca)', en: 'cross (other vendor)' },
  ];
  const motifKey = (vendor) => {
    const v = String(vendor || 'claude').toLowerCase();
    return Object.keys(MOTIFS).find((k) => k !== 'other' && v.includes(k)) || (v.includes('meta') ? 'llama' : 'other');
  };
  const flagMotif = (vendor, s = 2.3, sw = 0.4) => MOTIFS[motifKey(vendor)](s, sw);

  // Jasny płat (np. biała drużyna): kremowa nić zginęłaby na nim, więc haft i fastryga idą ciemną nicią.
  const light = (c) => {
    const v = parseInt(c.slice(1), 16);
    return 0.2126 * (v >> 16) + 0.7152 * ((v >> 8) & 255) + 0.0722 * (v & 255) > 185;
  };

  // ---------- wszywka: nazwa modelu ----------
  // Szerokość napisu w em kapitalików EB Garamond 600 (tabela przybliżona, bez pomiaru w przeglądarce: ten sam wynik
  // przed wczytaniem fontu i w testach). Wielkie litery ~0,72, kapitaliki ~0,6, cyfry 0,5, kropka i spacja 0,26.
  const emOf = (ch) => (/[A-Z]/.test(ch) ? (/[MW]/.test(ch) ? 0.92 : /[IJ]/.test(ch) ? 0.36 : 0.72)
    : /[a-z]/.test(ch) ? (/[mw]/.test(ch) ? 0.76 : /[ijl]/.test(ch) ? 0.3 : 0.58)
      : /\d/.test(ch) ? 0.5 : /[ .,'’]/.test(ch) ? 0.26 : /[-–]/.test(ch) ? 0.34 : ch === '…' ? 0.8 : 0.55);
  const widthOf = (s) => [...s].reduce((w, ch) => w + emOf(ch), 0);
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const FS = 2.3;
  const LEVEL = { minimal: 1, low: 1, medium: 2, high: 3, xhigh: 4, max: 5 };

  function nameOf(vendor, model) {
    if (!model) return '';
    const info = window.modelInfo?.(vendor, model);
    if (info && info.id === null) return '';
    return String(info?.label || model);
  }

  // Wszywka pod próbką: [x0, x1] w układzie płata (x rośnie od szpilki w stronę dir), górna krawędź y0.
  // Zwraca { ol, fill, text }: text leży w .np-noflip i nie jest lustrzany (x podane już ze znakiem dir).
  function plate(name, effort, x0, x1Min, y0, dir) {
    const natural = widthOf(name) * FS;
    const pad = 0.7;
    const fit = Math.max(natural * 0.8, Math.min(natural, x1Min - x0 - 2 * pad));
    const x1 = Math.max(x1Min, x0 + fit + 2 * pad);
    const box = `M${r2(x0 * dir)},${r2(y0)} L${r2(x1 * dir)},${r2(y0)} L${r2(x1 * dir)},${r2(y0 + PLATE_H)} L${r2(x0 * dir)},${r2(y0 + PLATE_H)} Z`;
    const cx = ((x0 + x1) / 2) * dir;
    const lvl = LEVEL[String(effort || '').toLowerCase()] || 0;
    // zakładka przyszyta do próbki (drobne ściegi u góry) i lekko podwinięty dół
    let fill = `<path d="${box}" fill="${TAPE}" stroke="${TAPE_EDGE}" stroke-width=".3" stroke-linejoin="round"/>`
      + `<path d="M${r2((x0 + 0.4) * dir)},${r2(y0 + 0.45)} L${r2((x1 - 0.4) * dir)},${r2(y0 + 0.45)}" stroke="${TAPE_EDGE}" stroke-width=".2" stroke-dasharray=".55 .45" stroke-opacity=".8"/>`
      + `<path d="M${r2(x0 * dir)},${r2(y0 + PLATE_H - 0.35)} L${r2(x1 * dir)},${r2(y0 + PLATE_H - 0.35)}" stroke="#d8c8a6" stroke-width=".3"/>`;
    if (lvl) {
      // pięć krzyżyków wzdłuż dolnej krawędzi: koralowe do poziomu wysiłku, reszta bladą nicią
      const gap = 1.55;
      const h = 0.55;
      const yc = y0 + PLATE_H;
      let path = ['', ''];
      for (let i = 0; i < 5; i++) {
        const x = cx + (i - 2) * gap;
        path[i < lvl ? 0 : 1] += `M${r2(x - h)},${r2(yc - h)} L${r2(x + h)},${r2(yc + h)} M${r2(x + h)},${r2(yc - h)} L${r2(x - h)},${r2(yc + h)}`;
      }
      fill += (path[1] ? `<path d="${path[1]}" stroke="${PALE}" stroke-width=".34" stroke-linecap="round"/>` : '')
        + `<path d="${path[0]}" stroke="${CORAL}" stroke-width=".38" stroke-linecap="round"/>`;
    }
    const inner = x1 - x0 - 2 * pad;
    const tl = natural > inner ? ` textLength="${r2(inner)}" lengthAdjust="spacingAndGlyphs"` : '';
    const ty = y0 + (lvl ? 2.2 : 2.45);
    const text = `<g class="np-noflip"><text class="np-fl-name" x="${r2(cx)}" y="${r2(ty)}" text-anchor="middle" font-family="'EB Garamond', Georgia, serif" font-weight="600" font-variant="small-caps" font-size="${FS}" letter-spacing=".04" fill="${INK}"${tl}>${esc(name)}</text></g>`;
    return { ol: box, fill, text };
  }

  // ---------- szpilka ----------
  // Trzon od yA (dół; ostry grot, gdy sharp) do yB (góra), szerokość w. Status: poor matowy, royal drut z brzozy.
  function shaft(tier, yA, yB, w, sharp) {
    const h = w / 2;
    const tip = sharp ? `M0,${r2(yA)} L${r2(h)},${r2(yA - 2)}` : `M${r2(-h)},${r2(yA)} L${r2(h)},${r2(yA)}`;
    const d = `${tip} L${r2(h)},${r2(yB)} L${r2(-h)},${r2(yB)} L${r2(-h)},${r2(sharp ? yA - 2 : yA)} Z`;
    if (tier === 'royal') {
      // drut do dziergania z brzozy: grubszy, zaokrąglony koniec, słoje wzdłuż osi (symetryczne, więc nie zdradzają strony)
      const k = w * 0.75;
      const dd = sharp
        ? `M0,${r2(yA)} Q${r2(k)},${r2(yA - 0.4)} ${r2(k)},${r2(yA - 2.2)} L${r2(k)},${r2(yB)} L${r2(-k)},${r2(yB)} L${r2(-k)},${r2(yA - 2.2)} Q${r2(-k)},${r2(yA - 0.4)} 0,${r2(yA)} Z`
        : `M${r2(-k)},${r2(yA)} L${r2(k)},${r2(yA)} L${r2(k)},${r2(yB)} L${r2(-k)},${r2(yB)} Z`;
      return { ol: dd, fill: `<path d="${dd}" fill="#e7d3a6" stroke="#8a6a40" stroke-width=".26"/><path d="M0,${r2(yA - 2.6)} L0,${r2(yB + 0.6)}" stroke="#c6a874" stroke-width=".22" stroke-dasharray="3 1.4 .8 1.2"/>` };
    }
    if (tier === 'poor') return { ol: d, fill: `<path d="${d}" fill="#9a958c" stroke="#5f5b54" stroke-width=".22"/>` };
    let s = `<path class="nst" d="${d}" fill="url(#n-st)" stroke="#4f4b45" stroke-width=".14"/>`;
    // polerowana: krótkie odblaski na osi (na środku, więc odbicie ich nie przenosi na lewą krawędź)
    if (tier === 'rich') s += `<path d="M0,${r2(yB + 1.5)} L0,${r2(yB + 7)} M0,${r2(yB + 11)} L0,${r2(yB + 13)}" stroke="#ffffff" stroke-width="${r2(w * 0.24)}" stroke-opacity=".8" stroke-linecap="round"/>`;
    return { ol: d, fill: s };
  }

  // Połysk po prawej stronie główki: grupa .np-noflip z przezroczystym kółkiem wielkości główki, więc odwraca się wokół
  // środka główki i w postaci odbitej blask dalej jest po prawej.
  const glint = (y, r, spots) => `<g class="np-noflip"><circle cy="${r2(y)}" r="${r2(r)}" fill="none"/>${spots}</g>`;
  function head(tier, hero, y, r) {
    const c = `cy="${r2(y)}"`;
    if (tier === 'poor') {
      // drewniany koralik z dziurką od nici
      return `<circle ${c} r="${r2(r)}" fill="#94613d" stroke="#4a2f1c" stroke-width=".35"/>`
        + `<ellipse cy="${r2(y - r * 0.82)}" rx="${r2(r * 0.32)}" ry="${r2(r * 0.14)}" fill="#3e2716"/>`
        + glint(y, r, `<ellipse cx="${r2(r * 0.4)}" cy="${r2(y - r * 0.3)}" rx="${r2(r * 0.22)}" ry="${r2(r * 0.34)}" fill="#c99067" fill-opacity=".7"/>`);
    }
    if (tier === 'royal') {
      // perła: mleczna kula z różowym połyskiem i cieniem od spodu
      return `<circle ${c} r="${r2(r * 1.05)}" fill="#f3ede4" stroke="#9a8b7a" stroke-width=".3"/>`
        + `<path d="M${r2(-r * 0.95)},${r2(y + r * 0.1)} A${r2(r * 1.02)},${r2(r * 1.02)} 0 0,0 ${r2(r * 0.95)},${r2(y + r * 0.1)} A${r2(r * 1.2)},${r2(r * 0.9)} 0 0,1 ${r2(-r * 0.95)},${r2(y + r * 0.1)} Z" fill="#c9bcb0" fill-opacity=".55"/>`
        + glint(y, r, `<ellipse cx="${r2(r * 0.38)}" cy="${r2(y - r * 0.38)}" rx="${r2(r * 0.3)}" ry="${r2(r * 0.22)}" fill="#ffffff"/><ellipse cx="${r2(-r * 0.3)}" cy="${r2(y + r * 0.45)}" rx="${r2(r * 0.42)}" ry="${r2(r * 0.16)}" fill="#f2c9cf" fill-opacity=".7"/>`);
    }
    const cls = hero ? 'npin' : 'npinb';
    const stroke = hero ? '#8c3f31' : '#6b4a1e';
    if (tier === 'rich') {
      // szklana fasetowana: ośmiokąt i trzy blaski na ściankach
      const pts = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4 + Math.PI / 8) * r * 1.05, y + Math.sin((i * Math.PI) / 4 + Math.PI / 8) * r * 1.05]);
      return `<path class="${cls}" d="M${L(pts)} Z" fill="url(#n-${hero ? 'pin' : 'pinb'})" stroke="${stroke}" stroke-width=".35" stroke-linejoin="round"/>`
        + `<path d="M${r2(-r * 0.55)},${r2(y - r * 0.2)} L0,${r2(y - r * 0.55)} L${r2(r * 0.55)},${r2(y - r * 0.2)} L0,${r2(y + r * 0.35)} Z" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width=".18"/>`
        + glint(y, r, `<path d="${ell([[r * 0.42, y - r * 0.45, r * 0.18, r * 0.12], [r * 0.62, y + r * 0.1, r * 0.1], [-r * 0.1, y - r * 0.72, r * 0.1]])}" fill="#ffffff"/>`);
    }
    return `<circle class="${cls}" ${c} r="${r2(r)}" fill="url(#n-${hero ? 'pin' : 'pinb'})" stroke="${stroke}" stroke-width=".4"/>`;
  }

  // ---------- płat ----------
  // Kształt w układzie „do przodu” (x od szpilki), potem lustro przez znak dir. free — wolne krawędzie (brzeg statusu).
  function cloth(g, hero, dir) {
    const { W, H, X } = g;
    const m = (pts) => pts.map(([x, y]) => [x * dir, y]);
    if (hero) {
      const edges = [[[X + W, 0], [X + W, H]], [[X + W, H], [X, H]]];
      return { corner: [[X, 0], [X + W, 0]], edges, m, close: [X, H] };
    }
    const edges = [[[X, 0], [X + W, H / 2]], [[X + W, H / 2], [X, H]]];
    return { corner: [[X, 0]], edges, m, close: [X, H] };
  }

  const clothPart = R.paintProp ? R.paintProp('flagCloth', (c) => c.npCloth.replace(/__T__/g, c.team).replace(/__TD__/g, c.teamD)) : null;
  const clothP = (svg, team, teamD) => (clothPart ? clothPart({ team, teamD, npCloth: svg.split(team).join('__T__').split(teamD).join('__TD__') }) : svg);

  // Próbka (projektant) albo proporczyk (pomocnik) z brzegiem statusu, motywem, guzikiem i wszywką.
  function swatch({ team, teamD, tier, hero, vendor, model, effort, seed }, dir) {
    const g = GEO[hero ? 'hero' : 'helper'];
    const { W, H, X } = g;
    const geo = cloth(g, hero, dir);
    const poor = tier === 'poor';
    // obrys płata: brzeg ząbkowany nożycami (albo prosty u ubogich, z frędzlami)
    const free = geo.edges.map(([a, b]) => (poor ? [b] : pinked(a, b, 1.4, hero ? -0.8 : -0.7)));
    const pts = geo.m([...geo.corner, ...free.flat()]);
    const d = `M${L(pts)} Z`;
    // płat z filcu malowany jak część (NapRig.paintProp: faktura i fałdy w malunku, barwa drużyny przez maskę -t);
    // bez malunku płaska barwa z gradientem n-fd
    let fill = clothP(`<path d="${d}" fill="${team}" stroke="${teamD}" stroke-width="${hero ? 1 : 0.9}" stroke-linejoin="round" paint-order="stroke"/><path d="${d}" fill="url(#n-fd)"/>`, team, teamD);
    // fastryga wzdłuż brzegu (nie u ubogich: ich próbka jest postrzępiona)
    if (!poor) {
      const bast = hero
        ? `M${r2(1.3 * dir)},1.3 L${r2((X + W - 1.8) * dir)},1.3 L${r2((X + W - 1.8) * dir)},${r2(H - 1.8)} L${r2(1.3 * dir)},${r2(H - 1.8)} Z`
        : `M${r2(1.5 * dir)},1.75 L${r2(8.4 * dir)},3.9 L${r2(1.5 * dir)},6.05`;
      fill += `<path d="${bast}" fill="none" stroke="${light(team) ? '#6b4a3a' : CREAM}" stroke-width="${hero ? 0.42 : 0.36}" stroke-dasharray="1.1 .8" stroke-opacity=".85"/>`;
    }
    if (tier === 'rich' || tier === 'royal') fill += `<path d="${d}" fill="none" stroke="${GOLD}" stroke-width=".5" stroke-linejoin="round"/>`;
    if (poor) {
      // frędzle nitek co 0,7 u na wolnych krawędziach i łata z innego płótna
      const fr = geo.edges.map(([a, b]) => {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const nx = (b[1] - a[1]) / len;
        const ny = -(b[0] - a[0]) / len;
        let s = '';
        for (let i = 0, n = Math.floor(len / 0.7); i <= n; i++) {
          const t = i / n;
          const k = 0.5 + 0.55 * (((seed * 7 + i * 13) % 5) / 4);
          const x = a[0] + (b[0] - a[0]) * t;
          const y = a[1] + (b[1] - a[1]) * t;
          const sway = ((i % 3) - 1) * 0.18;
          s += `M${r2(x * dir)},${r2(y)} l${r2((nx * k + sway) * dir)},${r2(ny * k)}`;
        }
        return s;
      }).join('');
      fill += `<path d="${fr}" stroke="${shade(team, 0.18)}" stroke-width=".26" stroke-linecap="round"/>`;
      const px = hero ? X + W - 4.6 : X + 5.2;
      const py = hero ? H - 4.2 : 3.2;
      const pw = hero ? 3.2 : 2.4;
      const ph = hero ? 2.8 : 2;
      const patch = `M${r2(px * dir)},${r2(py)} L${r2((px + pw) * dir)},${r2(py + 0.2)} L${r2((px + pw - 0.1) * dir)},${r2(py + ph)} L${r2((px - 0.1) * dir)},${r2(py + ph - 0.15)} Z`;
      fill += `<path d="${patch}" fill="#c7b594" stroke="#6a5640" stroke-width=".22" stroke-dasharray=".5 .35"/><path d="${patch}" fill="url(#n-fd)"/>`;
    }
    if (tier === 'royal') {
      // koronka z serwetki wzdłuż dolnego brzegu: półkola z dziurkami
      const [a, b] = geo.edges[geo.edges.length - 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(3, Math.round(len / 1.4));
      const ux = (b[0] - a[0]) / len;
      const uy = (b[1] - a[1]) / len;
      const nx = uy;
      const ny = -ux;
      let lace = '';
      const holes = [];
      for (let i = 0; i < n; i++) {
        const t0 = (i / n) * len;
        const t1 = ((i + 1) / n) * len;
        const p0 = [a[0] + ux * t0 - nx * 0.5, a[1] + uy * t0 - ny * 0.5];
        const p1 = [a[0] + ux * t1 - nx * 0.5, a[1] + uy * t1 - ny * 0.5];
        const mid = [(p0[0] + p1[0]) / 2 + nx * 0.2, (p0[1] + p1[1]) / 2 + ny * 0.2];
        lace += `M${r2(p0[0] * dir)},${r2(p0[1])} A.72,.72 0 0,${dir > 0 ? 0 : 1} ${r2(p1[0] * dir)},${r2(p1[1])}`;
        holes.push([mid[0] * dir, mid[1], 0.2]);
      }
      fill += `<path d="${lace}" fill="#fbf7ee" stroke="#b9ab94" stroke-width=".2"/><path d="${ell(holes)}" fill="${teamD}" fill-opacity=".55"/>`;
    }
    // motyw dostawcy w środku płata od strony szpilki
    THREAD = light(team) ? '#5a3a2a' : CREAM;
    fill += `<g transform="translate(${r2(g.motif[0] * dir)},${g.motif[1]})">${flagMotif(vendor, g.ms, g.thread)}</g>`;
    THREAD = CREAM;
    // szpilka przechodzi przez płat: krótki odcinek trzonu na wierzchu
    fill += hero
      ? '<path class="nst" d="M-.45,1.9 L.45,1.9 L.45,7.4 L-.45,7.4 Z" fill="url(#n-st)" stroke="#4f4b45" stroke-width=".22"/>'
      : '<path class="nst" d="M-.42,1.5 L.42,1.5 L.42,6.3 L-.42,6.3 Z" fill="url(#n-st)" stroke="#4f4b45" stroke-width=".2"/>';
    // guzik projektanta: zwykły (modest), z masy perłowej (rich), złoty (royal); ubogi go zgubił
    if (hero && !poor) {
      const bx = (X + W * 0.72) * dir;
      const by = H * 0.6;
      const r = 1.35;
      if (tier === 'rich' || tier === 'royal') {
        const gold = tier === 'royal';
        const hh = r * 0.2;
        const k = r * 0.11;
        fill += `<circle class="${gold ? 'nbr2' : 'nmop'}" cx="${r2(bx)}" cy="${r2(by)}" r="${r2(r * 0.9)}" fill="url(#n-${gold ? 'br2' : 'mop'})" stroke="${gold ? '#7a5420' : '#9a90a8'}" stroke-width=".24"/>`
          + `<circle cx="${r2(bx)}" cy="${r2(by)}" r="${r2(r * 0.55)}" fill="none" stroke="${gold ? '#a77a2c' : '#c8bfd4'}" stroke-width=".16"/>`
          + `<path d="${ell([[bx - hh, by - hh, k], [bx + hh, by - hh, k], [bx - hh, by + hh, k], [bx + hh, by + hh, k]])}" fill="${gold ? '#5a3c12' : '#6f6680'}" fill-opacity=".75"/>`;
      } else fill += D.btnFig(bx, by, r, teamD);
    }
    let ol = d;
    let text = '';
    const name = nameOf(vendor, model);
    if (name) {
      // wszywka pod próbką; u pomocnika pod skrajem proporczyka przy szpilce
      const p = plate(name, effort, X, X + W, H + 0.15, dir); // ząbki brzegu zachodzą na zakładkę
      fill = p.fill + fill; // górna zakładka chowa się pod próbką
      ol += p.ol;
      text = p.text;
    }
    return { ol, fill, text };
  }

  // Cała flaga w układzie szpilki: grot w (0,0) (albo wbity: widać od −sunk w górę), płat po stronie dir.
  let seq = 0;
  function pinFlag(o, { dir, sunk = 0, cls = '', pin = 0 }) {
    const hero = o.hero !== false;
    const g = GEO[hero ? 'hero' : 'helper'];
    const tier = ['poor', 'modest', 'rich', 'royal'].includes(o.tier) ? o.tier : 'modest';
    const team = okColor(o.color || o.team);
    const teamD = o.teamD || shade(team, -0.42);
    const seed = Number(o.seed) || 0;
    const len = pin || g.pin;
    const top = -len;
    const kink = -len * (2 / 3); // ubogi: załom 2° na 2/3 długości od grota
    const yA = -sunk;
    const lower = tier === 'poor' ? shaft(tier, yA, kink - 0.3, g.w, !sunk) : shaft(tier, yA, top, g.w, !sunk);
    const upper = tier === 'poor' ? shaft(tier, kink, top, g.w, false) : null;
    const sw = swatch({ team, teamD, tier, hero, vendor: o.vendor, model: o.model, effort: o.effort, seed }, dir);
    const hr = tier === 'royal' ? g.head * 0.95 : g.head;
    const hy = top - hr * 0.55;
    const delay = -(((seed * 0.731 + ++seq * 0.377) % 1.8)).toFixed(2);
    const clothG = (body) => `<g transform="translate(0,${r2(top + g.top)})"><g class="np-fl-lean"><g class="cloth" style="animation-delay:${delay}s">${body}</g></g></g>`;
    // obrys z daleka szpilki najpierw, potem wypełnienia; obrys płata w tej samej grupie .cloth co płat (jedna
    // animacja falowania na flagę zamiast dwóch)
    const olHead = `M${r2(-hr)},${r2(hy)}a${r2(hr)},${r2(hr)} 0 1,0 ${r2(2 * hr)},0a${r2(hr)},${r2(hr)} 0 1,0 ${r2(-2 * hr)},0`;
    const bendT = upper ? `rotate(${2 * dir},0,${r2(kink)})` : '';
    const upperG = (inner) => (bendT ? `<g transform="${bendT}">${inner}</g>` : inner);
    const ol = `<g class="np-ol">${olP(lower.ol)}${upperG(olP((upper ? upper.ol : '') + olHead))}</g>`;
    const fill = lower.fill
      + upperG(`${upper ? upper.fill : ''}${clothG(`<g class="np-ol">${olP(sw.ol)}</g>${sw.fill}${sw.text}`)}${head(tier, hero, hy, hr)}`);
    return `<g class="std np-fl np-fl-${tier}${cls ? ` ${cls}` : ''}">${ol}${fill}</g>`;
  }

  // ---------- API ----------
  // Wbita: x −8,5 u za stopami, pochylona −4° (główka do tyłu), grot 1,2 u w desce; dziurka i cień na podłodze.
  // Szpilka wbita jest dłuższa niż w dłoni: wszywka wisi nad naparstkiem z lampką (−41,5 u) także wtedy, gdy postać
  // przy pracy cofa korzeń albo pochyla się ku fladze (tekst modelu to jedyny napis, ma go być widać zawsze).
  const PLANT_PIN = { hero: 60, helper: 56 };
  function banner(o = {}) {
    const x = -8.5;
    const shadowLen = o.hero === false ? 7 : 9;
    const floor = `<path d="M${x},.05 L${r2(x - shadowLen)},1.5 L${r2(x - shadowLen)},1.95 L${x},.4 Z" fill="rgba(58,36,30,.16)"/>`
      + `<ellipse cx="${r2(x - shadowLen - 2.4)}" cy="1.75" rx="3.4" ry=".75" fill="rgba(58,36,30,.12)"/>`
      + `<ellipse cx="${x}" cy=".15" rx=".9" ry=".3" fill="rgba(58,36,30,.45)"/>`;
    return `<g class="np-flag-planted">${floor}<g transform="translate(${x},0) rotate(-4)">${pinFlag(o, { dir: -1, sunk: SUNK, pin: PLANT_PIN[o.hero === false ? 'helper' : 'hero'] })}</g></g>`;
  }
  // W dłoni: chwyt w (0,0), oś szpilki wzdłuż kości flagH, grot HELD_TIP niżej; płat z tyłu: w marszu wlecze się za
  // postacią jak na wietrze od czoła (przy płacie z przodu skrzat wyglądał, jakby szedł tyłem).
  function flagHeld(c = {}) {
    const kind = c.hero === false ? 'helper' : 'hero';
    return `<g transform="rotate(${HELD_TILT[kind]}) translate(0,${HELD_TIP[kind]})">${pinFlag({ ...c, color: c.team || c.color }, { dir: -1 })}</g>`;
  }

  // Wiatr w marszu: skos płata z przejściem wahadłowym (stałe reguły, wstrzykiwane raz).
  function css() {
    if (typeof document === 'undefined' || document.getElementById('np-flag-css')) return;
    const st = document.createElement('style');
    st.id = 'np-flag-css';
    const H = `${SCOPE} .w .np-rig .np-flag-held .np-fl-lean`;
    // Płat schowanej kopii nie faluje (w marszu wbita, przy pracy ta w dłoni): visibility nie zatrzymuje animacji.
    st.textContent = `${SCOPE} .w:not(.act-walk, .act-carry, [data-role="carrier"]) .np-flag-held .cloth, `
      + `${SCOPE} .w:is(.act-walk, .act-carry, [data-role="carrier"]):not(.act-sail) .np-flag-planted .cloth, `
      + `${SCOPE} .w.act-camp .np-flag-planted .cloth { animation: none; }\n`
      + `${SCOPE} .w.act-walk .np-rig .np-flag-held .np-fl-lean { transform: skewY(6deg); }\n`
      + `${SCOPE} .w.act-walk:not(.hero) .np-rig .np-flag-held .np-fl-lean { transform: skewY(9deg); }\n`
      + `${SCOPE} .w.act-carry .np-rig .np-flag-held .np-fl-lean { transform: skewY(4deg); }\n`
      + `@media (prefers-reduced-motion: no-preference) { ${H} { transition: transform .6s cubic-bezier(.3,1.6,.5,1); } }\n`;
    document.head.append(st);
  }
  css();

  Object.assign(R, { banner, flagHeld, flagMotif, FLAG_MOTIFS, flagMotifKey: motifKey });
})();
