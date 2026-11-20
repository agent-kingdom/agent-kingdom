'use strict';
// Rejestr stylów mapy (motywów). Rdzeń zna klucze slotów: miejsca (palace…boats), typy budowli (fort…stoa),
// rodzaje przyrody (olive…flowers), narzędzia (spear…none), pozy (act-*), klasy terenu i nazwy faktur.
// Motyw daje do każdego klucza rysunek i słowa (public/themes/CONTRACT.md).
// Na stronie działa jeden motyw: ładowarka (core/boot.js) wczytuje rdzeń i pliki tylko aktywnego motywu,
// a zmiana stylu to przeładowanie strony z zachowanym widokiem i panelami (core/app.js).
// Kolejność w <head>: core/themes.js → themes/catalog.js (manifesty) → core/boot.js.
//
//   KISThemes.register(key, part)  dopisuje część motywu (manifest z katalogu, słowa i parametry z plików motywu);
//                                  obiekty scalają się w głąb, tablice i funkcje zastępują poprzednie
//   KISThemes.get(key)             definicja albo null
//   KISThemes.chain(key)           [baza bazy…, baza, key]: motyw z „base” dziedziczy pliki i części swojej bazy
//   KISThemes.list({ all })        [{ key, label, short, icon, hidden }] w kolejności rejestracji, bez ukrytych (chyba że all)
//   KISThemes.pick()               klucz: ?theme= → zapamiętany wybór (localStorage 'kis-theme') → DEFAULT
//   KISThemes.key                  aktywny klucz (ustawia boot.js)
//   KISThemes.palettes(key)        kolorystyki stylu [{ key, label, labelEn, swatch }] (własne albo najbliższej bazy)
//   KISThemes.swatch(key)          próbka barw wyjściowych stylu (podgląd „Wyjściowej” w Ustawieniach)
//   KISThemes.palette              aktywna kolorystyka ('' — wyjściowa)
//   KISThemes.pickPalette(key)     zapamiętana kolorystyka stylu (localStorage 'kis-palette:<styl>') albo ''
//   KISThemes.applyPalette(k)      data-palette na <html> i zdarzenie 'kis:palette' (boot.js: przed pierwszą klatką)
//   KISThemes.setPalette(k)        wybór użytkownika: zapamiętuje i stosuje od razu, bez przeładowania
//   KISThemes.resolve()            THEME: aktywny motyw (na częściach swojej bazy) z wartościami domyślnymi rdzenia
//                                  i odwołaniami do rysunków; funkcje stylu (figure, ui, nature, look) są pod strażą:
//                                  błąd w jednej z nich nie zatrzymuje mapy (zgłoszony raz, dalej wartość domyślna)
window.vendorTag = (v) => {
  if (!v) return 'CLAUDE';
  const s = String(v).toLowerCase();
  if (s === 'antigravity') return 'ANTIGRAVITY';
  if (s === 'gemini') return 'GEMINI';
  if (s === 'codex') return 'CODEX';
  if (s === 'claude') return 'CLAUDE';
  if (s.includes('grok') || s.includes('grog')) return 'GROK';
  if (s === 'deepseek') return 'DEEPSEEK';
  if (s === 'mistral') return 'MISTRAL';
  if (s.includes('llama') || s.includes('meta')) return 'LLAMA';
  if (s === 'qwen') return 'QWEN';
  return s.toUpperCase();
};

// Stałe ruchu postaci: jedno źródło dla silnika (core/app.js) i motywów, tylko do odczytu (CONTRACT §3.1).
// Tu, bo themes.js wczytuje się przed plikami motywu i przed silnikiem. Prędkość na mapie w polach na sekundę:
// speed × factor[rodzaj] (sail — rejs łodzią, carry — noszenie w pętli stanowiska, hero — sesja, helper — pomocnik).
// dwellMs — minimalny pobyt w jednym miejscu; loopPauseMs — [postój po kursie z ładunkiem, postój przy pracy przed
// kolejnym kursem] w pętli stanowiska (skarbiec, port). Motyw zgrywa z tym krok: np. długość kroku / (speed · factor).
window.KISMotion = Object.freeze({
  speed: 3.1,
  factor: Object.freeze({ hero: 1, helper: 1.15, carry: 0.7, sail: 0.75 }),
  dwellMs: 4000,
  loopPauseMs: Object.freeze([1400, 1600]),
});

window.KISThemes = (() => {
  const DEFAULT = 'antyk';
  const KEY = 'kis-theme'; // localStorage: wybrany styl
  const FAIL = 'kis-theme-fail'; // sessionStorage: styl, którego rysunki się nie wczytały (raz wracamy do domyślnego)
  const SWITCH = 'kis-switch'; // sessionStorage: stan widoku na czas przeładowania po zmianie stylu
  const PALETTE = 'kis-palette:'; // localStorage: wybrana kolorystyka, osobno dla każdego stylu ('kis-palette:ateny')
  const defs = new Map();
  let resolved = null;

  const plain = (v) => Object.prototype.toString.call(v) === '[object Object]';
  // Scalanie w głąb: zwykłe obiekty łączą się klucz po kluczu, wszystko inne (tablice, funkcje, liczby) zastępuje.
  function merge(base, over) {
    if (!plain(over)) return over === undefined ? base : over;
    const out = plain(base) ? { ...base } : {};
    for (const [k, v] of Object.entries(over)) {
      if (v === undefined) continue;
      out[k] = plain(v) && plain(out[k]) ? merge(out[k], v) : v;
    }
    return out;
  }
  const clone = (v) => (plain(v) ? merge({}, v) : v);
  const store = (kind) => {
    try { return window[kind]; } catch (e) { return null; }
  };
  const read = (kind, k) => {
    try { return store(kind)?.getItem(k) ?? null; } catch (e) { return null; }
  };
  const write = (kind, k, v) => {
    try {
      if (v == null) store(kind)?.removeItem(k);
      else store(kind)?.setItem(k, v);
    } catch (e) { /* bez pamięci przeglądarki */ }
  };

  // ---------- wartości domyślne rdzenia ----------
  // Słowa neutralne: niepełny motyw nie pokaże cudzych słów (hoplitów, Pałacu). Antyk ma własny pełny słownik.
  // Rzeczowniki po liczebniku: [1, 2–4, 5+, 22–24…] — czwarta forma (opcjonalna) dla męskoosobowych: „22 agentów”.
  const WORDS = {
    hero: ['agent', 'agenci', 'agentów', 'agentów'],
    helper: ['pomocnik', 'pomocnicy', 'pomocników', 'pomocników'],
    worker: ['agent', 'agenci', 'agentów', 'agentów'],
    heroRole: 'Sesja Claude Code, prowadzi zespół',
    helperRole: 'Subagent, wsparcie zespołu',
    helperRoleWorkflow: 'Agent workflowu, wsparcie zespołu',
    squad: 'zespół', // „zespół: 3 pomocników”
    squadOf: 'zespołu', // „120 akcji prowadzącego, 300 zespołu”
    leaderOf: 'prowadzącego',
    tiers: { poor: 'ubogi', modest: 'skromny', rich: 'bogaty', royal: 'dostojnik' }, // status postaci wg modelu (core/model-info.js)
    acts: {
      forge: 'pisze kod', archive: 'czyta i szuka', drill: 'uruchamia testy', treasury: 'pracuje z bazą danych',
      scribe: 'pisze teksty', painter: 'tworzy grafikę', harbor: 'wdraża zmiany', sail: 'przegląda sieć',
      site: 'planuje na budowie', camp: 'czeka na Twoją wiadomość', palace: 'czeka na Twoją decyzję', walk: 'w drodze', carry: 'nosi ładunek',
    },
    atAgora: 'czeka na placu na wolną działkę',
    goingTo: 'idzie: ',
    placeSite: 'budowa',
    placeAgora: 'plac',
    statusWaiting: 'czeka na Twoją decyzję',
    statusIdle: 'czeka na Twoją wiadomość',
    statusBusy: 'pracuje',
    alarm: 'Sesja czeka na Twoją decyzję.',
    orderLabel: 'Polecenie',
    stats: {
      busy: 'przy pracy', waiting: 'czeka na decyzję', idle: 'czeka na wiadomość',
      heroTitle: 'Sesje Claude Code', busyTitle: 'Sesje i subagenci, którzy właśnie coś robią', waitingTitle: 'Sesje czekające na Twoją decyzję',
      idleTitle: 'Sesje czekające na Twoją wiadomość', helperTitle: 'Subagenci i agenci workflowów',
    },
    sound: {
      off: 'Dźwięki wyłączone (sygnał, gdy ktoś czeka na Twoją decyzję albo wiadomość)',
      blocked: 'Dźwięki włączone: kliknij w stronę, żeby przeglądarka pozwoliła grać',
      on: 'Dźwięki włączone: sygnał, gdy ktoś czeka na Twoją decyzję albo wiadomość',
    },
    page: {
      title: 'Agent Kingdom — agenci przy pracy', brand: 'Agent Kingdom', tagline: 'Twoi agenci przy pracy',
      emptyTitle: 'Nikt teraz nie pracuje', emptyText: 'Żaden agent teraz nie pracuje. Uruchom sesję Claude Code albo włącz ',
      namesTitle: 'Nazwy zadań nad budowami', labelsTitle: 'Nazwy miejsc i opisy nad agentami',
      soundTitle: 'Sygnał, gdy ktoś czeka na Twoją decyzję albo wiadomość',
      chronicle: 'Kronika', chronicleEmpty: 'Kronika jest jeszcze pusta.', mapLabel: 'Mapa agentów przy pracy',
      hint: 'kółko myszy: przybliżenie · przeciągnij: przesuń · najedź: szczegóły · klik w budowę: przybliż · dwuklik: cała mapa',
    },
    // places / structures: nazwy nadpisujące te z modułów rysunków (motyw, który pożycza cudze rysunki);
    // placesFallback / structuresFallback: gdy modułu brak.
    places: null,
    structures: null,
    placesFallback: {
      palace: ['Decyzje', 'czekają na Twoją decyzję'], archive: ['Archiwum', 'czytanie i szukanie'], treasury: ['Dane', 'bazy danych'],
      forge: ['Warsztat', 'pisanie kodu'], scribe: ['Pisarnia', 'teksty i dokumenty'], painter: ['Pracownia', 'grafika i UI'],
      drill: ['Testy', 'testy i buildy'], camp: ['Odpoczynek', 'czekają na Twoją wiadomość'], harbor: ['Wdrożenia', 'git i wdrożenia'], boats: ['Sieć', 'sieć i przeglądarka'],
    },
    structuresFallback: { fort: 'Budowa', catapult: 'Naprawa', trireme: 'Wdrożenie', statue: 'Grafika', theater: 'Treści', temple: 'Research', stoa: 'Dane' },
  };
  const NAMES = {
    heroes: ['Ada', 'Bruno', 'Celina', 'Dawid', 'Ewa', 'Feliks', 'Gaja', 'Henryk', 'Iga', 'Jan', 'Kaja', 'Leon', 'Maja', 'Nikodem', 'Ola', 'Piotr', 'Róża', 'Szymon'],
    helpers: ['Alfa', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Jota', 'Kappa', 'Lambda', 'Mi', 'Ni', 'Ksi', 'Omikron', 'Pi', 'Ro', 'Sigma', 'Tau', 'Ypsilon'],
    byVendor: {
      codex: ['Kadmos', 'Hiram', 'Malko', 'Abibaal', 'Banno', 'Eshmun', 'Tabnit', 'Bodashtart'],
      antigravity: ['Kastor', 'Polydeukes', 'Idas', 'Lynkeus', 'Amphiaraos', 'Meleagros'],
    },
  };
  // Jedno zadanie = jeden kolor drużyny (budowa, znak na plecach, wstęga). Domyślnie paleta antyku.
  const TEAM = ['#2563eb', '#a512a5', '#e278aa', '#12a588', '#fa5238', '#f9bb10', '#972030', '#86db06', '#f4f1ea', '#1f2230', '#976820', '#10bbf9'];
  const icon = (inner) => `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`;
  const UI = {
    // Ikony statystyk w pasku (32×32): sesje, przy pracy, czekają na decyzję, czekają na wiadomość, pomocnicy.
    icons: {
      hero: icon('<circle cx="16" cy="11" r="6" fill="#c99a45"/><path d="M5 28 C6 19 26 19 27 28 Z" fill="#c99a45"/>'),
      busy: icon('<path d="M8 26 L20 13" stroke="#8a6b3c" stroke-width="3" stroke-linecap="round"/><rect x="16" y="5" width="11" height="7" rx="1.5" transform="rotate(35 21 8)" fill="#6b6d75"/>'),
      waiting: icon('<circle cx="16" cy="16" r="11" fill="#a3201b"/><path d="M16 9 V18" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="23" r="1.8" fill="#fff"/>'),
      idle: icon('<path d="M20 5 A11 11 0 1 0 27 21 A9 9 0 0 1 20 5 Z" fill="#e6bf6e"/>'),
      helper: icon('<circle cx="16" cy="12" r="5" fill="#b98a3c"/><path d="M8 27 C9 20 23 20 24 27 Z" fill="#b98a3c"/>'),
    },
    // Znak drużyny w wierszu panelu „Budowy” (kolor już bezpieczny dla atrybutu).
    shield: (c) => `<svg class="shield" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="8.6" fill="${c}" stroke="#c99a45" stroke-width="1.8"/></svg>`,
    // Wąska wstęga w kolorze drużyny z nazwą zadania (napis kładzie silnik).
    ribbon(w, color) {
      const dark = window.Art.shade(color, -0.35);
      const tail = (s) => `<path d="M${s * (w / 2 - 4)},-6.5 L${s * (w / 2 + 11)},-6.5 L${s * (w / 2 + 6)},0 L${s * (w / 2 + 11)},6.5 L${s * (w / 2 - 4)},6.5 Z" fill="${dark}"/>`;
      return tail(-1) + tail(1) + `<rect x="${-w / 2}" y="-8.5" width="${w}" height="17" rx="2" fill="${color}" stroke="${dark}" stroke-width="1"/><rect x="${-w / 2 + 2.5}" y="-6" width="${w - 5}" height="12" rx="1" fill="none" stroke="rgba(255,240,210,.35)" stroke-width=".7"/>`;
    },
    // Kolor napisu na kolorze drużyny: ten z dwóch (ciemna sepia, jasny pergamin), który ma większy kontrast WCAG.
    // Próg to jasność względna 0,18; dawny próg na luminancji percepcyjnej dawał jasny napis na niebieskim (#10bbf9) i bursztynie.
    inkOn(color) {
      const v = parseInt(String(color).slice(1), 16);
      const ch = (x) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
      const L = 0.2126 * ch(v >> 16) + 0.7152 * ch((v >> 8) & 255) + 0.0722 * ch(v & 255);
      return L > 0.182 ? '#2a1708' : '#f6ead0';
    },
  };
  // Postać zastępcza (gdy motyw nie ma żadnej): ten sam szkielet co Art.warrior (pozy z style.css działają).
  const simpleFigure = (color, tool) => '<ellipse class="shadow" cx="0" cy="0" rx="9" ry="3.4" fill="rgba(30,20,8,.32)"/>'
    + `<g class="fig"><g class="std"><line x1="-3" y1="-13" x2="-3" y2="-44" stroke="#5a3b1c" stroke-width="1.2"/><g transform="translate(-3,-44)"><g class="cloth"><path d="M0,0 L12,3.6 L0,7.6 Z" fill="${color}"/></g></g></g>`
    + '<g transform="translate(-2,-11)"><g class="leg l"><rect x="-1.5" y="0" width="3" height="11" rx="1.3" fill="#6b5a4a"/></g></g>'
    + '<g transform="translate(2.2,-11)"><g class="leg r"><rect x="-1.5" y="0" width="3" height="11" rx="1.3" fill="#6b5a4a"/></g></g>'
    + `<rect x="-4.6" y="-22.2" width="9.2" height="11.6" rx="3" fill="${color}"/><g class="head"><circle cx=".8" cy="-26.6" r="4" fill="#d8a676"/></g>`
    + `<g transform="translate(4,-21)"><g class="arm"><rect x="-1.4" y="-.5" width="2.8" height="9.5" rx="1.4" fill="#d8a676"/><g class="tool">${tool}</g></g></g></g>`;
  const FIGURE = {
    // Narzędzie w dłoni wg czynności (klucze A.TOOLS motywu).
    toolOf: { walk: 'spear', forge: 'hammer', archive: 'scroll', drill: 'thrust', treasury: 'amphora', scribe: 'tablet', painter: 'brush', harbor: 'crate', sail: 'none', site: 'scroll', camp: 'spear', palace: 'sealed' },
    scale: { hero: 1.45, helper: 1.1 },
    tagLift: 58, // opis nad postacią: sy − tagLift·k
    sleepHead: [-20, -15], // „zzz” nad głową leżącego: (sx + dx·k, sy + dy·k)
    ring: [13, 5.5], // pierścień wyboru (rx, ry)
    // Postacie przy oddalonym widoku: (k) → mnożnik skali ≥ 1, gdzie k = piksele ekranu na jednostkę mapy
    // (widok całej mapy ≈ 0,4–0,6). Silnik mnoży przez niego skalę postaci, opis i „zzz”; null — bez powiększenia.
    farScale: null,
    tool(key) {
      const A = window.Art || {};
      return (A.TOOLS && A.TOOLS[key]) || '';
    },
    // Postać w układzie własnym (stopy w 0,0, twarzą w prawo); łódź (boatb/boatf) widać tylko w pozie act-sail.
    render({ color, hero, toolKey, zzz = false, boat = true, vendor = 'claude', model = '' }) {
      const A = window.Art || {};
      const tool = this.tool(toolKey);
      if (typeof A.warrior !== 'function') return simpleFigure(color, tool);
      const body = A.warrior({ shield: color, banner: color, kind: hero ? 'hero' : 'peltast', tool, zzz, vendor, model });
      return boat && A.boatBack && A.boatFront ? A.boatBack(color) + body + A.boatFront(color) : body;
    },
  };
  // Rozstawienie przyrody (silnik: placeNature). Liczby to progi losowania na polach łąki i plaży.
  const NATURE = {
    tree: 0.075, grove: 0.6, groveNoise: 0.58, bush: [0.955, 0.82], bushClump: 0.62, rock: [0.94, 0.74], rockClump: 0.66,
    flowers: 0.9, reeds: 0.18, sandRock: 0.93,
    front: { groveNoise: 0.55, grove: 0.5, tree: 0.06, bush: 0.94 }, // pas przed przednią krawędzią (y = N+1..N+6)
    kindScale: { cypress: 1.1 },
    pickTree(v, grove, has) {
      if (grove) return v > 0.8 ? 'cypress' : 'olive';
      if (v > 0.74) return 'cypress';
      if (v > 0.45 && has('pine')) return 'pine';
      if (v > 0.3 && has('oak')) return 'oak';
      return 'olive';
    },
    pickFront: (v, has) => (v > 0.8 ? 'cypress' : v > 0.62 && has('pine') ? 'pine' : 'olive'),
    // Miękki cień na płótnie terenu [rx, ry] na rodzaj (0 — bez cienia).
    shadow: { olive: [20, 8], cypress: [11, 5], oak: [27, 11], pine: [26, 10], bush: [10, 4], rock: [11, 4.5], reeds: [8, 3], flowers: [0, 0] },
  };
  // Wygląd: Terrain.DEFAULT_LOOK (malarz terenu) + to, co bierze silnik.
  const ENGINE_LOOK = {
    glints: true, // błyski słońca na morzu
    monumentShadow: [22, 22, 3, 3, 90, 0.25], // cień pomnika na agorze [x0, y0, w, d, h, krycie] albo null
    minimap: { bg: '#1a3c4c', place: 'rgba(70,45,20,.85)', siteStroke: '#2a1708', view: '#ffe6a8' },
    // Wypiek obiektów: ziarno materiału (miejsca, budowy), siła światła; grainCanvas: płótno albo funkcja → płótno
    // (null — szum z Terrain.noiseCanvas(128, 99)).
    // quality: jakość WebP wypieku (0..1).
    bake: { grain: 0.2, siteGrain: 0.05, light: 0.3, grainCanvas: null, quality: 1 },
    // Podłoga stron podglądu (public/dev): pola pod miejscami, budowami i przyrodą (grass i lot — kilka tonów)
    // oraz tło strony; useTeam — budowy i postacie w kolorach drużyn motywu (inaczej stały zestaw podglądu).
    preview: {
      useTeam: false,
      grass: ['#a4a55c', '#9da057', '#aaa960', '#979b51'], paved: '#d6cab0', dirt: '#b49a70', sand: '#e1ce9b', quay: '#bfb39a', sea: '#3b7c97',
      lot: ['#a8916a', '#a28b64', '#ad966e', '#9e8862'], bg: { place: '#24536a', structures: '#5d6640', nature: '#24536a', poses: '#7d8f4e' },
    },
  };

  function register(key, part = {}) {
    const k = String(key);
    const def = merge(defs.get(k) || { key: k }, part);
    def.key = k;
    defs.set(k, def);
    return def;
  }
  const get = (key) => defs.get(String(key)) || null;
  // Łańcuch baz: od najgłębszej bazy do motywu (bez pętli; nieznana baza kończy łańcuch).
  function chain(key) {
    const out = [];
    for (let k = String(key); k && defs.has(k) && !out.includes(k); k = defs.get(k).base) out.unshift(k);
    return out.length ? out : [String(key)];
  }
  function list({ all = false } = {}) {
    return [...defs.values()]
      .filter((d) => d.files && (all || !d.hidden || d.key === api.key))
      .map((d) => ({ key: d.key, label: d.label || d.key, short: d.short || d.label || d.key, icon: d.page?.icon || '', hidden: !!d.hidden }));
  }
  // Wybór: ?theme= (także ukryty motyw — do prób), potem zapamiętany wybór (ukryty pomijamy, a ten, którego pliki
  // przed chwilą się nie wczytały — raz: następne wczytanie strony spróbuje go znowu), potem domyślny.
  // Nieznany klucz: ostrzeżenie i domyślny.
  function pick() {
    let q = null;
    try { q = new URLSearchParams(location.search).get('theme'); } catch (e) { /* bez adresu */ }
    if (q) {
      if (defs.has(q)) return q;
      console.warn(`[motywy] nieznany styl mapy „${q}”, zostaje ${DEFAULT}`);
      return DEFAULT;
    }
    const saved = read('localStorage', KEY);
    if (saved) {
      const d = defs.get(saved);
      if (!d) {
        console.warn(`[motywy] zapamiętany styl mapy „${saved}” nie istnieje, zostaje ${DEFAULT}`);
        write('localStorage', KEY, null);
      } else if (read('sessionStorage', FAIL) === saved) {
        write('sessionStorage', FAIL, null);
        console.warn(`[motywy] styl „${saved}” nie wczytał się przed chwilą, tym razem ${DEFAULT}`);
      } else if (!d.hidden) return saved;
    }
    return DEFAULT;
  }

  // Granica silnik–styl: funkcja stylu, która rzuci wyjątek (rzadka ścieżka: jedno narzędzie, długi tytuł), nie może
  // zatrzymać pętli klatek ani przerwać rysowania mapy. Każda funkcja części figure, ui, nature i look dostaje strażnika:
  // błąd zgłaszamy raz na funkcję, a wynik daje funkcja domyślna rdzenia (gdy jej brak — undefined; silnik ma wtedy
  // własny zapas). Strażnik wiąże też this, więc metody działają po wyjęciu z obiektu (const { render } = THEME.figure).
  const reported = new Set();
  function guardFn(fn, dflt, path, self) {
    const fb = typeof dflt === 'function' && dflt !== fn ? dflt : null;
    return (...args) => {
      try {
        return fn.apply(self, args);
      } catch (e) {
        if (!reported.has(path)) {
          reported.add(path);
          console.error(`[motywy] ${path}: błąd w funkcji stylu, dalej wartość domyślna`, e);
        }
      }
      if (fb) {
        try { return fb.apply(self, args); } catch (e) { /* zapas też zawiódł */ }
      }
      return undefined;
    };
  }
  // Nowe obiekty (wartości domyślne rdzenia zostają nietknięte), funkcje pod strażą, w głąb zwykłych obiektów.
  function guarded(o, dflt, path) {
    const out = {};
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'function') out[k] = guardFn(v, dflt?.[k], `${path}.${k}`, out);
      else if (plain(v)) out[k] = guarded(v, plain(dflt?.[k]) ? dflt[k] : null, `${path}.${k}`);
      else out[k] = v;
    }
    return out;
  }

  function resolve() {
    if (resolved) return resolved;
    const key = api.key || DEFAULT;
    const def = defs.get(key) || {};
    // Motyw z „base” stoi na częściach swojej bazy (słowa, imiona, kolory, UI, postać, przyroda, wygląd, animacje):
    // scalamy od najgłębszej bazy, a własne wartości motywu wygrywają.
    const parts = chain(key).map((k) => defs.get(k) || {});
    const pile = (part, start) => parts.reduce((acc, d) => (plain(d[part]) ? merge(acc, d[part]) : acc), start);
    const team = parts.map((d) => d.team).filter((t) => Array.isArray(t) && t.length).pop();
    const LOOK0 = merge(clone(window.Terrain?.DEFAULT_LOOK || {}), ENGINE_LOOK);
    const T = {
      key,
      label: def.label || key,
      short: def.short || def.label || key,
      hidden: !!def.hidden,
      base: chain(key).slice(0, -1),
      words: pile('words', clone(WORDS)),
      names: pile('names', clone(NAMES)),
      team: team ? team.slice() : TEAM.slice(),
      ui: guarded(pile('ui', clone(UI)), UI, 'ui'),
      figure: guarded(pile('figure', clone(FIGURE)), FIGURE, 'figure'),
      nature: guarded(pile('nature', clone(NATURE)), NATURE, 'nature'),
      look: guarded(pile('look', LOOK0), LOOK0, 'look'),
      anim: [...new Set(parts.flatMap((d) => (Array.isArray(d.anim) ? d.anim : [])))],
      art: window.Art || {},
      places: window.Places || {},
      structures: window.Structures || {},
      textures: window.Textures || null,
      landscape: window.Landscape || {},
    };
    for (const k of ['heroes', 'helpers']) if (!Array.isArray(T.names[k]) || !T.names[k].length) T.names[k] = NAMES[k].slice();
    resolved = T;
    return T;
  }

  // ---------- kolorystyki strony ----------
  // CONTRACT §7.1: wpis stylu w katalogu ma `palettes: [{ key, label, labelEn, swatch }]`, a styl
  // z bazą bierze listę najbliższej bazy, która ją ma (Ateny — z Antyku). Kolorystyka zmienia tylko barwy strony
  // (pasek, tabliczki, panele, Kronika, dymki), nie mapę: arkusz stylu podmienia zmienne z :root w style.css, gdy <html>
  // ma data-palette="<klucz>". Zmiana działa od razu, bez przeładowania.
  function palettes(key = api.key) {
    const own = chain(key).map((k) => defs.get(k)?.palettes).filter(Array.isArray).pop();
    return (own || []).map((p) => ({ key: String(p.key), label: p.label || p.key, labelEn: p.labelEn || p.label || p.key, swatch: Array.isArray(p.swatch) ? p.swatch.slice() : [] }));
  }
  // Próbka barw wyjściowych stylu (pole `swatch` wpisu, własne albo najbliższej bazy): podgląd „Wyjściowej” w Ustawieniach.
  function swatch(key = api.key) {
    const own = chain(key).map((k) => defs.get(k)?.swatch).filter(Array.isArray).pop();
    return own ? own.slice() : [];
  }
  // Zapamiętana kolorystyka stylu albo '' (wyjściowa), gdy styl jej nie zna (usunięta, przemianowana).
  function pickPalette(key = api.key) {
    const saved = read('localStorage', PALETTE + key) || '';
    return palettes(key).some((p) => p.key === saved) ? saved : '';
  }
  // Kolorystyka na <html> i zdarzenie 'kis:palette' (Ustawienia odświeżają wtedy wybrany przycisk).
  function applyPalette(p) {
    const html = document.documentElement;
    if (p) html.dataset.palette = p;
    else delete html.dataset.palette;
    const changed = api.palette !== p;
    api.palette = p;
    if (changed) window.dispatchEvent(new CustomEvent('kis:palette', { detail: { theme: api.key, palette: p } }));
  }
  // Wybór użytkownika: zapamiętany dla aktywnego stylu, od razu na stronie.
  function setPalette(p) {
    const k = palettes().some((x) => x.key === p) ? p : '';
    if (k === api.palette) return false;
    write('localStorage', PALETTE + api.key, k || null);
    applyPalette(k);
    return true;
  }
  // Ta sama kolorystyka we wszystkich kartach: zmiana w jednej przychodzi do innych jako zdarzenie 'storage'.
  try {
    window.addEventListener('storage', (e) => {
      if (api.key && e.key === PALETTE + api.key) applyPalette(pickPalette());
    });
  } catch (e) { /* bez okna (testy) */ }

  // Zmiana stylu: stan widoku na czas przeładowania, zapamiętany wybór, ten sam adres (z nowym ?theme=, jeśli był).
  // Gdy przeglądarka nie pozwala zapamiętać wyboru (zablokowana pamięć strony), styl jedzie w adresie (?theme=).
  function choose(key, state = null) {
    if (!defs.has(key) || key === api.key) return false;
    if (state) write('sessionStorage', SWITCH, JSON.stringify({ ...state, theme: key, at: Date.now() }));
    write('localStorage', KEY, key);
    write('sessionStorage', FAIL, null);
    const kept = read('localStorage', KEY) === key;
    try {
      const u = new URL(location.href);
      if (u.searchParams.has('theme') || !kept) {
        u.searchParams.set('theme', key);
        history.replaceState(history.state, '', u);
      }
    } catch (e) { /* bez zmiany adresu */ }
    location.reload();
    return true;
  }
  // Stan sprzed przełączenia (najwyżej 15 s, czytany raz).
  function takeSwitchState() {
    const raw = read('sessionStorage', SWITCH);
    if (!raw) return null;
    write('sessionStorage', SWITCH, null);
    try {
      const s = JSON.parse(raw);
      return s && Date.now() - (s.at || 0) <= 15000 && s.theme === api.key ? s : null;
    } catch (e) {
      return null;
    }
  }

  const api = {
    DEFAULT,
    key: null,
    register,
    get,
    chain,
    list,
    pick,
    resolve,
    choose,
    takeSwitchState,
    merge,
    palette: '', // aktywna kolorystyka ('' — wyjściowa stylu); ustawia boot.js, zmienia setPalette
    palettes,
    swatch,
    pickPalette,
    applyPalette,
    setPalette,
    // Znacznik nieudanego wczytania (sessionStorage); true, gdy się zapisał (bez pamięci karty — false).
    markFailed: (key) => {
      write('sessionStorage', FAIL, key);
      return read('sessionStorage', FAIL) === key;
    },
    forget: () => write('localStorage', KEY, null),
    // Wartości domyślne rdzenia (do podglądu i dokumentacji motywów).
    get defaults() {
      return { words: clone(WORDS), names: clone(NAMES), team: TEAM.slice(), ui: clone(UI), figure: clone(FIGURE), nature: clone(NATURE), look: merge(clone(window.Terrain?.DEFAULT_LOOK || {}), ENGINE_LOOK) };
    },
  };
  window.KISCore = window.KISCore || {};
  return api;
})();
