'use strict';
// Ateny: budowy zadań (window.Structures.<typ>) w Atenach ok. 410 p.n.e. Styl stoi na Antyku (base: 'antyk'), więc
// moduły Antyku są już w window.Structures, a ten plik podmienia je kawałek po kawałku:
//   statue   — Posąg Ateny w kroju Partenos z marmuru: peplos z przewieszką, egida z gorgoneionem, hełm attycki,
//              Nike w prawej dłoni, lewa na tarczy, za tarczą wąż; od p 0,9 malowanie (meander i sowa w kolorze drużyny)
//   temple   — świątynia jońska na wzór Erechtejonu: sześć kolumn jońskich od frontu (+x), Portyk Kor przy tylnym
//              końcu długiej ściany (+y), fryz z ciemnego wapienia z białymi postaciami, dach z płyt marmuru
//   trireme  — trirema na pochylni budowana od skorupy: stępka, stewy, pasy poszycia z kołkami czopów, potem wręgi
//              i belki, pokład, wysięgnik i furty, smoła z miltosem i okiem, części i żagiel z ships.js (sowa drużyny)
//   fort     — Brama Dipylon w murze Temistoklesa: dwie wieże, cofnięta podwójna brama z wrotami okutymi brązem,
//              dziedziniec, brama wewnętrzna; cokół z wieloboków ze stelami wmurowanymi bokiem, cegła suszona pod tynkiem
//   catapult — żółw taranowy: szopa na sześciu pełnych kołach, dach z desek pod surowymi skórami, taran z głowicą
//              z brązu na linach z kalenicy; przy pracy wysunięta część pnia kołysze się wzdłuż osi (swing)
//   decor    — plac budowy: grecki żuraw (dwunóg, krążek, kołowrót z czterema drągami), ciosy z guzami do lin,
//              klamry i tygielek z ołowiem zamiast zaprawy (mur na sucho), narzędzia kamieniarza, stół architekta
//              z rzutem na bielonej desce i modelem kapitelu (paradeigma)
//   theater, stoa — rysunki Antyku przez wrapper: każdy daszek Λ w tuszu drużyny staje się sową z tetradrachmy
//              (biblia §5.10); na skene teatru palmety zamiast daszków
//   lot      — zostaje z Antyku.
// Zasady (CONTRACT §5): plac 4×4 skalowany o s/4; plan leży płasko, bez jasnych półprzezroczystych brył; p = 0,18 +
// 0,82 × postęp; definicje w tym samym napisie co budowla (id `${id}-at-…`) albo w decor.back (`at-st-…`); trirema,
// brama i żółw nie mają własnych definicji (biorą at-sh-*, at-kit-*, at-mon-* i definicje rdzenia z A.DEFS).
// Sowa, tusz i flagi: A.atOwl, A.atInk, A.flag, A.standard z monument.js; gdy ich brak — zapas z tego pliku.
// Gdy brak części Aten (ships.js: A.atSail, A.atShipParts; places/kit.js: AtKit), trirema i brama rysują się
// jak w Antyku, przez ten sam wrapper z sową (antykDraw).
(() => {
  const S = window.Structures;
  if (!S || !window.Art) return;
  const BASE = { ...S }; // moduły Antyku (fort, catapult, trireme, statue, theater, temple, stoa, decor, lot)

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shadeHex = (hex, amt) => window.Art.shade(hex, amt);
  const lum = (hex) => { const v = parseInt(hex.slice(1), 16); return (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255; };
  const mark = (color) => (lum(color) > 0.62 ? '#4a2c14' : '#f3e5c4');
  const inkOf = (color) => (typeof window.Art.atInk === 'function' ? window.Art.atInk(color) : mark(color));
  const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const f1 = (v) => Math.round(v * 10) / 10;
  const f2 = (v) => Math.round(v * 100) / 100;

  // Paleta Aten (biblia §1.3).
  const PEN = '#ece6d8'; // marmur pentelicki
  const HYM = ['#b2b6b4', '#bcc0be', '#c6cac7']; // marmur hymettyjski (stopnie)
  const BLUE = '#2f4f74'; // błękit egipski
  const RED = '#9b3a26'; // czerwień hematytowa
  const OCHRE = '#c8963c';
  const GILT = '#d9b25d';
  const SEPIA = '#3a2d24';
  const ELEUS = '#4d4a47'; // wapień eleuzyński (tło fryzu)

  // ---------- sowa ateńska (biblia §8.6) ----------
  const OWL_BODY = 'M-1.9,-2.2 C-3.9,-1.2 -4.6,1.6 -4.0,3.9 L-6.4,6.9 L-2.7,6.1 C-1.4,6.9 0.9,7.1 2.3,6.3 C3.9,5.3 4.5,2.7 3.9,0.4 C3.5,-1.2 2.7,-2.2 1.7,-2.6 Z';
  const OWL_HEAD = 'M-2.1,-4.3 C-2.1,-6.5 -0.6,-7.4 1.0,-7.4 C2.6,-7.4 4.1,-6.5 4.1,-4.3 C4.1,-2.6 2.8,-1.4 1.0,-1.4 C-0.8,-1.4 -2.1,-2.6 -2.1,-4.3 Z';
  // Zapas, gdy monument.js nie dał jeszcze A.atOwl: ten sam rysunek w polu −10…10 (tusz ink, wycięcia w kolorze cut).
  function owlInk(ink, cut, { sprig = false } = {}) {
    return `<path d="${OWL_BODY}" fill="${ink}"/><path d="${OWL_HEAD}" fill="${ink}"/>`
      + `<circle cx="-.25" cy="-4.5" r="1.2" fill="${cut}"/><circle cx="2.25" cy="-4.5" r="1.2" fill="${cut}"/>`
      + `<circle cx="-.1" cy="-4.5" r=".5" fill="${ink}"/><circle cx="2.4" cy="-4.5" r=".5" fill="${ink}"/>`
      + `<path d="M.55,-3.3 L1.45,-3.3 L1.0,-2.3 Z" fill="${cut}"/>`
      + `<path d="M-2.9,-.2 C-2.5,2.0 -1.9,3.9 -.6,5.4" fill="none" stroke="${cut}" stroke-width=".65" stroke-linecap="round"/>`
      + `<path d="M.9,.3 q.7,.6 1.4,0 M.6,2.0 q.7,.6 1.4,0 M1.3,3.7 q.6,.5 1.2,0" fill="none" stroke="${cut}" stroke-width=".45" stroke-linecap="round" opacity=".8"/>`
      + `<path d="M.4,6.7 V7.9 M1.9,6.5 V7.7" stroke="${ink}" stroke-width=".8" stroke-linecap="round"/>`
      + (sprig ? `<path d="M-7.6,-1.2 L-4.9,-6.6" stroke="${ink}" stroke-width=".5"/><path d="M-6.9,-2.6 c-1.4,-.4 -2,-1.4 -1.9,-2.2 c1,.1 1.8,.9 1.9,2.2 Z M-5.9,-4.5 c1.3,-.6 2.3,-.4 2.6,.2 c-.8,.6 -1.9,.6 -2.6,-.2 Z M-5.5,-5.4 c-1.2,-.7 -1.6,-1.7 -1.4,-2.4 c1,.3 1.5,1.2 1.4,2.4 Z" fill="${ink}"/>` : '');
  }
  const owlOf = (ink, cut, o) => (typeof window.Art.atOwl === 'function' ? window.Art.atOwl(ink, cut, o) : owlInk(ink, cut, o));
  // Sowa malowana w kolorze drużyny na jasnym tle (tarcza posągu): obrys, źrenice, dziób i nogi w sepii, jak rytowanie
  // na wazie czarnofigurowej (biblia §4.1) — bez obrysu sowa kremowej drużyny znika na marmurze. bg — barwa tła.
  // Najpierw A.atOwl z obrysem (monument.js), żeby sowa była wszędzie ta sama; owlPainted to zapas.
  const owlOnLight = (fill, bg) => {
    if (typeof window.Art.atOwl === 'function') {
      try { return window.Art.atOwl(fill, bg, { edge: true }); } catch (e) { /* zapas niżej */ }
    }
    return owlPainted(fill, bg);
  };
  function owlPainted(fill, bg) {
    return `<path d="${OWL_BODY}" fill="${fill}" stroke="${SEPIA}" stroke-width=".55" stroke-linejoin="round"/><path d="${OWL_HEAD}" fill="${fill}" stroke="${SEPIA}" stroke-width=".55"/>`
      + `<circle cx="-.25" cy="-4.5" r="1.2" fill="${bg}" stroke="${SEPIA}" stroke-width=".3"/><circle cx="2.25" cy="-4.5" r="1.2" fill="${bg}" stroke="${SEPIA}" stroke-width=".3"/>`
      + `<circle cx="-.1" cy="-4.5" r=".5" fill="${SEPIA}"/><circle cx="2.4" cy="-4.5" r=".5" fill="${SEPIA}"/>`
      + `<path d="M.55,-3.3 L1.45,-3.3 L1.0,-2.3 Z" fill="${SEPIA}"/>`
      + `<path d="M-2.9,-.2 C-2.5,2.0 -1.9,3.9 -.6,5.4" fill="none" stroke="${SEPIA}" stroke-width=".55" stroke-linecap="round"/>`
      + `<path d="M.9,.3 q.7,.6 1.4,0 M.6,2.0 q.7,.6 1.4,0 M1.3,3.7 q.6,.5 1.2,0" fill="none" stroke="${SEPIA}" stroke-width=".4" stroke-linecap="round" opacity=".8"/>`
      + `<path d="M.4,6.7 V7.9 M1.9,6.5 V7.7" stroke="${SEPIA}" stroke-width=".8" stroke-linecap="round"/>`;
  }

  // ---------- usuwanie lambdy z rysunków Antyku (biblia §5.10) ----------
  // Daszek Λ w tuszu drużyny (na sztandarach ścian, tarczach murów, żaglu, w zapasowych flagach Antyku) to ścieżka
  // `<path d="M x,y L x,y L x,y" fill="none" stroke="#f3e5c4|#4a2c14" …/>`. Zamieniamy ją na sowę o wysokości
  // 1,25 daszka, w środku ciężkości trzech punktów; tusz z koloru drużyny, wycięcia w kolorze drużyny (płótno).
  const NUM = '-?\\d+(?:\\.\\d+)?(?:e-?\\d+)?';
  const DASZEK = new RegExp(`<path d="M(${NUM}),(${NUM}) L(${NUM}),(${NUM}) L(${NUM}),(${NUM})" fill="none" stroke="(?:#f3e5c4|#4a2c14)"[^>]*/>`, 'g');
  const OWL_H = 15.3; // wysokość rysunku sowy w polu −10…10
  function owlize(svg, color) {
    if (typeof svg !== 'string' || !svg) return svg;
    return svg.replace(DASZEK, (m, ...g) => {
      const [x1, y1, x2, y2, x3, y3] = g.slice(0, 6).map(Number);
      const h = Math.max(y1, y3) - y2;
      if (!(h > 0.5) || !(x1 < x2 && x2 < x3) || Math.abs(y1 - y3) > h * 0.5) return m;
      const k = (1.25 * h) / OWL_H;
      return `<g transform="translate(${f2((x1 + x2 + x3) / 3)},${f2((y1 + y2 + y3) / 3)}) scale(${Math.round(k * 1000) / 1000}) translate(.95,-.25)">${owlOf(inkOf(color), color)}</g>`;
    });
  }
  // Na skene teatru Antyku malowane płyciny mają jasny daszek na błękicie w karmazynowej ramie — jak lambda.
  // Zamieniamy go na palmetę (anthemion) tej samej barwy.
  const SKENE = new RegExp(`<path d="M(${NUM}),(${NUM}) L(${NUM}),(${NUM}) L(${NUM}),(${NUM})" fill="none" stroke="#e6dccb" stroke-width=".8"/>`, 'g');
  function skenePalmettes(svg) {
    if (typeof svg !== 'string') return svg;
    return svg.replace(SKENE, (m, ...g) => {
      const [x1, y1, x2, y2, x3] = g.slice(0, 5).map(Number);
      if (!(x1 < x2 && x2 < x3)) return m;
      const u = f1(x2);
      const b = f1(y1 + 0.6);
      const r = (dx, dy) => `M${u},${b} Q${f1(u + dx * 0.3)},${f1(b + dy * 0.55)} ${f1(u + dx)},${f1(b + dy)}`;
      return `<path d="${r(-3, -4.8)}${r(-1.6, -6.8)}M${u},${b} L${u},${f1(b - 7.8)}${r(1.6, -6.8)}${r(3, -4.8)}" fill="none" stroke="#e6dccb" stroke-width=".75" stroke-linecap="round"/>`
        + `<path d="M${f1(u - 2.4)},${f1(b + 0.9)} Q${u},${f1(b - 1)} ${f1(u + 2.4)},${f1(b + 0.9)}" fill="none" stroke="#e6dccb" stroke-width=".7"/><circle cx="${u}" cy="${f1(b - 8.4)}" r=".7" fill="#e6dccb"/>`;
    });
  }

  // ---------- kamień budów: ciosy, płyty, gruz (kopie z antyk/structures.js) ----------
  const CH = 9; // wysokość warstwy ciosów w px
  // Malowane faktury materiałów (A.atMatTex z art.js: wapień ze śladami dłuta, cegła suszona, tynk) pod spoinami
  // lic; bez nich lico zostaje gładkie jak dotąd.
  const matTex = (...a) => (typeof window.Art.atMatTex === 'function' ? window.Art.atMatTex(...a) : '');
  // Lico ściany w układzie onL/onR (u w prawo wzdłuż ściany, y = −z). soft — marmur: spoiny cieńsze i jaśniejsze
  // (ciosy marmuru dopasowywano na styk, spoin prawie nie widać).
  function ashlarFace(len, z1, z2, seed, lit, soft = false) {
    if (len < 8 || z2 - z1 < 4) return '';
    let bed = '';
    let head = '';
    let hi = '';
    let lt = '';
    let dk = '';
    let row = 0;
    for (let z = z1; z < z2 - 0.5; z += CH, row++) {
      const zt = Math.min(z2, z + CH);
      if (zt < z2 - 0.5) bed += `M0,${f1(-zt)}H${f1(len)}`;
      if (zt - z > 3) hi += `M0,${f1(-zt + 1)}H${f1(len)}`;
      let u = -hash(seed + row * 1.7, 5) * 20;
      for (let i = 0; i < 40; i++) {
        const bl = (soft ? 22 : 17) + hash(seed * 3.1 + row, i + 0.5) * 13;
        const a = Math.max(0, u);
        const b = Math.min(len, u + bl);
        const t = hash(seed + row * 7.3, i + 11);
        if (b - a > 3) {
          const r = `M${f1(a + 0.6)},${f1(-z - 0.4)}H${f1(b - 0.6)}V${f1(-zt + 1.4)}H${f1(a + 0.6)}Z`;
          if (t > 0.74) lt += r;
          else if (t < 0.24) dk += r;
        }
        u += bl;
        if (u >= len - 3) break;
        if (u > 3) head += `M${f1(u)},${f1(-z)}V${f1(-zt)}`;
      }
    }
    const k = soft ? 0.55 : 1;
    return matTex(len, z1, z2, 'stone', seed, soft ? 0.5 : 0.9) + (lt ? `<path d="${lt}" fill="rgba(255,248,228,${f2((0.1 + lit * 0.05) * k)})"/>` : '')
      + (dk ? `<path d="${dk}" fill="rgba(70,46,20,${f2(0.1 * k)})"/>` : '')
      + (hi ? `<path d="${hi}" stroke="rgba(255,248,228,${f2((0.12 + lit * 0.16) * k)})" stroke-width=".8" fill="none"/>` : '')
      + (bed ? `<path d="${bed}" stroke="rgba(66,44,20,${f2(0.36 * k)})" stroke-width="${soft ? 0.7 : 0.9}" fill="none"/>` : '')
      + (head ? `<path d="${head}" stroke="rgba(66,44,20,${f2(0.3 * k)})" stroke-width="${soft ? 0.6 : 0.8}" fill="none"/>` : '');
  }

  // Wierzch płyty (posadzka z płyt, 'slab') albo rdzeń z gruzu w obramowaniu z ciosów ('core').
  function slabTop(K, x, y, w, d, z, seed = 0, mode = 'slab') {
    const { I, n1 } = K;
    const P = (a, b) => { const q = I(a, b, z); return `${n1(q[0])},${n1(q[1])}`; };
    const st = 0.42;
    let s = '';
    let jn = '';
    let hl = '';
    const rows = Math.max(1, Math.round(d / st));
    const sy = d / rows;
    if (mode === 'slab') {
      for (let j = 1; j < rows; j++) { jn += `M${P(x, y + j * sy)}L${P(x + w, y + j * sy)}`; hl += `M${P(x + 0.02, y + j * sy + 0.025)}L${P(x + w, y + j * sy + 0.025)}`; }
      for (let j = 0; j < rows; j++) {
        const off = (j % 2 ? 0.5 : 0) * st + hash(seed, j) * 0.1;
        for (let u = x + off + st * 0.6; u < x + w - 0.08; u += st * (0.8 + hash(seed + j, u) * 0.5)) jn += `M${P(u, y + j * sy)}L${P(u, y + (j + 1) * sy)}`;
      }
      let lt = '';
      let dk = '';
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < 3; i++) {
          const t = hash(seed + i * 5, j + 3);
          const u = x + hash(seed + j, i * 7) * (w - st);
          const q = `M${P(u, y + j * sy)}L${P(u + st * 0.9, y + j * sy)}L${P(u + st * 0.9, y + (j + 1) * sy)}L${P(u, y + (j + 1) * sy)}Z`;
          if (t > 0.6) lt += q;
          else if (t < 0.3) dk += q;
        }
      }
      if (lt) s += `<path d="${lt}" fill="rgba(255,250,232,.12)"/>`;
      if (dk) s += `<path d="${dk}" fill="rgba(80,56,26,.08)"/>`;
      return s + `<path d="${hl}" stroke="rgba(255,250,232,.3)" stroke-width=".7" fill="none"/><path d="${jn}" stroke="rgba(70,48,22,.3)" stroke-width=".7" fill="none"/>`;
    }
    const e = Math.min(0.24, w * 0.12, d * 0.12);
    s += K.Q([[x + e, y + e, z], [x + w - e, y + e, z], [x + w - e, y + d - e, z], [x + e, y + d - e, z]], '#7a6448', ' opacity=".75"');
    const tones = ['', '', ''];
    const cs = 0.21;
    for (let gy = y + e + 0.02; gy < y + d - e - 0.08; gy += cs) {
      for (let gx = x + e + 0.02; gx < x + w - e - 0.08; gx += cs) {
        const h1 = hash(gx * 13 + seed, gy * 7);
        if (h1 < 0.12) continue;
        const cx = gx + cs * (0.35 + 0.3 * hash(gy, gx + seed));
        const cy = gy + cs * (0.35 + 0.3 * hash(gx + 1, gy));
        const r = cs * (0.34 + 0.14 * h1);
        let dpath = '';
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + h1 * 2;
          const rr = r * (0.75 + 0.35 * hash(k + seed, cx * 9));
          dpath += `${k ? 'L' : 'M'}${P(Math.min(x + w - e, Math.max(x + e, cx + rr * Math.cos(a))), Math.min(y + d - e, Math.max(y + e, cy + rr * Math.sin(a))))}`;
        }
        tones[Math.floor(hash(cy * 5, cx * 3 + seed) * 3)] += `${dpath}Z`;
      }
    }
    const edge = ' stroke="rgba(62,42,20,.45)" stroke-width=".6" stroke-linejoin="round"';
    s += `<path d="${tones[0]}" fill="#c0ad86"${edge}/><path d="${tones[1]}" fill="#a99572"${edge}/><path d="${tones[2]}" fill="#d0c09a"${edge}/>`;
    const band = (a) => K.Q(a, '#d2c4a4') + K.Q(a, 'rgba(255,250,232,.1)');
    s += band([[x, y, z], [x + w, y, z], [x + w, y + e, z], [x, y + e, z]]) + band([[x, y + d - e, z], [x + w, y + d - e, z], [x + w, y + d, z], [x, y + d, z]])
      + band([[x, y + e, z], [x + e, y + e, z], [x + e, y + d - e, z], [x, y + d - e, z]]) + band([[x + w - e, y + e, z], [x + w, y + e, z], [x + w, y + d - e, z], [x + w - e, y + d - e, z]]);
    for (let u = x + 0.3; u < x + w - 0.1; u += 0.36) jn += `M${P(u, y)}L${P(u, y + e)}M${P(u + 0.18, y + d - e)}L${P(u + 0.18, y + d)}`;
    for (let v = y + e + 0.3; v < y + d - e - 0.1; v += 0.36) jn += `M${P(x, v)}L${P(x + e, v)}M${P(x + w - e, v + 0.18)}L${P(x + w, v + 0.18)}`;
    jn += `M${P(x + e, y + e)}L${P(x + w - e, y + e)}L${P(x + w - e, y + d - e)}L${P(x + e, y + d - e)}Z`;
    return s + `<path d="${jn}" stroke="rgba(70,48,22,.38)" stroke-width=".8" fill="none"/>`;
  }

  // Wierzch muru z ciosów ułożonych wzdłuż dłuższego boku, spoiny co ok. step pola.
  function blockTop(K, x, y, w, d, z, step, seed = 0) {
    const { I, n1 } = K;
    const P = (a, b) => { const q = I(a, b, z); return `${n1(q[0])},${n1(q[1])}`; };
    const alongX = w >= d;
    const len = alongX ? w : d;
    const quad = (u0, u1) => (alongX ? `M${P(x + u0, y)}L${P(x + u1, y)}L${P(x + u1, y + d)}L${P(x + u0, y + d)}Z` : `M${P(x, y + u0)}L${P(x + w, y + u0)}L${P(x + w, y + u1)}L${P(x, y + u1)}Z`);
    const cut = (u) => (alongX ? `M${P(x + u, y)}L${P(x + u, y + d)}` : `M${P(x, y + u)}L${P(x + w, y + u)}`);
    let jn = '';
    let hl = '';
    let lt = '';
    let dk = '';
    let u0 = 0;
    for (let i = 0; u0 < len - 0.01 && i < 60; i++) {
      let u1 = u0 + step * (0.8 + 0.4 * hash(seed + i * 1.3, 2.7));
      if (u1 > len - step * 0.4) u1 = len;
      const t = hash(seed * 1.7 + i, 9.1);
      if (t > 0.7) lt += quad(u0, u1);
      else if (t < 0.25) dk += quad(u0, u1);
      if (u1 < len) { jn += cut(u1); hl += cut(alongX ? u1 - 0.025 : u1 + 0.025); }
      u0 = u1;
    }
    return (lt ? `<path d="${lt}" fill="rgba(255,250,234,.16)"/>` : '') + (dk ? `<path d="${dk}" fill="rgba(80,56,26,.11)"/>` : '')
      + (jn ? `<path d="${hl}" stroke="rgba(255,250,234,.42)" stroke-width=".6" fill="none"/><path d="${jn}" stroke="rgba(70,48,22,.4)" stroke-width=".7" fill="none"/>` : '');
  }

  // Linie planu: wapno na ziemi, ochra na kamieniu (czerwona linia traserska).
  const PLAN = { lime: ['#f1ecdc', 'rgba(60,44,22,.28)', 1.3], ochre: ['#b0573a', 'rgba(255,246,226,.35)', 0.9] };
  function chalk(K, pts, kind = 'lime', closed = true) {
    const [c, sh, w] = PLAN[kind];
    const P = K.L(pts).map(([x, y]) => `${K.n1(x)},${K.n1(y)}`);
    const d = `M${P.join('L')}${closed ? 'Z' : ''}`;
    const P2 = K.L(pts).map(([x, y]) => `${K.n1(x - 0.5)},${K.n1(y + 0.7)}`);
    return `<path d="M${P2.join('L')}${closed ? 'Z' : ''}" fill="none" stroke="${sh}" stroke-width="${w}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" opacity=".85"/>`;
  }
  function colMark(K, gx, gy, z, r, kind = 'ochre') {
    const [cx, cy] = K.I(gx, gy, z);
    const n1 = K.n1;
    const [c, , w] = PLAN[kind];
    const rx = r * 45 * 1.05;
    return `<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(rx)}" ry="${n1(rx * 0.5)}" fill="none" stroke="${c}" stroke-width="${w * 0.85}" opacity=".8"/>`
      + `<path d="M${n1(cx - rx * 0.6)},${n1(cy)}H${n1(cx + rx * 0.6)}M${n1(cx)},${n1(cy - rx * 0.32)}V${n1(cy + rx * 0.32)}" stroke="${c}" stroke-width=".6" opacity=".8"/>`;
  }
  // Cienki ciemny obrys następnej warstwy: widoczne krawędzie, bez wypełnienia.
  function outlineBox(K, x, y, w, d, h, z) {
    const t = (a, b) => K.I(a, b, z + h);
    const b = (a, c) => K.I(a, c, z);
    const pt = (q) => `${K.n1(q[0])},${K.n1(q[1])}`;
    const dd = `M${pt(t(x, y))}L${pt(t(x + w, y))}L${pt(t(x + w, y + d))}L${pt(t(x, y + d))}Z`
      + `M${pt(t(x, y + d))}L${pt(b(x, y + d))}L${pt(b(x + w, y + d))}L${pt(b(x + w, y))}L${pt(t(x + w, y))}M${pt(t(x + w, y + d))}L${pt(b(x + w, y + d))}`;
    return `<path d="${dd}" fill="none" stroke="#2e1f10" stroke-width=".8" stroke-linejoin="round" opacity=".3"/>`;
  }

  // Deski pomostu na czworoboku q (krawędź 0→1 wzdłuż desek).
  function deckBoards(K, q, n, seed = 0) {
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const P = (pt) => { const v = K.I(pt[0], pt[1], pt[2]); return `${K.n1(v[0])},${K.n1(v[1])}`; };
    const len = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
    const step = clamp(1.05 / Math.max(0.1, len), 0.3, 0.75);
    let seam = '';
    let alt = '';
    let butt = '';
    let hi = '';
    for (let i = 0; i < n; i++) {
      const a0 = lerp(q[0], q[3], i / n);
      const b0 = lerp(q[1], q[2], i / n);
      const a1 = lerp(q[0], q[3], (i + 1) / n);
      const b1 = lerp(q[1], q[2], (i + 1) / n);
      if (i > 0) seam += `M${P(a0)}L${P(b0)}`;
      hi += `M${P(lerp(a0, a1, 0.2))}L${P(lerp(b0, b1, 0.2))}`;
      if (i % 2) alt += `M${P(a0)}L${P(b0)}L${P(b1)}L${P(a1)}Z`;
      for (let t = step * (0.3 + 0.6 * hash(seed + i, 3)); t < 0.96; t += step) butt += `M${P(lerp(a0, b0, t))}L${P(lerp(a1, b1, t))}`;
    }
    return `<path d="${alt}" fill="rgba(46,26,8,.13)"/><path d="${hi}" stroke="rgba(255,236,198,.2)" stroke-width=".6" fill="none"/>`
      + `<path d="${seam}" stroke="rgba(46,26,8,.5)" stroke-width=".8" fill="none"/><path d="${butt}" stroke="rgba(46,26,8,.42)" stroke-width=".7" fill="none"/>`;
  }

  // ---------- narzędzia rysunku w lokalnych współrzędnych placu ----------
  // Jak kit Antyku; boxM zna też 'marble' (ciosy marmuru: spoiny ledwie widoczne).
  function kit(A, x0, y0, p) {
    const n1 = A.n1;
    const I = (x, y, h = 0) => A.iso(x0 + x, y0 + y, h);
    const L = (a) => a.map(([x, y, h]) => I(x, y, h || 0));
    const Q = (a, fill, extra = '') => A.poly(L(a), fill, extra);
    const S2 = (a, b, c, w = 1.4, extra = '') => A.seg(I(a[0], a[1], a[2] || 0), I(b[0], b[1], b[2] || 0), c, w, extra);
    const box = (x, y, w, d, h, c, z = 0) => A.box(x0 + x, y0 + y, w, d, h, c, z);
    // Rysunek na ścianie: u = piksele wzdłuż ściany w prawo (32 na pole), y = −wysokość.
    const onL = (Y, x1, s) => { const [sx, sy] = I(x1, Y, 0); return `<g transform="matrix(1,.5,0,1,${n1(sx)},${n1(sy)})">${s}</g>`; };
    const onR = (X, y2, s) => { const [sx, sy] = I(X, y2, 0); return `<g transform="matrix(1,-.5,0,1,${n1(sx)},${n1(sy)})">${s}</g>`; };
    const kitRef = {};
    const boxM = (x, y, w, d, h, c, z = 0, mat = 'stone', top = null) => {
      if (mat !== 'stone' && mat !== 'marble') {
        let s = A.boxM(x0 + x, y0 + y, w, d, h, c, z, mat, top === 'pave' || top === 'core' ? null : top);
        if (top === 'pave' || top === 'core') s += slabTop(kitRef.K, x, y, w, d, z + h, x * 7 + y * 3, top === 'core' ? 'core' : 'slab');
        return s;
      }
      let s = A.box(x0 + x, y0 + y, w, d, h, c, z);
      const seed = (x * 13.7 + y * 7.1 + z * 0.37) % 97;
      const soft = mat === 'marble';
      s += onL(y + d, x, ashlarFace(w * 32, z, z + h, seed, 0, soft)) + onR(x + w, y + d, ashlarFace(d * 32, z, z + h, seed + 31, 1, soft));
      if (top === 'pave' || top === 'core') s += slabTop(kitRef.K, x, y, w, d, z + h, seed, top === 'core' ? 'core' : 'slab');
      else if (top) s += A.poly(A.topQ(x0 + x, y0 + y, x0 + x + w, y0 + y + d, z + h), `url(#${top}T)`);
      if (A.AT_TEX?.stone && top !== 'pave' && top !== 'core') s += A.poly(A.topQ(x0 + x, y0 + y, x0 + x + w, y0 + y + d, z + h), 'url(#at-tx-stoneT)', soft ? ' opacity=".5"' : ' opacity=".85"');
      return s;
    };
    const gX = (x, y, w, d, z, rh, roof, wall, o = 0.12, tiles = true) => A.gableX(x0 + x, y0 + y, w, d, z, rh, roof, wall, o, tiles);
    const gY = (x, y, w, d, z, rh, roof, wall, o = 0.12, tiles = true) => A.gableY(x0 + x, y0 + y, w, d, z, rh, roof, wall, o, tiles);
    const grow = (t0, t1) => Math.max(0, Math.min(1, (p - t0) / (t1 - t0)));
    const stage = (t, full) => (p >= t ? full : '');
    const G = (x, y) => [x0 + x, y0 + y];
    const K = { A, n1, I, L, Q, S2, box, boxM, gX, gY, onL, onR, grow, stage, G, p, x0, y0 };
    kitRef.K = K;
    return K;
  }

  // Wspólne gradienty placu (identyczne na każdej budowie; leżą w decor.back). Kurz z gradientu radialnego (animowany).
  const DEFS = '<defs><radialGradient id="at-st-dust"><stop offset="0" stop-color="#f6efdc" stop-opacity=".82"/><stop offset=".38" stop-color="#ebe2c8" stop-opacity=".5"/><stop offset=".72" stop-color="#ddd0ad" stop-opacity=".16"/><stop offset="1" stop-color="#ddd0ad" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="at-st-earth" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="#8f7150"/><stop offset=".6" stop-color="#9e825c"/><stop offset="1" stop-color="#aa8f68"/></radialGradient></defs>';

  // Cień kontaktowy u stopy bryły.
  function aoFoot(K, x, y, w, d, k = 1) {
    const a = 0.07 * k;
    const b = 0.2 * k;
    return K.Q([[x - b, y - a, 0], [x + w + a, y - a, 0], [x + w + a, y + d + b, 0], [x - b, y + d + b, 0]], 'rgba(38,26,10,.09)')
      + K.Q([[x - a, y - 0.02, 0], [x + w + 0.03, y - 0.02, 0], [x + w + 0.03, y + d + a, 0], [x - a, y + d + a, 0]], 'rgba(38,26,10,.13)');
  }

  // Gniazda klamer w kształcie podwójnego T na koronie muru: Grecy stawiali mur z ciosów na sucho, bez zaprawy,
  // a ciosy w warstwie spinali żelaznymi klamrami zalewanymi ołowiem.
  function clampCuts(K, x, y, w, d, z, seed = 0) {
    const { I, n1 } = K;
    const P = (a, b) => { const q = I(a, b, z); return `${n1(q[0])},${n1(q[1])}`; };
    const alongX = w >= d;
    const len = alongX ? w : d;
    let s = '';
    for (let t = 0.22 + hash(seed, 1.1) * 0.12; t < len - 0.12; t += 0.34 + hash(seed, t) * 0.1) {
      const [cx, cy] = alongX ? [x + t, y + d / 2] : [x + w / 2, y + t];
      const [ax, ay] = alongX ? [0.05, 0] : [0, 0.05];
      const [bx, by] = alongX ? [0, Math.min(0.03, d * 0.25)] : [Math.min(0.03, w * 0.25), 0];
      s += `M${P(cx - ax, cy - ay)}L${P(cx + ax, cy + ay)}M${P(cx - ax - bx, cy - ay - by)}L${P(cx - ax + bx, cy - ay + by)}M${P(cx + ax - bx, cy + ay - by)}L${P(cx + ax + bx, cy + ay + by)}`;
    }
    return s ? `<path d="${s}" stroke="rgba(60,40,18,.5)" stroke-width=".8" fill="none"/>` : '';
  }

  // Bryła wznoszona warstwami ciosów: gotowa część do f·H (korona na spoinie), na koronie gniazda klamer i świeżo
  // układany cios; reszty warstwy pilnuje cienki ciemny obrys. Wyżej nic — budowla rośnie naprawdę.
  function rising(K, x, y, w, d, H, c, z, f, mat = 'stone', seed = 0) {
    const ashlar = mat === 'stone' || mat === 'marble';
    let hb = Math.round(H * f);
    if (f < 1 && ashlar && hb > CH) hb = Math.max(CH, Math.round(hb / CH) * CH);
    let s = hb > 0 ? K.boxM(x, y, w, d, hb, c, z, mat) : '';
    if (f < 1 && hb > 3) {
      const k = 0.3 + ((seed * 37) % 41) / 100;
      const cc = K.A.shade(c, 0.05);
      const ch = Math.min(ashlar ? CH : 6, H - hb);
      if (ashlar) s += clampCuts(K, x, y, w, d, z + hb, seed);
      if (ch > 1) {
        s += outlineBox(K, x, y, w, d, ch, z + hb);
        s += w >= d
          ? K.boxM(x, y, w * k, d, ch, cc, z + hb, mat) + K.boxM(x + w * k + 0.08, y + d * 0.2, 0.18, d * 0.6, ch, cc, z + hb, mat)
          : K.boxM(x, y, w, d * k, ch, cc, z + hb, mat) + K.boxM(x + w * 0.2, y + d * k + 0.08, w * 0.6, 0.18, ch, cc, z + hb, mat);
      }
    }
    return s;
  }

  // Rusztowanie z żerdzi (kopia Antyku): poles = [[x, y, h, wx, wy]] — stojak w (x, y), mur za nim w (wx, wy).
  function scaffold(K, poles, ladder = -1, light = false) {
    const POLE = '#86613b';
    const POLED = '#4c321a';
    const LEDG = '#7e5d39';
    const PLANK = '#b3916a';
    let under = '';
    let planks = '';
    let bars = '';
    let ups = '';
    let ties = '';
    const tie = (x, y, z) => { const [sx, sy] = K.I(x, y, z); return `<rect x="${K.n1(sx - 1.4)}" y="${K.n1(sy - 1.2)}" width="2.8" height="2.4" rx=".8" fill="#cdbb92"/>`; };
    for (let i = 0; i < poles.length - 1; i++) {
      const a = poles[i];
      const b = poles[i + 1];
      const h = Math.min(a[2], b[2]);
      const alongX = Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(a[4] - b[4]) < 1e-6;
      const alongY = Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[3] - b[3]) < 1e-6;
      for (let z = 16; z <= h - 3; z += 16) {
        bars += K.S2([a[0], a[1], z], [b[0], b[1], z], LEDG, 1.3);
        if ((!light && (z / 16) % 2 === 0) || z + 16 > h - 3) {
          under += K.Q([[a[3], a[4], z], [b[3], b[4], z], [b[3], b[4], z - 6], [a[3], a[4], z - 6]], 'rgba(30,18,6,.22)');
          const deck = [[a[0], a[1], z + 1], [b[0], b[1], z + 1], [b[3], b[4], z + 1], [a[3], a[4], z + 1]];
          planks += K.Q(deck, PLANK) + deckBoards(K, [deck[0], deck[1], deck[2], deck[3]], 3, i + z);
          const toe = [[a[0], a[1], z + 1.5], [b[0], b[1], z + 1.5], [b[0], b[1], z - 2.5], [a[0], a[1], z - 2.5]];
          planks += K.Q(toe, alongX ? '#856341' : alongY ? '#a3825a' : '#94734e') + (alongX ? K.Q(toe, 'url(#plankL)') : alongY ? K.Q(toe, 'url(#plankR)') : '');
          if (i % 2 === 0) ties += tie(a[0], a[1], z - 0.5);
        }
      }
      if (h > 20 && i % 2 === 0) bars += K.S2([a[0], a[1], 3], [b[0], b[1], Math.min(h - 3, 40)], POLED, 1.5) + K.S2([a[0], a[1], 3], [b[0], b[1], Math.min(h - 3, 40)], LEDG, 0.8);
      if (i === ladder && h > 20) {
        const zl = Math.min(32, h - 3);
        const t1 = 0.25;
        const t2 = 0.55;
        const P = (t, z) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z];
        let lad = K.S2(P(t1, 0), P(t1 + 0.04, zl + 6), '#5e4024', 1.4) + K.S2(P(t2, 0), P(t2 + 0.04, zl + 6), '#5e4024', 1.4);
        for (let z = 5; z < zl + 4; z += 5) lad += K.S2(P(t1 + (0.04 * z) / (zl + 6), z), P(t2 + (0.04 * z) / (zl + 6), z), '#8a6a44', 0.9);
        ups += lad;
      }
    }
    for (const [x, y, h] of poles) ups += K.S2([x, y, 0], [x, y, h], POLED, 2.7) + K.S2([x + 0.01, y - 0.01, 1], [x + 0.01, y - 0.01, h - 1], POLE, 1.2);
    return `<g class="scaffold">${under}${planks}${bars}${ups}${ties}</g>`;
  }

  // Belka o przekroju kwadratowym między dwoma punktami: ciemny obrys, jasne lico.
  const timber = (K, a, b, w, c) => K.S2(a, b, K.A.shade(c, -0.4), w) + K.S2(a, b, c, w - 1.8) + K.S2(a, b, K.A.shade(c, 0.22), 0.7);

  // Kosz z narzędziami i klamrami na linie, zawieszony na krótkim wysięgniku rusztowania (zamiast wiadra z zaprawą:
  // mur grecki stawiano na sucho). Kołysze się przy pracy (swing).
  function basket(K, x, y, z, dx, dy, len = 24) {
    const n1 = K.n1;
    const tip = [x + dx, y + dy, z + 3];
    const t = K.I(...tip);
    const tx = n1(t[0]);
    const ty = t[1] + 2;
    const X = (v) => n1(t[0] + v);
    const Y = (v) => n1(ty + len + v);
    let s = timber(K, [x, y, z], tip, 2.6, '#8b5a2b') + `<circle cx="${tx}" cy="${n1(ty)}" r="1.8" fill="#5b5d63"/>`;
    s += `<g class="swing"><line x1="${tx}" y1="${n1(ty)}" x2="${tx}" y2="${Y(-4)}" stroke="#4f3f2a" stroke-width=".9"/>`
      + `<path d="M${X(-3.4)},${Y(-1)} Q${X(0)},${Y(-7.6)} ${X(3.4)},${Y(-1)}" fill="none" stroke="#4f3f2a" stroke-width=".7"/>`
      + `<path d="M${X(-0.6)},${Y(-1.6)} L${X(-2.4)},${Y(-6.4)}" stroke="#7a5532" stroke-width="1.2" stroke-linecap="round"/><rect x="${X(-4)}" y="${Y(-8.4)}" width="3.6" height="2.4" rx=".9" fill="#9a6a3a" transform="rotate(-22 ${X(-2.2)} ${Y(-7.2)})"/>`
      + `<path d="M${X(1.6)},${Y(-1.4)} L${X(2.6)},${Y(-5.4)}" stroke="#5b5d63" stroke-width=".8"/>`
      + `<path d="M${X(-4)},${Y(-1.6)} L${X(4)},${Y(-1.6)} L${X(3.1)},${Y(4.6)} Q${X(0)},${Y(5.6)} ${X(-3.1)},${Y(4.6)} Z" fill="#a8844a" stroke="#6f5328" stroke-width=".7"/>`
      + `<path d="M${X(-3.7)},${Y(0.6)} H${X(3.7)} M${X(-3.4)},${Y(2.6)} H${X(3.4)}" stroke="#7d5f30" stroke-width=".55"/>`
      + `<path d="M${X(-2)},${Y(-1.6)} V${Y(5.2)} M${X(0)},${Y(-1.6)} V${Y(5.5)} M${X(2)},${Y(-1.6)} V${Y(5.2)}" stroke="#8f6d38" stroke-width=".45" opacity=".8"/></g>`;
    return s;
  }

  // Gładki kształt kończyny wzdłuż łamanej pts o szerokościach ws (jak tube() w antyk/art.js: krzywe Catmulla-Roma,
  // zaokrąglone końce). Dla posągów i kor; postacie żywe rysuje art.js.
  function tube(pts, ws) {
    const n1 = window.Art.n1;
    const Lp = [];
    const Rp = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l;
      const ny = (b[0] - a[0]) / l;
      Lp.push([p[0] + (nx * ws[i]) / 2, p[1] + (ny * ws[i]) / 2]);
      Rp.push([p[0] - (nx * ws[i]) / 2, p[1] - (ny * ws[i]) / 2]);
    });
    const f = (q) => `${n1(q[0])},${n1(q[1])}`;
    const curve = (q) => {
      let d = '';
      for (let i = 0; i < q.length - 1; i++) {
        const p0 = q[Math.max(0, i - 1)];
        const p1 = q[i];
        const p2 = q[i + 1];
        const p3 = q[Math.min(q.length - 1, i + 2)];
        d += ` C${f([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${f([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${f(p2)}`;
      }
      return d;
    };
    const cap = (p, q, w, b) => {
      const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
      return ` Q${f([p[0] + ((p[0] - q[0]) / l) * w * 0.8, p[1] + ((p[1] - q[1]) / l) * w * 0.8])} ${f(b)}`;
    };
    const n = pts.length - 1;
    return `M${f(Lp[0])}${curve(Lp)}${cap(pts[n], pts[n - 1], ws[n], Rp[n])}${curve(Rp.slice().reverse())}${cap(pts[0], pts[1], ws[0], Lp[0])} Z`;
  }

  // Gradient trzonu z marmuru pentelickiego: cień z lewej, blask z prawej, przy samej krawędzi lekki odblask cienia.
  const colGrad = (gid) => `<linearGradient id="${gid}" x1="0" x2="1"><stop offset="0" stop-color="#998f7c"/><stop offset=".3" stop-color="#c9bfac"/><stop offset=".66" stop-color="#efe9dd"/><stop offset=".86" stop-color="#f7f3ea"/><stop offset="1" stop-color="#d6cebe"/></linearGradient>`;
  // Gradient rzeźby (posąg, kory): ciepły marmur, cień z lewej.
  const statueGrad = (gid, x1, x2) => `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="0" x2="${x2}" y2="0"><stop offset="0" stop-color="#998f7c"/><stop offset=".3" stop-color="#c3b9a6"/><stop offset=".55" stop-color="#e4ddce"/><stop offset=".8" stop-color="#f5f1e7"/><stop offset="1" stop-color="#e0d8c8"/></linearGradient>`;
  const roundGrad = (gid) => `<radialGradient id="${gid}" cx=".64" cy=".34" r=".8"><stop offset="0" stop-color="#fbf8f1"/><stop offset=".45" stop-color="#e9e2d4"/><stop offset="1" stop-color="#ada38f"/></radialGradient>`;
  const bboxGrad = (gid, rev = false) => `<linearGradient id="${gid}" x1="${rev ? 1 : 0}" x2="${rev ? 0 : 1}"><stop offset="0" stop-color="#a39985"/><stop offset=".35" stop-color="#cfc6b4"/><stop offset=".72" stop-color="#f1ece2"/><stop offset="1" stop-color="#ddd5c5"/></linearGradient>`;

  // ======================================================================
  //  PORZĄDEK JOŃSKI
  // ======================================================================
  // Kolumna jońska: baza attycka (wałek, wklęsk, wałek), trzon ze żłobkami, kapitel z wolutami w płaszczyźnie fasady
  // (plane 'x' — fasada na prawej ścianie, 'y' — na lewej), jajownik, abakus. painted — jajownik i astragal kreskami
  // czerwieni i błękitu, złocone oczy wolut. Wysokość h obejmuje bazę i kapitel.
  function ionicColumn(K, gx, gy, z, h, r, gid, painted = false, plane = 'x') {
    const n1 = K.n1;
    const [x, y] = K.I(gx, gy, z);
    const rb = r * 45;
    const rt = rb * 0.88;
    const hb = Math.max(2.6, rb * 0.82);
    const hc = Math.max(3.4, rb * 1.26);
    const yb = y - hb;
    const yc = y - h + hc;
    let s = `<ellipse cx="${n1(x + 1)}" cy="${n1(y)}" rx="${n1(rb * 1.5)}" ry="${n1(rb * 0.62)}" fill="rgba(50,38,20,.22)"/>`;
    // baza attycka
    s += `<rect x="${n1(x - rb * 1.42)}" y="${n1(y - hb * 0.44)}" width="${n1(rb * 2.84)}" height="${n1(hb * 0.44)}" rx="${n1(hb * 0.22)}" fill="url(#${gid})"/>`
      + `<rect x="${n1(x - rb * 1.12)}" y="${n1(y - hb * 0.72)}" width="${n1(rb * 2.24)}" height="${n1(hb * 0.3)}" fill="#a39985"/>`
      + `<rect x="${n1(x - rb * 1.24)}" y="${n1(y - hb)}" width="${n1(rb * 2.48)}" height="${n1(hb * 0.32)}" rx="${n1(hb * 0.16)}" fill="url(#${gid})"/>`
      + `<path d="M${n1(x - rb * 1.4)},${n1(y - 0.3)} H${n1(x + rb * 1.4)}" stroke="rgba(70,52,30,.35)" stroke-width=".5"/>`;
    // trzon ze żłobkami
    s += `<path d="M${n1(x - rb)},${n1(yb)} L${n1(x - rt)},${n1(yc)} L${n1(x + rt)},${n1(yc)} L${n1(x + rb)},${n1(yb)} Z" fill="url(#${gid})"/>`;
    if (rb > 2.6) {
      let fl = '';
      for (const k of [-0.66, -0.33, 0, 0.33, 0.66]) fl += `M${n1(x + rb * k)},${n1(yb - 0.4)}L${n1(x + rt * k)},${n1(yc + 0.4)}`;
      s += `<path d="${fl}" stroke="rgba(112,96,72,.3)" stroke-width=".5"/>`;
    }
    // kapitel w płaszczyźnie fasady (u w prawo, v w dół od astragalu)
    const m = plane === 'x' ? -0.5 : 0.5;
    const W = rb * 1.46;
    const vr = Math.min(1.9, rb * 0.47);
    const vx = W - vr * 0.9;
    const vy = -hc * 0.46;
    const lineC = '#9d937f';
    let c = '';
    // astragal i echinus z jajownikiem między wolutami
    c += `<rect x="${f1(-rt - 0.2)}" y="-.9" width="${f1(2 * rt + 0.4)}" height=".9" fill="${painted ? '#e6dfd0' : '#ddd5c5'}"/>`;
    c += `<path d="M${f1(-rt - 0.5)},-.9 Q${f1(-rt - 1)},${f1(-hc * 0.45)} ${f1(-rt + 0.2)},${f1(-hc * 0.5)} L${f1(rt - 0.2)},${f1(-hc * 0.5)} Q${f1(rt + 1)},${f1(-hc * 0.45)} ${f1(rt + 0.5)},-.9 Z" fill="#e2dbcc" stroke="${lineC}" stroke-width=".3"/>`;
    if (painted) {
      let eg = '';
      let dt = '';
      for (let u = -rt + 0.4, i = 0; u < rt - 0.3; u += 1.2, i++) {
        if (i % 2) dt += `M${f1(u)},${f1(-hc * 0.3)}h.7`;
        else eg += `M${f1(u)},${f1(-hc * 0.3)}h.7`;
      }
      c += `<path d="${eg}" stroke="${RED}" stroke-width=".5"/><path d="${dt}" stroke="${BLUE}" stroke-width=".5"/>`;
      let bd = '';
      for (let u = -rt + 0.3; u < rt; u += 0.9) bd += `M${f1(u)},-.45h.4`;
      c += `<path d="${bd}" stroke="${RED}" stroke-width=".45" opacity=".8"/>`;
    }
    // poduszka z kanalikiem między wolutami
    c += `<path d="M${f1(-vx)},${f1(-hc + 0.8)} H${f1(vx)} Q${f1(vx + vr * 0.4)},${f1(vy - vr * 0.4)} ${f1(vx)},${f1(vy - vr * 0.95)} Q0,${f1(vy - vr * 0.4)} ${f1(-vx)},${f1(vy - vr * 0.95)} Q${f1(-vx - vr * 0.4)},${f1(vy - vr * 0.4)} ${f1(-vx)},${f1(-hc + 0.8)} Z" fill="#ebe5d8" stroke="${lineC}" stroke-width=".3"/>`;
    c += `<path d="M${f1(-vx + vr * 0.4)},${f1(-hc + 1.6)} Q0,${f1(-hc + 2.4)} ${f1(vx - vr * 0.4)},${f1(-hc + 1.6)}" fill="none" stroke="${lineC}" stroke-width=".3" opacity=".8"/>`;
    // woluty: spirala z oczkiem (złocone przy malowaniu)
    for (const sx of [-1, 1]) {
      const cx = sx * vx;
      c += `<circle cx="${f1(cx)}" cy="${f1(vy)}" r="${f1(vr)}" fill="#e6dfd2" stroke="${lineC}" stroke-width=".35"/>`
        + `<path d="M${f1(cx + vr * 0.62)},${f1(vy)} A${f1(vr * 0.62)},${f1(vr * 0.62)} 0 1 1 ${f1(cx)},${f1(vy - vr * 0.62)} A${f1(vr * 0.38)},${f1(vr * 0.38)} 0 1 1 ${f1(cx - vr * 0.3)},${f1(vy + vr * 0.12)}" fill="none" stroke="${lineC}" stroke-width=".3"/>`
        + `<circle cx="${f1(cx)}" cy="${f1(vy)}" r="${f1(Math.max(0.3, vr * 0.22))}" fill="${painted ? GILT : '#c9bfab'}"/>`;
    }
    // abakus
    c += `<rect x="${f1(-rb * 1.24)}" y="${f1(-hc)}" width="${f1(rb * 2.48)}" height=".9" fill="#f1ece2" stroke="${lineC}" stroke-width=".25"/>`;
    s += `<g transform="matrix(1,${m},0,1,${n1(x)},${n1(yc)})">${c}</g>`;
    return s;
  }

  // Kolumna jońska w budowie: ochrowy znak miejsca, potem baza i bębny do bieżącej wysokości, na końcu kapitel.
  function drumIonic(K, gx, gy, zs, HC, R, gid, fC, n = 5, painted = false) {
    if (fC >= 1) return ionicColumn(K, gx, gy, zs, HC, R, gid, painted);
    const n1 = K.n1;
    const [x, y] = K.I(gx, gy, zs);
    const rb = R * 45;
    const drums = Math.floor(n * fC + 1e-9);
    if (drums === 0) return colMark(K, gx, gy, zs, R);
    const hb = Math.max(2.6, rb * 0.82);
    const hd = (HC - hb) / (n + 0.4);
    const top = y - hb - hd * drums;
    let c = `<ellipse cx="${n1(x + 1)}" cy="${n1(y)}" rx="${n1(rb * 1.5)}" ry="${n1(rb * 0.62)}" fill="rgba(50,36,18,.24)"/>`;
    c += `<rect x="${n1(x - rb * 1.42)}" y="${n1(y - hb * 0.44)}" width="${n1(rb * 2.84)}" height="${n1(hb * 0.44)}" rx="${n1(hb * 0.22)}" fill="url(#${gid})"/>`
      + `<rect x="${n1(x - rb * 1.12)}" y="${n1(y - hb * 0.72)}" width="${n1(rb * 2.24)}" height="${n1(hb * 0.3)}" fill="#a39985"/>`
      + `<rect x="${n1(x - rb * 1.24)}" y="${n1(y - hb)}" width="${n1(rb * 2.48)}" height="${n1(hb * 0.32)}" rx="${n1(hb * 0.16)}" fill="url(#${gid})"/>`;
    c += `<rect x="${n1(x - rb)}" y="${n1(top)}" width="${n1(rb * 2)}" height="${n1(y - hb - top)}" fill="url(#${gid})"/>`;
    for (let k = 1; k <= drums; k++) c += `<line x1="${n1(x - rb)}" y1="${n1(y - hb - hd * k + 0.5)}" x2="${n1(x + rb)}" y2="${n1(y - hb - hd * k + 0.5)}" stroke="rgba(95,80,58,.45)" stroke-width=".7"/>`;
    c += `<ellipse cx="${n1(x)}" cy="${n1(top)}" rx="${n1(rb)}" ry="${n1(rb * 0.45)}" fill="#efe9dd" stroke="rgba(120,100,70,.4)" stroke-width=".4"/>`;
    return c;
  }

  // Detale belkowania na licu (układ onL/onR: u w prawo, y = −z), od wysokości zE.
  // Architraw z trzema fasciami, kymation, fryz z ciemnego wapienia z białymi postaciami, gzyms z kapinosem.
  function ionicEntFace(len, zE, painted, seed, { frieze = true, shade = 0 } = {}) {
    const zA = zE + 8;
    const zF = zA + 7.4;
    const zC = zF + 3.6;
    let s = '';
    // fascie: każda wysunięta nad niższą (cienka linia cienia u góry niższej, jasny brzeg wyższej)
    for (const [z0, z1] of [[zE, zE + 2.4], [zE + 2.4, zE + 5], [zE + 5, zE + 7.4]]) {
      s += `<rect x="0" y="${f1(-z1)}" width="${f1(len)}" height=".55" fill="rgba(255,250,238,.4)"/><rect x="0" y="${f1(-z0 - 0.5)}" width="${f1(len)}" height=".5" fill="rgba(70,52,30,.3)"/>`;
    }
    // kymation między architrawem a fryzem
    s += `<rect x="0" y="${f1(-zA)}" width="${f1(len)}" height=".6" fill="rgba(70,52,30,.22)"/>`;
    if (painted) {
      let eg = '';
      let dt = '';
      for (let u = 0.6, i = 0; u < len - 0.6; u += 1.5, i++) {
        if (i % 2) dt += `M${f1(u)},${f1(-zA + 0.3)}h.9`;
        else eg += `M${f1(u)},${f1(-zA + 0.3)}h.9`;
      }
      s += `<path d="${eg}" stroke="${RED}" stroke-width=".55"/><path d="${dt}" stroke="${BLUE}" stroke-width=".55"/>`;
    }
    if (frieze) {
      // fryz: ciemne tło z płowo-białymi postaciami (doczepiane z marmuru) — procesja bez twarzy
      // płyty z ciemnego wapienia są tylko licówką fryzu (bloki za nimi są z marmuru)
      s += `<rect x="0" y="${f1(-zF)}" width="${f1(len)}" height="${f1(zF - zA - 0.6)}" fill="${shade ? shadeHex(ELEUS, shade) : ELEUS}"/><rect x="0" y="${f1(-zF)}" width="${f1(len)}" height=".5" fill="rgba(0,0,0,.25)"/>`;
      let fig = '';
      const b = -zA - 0.8;
      for (let u = 2 + hash(seed, 0.3) * 2, i = 0; u < len - 2; i++) {
        const k = hash(seed * 1.3 + i, 2.9);
        if (k > 0.74 && u < len - 7) {
          // jeździec: koń w kroku w prawo i postać na nim
          const H = (dx, dy) => `${f1(u + dx)},${f1(b - dy)}`;
          fig += `M${H(-2.6, 1.9)} C${H(-2.6, 3.1)} ${H(1.4, 3.2)} ${H(1.8, 2.6)} L${H(2.6, 4)} L${H(3.4, 4.1)} L${H(3.6, 3.5)} L${H(2.9, 3.3)} L${H(2.2, 2.1)} L${H(2.1, 1.6)} L${H(1.9, 0)} L${H(1.5, 0)} L${H(1.4, 1.4)} L${H(-1.6, 1.4)} L${H(-1.9, 0)} L${H(-2.3, 0)} L${H(-2.4, 1.4)} Z`
            + `M${H(-2.6, 2.6)} Q${H(-3.4, 2)} ${H(-3.2, 0.9)} L${H(-2.9, 1)} Q${H(-3, 1.9)} ${H(-2.5, 2.2)} Z`
            + `M${H(-0.5, 2.9)} L${H(-0.3, 4.5)} L${H(0.8, 4.5)} L${H(0.7, 2.9)} Z M${H(-0.15, 5.2)} a.5,.55 0 1 1 1,0 a.5,.55 0 1 1 -1,0 Z`;
          u += 7.4 + hash(seed + i, 1.7) * 2;
        } else {
          fig += reliefFig(u, b, 5.5 - k * 0.5, k > 0.45 ? 1 : 0, (hash(seed + i, 4.4) - 0.5) * 0.5);
          u += 3.6 + hash(seed + i, 1.7) * 2.6;
        }
      }
      s += `<path d="${fig}" fill="rgba(0,0,0,.4)" transform="translate(-.4,.25)"/><path d="${fig}" fill="#e8e1d2"/>`;
    }
    // gzyms: korona w słońcu, kapinos (ciemna kreska pod nią), sima
    s += `<rect x="0" y="${f1(-zC)}" width="${f1(len)}" height="1" fill="rgba(255,252,244,.4)"/><rect x="0" y="${f1(-zF - 0.7)}" width="${f1(len)}" height=".7" fill="rgba(60,44,22,.38)"/>`;
    if (painted) s += `<rect x="0" y="${f1(-zC + 0.9)}" width="${f1(len)}" height=".6" fill="${RED}" opacity=".85"/>`;
    return s;
  }

  // Ciemny pas z białymi postaciami zostaje tylko tam, gdzie jest fryz; nad portykiem kor — ząbki (biblia §5.6).
  function dentilFace(len, z0, z1) {
    let s = `<rect x="0" y="${f1(-z1)}" width="${f1(len)}" height="${f1(z1 - z0)}" fill="rgba(60,44,22,.28)"/>`;
    for (let u = 0.6; u < len - 1; u += 2.3) s += `<rect x="${f1(u)}" y="${f1(-z1 + 0.2)}" width="1.35" height="${f1(z1 - z0 - 0.3)}" fill="#efe9dd"/>`;
    return s;
  }

  // Dach z płyt marmuru z kalenicą wzdłuż x i szczytem od +x (jak A.gableX): połacie, rzędy płyt, gąsiory od okapu
  // do kalenicy (cień z lewej, światło z prawej), kalenica z gąsiorów. Trójkąt szczytu w barwie ściany.
  function roofX(K, x, y, w, d, z, rh, roof, wall, o = 0.05) {
    const { I, A, n1 } = K;
    const a = I(x - o, y - o, z);
    const b = I(x + w + o, y - o, z);
    const c = I(x + w + o, y + d + o, z);
    const e = I(x - o, y + d + o, z);
    const r1 = I(x - o, y + d / 2, z + rh);
    const r2 = I(x + w + o, y + d / 2, z + rh);
    const P = (q) => `${n1(q[0])},${n1(q[1])}`;
    let s = A.poly([a, b, r2, r1], A.shade(roof, 0.07)) + A.poly([e, c, r2, r1], A.shade(roof, -0.13)) + A.poly([b, c, r2], A.shade(wall, -0.12));
    let jn = '';
    let cvN = '';
    let cvS = '';
    let cvL = '';
    for (let k = 1; k < 4; k++) {
      const f = k / 4;
      jn += `M${P(I(x - o, y - o + (d / 2 + o) * f, z + rh * f))}L${P(I(x + w + o, y - o + (d / 2 + o) * f, z + rh * f))}`;
      jn += `M${P(I(x - o, y + d + o - (d / 2 + o) * f, z + rh * f))}L${P(I(x + w + o, y + d + o - (d / 2 + o) * f, z + rh * f))}`;
    }
    for (let t = x - o + 0.1; t < x + w + o - 0.04; t += 0.18) {
      cvN += `M${P(I(t, y - o, z))}L${P(I(t, y + d / 2, z + rh))}`;
      cvS += `M${P(I(t, y + d + o, z))}L${P(I(t, y + d / 2, z + rh))}`;
      cvL += `M${P(I(t + 0.025, y + d + o, z + 0.4))}L${P(I(t + 0.025, y + d / 2, z + rh + 0.4))}`;
    }
    s += `<path d="${jn}" stroke="${A.shade(roof, -0.25)}" stroke-width=".6" fill="none" opacity=".7"/>`;
    s += `<path d="${cvN}" stroke="${A.shade(roof, -0.12)}" stroke-width="1.4" fill="none"/><path d="${cvS}" stroke="${A.shade(roof, -0.3)}" stroke-width="1.5" fill="none"/>`;
    s += `<path d="${cvL}" stroke="${A.shade(roof, 0.25)}" stroke-width=".5" fill="none" opacity=".8"/>`;
    s += A.poly([e, c, r2, r1], 'url(#roofV)');
    s += A.seg(r1, r2, A.shade(roof, -0.32), 2.2) + A.seg([r1[0], r1[1] - 0.8], [r2[0], r2[1] - 0.8], A.shade(roof, 0.2), 0.7) + A.seg(e, c, A.shade(roof, -0.32), 1);
    return s;
  }

  // Palmeta (akroterion, antefiks) w punkcie (x, y) ekranu, wysokości ok. 11·k; painted — czerwień i błękit.
  function palmette(x, y, k, painted) {
    const n1 = window.Art.n1;
    const P = (dx, dy) => `${n1(x + dx * k)},${n1(y + dy * k)}`;
    let s = `<path d="M${P(0, 0)} C${P(-5, -2.6)} ${P(-4.6, -8.6)} ${P(0, -11)} C${P(4.6, -8.6)} ${P(5, -2.6)} ${P(0, 0)} Z" fill="#ece6d9" stroke="#9d937f" stroke-width=".5"/>`;
    s += `<path d="M${P(0, -1)} L${P(-2.6, -6.4)} M${P(0, -1)} L${P(-1.2, -8.6)} M${P(0, -1)} L${P(0, -9.6)} M${P(0, -1)} L${P(1.2, -8.6)} M${P(0, -1)} L${P(2.6, -6.4)}" stroke="${painted ? RED : '#b3a994'}" stroke-width="${n1(0.5 * Math.max(0.7, k))}" fill="none"/>`;
    s += `<path d="M${P(-3, -0.6)} Q${P(-3.6, 1.2)} ${P(-1.8, 1)} M${P(3, -0.6)} Q${P(3.6, 1.2)} ${P(1.8, 1)}" stroke="${painted ? BLUE : '#a99f8c'}" stroke-width=".55" fill="none"/>`;
    return s;
  }

  // ======================================================================
  //  POSĄG ATENY — grafika i interfejs
  // ======================================================================
  // Atena w kroju Partenos (biblia §5.4): stopy w (0,0), 1 jednostka = 1 px przy s = 4, ok. 2,4 wysokości architekta.
  // Ciężar na prawej nodze (z lewej na ekranie), lewe kolano ugięte pod peplosem; peplos attycki z przewieszką,
  // przepasany; egida z łuską i gorgoneionem bez rysów twarzy; hełm attycki z podniesionymi policzkami i wysokim
  // grzebieniem; w wyciągniętej prawej dłoni Nike, lewa dłoń na krawędzi tarczy stojącej u lewego boku i na włóczni,
  // za tarczą zwinięty wąż. gm — marmur (gradient w układzie postaci), gr — wypukłości, gn — Nike.
  // painted — malowanie od p 0,9: meander przy rąbku i sowa na tarczy w kolorze drużyny, ochra na brzegu egidy,
  // oczy i usta, złocony grot. spear — włócznia (od p 0,9, po zdjęciu przycięcia).
  const ATH_H = 114; // od stóp do szczytu grzebienia
  function athena({ gm, gr, gn, ga }, color, painted, spear) {
    const OL = ' stroke="#8f8571" stroke-width=".45" stroke-linejoin="round"';
    const M = (d, g = gm) => `<path d="${d}" fill="url(#${g})"${OL}/>`;
    // fałd: ciemna bruzda z miękkim cieniem po lewej (światło z prawej) i jasna grań po prawej
    const groove = (d, w = 0.6, o = 0.75) => `<path d="${d}" fill="none" stroke="#7f7562" stroke-width="${f2(w * 2.2)}" stroke-linecap="round" opacity="${f2(o * 0.22)}" transform="translate(-.35,0)"/><path d="${d}" fill="none" stroke="#8d826d" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
    const ridge = (d, w = 0.45, o = 0.7) => `<path d="${d}" fill="none" stroke="#fbf8f1" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
    const limb = (pts, ws) => `<path d="${tube(pts, ws)}" fill="url(#${gm})"${OL}/>`;
    let s = '';
    // włócznia za postacią: drzewce od ziemi za tarczą, przez lewą dłoń, grot nad hełmem
    if (spear) {
      s += '<path d="M22.6,-.4 L16.7,-116.4" stroke="#6f5434" stroke-width="1.7" stroke-linecap="round"/><path d="M23,-.4 L17.1,-116.4" stroke="#a5865a" stroke-width=".5"/>';
      s += `<path d="M16.1,-128.8 C17.8,-125.6 18.1,-121.2 17.3,-116.6 L15.9,-116.4 C15.1,-121.2 14.9,-125.4 16.1,-128.8 Z" fill="${painted ? GILT : '#ddd5c4'}" stroke="${painted ? '#7a5420' : '#978d79'}" stroke-width=".45"/>`;
      if (painted) s += '<path d="M16.3,-127 C17,-124.6 17.2,-121.6 16.8,-118" stroke="#f3dc9a" stroke-width=".45" fill="none"/>';
      s += `<path d="M15.6,-116.8 L17.7,-117 L17.6,-115.1 L15.7,-114.9 Z" fill="${painted ? '#b8935a' : '#cdc3b0'}"/>`;
    }
    // grzebień hełmu (za czaszą): wysoki, zagięty w tył
    s += M('M1.4,-102.2 C2.6,-107.6 -.2,-113.4 -5.4,-113.8 C-10.8,-114.2 -14.4,-109.6 -14.8,-104.4 C-15,-101.4 -14.2,-98.8 -12.8,-97 C-12.6,-100.2 -11.2,-103.2 -9.2,-104.6 C-7,-106.1 -4.2,-106.1 -2.4,-104.7 C-1.7,-104.1 -1.3,-103.2 -1.1,-102.2 Z');
    s += groove('M-.6,-104.6 C-1,-108.6 -3.4,-111.2 -6.6,-111.4 M-3.2,-105.8 C-4.6,-109 -7.4,-110.4 -10.2,-109.6 M-6.6,-106 C-8.8,-107.6 -11.4,-107.2 -13,-105', 0.4, 0.7);
    s += ridge('M1.1,-104.6 C.9,-108.8 -1.8,-112.4 -5.6,-112.8', 0.55, 0.85);
    // stopy w sandałach spod rąbka
    s += M('M-9.6,-.2 Q-9.8,-1.9 -7.4,-1.9 Q-4.9,-1.9 -4.5,-.3 Z') + M('M4.2,-.3 Q4.4,-2 6.6,-2 Q8.9,-2 9.2,-.5 Z');
    s += '<path d="M-9.8,-.1 H-4.3 M4,-.2 H9.4" stroke="#8f8573" stroke-width=".7"/>';
    // spódnica peplosu do stóp; przy ziemi ciemniej (cień kontaktowy, światło z góry)
    const SK = 'M-10.9,-49 C-11.4,-36 -12.2,-18 -12.7,-3.6 Q-12.9,-1.6 -11.6,-1.3 L-9.8,-1.6 Q-8.6,-.7 -7.2,-1.4 Q-5.8,-.6 -4.4,-1.4 Q-3,-.7 -1.6,-1.3 Q-.2,-.6 1.2,-1.3 Q2.6,-.6 4,-1.5 Q5.4,-.8 6.8,-1.6 Q8.2,-.9 9.6,-1.7 Q11,-1 12.4,-1.8 Q13.2,-2.4 13,-4 C12.8,-9 12.2,-16 12.4,-22 C12.6,-28 12.1,-38 11.2,-49 Z';
    s += M(SK) + `<path d="${SK}" fill="url(#${ga})"/>`;
    // nad nogą podporową fałdy głębokie i proste jak żłobki kolumny
    s += groove('M-9.6,-46 C-9.9,-34 -10.4,-18 -10.8,-2.4 M-7.2,-46.4 C-7.4,-33 -7.6,-17 -7.9,-2 M-4.8,-46.6 C-4.9,-33 -5,-17 -5.2,-1.8 M-2.4,-46.6 C-2.3,-33 -2.4,-17 -2.6,-1.8', 0.75, 0.85);
    s += ridge('M-8.5,-45 C-8.7,-33 -9,-18 -9.4,-3 M-6,-45.4 C-6.1,-33 -6.3,-18 -6.5,-2.6 M-3.6,-45.6 C-3.6,-33 -3.7,-18 -3.9,-2.4', 0.5, 0.55);
    // fałd między nogami, ugięte lewe kolano wypycha tkaninę, fałdy spływają z kolana
    s += groove('M.6,-46 C.9,-36 .8,-24 .9,-2 M3.2,-44 C4.4,-37 4.6,-32 4.2,-29.4 M10.4,-45 C9.8,-38 9.4,-33 9,-30.2 M3.6,-21.8 C5,-14 4.6,-8 4.2,-2.4 M9,-22 C9.8,-15 10.2,-8 10.6,-2.6', 0.6, 0.75);
    s += ridge('M5.6,-31.2 C7.8,-30.8 9,-28.4 8.8,-25 M5.2,-28.4 C6.2,-27.4 6.8,-25.4 6.6,-23', 0.55, 0.65);
    s += groove('M-12.4,-2.4 Q-6,-3 0,-2.4 Q6,-2.8 12.8,-2.8', 0.5, 0.5);
    // cień przewieszki na spódnicy
    s += '<path d="M-11.4,-47.6 Q0,-45.2 12.6,-47.4 L12.4,-45.4 Q0,-43.2 -11.5,-45.6 Z" fill="rgba(60,44,22,.2)"/>';
    if (painted) {
      // meander przy rąbku w kolorze drużyny (pod spodem sepia, żeby był widoczny w każdej barwie)
      let mz = '';
      for (let x = -11.8; x < 11.4; x += 2.5) mz += `M${f1(x)},-3.7 v-2.3 h1.9 v1.2 h-1`;
      const band = 'M-12.5,-6.7 Q0,-7.1 12.7,-6.9 M-12.6,-3.1 Q0,-3.5 12.8,-3.3';
      s += `<path d="${band}${mz}" fill="none" stroke="${SEPIA}" stroke-width=".95" opacity=".45"/><path d="${band}${mz}" fill="none" stroke="${color}" stroke-width=".55"/>`;
    }
    // wąż zwinięty za tarczą: widać zwoje w szparze między peplosem a tarczą i głowę wzniesioną ku bogini
    const coil = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${gm})"${OL}/>${ridge(`M${f1(cx - rx * 0.7)},${f1(cy - ry * 0.25)} Q${cx},${f1(cy - ry * 0.95)} ${f1(cx + rx * 0.7)},${f1(cy - ry * 0.25)}`, 0.4, 0.7)}`;
    s += coil(16.6, -2.2, 4.4, 1.7) + coil(16, -5.6, 3.8, 1.5) + coil(15.3, -8.7, 3.2, 1.3);
    s += limb([[14.8, -9.6], [13.9, -15], [14.2, -21], [14.9, -26.2]], [2.2, 2, 1.8, 1.6]);
    s += M('M15.4,-26.4 C15.6,-28.6 14.4,-30.4 12.6,-30.2 C11.6,-30 11.1,-29.2 11.7,-28.6 C12.5,-27.9 13.9,-27.5 14,-26.2 Z');
    s += groove('M13.6,-12 l1,.6 M13.5,-16 l1,.6 M13.8,-20 l1,.6', 0.4, 0.6);
    if (painted) s += `<circle cx="12.6" cy="-29.4" r=".35" fill="${SEPIA}"/>`;
    // przewieszka (apoptygma) do bioder, z zygzakiem na bokach
    s += M('M-8.8,-59.8 C-10.6,-56 -12.2,-51.4 -12.8,-47.6 L-11.4,-46.2 L-9.6,-47.4 Q-4.4,-45.8 .4,-46.4 Q5.2,-45.8 9.8,-47.2 L11.8,-46 L13.2,-47.4 C12.6,-51.4 11,-56 8.8,-59.8 Z');
    s += groove('M-6.6,-59 C-7.8,-55 -8.8,-51 -9.2,-47.6 M-2.6,-59.2 C-3,-55 -3.2,-50.6 -3.4,-46.6 M2.2,-59.2 C2.6,-55 3,-50.6 3.2,-46.4 M6.4,-59 C7.6,-55 8.6,-51 9.2,-47.4', 0.55, 0.7);
    s += ridge('M-4.6,-58.8 C-5.4,-55 -6,-51 -6.2,-47.2 M4.2,-58.8 C5,-55 5.6,-51 6,-47', 0.45, 0.6);
    // stanik przewieszki, pod egidą w cieniu
    s += M('M-10.8,-77.6 C-11.4,-72 -10.2,-65.2 -8.8,-60.6 L8.8,-60.6 C10.2,-65.2 11.4,-72 10.8,-77.6 Q0,-79.6 -10.8,-77.6 Z');
    s += '<path d="M-10.4,-70 Q-6,-64.6 0,-64.2 Q6,-64.6 10.4,-70 L10.2,-67.6 Q6,-62.6 0,-62.4 Q-6,-62.6 -10.2,-67.6 Z" fill="rgba(60,44,22,.16)"/>';
    s += groove('M-5.8,-68.4 C-6.2,-65.6 -6.4,-63.2 -6.2,-61 M5.8,-68.4 C6.2,-65.6 6.4,-63.2 6.2,-61 M0,-65.6 V-61', 0.45, 0.55);
    // pas z węzłem (dwa węże) na talii
    s += M('M-9,-61.6 Q0,-62.4 9,-61.6 L9,-59.6 Q0,-60.4 -9,-59.6 Z');
    s += M('M-1.8,-61.8 C-2.4,-63.4 -.6,-63.8 0,-62.4 C.6,-63.8 2.4,-63.4 1.8,-61.8 C2.6,-60.6 1.4,-59.4 0,-60.4 C-1.4,-59.4 -2.6,-60.6 -1.8,-61.8 Z');
    // ramiona: prawe (z lewej) w dół do łokcia, przedramię wyciągnięte w przód, dłoń wnętrzem w górę pod Nike;
    // lewe (z prawej) w dół ku krawędzi tarczy
    s += limb([[-10.1, -76.8], [-11.6, -70], [-12.9, -62.6]], [4.4, 3.8, 3.2]) + limb([[-12.9, -62.6], [-16.4, -60.6], [-20.2, -59.2]], [3.2, 2.7, 2.2]);
    s += limb([[10.1, -76.8], [12.5, -69], [14.8, -61.2]], [4.4, 3.8, 3.2]) + limb([[14.8, -61.2], [17.2, -51.6], [19.6, -41.8]], [3.2, 2.7, 2.2]);
    s += ridge('M-9.2,-74 C-9.8,-70 -10.6,-66.6 -11.4,-63.6 M12.4,-74 C13.6,-70 14.6,-66 15.4,-62.4 M16.6,-58 C17.6,-53 18.6,-48 19.6,-43.4', 0.5, 0.6);
    // szyja
    s += M('M-2.5,-84.6 L-2.8,-78.4 L2.8,-78.4 L2.5,-84.6 Z');
    // egida: łuskowa pelerynka na barkach i piersi, dolny brzeg w łuczkach z główkami węży
    const ag = [[11.8, -78.6], [11.4, -73.4], [9.2, -70.2], [6.6, -67.8], [3.4, -66.2], [0, -65.6], [-3.4, -66.2], [-6.6, -67.8], [-9.2, -70.2], [-11.4, -73.4], [-11.8, -78.6]];
    let ad = `M${ag[0][0]},${ag[0][1]}`;
    for (let i = 1; i < ag.length; i++) {
      const [ax, ay] = ag[i - 1];
      const [bx, by] = ag[i];
      ad += ` Q${f1((ax + bx) / 2 + (by - ay) * 0.35)},${f1((ay + by) / 2 - (bx - ax) * 0.35)} ${bx},${by}`;
    }
    ad += ' Q0,-81.6 11.8,-78.6 Z';
    s += `<path d="${ad}" fill="url(#${gm})"${OL}/>`;
    let sc = '';
    for (const [yy, lim] of [[-77.2, 10.4], [-74.8, 10], [-72.4, 8.4], [-70, 6.2], [-67.8, 3.4]]) {
      const row = Math.round((yy + 77.2) / 2.4);
      for (let x = -lim + (row % 2) * 1.1; x <= lim; x += 2.2) sc += `M${f1(x - 0.85)},${f1(yy)} q.85,1 1.7,0`;
    }
    s += `<path d="${sc}" fill="none" stroke="#a89e8a" stroke-width=".35" opacity=".8"/>`;
    let heads = '';
    for (const [hx, hy] of ag.slice(2, -2)) heads += `<circle cx="${f1(hx + (hx > 0 ? 0.5 : hx < 0 ? -0.5 : 0))}" cy="${f1(hy + 0.7)}" r=".62" fill="url(#${gm})" stroke="#978d79" stroke-width=".3"/>`;
    s += heads;
    if (painted) s += `<path d="${ad}" fill="none" stroke="${OCHRE}" stroke-width=".6" opacity=".9"/>`;
    // gorgoneion bez rysów twarzy
    s += `<circle cx="0" cy="-71.6" r="3.2" fill="url(#${gr})"${OL}/><circle cx="0" cy="-71.6" r="2.2" fill="none" stroke="#b3a995" stroke-width=".3"/>`;
    if (painted) s += `<circle cx="0" cy="-71.6" r="3.2" fill="none" stroke="${OCHRE}" stroke-width=".5"/>`;
    // loki na barkach
    s += M('M-4.2,-86 C-5.4,-83 -5.6,-80.4 -6.4,-77.6 C-7,-75.6 -6.6,-73.8 -5.6,-73 C-5.4,-75.4 -4.6,-77.6 -4,-79.8 C-3.6,-81.6 -3.4,-83.4 -3.2,-85.4 Z')
      + M('M4.2,-86 C5.4,-83 5.6,-80.4 6.4,-77.6 C7,-75.6 6.6,-73.8 5.6,-73 C5.4,-75.4 4.6,-77.6 4,-79.8 C3.6,-81.6 3.4,-83.4 3.2,-85.4 Z');
    s += groove('M-4.8,-82 C-5.2,-79.6 -5.6,-77.4 -5.9,-75.4 M4.8,-82 C5.2,-79.6 5.6,-77.4 5.9,-75.4', 0.35, 0.6);
    // twarz en face: owal, włosy falami spod daszka, brwi, oczy, nos, usta
    s += `<path d="M-4.9,-91.2 C-5,-87 -2.8,-83.2 0,-83 C2.8,-83.2 5,-87 4.9,-91.2 C4.8,-94.2 -4.8,-94.2 -4.9,-91.2 Z" fill="url(#${gr})"${OL}/>`;
    s += '<path d="M-3.6,-85.4 Q0,-82.6 3.6,-85.4 Q2.6,-83.4 0,-83.1 Q-2.6,-83.4 -3.6,-85.4 Z" fill="rgba(60,44,22,.12)"/>';
    s += M('M-5,-91.2 C-4.7,-90.2 -3.8,-90.1 -3.2,-90.9 C-2.3,-90.2 -1.2,-90.4 -.7,-91.3 L.7,-91.3 C1.2,-90.4 2.3,-90.2 3.2,-90.9 C3.8,-90.1 4.7,-90.2 5,-91.2 L4.8,-92.4 L-4.8,-92.4 Z');
    const fe = painted ? '#5c4a3a' : '#a59b87';
    s += `<path d="M-3.4,-89.9 Q-2.1,-90.5 -.8,-90 M3.4,-89.9 Q2.1,-90.5 .8,-90" fill="none" stroke="${fe}" stroke-width=".38" stroke-linecap="round"/>`;
    s += `<path d="M-3.1,-89 Q-2,-89.6 -.9,-89 Q-2,-88.5 -3.1,-89 Z M3.1,-89 Q2,-89.6 .9,-89 Q2,-88.5 3.1,-89 Z" fill="${painted ? '#f4efe4' : '#d6cdbb'}" stroke="${fe}" stroke-width=".25"/>`;
    if (painted) s += `<circle cx="-2" cy="-89" r=".4" fill="${SEPIA}"/><circle cx="2" cy="-89" r=".4" fill="${SEPIA}"/>`;
    s += '<path d="M.1,-89.6 L.7,-86.6 Q0,-86.1 -.6,-86.4" fill="none" stroke="#a59b87" stroke-width=".36"/><path d="M.55,-89.2 L1.05,-87" stroke="#fffaf0" stroke-width=".35" opacity=".8"/>';
    s += `<path d="M-1.1,-85.2 Q0,-84.8 1.1,-85.2" stroke="${painted ? RED : '#a59b87'}" stroke-width="${painted ? 0.55 : 0.35}" fill="none" stroke-linecap="round"/>`;
    // hełm attycki: czasza, daszek nad czołem, policzki podniesione i przylegające do czaszy, podstawa grzebienia
    s += `<path d="M-6.1,-91.8 C-6.5,-97.2 -3.6,-101 0,-101.2 C3.6,-101 6.5,-97.2 6.1,-91.8 Z" fill="url(#${gr})"${OL}/>`;
    s += M('M-6.4,-91.4 Q0,-94.4 6.4,-91.4 L6.2,-93.1 Q0,-95.8 -6.2,-93.1 Z');
    s += M('M-5.9,-93 C-6.9,-93.4 -7.3,-94.8 -7.1,-96.2 C-7,-97.2 -6.5,-97.7 -5.9,-97.4 C-5.9,-96 -5.8,-94.4 -5.9,-93 Z')
      + M('M5.9,-93 C6.9,-93.4 7.3,-94.8 7.1,-96.2 C7,-97.2 6.5,-97.7 5.9,-97.4 C5.9,-96 5.8,-94.4 5.9,-93 Z');
    s += M('M-1.7,-101 L-1.3,-103 L1.3,-103 L1.7,-101 Z');
    s += ridge('M2.4,-99.6 C3.8,-98.8 4.9,-97 5.1,-94.9', 0.6, 0.8);
    if (painted) s += `<path d="M-6.2,-93.2 Q0,-95.9 6.2,-93.2" fill="none" stroke="${OCHRE}" stroke-width=".45"/>`;
    // dłoń wnętrzem w górę i Nike na niej: skrzydła, chiton rozwiany w tył, wieniec w dłoniach
    s += M('M-24.6,-59.6 C-24.4,-60.8 -21.6,-61 -20.2,-60.2 C-19.6,-59.4 -20,-58.4 -21.2,-58.2 C-22.6,-58 -24.4,-58.4 -24.6,-59.6 Z');
    const nk = ` fill="url(#${gn})" stroke="#978d79" stroke-width=".32" stroke-linejoin="round"`;
    // Skrzydło Nike: krawędź natarcia gładko od nasady R (punkty kontrolne C1, C2) do końca T, krawędź spływu z powrotem
    // przez punkty tr łukami piór wypukłymi na zewnątrz; bruzdy między piórami i jasna krawędź natarcia (światło
    // z prawej). Oba skrzydła wyrastają z pleców, więc leżą za ciałem i głową Nike.
    const wing = (R, C1, C2, T, tr) => {
      const P = (q) => `${f1(q[0])},${f1(q[1])}`;
      const all = [R, C1, C2, T, ...tr];
      const c = [all.reduce((a, q) => a + q[0], 0) / all.length, all.reduce((a, q) => a + q[1], 0) / all.length];
      const lead = `M${P(R)} C${P(C1)} ${P(C2)} ${P(T)}`;
      let d = lead;
      const pts = [T, ...tr, R];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        let nx = -(b[1] - a[1]) / len;
        let ny = (b[0] - a[0]) / len;
        if (nx * (m[0] - c[0]) + ny * (m[1] - c[1]) < 0) { nx = -nx; ny = -ny; }
        const k = Math.min(0.7, len * 0.3);
        d += ` Q${P([m[0] + nx * k, m[1] + ny * k])} ${P(b)}`;
      }
      let g = '';
      for (const q of tr) g += `M${P([R[0] * 0.5 + q[0] * 0.5, R[1] * 0.5 + q[1] * 0.5])} L${P(q)}`;
      return `<path d="${d} Z"${nk}/>` + groove(g, 0.26, 0.55) + ridge(lead, 0.42, 0.75);
    };
    s += wing([-23.6, -69.8], [-24.2, -76.5], [-27.6, -81.5], [-32.2, -82], [[-30.9, -79], [-29.9, -76.4], [-28.6, -74], [-26.6, -71.6]]);
    s += wing([-21.6, -69.6], [-19, -74.2], [-15.6, -78.6], [-16.2, -83.4], [[-18, -80.6], [-19.4, -77.8], [-20.4, -75], [-21.1, -72.4]]);
    s += `<path d="M-24.4,-69.8 C-24.6,-66.4 -25.6,-62.6 -26.6,-60.2 L-19.8,-60.2 C-20.4,-62.6 -20.6,-66.4 -20.8,-69.8 Z"${nk}/>`;
    s += `<path d="M-24.8,-63.4 C-26.6,-62.8 -28,-61.6 -28.6,-60.4 L-26.2,-60.4 Z"${nk}/>`;
    s += groove('M-23.6,-68.6 C-23.8,-65.6 -24.4,-62.8 -25,-60.6 M-21.8,-68.6 C-21.8,-65.6 -21.6,-62.8 -21.2,-60.6', 0.28, 0.6);
    s += `<ellipse cx="-22.6" cy="-71.8" rx="1.35" ry="1.6"${nk}/>`;
    s += `<path d="M-21.2,-68.8 L-19.3,-67.9" stroke="#b9af9b" stroke-width=".9" stroke-linecap="round"/><circle cx="-18.4" cy="-67.6" r="1" fill="none" stroke="${painted ? OCHRE : '#a59b87'}" stroke-width=".45"/>`;
    // tarcza u lewego boku, na krawędzi: grubość obręczy, obręcz, pole (godło przy malowaniu)
    const tx = 29;
    const ty = -21;
    const rx = 13;
    const ry = 21;
    s += `<ellipse cx="${tx - 1.3}" cy="${ty}" rx="${rx}" ry="${ry}" fill="#a39985" stroke="#978d79" stroke-width=".4"/>`;
    s += `<ellipse cx="${tx}" cy="${ty}" rx="${rx}" ry="${ry}" fill="url(#${gr})"${OL}/>`;
    s += `<ellipse cx="${tx + 0.3}" cy="${ty}" rx="${rx - 1.9}" ry="${ry - 2}" fill="url(#${gr})" stroke="#a39985" stroke-width=".4"/>`;
    s += ridge(`M${tx + 3},${ty - 18.6} C${tx + 8.6},${ty - 15.4} ${tx + 11},${ty - 8} ${tx + 11},${ty}`, 0.6, 0.7);
    if (painted) {
      s += `<ellipse cx="${tx}" cy="${ty}" rx="${rx - 0.95}" ry="${ry - 1}" fill="none" stroke="${OCHRE}" stroke-width=".7"/>`;
      s += `<g transform="translate(${tx + 0.9},${ty - 0.4}) scale(.8,1.2)">${owlOnLight(color, '#ece6d8')}</g>`;
    } else {
      s += `<ellipse cx="${tx + 0.4}" cy="${ty}" rx="2.2" ry="3.4" fill="none" stroke="#b3a995" stroke-width=".4"/>`;
    }
    // lewa dłoń na krawędzi tarczy, obejmuje drzewce
    s += M('M18.6,-40.2 C18.2,-38.4 19.2,-36.6 21,-36.4 C22.6,-36.2 23.4,-37.6 23,-39 C22.6,-40.4 21.4,-41.4 20,-41.4 C19.2,-41.4 18.8,-41 18.6,-40.2 Z');
    s += groove('M19.8,-38.4 L22.4,-38.8', 0.35, 0.6);
    return s;
  }

  // Płaskorzeźba na cokole (narodziny Pandory): rząd postaci bez twarzy na płycinie, w układzie onL/onR.
  // Postać w płaskorzeźbie albo we fryzie (u — środek, b — linia stóp, h — wzrost, k: 0 stoi, 1 idzie z wyciągniętą
  // ręką, 2 siedzi): szaty do kostek, ramiona szersze niż głowa, głowa oddzielona szyją, bez twarzy.
  function reliefFig(u, b, h, k, lean = 0) {
    const P = (dx, dy) => `${f1(u + dx)},${f1(b - dy)}`;
    const w = h * 0.16;
    const rx = f1(w * 0.55);
    const ry = h * 0.1;
    const head = (cx, cy) => `M${P(cx - w * 0.55, cy)} a${rx},${f1(ry)} 0 1 1 ${f1(w * 1.1)},0 a${rx},${f1(ry)} 0 1 1 ${f1(-w * 1.1)},0 Z`;
    if (k === 2) {
      // siedzi na stołku zwrócona w prawo: tułów, kolana, łydki, głowa
      return `M${P(-w * 1.1, 0)} L${P(-w * 1.1, h * 0.42)} L${P(-w * 0.9, h * 0.72)} L${P(w * 0.9, h * 0.72)} L${P(w * 0.8, h * 0.46)} L${P(w * 2.6, h * 0.44)} L${P(w * 2.6, 0)} L${P(w * 1.7, 0)} L${P(w * 1.7, h * 0.3)} L${P(-w * 0.2, h * 0.3)} L${P(-w * 0.2, 0)} Z`
        + head(0, h - ry);
    }
    let d = `M${P(-w * 1.15, 0)} L${P(-w * 0.75 + lean * 0.5, h * 0.48)} L${P(-w * 1.1 + lean, h * 0.7)} Q${P(lean, h * 0.75)} ${P(w * 1.1 + lean, h * 0.7)} L${P(w * 0.75 + lean * 0.5, h * 0.48)} L${P(w * 1.2, 0)} Z`;
    d += head(lean, h - ry);
    if (k === 1) d += `M${P(w * 0.8 + lean, h * 0.62)} L${P(w * 2.6 + lean, h * 0.52)} L${P(w * 2.7 + lean, h * 0.58)} L${P(w * 0.9 + lean, h * 0.71)} Z`;
    return d;
  }

  // Płaskorzeźba na cokole (narodziny Pandory): bogowie w rzędzie na płycinie, w układzie onL/onR; każda postać
  // rzuca w lewo cień na tło płyciny (relief jest wypukły).
  function reliefRow(len, z0, z1, seed) {
    let s = `<rect x="4" y="${-z1}" width="${f1(len - 8)}" height="${f1(z1 - z0)}" fill="rgba(90,70,40,.12)" stroke="rgba(255,250,236,.6)" stroke-width="1"/>`;
    let d = '';
    const n = 6;
    const kinds = [0, 1, 0, 2, 0, 1, 0];
    for (let i = 0; i < n; i++) {
      const u = 8 + ((len - 16) * (i + 0.5)) / n;
      const k = kinds[(i + seed) % kinds.length];
      const h = (z1 - z0) * (k === 2 ? 0.8 : 0.84 + hash(seed, i) * 0.06);
      d += reliefFig(u, -z0 - 0.7, h, k, (hash(seed + i, 3.3) - 0.5) * 0.6);
    }
    return `${s}<path d="${d}" fill="rgba(70,52,30,.35)" transform="translate(-.6,.3)"/><path d="${d}" fill="#f4efe4"/>`;
  }

  // Kadzielnica z brązu na wysokiej nóżce (thymiaterion) z płomykiem w czarze; z (px) — poziom stopnia.
  function thymiaterion(K, gx, gy, z = 0, h = 20) {
    const n1 = K.n1;
    const [bx, by] = K.I(gx, gy, z);
    const top = by - h;
    let s = `<ellipse cx="${n1(bx - 1.5)}" cy="${n1(by + 0.4)}" rx="5" ry="1.8" fill="rgba(35,24,10,.25)"/>`;
    s += `<path d="M${n1(bx - 3.2)},${n1(by + 0.3)} L${n1(bx - 0.5)},${n1(by - 3)} M${n1(bx + 3.2)},${n1(by + 0.3)} L${n1(bx + 0.5)},${n1(by - 3)} M${n1(bx)},${n1(by + 1.2)} L${n1(bx)},${n1(by - 3)}" stroke="#4a3214" stroke-width="1.1" stroke-linecap="round"/>`;
    s += `<path d="M${n1(bx)},${n1(by - 3)} V${n1(top + 3)}" stroke="#6e4f2e" stroke-width="1.6"/><path d="M${n1(bx + 0.35)},${n1(by - 3)} V${n1(top + 3)}" stroke="#b8935a" stroke-width=".45"/>`;
    for (const t of [0.35, 0.7]) s += `<ellipse cx="${n1(bx)}" cy="${n1(by - 3 - (h - 6) * t)}" rx="1.6" ry=".7" fill="#8a6125"/>`;
    s += `<path d="M${n1(bx - 4)},${n1(top + 2.2)} Q${n1(bx)},${n1(top + 6)} ${n1(bx + 4)},${n1(top + 2.2)} Z" fill="#8a6125" stroke="#4a3214" stroke-width=".5"/><ellipse cx="${n1(bx)}" cy="${n1(top + 2.2)}" rx="4" ry="1.3" fill="#3a2a1a"/>`;
    s += `<path d="M${n1(bx + 1.2)},${n1(top + 3.2)} Q${n1(bx + 3)},${n1(top + 3.6)} ${n1(bx + 3.6)},${n1(top + 2.6)}" stroke="#e6c27a" stroke-width=".45" fill="none"/>`;
    s += K.A.fire([bx, top + 2], 0.42);
    return s;
  }

  S.statue = {
    name: 'Posąg Ateny',
    height: 200,
    shadow: [[0.2, 0.2, 3.6, 3.6, 18], [1.15, 1.15, 1.7, 1.7, 52], [1.75, 1.75, 0.55, 0.55, 150]],
    foot: [0.2, 0.2, 3.6, 3.6],
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { boxM, box, stage, grow, onL, onR, I, n1 } = K;
      const zp = 52;
      const painted = p >= 0.9;
      const ids = { gm: `${id}-at-gm`, gr: `${id}-at-gr`, gn: `${id}-at-gn`, ga: `${id}-at-ga` };
      const gm = ids.gm;
      let s = `<defs>${statueGrad(gm, -17, 23)}${roundGrad(ids.gr)}${bboxGrad(ids.gn)}`
        + `<linearGradient id="${ids.ga}" gradientUnits="userSpaceOnUse" x1="0" y1="-44" x2="0" y2="0"><stop offset="0" stop-color="#3c2c14" stop-opacity="0"/><stop offset=".7" stop-color="#3c2c14" stop-opacity=".07"/><stop offset="1" stop-color="#3c2c14" stop-opacity=".26"/></linearGradient></defs>`;
      // krepida z marmuru hymettyjskiego: trzy stopnie, cień kontaktowy; stopień bez następnego pokazuje rdzeń z gruzu
      s += aoFoot(K, 0.2, 0.2, 3.6, 3.6, 1.2);
      const top = (next) => (p >= next ? 'pave' : 'core');
      s += stage(0.08, boxM(0.2, 0.2, 3.6, 3.6, 6, HYM[0], 0, 'stone', top(0.12)));
      s += stage(0.12, boxM(0.45, 0.45, 3.1, 3.1, 6, HYM[1], 6, 'stone', top(0.16)));
      s += stage(0.16, boxM(0.7, 0.7, 2.6, 2.6, 6, HYM[2], 12, 'stone', 'pave'));
      if (p >= 0.16 && p < 0.18) s += chalk(K, [[1.12, 1.12, 18], [2.88, 1.12, 18], [2.88, 2.88, 18], [1.12, 2.88, 18]], 'ochre');
      // rusztowanie rzeźbiarzy od tyłu (litera U wokół cokołu), rośnie razem z rzeźbą
      const fS = grow(0.36, 0.9);
      if (p < 0.97 && p >= 0.2) {
        const h = clamp(zp + 14 + fS * 108, 46, 176);
        s += scaffold(K, [[0.95, 3.05, h * 0.92, 1.15, 2.85], [0.95, 1.9, h, 1.15, 1.9], [0.95, 0.95, h, 1.15, 1.15]], 1)
          + scaffold(K, [[0.95, 0.95, h, 1.15, 1.15], [1.9, 0.95, h, 1.9, 1.15], [3.05, 0.95, h * 0.92, 2.85, 1.15]], -1);
      }
      // cokół z marmuru pentelickiego: profil dolny, trzon z płaskorzeźbą, gzyms
      const fP = grow(0.18, 0.32);
      s += stage(0.18, boxM(1.12, 1.12, 1.76, 1.76, 7, '#ddd6c7', 18, 'marble'));
      s += stage(0.18, `<path d="${(() => { const a = I(1.12, 2.88, 25); const b = I(2.88, 2.88, 25); const c = I(2.88, 1.12, 25); return `M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}L${n1(c[0])},${n1(c[1])}`; })()}" fill="none" stroke="rgba(255,250,238,.6)" stroke-width=".8"/>`);
      s += rising(K, 1.28, 1.28, 1.44, 1.44, zp - 6 - 25, PEN, 25, fP, 'marble', 3);
      if (p >= 0.34) {
        const u = 1.44 * 32;
        s += onR(2.72, 2.72, reliefRow(u, 29, 41, 2)) + onL(2.72, 1.28, reliefRow(u, 29, 41, 7));
      }
      s += stage(0.34, boxM(1.18, 1.18, 1.64, 1.64, 6, '#f0ebe0', zp - 6, 'marble'));
      if (p >= 0.34) {
        const gz = (Y, x1, len) => onL(Y, x1, `<rect x="0" y="${-zp + 1.2}" width="${len}" height="1" fill="rgba(255,252,244,.5)"/><rect x="0" y="${-zp + 5.2}" width="${len}" height=".8" fill="rgba(60,44,22,.3)"/>`);
        s += gz(2.82, 1.18, 1.64 * 32) + onR(2.82, 2.82, `<rect x="0" y="${-zp + 1.2}" width="${1.64 * 32}" height="1" fill="rgba(255,252,244,.55)"/><rect x="0" y="${-zp + 5.2}" width="${1.64 * 32}" height=".8" fill="rgba(60,44,22,.28)"/>`);
      }
      // rzeźba: gotowa część przycięta do wysokości od stóp, nad krawędzią pracy surowy blok marmuru;
      // na gotowym cokole leży sam blok, zanim dłuto zejdzie do stóp — żadnego ducha postaci w powietrzu
      const foot = I(2, 2, zp);
      s += `<g transform="translate(${n1(foot[0])},${n1(foot[1])})">`;
      if (fS >= 1) s += athena(ids, color, painted, p >= 0.9);
      else if (p >= 0.34) {
        const topY = -fS * ATH_H;
        if (fS > 0) s += `<clipPath id="${id}-at-sc"><rect x="-40" y="${n1(topY)}" width="90" height="${n1(-topY + 4)}"/></clipPath><g clip-path="url(#${id}-at-sc)">${athena(ids, color, false, false)}</g>`;
        // szerokość surowego bloku nad krawędzią pracy: tarcza, biodra z dłonią na tarczy, ramiona z Nike, głowa z grzebieniem
        const w = topY > -44 ? [-13.5, 43] : topY > -58 ? [-14, 24.5] : topY > -80 ? [-34, 21] : [-15.5, 9];
        const mid = (w[0] + w[1]) / 2;
        s += `<path d="M${w[0]},${n1(topY + 1)} L${w[0] + 1},${n1(topY - 9)} L${w[0] + 7},${n1(topY - 10.6)} L${n1(mid)},${n1(topY - 9.2)} L${w[1] - 6},${n1(topY - 10.6)} L${w[1]},${n1(topY - 8.4)} L${w[1]},${n1(topY + 1)} Z" fill="url(#${gm})" stroke="#a39985" stroke-width=".7"/>`
          + `<path d="M${w[0] + 4},${n1(topY - 5)} l3,-2 M${n1(mid - 3)},${n1(topY - 3)} l4,-2.5 M${w[1] - 8},${n1(topY - 6)} l3,-1.5 M${n1(mid + 5)},${n1(topY - 7)} l2.4,-1.2" stroke="#b3a996" stroke-width=".8"/>`;
      }
      s += '</g>';
      // kadzielnice na stopniach i semejony drużyny w narożnikach krepidy
      if (p >= 0.93) s += thymiaterion(K, 3.1, 0.92, 18) + thymiaterion(K, 0.92, 3.1, 18);
      if (p >= 0.95) s += A.standard(x0 + 3.55, y0 + 0.45, 12, color, 56) + A.standard(x0 + 0.45, y0 + 3.55, 12, color, 56);
      return s;
    },
  };

  // ======================================================================
  //  ŚWIĄTYNIA JOŃSKA NA WZÓR ERECHTEJONU — research
  // ======================================================================
  // Kora z Portyku Kor: stopy w (0,0), ok. 25 j. z kapitelem na głowie (echinus z jajownikiem i abakus). Peplos
  // z przewieszką, loki na barkach, ugięte lewe kolano (lustrzane kory mają prawe), lewa dłoń z fialą przy biodrze.
  function kore(g, painted) {
    const ol = ' stroke="#978d79" stroke-width=".28" stroke-linejoin="round"';
    const M = (d) => `<path d="${d}" fill="url(#${g})"${ol}/>`;
    const ln = (d, w = 0.26, o = 0.8) => `<path d="${d}" fill="none" stroke="#a0957f" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
    let s = '';
    s += M('M-2,-.1 Q-2,-.9 -1.1,-.9 Q-.3,-.9 -.2,-.1 Z M.5,-.1 Q.5,-.8 1.3,-.8 Q2.1,-.8 2.2,-.1 Z');
    s += M('M-2.6,-12.6 C-2.7,-8.4 -2.9,-3.4 -3,-.5 Q0,-.1 3,-.5 C3,-2.6 2.9,-4.6 3,-6.4 C3.1,-8.4 2.8,-10.6 2.6,-12.6 Z');
    s += ln('M-2,-12 C-2.1,-8 -2.2,-4 -2.3,-.7 M-1.2,-12.2 C-1.2,-8 -1.3,-4 -1.4,-.6 M-.4,-12.2 C-.4,-8 -.4,-4 -.5,-.5');
    s += '<ellipse cx="1.5" cy="-6.6" rx=".95" ry="1.7" fill="#fffaf0" opacity=".4"/>';
    s += ln('M.8,-4.8 Q1.2,-2.6 1,-.5 M2.2,-5 Q2.5,-2.8 2.6,-.6');
    s += '<path d="M-2.9,-12.4 Q0,-11.6 2.9,-12.4 L2.85,-11.4 Q0,-10.7 -2.85,-11.4 Z" fill="rgba(60,44,22,.22)"/>';
    s += M('M-2.8,-17.8 Q0,-18.6 2.8,-17.8 C3,-16 2.8,-14.4 3,-12.4 Q1.5,-11.9 0,-12.3 Q-1.5,-11.9 -3,-12.4 C-2.8,-14.4 -3,-16 -2.8,-17.8 Z');
    s += ln('M-1.6,-17 C-1.8,-15.4 -2,-14 -2.1,-12.6 M0,-16.4 V-12.5 M1.6,-17 C1.8,-15.4 2,-14 2.1,-12.6', 0.24, 0.7);
    if (painted) s += `<path d="M-2.9,-12.6 Q-1.5,-12.1 0,-12.5 Q1.5,-12.1 2.9,-12.6" fill="none" stroke="${RED}" stroke-width=".3" opacity=".8"/>`;
    s += `<path d="${tube([[-2.7, -17.4], [-3.1, -14.8], [-3.2, -12]], [1.15, 0.95, 0.8])}" fill="url(#${g})"${ol}/>`;
    s += `<path d="${tube([[2.7, -17.4], [3.2, -15], [3.1, -12.8]], [1.15, 0.95, 0.8])}" fill="url(#${g})"${ol}/>`;
    s += `<ellipse cx="3" cy="-12.3" rx="1.15" ry=".42" fill="url(#${g})"${ol}/>`;
    s += M('M-.65,-19.2 L-.7,-17.9 L.7,-17.9 L.65,-19.2 Z');
    s += `<ellipse cx="0" cy="-20.7" rx="1.55" ry="1.9" fill="url(#${g})"${ol}/>`;
    s += '<path d="M-1.1,-19.5 Q0,-18.7 1.1,-19.5 Q.6,-18.9 0,-18.85 Q-.6,-18.9 -1.1,-19.5 Z" fill="rgba(60,44,22,.15)"/>';
    s += M('M-1.2,-20.2 C-1.8,-19.2 -2.2,-18 -2.4,-16.6 L-1.8,-16.7 C-1.7,-17.9 -1.4,-18.9 -1,-19.6 Z M1.2,-20.2 C1.8,-19.2 2.2,-18 2.4,-16.6 L1.8,-16.7 C1.7,-17.9 1.4,-18.9 1,-19.6 Z');
    s += M('M-1.75,-21 C-1.8,-22.4 -1,-22.8 0,-22.8 C1,-22.8 1.8,-22.4 1.75,-21 L1.4,-20.6 C1.1,-21.5 -1.1,-21.5 -1.4,-20.6 Z');
    s += M('M-2.4,-24.3 Q-2.7,-23.2 -1.8,-22.6 L1.8,-22.6 Q2.7,-23.2 2.4,-24.3 Z');
    s += `<rect x="-2.9" y="-25" width="5.8" height=".75" fill="url(#${g})"${ol}/>`;
    if (painted) s += `<path d="M-1.9,-23.5 h.6 m1.1,0 h.6 m1.1,0 h.6" stroke="${RED}" stroke-width=".35"/><path d="M-1.35,-23.5 h.6 m1.1,0 h.6" stroke="${BLUE}" stroke-width=".35"/>`;
    return s;
  }

  S.temple = {
    name: 'Świątynia jońska',
    height: 158,
    shadow: [[0.12, 0.5, 3.8, 2.4, 106], [0.55, 2.9, 1.0, 0.43, 66]],
    foot: [0.12, 0.5, 3.8, 3.0],
    draw(x0, y0, p, color, id, A) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { box, boxM, stage, grow, onL, onR, I, n1, Q } = K;
      const painted = p >= 0.9;
      const zs = 15; // stylobat
      const HC = 60; // kolumna z bazą i kapitelem: ok. 9 średnic, front prawie tak szeroki jak wysoki
      const zE = zs + HC; // spód architrawu
      const zA = zE + 8; // wierzch architrawu
      const zF = zA + 7.4; // wierzch fryzu
      const zC = zF + 3.6; // wierzch gzymsu
      const rh = 13; // spadek dachu ok. 14°
      const ro = 0.05;
      const R = 0.075;
      const xCol = 3.6;
      const yCol = [0.88, 1.208, 1.536, 1.864, 2.192, 2.52];
      // Lico architrawu i fryzu od frontu leży tuż przed osiami kolumn, a gzyms wystaje o 0,04 pola. Kapitel jest
      // rysowany w płaszczyźnie osi, a lico wysunięte o d zasłania z góry 32·d px jego wierzchu — przy 0,1 pola
      // architraw chował woluty prawie całe; przy 0,025 zasłania tylko abakus.
      const XE = xCol + 0.025;
      const XC = XE + 0.04;
      const zP = zs + 16; // podest-parapet portyku kor: ok. 0,27 kolumny nad stylobatem
      const KH = 25; // kora z kapitelem: ok. 0,42 kolumny (w Erechtejonie 2,3 m wobec 6,6 m)
      const gc = `${id}-at-gc`;
      const gk = `${id}-at-gk`;
      const gkm = `${id}-at-gkm`;
      const gp = `${id}-at-gp`;
      let s = `<defs>${colGrad(gc)}${bboxGrad(gk)}${bboxGrad(gkm, true)}`
        + `<radialGradient id="${gp}"><stop offset="0" stop-color="#dcc7a0" stop-opacity=".2"/><stop offset=".6" stop-color="#dcc7a0" stop-opacity=".09"/><stop offset="1" stop-color="#dcc7a0" stop-opacity="0"/></radialGradient></defs>`;

      // krepida z marmuru hymettyjskiego: trzy stopnie; stopień bez następnego pokazuje rdzeń z gruzu
      const KR = [[0.12, 0.5, 3.8, 2.4, 0, 0.1], [0.22, 0.6, 3.6, 2.2, 5, 0.14], [0.32, 0.7, 3.4, 2.0, 10, 0.18]];
      s += aoFoot(K, 0.12, 0.5, 3.8, 2.4, 1.2);
      KR.forEach(([x, y, w, d, z, t], i) => {
        s += stage(t, boxM(x, y, w, d, 5, HYM[i], z, 'stone', i < 2 ? (p >= KR[i + 1][5] ? 'pave' : 'core') : 'pave'));
      });
      // ochrowy plan na stylobacie (mury celli, ściana wschodnia, anty) i wapienny obrys podestu portyku na ziemi
      if (p >= 0.18 && p < 0.3) {
        s += chalk(K, [[0.45, 0.83, zs], [3.5, 0.83, zs], [3.5, 2.57, zs], [0.45, 2.57, zs]], 'ochre')
          + chalk(K, [[3.24, 0.99, zs], [3.24, 2.41, zs]], 'ochre', false) + chalk(K, [[0.61, 0.99, zs], [3.24, 0.99, zs], [3.24, 2.41, zs], [0.61, 2.41, zs]], 'ochre');
      }
      if (p >= 0.18 && p < 0.24) s += chalk(K, [[0.55, 2.92, 0], [0.55, 3.3, 0], [1.55, 3.3, 0], [1.55, 2.92, 0]], 'lime', false);

      // mury celli z marmuru: zachodni i północny (tylne), wnętrze w cieniu, wschodni z drzwiami, południowy
      const fW = grow(0.28, 0.56);
      const hW = HC * fW;
      if (p >= 0.28) {
        s += rising(K, 0.45, 0.99, 0.16, 1.42, HC, PEN, zs, fW, 'marble', 2) + rising(K, 0.45, 0.83, 3.05, 0.16, HC, PEN, zs, fW, 'marble', 3);
        // posadzka w celli w cieniu wysokich murów
        if (hW > 18) s += Q([[0.61, 0.99, zs], [3.24, 0.99, zs], [3.24, 2.41, zs], [0.61, 2.41, zs]], `rgba(30,20,8,${f2(0.12 + 0.3 * fW)})`);
      }
      // pronaos pod dachem w cieniu
      if (p >= 0.82) s += Q([[3.4, 0.83, zs], [3.72, 0.83, zs], [3.72, 2.57, zs], [3.4, 2.57, zs]], 'rgba(40,28,12,.22)');
      if (p >= 0.28) {
        s += rising(K, 3.24, 0.99, 0.16, 1.42, HC, PEN, zs, fW, 'marble', 4);
        if (fW >= 1) {
          // ściana wschodnia: drzwi jońskie (ościeże zwężone ku górze, nadproże na konsolach), dwa małe okna
          const u = 22.7;
          const dz = 40;
          let f = `<path d="M${u - 8.6},${-zs} L${u - 7.6},${-zs - dz - 2.6} L${u + 7.6},${-zs - dz - 2.6} L${u + 8.6},${-zs} Z" fill="#e6dfd0" stroke="#a99f8c" stroke-width=".4"/>`
            + `<path d="M${u - 6.6},${-zs} L${u - 5.8},${-zs - dz} L${u + 5.8},${-zs - dz} L${u + 6.6},${-zs} Z" fill="#2a1d12"/>`
            + `<rect x="${u - 10}" y="${-zs - dz - 5.6}" width="20" height="3" fill="#f1ece2" stroke="#a99f8c" stroke-width=".35"/>`
            + `<path d="M${u - 9.6},${-zs - dz - 2.6} v4 h1.4 v-4 M${u + 8.2},${-zs - dz - 2.6} v4 h1.4 v-4" fill="#e6dfd0" stroke="#a99f8c" stroke-width=".35"/>`;
          if (painted) {
            f += `<path d="M${u - 6.2},${-zs} L${u - 5.5},${-zs - dz + 1} L${u - 0.3},${-zs - dz + 1} L${u - 0.3},${-zs} Z" fill="#a87c3a"/><path d="M${u + 0.3},${-zs} L${u + 0.3},${-zs - dz + 1} L${u + 5.5},${-zs - dz + 1} L${u + 6.2},${-zs} Z" fill="#94692c"/>`;
            let studs = '';
            for (const zz of [7, 16, 25, 34]) for (const k of [-4.4, -2, 2, 4.4]) studs += `<circle cx="${u + k}" cy="${-zs - zz}" r=".55" fill="#e6c27a"/>`;
            f += studs + `<path d="M${u},${-zs} V${-zs - dz + 1}" stroke="#4a3010" stroke-width=".8"/>`;
            f += `<rect x="${u - 10}" y="${-zs - dz - 5.6}" width="20" height=".7" fill="${RED}" opacity=".8"/>`;
          }
          for (const wu of [12.2, 33.3]) f += `<rect x="${wu - 3.4}" y="${-zs - 52}" width="6.8" height="11" fill="#e6dfd0" stroke="#a99f8c" stroke-width=".35"/><rect x="${wu - 2.3}" y="${-zs - 50.6}" width="4.6" height="8.2" fill="#2a1d12"/>`;
          s += onR(3.4, 2.41, f);
          if (p >= 0.82) s += A.poly(A.faceR(x0 + 3.4, y0 + 0.99, y0 + 2.41, zs, zE), 'rgba(30,20,8,.28)');
        }
      }
      if (p >= 0.28) {
        s += rising(K, 0.45, 2.41, 3.05, 0.16, HC, PEN, zs, fW, 'marble', 5);
        if (fW >= 1) {
          // ściana południowa: profilowana stopa muru i wieniec (epikranitis) z jajownikiem pod architrawem; anta
          const len = 3.05 * 32;
          let f = `<rect x="0" y="${-zs - 3.4}" width="${len}" height="3.4" fill="rgba(90,70,40,.12)"/><rect x="0" y="${-zs - 3.8}" width="${len}" height=".6" fill="rgba(255,250,236,.5)"/>`
            + `<rect x="0" y="${-zE + 0.2}" width="${len}" height="3.2" fill="rgba(255,250,240,.35)"/><rect x="0" y="${-zE + 3.4}" width="${len}" height=".6" fill="rgba(60,44,22,.3)"/>`;
          if (painted) {
            let eg = '';
            let dt = '';
            for (let u = 0.8, i = 0; u < len - 1; u += 1.6, i++) {
              if (i % 2) dt += `M${f1(u)},${-zE + 1.8}h1`;
              else eg += `M${f1(u)},${-zE + 1.8}h1`;
            }
            f += `<path d="${eg}" stroke="${RED}" stroke-width=".55"/><path d="${dt}" stroke="${BLUE}" stroke-width=".55"/>`;
          }
          // miodowa patyna marmuru (biblia §1.3: żyłki do 15%) i jaśniejsze zacieki pod wieńcem muru
          let pt = '';
          for (let i = 0; i < 5; i++) {
            const u = 8 + hash(i, 4.2) * (len - 16);
            const z = zs + 8 + hash(i, 7.7) * (HC - 22);
            pt += `<ellipse cx="${f1(u)}" cy="${f1(-z)}" rx="${f1(6 + hash(i, 1.9) * 9)}" ry="${f1(3 + hash(i, 2.3) * 5)}" fill="url(#${gp})"/>`;
          }
          let st = '';
          for (let i = 0; i < 6; i++) {
            const u = 5 + hash(i, 9.4) * (len - 10);
            st += `M${f1(u)},${-zE + 4}V${f1(-zE + 9 + hash(i, 3.1) * 16)}`;
          }
          f += `${pt}<path d="${st}" stroke="rgba(150,132,100,.12)" stroke-width="${f1(1.6)}" stroke-linecap="round" fill="none"/>`;
          s += onL(2.57, 0.45, f);
          s += onR(3.5, 2.57, `<rect x="0" y="${-zE + 0.2}" width="5.1" height="3.2" fill="rgba(255,250,240,.45)"/><rect x="0" y="${-zE + 3.4}" width="5.1" height=".6" fill="rgba(60,44,22,.3)"/><rect x="0" y="${-zs - 3.4}" width="5.1" height="3.4" fill="rgba(90,70,40,.12)"/>`);
          // pod dachem portyku kor ściana za korami w cieniu
          if (p >= 0.68) s += A.poly(A.faceL(y0 + 2.57, x0 + 0.55, x0 + 1.55, zP, zP + KH + 2), 'rgba(30,20,8,.3)');
        }
      }

      // podest-parapet portyku kor (od ziemi, wbudowany w krepidę), profil dolny i wieniec; posadzka portyku
      const fPd = grow(0.22, 0.42);
      if (p >= 0.22) {
        s += rising(K, 0.55, 2.57, 1.0, 0.73, zP - 2.4, PEN, 0, fPd, 'marble', 21);
        // profil dolny tylko jako wąskie pasy przed licami (pełna płyta zamalowałaby dół podestu)
        s += box(0.52, 3.3, 1.06, 0.04, 2.6, '#d9d2c3', 0) + box(1.55, 2.57, 0.03, 0.73, 2.6, '#d9d2c3', 0);
        if (fPd >= 1) {
          s += boxM(0.52, 2.57, 1.06, 0.77, 2.4, '#f1ece2', zP - 2.4, 'marble', 'pave');
          s += onL(3.34, 0.52, `<rect x="0" y="${-zP + 0.9}" width="${1.06 * 32}" height=".6" fill="rgba(60,44,22,.3)"/>`);
          // wejście do portyku od wschodu: niskie drzwiczki w parapecie przy ścianie
          s += onR(1.55, 3.3, `<rect x="16.6" y="${-zP + 3}" width="5.6" height="13.6" fill="#2a1d12"/><rect x="16" y="${-zP + 2.2}" width="6.8" height="1" fill="#f1ece2"/>`);
          if (p >= 0.68) s += Q([[0.55, 2.57, zP], [1.55, 2.57, zP], [1.55, 3.3, zP], [0.55, 3.3, zP]], 'rgba(30,20,8,.26)');
        }
        // przednie pasy krepidy (od podestu na wschód) — stoją przed bokiem podestu
        KR.forEach(([x, y, w, d, z, t], i) => {
          if (p >= t) s += boxM(1.55, 2.57, x + w - 1.55, y + d - 2.57, 5, HYM[i], z, 'stone', i < 2 ? (p >= KR[i + 1][5] ? 'pave' : 'core') : 'pave');
        });
      }

      // kolumny frontu: bazy i bębny rosną, kapitele z wolutami na końcu
      const fC = grow(0.2, 0.5);
      const drums = Math.floor(5 * fC + 1e-9);
      if (p >= 0.18) s += yCol.map((y) => drumIonic(K, xCol, y, zs, HC, R, gc, fC, 5, painted)).join('');

      // belkowanie: architraw z trzema fasciami, fryz z ciemnego wapienia z postaciami, gzyms
      const WE = XE - 0.42; // długość belkowania wzdłuż x
      const entFaces = (full) => onL(2.6, 0.42, ionicEntFace(WE * 32, zE, painted && full, 11, { frieze: p >= 0.66, shade: -0.12 }))
        + onR(XE, 2.6, ionicEntFace(1.8 * 32, zE, painted && full, 5, { frieze: p >= 0.66 }));
      if (p >= 0.82) {
        s += box(0.42, 0.8, WE, 1.8, 8, PEN, zE) + box(0.42, 0.8, WE, 1.8, 7.4, PEN, zA) + box(0.38, 0.76, XC - 0.38, 1.88, 3.6, '#f1ece2', zF);
        s += entFaces(true);
      } else if (p >= 0.6) {
        // zanim stanie dach: belkowanie to obramowanie wokół otwartego wnętrza (nigdy jasne wieko); na koronie
        // murów kładzie się kolejno belki stropu
        const zt = p >= 0.7 ? zC : p >= 0.66 ? zF : zA;
        const joists = [0.95, 1.4, 1.85, 2.3, 2.75].slice(0, p >= 0.7 ? 5 : Math.max(0, Math.floor(1 + 5 * grow(0.62, 0.7))));
        for (const xa of joists) s += box(xa - 0.05, 0.99, 0.1, 1.42, 4, '#7d5530', zE) + K.S2([xa + 0.04, 0.99, zE + 4], [xa + 0.04, 2.41, zE + 4], 'rgba(255,226,178,.45)', 0.6);
        const layer = (z, h, c, ext) => {
          const e = ext ? 0.04 : 0;
          return box(0.42 - e, 0.8 - e, WE + 2 * e, 0.2 + e, h, c, z) + box(0.42 - e, 1.0, 0.2 + e, 1.4, h, c, z)
            + box(3.22, 1.0, XE - 3.22 + e, 1.4, h, c, z) + box(0.42 - e, 2.4, WE + 2 * e, 0.2 + e, h, c, z);
        };
        s += layer(zE, 8, PEN, false);
        if (p >= 0.66) s += layer(zA, 7.4, PEN, false);
        if (p >= 0.7) s += layer(zF, 3.6, '#f1ece2', true);
        s += entFaces(false);
        if (p < 0.7) s += outlineBox(K, 0.42, 0.8, WE, 1.8, p >= 0.66 ? 3.6 : 7.4, zt);
      }
      // dach: krokwie, potem płyty marmuru; fronton z tympanonem (malowany na błękit), antefiksy i akroteria
      const zr = zC;
      if (p >= 0.76 && p < 0.82) {
        let raft = '';
        for (let x = 0.4; x <= XC - 0.02; x += 0.3) raft += K.S2([x, 0.78, zr], [x, 1.7, zr + rh], '#8b5a2b', 1.6) + K.S2([x, 2.62, zr], [x, 1.7, zr + rh], '#8b5a2b', 1.6);
        raft += K.S2([0.36, 1.7, zr + rh], [XC + 0.02, 1.7, zr + rh], '#6b4421', 2.4);
        s += raft;
      } else if (p >= 0.82) {
        s += roofX(K, 0.38, 0.76, XC - 0.38, 1.88, zr, rh, '#ddd6c6', PEN, ro);
        const X = XC + ro;
        const Wd = (1.88 + 2 * ro) * 32;
        let t = `<path d="M3.4,-${zr + 1.2} L${f1(Wd / 2)},-${f1(zr + rh - 2.4)} L${f1(Wd - 3.4)},-${zr + 1.2} Z" fill="${painted ? BLUE : '#d9d1c1'}"/>`;
        t += `<path d="M0,-${zr} L${f1(Wd / 2)},-${zr + rh} L${f1(Wd)},-${zr}" fill="none" stroke="#f3eee4" stroke-width="2" stroke-linejoin="round"/><path d="M0,-${f1(zr - 0.4)} H${f1(Wd)}" stroke="#f3eee4" stroke-width="1.4"/>`;
        if (painted) t += `<path d="M1.6,-${f1(zr + 1.6)} L${f1(Wd / 2)},-${f1(zr + rh + 0.6)} L${f1(Wd - 1.6)},-${f1(zr + 1.6)}" fill="none" stroke="${RED}" stroke-width=".5" opacity=".85"/>`;
        s += onR(X, 2.64 + ro, t);
        if (p >= 0.88) {
          let an = '';
          for (let u = 3.4; u < (XC - 0.38 + 2 * ro) * 32 - 2; u += 6.8) {
            an += `<path d="M${f1(u - 1.3)},-${zr} Q${f1(u - 1.6)},-${f1(zr + 3)} ${f1(u)},-${f1(zr + 4)} Q${f1(u + 1.6)},-${f1(zr + 3)} ${f1(u + 1.3)},-${zr} Z" fill="#ece5d6" stroke="#a99f8c" stroke-width=".35"/>`;
            if (painted) an += `<circle cx="${f1(u)}" cy="-${f1(zr + 1.5)}" r=".55" fill="${RED}"/>`;
          }
          s += onL(2.64 + ro, 0.38 - ro, an);
          const apex = I(X, 1.7, zr + rh);
          s += palmette(apex[0], apex[1] + 1, 0.95, painted);
          for (const yy of [0.76 - ro, 2.64 + ro]) { const c = I(X, yy, zr); s += palmette(c[0], c[1], 0.55, painted); }
          const back = I(0.38 - ro, 1.7, zr + rh);
          s += palmette(back[0], back[1] + 1, 0.8, painted);
        }
      }

      // kory na podeście (od tyłu ku przodowi), potem ich belkowanie z ząbkami bez fryzu i płaski dach
      const KO = [[0.7, 2.85], [1.4, 2.85], [0.7, 3.15], [0.933, 3.15], [1.167, 3.15], [1.4, 3.15]];
      if (fPd >= 1) {
        KO.map((q, i) => [...q, i]).sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(([kx, ky, i]) => {
          if (p >= 0.46 + i * 0.026) {
            const [fx, fy] = I(kx, ky, zP);
            const mir = kx > 1.05;
            s += `<g transform="translate(${n1(fx)},${n1(fy)})${mir ? ' scale(-1,1)' : ''}"><ellipse cx="${mir ? 0.4 : -0.4}" cy=".2" rx="3.4" ry="1.2" fill="rgba(40,28,12,.25)"/>${kore(mir ? gkm : gk, painted)}</g>`;
          } else s += colMark(K, kx, ky, zP, 0.05);
        });
      }
      if (p >= 0.64) {
        const zK = zP + KH;
        // Lica architrawu portyku tuż przed korami (przedni rząd y 3.15, prawy x 1.4), żeby z góry nie zasłaniały
        // kapiteli na ich głowach (jak przy kolumnach frontu); ząbki, gzyms i płyta dachu wystają kolejno dalej.
        const YK = 3.18;
        const XK = 1.43;
        s += box(0.6, 2.57, XK - 0.6, YK - 2.57, 4.4, PEN, zK);
        s += onL(YK, 0.6, `<rect x="0" y="${-zK - 1.5}" width="${f1((XK - 0.6) * 32)}" height=".5" fill="rgba(70,52,30,.3)"/><rect x="0" y="${-zK - 3}" width="${f1((XK - 0.6) * 32)}" height=".5" fill="rgba(70,52,30,.3)"/>`)
          + onR(XK, YK, `<rect x="0" y="${-zK - 1.5}" width="${f1((YK - 2.57) * 32)}" height=".5" fill="rgba(70,52,30,.3)"/><rect x="0" y="${-zK - 3}" width="${f1((YK - 2.57) * 32)}" height=".5" fill="rgba(70,52,30,.3)"/>`);
        if (p >= 0.68) {
          s += box(0.585, 2.57, XK + 0.015 - 0.585, YK + 0.02 - 2.57, 2.4, '#ebe5d8', zK + 4.4) + onL(YK + 0.02, 0.585, dentilFace((XK + 0.015 - 0.585) * 32, zK + 4.4, zK + 6.8)) + onR(XK + 0.015, YK + 0.02, dentilFace((YK + 0.02 - 2.57) * 32, zK + 4.4, zK + 6.8));
          s += box(0.56, 2.57, XK + 0.04 - 0.56, YK + 0.06 - 2.57, 3, '#f1ece2', zK + 6.8) + onL(YK + 0.06, 0.56, `<rect x="0" y="${-zK - 7.6}" width="${f1((XK + 0.04 - 0.56) * 32)}" height=".7" fill="rgba(60,44,22,.36)"/>`);
          s += boxM(0.57, 2.57, XK + 0.03 - 0.57, YK + 0.04 - 2.57, 1.4, '#ddd6c6', zK + 9.8, 'marble', 'pave');
        }
      }

      // rusztowania: przed kolumnadą (przerwa na drzwi), wzdłuż ściany na wschód od portyku i niskie przed korami
      if (p >= 0.2 && p < 0.97) {
        const hNow = p < 0.6 ? zs + HC * Math.max(drums / 5, fW) : p < 0.82 ? zC : zC + rh;
        const h = clamp(hNow + 12, 30, zC + rh + 8);
        s += scaffold(K, [2.66, 2.12, 1.28, 0.74].map((y) => [4.06, y, h, 3.74, y]), 2, true);
        s += basket(K, 4.06, 2.66, h - 2, 0.12, 0.16, 26);
        s += scaffold(K, [1.75, 2.42, 3.1, 3.76].map((x) => [x, 3.06, h, x, 2.62]), 1, true);
      }
      if (p >= 0.22 && p < 0.7) {
        const hp = clamp((p < 0.42 ? (zP - 2.4) * fPd : p < 0.64 ? zP + KH : zP + KH + 12) + 12, 26, zP + KH + 24);
        s += scaffold(K, [0.4, 1.06, 1.72].map((x) => [x, 3.52, hp, x, 3.34]), -1, true);
      }
      // flagi drużyny na kalenicy przy szczycie zachodnim i na tylnym narożu frontu (nie wyżej niż świątynia Antyku)
      if (p >= 0.95) s += A.flag(x0 + 0.62, y0 + 1.7, zr + rh - 0.5, color, 18) + A.flag(x0 + XC - 0.04, y0 + 0.74, zr + 1, color, 16);
      return s;
    },
  };

  // Rysunek Antyku z sową zamiast lambdy (wrapper niżej); zapas dla budów etapu 2, gdyby zabrakło części Aten
  // (A.atSail i A.atShipParts z ships.js, AtKit z places/kit.js).
  function antykDraw(t, x0, y0, p, color, id, A, opts) {
    const B = BASE[t];
    if (!B || typeof B.draw !== 'function') return '';
    let out = B.draw.call(B, x0, y0, p, color, id, A, opts);
    if (t === 'theater') out = skenePalmettes(out);
    return owlize(out, color);
  }

  // ---------- drobne narzędzia rysunku na ekranie (okręt, żółw, brama) ----------
  const smooth = (a, b, t) => { const v = clamp((t - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  const P2 = (q) => `${f1(q[0])},${f1(q[1])}`;
  const ML = (a) => `M${a.map(P2).join('L')}`;
  const polyS = (a, fill, extra = '') => `<polygon points="${a.map(P2).join(' ')}" fill="${fill}"${extra}/>`;
  const pathS = (d, attrs) => (d ? `<path d="${d}" ${attrs}/>` : '');
  const lineA = (c, w, extra = '') => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}`;
  const sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mix2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const unit2 = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
  // Mała elipsa jako fragment ścieżki (furty wioseł, kołki): wiele naraz w jednej ścieżce.
  const ellD = (cx, cy, rx, ry, deg = 0) => {
    const a = (deg * Math.PI) / 180;
    const dx = rx * Math.cos(a);
    const dy = rx * Math.sin(a);
    return `M${f1(cx - dx)},${f1(cy - dy)}A${f1(rx)},${f1(ry)} ${f1(deg)} 1,0 ${f1(cx + dx)},${f1(cy + dy)}A${f1(rx)},${f1(ry)} ${f1(deg)} 1,0 ${f1(cx - dx)},${f1(cy - dy)}Z`;
  };
  // Punkty krzywej Béziera trzeciego stopnia na ekranie.
  const bez3 = (p0, p1, p2, p3, n = 8) => range(0, 1, n).map((u) => {
    const v = 1 - u;
    return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]];
  });
  // Pas wzdłuż łamanej na ekranie o szerokościach ws (stewy, drzewca).
  function band2(pts, ws) {
    const Lp = [];
    const Rp = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l;
      const ny = (b[0] - a[0]) / l;
      Lp.push([p[0] + (nx * ws[i]) / 2, p[1] + (ny * ws[i]) / 2]);
      Rp.push([p[0] - (nx * ws[i]) / 2, p[1] - (ny * ws[i]) / 2]);
    });
    return `M${Lp.map(P2).join('L')}L${Rp.reverse().map(P2).join('L')}Z`;
  }

  // ======================================================================
  //  TRIREMA — wdrożenie
  // ======================================================================
  // Trirema na pochylni, budowana od skorupy jak greckie okręty (biblia §4.4): na klocach stępka, dziobnica
  // i tylnica, potem pas po pasie poszycie łączone na pióra i wpusty (kropki kołków przy krawędziach pasów), a dopiero
  // w gotową skorupę wchodzą wręgi i belki pokładu. Dalej pokład, wysięgnik wioseł i furty, smoła, miltosowe policzki
  // z okiem, taran z brązu, wiosła sterowe, maszt z reją, aphlaston, lniany żagiel w kratę gajtaw z sową drużyny,
  // wiosła i flagi. Części okrętu i żagiel są te same co w Pireusie (A.atShipParts, A.atSail z ships.js), w rzucie
  // placu K.I. Kadłub jest smukły jak w porcie (ok. 5,5 : 1 z wysięgnikiem); burta jest wyższa, bo na lądzie widać
  // całe dno, a maszt ma proporcje okrętu z portu, trochę podniesione jak cała skala pionu placu budowy.
  // Na placu: stępka od rufy (xs) do stopy taranu (xe) na osi yc, dno kadłuba (stępka) zk px nad pochylnią,
  // pokład zd px; draft — wysokość „linii wody” nad stępką (pod nią dno, które w porcie jest pod wodą).
  const TRI = { xs: 0.3, xe: 3.55, yc: 1.92, kw: 0.62, zk: 13, zd: 37, draft: 9, ps: 0.68, mast: 64 };
  const HULL = {
    pitch: '#2b2622', pitchHi: '#4a423a', pitchLt: '#6d6458', pitchSh: '#1a1714', miltos: '#9c3a24',
    fir: ['#b98d5a', '#ad814f'], firIn: '#76552f', firBot: '#b08654', oak: '#7a5128', oakL: '#a8763f', oakD: '#4a3016',
    seam: 'rgba(70,44,18,.62)', peg: '#4e3218', deck: '#a2845e', leather: '#5c4330', rope: '#4f3f2a',
    oar: '#7a5a36', oarD: '#4f3a24', ochre: '#c8963c',
  };

  // Geometria kadłuba w lokalnych polach placu: t od rufy (0) do dziobu (1), sv od stępki (0) do krawędzi pokładu (1),
  // side 1 — bliższa burta (+y), −1 — dalsza. Półszerokości jak w ships.js (wysięgnik wD, burta wH), zwężone o kw.
  function triGeo(I) {
    const { xs, xe, yc, kw, zk, zd, draft } = TRI;
    const L = xe - xs;
    const hF = zd - zk - draft; // wolna burta: od „linii wody” do pokładu
    const X = (t) => xs + t * L;
    const wG = (t) => 0.5 * kw * Math.pow(Math.sin(Math.PI * Math.min(0.999, t * 0.96 + 0.02)), 0.55);
    const wD = (t) => wG(t) * (1 - 0.82 * smooth(0.9, 1, t)) * (1 - 0.45 * (1 - smooth(0, 0.08, t)));
    const oF = (t) => smooth(0.1, 0.19, t) * (1 - smooth(0.81, 0.9, t));
    const wH = (t) => wD(t) * (1 - 0.2 * oF(t));
    // wznios pokładu: rufa wysoko (przechodzi w aphlaston), dziób lekko
    const zD = (t) => zd + 0.55 * hF * Math.max(0, (0.12 - t) / 0.12) ** 2 + 0.18 * hF * Math.max(0, (t - 0.9) / 0.1) ** 2;
    // stępka: pod zwisającą rufą wznosi się w tylnicę, na dziobie do stopy taranu (na „linii wody”)
    const zK = (t) => zk + (draft + 0.4 * hF) * Math.max(0, (0.1 - t) / 0.1) ** 2 + draft * smooth(0.84, 1, t);
    const zS = (t) => lerp(zD(t), zd - 0.2 * hF, oF(t)); // wierzch wysięgnika = dół zasłon
    const zO = (t) => lerp(zD(t), zd - 0.36 * hF, oF(t)); // dół lica wysięgnika
    // przekrój: zaokrąglone obło, burta prawie pionowa pod pokładem
    const H = (t, sv, side = 1) => {
      const a = (sv * Math.PI) / 2;
      return [X(t), yc + side * wH(t) * Math.sin(a), zK(t) + (zD(t) - zK(t)) * (1 - Math.cos(a))];
    };
    // półszerokość poszycia na wysokości z (furty, oko, policzki leżą na licu)
    const wAt = (t, z) => {
      const f = clamp((z - zK(t)) / Math.max(0.1, zD(t) - zK(t)), 0, 1);
      return wH(t) * Math.sqrt(Math.max(0, 1 - (1 - f) * (1 - f)));
    };
    const W = (t, w, z) => I(X(t), yc + w, z);
    return { L, hF, X, wD, wH, oF, zD, zK, zS, zO, H, wAt, W, I, xs, xe, yc, zd, zk, draft, xm: xs + 0.48 * L };
  }

  // Proporczyk drużyny na okręcie: A.flag (monument.js) zmniejszony do 0.72 wokół punktu zaczepienia, bo płat 18×12
  // byłby na topie masztu połową żagla.
  function shipFlag(A, gx, gy, z, color, k = 0.72) {
    const [qx, qy] = A.iso(gx, gy, z);
    return `<g transform="translate(${f1(qx)},${f1(qy)}) scale(${k}) translate(${f1(-qx)},${f1(-qy)})">${A.flag(gx, gy, z, color, 0.01)}</g>`;
  }

  S.trireme = {
    name: 'Trirema',
    // najwyższy punkt przy p = 1, s = 4 to proporczyk na topie masztu (113 px nad środkiem placu; Antyk 167)
    height: 106,
    shadow: [[0.32, 1.62, 3.26, 0.62, 34]],
    foot: [0.05, 1.42, 3.9, 1.0],
    draw(x0, y0, p, color, id, A, opts) {
      A = A || window.Art;
      const PARTS = A.atShipParts;
      if (!PARTS || typeof A.atSail !== 'function') return antykDraw('trireme', x0, y0, p, color, id, A, opts);
      const K = kit(A, x0, y0, p);
      const { I, Q, box, n1, grow } = K;
      const G = triGeo(I);
      const { X, wD, wH, oF, zD, zK, zS, zO, H, wAt, W, yc, hF, zd } = G;
      const sc = TRI.ps; // skala części okrętu (1 przy kadłubie 5.8 pola z portu)
      const sw = Math.sqrt(sc);
      const hP = Math.min(hF, 20 * sc);
      const tar = p >= 0.7; // smołowanie
      const C = HULL;
      const NS = 8; // pasy poszycia na burtę
      const TS = range(0, 1, 32);
      const along = (sv, side, t1 = 0, t2 = 1) => range(t1, t2, Math.max(2, Math.round(32 * (t2 - t1)))).map((t) => I(...H(t, sv, side)));
      const strake = (a, b, side, t1 = 0, t2 = 1) => [...along(a, side, t1, t2), ...along(b, side, t1, t2).reverse()];
      let s = '';

      // ---------- pochylnia: żwirowe łoże, podkłady, dwa tory, kloce pod stępką ----------
      s += Q([[0.05, yc - 0.46, 0], [3.95, yc - 0.46, 0], [3.95, yc + 0.46, 0], [0.05, yc + 0.46, 0]], '#b5a585');
      {
        let g1 = '';
        let g2 = '';
        for (let i = 0; i < 70; i++) {
          const [gx, gy] = I(0.1 + hash(i, 1.3) * 3.8, yc - 0.42 + hash(i, 7.1) * 0.84, 0);
          const e = ellD(gx, gy, 0.9 + hash(i, 2.2) * 0.8, 0.5, 0);
          if (i % 3) g1 += e;
          else g2 += e;
        }
        s += pathS(g1, 'fill="#9c8c6c" opacity=".55"') + pathS(g2, 'fill="#d3c6a6" opacity=".6"');
      }
      for (let x = 0.2; x < 3.9; x += 0.46) s += box(x - 0.05, yc - 0.4, 0.1, 0.8, 1.6, '#6b4a2a');
      s += box(0.05, yc - 0.3, 3.9, 0.09, 3.6, '#7d5530', 1.6) + box(0.05, yc + 0.21, 3.9, 0.09, 3.6, '#7d5530', 1.6);
      // plan kadłuba wapnem na pochylni (obrys pokładu i oś stępki), dopóki nie zakryje go poszycie
      if (p < 0.46) {
        const tl = range(0, 1, 16);
        s += chalk(K, [...tl.map((t) => [X(t), yc - wD(t), 1.7]), ...tl.slice().reverse().map((t) => [X(t), yc + wD(t), 1.7])], 'lime')
          + chalk(K, [[X(0) - 0.08, yc, 1.7], [X(1) + 0.12, yc, 1.7]], 'lime', false);
      }
      for (const t of [0.16, 0.3, 0.44, 0.58, 0.72, 0.86]) {
        const x = X(t);
        const h = zK(t) - 3.2 - 1.6;
        s += box(x - 0.09, yc - 0.15, 0.18, 0.3, h * 0.5, '#6b4421', 1.6) + box(x - 0.08, yc - 0.13, 0.16, 0.26, h * 0.5, '#7d5530', 1.6 + h * 0.5);
      }

      // ---------- za kadłubem: dalsze podpory, zapas desek na poszycie, potem stojak z wiosłami ----------
      const shore = (t, side, c, w) => timber(K, [X(t) + side * 0.03, yc + side * 0.5, 0], H(t, 0.42, side), w, c);
      if (p >= 0.42) s += [0.14, 0.5, 0.86].map((t) => shore(t, -1, '#8a6236', 2.8)).join('');
      if (p >= 0.2 && p < 0.9) {
        let rack = box(0.62, 0.3, 0.08, 0.5, 9, '#6b4421') + box(2.42, 0.3, 0.08, 0.5, 9, '#6b4421');
        if (p < 0.5) {
          // deski poszycia czekają na kozłach: im więcej pasów na kadłubie, tym mniej desek
          const n = Math.max(1, Math.round(6 * (1 - grow(0.3, 0.5))));
          for (let k = 0; k < n; k++) rack += box(0.4, 0.34 + k * 0.07, 2.4, 0.06, 1.6, k % 2 ? '#b98d5a' : '#a97d4c', 9 + (k % 2) * 0.4);
        } else {
          // wiosła (ok. 0.55 pola) czekają na stojaku, piórami na przemian
          for (let k = 0; k < 7; k++) {
            const y = 0.36 + k * 0.06;
            const xa = k % 2 ? 0.5 : 1.95;
            rack += timber(K, [xa, y, 9.6], [xa + 0.62, y, 9.6], 1.6, '#8a6038') + Q([[xa + (k % 2 ? 0.62 : -0.04), y - 0.025, 9.8], [xa + (k % 2 ? 0.8 : -0.22), y - 0.03, 9.8], [xa + (k % 2 ? 0.8 : -0.22), y + 0.03, 9.8], [xa + (k % 2 ? 0.62 : -0.04), y + 0.025, 9.8]], '#9a6e40');
          }
        }
        s += rack;
      }

      // ---------- stępka (od początku), dziobnica i tylnica (0.25) ----------
      const keelPts = TS.map((t) => I(X(t), yc, zK(t) - 1.5));
      s += pathS(ML(keelPts), lineA(tar ? C.pitchSh : C.oakD, 4.2)) + pathS(ML(keelPts), lineA(tar ? C.pitch : C.oak, 2.4));
      if (!tar) s += pathS(ML(keelPts.map((q) => [q[0], q[1] - 0.9])), lineA(C.oakL, 0.6, ' opacity=".8"'));

      // ---------- za kadłubem od 0.72: dalsze wiosło sterowe, dalszy epotis; od 0.9 wiosła dalszej burty ----------
      const steer = (side) => {
        const t = 0.07;
        return PARTS.steer(I, { sc, top: [X(t), yc + side * (wD(t) - 0.08), zD(t) + 0.3 * hP], piv: [X(t), yc + side * (wD(t) + 0.02), zD(t) - 0.12 * hP], tip: [X(t) - 0.3 * sc, yc + side * (wD(t) + 0.1 * sc), 4] });
      };
      const epotis = (side) => {
        const t = 0.875;
        const z = zd - 0.06 * hF;
        const a = W(t, side * wD(t) * 0.92, z);
        const b = W(t, side * (wD(t) + 0.16 * sc), z);
        let r = pathS(`M${P2(a)}L${P2(b)}`, `fill="none" stroke="${C.pitch}" stroke-width="${f1(2.6 * sw)}"`)
          + pathS(`M${P2([a[0], a[1] - 1.1 * sw])}L${P2([b[0], b[1] - 1.1 * sw])}`, lineA(C.pitchLt, 0.5));
        if (side > 0) r += pathS(ellD(b[0], b[1], 1.05 * sw, 1.35 * sw, -26.6), `fill="#8a6a46" stroke="${C.pitch}" stroke-width=".4"`);
        return r;
      };
      // Trzy rzędy wioseł (tranici z wysięgnika, zygici i talamici z furt), 16 na burtę; na lądzie pióra nad ziemią.
      const oarRows = [
        { ts: range(0.2, 0.775, 5), z: (t) => zS(t) + 0.3, w: (t) => wD(t) - 0.015, reach: 0.74 },
        { ts: range(0.245, 0.705, 4), z: () => zd - 0.53 * hF, w: (t, z) => wAt(t, z), reach: 0.7 },
        { ts: range(0.285, 0.745, 4), z: () => zd - 0.72 * hF, w: (t, z) => wAt(t, z), reach: 0.64 },
      ];
      const oars = (side) => {
        let shafts = '';
        let blades = '';
        for (const r of oarRows) {
          for (const t of r.ts) {
            const z = r.z(t);
            const w = r.w(t, z);
            const P0 = W(t, side * w, z);
            const P1 = I(X(t) - 0.12 * sc, yc + side * (w + r.reach * sc), 17);
            const Pb = mix2(P0, P1, 0.66);
            const d = unit2(sub2(P1, Pb));
            const nr = [-d[1], d[0]];
            const off = (q, k) => [q[0] + nr[0] * k * sw, q[1] + nr[1] * k * sw];
            shafts += `M${P2(P0)}L${P2(Pb)}`;
            blades += `M${P2(off(Pb, 0.42))}L${P2(off(P1, 0.95))}L${P2(mix2(P1, [P1[0] + d[0], P1[1] + d[1]], 0.8))}L${P2(off(P1, -0.95))}L${P2(off(Pb, -0.42))}Z`;
          }
        }
        return pathS(shafts, lineA(C.oar, 0.95 * sw)) + pathS(blades, `fill="${C.oar}" stroke="${C.oarD}" stroke-width=".3" stroke-linejoin="round"`);
      };
      if (p >= 0.66) s += pathS(`M${range(0.1, 0.9, 24).map((t) => P2(W(t, -wH(t), zS(t)))).join('L')}L${range(0.1, 0.9, 24).reverse().map((t) => P2(W(t, -wD(t), zS(t)))).join('L')}Z`, `fill="${tar ? '#3f3127' : '#8a6a44'}"`);
      if (p >= 0.72) s += steer(-1) + epotis(-1);
      if (p >= 0.9) s += oars(-1);

      // ---------- skorupa: pasy poszycia od stępki w górę (0.3–0.5), w środku wręgi i belki (0.5–0.62) ----------
      const fS = grow(0.3, 0.5) * NS;
      const done = p >= 0.5 ? NS : Math.floor(fS + 1e-9); // gotowe pasy
      const part = p >= 0.5 ? 0 : fS - done; // dokładany pas: od rufy do t = part
      const svTop = done / NS;
      const lv = (k) => k / NS; // spoiny pasów
      if (p < 0.62 && (done > 0 || part > 0)) {
        // wnętrze skorupy widziane z góry: wewnętrzna strona dalszej burty w cieniu (światło od −y), dno w słońcu,
        // przy dalszej burcie jej cień; spoiny pasów i jasna krawędź desek na dalszej burcie
        if (done > 0) {
          const sB = Math.min(svTop, 0.3);
          s += polyS([...along(svTop, -1), ...along(svTop, 1).reverse()], C.firIn);
          s += polyS([...along(sB, -1), ...along(svTop, 1).reverse()], C.firBot);
          s += polyS([...along(sB, -1), ...along(0.02, 1).reverse()], 'rgba(40,24,8,.24)');
          let seam = '';
          for (let k = 1; k < done; k++) seam += ML(along(lv(k), -1, 0.03, 0.97));
          s += pathS(seam, lineA('rgba(40,24,8,.5)', 0.55));
          s += pathS(ML(along(svTop, -1, 0.01, 0.99)), lineA('rgba(255,236,200,.6)', 0.8));
        }
        if (part > 0.02) s += polyS(strake(lv(done), lv(done + 1), -1, 0, part), shadeHex(C.firIn, 0.14));
        // wręgi wstawiane od śródokręcia ku końcom, potem nadstępka i belki pokładu
        if (p >= 0.5) {
          const fr = range(0.08, 0.92, 13);
          const order = fr.map((t, i) => [t, Math.abs(t - 0.5), i]).sort((a, b) => a[1] - b[1]);
          const nF = Math.round(fr.length * grow(0.5, 0.58));
          let ribs = '';
          let ribL = '';
          order.slice(0, nF).forEach(([t]) => {
            const pts = [...range(1, 0, 6).map((v) => I(...H(t, v, -1))), ...range(0, 1, 6).map((v) => I(...H(t, v, 1)))];
            ribs += ML(pts);
            ribL += ML(pts.map((q) => [q[0] + 0.7, q[1] - 0.3]));
          });
          s += pathS(ribs, lineA('#3e2810', 2.6)) + pathS(ribs, lineA('#93653a', 1.5)) + pathS(ribL, lineA('#c08a50', 0.45, ' opacity=".8"'));
          if (p >= 0.56) {
            s += pathS(ML(range(0.1, 0.9, 16).map((t) => I(X(t), yc, zK(t) + 2.6))), lineA(C.oakD, 3)) + pathS(ML(range(0.1, 0.9, 16).map((t) => I(X(t), yc, zK(t) + 3))), lineA(C.oak, 1.4));
            let bm = '';
            const nB = Math.round(7 * grow(0.56, 0.62));
            for (const t of [0.5, 0.38, 0.62, 0.26, 0.74, 0.16, 0.86].slice(0, nB)) bm += `M${P2(W(t, -wH(t), zD(t) - 1))}L${P2(W(t, wH(t), zD(t) - 1))}`;
            s += pathS(bm, lineA(C.oakD, 3.2)) + pathS(bm, lineA('#9a6a3c', 1.8));
          }
        }
      }

      // ---------- pokład (0.62): deski wzdłuż kadłuba, luki do wioślarzy, pomost sternika, stopa masztu ----------
      if (p >= 0.62) {
        const far = TS.map((t) => W(t, -wH(t), zD(t)));
        const near = TS.map((t) => W(t, wH(t), zD(t)));
        let dk = polyS([...far, ...near.slice().reverse()], C.deck, ' stroke="#4a3018" stroke-width=".5" stroke-linejoin="round"');
        const at = (t, k) => W(t, k * wH(t), zD(t));
        const tl = range(0.02, 0.98, 24);
        let alt = '';
        let seam = '';
        let butt = '';
        for (let i = 0; i < 6; i++) {
          const k0 = -1 + (2 * i) / 6;
          const k1 = -1 + (2 * (i + 1)) / 6;
          if (i > 0) seam += ML(tl.map((t) => at(t, k0)));
          if (i % 2) alt += `${ML([...tl.map((t) => at(t, k0)), ...tl.slice().reverse().map((t) => at(t, k1))])}Z`;
          for (let t = 0.07 + 0.13 * ((i * 0.37) % 1); t < 0.95; t += 0.27) butt += `M${P2(at(t, k0))}L${P2(at(t, k1))}`;
        }
        dk += pathS(alt, 'fill="rgba(46,26,8,.1)"') + pathS(seam, lineA('rgba(60,38,18,.34)', 0.5)) + pathS(butt, lineA('rgba(60,38,18,.3)', 0.45));
        dk += pathS(ML(range(0.02, 0.98, 24).map((t) => W(t, -wH(t), zD(t)))), lineA('#6b4a2c', 0.7));
        for (const [t0, t1] of [[0.575, 0.6], [0.295, 0.32]]) {
          dk += polyS([W(t0, -0.16 * wH(t0), zd), W(t1, -0.16 * wH(t1), zd), W(t1, 0.16 * wH(t1), zd), W(t0, 0.16 * wH(t0), zd)], '#2a1d12', ' stroke="#b39470" stroke-width=".5" stroke-linejoin="round"');
        }
        const ik = range(0.015, 0.12, 6);
        const top = (k) => (t) => W(t, k * wH(t) * 0.82, zD(t) + 1.4);
        dk += polyS([...ik.map(top(-1)), ...ik.slice().reverse().map(top(1))], '#b39066', ' stroke="#5a3b1c" stroke-width=".4" stroke-linejoin="round"');
        const m = I(G.xm, yc, zd);
        dk += `<path d="M${n1(m[0] - 3)},${n1(m[1])}L${n1(m[0])},${n1(m[1] - 1.5)}L${n1(m[0] + 3)},${n1(m[1])}L${n1(m[0])},${n1(m[1] + 1.5)}Z" fill="#7a5a3a" stroke="#4a3018" stroke-width=".4"/>`;
        s += dk;
      }

      // ---------- tylnica (0.25): wygięta nad pokład; od 0.8 zastępuje ją aphlaston z ships.js ----------
      if (p >= 0.25 && p < 0.8) {
        const x = X(0);
        const z = zD(0);
        const q = bez3(I(x + 0.06 * sc, yc, zK(0.02) - 1), I(x - 0.12 * sc, yc, z + 0.1 * hP), I(x - 0.13 * sc, yc, z + 0.72 * hP), I(x - 0.035 * sc, yc, z + 1.02 * hP), 10);
        s += pathS(band2(q, q.map((_, i) => (3.1 - i * 0.14) * sw)), `fill="${tar ? C.pitch : C.oak}" stroke="${tar ? '#120f0d' : C.oakD}" stroke-width=".35"`);
        s += pathS(ML(q.slice(2, 10).map((v) => [v[0] + 0.6, v[1]])), lineA(tar ? C.pitchLt : C.oakL, 0.45, ' opacity=".8"'));
      }

      // ---------- maszt (0.76), reja ze zwiniętym żaglem i olinowanie (0.8), żagiel z sową drużyny (0.86) ----------
      const xm = G.xm;
      const zM = zd + TRI.mast;
      const zY = zM - 5;
      const sb = zd + 22;
      const half = (0.8 * (zY - sb)) / 39.2; // szerokość : wysokość ≈ 1.6 : 1 (biblia §4.1)
      if (p >= 0.76) {
        let r = '';
        if (p >= 0.8) {
          const head = I(xm, yc, zM - 1.5);
          r += pathS(`M${P2(head)}L${P2(I(X(0.06), yc, zD(0.06) + 0.32 * hP))}`
            + [-1, 1].map((k) => `M${P2(I(xm, yc + k * half * 1.06, zY))}L${P2(W(0.14, k * wH(0.14) * 0.9, zD(0.14) + 1))}`).join('')
            + `M${P2(I(xm, yc, zM - 0.5))}L${P2(I(xm - 0.1 * sc, yc, zd + 1))}`, lineA(C.rope, 0.55));
        }
        const mf = I(xm, yc, zd);
        const mh = I(xm, yc, zM);
        const a = 1.3 * sw;
        const bw = 0.8 * sw;
        r += polyS([[mf[0] - a, mf[1]], [mh[0] - bw, mh[1]], [mh[0] + bw, mh[1]], [mf[0] + a, mf[1]]], '#6b4421', ' stroke="#3f2810" stroke-width=".35"');
        r += pathS(`M${n1(mf[0] + a * 0.4)},${n1(mf[1] - 1)}L${n1(mh[0] + bw * 0.35)},${n1(mh[1] + 1)}`, lineA('#a0703f', 0.55 * sw, ' opacity=".85"'));
        r += `<rect x="${n1(mh[0] - 1.5 * sw)}" y="${n1(mh[1] - 0.6)}" width="${n1(3 * sw)}" height="${n1(3.4 * sw)}" fill="#4a2e14" stroke="#2a1a0c" stroke-width=".3"/>`;
        s += r;
        if (p >= 0.8) {
          const set = p >= 0.86;
          s += A.atSail(I, { xm, yc, top: zY, bot: sb, half, brail: set ? 0 : 1, emblem: set ? color : null, ink: SEPIA, leadTo: [X(0.1), yc, zD(0.1) + 0.2 * hP] });
          s += pathS([-1, 1].map((k) => `M${P2(I(xm, yc, zM - 0.6))}L${P2(I(xm, yc + k * half * 0.97, zY + 0.9))}`).join('')
            + `M${P2(I(xm, yc, zM - 2))}L${P2(I(X(0.985), yc, zD(1) + 0.42 * hP))}`, lineA(C.rope, 0.55));
        }
      }

      // ---------- bliższa burta: pasy poszycia (surowe drewno z kołkami, od 0.7 smoła) ----------
      if (done > 0) {
        if (!tar) {
          for (let k = 0; k < done; k++) {
            const c = shadeHex(C.fir[k % 2], -0.24 * (1 - (k + 0.5) / NS));
            s += polyS(strake(lv(k), lv(k + 1), 1), c);
          }
          let seam = '';
          let hl = '';
          let pegs = '';
          for (let k = 1; k <= done; k++) {
            if (k < done || done === NS) hl += ML(along(lv(k) - 0.012, 1, 0.02, 0.98));
            if (k < done) seam += ML(along(lv(k), 1, 0.01, 0.99));
            // kołki czopów: rząd kropek tuż pod spoiną (pióra i wpusty łączą pas z niższym)
            for (let t = 0.05 + (k % 2) * 0.016; t < 0.96; t += 0.034) {
              const q = I(...H(t, lv(k) - 0.035, 1));
              pegs += ellD(q[0], q[1], 0.42, 0.36);
            }
          }
          s += pathS(hl, lineA('rgba(255,236,200,.22)', 0.5)) + pathS(seam, lineA(C.seam, 0.6)) + pathS(pegs, `fill="${C.peg}" opacity=".75"`);
          if (p < 0.62) s += pathS(ML(along(svTop, 1, 0.01, 0.99)), lineA('rgba(255,236,200,.5)', 0.7));
          s += polyS(strake(0, Math.min(svTop, 0.3), 1, 0, 1), 'rgba(30,18,6,.22)');
        } else {
          s += polyS(strake(0, 1, 1), C.pitch);
          s += polyS(strake(0, 0.34, 1), C.pitchSh, ' opacity=".8"');
          s += polyS(strake(0.86, 0.97, 1), C.pitchHi, ' opacity=".8"');
          s += pathS(ML(along(0.92, 1, 0.02, 0.985)), lineA(C.pitchLt, 0.55, ' opacity=".75"'));
          let seam = '';
          for (let k = 2; k < NS; k++) seam += ML(along(lv(k), 1, 0.03, 0.97));
          s += pathS(seam, lineA('rgba(109,100,88,.28)', 0.45));
        }
      }
      // dokładany pas i obrys następnego: cienka ciemna linia (bez jasnej bryły)
      if (p < 0.5 && part > 0.02 && done < NS) {
        s += polyS(strake(lv(done), lv(done + 1), 1, 0, part), shadeHex(C.fir[done % 2], -0.24 * (1 - (done + 0.5) / NS)));
        s += pathS(ML(along(lv(done + 1), 1, part, 1)) + ML(along(lv(done + 1), 1, 0, part)), lineA('#2e1f10', 0.8, ' opacity=".3"'));
      }

      // ---------- furty (0.66), wysięgnik wioseł (0.66), zasłony ze skóry (0.76), krawędź pokładu ----------
      if (p >= 0.66) {
        const portsAt = (row) => row.ts.map((t) => { const z = row.z(t); return W(t, wAt(t, z) + 0.004, z); });
        const zyg = portsAt(oarRows[1]);
        const tha = portsAt(oarRows[2]);
        if (tar) s += pathS(tha.map((q) => ellD(q[0], q[1], 1.6 * sw, 1.15 * sw, 26.6)).join(''), 'fill="#6b5240"');
        s += pathS([...zyg, ...tha].map((q) => ellD(q[0], q[1], 1.05 * sw, 0.72 * sw, 26.6)).join(''), 'fill="#0e0c0a"');
        // listwa między rzędami furt
        const zW = zd - 0.62 * hF;
        s += pathS(ML(range(0.14, 0.86, 18).map((t) => W(t, wAt(t, zW) + 0.003, zW))), lineA(tar ? C.pitchHi : '#6e4a26', 0.6));
      }
      // policzki z miltosu wokół marmurowego oka i mały parasemon: sowa w ochrze przy stewie (0.7)
      if (tar) {
        const onHull = (t, z) => W(t, wAt(t, z) + 0.004, z);
        const zw = TRI.zk + TRI.draft;
        const top = range(0.862, 0.99, 10).map((t) => onHull(t, zD(t) - 0.1 * hF));
        const bot = range(0.995, 0.862, 10).map((t) => onHull(t, zw + 0.34 * hF + 0.42 * hF * Math.pow(clamp((0.99 - t) / 0.125, 0, 1), 1.6)));
        s += polyS([...top, ...bot, onHull(0.853, zd - 0.17 * hF)], C.miltos, ' stroke="#6e2616" stroke-width=".4" stroke-linejoin="round"');
        const te = 0.935;
        const ze = zd - 0.33 * hF;
        s += PARTS.eye(I, { at: [X(te), yc + wAt(te, ze) + 0.004, ze], toward: [X(te + 0.01), yc + wAt(te + 0.01, ze) + 0.004, ze], k: sw });
        const cp = onHull(0.972, zd - 0.2 * hF);
        const tp = unit2(sub2(onHull(0.982, zd - 0.2 * hF), onHull(0.962, zd - 0.2 * hF)));
        const ko = (0.24 * hF) / OWL_H;
        s += `<g transform="matrix(${f2(tp[0] * ko)},${f2(tp[1] * ko)},0,${f2(ko)},${n1(cp[0])},${n1(cp[1])})"><path d="${OWL_BODY} ${OWL_HEAD}" transform="translate(.8,.9)" fill="#4a1a0e" opacity=".7"/><path d="${OWL_BODY} ${OWL_HEAD}" fill="${C.ochre}"/><path d="${ellD(-0.25, -4.5, 1.1, 1.1)}${ellD(2.25, -4.5, 1.1, 1.1)}" fill="#6e4a1c"/></g>`;
      }
      if (p >= 0.66) {
        const ts = range(0.1, 0.9, 26);
        const bandT = (top, bot, fill, extra = '') => polyS([...ts.map(top), ...ts.slice().reverse().map(bot)], fill, extra);
        s += bandT((t) => W(t, wH(t), zO(t)), (t) => W(t, wH(t), zO(t) - 0.09 * hF * oF(t)), 'rgba(8,6,4,.5)');
        s += bandT((t) => W(t, wD(t), zS(t)), (t) => W(t, wD(t), zO(t)), tar ? '#3a2e25' : '#8f6b42');
        s += pathS(ML(ts.map((t) => W(t, wD(t), zO(t)))), lineA(tar ? '#1c1612' : '#5a3a1c', 0.45));
        s += bandT((t) => W(t, wH(t), zS(t)), (t) => W(t, wD(t), zS(t)), tar ? '#6b5646' : '#b48a5a');
        s += pathS(ML(ts.map((t) => W(t, wD(t), zS(t)))), lineA(tar ? '#9a8068' : '#d0a874', 0.5, ' opacity=".9"'));
        if (p >= 0.76) {
          s += bandT((t) => W(t, wH(t), zD(t)), (t) => W(t, wH(t), zS(t)), C.leather);
          s += pathS(range(0.13, 0.87, 21).filter((t) => oF(t) > 0.3).map((t) => `M${P2(W(t, wH(t), zD(t) - 0.2))}L${P2(W(t, wH(t), zS(t) + 0.2))}`).join(''), lineA('#3a2a1c', 0.4, ' opacity=".55"'));
          s += pathS(ML(ts.map((t) => W(t, wH(t), zD(t) - 0.45))), lineA('#8a6a4a', 0.45, ' stroke-dasharray="1.2 .8" opacity=".85"'));
        }
      }
      if (p >= 0.62) s += pathS(ML(range(0.02, 0.985, 30).map((t) => W(t, wH(t), zD(t)))), lineA(tar ? '#8d6b43' : '#c49a66', 0.85));
      if (p >= 0.72) s += epotis(1);
      if (p >= 0.9) s += oars(1);

      // ---------- dziób: dziobnica (0.25), od 0.72 stewa ze smoły, proembolion i taran z trzema płetwami ----------
      if (p >= 0.25) {
        const x = X(1);
        const q = [I(x + 0.012, yc, zK(1) - 0.5), I(x + 0.016, yc, lerp(zK(1), zD(1), 0.5)), I(x + 0.004, yc, zD(1))];
        s += pathS(ML(q), lineA(tar ? C.pitch : C.oakD, 2.6)) + pathS(ML(q.map((v) => [v[0] + 0.5, v[1]])), lineA(tar ? C.pitchLt : C.oakL, 0.5, ' opacity=".8"'));
        if (p < 0.72) {
          const z = zD(1);
          const head = bez3(I(x + 0.005, yc, z - 1.5), I(x + 0.04 * sc, yc, z + 0.2 * hP), I(x + 0.02 * sc, yc, z + 0.5 * hP), I(x - 0.11 * sc, yc, z + 0.58 * hP), 8);
          s += pathS(band2(head, head.map((_, i) => (2.6 - i * 0.14) * sw)), `fill="${tar ? C.pitch : C.oak}" stroke="${tar ? '#120f0d' : C.oakD}" stroke-width=".3"`);
        }
      }
      if (p >= 0.72) s += PARTS.stem(I, { x: X(1), yc, z: zD(1), h: hP, sc }) + PARTS.proembolion(I, { x: X(1), yc, z: zd - 0.46 * hF, h: hP, sc }) + PARTS.ram(I, { x: X(1), yc, zw: zK(1), h: hP, sc });
      // rufa: aphlaston (0.8), bliższe wiosło sterowe (0.72), drzewce stylis z proporczykiem (0.8, flaga drużyny 0.93)
      if (p >= 0.8) s += PARTS.aphlaston(I, { x: X(0), yc, z: zD(0), h: hP, sc });
      if (p >= 0.72) s += steer(1);
      if (p >= 0.8) {
        const t = 0.06;
        const b0 = I(X(t), yc - 0.02, zD(t) + 1.4);
        const top = I(X(t), yc - 0.02, zD(t) + 1.05 * hP);
        s += pathS(`M${P2(b0)}L${P2(top)}`, lineA('#5a3b1c', 1.1 * sw)) + pathS(`M${P2(I(X(t), yc - 0.1, zD(t) + 0.86 * hP))}L${P2(I(X(t), yc + 0.06, zD(t) + 0.86 * hP))}`, lineA('#5a3b1c', 0.75 * sw));
        if (p >= 0.93) s += shipFlag(A, x0 + X(t), y0 + yc - 0.02, zD(t) + 1.05 * hP, color);
        else s += `<g transform="translate(${n1(top[0])},${n1(top[1] + 0.6)})"><g class="cloth"><path d="M0,0 C2.2,-.7 4.4,.9 7.2,.3 L6.6,2.2 C4.4,2.7 2.2,1.7 0,2.3 Z" fill="#e3d6b6" stroke="#9c8a62" stroke-width=".3"/><path d="M.3,1.2 C2.2,.7 4.4,1.8 6.8,1.3" fill="none" stroke="#8a6a3a" stroke-width=".4"/></g></g>`;
      }

      // ---------- przed kadłubem: bliższe podpory, pomost stoczniowców (0.1–0.88), kocioł ze smołą (0.6–0.74) ----------
      if (p >= 0.42) s += [0.14, 0.5, 0.86].map((t) => shore(t, 1, '#9a6d3c', 2.9)).join('');
      if (p >= 0.1 && p < 0.88) {
        const h = p < 0.3 ? 22 : clamp(zd - 4, 22, 40);
        s += scaffold(K, [0.62, 1.32, 2.02, 2.72, 3.36].map((x) => [x, 2.56, h, x, 2.22]), 1, true);
      }
      if (p >= 0.6 && p < 0.74) {
        // smoła topiona w kotle na trzech kamieniach, obok drewniana chochla i pędzel z łyka
        const [cx, cy] = I(0.32, 2.86, 0);
        let k = A.shadow([cx - 1, cy + 0.6], 9, 3.2);
        for (const [dx, dy] of [[-4.6, -0.4], [4.4, -0.7], [0.3, 2]]) k += `<ellipse cx="${n1(cx + dx)}" cy="${n1(cy + dy)}" rx="2.5" ry="1.6" fill="#8f8a80" stroke="#5f5a50" stroke-width=".4"/>`;
        k += `<path d="M${n1(cx - 5)},${n1(cy - 9.6)} Q${n1(cx - 5.4)},${n1(cy - 2.8)} ${n1(cx)},${n1(cy - 2.4)} Q${n1(cx + 5.4)},${n1(cy - 2.8)} ${n1(cx + 5)},${n1(cy - 9.6)} Z" fill="#4a3a2c" stroke="#241a12" stroke-width=".55"/>`;
        k += `<ellipse cx="${n1(cx)}" cy="${n1(cy - 9.6)}" rx="5" ry="1.8" fill="#2a2018"/><ellipse cx="${n1(cx)}" cy="${n1(cy - 9.5)}" rx="4.2" ry="1.35" fill="#15110d"/><ellipse cx="${n1(cx + 1.2)}" cy="${n1(cy - 9.8)}" rx="1.5" ry=".4" fill="#5a5048"/>`;
        k += `<line x1="${n1(cx + 2.6)}" y1="${n1(cy - 9.8)}" x2="${n1(cx + 9)}" y2="${n1(cy - 15)}" stroke="#7a5532" stroke-width="1.1" stroke-linecap="round"/>`;
        k += A.fire([cx - 0.3, cy + 0.4], 0.36);
        s += k;
      }
      if (p >= 0.93) s += shipFlag(A, x0 + xm, y0 + yc, zM, color);
      return s;
    },
  };

  // ======================================================================
  //  BRAMA DIPYLON — nowa funkcjonalność
  // ======================================================================
  // Brama dziedzińcowa w murze Temistoklesa (biblia §5.1): dwie kwadratowe wieże przy przedniej ścianie (+x), między
  // nimi, cofnięta o 0,4 pola, podwójna brama z wrotami okutymi brązem; mury dziedzińca wzdłuż y 0.3 i y 3.7 biegną do
  // tyłu, w głębi brama wewnętrzna przy x 0.3; przez obie bramy biegnie droga z koleinami. Cokół do 34 px z wieloboków
  // wapienia z warstwą wyrównującą z ciosów; w nim wmurowane bokiem stele nagrobne z palmetą (mur stawiano w pośpiechu
  // z tego, co było pod ręką — Tukidydes 1.93). Wyżej cegła suszona, pod tynkiem #d6c39c; blanki z płytami przykrycia,
  // na wieżach dachy z dachówki na blankach (strzelnice pod okapem jak okna izby bojowej). Tarcz na murach nie ma.
  // Rysunek 2D na licach: onL/onR z kitu placu (32 px na pole) albo AtKit (okna, dach, płyty) z kitu miejsc.
  // Wysokości: cokół 34 px, cegła wież do 95 px (biblia), murów dziedzińca i bram do 66 px; przejście bramy (50 px) jest
  // wyższe niż drzwi domów (CONTRACT §4.1: 44–52 px), żeby architekt (ok. 44 px) mieścił się pod nadprożem.
  const FORT = { soc: 34, wall: 66, tower: 95, mer: 8, slab: 1.6, pass: 50 };
  const PLASTER = '#d6c39c';
  const MUD = '#a68b66'; // cegła suszona z gliny attyckiej: płowa, szarawa (biblia §1.3: #a8875c)

  // Lico z cegły suszonej (układ onL/onR: u w prawo, y = −z): warstwy kwadratowych cegieł z jaśniejszymi i ciemniejszymi
  // sztukami, spoiny z gliny. Tylko w budowie — gotowy mur jest pod tynkiem.
  function mudFace(len, z1, z2, seed, lit) {
    if (len < 4 || z2 - z1 < 1) return '';
    const ch = 3.4; // warstwa: cegła ok. 45 × 10 cm leży płasko, na licu widać jej długi bok
    let bed = '';
    let head = '';
    let lt = '';
    let dk = '';
    let row = 0;
    for (let z = z1; z < z2 - 0.3; z += ch, row++) {
      const zt = Math.min(z2, z + ch);
      if (zt < z2 - 0.3) bed += `M0,${f1(-zt)}H${f1(len)}`;
      let u = (row % 2 ? -6.5 : 0) - hash(seed, row) * 3;
      for (let i = 0; i < 80 && u < len; i++) {
        const bl = 12 + hash(seed + row * 2.3, i) * 2.6;
        const a = Math.max(0, u);
        const b = Math.min(len, u + bl);
        const t = hash(seed * 1.7 + row, i + 3.1);
        if (b - a > 2) {
          const r = `M${f1(a + 0.4)},${f1(-z - 0.3)}H${f1(b - 0.4)}V${f1(-zt + 0.4)}H${f1(a + 0.4)}Z`;
          if (t > 0.72) lt += r;
          else if (t < 0.26) dk += r;
        }
        u += bl;
        if (u > 1 && u < len - 1) head += `M${f1(u)},${f1(-z)}V${f1(-zt)}`;
      }
    }
    return matTex(len, z1, z2, 'mud', seed, 0.85) + (lt ? `<path d="${lt}" fill="rgba(236,226,200,${f2(0.12 + lit * 0.05)})"/>` : '')
      + (dk ? `<path d="${dk}" fill="rgba(60,44,24,.1)"/>` : '')
      + (bed ? `<path d="${bed}" stroke="rgba(74,56,34,.3)" stroke-width=".45" fill="none"/>` : '')
      + (head ? `<path d="${head}" stroke="rgba(74,56,34,.24)" stroke-width=".4" fill="none"/>` : '');
  }
  // Tynk: ciemniejszy, wilgotny pas nad cokołem, kilka zacieków spod blanków i spękań.
  function plasterFace(len, z1, z2, seed) {
    if (len < 4) return '';
    let st = '';
    for (let i = 0; i < Math.max(1, Math.round(len / 14)); i++) {
      const u = 3 + hash(seed, i * 1.7) * (len - 6);
      st += `M${f1(u)},${f1(-z2 + 1)}V${f1(-z2 + 4 + hash(i, seed) * 12)}`;
    }
    let ck = '';
    for (let i = 0; i < 2; i++) {
      const u = 4 + hash(seed + 3, i) * (len - 8);
      const z = z1 + 6 + hash(i + 5, seed) * (z2 - z1 - 12);
      ck += `M${f1(u)},${f1(-z)}l${f1(1.2 + hash(i, 2) * 1.5)},${f1(-2.2)}l${f1(-0.6)},${f1(-1.8)}`;
    }
    return matTex(len, z1, z2, 'plaster', seed, 0.8) + `<rect x="0" y="${f1(-z1 - 5)}" width="${f1(len)}" height="5" fill="rgba(90,66,36,.14)"/>`
      + `<path d="${st}" stroke="rgba(120,100,70,.16)" stroke-width="1.5" stroke-linecap="round" fill="none"/>`
      + `<path d="${ck}" stroke="rgba(90,70,44,.35)" stroke-width=".4" fill="none"/>`;
  }
  // Stela nagrobna wmurowana bokiem (układ lica): płyta len × h px od (u, z) w górę, wieńczenie z palmetą w stronę +u
  // albo −u (dir), wsporna listwa pod palmetą, kreskowanie zamiast napisu (pionowe, bo stela leży), płytka płaskorzeźba
  // dwóch postaci bez twarzy przy wieńczeniu.
  function sideStele(u, z, len, h, dir = 1, relief = true) {
    const x0 = dir > 0 ? u : u - len;
    const x1 = x0 + len;
    const cap = dir > 0 ? x1 : x0;
    let s = `<rect x="${f1(x0 + 0.6)}" y="${f1(-z - h + 0.8)}" width="${f1(len)}" height="${f1(h)}" fill="rgba(40,28,12,.28)"/>`
      + `<rect x="${f1(x0)}" y="${f1(-z - h)}" width="${f1(len)}" height="${f1(h)}" fill="#d9cfbb" stroke="#9c927e" stroke-width=".4"/>`
      + `<rect x="${f1(x0)}" y="${f1(-z - h)}" width="${f1(len)}" height="${f1(h * 0.3)}" fill="rgba(255,252,244,.3)"/>`;
    const mold = cap - dir * 2.2;
    s += `<path d="M${f1(mold)},${f1(-z - h)}V${f1(-z)}M${f1(mold - dir * 1)},${f1(-z - h)}V${f1(-z)}" stroke="#a49a86" stroke-width=".45"/>`;
    let ht = '';
    const hs = relief ? x0 + (dir > 0 ? 2 : len * 0.42) : x0 + 2;
    const he = relief ? x0 + (dir > 0 ? len * 0.58 : len - 4) : x1 - 4;
    for (let v = hs; v < he; v += 1.5) ht += `M${f1(v)},${f1(-z - 1.2)}V${f1(-z - h + 1.2 + hash(v, z) * 1.6)}`;
    s += `<path d="${ht}" stroke="rgba(80,62,40,.36)" stroke-width=".4"/>`;
    if (relief) {
      // płycina z dwiema postaciami (położonymi na bok, jak cała stela) przy wieńczeniu
      const pa = dir > 0 ? x0 + len * 0.62 : x0 + 4.2;
      const pw = len * 0.22;
      s += `<rect x="${f1(pa)}" y="${f1(-z - h + 1)}" width="${f1(pw)}" height="${f1(h - 2)}" fill="rgba(80,60,36,.16)"/>`;
      for (const k of [0.3, 0.7]) {
        const cy = -z - 1 - (h - 2) * k;
        const fx = dir > 0 ? pa + 0.6 : pa + pw - 0.6;
        s += `<path d="M${f1(fx)},${f1(cy - 0.8)} L${f1(fx + dir * (pw - 2.4))},${f1(cy - 0.6)} L${f1(fx + dir * (pw - 2.4))},${f1(cy + 0.6)} L${f1(fx)},${f1(cy + 0.8)} Z" fill="#f1ebdf"/><circle cx="${f1(fx + dir * (pw - 1.4))}" cy="${f1(cy)}" r=".75" fill="#f1ebdf"/>`;
      }
    }
    const [px, py] = [cap + dir * 0.2, -z - h / 2];
    s += `<g transform="rotate(${dir > 0 ? 90 : -90} ${f1(px)} ${f1(py)})">${palmette(px, py, Math.min(0.62, h / 11), false)}</g>`;
    return s;
  }
  // Blanki wzdłuż krawędzi prostokąta (x, y, w, d) na wysokości z: zęby z cegły pod tynkiem (albo surowej) i na każdym
  // płyta przykrycia z porosu; edges — które krawędzie: 'b' (y = y, tylna), 'f' (y = y + d), 'l' (x = x), 'r' (x = x + w).
  function crenels(K, x, y, w, d, z, edges, c, h = FORT.mer) {
    const t = 0.09;
    const mw = 0.13;
    const gap = 0.27;
    const list = [];
    const run = (a, b, put) => { const n = Math.max(1, Math.round((b - a) / gap)); const sp = (b - a) / n; for (let i = 0; i < n; i++) put(a + sp * (i + 0.5) - mw / 2); };
    if (edges.includes('b')) run(x, x + w, (u) => list.push([u, y, mw, t]));
    if (edges.includes('l')) run(y, y + d, (u) => list.push([x, u, t, mw]));
    if (edges.includes('r')) run(y, y + d, (u) => list.push([x + w - t, u, t, mw]));
    if (edges.includes('f')) run(x, x + w, (u) => list.push([u, y + d - t, mw, t]));
    list.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    let s = '';
    for (const [mx, my, mw2, md] of list) {
      s += K.box(mx, my, mw2, md, h, c, z) + K.box(mx - 0.015, my - 0.015, mw2 + 0.03, md + 0.03, FORT.slab, '#cdb98f', z + h);
    }
    return s;
  }

  S.fort = {
    name: 'Brama Dipylon',
    // najwyższy punkt przy p = 1, s = 4: blanki tylnego muru dziedzińca i proporzec tylnej wieży (129 px nad środkiem
    // placu; Antyk 179)
    height: 122,
    shadow: [[0.3, 0.3, 2.5, 3.4, 74], [2.8, 0.3, 1.1, 1.0, 108], [2.8, 2.7, 1.1, 1.0, 108], [3.1, 1.3, 0.4, 1.4, 74]],
    foot: [0.1, 0.1, 3.8, 3.8],
    draw(x0, y0, p, color, id, A, opts) {
      A = A || window.Art;
      const AK = window.AtKit;
      if (!AK || typeof AK.plot !== 'function') return antykDraw('fort', x0, y0, p, color, id, A, opts);
      const K = kit(A, x0, y0, p);
      const KA = AK.plot(A, x0, y0);
      const { box, grow, onL, onR, Q, I, n1 } = K;
      const F = FORT;
      const plaster = p >= 0.85;
      const fSoc = grow(0.2, 0.4);
      const hSoc = F.soc * fSoc;
      const zWall = F.soc + (F.wall - F.soc) * grow(0.42, 0.72); // mury dziedzińca i bramy
      const zTow = F.soc + (F.tower - F.soc) * grow(0.45, 0.8); // wieże
      const brickOn = p >= 0.42;
      let s = '';

      // ---------- dziedziniec i droga z koleinami przez obie bramy ----------
      s += Q([[0.7, 0.7, 0.2], [3.1, 0.7, 0.2], [3.1, 3.3, 0.2], [0.7, 3.3, 0.2]], '#a58b68');
      s += Q([[3.1, 1.3, 0.2], [4.3, 1.3, 0.2], [4.3, 2.7, 0.2], [3.1, 2.7, 0.2]], '#ab9270', ' opacity=".8"');
      {
        let rut = '';
        let rutL = '';
        for (const yy of [1.58, 1.76, 2.24, 2.42]) {
          const q = [I(0.72, yy, 0.3), I(2.2, yy + 0.01, 0.3), I(4.3, yy - 0.01, 0.3)];
          rut += ML(q);
          rutL += ML(q.map(([a, b]) => [a, b + 0.9]));
        }
        s += pathS(rut, lineA('rgba(70,50,28,.32)', 1.3)) + pathS(rutL, lineA('rgba(255,240,210,.18)', 0.6));
      }
      // wytyczenie (0.18–0.25): rowy fundamentowe pod murami i wapienne linie na ich krawędziach
      const plan = [[0.3, 0.3, 2.5, 0.4], [0.3, 0.7, 0.4, 2.6], [2.8, 0.3, 1.1, 1.0], [3.1, 1.3, 0.4, 1.4], [0.3, 3.3, 2.5, 0.4], [2.8, 2.7, 1.1, 1.0]];
      if (p < 0.3) {
        for (const [x, y, w, d] of plan) {
          if (fSoc <= 0) s += Q([[x - 0.04, y - 0.04, 0.3], [x + w + 0.04, y - 0.04, 0.3], [x + w + 0.04, y + d + 0.04, 0.3], [x - 0.04, y + d + 0.04, 0.3]], '#5f4630', ' opacity=".55"');
          s += chalk(K, [[x, y, 0.5], [x + w, y, 0.5], [x + w, y + d, 0.5], [x, y + d, 0.5]], 'lime');
        }
      }

      // ---------- bryła muru: cokół z wieloboków (AtKit), na nim cegła (surowa albo pod tynkiem) ----------
      // faces: 'L' | 'R' | 'LR' — które lica widać; deco(top) — rysunek na licach po murze; top — docelowa wysokość
      const wallBlock = (x, y, w, d, zTop, zEnd, faces, seed, deco = null) => {
        let r = '';
        if (fSoc <= 0) return r;
        const fo = faces === 'LR' ? undefined : faces;
        r += AK.wall(KA, x, y, w, d, Math.max(1.5, hSoc), 'polygonal', { coping: fSoc >= 1 ? 5 : 0, copC: '#cdb98f', faces: fo, seed });
        const hb = brickOn ? zTop - F.soc : 0;
        if (hb > 0.5) {
          const e = 0.025;
          const xw = w - e;
          const yd = d - e;
          const c = plaster ? PLASTER : MUD;
          r += box(x, y, xw, yd, hb, c, F.soc);
          const lit = (Y, x1, len, fn) => onL(Y, x1, fn(len));
          if (plaster) {
            if (faces.includes('L')) r += A.poly(A.faceL(y0 + y + yd, x0 + x, x0 + x + xw, F.soc, zTop), 'url(#plasterL)') + lit(y + yd, x, xw * 32, (len) => plasterFace(len, F.soc, zTop, seed));
            if (faces.includes('R')) r += A.poly(A.faceR(x0 + x + xw, y0 + y, y0 + y + yd, F.soc, zTop), 'url(#plasterR)') + onR(x + xw, y + yd, plasterFace(yd * 32, F.soc, zTop, seed + 5));
          } else {
            if (faces.includes('L')) r += onL(y + yd, x, mudFace(xw * 32, F.soc, zTop, seed, 0));
            if (faces.includes('R')) r += onR(x + xw, y + yd, mudFace(yd * 32, F.soc, zTop, seed + 5, 1));
            // wierzchnia warstwa w trakcie: obrys następnej i kilka położonych cegieł
            if (zTop < zEnd - 0.5) {
              const ch = Math.min(4.2, zEnd - zTop);
              r += outlineBox(K, x, y, xw, yd, ch, zTop);
              const k = 0.25 + hash(seed, 3.3) * 0.4;
              r += w >= d ? box(x, y, xw * k, yd, ch, shadeHex(MUD, 0.06), zTop) : box(x, y, xw, yd * k, ch, shadeHex(MUD, 0.06), zTop);
            }
          }
        }
        if (deco) r += deco(hb > 0.5 ? zTop : hSoc);
        return r;
      };
      // Przejścia bramy na licu x = X od y = a do b (układ onR): ciemne przejście, ściana przejścia w cieniu po prawej,
      // nadproże z porosu; open — wrota otwarte (brama wewnętrzna), inaczej od 0.92 zamknięte skrzydła okute brązem.
      const passage = (X, y2, a, b, hNow, open) => {
        const u0 = (y2 - b) * 32;
        const u1 = (y2 - a) * 32;
        const ph = Math.min(hNow, F.pass);
        if (ph < 1) return '';
        let g = `<rect x="${f1(u0)}" y="${f1(-ph)}" width="${f1(u1 - u0)}" height="${f1(ph)}" fill="#1e150d"/>`;
        g += `<path d="M${f1(u1)},0 L${f1(u1)},${f1(-ph)} L${f1(u1 - 3.2)},${f1(-ph)} L${f1(u1 - 3.2)},-1.6 Z" fill="#4a3c2e"/><path d="M${f1(u0)},0 H${f1(u1)} L${f1(u1 - 3.2)},-1.6 H${f1(u0)} Z" fill="#6b5a46"/>`;
        if (!open && p >= 0.92 && ph >= F.pass) {
          const m = (u0 + u1) / 2;
          const top = -F.pass + 0.4;
          for (const [la, lb, c] of [[u0 + 0.4, m - 0.2, '#9a7535'], [m + 0.2, u1 - 0.4, '#8a6630']]) {
            g += `<rect x="${f1(la)}" y="${f1(top)}" width="${f1(lb - la)}" height="${f1(-top)}" fill="${c}"/>`;
            let st = '';
            for (const v of [0.18, 0.4, 0.62, 0.84]) for (const f of [0.25, 0.75]) st += ellD(la + (lb - la) * f, top * (1 - v), 0.42, 0.42);
            g += pathS(st, 'fill="#e6c27a"');
            g += `<path d="M${f1(la)},${f1(top * 0.7)}H${f1(lb)}M${f1(la)},${f1(top * 0.3)}H${f1(lb)}" stroke="#5e3f17" stroke-width=".9"/>`;
          }
          g += `<path d="M${f1(m)},0 V${f1(top)}" stroke="#3a2610" stroke-width=".9"/><path d="M${f1(u0 + 0.6)},-.4 V${f1(top + 0.4)}" stroke="#e6c27a" stroke-width=".5" opacity=".8"/>`;
          g += `<circle cx="${f1(m - 1.6)}" cy="${f1(top * 0.5)}" r="1.1" fill="none" stroke="#4a3010" stroke-width=".55"/><circle cx="${f1(m + 1.6)}" cy="${f1(top * 0.5)}" r="1.1" fill="none" stroke="#4a3010" stroke-width=".55"/>`;
        } else if (open && p >= 0.92 && ph >= F.pass) {
          g += `<path d="M${f1(u0)},0 L${f1(u0 + 2)},-1 L${f1(u0 + 2)},${f1(-F.pass + 1.4)} L${f1(u0)},${f1(-F.pass)} Z" fill="#7a5a2c"/>`;
        }
        if (hNow >= F.pass + 5.5) {
          g += `<rect x="${f1(u0 - 2.4)}" y="${f1(-F.pass - 5.5)}" width="${f1(u1 - u0 + 4.8)}" height="5.5" fill="#d8c69c" stroke="rgba(70,52,30,.4)" stroke-width=".4"/>`
            + `<rect x="${f1(u0 - 2.4)}" y="${f1(-F.pass - 5.5)}" width="${f1(u1 - u0 + 4.8)}" height=".8" fill="rgba(255,250,236,.5)"/><rect x="${f1(u0)}" y="${f1(-F.pass)}" width="${f1(u1 - u0)}" height="1" fill="rgba(20,12,6,.5)"/>`;
        }
        return onR(X, y2, g);
      };
      const PASS = [[1.42, 1.92], [2.08, 2.58]];

      // ---------- mur tylny dziedzińca (y 0.3–0.7), brama wewnętrzna (x 0.3–0.7) ----------
      const E = 0.025; // cegła cofnięta o tyle względem lica cokołu
      s += wallBlock(0.3, 0.3, 2.5, 0.4, zWall, F.wall, 'L', 11);
      if (plaster) s += crenels(K, 0.3, 0.3, 2.5 - E, 0.4 - E, F.wall, 'b', PLASTER);
      s += wallBlock(0.3, 0.7, 0.4, 2.6, zWall, F.wall, 'R', 13, (h) => PASS.map(([a, b]) => passage(0.7, 3.3, a, b, h, true)).join(''));
      if (plaster) s += crenels(K, 0.3, 0.7, 0.4 - E, 2.6 - E, F.wall, 'r', PLASTER);

      // ---------- cegły schnące na dziedzińcu (0.45–0.78) i dół z gliną i sieczką ----------
      if (p >= 0.45 && p < 0.78) {
        const n = Math.round(24 * (1 - grow(0.6, 0.78)));
        const [mx, my] = I(2.3, 1.05, 0.3);
        let b = `<ellipse cx="${n1(mx)}" cy="${n1(my)}" rx="11" ry="4.6" fill="#6e5236"/><ellipse cx="${n1(mx + 1)}" cy="${n1(my - 0.4)}" rx="8.6" ry="3.4" fill="#86683f"/>`;
        let straw = '';
        for (let i = 0; i < 9; i++) straw += `M${n1(mx - 6 + hash(i, 1) * 12)},${n1(my - 2 + hash(i, 2) * 3)}l${n1(1.2 + hash(i, 3))},${n1(-0.5)}`;
        b += pathS(straw, lineA('#d6c08a', 0.45));
        b += `<line x1="${n1(mx + 7)}" y1="${n1(my - 1)}" x2="${n1(mx + 13)}" y2="${n1(my - 10)}" stroke="#7a5532" stroke-width="1.1" stroke-linecap="round"/>`;
        let k = 0;
        for (const yy of [0.86, 1.08, 1.3]) {
          for (let xx = 0.85; xx < 1.95 && k < n; xx += 0.19, k++) b += box(xx, yy, 0.13, 0.13, 1.6, k % 3 ? '#a8875c' : '#9b7b52', 0.2);
        }
        // forma do cegieł: drewniana rama
        b += box(1.95, 1.34, 0.18, 0.03, 1.4, '#6b4421', 0.2) + box(1.95, 1.5, 0.18, 0.03, 1.4, '#6b4421', 0.2) + box(1.95, 1.37, 0.03, 0.13, 1.4, '#6b4421', 0.2) + box(2.1, 1.37, 0.03, 0.13, 1.4, '#6b4421', 0.2);
        s += b;
      }

      // ---------- wieża tylna (x 2.8–3.9, y 0.3–1.3) ----------
      // Izba bojowa: ciemne wnętrze za blankami, na blankach dach z dachówki (od 0.92); okna strażnic pod blankami.
      const towerTop = (x, y, faces) => {
        let r = '';
        if (!plaster) return r;
        r += box(x + 0.08, y + 0.08, 0.94, 0.84, F.mer, '#3a2c20', F.tower);
        r += crenels(K, x, y, 1.1 - E, 1.0 - E, F.tower, 'blrf', PLASTER);
        if (p >= 0.92) {
          const R = { x0: x - 0.02, y0: y - 0.02, x1: x + 1.12, y1: y + 1.02 };
          r += AK.roof(KA, R, F.tower + F.mer + F.slab, 'x', { oh: 0.05, wall: PLASTER });
        }
        return r;
      };
      const towerWin = (x, y, faces, z) => {
        let r = '';
        if (plaster) {
          if (faces.includes('R')) r += AK.win(KA, 'R', x + 1.1, y + 0.22, y + 0.42, z, 10, { shut: 'closed' }) + AK.win(KA, 'R', x + 1.1, y + 0.62, y + 0.82, z, 10, { shut: 'half' });
          if (faces.includes('L')) r += AK.win(KA, 'L', y + 1.0, x + 0.3, x + 0.5, z, 10, { shut: 'closed' }) + AK.win(KA, 'L', y + 1.0, x + 0.68, x + 0.88, z, 10, { shut: 'open' });
        } else if (zTow > z + 12) {
          // otwory okien w surowym murze z drewnianym nadprożem
          const hole = (u) => `<rect x="${f1(u)}" y="${f1(-z - 10)}" width="6.4" height="10" fill="#2a1d12"/><rect x="${f1(u - 1.2)}" y="${f1(-z - 12)}" width="8.8" height="2" fill="#7a5532"/>`;
          if (faces.includes('R')) r += onR(x + 1.075, y + 0.975, hole(5.4) + hole(18.2));
          if (faces.includes('L')) r += onL(y + 0.975, x, hole(9.6) + hole(21.8));
        }
        return r;
      };
      s += wallBlock(2.8, 0.3, 1.1, 1.0, zTow, F.tower, 'LR', 17, (h) => {
        let d = Math.min(h, hSoc) >= 13.4 ? onR(3.902, 1.3, sideStele(5, 7, 21, 6.4, 1)) : '';
        d += towerWin(2.8, 0.3, 'R', 82);
        return d;
      });
      s += towerTop(2.8, 0.3, 'LR');

      // ---------- brama zewnętrzna między wieżami (x 3.1–3.5, y 1.3–2.7) ----------
      s += wallBlock(3.1, 1.3, 0.4, 1.4, zWall, F.wall, 'R', 19, (h) => PASS.map(([a, b]) => passage(3.5, 2.7, a, b, h, false)).join(''));
      if (plaster) s += crenels(K, 3.1, 1.3, 0.4 - E, 1.4 - E, F.wall, 'r', PLASTER);

      // ---------- mur bliższy dziedzińca (y 3.3–3.7) ----------
      // trzy stele na widocznych licach cokołu (biblia §5.1: 2–3): tu, na licu bliższej wieży i na czole tylnej
      s += wallBlock(0.3, 3.3, 2.5, 0.4, zWall, F.wall, 'L', 23, () => (hSoc >= 21.6 ? onL(3.702, 0.3, sideStele(30, 15, 23, 6.6, -1)) : ''));
      if (plaster) s += crenels(K, 0.3, 3.3, 2.5 - E, 0.4 - E, F.wall, 'f', PLASTER);

      // ---------- wieża bliższa (x 2.8–3.9, y 2.7–3.7) ----------
      s += wallBlock(2.8, 2.7, 1.1, 1.0, zTow, F.tower, 'LR', 29, () => {
        let d = hSoc >= 20.4 ? onR(3.902, 3.7, sideStele(13, 14, 21, 6.4, -1)) : '';
        d += towerWin(2.8, 2.7, 'LR', 82);
        return d;
      });
      s += towerTop(2.8, 2.7, 'LR');

      // ---------- rusztowania wzdłuż frontu i bliższego boku (0.1–0.9), kosz na linie ----------
      if (p >= 0.1 && p < 0.9) {
        const hT = brickOn ? zTow : hSoc;
        const hW = brickOn ? zWall : hSoc;
        const R = [0.3, 0.8, 1.3, 1.8, 2.2, 2.7, 3.2, 3.7].map((y) => {
          const inGate = y > 1.3 && y < 2.7;
          return [4.06, y, clamp((inGate ? hW : hT) + 12, 22, F.tower + 12), inGate ? 3.5 : 3.9, y];
        });
        const Lp = [0.3, 0.9, 1.5, 2.1, 2.8, 3.35, 3.9].map((x) => [x, 3.86, clamp((x > 2.8 ? hT : hW) + 12, 22, F.tower + 12), x, 3.7]);
        s += scaffold(K, R, 2) + scaffold(K, Lp.reverse(), 3, true);
        const hb = R[5][2];
        // wysięgnik kosza kończy się na x 4.18: nic wysokiego nie wychodzi przed plan (x ≤ 4.2, biblia §5)
        if (hb > 34) s += basket(K, 4.06, 2.95, hb - 2, 0.12, 0.15, 26);
      }

      // ---------- semejon drużyny nad bramą i proporce na dachach wież (0.95) ----------
      if (p >= 0.95) {
        s += A.standard(x0 + 3.3, y0 + 2.0, F.wall, color, 40);
        const zr = F.tower + F.mer + F.slab + AK.rise({ x0: 0, y0: 0, x1: 1.14, y1: 1.04 }, 'x', 0.05);
        // bliższa wieża ma proporzec na tylnym końcu kalenicy, żeby nie stawał obok semejonu nad bramą
        s += A.flag(x0 + 3.84, y0 + 0.8, zr, color, 20) + A.flag(x0 + 2.86, y0 + 3.2, zr, color, 20);
      }
      return s;
    },
  };

  // ======================================================================
  //  ŻÓŁW TARANOWY — naprawa, kod, skrypty
  // ======================================================================
  // Żółw taranowy (biblia §5.2; Perykles pod Samos w 440 r. użył taranów i „żółwi” — Diodor 12.28): szopa z belek
  // dębowych na sześciu pełnych kołach, dwuspadowy dach z desek pokryty surowymi skórami (ochra i brąz, szwy, sierść),
  // które opadają po bokach; z przodu osłona szczytu z desek i skóry. W środku na linach z kalenicy wisi taran:
  // pień z żelaznymi obręczami i głowicą z brązu, wystaje 0.5 pola przed przód (+x), pod osłoną, przez otwarty dół
  // czoła szopy. Przy pracy wysunięta część pnia kołysze się (swing): niewidoczny prostokąt ustawia środek obrotu
  // (góra-środek fill-box) na prostopadłej do pnia, więc głowica chodzi wzdłuż osi tam i z powrotem. Wnętrze szopy
  // z resztą pnia jest wypieczone; wypieczony pień sięga 0.22 pola za czoło, więc przy wychyleniu nie ma szpary.
  const TOR = { xa: 0.4, xb: 3.6, yF: 1.2, yN: 2.8, yc: 2.0, zSill: 16, zTop: 23, zEave: 41, zRidge: 70, wr: 0.27, zr: 31, rr: 3.6, head: 4.12 };
  const OAK = '#7d5530';
  const HIDES = ['#9a6a3c', '#6e4a2e', '#a8743e', '#5e4430', '#8a5a34', '#b07c46'];

  // Pełne koło (tympanon) w płaszczyźnie y = cy: trzy deski, żelazna obręcz, piasta z czopem osi. Widać lico o większym
  // y (bliższe widzowi), za nim grubość obręczy.
  function discWheel(K, cx, cy, z, r) {
    const ring = (dy, k = 1) => range(0, 1, 28).map((u) => { const t = u * Math.PI * 2; return K.I(cx + r * k * Math.cos(t), cy + dy, z + r * k * 38 * Math.sin(t)); });
    const back = ring(-0.08);
    const face = ring(0);
    let s = polyS(back, '#3b2614');
    for (let i = 0; i < 28; i += 2) s += `<line x1="${f1(back[i][0])}" y1="${f1(back[i][1])}" x2="${f1(face[i][0])}" y2="${f1(face[i][1])}" stroke="#3b2614" stroke-width="2.4"/>`;
    s += polyS(face, '#7a5230');
    s += polyS(ring(0, 0.84), '#86592f');
    // spoiny desek (pionowe w płaszczyźnie koła) i poprzeczna listwa na kołkach
    let jn = '';
    for (const k of [-0.34, 0.34]) {
      const h = Math.sqrt(1 - k * k) * 0.95;
      jn += `M${P2(K.I(cx + r * k, cy, z + r * 38 * h))}L${P2(K.I(cx + r * k, cy, z - r * 38 * h))}`;
    }
    s += pathS(jn, lineA('rgba(40,22,8,.55)', 0.6));
    s += pathS(`M${P2(K.I(cx - r * 0.78, cy + 0.005, z + r * 38 * 0.3))}L${P2(K.I(cx + r * 0.78, cy + 0.005, z + r * 38 * 0.3))}`, lineA('#5e3c1c', 1.6));
    s += polyS(face, 'none', ' stroke="#3d3e44" stroke-width="1.5"');
    const hub = K.I(cx, cy + 0.01, z);
    s += `<ellipse cx="${f1(hub[0])}" cy="${f1(hub[1])}" rx="3.2" ry="3.6" fill="#5e3c1c" stroke="#2e1c0c" stroke-width=".5"/><ellipse cx="${f1(hub[0] - 0.3)}" cy="${f1(hub[1])}" rx="1.4" ry="1.6" fill="#45464e"/>`;
    return s;
  }
  // Surowa skóra na połaci (P(x, s): s 0 kalenica … 1 okap) i, w dolnym rzędzie, na zwisie (D(x, v): v 0 okap … 1 dół):
  // nieregularny obrys (falisty dolny brzeg, „łapy” skóry po rogach zwisu), łata ciemniejszej sierści, krótkie kreski
  // sierści; połać w słońcu jaśniejsza, zwis (lico lewe) ciemniejszy.
  function hide(P, D, xa, xb, s0, s1, drape, seed, c) {
    const lit = shadeHex(c, 0.06);
    const dk = shadeHex(c, -0.24);
    const w = xb - xa;
    const ed = ' stroke="rgba(46,28,12,.6)" stroke-width=".45" stroke-linejoin="round"';
    const n = 6;
    const topE = range(0, 1, n).map((u, i) => P(xa + u * w, s0 + (hash(seed, i) - 0.5) * 0.05));
    let r = '';
    if (!drape) {
      const botE = range(1, 0, n).map((u, i) => P(xa + u * w + (hash(seed + i, 3.7) - 0.5) * 0.05, s1 + (hash(seed + 1, i) - 0.3) * 0.09));
      r += polyS([...topE, ...botE], lit, ed);
    } else {
      r += polyS([...topE, P(xb + 0.01, 1), P(xa - 0.01, 1)], lit, ed);
      const bot = range(1, 0, n).map((u, i) => D(xa + u * w, 0.7 + hash(seed, i + 4) * 0.14 + (i === 0 || i === n ? 0.2 : 0)));
      r += polyS([D(xb + 0.01, 0), ...bot, D(xa - 0.01, 0)], dk, ed);
      r += pathS(ML([P(xa, 1), P(xb, 1)]), lineA(shadeHex(c, 0.25), 0.7, ' opacity=".8"'));
    }
    // łata ciemniejszej sierści
    if (hash(seed, 7.7) > 0.35) {
      const u = 0.25 + 0.4 * hash(seed, 8.1);
      const sv = s0 + (s1 - s0) * (0.3 + 0.3 * hash(seed, 8.7));
      const q = [P(xa + w * u, sv), P(xa + w * (u + 0.22), sv - 0.04), P(xa + w * (u + 0.3), sv + 0.12), P(xa + w * (u + 0.08), sv + 0.18)];
      r += polyS(q, shadeHex(c, -0.3), ' opacity=".55"');
    }
    let fur = '';
    for (let i = 0; i < 9; i++) {
      const q = P(xa + w * (0.1 + 0.8 * hash(seed + i, 1.3)), s0 + (Math.min(s1, 1) - s0) * (0.1 + 0.8 * hash(seed, i + 2.1)));
      fur += `M${f1(q[0])},${f1(q[1])}l${f1(1 + hash(i, seed))},${f1(-0.6 + hash(seed, i) * 1.2)}`;
    }
    r += pathS(fur, lineA(shadeHex(c, 0.3), 0.45, ' opacity=".7"'));
    if (drape) {
      let furD = '';
      for (let i = 0; i < 5; i++) {
        const q = D(xa + w * (0.12 + 0.76 * hash(seed + i, 4.3)), 0.12 + 0.5 * hash(seed, i + 5.1));
        furD += `M${f1(q[0])},${f1(q[1])}l.4,${f1(1.4 + hash(i, seed + 1))}`;
      }
      r += pathS(furD, lineA(shadeHex(c, -0.38), 0.45, ' opacity=".6"'));
    }
    return r;
  }
  // Pokrycie połaci skórami w dwóch rzędach jak gonty: dolny przez okap na zwis, górny od kalenicy zachodzi na dolny;
  // rzędy przesunięte o pół skóry, na stykach ściegi.
  function hideCover(P, D, xa, xb) {
    const lowX = [xa, 0.98, 1.66, 2.32, 3.0, xb];
    const highX = [xa, 0.64, 1.32, 2.0, 2.66, 3.3, xb];
    let r = '';
    let st = '';
    for (let i = 0; i < lowX.length - 1; i++) r += hide(P, D, lowX[i] - (i ? 0.03 : 0), lowX[i + 1] + 0.03, 0.46, 1, true, 11 + i * 5, HIDES[i % HIDES.length]);
    for (let i = 1; i < lowX.length - 1; i++) st += `M${P2(P(lowX[i], 0.58))}L${P2(P(lowX[i], 1))}L${P2(D(lowX[i], 0.68))}`;
    for (let i = 0; i < highX.length - 1; i++) r += hide(P, D, highX[i] - (i ? 0.03 : 0), highX[i + 1] + 0.03, -0.03, 0.6, false, 41 + i * 7, HIDES[(i + 2) % HIDES.length]);
    for (let i = 1; i < highX.length - 1; i++) st += `M${P2(P(highX[i], 0))}L${P2(P(highX[i], 0.6))}`;
    return r + pathS(st, lineA('#3a2412', 0.6, ' stroke-dasharray="1.1 .9"'));
  }

  S.catapult = {
    name: 'Żółw taranowy',
    // najwyższy punkt przy p = 1, s = 4: proporzec na tylnym końcu kalenicy (119 px nad środkiem placu; Antyk 164)
    height: 112,
    shadow: [[0.36, 1.12, 3.3, 1.8, 44], [0.4, 1.8, 3.2, 0.4, 66]],
    foot: [0.3, 0.9, 3.4, 2.2],
    draw(x0, y0, p, color, id, A, opts) {
      A = A || window.Art;
      const K = kit(A, x0, y0, p);
      const { I, box, Q, n1, grow } = K;
      const T = TOR;
      const busy = !!(opts && opts.busy);
      const xs = [0.46, 1.3, 2.15, 3.0, 3.54]; // stanowiska słupów i krokwi
      const wx = [0.88, 2.0, 3.12]; // osie kół
      const yWF = T.yF - 0.1; // koła dalsze (lico od strony szopy)
      const yWN = T.yN + 0.17; // koła bliższe
      const zW = T.wr * 38; // środek koła nad ziemią
      let s = '';

      // ---------- za szopą: rusztowanie do kalenicy (0.42–0.85), deski na dach (0.5–0.75) ----------
      if (p >= 0.5 && p < 0.75) {
        const n = Math.max(1, Math.round(5 * (1 - grow(0.55, 0.75))));
        let st = A.shadow(I(2.0, 0.55), 30, 6);
        for (let k = 0; k < n; k++) st += box(0.95, 0.42 + k * 0.05, 2.2, 0.045, 1.3, k % 2 ? '#b08a5c' : '#a07a4c', k * 1.3);
        s += st;
      }
      if (p >= 0.42 && p < 0.85) {
        const h = clamp(40 + 60 * grow(0.42, 0.62), 40, 80);
        s += scaffold(K, [[0.6, 0.9, h, 0.6, 1.2], [1.6, 0.9, h, 1.6, 1.2], [2.6, 0.9, h * 0.86, 2.6, 1.2]], 1, true);
      }

      // ---------- podwozie: kloce pod osiami (do 0.3), osie i płozy (0.18), koła dalsze (0.3) ----------
      if (p < 0.3) for (const x of wx) for (const y of [yWF + 0.02, yWN - 0.06]) s += box(x - 0.07, y - 0.05, 0.14, 0.1, zW - 1.2, '#6b4421');
      if (p >= 0.3) s += wx.map((x) => discWheel(K, x, yWF, zW, T.wr)).join('');
      s += wx.map((x) => box(x - 0.04, yWF - 0.06, 0.08, yWN - yWF + 0.1, 2.6, '#5a3a1c', zW - 1.3)).join('');
      // płozy (podwalina): belki wzdłuż na łożyskach osi, belki poprzeczne
      const sillF = box(T.xa, T.yF, T.xb - T.xa, 0.13, T.zTop - T.zSill, OAK, T.zSill);
      const bearings = (y) => wx.map((x) => box(x - 0.08, y, 0.16, 0.13, T.zSill - zW, '#6b4421', zW)).join('');
      s += bearings(T.yF) + sillF;
      for (const x of [T.xa, 2.0 - 0.06, T.xb - 0.12]) s += box(x, T.yF + 0.13, 0.12, T.yN - T.yF - 0.26, T.zTop - T.zSill - 1, '#6b4421', T.zSill);

      // ---------- dalszy bok: słupy (0.42), oczep (0.55), krokwie dalsze i kalenica (0.55) ----------
      if (p >= 0.42) s += xs.map((x) => box(x - 0.04, T.yF + 0.02, 0.08, 0.08, T.zEave - 3 - T.zTop, OAK, T.zTop)).join('');
      if (p >= 0.55) {
        s += box(T.xa, T.yF, T.xb - T.xa, 0.11, 3, '#6b4421', T.zEave - 3);
        s += xs.map((x) => timber(K, [x, T.yF + 0.05, T.zEave], [x, T.yc, T.zRidge - 1], 3, '#6f4a26')).join('');
        s += box(T.xa - 0.04, T.yc - 0.05, T.xb - T.xa + 0.08, 0.1, 4, '#6b4421', T.zRidge - 3);
      }

      // ---------- taran na linach z kalenicy (0.65): pień z obręczami, w szopie wypieczony do 0.22 za czoło ----------
      const zr = T.zr;
      const r = T.rr;
      // pień w układzie osi x (u — piksele wzdłuż pnia na ekranie, v — w dół): matrix jak lico prawe
      const logSeg = (xa, xb) => {
        const [ax, ay] = I(xa, T.yc, zr);
        const len = (xb - xa) * 32;
        let g = `<rect x="0" y="${f1(-r - 0.4)}" width="${f1(len)}" height="${f1(2 * r + 0.8)}" fill="#3a2410"/>`
          + `<rect x="0" y="${f1(-r)}" width="${f1(len)}" height="${f1(2 * r)}" fill="#8a5e34"/>`
          + `<rect x="0" y="${f1(-r)}" width="${f1(len)}" height="${f1(r * 0.55)}" fill="#a87a48"/>`
          + `<rect x="0" y="${f1(r * 0.35)}" width="${f1(len)}" height="${f1(r * 0.65)}" fill="#6b4421"/>`
          + `<path d="M0,${f1(-r * 0.62)}H${f1(len)}" stroke="#c49a66" stroke-width=".45" opacity=".8"/>`;
        let bands = '';
        for (let x = Math.ceil(xa / 0.45) * 0.45 + 0.1; x < xb - 0.05; x += 0.45) { const u = (x - xa) * 32; bands += `M${f1(u)},${f1(-r - 0.3)}V${f1(r + 0.3)}M${f1(u + 1.6)},${f1(-r - 0.3)}V${f1(r + 0.3)}`; }
        g += pathS(bands, lineA('#45464e', 1.1));
        return `<g transform="matrix(1,.5,0,1,${n1(ax)},${n1(ay)})">${g}</g>`;
      };
      // głowica z brązu: tuleja z kołnierzem, tępe czoło, po bokach zwinięte rogi barana (płaskorzeźba)
      const HL = 0.26; // długość głowicy w polach
      const ramHead = () => {
        const [ax, ay] = I(T.head - HL, T.yc, zr);
        const L = HL * 32;
        const R = r + 1.5;
        let g = `<path d="M0,${f1(-R)} H${f1(L - 1.6)} Q${f1(L + 1)},${f1(-R * 0.45)} ${f1(L + 1)},0 Q${f1(L + 1)},${f1(R * 0.45)} ${f1(L - 1.6)},${f1(R)} H0 Z" fill="url(#gBronze)" stroke="#4e3410" stroke-width=".55"/>`;
        g += `<path d="M.8,${f1(-R + 0.7)} H${f1(L - 1.8)} Q${f1(L - 0.2)},${f1(-R * 0.55)} ${f1(L + 0.2)},${f1(-R * 0.2)}" fill="none" stroke="#ecc77d" stroke-width=".6" opacity=".9"/>`;
        g += `<rect x="-0.9" y="${f1(-R - 0.6)}" width="2" height="${f1(2 * R + 1.2)}" fill="#8a6125" stroke="#4e3410" stroke-width=".45"/>`;
        // zwinięty róg barana na boku głowicy
        g += `<path d="M${f1(L * 0.38)},${f1(-R * 0.25)} a2.2,2.2 0 1 1 1.9,1.8 a1.3,1.3 0 1 1 -.7,-1.9" fill="none" stroke="#5e3f14" stroke-width=".9"/><path d="M${f1(L * 0.38 + 0.3)},${f1(-R * 0.25 - 0.4)} a2.2,2.2 0 1 1 1.9,1.8" fill="none" stroke="#ecc77d" stroke-width=".45" opacity=".85"/>`;
        return `<g transform="matrix(1,.5,0,1,${n1(ax)},${n1(ay)})">${g}</g>`;
      };
      // ciemne wnętrze szopy w otwartym dole czoła (za pniem): w cieniu dachu od 0.75, zamknięte skórami od 0.85
      if (p >= 0.75) s += Q([[T.xb - 0.05, T.yF + 0.1, T.zTop], [T.xb - 0.05, T.yN - 0.1, T.zTop], [T.xb - 0.05, T.yN - 0.1, T.zEave], [T.xb - 0.05, T.yF + 0.1, T.zEave]], '#22170e', ` opacity="${p >= 0.85 ? 0.92 : 0.6}"`);
      if (p >= 0.65) {
        // liny z kalenicy (para lin na każdym zawiesiu) — w szopie, nieruchome
        let ropes = '';
        for (const x of [1.75, 3.05]) for (const dx of [-0.07, 0.07]) ropes += `M${P2(I(x, T.yc, T.zRidge - 3))}L${P2(I(x + dx, T.yc, zr + r))}`;
        s += pathS(ropes, lineA('#a38c62', 0.8));
        s += logSeg(1.25, T.xb + 0.22);
      }

      // ---------- bliższy bok: podwalina (0.18), słupy (0.42), oczep i krokwie (0.55) ----------
      s += bearings(T.yN - 0.13) + box(T.xa, T.yN - 0.13, T.xb - T.xa, 0.13, T.zTop - T.zSill, OAK, T.zSill);
      if (p >= 0.42) s += xs.map((x) => box(x - 0.04, T.yN - 0.1, 0.08, 0.08, T.zEave - 3 - T.zTop, OAK, T.zTop)).join('');
      const rafterN = (x) => timber(K, [x, T.yN - 0.06, T.zEave], [x, T.yc, T.zRidge - 1], 3, '#7a5128');
      if (p >= 0.55) {
        s += box(T.xa, T.yN - 0.11, T.xb - T.xa, 0.11, 3, '#6b4421', T.zEave - 3);
        s += xs.map((x) => rafterN(x)).join('');
      }
      // czoło: belka nad otworem (0.55), deski szczytu (0.75) i skóra na nim (0.85)
      const front = T.xb + 0.04;
      const gable = [I(front, T.yF - 0.08, T.zEave + 3), I(front, T.yN + 0.08, T.zEave + 3), I(front, T.yc, T.zRidge + 2)];
      // ---------- deski dachu (0.75) na bliższej połaci, skóry (0.85) ----------
      const P = (x, sv) => I(x, T.yc + sv * (T.yN + 0.1 - T.yc), T.zRidge + 2 - sv * (T.zRidge + 2 - (T.zEave - 1.5)));
      const Dr = (x, v) => I(x, T.yN + 0.12, T.zEave - 1.5 - v * (T.zEave - 1.5 - 20));
      if (p >= 0.75) {
        s += polyS([P(T.xa - 0.05, -0.03), P(front + 0.02, -0.03), P(front + 0.02, 1), P(T.xa - 0.05, 1)], '#a07a4c', ' stroke="#5a3a1c" stroke-width=".5" stroke-linejoin="round"');
        let jn = '';
        for (let x = T.xa + 0.1; x < front; x += 0.13) jn += `M${P2(P(x, 0))}L${P2(P(x, 1))}`;
        s += pathS(jn, lineA('rgba(50,30,12,.45)', 0.5));
        s += polyS(gable, '#9a7246', ' stroke="#5a3a1c" stroke-width=".5" stroke-linejoin="round"');
        let gj = '';
        for (let y = T.yF + 0.12; y < T.yN; y += 0.16) {
          const zt = T.zRidge + 2 - (Math.abs(y - T.yc) / (T.yN + 0.08 - T.yc)) * (T.zRidge + 2 - T.zEave - 3);
          gj += `M${P2(I(front, y, T.zEave + 3))}L${P2(I(front, y, zt))}`;
        }
        s += pathS(gj, lineA('rgba(50,30,12,.45)', 0.5));
      } else if (p >= 0.55) {
        // krokwie czołowe i belka nad otworem, zanim staną deski
        s += timber(K, [front, T.yF, T.zEave + 2], [front, T.yc, T.zRidge], 3, '#7a5128') + timber(K, [front, T.yN, T.zEave + 2], [front, T.yc, T.zRidge], 3, '#7a5128');
      }
      if (p >= 0.55) s += box(T.xb - 0.08, T.yF, 0.12, T.yN - T.yF, 3, '#6b4421', T.zEave);
      if (p >= 0.85) {
        s += hideCover(P, Dr, T.xa - 0.05, front + 0.02);
        // skóra na kalenicy i na osłonie czoła (dół osłony nad otworem, żeby taran wychodził spod niej)
        s += pathS(ML([P(T.xa - 0.05, -0.02), P(front + 0.03, -0.02)]), lineA('#5e3c20', 2.6)) + pathS(ML([P(T.xa - 0.05, -0.05), P(front + 0.03, -0.05)]), lineA('#9a6e40', 0.8));
        const gH = [I(front + 0.01, T.yF - 0.04, T.zEave + 4.5), I(front + 0.01, T.yN + 0.04, T.zEave + 4.5), I(front + 0.01, T.yc, T.zRidge + 1)];
        s += polyS(gH, '#a87a44', ' stroke="rgba(50,30,14,.6)" stroke-width=".5" stroke-linejoin="round"');
        let gf = '';
        for (let i = 0; i < 9; i++) {
          const u = 0.15 + 0.7 * hash(i, 9.1);
          const v = 0.1 + 0.6 * hash(i, 2.7);
          const q = [gH[0][0] + (gH[1][0] - gH[0][0]) * u + (gH[2][0] - gH[0][0]) * v * 0.5, gH[0][1] + (gH[1][1] - gH[0][1]) * u + (gH[2][1] - gH[0][1]) * v * 0.6];
          gf += `M${f1(q[0])},${f1(q[1])}l1.1,-.4`;
        }
        s += pathS(gf, lineA('#d0a066', 0.45, ' opacity=".7"'));
      }

      // ---------- koła bliższe (0.3), kupka surowych skór przed szopą (0.55–0.85) ----------
      if (p >= 0.3) s += wx.map((x) => discWheel(K, x, yWN, zW, T.wr)).join('');
      if (p >= 0.55 && p < 0.85) {
        const n = Math.max(1, Math.round(4 * (1 - grow(0.62, 0.85))));
        let hp = A.shadow(I(0.85, 3.35), 18, 6);
        for (let k = 0; k < n; k++) {
          const z = k * 1.6;
          const c = HIDES[(k + 1) % HIDES.length];
          hp += polyS([I(0.52 + k * 0.03, 3.18, z + 1.6), I(1.12 - k * 0.02, 3.16, z + 1.6), I(1.18, 3.5 - k * 0.02, z + 1.6), I(0.95, 3.56, z + 1.6), I(0.58, 3.52, z + 1.6)], c, ' stroke="rgba(40,24,10,.6)" stroke-width=".45"')
            + polyS([I(0.58, 3.52, z + 1.6), I(0.95, 3.56, z + 1.6), I(0.95, 3.56, z), I(0.58, 3.52, z)], shadeHex(c, -0.3));
        }
        s += hp;
      }
      // ---------- wysunięta część tarana: przy pracy kołysze się wzdłuż osi ----------
      // Na końcu napisu: część żywa (swing) rysuje się nad bitmapą, więc nic nieruchomego nie może leżeć za nią w napisie.
      if (p >= 0.65) {
        const part = logSeg(T.xb, T.head - HL) + ramHead();
        if (busy) {
          // środek obrotu: na prostopadłej do pnia (kierunek ekranu (1, .5)), ok. 34 px od środka wysuniętej części
          const [cx, cy] = I((T.xb + T.head) / 2, T.yc, zr);
          const px = cx + 0.447 * 34;
          const py = cy - 0.894 * 34;
          const [lx] = I(T.xb, T.yc, zr);
          const half = Math.max(px - (lx - 2), I(T.head + 0.04, T.yc, zr)[0] - px) + 1;
          s += `<g class="swing"><rect x="${f1(px - half)}" y="${f1(py)}" width="${f1(2 * half)}" height="1" fill="none"/>${part}</g>`;
        } else s += part;
      }

      // ---------- proporzec drużyny na kalenicy (0.95) ----------
      if (p >= 0.95) s += A.flag(x0 + 0.62, y0 + T.yc, T.zRidge + 2, color, 22);
      return s;
    },
  };

  // ======================================================================
  //  TEATR, STOA — rysunki Antyku przez wrapper
  // ======================================================================
  const NAMES = { theater: 'Teatr', stoa: 'Stoa Pstra' };
  for (const t of ['theater', 'stoa']) {
    const B = BASE[t];
    if (!B || typeof B.draw !== 'function') continue;
    S[t] = Object.assign({}, B, {
      name: NAMES[t] || B.name,
      draw(x0, y0, p, color, id, A, opts) {
        return antykDraw(t, x0, y0, p, color, id, A, opts);
      },
    });
  }
  // ======================================================================
  //  WYSTRÓJ PLACU BUDOWY
  // ======================================================================
  // Wszystko stoi w obrębie działki: lokalne x, y od −0.15 do 5.33 (przy s = 6 działka 8×8 kończy się na 5.33).
  // Żuraw stoi w prawym tylnym narożniku (front), opts.crane: 'left' — cały plac w lustrze, false — bez żurawia.
  function flipKit(K) {
    const { A } = K;
    const I = (x, y, h = 0) => K.I(y, x, h);
    const L = (a) => a.map(([x, y, h]) => I(x, y, h || 0));
    return {
      ...K,
      I,
      L,
      Q: (a, fill, extra = '') => A.poly(L(a), fill, extra),
      S2: (a, b, c, w = 1.4, extra = '') => A.seg(I(a[0], a[1], a[2] || 0), I(b[0], b[1], b[2] || 0), c, w, extra),
      box: (x, y, w, d, h, c, z = 0) => K.box(y, x, d, w, h, c, z),
      boxM: (x, y, w, d, h, c, z = 0, mat = 'stone', top = null) => K.boxM(y, x, d, w, h, c, z, mat, top),
      G: (x, y) => K.G(y, x),
    };
  }

  // Grecki żuraw (Witruwiusz 10.2, bez koła deptakowego): dwunóg z dwóch belek związanych u szczytu i pochylony nad
  // budową, odciągi do palików, na szczycie krążek w bloku. Lina schodzi do kołowrotu na kozłach między nogami;
  // kołowrót kręcą cztery drągi (przy pracy klasa turn). Na linie cios z żłobkami w kształcie U na czołach — przy
  // pracy kołysze się nad placem (swing), w spoczynku leży pod krążkiem. Mieści się w x 4.3–5.33, y −0.13–0.62.
  function greekCrane(D, p, busy) {
    const { I, S2, n1, A } = D;
    const WD = '#55361a';
    const WL = '#a8763f';
    const RP = '#6b5a3e'; // odciągi
    const HEMP = '#a38c62'; // lina nośna z konopi: jaśniejsza, widoczna na trawie i na ziemi placu
    const ym = 0.23;
    const T = [4.42, ym, 118];
    const F1 = [4.97, -0.1, 0];
    const F2 = [4.97, 0.56, 0];
    const at = (F, z) => [F[0] + ((T[0] - F[0]) * z) / T[2], F[1] + ((T[1] - F[1]) * z) / T[2], z];
    const beam = (a, b, w = 4.4) => S2(a, b, WD, w) + S2(a, b, WL, w - 2) + S2(a, b, '#c08a50', 0.7);
    let s = '';
    // odciągi do palików na skraju działki
    for (const [kx, ky] of [[5.27, -0.1], [5.27, 0.57]]) s += S2(T, [kx, ky, 4], RP, 0.9) + D.box(kx - 0.03, ky - 0.03, 0.06, 0.06, 8, WD);
    // tylna noga
    s += beam(F1, T);
    // kołowrót: kozły z dwóch żerdzi na krzyż, wał z nawiniętą liną
    const xw = 4.83;
    const zw = 13;
    const yA = 0.01;
    const yB = 0.45;
    const trestle = (yy) => S2([xw - 0.11, yy, 0], [xw + 0.07, yy, zw + 3], WD, 1.7) + S2([xw + 0.11, yy, 0], [xw - 0.07, yy, zw + 3], WD, 1.7);
    s += trestle(yA);
    s += S2([xw, yA - 0.05, zw], [xw, yB + 0.06, zw], '#3f2810', 5.6) + S2([xw, yA - 0.05, zw + 0.5], [xw, yB + 0.06, zw + 0.5], '#8a5a2c', 3.6) + S2([xw, yA - 0.05, zw + 1.6], [xw, yB + 0.06, zw + 1.6], '#b98a55', 0.8);
    let coils = '';
    for (let k = 0; k < 6; k++) { const yy = 0.15 + k * 0.032; coils += S2([xw - 0.02, yy, zw + 2.6], [xw + 0.02, yy + 0.015, zw - 2.6], HEMP, 1.1); }
    s += coils + trestle(yB);
    // lina z wału do krążka na szczycie (między nogami)
    s += S2([xw, 0.23, zw + 2.6], [T[0] + 0.02, ym, T[2] - 5], '#4a3a22', 1.9) + S2([xw, 0.23, zw + 2.6], [T[0] + 0.02, ym, T[2] - 5], HEMP, 1.1);
    // drągi kołowrotu: krzyż w płaszczyźnie prostopadłej do wału, na bliższym końcu
    const hub = I(xw, yB + 0.08, zw);
    const ex = (() => { const q = I(xw + 0.2, yB + 0.08, zw); return [q[0] - hub[0], q[1] - hub[1]]; })();
    const arm = (t) => [Math.cos(t) * ex[0], Math.cos(t) * ex[1] - Math.sin(t) * 9];
    let cross = '';
    for (const t of [Math.PI / 4, (3 * Math.PI) / 4]) {
      const a = arm(t);
      const b = arm(t + Math.PI);
      cross += `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" stroke="#3f2810" stroke-width="2.4" stroke-linecap="round"/><line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" stroke="#a37344" stroke-width="1" stroke-linecap="round"/>`;
    }
    cross += '<ellipse rx="2.3" ry="2.6" fill="#6b4421" stroke="#3f2810" stroke-width=".6"/><circle r=".8" fill="#5b5d63"/>';
    s += `<g transform="translate(${n1(hub[0])},${n1(hub[1])})">${busy ? `<g class="turn">${cross}</g>` : cross}</g>`;
    // ładunek: cios z żłobkami U na czołach, lina przechodzi pod nim przez żłobki
    const top = I(...T);
    const hl = busy ? 30 + 40 * p : 0;
    const bs = 0.26;
    const bx = T[0] - bs / 2;
    const by = ym - bs / 2;
    const hook = I(T[0], ym, hl + 17);
    const e1 = I(bx + 0.03, by + bs / 2, hl + 10);
    const e2 = I(bx + bs, by + bs / 2, hl + 10);
    const groove = D.I(bx + bs, by + bs / 2, hl + 9.6);
    const grooveB = D.I(bx + bs, by + bs / 2, hl + 0.6);
    const rope = (a, b, w = 1.2) => A.seg(a, b, '#4a3a22', w + 0.8) + A.seg(a, b, HEMP, w);
    const load = rope([top[0], top[1] + 6], hook) + `<circle cx="${n1(hook[0])}" cy="${n1(hook[1])}" r="1.4" fill="#5b5d63" stroke="#2e2f33" stroke-width=".4"/>`
      + rope(hook, e1, 1) + rope(hook, e2, 1)
      + D.boxM(bx, by, bs, bs, 10, '#d6c39c', hl, 'stone')
      + `<path d="M${n1(groove[0])},${n1(groove[1])} L${n1(grooveB[0])},${n1(grooveB[1])}" stroke="rgba(50,32,14,.55)" stroke-width="2"/><path d="M${n1(groove[0])},${n1(groove[1])} L${n1(grooveB[0])},${n1(grooveB[1])}" stroke="${HEMP}" stroke-width=".9"/>`;
    s += busy ? `<g class="swing">${load}</g>` : load;
    // przednia noga, wiązanie u szczytu i blok z krążkiem
    const fore = beam(F2, T, 4.8)
      + `<path d="M${n1(top[0] - 3.4)},${n1(top[1] + 1)} l6.8,0 M${n1(top[0] - 3)},${n1(top[1] + 2.6)} l6,0" stroke="#a08a60" stroke-width="1"/>`
      + `<rect x="${n1(top[0] - 2.6)}" y="${n1(top[1] + 2)}" width="5.2" height="7" rx="1.4" fill="${WD}"/><circle cx="${n1(top[0])}" cy="${n1(top[1] + 5.2)}" r="2.2" fill="#8a6125" stroke="${WD}" stroke-width=".6"/><circle cx="${n1(top[0])}" cy="${n1(top[1] + 5.2)}" r=".7" fill="#e6c27a"/>`;
    // Przy pracy ładunek i krzyż drągów są żywe (nad wypieczoną bitmapą), więc przednia noga, która stoi przed nimi,
    // też musi zostać żywa, inaczej po wypieku cios wisiałby przed nogą. Klasa sparks jest na liście animacji
    // silnika (A.ANIM), ale sama nic nie animuje ani nie barwi (style.css ma reguły tylko dla .spark).
    s += busy ? `<g class="sparks">${fore}</g>` : fore;
    return s;
  }

  // Cień dwunogu i kołowrotu na ziemi (słońce z prawej u góry, cienie w lewo).
  function craneShadow(D) {
    const sh = 'rgba(40,28,12,.15)';
    return D.Q([[4.9, -0.12, 0], [5.02, -0.12, 0], [4.52, 0.4, 0], [4.42, 0.4, 0]], sh)
      + D.Q([[4.9, 0.56, 0], [5.02, 0.56, 0], [4.56, 1.02, 0], [4.46, 1.02, 0]], sh)
      + D.Q([[4.72, 0.0, 0], [4.94, 0.0, 0], [4.8, 0.62, 0], [4.58, 0.62, 0]], 'rgba(40,28,12,.11)');
  }

  // Paliki mierniczego i sznury (kopia Antyku).
  function stakeRope(K, a, b, h = 8, sag = 2.6) {
    const pa = K.I(a[0], a[1], h);
    const pb = K.I(b[0], b[1], h);
    const len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
    const dip = sag * Math.min(1.6, len / 60);
    const c = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 + 2 * dip];
    const n1 = K.n1;
    const d = (dx, dy) => `M${n1(pa[0] + dx)},${n1(pa[1] + dy)} Q${n1(c[0] + dx)},${n1(c[1] + dy)} ${n1(pb[0] + dx)},${n1(pb[1] + dy)}`;
    return `<path d="${d(-0.8 * h, h)}" fill="none" stroke="rgba(40,28,12,.2)" stroke-width="1"/>`
      + `<path d="${d(0, 0.5)}" fill="none" stroke="rgba(60,42,20,.45)" stroke-width="1.3"/><path d="${d(0, 0)}" fill="none" stroke="#e3d4ae" stroke-width=".8"/>`;
  }
  function stake(K, x, y, h = 12) {
    const [bx, by] = K.I(x, y, 0);
    const n1 = K.n1;
    return `<ellipse cx="${n1(bx - 1.5)}" cy="${n1(by + 0.5)}" rx="4" ry="1.5" fill="rgba(35,24,10,.25)"/>`
      + `<path d="M${n1(bx - 1.4)},${n1(by)} V${n1(by - h)} L${n1(bx)},${n1(by - h - 1.6)} L${n1(bx + 1.4)},${n1(by - h)} V${n1(by)} Z" fill="#7a5532"/>`
      + `<path d="M${n1(bx)},${n1(by + 0.6)} V${n1(by - h - 1.6)} L${n1(bx + 1.4)},${n1(by - h)} V${n1(by)} Z" fill="#9c7448"/>`
      + `<path d="M${n1(bx - 1.4)},${n1(by - h + 3.5)} V${n1(by - h)} L${n1(bx)},${n1(by - h - 1.6)} L${n1(bx + 1.4)},${n1(by - h)} V${n1(by - h + 3.5)} Z" fill="#ece3cd"/>`;
  }
  function survey(K, x, y, w, d, part, h = 8) {
    const c = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
    if (part === 'back') return stake(K, ...c[0], h + 4) + stakeRope(K, c[0], c[1], h) + stakeRope(K, c[0], c[3], h) + stake(K, ...c[1], h + 4) + stake(K, ...c[3], h + 4);
    return stakeRope(K, c[1], c[2], h) + stakeRope(K, c[3], c[2], h) + stake(K, ...c[2], h + 4);
  }

  // Hałda urobku (kopia Antyku).
  function heap(D, x, y, k = 1, c = '#8e6e48', seed = 1) {
    const [cx, cy] = D.I(x, y);
    const n1 = D.n1;
    const w = 15 * k;
    const h = 9 * k;
    const P = (dx, dy) => `${n1(cx + dx)},${n1(cy + dy)}`;
    let s = `<ellipse cx="${n1(cx - 3 * k)}" cy="${n1(cy + 1)}" rx="${n1(w * 1.12)}" ry="${n1(w * 0.36)}" fill="rgba(35,24,10,.22)"/>`
      + `<path d="M${P(-w, 1)} Q${P(-w * 0.78, -h * 0.72)} ${P(-w * 0.12, -h)} Q${P(w * 0.55, -h * 1.04)} ${P(w, 1)} Q${P(0, w * 0.44)} ${P(-w, 1)} Z" fill="${shadeHex(c, -0.2)}"/>`
      + `<path d="M${P(-w * 0.12, -h)} Q${P(w * 0.55, -h * 1.04)} ${P(w, 1)} Q${P(w * 0.5, w * 0.32)} ${P(w * 0.05, w * 0.3)} Q${P(w * 0.22, -h * 0.25)} ${P(-w * 0.12, -h)} Z" fill="${shadeHex(c, 0.12)}"/>`
      + `<path d="M${P(-w * 0.12, -h)} Q${P(w * 0.18, -h * 1.06)} ${P(w * 0.42, -h * 0.82)}" fill="none" stroke="${shadeHex(c, 0.3)}" stroke-width=".9"/>`;
    for (let i = 0; i < 4; i++) {
      const u = (hash(seed, i) - 0.5) * 1.5 * w;
      const v = hash(i, seed) * h * 0.3;
      const r = 0.8 + hash(seed + i, 3) * 0.9;
      s += `<ellipse cx="${n1(cx + u)}" cy="${n1(cy + v - Math.max(0, h * 0.7 - Math.abs(u) * 0.6))}" rx="${n1(r * 1.3)}" ry="${n1(r)}" fill="${i % 2 ? shadeHex(c, -0.28) : '#c9c0ad'}"/>`;
    }
    return s;
  }

  // Rozkopana ziemia placu (kopia Antyku): odpryski marmuru zamiast piaskowca.
  function groundPlate(D) {
    const { L, n1 } = D;
    const path = (a) => `M${L(a).map(([x, y]) => `${n1(x)},${n1(y)}`).join(' L')} Z`;
    const rim = [[-0.1, -0.08], [1.5, -0.13], [3.0, -0.08], [4.3, -0.13], [5.14, -0.13], [5.3, 0.45], [5.24, 1.6], [5.32, 2.8], [5.27, 4.0], [5.28, 4.6], [5.02, 5.1], [4.6, 5.3], [4.0, 5.27], [2.8, 5.32], [1.6, 5.24], [0.45, 5.3], [-0.13, 5.14], [-0.13, 4.3], [-0.08, 3.0], [-0.13, 1.5]];
    const inset = rim.map(([x, y]) => [2.6 + (x - 2.6) * 0.965, 2.6 + (y - 2.6) * 0.965]);
    let s = `<path d="${path(rim)}" fill="#9b7f58" opacity=".35"/><path d="${path(inset)}" fill="url(#at-st-earth)" opacity=".8"/>`;
    for (const [x, y, r] of [[4.55, 2.0, 0.42], [2.0, 4.6, 0.4], [4.75, 4.2, 0.3], [4.6, 0.95, 0.3]]) {
      const [sx, sy] = D.I(x, y);
      s += `<ellipse cx="${n1(sx)}" cy="${n1(sy)}" rx="${n1(r * 64 * 0.62)}" ry="${n1(r * 32 * 0.62)}" fill="rgba(70,48,26,.16)"/>`;
    }
    s += `<path d="${path([[4.1, 0.55], [4.7, 0.62], [4.95, 3.9], [4.95, 4.95], [3.9, 4.95], [0.62, 4.7], [0.55, 4.1], [3.9, 4.25], [4.25, 3.9]])}" fill="#bba27a" opacity=".3"/>`;
    for (const off of [-0.07, 0.07]) {
      const a = D.I(4.62 + off, 0.75);
      const b = D.I(4.7 + off, 2.4);
      const c = D.I(4.6 + off, 3.7);
      s += `<path d="M${n1(a[0])},${n1(a[1])} Q${n1(b[0])},${n1(b[1])} ${n1(c[0])},${n1(c[1])}" fill="none" stroke="rgba(70,48,24,.22)" stroke-width="1.1"/>`;
    }
    for (const [x, y, c] of [[4.4, 3.2, '#efe9dd'], [5.1, 2.6, '#e2dccf'], [3.0, 4.9, '#efe9dd'], [1.7, 4.4, '#e2dccf'], [5.15, 4.75, '#d8d1c2'], [4.6, 1.0, '#efe9dd'], [4.25, 0.95, '#e2dccf'], [0.9, 4.45, '#efe9dd'], [3.6, 4.5, '#d8d1c2'], [4.4, 2.3, '#efe9dd']]) {
      const [sx, sy] = D.I(x, y);
      s += `<path d="M${n1(sx - 2.4)},${n1(sy)} l2,-1.2 l2.6,.6 l-1,1.3 z" fill="${c}"/>`;
    }
    return s;
  }

  // Wykop pod fundament wokół obrysu budowli (na początku budowy).
  function trench(K, x, y, w, d) {
    const e = 0.16;
    const o = [[x - e, y - e, 0], [x + w + e, y - e, 0], [x + w + e, y + d + e, 0], [x - e, y + d + e, 0]];
    const i = [[x + 0.02, y + 0.02, 0], [x + w - 0.02, y + 0.02, 0], [x + w - 0.02, y + d - 0.02, 0], [x + 0.02, y + d - 0.02, 0]];
    return K.Q(o, '#6a4f33', ' opacity=".55"') + K.Q(i, '#97795a', ' opacity=".9"')
      + K.S2([x + w + e, y - e, 0], [x + w + e, y + d + e, 0], 'rgba(222,200,160,.5)', 1) + K.S2([x - e, y + d + e, 0], [x + w + e, y + d + e, 0], 'rgba(222,200,160,.4)', 1);
  }

  // Cios z guzami (ankones): na widocznych licach po dwa występy, wokół których zakładano linę przy podnoszeniu
  // (zbijano je dopiero po ułożeniu muru).
  function ancBlock(D, x, y, w, d, h, c, z = 0) {
    const g = shadeHex(c, -0.03);
    return D.boxM(x, y, w, d, h, c, z, 'stone')
      + D.box(x + w * 0.24 - 0.03, y + d, 0.06, 0.035, h * 0.34, g, z + h * 0.24) + D.box(x + w * 0.76 - 0.03, y + d, 0.06, 0.035, h * 0.34, g, z + h * 0.24)
      + D.box(x + w, y + d * 0.5 - 0.03, 0.035, 0.06, h * 0.34, g, z + h * 0.24);
  }

  // Ciosy przy żurawiu: blok za punktem podnoszenia (back) i kilka przed nim (front), z guzami. Cios przy stopie
  // przedniej nogi zasłania jej stopę, więc przy pracy (noga żywa, zob. greekCrane) też jest żywy i rysuje się po niej.
  function stonePile(D, part, busy = false) {
    if (part === 'back') return D.A.shadow(D.I(4.35, 0.0), 10, 3.5) + ancBlock(D, 4.15, -0.13, 0.32, 0.2, 9, '#c9b287');
    const foot = ancBlock(D, 5.0, 0.72, 0.26, 0.24, 8, '#d1bd95');
    return D.A.shadow(D.I(4.35, 0.62), 14, 5)
      + ancBlock(D, 4.12, 0.42, 0.3, 0.26, 10, '#d6c39c') + D.boxM(4.14, 0.44, 0.24, 0.22, 8, '#cdb78e', 10, 'stone')
      + ancBlock(D, 4.5, 0.66, 0.3, 0.22, 9, '#e3dccd') + (busy ? `<g class="sparks">${foot}</g>` : foot);
  }

  // Stół architekta (niski, do 16 px): bielona deska z rzutem świątyni węglem i ochrą, cyrkiel, liniał
  // i model kapitelu jońskiego (paradeigma) — wzór dla kamieniarzy.
  function planTable(D) {
    const { box, Q, S2, I, n1 } = D;
    const x = 4.44;
    const y = 4.55;
    const w = 0.64;
    const d = 0.4;
    const zt = 11;
    const WD = '#6b4421';
    let s = D.A.shadow(I(x + w / 2, y + d / 2), 22, 8);
    for (const lx of [x + 0.09, x + w - 0.09]) s += S2([lx, y + 0.04, 0], [lx, y + d - 0.04, zt], WD, 1.6) + S2([lx, y + d - 0.04, 0], [lx, y + 0.04, zt], WD, 1.6);
    s += box(x, y, w, d, 2, '#8b5a2b', zt - 2);
    const z = zt + 0.4;
    s += Q([[x + 0.05, y + 0.05, z], [x + w - 0.05, y + 0.05, z], [x + w - 0.05, y + d - 0.05, z], [x + 0.05, y + d - 0.05, z]], '#ebe4d3', ' stroke="#b8ad94" stroke-width=".5"');
    // rzut: obrys stylobatu, cella, rząd kolumn frontu (kropki), oś czerwoną ochrą
    const ink = ' stroke="#4a4038" stroke-width=".5" fill="none"';
    s += Q([[x + 0.1, y + 0.1, z], [x + 0.42, y + 0.1, z], [x + 0.42, y + 0.3, z], [x + 0.1, y + 0.3, z]], 'none', ink);
    s += Q([[x + 0.14, y + 0.13, z], [x + 0.36, y + 0.13, z], [x + 0.36, y + 0.27, z], [x + 0.14, y + 0.27, z]], 'none', ink);
    for (let k = 0; k < 6; k++) {
      const [cx, cy] = I(x + 0.39, y + 0.12 + k * 0.034, z);
      s += `<circle cx="${n1(cx)}" cy="${n1(cy)}" r=".55" fill="#4a4038"/>`;
    }
    s += S2([x + 0.08, y + 0.2, z], [x + 0.45, y + 0.2, z], RED, 0.4);
    // cyrkiel i liniał
    s += S2([x + 0.48, y + 0.28, z + 0.6], [x + 0.54, y + 0.16, z + 0.6], '#5b5d63', 0.7) + S2([x + 0.48, y + 0.28, z + 0.6], [x + 0.43, y + 0.17, z + 0.6], '#5b5d63', 0.7);
    s += S2([x + 0.12, y + 0.34, z + 0.5], [x + 0.4, y + 0.34, z + 0.5], '#a8763f', 1.4);
    // model kapitelu jońskiego na rogu stołu: blok z dwiema wolutami na licu
    s += D.boxM(x + 0.46, y + 0.04, 0.13, 0.09, 3.4, '#ece6d8', z, 'marble');
    const v1 = I(x + 0.49, y + 0.13, z + 1.9);
    const v2 = I(x + 0.56, y + 0.13, z + 1.9);
    s += `<circle cx="${n1(v1[0])}" cy="${n1(v1[1])}" r="1" fill="#e6dfd2" stroke="#8f8573" stroke-width=".35"/><circle cx="${n1(v2[0])}" cy="${n1(v2[1])}" r="1" fill="#e6dfd2" stroke="#8f8573" stroke-width=".35"/>`;
    return s;
  }

  // Skład ciosów z guzami na prawym boku placu.
  function blockStack(D, x, y) {
    // malowane ciosy z guzem (AT_IMG pr-blocks, arkusz rekwizytów w rzucie mapy); wektor to zapas
    const im = window.AT_IMG?.['pr-blocks'];
    if (im) {
      const [cx] = D.I(x + 0.31, y + 0.26);
      const [, by] = D.I(x + 0.62, y + 0.52);
      const W = 34;
      const H = (W * im[1]) / im[0];
      return D.A.shadow(D.I(x + 0.3, y + 0.24), 20, 7)
        + `<image href="${im[2]}" x="${f1(cx - W / 2)}" y="${f1(by + 2 - H)}" width="${W}" height="${f1(H)}" preserveAspectRatio="none"/>`;
    }
    const c = ['#d6c39c', '#e2dbcc', '#c9b287', '#e8e2d4'];
    return D.A.shadow(D.I(x + 0.3, y + 0.24), 20, 7)
      + ancBlock(D, x, y, 0.3, 0.24, 8, c[0]) + ancBlock(D, x + 0.32, y, 0.3, 0.24, 8, c[1])
      + ancBlock(D, x, y + 0.26, 0.3, 0.26, 9, c[2]) + ancBlock(D, x + 0.32, y + 0.26, 0.3, 0.26, 9, c[3])
      + D.boxM(x + 0.06, y + 0.28, 0.28, 0.22, 8, c[1], 9, 'stone') + ancBlock(D, x + 0.36, y + 0.3, 0.24, 0.2, 7, c[0], 9);
  }

  // Sągi belek i desek na podkładach (kopia Antyku).
  function timberStack(D, x, y) {
    const { box, S2 } = D;
    let s = D.A.shadow(D.I(x + 0.45, y + 0.25), 26, 8);
    // malowany sąg belek na podkładach (AT_IMG pr-timber, arkusz rekwizytów w rzucie mapy); wektor to zapas
    const im = window.AT_IMG?.['pr-timber'];
    if (im) {
      const [cx] = D.I(x + 0.45, y + 0.25);
      const [, by] = D.I(x + 0.9, y + 0.5);
      const W = 40;
      const H = (W * im[1]) / im[0];
      return s + `<image href="${im[2]}" x="${f1(cx - W / 2)}" y="${f1(by + 3 - H)}" width="${W}" height="${f1(H)}" preserveAspectRatio="none"/>`;
    }
    s += box(x + 0.1, y, 0.08, 0.5, 3, '#5f3c1d') + box(x + 0.72, y, 0.08, 0.5, 3, '#5f3c1d');
    for (let i = 0; i < 4; i++) s += box(x, y + 0.02 + i * 0.12, 0.9, 0.1, 5, i % 2 ? '#a77845' : '#b58650', 3);
    for (let i = 0; i < 3; i++) s += box(x + 0.05, y + 0.08 + i * 0.12, 0.85, 0.1, 5, i % 2 ? '#b58650' : '#9e703f', 8);
    for (let i = 0; i < 3; i++) s += S2([x + 0.9, y + 0.07 + i * 0.12, 5], [x + 0.9, y + 0.07 + i * 0.12, 6], '#e2c08a', 2.2);
    return s;
  }

  // Narzędzia kamieniarza: skrzynka z drewnianym pobijakiem i dłutami (płaskie i zębate), piła oparta o skrzynkę,
  // węgielnica, pion na sznurku, pręt mierniczy z nacięciami na ziemi i dzban z wodą.
  function tools(D, x, y) {
    const n1 = D.n1;
    const [sx, sy] = D.I(x, y);
    const X = (v) => n1(sx + v);
    const Y = (v) => n1(sy + v);
    const [ax, ay] = D.G(x + 0.3, y - 0.12);
    let s = D.A.shadow([sx, sy], 9, 3.2);
    // pręt mierniczy na ziemi
    const r0 = D.I(x - 0.42, y + 0.2);
    const r1 = D.I(x + 0.1, y + 0.2);
    s += `<line x1="${n1(r0[0])}" y1="${n1(r0[1])}" x2="${n1(r1[0])}" y2="${n1(r1[1])}" stroke="#8b5a2b" stroke-width="1.6" stroke-linecap="round"/>`;
    for (let k = 1; k < 6; k++) { const q = D.I(x - 0.42 + k * 0.087, y + 0.2); s += `<circle cx="${n1(q[0])}" cy="${n1(q[1] - 0.2)}" r=".45" fill="#e2c08a"/>`; }
    // piła oparta o skrzynkę (z lewej)
    s += `<path d="M${X(-8.6)},${Y(0.4)} L${X(-4.6)},${Y(-11)} L${X(-3.4)},${Y(-10.6)} L${X(-7.2)},${Y(0.8)} Z" fill="#7d7f86" stroke="#45464e" stroke-width=".4"/><path d="M${X(-8.6)},${Y(0.4)} l.6,-1.6 l-.9,-.2 l.6,-1.6 l-.9,-.2 l.6,-1.6 l-.9,-.2 l.6,-1.6 l-.9,-.2 l.6,-1.6" fill="none" stroke="#45464e" stroke-width=".4"/><rect x="${X(-5.4)}" y="${Y(-13.6)}" width="2.6" height="3.4" rx=".6" fill="#8b5a2b"/>`;
    // skrzynka
    s += `<path d="M${X(-6)},${Y(-8)} L${X(6)},${Y(-8)} L${X(5.4)},${Y(0)} L${X(-5.4)},${Y(0)} Z" fill="#8b5a2b" stroke="#5a3a1c" stroke-width=".7"/><path d="M${X(-5.8)},${Y(-5.2)} H${X(5.8)}" stroke="#6b4421" stroke-width=".6"/><path d="M${X(-6)},${Y(-8)} H${X(6)}" stroke="#b98a55" stroke-width=".7"/>`;
    // pobijak (drewniany młot o walcowatej głowie), dłuta i dłuto zębate
    s += `<line x1="${X(-1.6)}" y1="${Y(-8)}" x2="${X(-3.6)}" y2="${Y(-15.4)}" stroke="#6b4a2a" stroke-width="1.3"/><g transform="rotate(-16 ${X(-3.9)} ${Y(-16.6)})"><rect x="${X(-6.6)}" y="${Y(-18.4)}" width="5.6" height="3.6" rx="1.6" fill="#a8763f" stroke="#5a3a1c" stroke-width=".5"/></g>`;
    s += `<line x1="${X(1.4)}" y1="${Y(-8)}" x2="${X(2.6)}" y2="${Y(-14)}" stroke="#5b5d63" stroke-width="1"/><line x1="${X(3.2)}" y1="${Y(-8)}" x2="${X(4.6)}" y2="${Y(-13)}" stroke="#5b5d63" stroke-width="1.1"/><path d="M${X(4.1)},${Y(-13.2)} l1.2,.3 l-.2,.6 l-.3,-.3 l-.2,.5 l-.3,-.3 l-.2,.5 Z" fill="#45464e"/>`;
    // węgielnica oparta z prawej
    s += `<path d="M${X(6.4)},${Y(0.6)} L${X(7.6)},${Y(-9.4)} L${X(11.4)},${Y(-8.6)}" fill="none" stroke="#6b4421" stroke-width="1.2" stroke-linejoin="miter"/>`;
    // pion: ciężarek z brązu na sznurku przewieszonym przez skrzynkę
    s += `<path d="M${X(5.2)},${Y(-7.8)} Q${X(6.8)},${Y(-6)} ${X(6.6)},${Y(-2.8)}" fill="none" stroke="#cdbb92" stroke-width=".5"/><path d="M${X(6.6)},${Y(-2.9)} l1,1.2 l-1,1.8 l-1,-1.8 Z" fill="#b5873a" stroke="#6e4c1c" stroke-width=".35"/>`;
    return s + D.A.amphora(ax, ay, 0.8, '#a65a2c');
  }

  // Zamiast koryta z zaprawą: skrzynka z żelaznymi klamrami w kształcie podwójnego T, sztabka ołowiu i tygielek
  // z ołowiem na małym ogniu (fl) między trzema kamieniami, obok czerpak. Lewy narożnik placu, nisko.
  function leadAndClamps(D) {
    const { box, Q, S2, I, n1 } = D;
    let s = D.A.shadow(I(0.5, 4.8), 22, 7);
    s += box(0.14, 4.48, 0.5, 0.3, 6, '#7d5530');
    s += Q([[0.17, 4.51, 6.1], [0.61, 4.51, 6.1], [0.61, 4.75, 6.1], [0.17, 4.75, 6.1]], '#4a3018');
    const clamp2 = (cx, cy, z, c = '#4a4c52') => S2([cx - 0.07, cy, z], [cx + 0.07, cy, z], c, 1.3) + S2([cx - 0.07, cy - 0.03, z], [cx - 0.07, cy + 0.03, z], c, 1.3) + S2([cx + 0.07, cy - 0.03, z], [cx + 0.07, cy + 0.03, z], c, 1.3);
    s += clamp2(0.28, 4.57, 6.4) + clamp2(0.46, 4.6, 6.6, '#5b5d63') + clamp2(0.32, 4.68, 6.5, '#5b5d63') + clamp2(0.5, 4.7, 6.3);
    s += clamp2(0.76, 4.62, 0.4) + clamp2(0.24, 4.94, 0.4, '#5b5d63');
    // sztabka ołowiu
    s += box(0.4, 5.0, 0.16, 0.07, 2.2, '#8f949a');
    // trzy kamienie, tygielek z ołowiem, płomyki przed nim (na wierzchu), czerpak
    const c = I(0.74, 4.98, 0);
    const [cx, cy] = [c[0], c[1]];
    for (const [dx, dy] of [[-4.6, -0.6], [4.4, -0.8], [0.2, 2.2]]) s += `<ellipse cx="${n1(cx + dx)}" cy="${n1(cy + dy)}" rx="2.6" ry="1.7" fill="#8f8a80" stroke="#5f5a50" stroke-width=".4"/>`;
    s += `<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="3.6" ry="1.5" fill="#3a2a1a"/>`;
    s += `<path d="M${n1(cx - 3.6)},${n1(cy - 7.4)} Q${n1(cx - 3.8)},${n1(cy - 2.6)} ${n1(cx)},${n1(cy - 2.2)} Q${n1(cx + 3.8)},${n1(cy - 2.6)} ${n1(cx + 3.6)},${n1(cy - 7.4)} Z" fill="#8c5a3c" stroke="#4a2c18" stroke-width=".5"/>`;
    s += `<ellipse cx="${n1(cx)}" cy="${n1(cy - 7.4)}" rx="3.6" ry="1.3" fill="#5a3a24"/><ellipse cx="${n1(cx)}" cy="${n1(cy - 7.3)}" rx="2.9" ry=".95" fill="#a9aeb4"/><ellipse cx="${n1(cx + 0.8)}" cy="${n1(cy - 7.5)}" rx="1.1" ry=".35" fill="#eef1f2"/>`;
    s += `<line x1="${n1(cx + 2.4)}" y1="${n1(cy - 7.6)}" x2="${n1(cx + 8.4)}" y2="${n1(cy - 11.4)}" stroke="#45464e" stroke-width=".9" stroke-linecap="round"/>`;
    s += D.A.fire([cx - 0.4, cy + 0.6], 0.34);
    return s;
  }

  S.decor = (x0, y0, p, color, busy, A, opts) => {
    A = A || window.Art;
    const K = kit(A, x0, y0, p);
    const mode = opts && opts.crane !== undefined ? opts.crane : 'right';
    const D = mode === 'left' ? flipKit(K) : K;
    // obrys budowli (wykop, paliki) — z rodzaju budowli; dekoracja w lustrze nie odwraca budowli, więc tu kit K
    const st = opts && opts.type ? S[opts.type] : null;
    const [fx, fy, fw, fd] = (st && st.foot) || [0, 0, 4, 4];
    const early = p < 0.3;
    const sx0 = Math.max(-0.12, fx - 0.22);
    const sy0 = Math.max(-0.12, fy - 0.22);
    const sw = Math.min(4.42, fx + fw + 0.22) - sx0;
    const sd = Math.min(4.42, fy + fd + 0.22) - sy0;
    const back = DEFS + groundPlate(D) + (early ? trench(K, fx, fy, fw, fd) + survey(K, sx0, sy0, sw, sd, 'back') : '') + (mode ? craneShadow(D) : '');
    // kurz: miękkie kłęby z gradientu radialnego (CSS @keyframes dust); wypełnienie i opóźnienia w style
    const dust = (x, y, k = 1) => {
      const [sx, sy] = D.I(x, y);
      let c = '';
      for (const [dx, dy, r, t] of [[-3, 0, 6, 0], [3.5, -1.2, 6.8, 0.6], [0, 1.4, 5.4, 1.2], [-5, -2.2, 6.2, 1.8]]) {
        c += `<circle cx="${dx}" cy="${dy}" r="${D.n1(r * k)}" style="fill:url(#at-st-dust);animation-delay:${t}s"/>`;
      }
      return `<g transform="translate(${D.n1(sx)},${D.n1(sy)})"><g class="dust">${c}</g></g>`;
    };
    // semejon drużyny za stołem architekta: płat wisi nad deską, nie na niej
    const [gx, gy] = D.G(4.45, 4.45);
    const std = A.shadow(D.I(4.45, 4.45), 6, 2.5) + D.box(4.38, 4.38, 0.14, 0.14, 4, '#a9a395') + A.standard(gx, gy, 3, color, 48);
    // od tyłu do przodu: ciosy za żurawiem, żuraw, ciosy przed nim, klamry i ołów, sągi, skład ciosów, narzędzia,
    // semejon, stół (na początku budowy przednie sznury mierniczego, hałdy urobku z wykopu po bokach placu)
    const front = (early ? survey(K, sx0, sy0, sw, sd, 'front') : '')
      + stonePile(D, 'back') + (mode ? greekCrane(D, p, busy) : '') + stonePile(D, 'front', busy && !!mode)
      + heap(D, 5.06, 2.05, early ? 1.45 : 1.05, '#9a7a50', 3) + leadAndClamps(D) + heap(D, 2.02, 5.06, early ? 1.3 : 0.95, '#94744a', 7)
      + timberStack(D, 2.95, 4.8) + blockStack(D, 4.7, 3.14) + tools(D, 4.55, 3.86) + std + planTable(D)
      + (busy ? dust(4.6, 1.08) + dust(1.05, 4.62, 0.9) : '');
    return { back, front };
  };
})();
