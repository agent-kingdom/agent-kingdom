'use strict';
// Antyk (Sparta): słowa, imiona, kolory drużyn i drobne rysunki interfejsu (ikony statystyk, tarcza w panelu
// „Budowy”, kolor napisu na wstędze). Napisy są dokładnie te sprzed motywów: antyk ma wyglądać piksel w piksel jak dawniej.
// Parametry postaci, przyrody, wypieku i wyglądu terenu antyku to wartości domyślne rdzenia
// (core/themes.js, core/terrain.js), więc ich tu nie powtarzamy.
KISThemes.register('antyk', {
  words: {
    // czwarta forma: 22–24, 32–34… („22 hoplitów”, nie „22 hoplici”)
    hero: ['hoplita', 'hoplici', 'hoplitów', 'hoplitów'],
    helper: ['peltast', 'peltaści', 'peltastów', 'peltastów'],
    worker: ['wojownik', 'wojownicy', 'wojowników', 'wojowników'],
    heroRole: 'Hoplita, przywódca drużyny',
    helperRole: 'Peltast, wsparcie drużyny',
    helperRoleWorkflow: 'Peltast z workflowu, wsparcie drużyny',
    squad: 'drużyna',
    squadOf: 'drużyny',
    leaderOf: 'przywódcy',
    acts: {
      forge: 'kuje w Kuźni', archive: 'studiuje zwoje w Bibliotece', drill: 'ćwiczy na Placu ćwiczeń', treasury: 'przenosi amfory w Skarbcu',
      scribe: 'pisze w Pisarni', painter: 'maluje w Pracowni', harbor: 'ładuje triremę w Przystani', sail: 'płynie łodzią zwiadowców',
      site: 'naradza się na budowie', camp: 'odpoczywa w Obozowisku', palace: 'czeka na Twój rozkaz', walk: 'w drodze', carry: 'nosi ładunek',
    },
    atAgora: 'czeka na agorze na plac budowy',
    goingTo: 'idzie: ',
    placeSite: 'budowa',
    placeAgora: 'agora',
    statusWaiting: 'czeka na Twój rozkaz',
    statusIdle: 'odpoczywa, czeka na wiadomość',
    statusBusy: 'pracuje',
    alarm: 'Przywódca drużyny czeka na Twój rozkaz w Pałacu.',
    orderLabel: 'Rozkaz',
    stats: { busy: 'przy pracy', waiting: 'czeka na rozkaz', idle: 'odpoczywa' },
    sound: {
      off: 'Dźwięki wyłączone (gong, gdy ktoś czeka w pałacu na Twoją decyzję; trzask ogniska, gdy ktoś przychodzi do obozu)',
      blocked: 'Dźwięki włączone: kliknij w stronę, żeby przeglądarka pozwoliła grać',
      on: 'Dźwięki włączone: gong, gdy ktoś czeka w pałacu na Twoją decyzję; trzask ogniska, gdy ktoś przychodzi do obozu',
    },
    page: {
      emptyTitle: 'Cisza na polach Lakonii',
      labelsTitle: 'Nazwy miejsc i opisy nad wojownikami',
      soundTitle: 'Gong, gdy ktoś czeka w pałacu na Twoją decyzję; trzask ogniska, gdy ktoś przychodzi do obozu',
    },
    // Nazwy miejsc i budowli dają moduły rysunków antyku; te są na wypadek, gdyby moduł się nie wczytał.
    placesFallback: {
      palace: ['Pałac Króla', 'czekają na Twój rozkaz'], archive: ['Biblioteka', 'czytanie i szukanie'], treasury: ['Skarbiec', 'bazy danych'],
      forge: ['Kuźnia', 'pisanie kodu'], scribe: ['Pisarnia', 'teksty i dokumenty'], painter: ['Pracownia malarza', 'grafika i UI'],
      drill: ['Plac ćwiczeń', 'testy i buildy'], camp: ['Obozowisko', 'czekają na Twoją wiadomość'], harbor: ['Przystań', 'git i wdrożenia'], boats: ['Przystań łodzi', 'sieć i przeglądarka'],
    },
    structuresFallback: { fort: 'Twierdza', catapult: 'Machina oblężnicza', trireme: 'Trirema', statue: 'Posąg', theater: 'Teatr', temple: 'Świątynia', stoa: 'Stoa' },
  },
  names: {
    heroes: ['Leonidas', 'Dienekes', 'Gorgo', 'Brasidas', 'Lysander', 'Kyniska', 'Aristodemos', 'Agis', 'Kleomenes', 'Archidamos', 'Pausanias', 'Eurytos', 'Demaratos', 'Chilon', 'Agesilaos', 'Gylippos', 'Kallikrates', 'Arete'],
    helpers: ['Myron', 'Theron', 'Kallias', 'Nikias', 'Timon', 'Phokion', 'Alkman', 'Dorion', 'Lykos', 'Iason', 'Melas', 'Pyrros', 'Sostratos', 'Xanthos', 'Zenon', 'Hippias', 'Doros', 'Ktesias', 'Philon', 'Lamachos'],
  },
  // Jeden projekt = jeden kolor drużyny: tarcze, sztandary, wełna strojów (dye7 w art.js) i flagi budowy. Dwanaście barw
  // o największej różnicy na oko (CIEDE2000 ≥ 26), te same co w classify.mjs i config.local.json.
  team: ['#2563eb', '#a512a5', '#e278aa', '#12a588', '#fa5238', '#f9bb10', '#972030', '#86db06', '#f4f1ea', '#1f2230', '#976820', '#10bbf9'],
  ui: {
    // Ikony statystyk: hełm (hoplici), młot (przy pracy), pieczęć (czeka na rozkaz), ognisko (odpoczywa), pelta (peltaści).
    icons: {
      hero: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 21 C5 10 25 7 27 17 L27 25 L22 26 L22 19 L17 19 L13 26 L6 24 Z" fill="#c99a45" stroke="#6e4a1c" stroke-width="1.2"/><path d="M4 14 C8 2 24 2 28 12 C22 7 10 7 4 14 Z" fill="#a3241f"/></svg>',
      busy: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 27 L20 12" stroke="#7a5230" stroke-width="3" stroke-linecap="round"/><path d="M15 7 L24 4 L28 12 L20 15 Z" fill="#6b6d75" stroke="#2f3036" stroke-width="1"/><circle cx="9" cy="9" r="1.4" fill="#ffd27a"/><circle cx="6" cy="14" r="1" fill="#f6a23a"/></svg>',
      waiting: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="8" width="22" height="14" rx="2" fill="#efe1bd" stroke="#8a6b3c"/><circle cx="5" cy="15" r="3" fill="#d4bb86"/><circle cx="27" cy="15" r="3" fill="#d4bb86"/><circle cx="16" cy="23" r="5.5" fill="#a3201b" stroke="#5e0f0c"/><text x="16" y="26.5" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">!</text></svg>',
      idle: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 27 L23 23 M9 23 L23 27" stroke="#6b4626" stroke-width="3" stroke-linecap="round"/><path d="M11 23 C9 15 16 13 16 5 C20 11 23 15 21 23 Z" fill="#e2672a"/><path d="M13.5 23 C13 18 16.5 16 16.5 11 C19 15 20 18 18.5 23 Z" fill="#f6b13a"/></svg>',
      helper: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 7 Q16 15 28 7 Q26 26 16 27 Q6 26 4 7 Z" fill="#9e2b25" stroke="#7b5634" stroke-width="1.5"/><path d="M16 12 L16 24" stroke="#e8d3a0" stroke-width="1.6"/></svg>',
    },
    // Tarcza drużyny z lambdą w wierszu panelu „Budowy”.
    shield: (c) => `<svg class="shield" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="8.6" fill="${c}" stroke="#c99a45" stroke-width="1.8"/><path d="M-3,3.6 L0,-4 L3,3.6" fill="none" stroke="#f3e5c4" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
  },
});

// Nazwy statusów postaci (core/model-info.js: poor, modest, rich, royal) po spartańsku: karta postaci i legenda.
// Tylko w samym Antyku: Ateny stoją na bazie antyk i dziedziczą jej słowa, a mają zostać przy nazwach rdzenia.
if (document.documentElement.dataset.theme === 'antyk') {
  KISThemes.register('antyk', {
    words: { tiers: { poor: 'periojk', modest: 'hoplita', rich: 'lochagos', royal: 'król' } },
    wordsEn: { tiers: { poor: 'perioikos', modest: 'hoplite', rich: 'lochagos', royal: 'king' } },
    // Malowane materiały słabo się kompresują: wypiek w WebP 0,9 zamiast 1 (różnicy na oko nie widać, bloby ok. o połowę mniejsze).
    // Ziarno wypieku 0,1 zamiast 0,2: malowane faktury i duszki mają już swój detal, pełne ziarno robiło z nich papier ścierny.
    look: {
      bake: { quality: 0.9, grain: 0.1 },
      // Brzeg pod malowaną plażę (textures.js, gr-sand/gr-wetSand): cieńsza, rzadsza piana zamiast grubej białej
      // obwódki, wyraźniejszy mokry pas i jeszcze jeden, turkusowy pas płycizny przy samym brzegu.
      foam: { alpha: [0.3, 0.2], dashes: [[[10, 7, 4, 12, 16, 6], 0.22, 1.5], [[5, 13, 12, 6], 0.15, 2], [[3, 9, 7, 6], 0.2, 1]] },
      wetEdge: [[30, 'rgba(84,66,40,.36)'], [12, 'rgba(70,56,36,.28)']],
      shallows: [[124, 'rgba(44,128,146,.2)'], [80, 'rgba(66,154,166,.24)'], [44, 'rgba(108,186,184,.28)'], [26, 'rgba(118,196,186,.22)'], [12, 'rgba(170,218,200,.26)']],
    },
  });
}
