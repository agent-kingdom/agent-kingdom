'use strict';
// Ateny: słowa, imiona, kolory drużyn i drobne rysunki interfejsu (ikony statystyk, moneta drużyny w panelu „Budowy”,
// wstęga budowy — tainia z frędzlami, kolor napisu na wstędze). Słowa dosłownie według biblii stylu
// (.ai/ateny/BIBLIA.md §8.1–§8.4). Czego tu nie ma, to zostaje z Antyku (base: 'antyk'). Postać rejestruje art.js,
// wygląd planszy i przyrodę look.js; własnych klas animacji ten styl nie ma.
(() => {
  // Rozjaśnienie (amt > 0) albo przyciemnienie (amt < 0) koloru #rrggbb — jak Art.shade rdzenia (zapas, gdyby go nie było).
  const shade = (hex, amt) => {
    const A = window.Art;
    if (A && typeof A.shade === 'function') return A.shade(hex, amt);
    const v = parseInt(String(hex).slice(1), 16);
    const t = amt < 0 ? 0 : 255;
    const m = (c) => Math.round((t - c) * Math.abs(amt) + c);
    return `#${((1 << 24) | (m((v >> 16) & 255) << 16) | (m((v >> 8) & 255) << 8) | m(v & 255)).toString(16).slice(1)}`;
  };
  const hex6 = (c) => /^#[0-9a-f]{6}$/i.test(String(c));
  // Względna jasność koloru #rrggbb (WCAG 2) i kontrast dwóch kolorów.
  const relLum = (hex) => {
    const v = parseInt(String(hex).slice(1), 16);
    const ch = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * ch(v >> 16) + 0.7152 * ch((v >> 8) & 255) + 0.0722 * ch(v & 255);
  };
  const contrast = (a, b) => {
    const [x, y] = [relLum(a), relLum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const f2 = (v) => String(Math.round(v * 100) / 100);

  // ---------- sowa (zapas) ----------
  // Sowa z tetradrachmy (§8.6): tułów z profilu w prawo, głowa en face, bez uszu, gałązka oliwna z lewej u góry.
  // Rysunek daje A.atOwl z monument.js; ta kopia działa, póki go nie ma (albo gdy zawiedzie). Pole −10…10.
  const owlCopy = (ink, cut, { sprig = false } = {}) => `<path d="M-1.9,-2.2 C-3.9,-1.2 -4.6,1.6 -4.0,3.9 L-6.4,6.9 L-2.7,6.1 C-1.4,6.9 0.9,7.1 2.3,6.3 C3.9,5.3 4.5,2.7 3.9,0.4 C3.5,-1.2 2.7,-2.2 1.7,-2.6 Z" fill="${ink}"/>`
    + `<path d="M-2.1,-4.3 C-2.1,-6.5 -0.6,-7.4 1.0,-7.4 C2.6,-7.4 4.1,-6.5 4.1,-4.3 C4.1,-2.6 2.8,-1.4 1.0,-1.4 C-0.8,-1.4 -2.1,-2.6 -2.1,-4.3 Z" fill="${ink}"/>`
    + `<circle cx="-.25" cy="-4.5" r="1.2" fill="${cut}"/><circle cx="2.25" cy="-4.5" r="1.2" fill="${cut}"/>`
    + `<circle cx="-.1" cy="-4.5" r=".5" fill="${ink}"/><circle cx="2.4" cy="-4.5" r=".5" fill="${ink}"/>`
    + `<path d="M.55,-3.3 L1.45,-3.3 L1.0,-2.3 Z" fill="${cut}"/>`
    + `<path d="M-2.9,-.2 C-2.5,2.0 -1.9,3.9 -.6,5.4" fill="none" stroke="${cut}" stroke-width=".65" stroke-linecap="round"/>`
    + `<path d="M.9,.3 q.7,.6 1.4,0 M.6,2.0 q.7,.6 1.4,0 M1.3,3.7 q.6,.5 1.2,0" fill="none" stroke="${cut}" stroke-width=".45" stroke-linecap="round" opacity=".8"/>`
    + `<path d="M.4,6.7 V7.9 M1.9,6.5 V7.7" stroke="${ink}" stroke-width=".8" stroke-linecap="round"/>`
    + (sprig ? `<path d="M-7.6,-1.2 L-4.9,-6.6" stroke="${ink}" stroke-width=".5"/><path d="M-6.9,-2.6 c-1.4,-.4 -2,-1.4 -1.9,-2.2 c1,.1 1.8,.9 1.9,2.2 Z M-5.9,-4.5 c1.3,-.6 2.3,-.4 2.6,.2 c-.8,.6 -1.9,.6 -2.6,-.2 Z M-5.5,-5.4 c-1.2,-.7 -1.6,-1.7 -1.4,-2.4 c1,.3 1.5,1.2 1.4,2.4 Z" fill="${ink}"/>` : '');
  // Tusz sowy na tle drużyny: sepia na jasnym, kremowy na ciemnym (wzór lum z antyk/structures.js, jak A.atInk).
  const inkCopy = (c) => {
    if (!hex6(c)) return '#f3e5c4';
    const v = parseInt(String(c).slice(1), 16);
    return (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255 > 0.62 ? '#4a2c14' : '#f3e5c4';
  };
  // Sowa i tusz z monument.js w chwili wywołania (plik wczytuje się przed theme.js, ale może jeszcze nie mieć sowy).
  const owlOf = (ink, cut, o) => {
    const A = window.Art || {};
    if (typeof A.atOwl === 'function') {
      try {
        const s = A.atOwl(ink, cut, o);
        if (typeof s === 'string' && s) return s;
      } catch (e) { /* zapas niżej */ }
    }
    return owlCopy(ink, cut, o);
  };
  const inkOf = (c) => {
    const A = window.Art || {};
    if (typeof A.atInk === 'function') {
      try {
        const s = A.atInk(c);
        if (typeof s === 'string' && s) return s;
      } catch (e) { /* zapas niżej */ }
    }
    return inkCopy(c);
  };

  // ---------- ikony statystyk (32×32, bez liter) ----------
  const icon = (inner) => `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`;
  // Spirala woluty od styku z kanałem (u góry) do oczka; s = 1 zwija się w lewo (lewa woluta), −1 w prawo.
  const spiral = (cx, cy, r0, r1, turns, s) => {
    const n = Math.round(turns * 30);
    let d = '';
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = -Math.PI / 2 - s * t * turns * 2 * Math.PI;
      const r = r0 + (r1 - r0) * t;
      d += `${i ? 'L' : 'M'}${f2(cx + r * Math.cos(a))},${f2(cy + r * Math.sin(a))}`;
    }
    return d;
  };
  // Liść oliwny: wąska soczewka od nasady (bx, by) pod kątem a (stopnie), długość l, szerokość w.
  const leaf = (bx, by, a, l, w, fill) => {
    const r = (a * Math.PI) / 180;
    const [dx, dy, nx, ny] = [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r)];
    const p = (t, s) => `${f2(bx + dx * l * t + nx * w * s)},${f2(by + dy * l * t + ny * w * s)}`;
    return `<path d="M${p(0, 0)} C${p(0.3, 0.55)} ${p(0.72, 0.5)} ${p(1, 0)} C${p(0.72, -0.5)} ${p(0.3, -0.55)} ${p(0, 0)} Z" fill="${fill}"/>`;
  };
  // Owinięcie wełną w poprzek gałązki: krótki łuk prostopadły do pędu w punkcie (x, y).
  const wrap = (x, y) => `M${f2(x - 2.1)},${f2(y - 1.5)} C${f2(x - 0.6)},${f2(y + 0.2)} ${f2(x + 0.7)},${f2(y + 1.3)} ${f2(x + 2.2)},${f2(y + 1.9)}`;
  const WRAPS = [[8.4, 24.9], [10.1, 23.0], [11.8, 21.1], [13.5, 19.2]].map(([x, y]) => wrap(x, y)).join(' ');
  const FILLETS = 'M9.3 24.3 C8.6 26.2 9.8 27.6 9 29.8 M12.7 20.6 C13.2 23 12.2 25 13 27.4';
  const OUT = '#6e5a3c'; // obrys marmuru
  const vol = (cx, s) => `<circle cx="${cx}" cy="13.2" r="4.6" fill="#ece6d8" stroke="${OUT}" stroke-width="1"/>`
    + `<path d="${spiral(cx, 13.2, 3.7, 1.45, 2.1, s)}" fill="none" stroke="${OUT}" stroke-width=".8" stroke-linecap="round"/>`
    + `<circle cx="${cx}" cy="13.2" r="1.25" fill="#d9b25d" stroke="#7a5420" stroke-width=".45"/>`;
  const ICONS = {
    // Architekci: kapitel joński — abakus, kanał z dwiema wolutami (złocone oczka), echinus z jajownikiem, astragal
    // i początek żłobkowanego trzonu. Światło z prawej: lewa strona trzonu w cieniu.
    hero: icon(`<path d="M11.3 18 L10.9 30 H21.1 L20.7 18 Z" fill="#e6dfd1" stroke="${OUT}" stroke-width="1"/>`
      + '<path d="M11.8 18.6 L11.5 29.5 H14 L14 18.6 Z" fill="#cdc3b0"/>'
      + '<path d="M14 18.8 V29.4 M16.1 18.8 V29.4 M18.3 18.8 V29.4" stroke="#a99f8c" stroke-width=".85"/>'
      + `<rect x="10.4" y="16.3" width="11.2" height="2.2" rx="1.1" fill="#ece6d8" stroke="${OUT}" stroke-width=".8"/>`
      + `<path d="M9.6 11 H22.4 C22.4 15.4 19.6 16.9 16 16.9 C12.4 16.9 9.6 15.4 9.6 11 Z" fill="#ddd4c3" stroke="${OUT}" stroke-width="1"/>`
      + `<g fill="#f3eee4" stroke="${OUT}" stroke-width=".55"><ellipse cx="13.1" cy="13.4" rx="1.35" ry="1.85"/><ellipse cx="16" cy="13.7" rx="1.35" ry="1.95"/><ellipse cx="18.9" cy="13.4" rx="1.35" ry="1.85"/></g>`
      + `<path d="M14.55 12 V15.6 M17.45 12 V15.6" stroke="${OUT}" stroke-width=".6"/>`
      + `<path d="M7.4 8.6 H24.6 V11.6 H7.4 Z" fill="#e2dacb" stroke="${OUT}" stroke-width="1"/>`
      + vol(7.4, 1) + vol(24.6, -1)
      + `<rect x="4.6" y="4.9" width="22.8" height="3.7" rx=".7" fill="#f3eee4" stroke="${OUT}" stroke-width="1"/>`
      + '<path d="M5.4 7.6 H26.6" stroke="#cdc3b0" stroke-width=".8"/>'),
    // Przy pracy: drewniany pobijak rzeźbiarza skrzyżowany z żelaznym dłutem, przy ostrzu dwa białe odpryski marmuru.
    busy: icon('<g transform="translate(17.2 17.4) rotate(-135)"><rect x="-12.6" y="-2" width="1.9" height="4" rx=".8" fill="#80848c" stroke="#24252a" stroke-width=".75"/>'
      + '<path d="M-11,-1.5 L5.2,-1.25 L10.6,-2.5 L10.6,2.5 L5.2,1.25 L-11,1.5 Z" fill="#a3a7ae" stroke="#24252a" stroke-width=".85" stroke-linejoin="round"/>'
      + '<path d="M-10.6,-.5 L5.4,-.4 L10,-1.5" fill="none" stroke="#dde0e4" stroke-width=".7"/></g>'
      + '<g transform="translate(13.6 18.6) rotate(-45)"><rect x="-11.4" y="-1.35" width="18.4" height="2.7" rx="1.25" fill="#b07a45" stroke="#3f2a18" stroke-width=".8"/>'
      + '<path d="M-10.8,-.45 H6.4" stroke="#d6a368" stroke-width=".6"/>'
      + '<rect x="6.2" y="-5.6" width="6.6" height="11.2" rx="1.8" fill="#a4703e" stroke="#3f2a18" stroke-width=".9"/>'
      + '<path d="M7.4,-4.6 V4.6" stroke="#cf9a5e" stroke-width="1.1" stroke-linecap="round" opacity=".9"/>'
      + '<path d="M11.2,-4.4 V4.4" stroke="#7d5129" stroke-width=".8" opacity=".8"/>'
      + '<ellipse cx="9.5" cy="-5.2" rx="2.9" ry=".8" fill="#8a5a2e"/><ellipse cx="9.5" cy="5.2" rx="2.9" ry=".8" fill="#8a5a2e"/></g>'
      + '<path d="M5.2 8.6 L7.4 7.3 L8.2 9.4 L6.3 10.6 Z" fill="#f8f4ec" stroke="#a99f8c" stroke-width=".5" stroke-linejoin="round"/>'
      + '<path d="M9.4 4.4 L11.2 3.9 L11.3 5.6 L9.8 6 Z" fill="#f8f4ec" stroke="#a99f8c" stroke-width=".5" stroke-linejoin="round"/>'),
    // Czeka na decyzję: hiketeria — gałązka oliwna z pięcioma liśćmi (wierzch oliwkowy, spód srebrzysty), owinięta
    // w dolnej części białą wełną, z dwiema zwisającymi wstążkami wełny.
    waiting: icon('<path d="M5.2 28.6 C10 23.4 16.2 15.4 25.4 5.2" fill="none" stroke="#24180c" stroke-width="3.4" stroke-linecap="round"/>'
      + '<path d="M5.2 28.6 C10 23.4 16.2 15.4 25.4 5.2" fill="none" stroke="#a37a4c" stroke-width="1.9" stroke-linecap="round"/>'
      + '<g stroke="#26301a" stroke-width=".55">'
      + leaf(15.4, 16.4, -112, 8.2, 2.9, '#b7c09a') + leaf(17.6, 13.8, -12, 8.4, 3, '#7f8f5e')
      + leaf(20.2, 10.8, -104, 7.6, 2.8, '#7f8f5e') + leaf(22.4, 8.3, 4, 7.2, 2.7, '#b7c09a') + leaf(25, 5.6, -58, 5.8, 2.5, '#7f8f5e')
      + '</g>'
      + `<g fill="none" stroke-linecap="round"><path d="${FILLETS}" stroke="#8f8677" stroke-width="1.9"/><path d="${FILLETS}" stroke="#f3eee2" stroke-width="1.05"/>`
      + `<path d="${WRAPS}" stroke="#8f8677" stroke-width="2.5"/><path d="${WRAPS}" stroke="#f7f2e6" stroke-width="1.5"/></g>`
      + '<g fill="#f3eee2" stroke="#8f8677" stroke-width=".45"><ellipse cx="9" cy="30" rx=".95" ry="1.15"/><ellipse cx="13" cy="27.6" rx=".95" ry="1.15"/></g>'),
    // Drzemie: gliniana lampka oliwna (lychnos) z dziobkiem, uchem i płomykiem; światło z prawej u góry.
    idle: icon('<path d="M26.4 19.6 C24.2 16.4 25 12.6 26.6 8.6 C28.8 12.4 29.6 16.4 27.6 19.6 Z" fill="#e2672a"/>'
      + '<path d="M26.7 19.4 C25.6 17.2 26 14.8 26.9 12.6 C28.1 14.8 28.4 17.2 27.4 19.4 Z" fill="#f6b13a"/>'
      + '<path d="M5.8 21.2 C3 20.9 2.6 24.4 5.6 24.6" fill="none" stroke="#8c4527" stroke-width="1.7" stroke-linecap="round"/>'
      + '<path d="M5 22.8 C5 19.4 8.8 17.8 13 17.8 C16.8 17.8 19.6 18.6 21.4 19.9 L26.8 19.4 C28.5 19.3 29 21.3 27.8 22.3 L22.4 24.6 C20.4 26.6 16.6 27.5 13 27.5 C8.4 27.5 5 26 5 22.8 Z" fill="#b5653b" stroke="#5e2e18" stroke-width=".9" stroke-linejoin="round"/>'
      + '<path d="M6.4 21.6 C7.4 19.6 10 18.8 13 18.8 C16 18.8 18.4 19.4 20.2 20.4" fill="none" stroke="#d0855a" stroke-width="1.1" stroke-linecap="round"/>'
      + '<path d="M7 25.4 C9.6 26.6 16 26.8 20.6 25.2" fill="none" stroke="#8c4527" stroke-width="1.1" stroke-linecap="round"/>'
      + '<ellipse cx="12.6" cy="19.3" rx="3.3" ry=".95" fill="#4a2414"/>'
      + '<ellipse cx="26.9" cy="20.6" rx="1.05" ry=".55" fill="#3a1c0f"/>'
      + '<path d="M10.6 27.3 L11 28.8 H16.4 L16.8 27.3" fill="#9a4f2e" stroke="#5e2e18" stroke-width=".7"/>'),
    // Rzemieślnicy: pilos — sztywny stożek z filcu z opaską, prosty (nie zgięty jak czapka frygijska).
    helper: icon('<path d="M6.4 25.6 C7.4 17.4 11.4 8 15 4 C15.6 3.4 16.4 3.4 17 4 C20.6 8 24.6 17.4 25.6 25.6 C21.4 28.2 10.6 28.2 6.4 25.6 Z" fill="#8a6e4b" stroke="#2f2013" stroke-width=".9" stroke-linejoin="round"/>'
      + '<path d="M16.3 4.1 C19.4 7.9 22.9 15.8 23.9 24.6 C24.7 24.6 25.2 25 25.6 25.6 C24.6 17.4 20.6 8 17 4 Z" fill="#b59772"/>'
      + '<path d="M6.4 25.6 C7.4 17.4 11.4 8 15 4 C13 8.6 11 16.6 10.4 26.5 C8.6 26.3 7.4 26 6.4 25.6 Z" fill="#6c5538"/>'
      + '<path d="M7 21.8 C11.4 23.9 20.6 23.9 25 21.8 L25.7 25.3 C21.4 27.7 10.6 27.7 6.3 25.3 Z" fill="#5a4630" stroke="#2f2013" stroke-width=".8" stroke-linejoin="round"/>'
      + '<path d="M7.4 22.7 C11.6 24.6 20.4 24.6 24.6 22.7" fill="none" stroke="#a88a62" stroke-width=".7"/>'
      + '<path d="M13 10.8 C14.4 11.5 16.6 11.6 18.8 10.9 M11.2 16 C13.4 16.9 18.6 17 21.4 16" fill="none" stroke="#6f5739" stroke-width=".6" opacity=".7"/>'),
  };

  // ---------- moneta drużyny (panel „Budowy” i panel „Tematy”) ----------
  // Krążek w kolorze drużyny ze srebrnym rantem, w nim sowa z gałązką jak na tetradrachmie (§8.4, §8.6). Sowa jest
  // mniejsza i wybita w ciemniejszym tonie tej samej barwy (na czarnym krążku jasna): kremowa sowa zakrywała prawie
  // cały krążek, więc z koloru drużyny zostawał cienki pierścień i projekty w panelu wyglądały tak samo.
  const coinOwl = (c) => (hex6(c) && relLum(c) > 0.03 ? shade(c, relLum(c) > 0.5 ? -0.62 : -0.5) : inkOf(c));
  const shield = (c) => `<svg class="shield" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="8.6" fill="${c}" stroke="#bdb5a3" stroke-width="1.6"/>`
    + `<g transform="translate(.4,.2) scale(.66)">${owlOf(coinOwl(c), c, { sprig: true })}</g></svg>`;

  // ---------- wstęga budowy: tainia ----------
  // Korpus jak wstęga Antyku (prostokąt w × 17, wewnętrzna jasna obwódka), końce cięte prosto, z pięcioma krótkimi
  // frędzlami wełny (ok. 5 px, kolor o 35% ciemniejszy) zamiast jaskółczych ogonów. Napis i pieczęć „!” kładzie silnik.
  const FRINGE = [[-6.3, 4.6], [-3.2, 5.2], [0, 4.8], [3.2, 5.3], [6.3, 4.5]]; // [y, długość] — nitki lekko nierówne
  const ribbon = (w, color) => {
    const dark = hex6(color) ? shade(color, -0.35) : '#3a2410';
    const x = w / 2;
    const ends = [-1, 1].map((s) => FRINGE.map(([y, l]) => `M${f2(s * (x - 0.6))},${y} l${f2(s * (l + 0.6))},${f2(y * 0.05)}`).join(' ')).join(' ');
    return `<path d="${ends}" fill="none" stroke="${dark}" stroke-width="1.5" stroke-linecap="round"/>`
      + `<rect x="${f2(-x)}" y="-8.5" width="${f2(w)}" height="17" rx="2" fill="${color}" stroke="${dark}" stroke-width="1"/>`
      + `<rect x="${f2(-x + 2.5)}" y="-6" width="${f2(w - 5)}" height="12" rx="1" fill="none" stroke="rgba(255,240,210,.35)" stroke-width=".7"/>`;
  };

  // ---------- kolor napisu na wstędze ----------
  // Tusz o większym kontraście (WCAG): ciemna sepia albo bielona wełna. Dla 10 kolorów drużyn daje ≥ 4,5 : 1
  // (najsłabiej: turkus 4,8 i zieleń 4,9 z jasnym, pomarańcz 4,7 z ciemnym). Reguła Antyku (ciemny tylko na kremie
  // i złocie) dawała pomarańczowi 3,0 : 1, a zieleni i turkusowi 4,3 i 4,2.
  const INK_DARK = '#2a1708';
  const INK_LIGHT = '#fffaf0';
  const inkOn = (c) => {
    if (!hex6(c)) return INK_LIGHT;
    return contrast(c, INK_DARK) > contrast(c, INK_LIGHT) ? INK_DARK : INK_LIGHT;
  };

  // Nazwy miejsc i budowli: te same w places i placesFallback (wygrywają z modułami rysunków, także pożyczonymi
  // z Antyku) oraz w structures i structuresFallback.
  const PLACES = {
    palace: ['Buleuterion', 'czekają na Twoją decyzję'], archive: ['Metroon', 'czytanie i szukanie'],
    treasury: ['Mennica', 'bazy danych'], forge: ['Brązownia', 'pisanie kodu'],
    scribe: ['Stoa Królewska', 'teksty i dokumenty'], painter: ['Pracownia waz', 'grafika i UI'],
    drill: ['Palestra', 'testy i buildy'], camp: ['Sympozjon', 'czekają na Twoją wiadomość'],
    harbor: ['Pireus', 'git i wdrożenia'], boats: ['Przystań gońców', 'sieć i przeglądarka'],
  };
  const STRUCTURES = {
    fort: 'Brama Dipylon', catapult: 'Żółw taranowy', trireme: 'Trirema', statue: 'Posąg Ateny',
    theater: 'Teatr', temple: 'Świątynia jońska', stoa: 'Stoa Pstra',
  };
  const copyPlaces = () => Object.fromEntries(Object.entries(PLACES).map(([k, v]) => [k, v.slice()]));

  KISThemes.register('ateny', {
    words: {
      // Czwarta forma: 22–24, 32–34… („22 architektów”, ale „2 architekci”).
      hero: ['architekt', 'architekci', 'architektów', 'architektów'],
      helper: ['rzemieślnik', 'rzemieślnicy', 'rzemieślników', 'rzemieślników'],
      worker: ['Ateńczyk', 'Ateńczycy', 'Ateńczyków', 'Ateńczyków'],
      heroRole: 'Architekt, prowadzi ekipę',
      helperRole: 'Rzemieślnik, pracuje w ekipie',
      helperRoleWorkflow: 'Rzemieślnik z workflowu, pracuje w ekipie',
      squad: 'ekipa',
      squadOf: 'ekipy',
      leaderOf: 'architekta',
      acts: {
        forge: 'kuje brąz w Brązowni', archive: 'czyta zwoje w Metroonie', drill: 'ćwiczy w Palestrze',
        treasury: 'nosi srebro w Mennicy', scribe: 'pisze w Stoi Królewskiej', painter: 'maluje wazę w Pracowni waz',
        harbor: 'ładuje triremę w Pireusie', sail: 'płynie łodzią gońca', site: 'naradza się na budowie',
        camp: 'drzemie po sympozjonie', palace: 'czeka z gałązką błagalną na Twoją decyzję',
        walk: 'w drodze', carry: 'nosi ładunek',
      },
      atAgora: 'czeka na agorze na plac budowy',
      goingTo: 'idzie: ',
      placeSite: 'budowa',
      placeAgora: 'agora',
      statusWaiting: 'czeka na Twoją decyzję',
      statusIdle: 'drzemie, czeka na wiadomość',
      statusBusy: 'pracuje',
      alarm: 'Architekt czeka na Twoją decyzję przed Buleuterionem.',
      orderLabel: 'Uchwała',
      stats: {
        busy: 'przy pracy', waiting: 'czeka na decyzję', idle: 'drzemie',
        heroTitle: 'Sesje Claude Code (architekci)',
        busyTitle: 'Architekci i rzemieślnicy, którzy właśnie coś robią',
        waitingTitle: 'Sesje czekające na Twoją decyzję (przed Buleuterionem)',
        idleTitle: 'Sesje czekające na Twoją wiadomość (w Sympozjonie)',
        helperTitle: 'Subagenci i agenci workflowów (rzemieślnicy)',
      },
      // Dźwięki te same co w Antyku; gong to tu dzwon z brązu.
      sound: {
        off: 'Dźwięki wyłączone (dzwon z brązu, gdy ktoś czeka przed Buleuterionem na Twoją decyzję; trzask żaru, gdy ktoś kładzie się w Sympozjonie)',
        blocked: 'Dźwięki włączone: kliknij w stronę, żeby przeglądarka pozwoliła grać',
        on: 'Dźwięki włączone: dzwon z brązu, gdy ktoś czeka przed Buleuterionem na Twoją decyzję; trzask żaru, gdy ktoś kładzie się w Sympozjonie',
      },
      // brand, namesTitle i hint zostają neutralne (rdzeń), bez śladu Sparty.
      page: {
        title: `${window.KIS_CONFIG?.name || 'Agent Kingdom'}: Ateny — architekci przy pracy`,
        tagline: 'Twoi architekci przy pracy',
        emptyTitle: 'Cisza na agorze',
        emptyText: 'Żaden architekt teraz nie pracuje. Uruchom sesję Claude Code albo włącz ',
        labelsTitle: 'Nazwy miejsc i opisy nad Ateńczykami',
        soundTitle: 'Dzwon z brązu, gdy ktoś czeka przed Buleuterionem na Twoją decyzję; trzask żaru, gdy ktoś kładzie się w Sympozjonie',
        chronicle: 'Kronika',
        chronicleEmpty: 'Kronika jest jeszcze pusta.',
        mapLabel: 'Mapa Aten: architekci przy pracy',
      },
      places: copyPlaces(),
      placesFallback: copyPlaces(),
      structures: { ...STRUCTURES },
      structuresFallback: { ...STRUCTURES },
    },
    names: {
      // Architekci, rzeźbiarze i malarze epoki Peryklesa (Kallikrates jest już w Antyku — zamiast niego Karpion).
      heroes: ['Iktinos', 'Karpion', 'Mnesikles', 'Pheidias', 'Philokles', 'Archilochos', 'Koroibos', 'Metagenes', 'Xenokles', 'Hippodamos',
        'Alkamenes', 'Agorakritos', 'Kallimachos', 'Polygnotos', 'Mikon', 'Panainos', 'Kritios', 'Nesiotes'],
      // Robotnicy i rzeźbiarze z rachunków Erechtejonu (IG I³ 476).
      helpers: ['Phyromachos', 'Praxias', 'Antiphanes', 'Mynnion', 'Philorgos', 'Gerys', 'Ameiniades', 'Simias', 'Kerdon', 'Sindron',
        'Sokles', 'Sannion', 'Epieikes', 'Sosandros', 'Onesimos', 'Eudoxos', 'Teukros', 'Laossos', 'Phalakros', 'Thargelios'],
    },
    // Kolory drużyn te same co w Antyku i w config.local.json (dwanaście o największej różnicy na oko, CIEDE2000 ≥ 26).
    // W Atenach to farbowana wełna; kremowa drużyna to „drużyna w bieli”, czarna to wełna czarnych owiec.
    team: ['#2563eb', '#a512a5', '#e278aa', '#12a588', '#fa5238', '#f9bb10', '#972030', '#86db06', '#f4f1ea', '#1f2230', '#976820', '#10bbf9'],
    ui: { icons: ICONS, shield, ribbon, inkOn },
  });
})();
