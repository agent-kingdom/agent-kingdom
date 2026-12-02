'use strict';
// Naparstkowo: słowa, imiona, kolory drużyn i drobne rysunki interfejsu (ikony statystyk, znak drużyny w panelu
// „Budowy”, kolor napisu na wstędze). Słowa i imiona według art bible (themes-work/NAPARSTKOWO-BIBLE.md, rozdz. 11),
// kolory drużyn według rozdz. 3.5. Właściciel pliku: pakiet np-ui (themes/CONTRACT.md, „Słowa i UI”).
(() => {
  // Względna jasność koloru #rrggbb (WCAG).
  const lum = (hex) => {
    const v = parseInt(String(hex).slice(1), 16);
    const ch = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * ch(v >> 16) + 0.7152 * ch((v >> 8) & 255) + 0.0722 * ch(v & 255);
  };
  // Znak drużyny: próbka materiału z ząbkowanym brzegiem i przyszytym guzikiem.
  const pinked = (() => {
    const pts = [];
    const n = 7;
    const side = (x0, y0, x1, y1) => {
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const tm = (i + 0.5) / n;
        const nx = (y1 - y0) / 14;
        const ny = -(x1 - x0) / 14;
        pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], [x0 + (x1 - x0) * tm + nx * 1.1, y0 + (y1 - y0) * tm + ny * 1.1]);
      }
    };
    side(-7, -7, 7, -7);
    side(7, -7, 7, 7);
    side(7, 7, -7, 7);
    side(-7, 7, -7, -7);
    return pts.map(([x, y]) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`).join(' ');
  })();
  // Przyszyty guzik w rogu próbki — ten sam rysunek co na chorągiewkach postaci i proporcach budów (art.js,
  // A.npButton): kremowy i wypukły (jaśniejszy od prawej u góry, skąd pada światło na mapie), rant w ciemnym kolorze
  // drużyny, płytkie wgłębienie i cztery drobne, blade dziurki, bez nici na krzyż (krzyżyk w kółku tuż obok pieczęci
  // „!” czytał się w panelu jak „anulowane” albo „błąd”). Panel to osobne <svg>, więc bez gradientów z <defs> mapy:
  // wypukłość dają dwa koła (cień zostaje przy lewym dolnym brzegu, światło od prawej u góry).
  const f2 = (v) => Math.round(v * 100) / 100;
  const button = (rim) => {
    const [cx, cy, r] = [2.6, 2.6, 2.6]; // r jak w A.npButton: koło guzika ma 0,88 r
    const h = r * 0.2; // odstęp dziurek od środka
    const c = (x, y, rr, extra = '') => `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(rr)}"${extra}/>`;
    return c(cx, cy, r * 0.88, ` fill="#e9dcc4" stroke="${rim}" stroke-width="${f2(r * 0.16)}" stroke-opacity=".7"`)
      + c(cx + r * 0.13, cy - r * 0.13, r * 0.66, ' fill="#f8f0e0"')
      + c(cx, cy, r * 0.46, ' fill="#e3d5bb"')
      + `<g fill="#6b4a33" fill-opacity=".6">${[[-h, -h], [h, -h], [-h, h], [h, h]].map(([dx, dy]) => c(cx + dx, cy + dy, r * 0.11)).join('')}</g>`;
  };
  // Rant guzika: ciemniejszy kolor drużyny (jak rant guzika na chorągiewce), sepia, gdy kolor nie jest #rrggbb.
  const rimOf = (c) => (/^#[0-9a-f]{6}$/i.test(c) && window.Art && typeof window.Art.shade === 'function' ? window.Art.shade(c, -0.42) : '#4a3426');
  const icon = (inner) => `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`;

  KISThemes.register('naparstkowo', {
    words: {
      // Rzeczowniki męskoosobowe mają czwartą formę dla 22–24, 32–34…: „22 projektantów”, ale „2 projektanci”
      // (CONTRACT §2.1). Skrzat zostaje z trzema: „22 skrzaty”.
      hero: ['projektant', 'projektanci', 'projektantów', 'projektantów'],
      helper: ['pomocnik', 'pomocnicy', 'pomocników', 'pomocników'],
      worker: ['skrzat', 'skrzaty', 'skrzatów'],
      heroRole: 'Projektant, prowadzi zespół',
      helperRole: 'Pomocnik, wsparcie zespołu',
      helperRoleWorkflow: 'Pomocnik z workflowu, wsparcie zespołu',
      squad: 'zespół',
      squadOf: 'zespołu',
      leaderOf: 'projektanta',
      acts: {
        forge: 'szyje w Szwalni', archive: 'przegląda wzorniki w Bibliotece Wzorników', drill: 'przymierza w Przymierzalni',
        treasury: 'segreguje guziki w Pasmanterii', scribe: 'pisze w Pisarni', painter: 'rysuje w Pracowni',
        harbor: 'pakuje paczki na Przystani Paczek', sail: 'płynie papierową łódeczką', site: 'naradza się na budowie',
        camp: 'drzemie w Drzemkowni', palace: 'czeka na Twoją decyzję', walk: 'w drodze', carry: 'nosi ładunek',
      },
      atAgora: 'czeka na Placu pod Lampą na wolną działkę',
      placeSite: 'budowa',
      placeAgora: 'Plac pod Lampą',
      statusWaiting: 'czeka na Twoją decyzję',
      statusIdle: 'drzemie, czeka na wiadomość',
      statusBusy: 'pracuje',
      alarm: 'Projektant czeka na Twoją decyzję przy Fotelu Klienta.',
      orderLabel: 'Życzenie',
      stats: { busy: 'przy pracy', waiting: 'czeka na decyzję', idle: 'drzemie' },
      // Status skrzata według modelu (core/model-info.js; karta postaci i legenda): sama nazwa, wygląd opisuje legenda.
      tiers: { poor: 'skromniutki', modest: 'czeladnik', rich: 'mistrz', royal: 'dostojnik' },
      sound: {
        off: 'Dźwięki wyłączone (gong, gdy ktoś czeka przy Fotelu Klienta na Twoją decyzję; trzask świecy, gdy ktoś kładzie się w Drzemkowni)',
        blocked: 'Dźwięki włączone: kliknij w stronę, żeby przeglądarka pozwoliła grać',
        on: 'Dźwięki włączone: gong, gdy ktoś czeka przy Fotelu Klienta na Twoją decyzję; trzask świecy, gdy ktoś kładzie się w Drzemkowni',
      },
      page: {
        title: `${window.KIS_CONFIG?.name || 'Agent Kingdom'}: Naparstkowo — skrzaty przy pracy`,
        tagline: 'Twoje skrzaty przy pracy',
        emptyTitle: 'Cisza w Naparstkowie',
        emptyText: 'Żaden skrzat teraz nie pracuje. Uruchom sesję Claude Code albo włącz ',
        labelsTitle: 'Nazwy miejsc i opisy nad skrzatami',
        soundTitle: 'Gong, gdy ktoś czeka przy Fotelu Klienta na Twoją decyzję; trzask świecy, gdy ktoś kładzie się w Drzemkowni',
        chronicle: 'Notatnik',
        chronicleEmpty: 'Notatnik jest jeszcze pusty.',
        mapLabel: 'Mapa skrzatów przy pracy',
      },
      // Nazwy miejsc i budowli Naparstkowa — mają pierwszeństwo przed nazwami z modułów rysunków (także pożyczonych).
      places: {
        palace: ['Fotel Klienta', 'czekają na Twoją decyzję'], archive: ['Biblioteka Wzorników', 'czytanie i szukanie'],
        treasury: ['Pasmanteria', 'bazy danych'], forge: ['Szwalnia', 'pisanie kodu'], scribe: ['Pisarnia', 'teksty i dokumenty'],
        painter: ['Pracownia', 'grafika i UI'], drill: ['Przymierzalnia', 'testy i buildy'],
        camp: ['Drzemkownia', 'czekają na Twoją wiadomość'], harbor: ['Przystań Paczek', 'git i wdrożenia'],
        boats: ['Przystań Łódeczek', 'sieć i przeglądarka'],
      },
      structures: { fort: 'Domek z kartonu', catapult: 'Krosno', trireme: 'Papierowy okręt', statue: 'Fotel z konturu', theater: 'Teatrzyk', temple: 'Globus', stoa: 'Kredens' },
    },
    // Angielskie nazwy statusów (core/i18n.js scala wordsEn stylu po słowniku rdzenia).
    wordsEn: { tiers: { poor: 'humble', modest: 'journeyman', rich: 'master', royal: 'dignitary' } },
    names: {
      heroes: ['Fastryga', 'Mereżka', 'Lamówka', 'Aksamitka', 'Plisa', 'Bukla', 'Szenila', 'Organza', 'Falbanka', 'Koronka',
        'Batysta', 'Żakarda', 'Gobelina', 'Kordonka', 'Kanwa', 'Kreślimir', 'Miarosław', 'Ściegomir', 'Guzimir', 'Igłosław',
        'Wzorosław', 'Barwomir', 'Szkicomir', 'Pędzimir', 'Dębomir', 'Kreślimira', 'Barwomira', 'Wzorosława', 'Miarosława', 'Szkicomira'],
      helpers: ['Guziczek', 'Szpilka', 'Nitka', 'Igiełka', 'Supełek', 'Kłębek', 'Szpulka', 'Kredka', 'Gumka', 'Ołówek',
        'Pędzelek', 'Cyrkiel', 'Linijka', 'Pinezka', 'Haftka', 'Zatrzask', 'Agrafka', 'Frędzel', 'Pompon', 'Pufek',
        'Wałeczek', 'Fiszka', 'Skrawek', 'Strzępek', 'Kokardka', 'Tasiemka', 'Sznurek', 'Cekin', 'Koralik', 'Węzełek'],
    },
    // Te same dwanaście barw co w Antyku i Atenach (kolejność = kolejność działek budowy; działek jest 11, więc każda
    // budowa ma własny kolor, a sesja ma ten sam kolor w każdym stylu). Dawna paleta (stonowana, 10 barw) miała pary
    // prawie takie same (CIEDE2000 15,9: butelkowa zieleń i morski) i jedną barwę na dwie działki; teraz każda para ≥ 26.
    // Napis wstęgi dobiera inkOn niżej (ciemny na jasnych barwach).
    team: ['#2563eb', '#a512a5', '#e278aa', '#12a588', '#fa5238', '#f9bb10', '#972030', '#86db06', '#f4f1ea', '#1f2230', '#976820', '#10bbf9'],
    ui: {
      icons: {
        // naparstek, igła z nitką, karta wyboru z dwiema próbkami, świeca, proporczyk na szpilce
        hero: icon('<path d="M8 25 L8.6 13 C9.2 5 22.8 5 23.4 13 L24 25 Z" fill="#c99a45" stroke="#6b4a33" stroke-width="1.2"/><rect x="6.5" y="23.4" width="19" height="4" rx="2" fill="#e4bd72" stroke="#6b4a33"/><g fill="#8a6125"><circle cx="12.5" cy="14" r="1"/><circle cx="16" cy="14" r="1"/><circle cx="19.5" cy="14" r="1"/><circle cx="14.2" cy="18" r="1"/><circle cx="17.8" cy="18" r="1"/></g>'),
        busy: icon('<path d="M7 26 L25 6" stroke="#8a8f99" stroke-width="2" stroke-linecap="round"/><ellipse cx="23.5" cy="7.7" rx="1.6" ry=".8" transform="rotate(-48 23.5 7.7)" fill="#f6efe2"/><path d="M24 8 C30 14 18 22 12 18 C7 15 10 27 4 26" fill="none" stroke="#f48270" stroke-width="1.6"/>'),
        waiting: icon('<rect x="5" y="7" width="22" height="18" rx="2" fill="#fbf3e2" stroke="#8a6a4f"/><rect x="8" y="11" width="7" height="9" fill="#f48270"/><rect x="17" y="11" width="7" height="9" fill="#7f549e"/>'),
        idle: icon('<rect x="13" y="12" width="6" height="15" rx="1.5" fill="#f6efe2" stroke="#8a6a4f"/><path d="M16 4 C19 8 19 10 16 11 C13 10 13 8 16 4 Z" fill="#f6b13a"/><rect x="9" y="26" width="14" height="3" rx="1.5" fill="#c99a45"/>'),
        helper: icon('<path d="M10 4 L10 28" stroke="#8a8f99" stroke-width="1.6"/><circle cx="10" cy="4" r="2.4" fill="#c99a45"/><path d="M10.5 6 L25 10 L10.5 14 Z" fill="#c3549d" stroke="#7a2f60" stroke-width=".8"/>'),
      },
      shield: (c) => `<svg class="shield" viewBox="-10 -10 20 20" aria-hidden="true"><polygon points="${pinked}" fill="${c}" stroke="rgba(42,23,8,.45)" stroke-width=".6"/>${button(rimOf(c))}</svg>`,
      // Wstęga budowy: naszywka z materiału w kolorze zespołu, końce cięte ząbkami (nożyce krawieckie), kremowy
      // ścieg wzdłuż brzegów i miękki cień na podłodze. Napis kładzie silnik.
      ribbon(w, color) {
        const dark = window.Art.shade(color, -0.4);
        const H = 8.2;
        const x0 = -w / 2 - 7;
        const x1 = w / 2 + 7;
        const T = 4; // ząbki na końcu
        const pts = [[x0, -H], [x1, -H]];
        for (let i = 1; i <= T * 2; i++) pts.push([x1 - (i % 2 ? 3.2 : 0), -H + (H * i) / T]);
        pts.push([x0, H]);
        for (let i = T * 2 - 1; i >= 1; i--) pts.push([x0 + (i % 2 ? 3.2 : 0), -H + (H * i) / T]);
        const p = (dx, dy) => pts.map(([x, y]) => `${(x + dx).toFixed(1)},${(y + dy).toFixed(1)}`).join(' ');
        return `<polygon points="${p(1.3, 1.9)}" fill="rgba(74,52,38,.2)"/><polygon points="${p(0, 0)}" fill="${color}" stroke="${dark}" stroke-width=".9" stroke-linejoin="round"/>`
          + `<path d="M${(x0 + 5).toFixed(1)},${-H + 2.5} H${(x1 - 5).toFixed(1)} M${(x0 + 5).toFixed(1)},${H - 2.5} H${(x1 - 5).toFixed(1)}" fill="none" stroke="rgba(255,248,232,.62)" stroke-width=".8" stroke-dasharray="2.2 1.7"/>`;
      },
      inkOn: (c) => (lum(c) > 0.2 ? '#2a1708' : '#fbf3e2'),
    },
  });
})();
