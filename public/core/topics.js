'use strict';
// Panel „Tematy” (lewy, zwijany): na czym stoisz w każdym projekcie. Na górze „Na czym stoisz” (w każdym projekcie
// checkouty, w których coś się dzieje: gałąź i jej stan, port, sesja) i „Uwaga”, niżej tematy z rejestru
// ~/.claude/stan-repo/tematy.json (prowadzą go sesje Claude Code: „nowy temat: …”, „odkładam to”, „wracam do …”)
// z gałęziami w kolejności scalania, worktree z portem, niezatwierdzonymi zmianami, żywymi sesjami i ostrzeżeniami,
// a na dole „Repozytoria i foldery”: każdy checkout każdego repozytorium. Dane: GET /api/topics (kontrakt:
// .ai/tematy/API.md; serwer czyta Gita z dysku, bez fetch), w Pokazie window.DemoTopics (core/demo-topics.js).
// Silnik mapy (core/app.js) daje hak window.KISMap: tryb danych, sesja na mapie (kolor drużyny, imię, stan), „pokaż na
// mapie” i wspólne zwijanie paneli (ta sama skala w trakcie przesuwania, cała mapa na końcu), a na window zdarzenia
// 'kis:mode' (zmiana źródła danych) i 'kis:live' (strumień serwera znowu połączony). Ten plik wczytuje się przed
// silnikiem i plikami stylu, więc KISMap i THEME bierzemy dopiero w chwili użycia.
// Odświeżanie: przy rozwinięciu i co 15 s, gdy panel jest otwarty (serwer liczy gita najwyżej co 20 s, więc co drugie
// pytanie to sama odpowiedź z pamięci ze świeżym stanem portów); co 120 s, gdy zwinięty (licznik na uchwycie); nic, gdy
// karta jest w tle. Stan portów najwyżej sprzed 5 s także po powrocie do okna lub karty, po najechaniu na port i tuż
// przed otwarciem portu (klik). Ciasny ekran (1101–1499 px): otwarty jest naraz jeden panel boczny — otwarcie Tematów
// zwija Budowy na ten czas, a otwarcie Budów zwija Tematy (KISMap.setSide, zdarzenie 'kis:side').
// Szerokość otwartego panelu (szeroki ekran): przeciągnięcie brzegu #topicsGrip albo uchwytu zwijania w bok, strzałki,
// Home/End, dwuklik albo Enter (domyślna 340 px); zapamiętana w localStorage 'kis-topics-w'. Porty podglądu mają znak
// i słowo stanu z serwera (portUp): działa — odnośnik; nie działa — numer bez odnośnika (klik sprawdza jeszcze raz);
// nie sprawdzono — neutralny odnośnik. W Pokazie porty są przykładowe, bez odnośników.
// Bezpieczeństwo: tekst z rejestru i Gita trafia na stronę tylko przez textContent, odnośniki tylko http/https (nowa
// karta, rel=noopener), ścieżki jako tekst z przyciskiem kopiowania.
(() => {
  const $ = (s) => document.querySelector(s);
  const B = document.body;
  const panel = $('#topicsPanel');
  const tab = $('#toggleTopics');
  const head = $('#topicsHead');
  const box = $('#topicsBody');
  if (!panel || !tab || !head || !box) return;
  const sumEl = $('#topicsSum');
  const cntEl = $('#topicsCount');
  const searchInp = $('#topicsSearch');
  const searchClear = $('#topicsSearchClear');
  const grip = $('#topicsGrip'); // brzeg do przeciągania (szerokość)
  const stage = panel.parentElement; // .stage: siatka bierze szerokość z --tp-open-w

  const KEY = 'kis-topics'; // localStorage: 'open' | 'collapsed'; przy pierwszej wizycie zwinięty
  const W_KEY = 'kis-topics-w'; // localStorage: wybrana szerokość otwartego panelu w px
  const W_DEF = 360; // domyślna szerokość
  const W_MIN = 280;
  const W_MAX = 760; // i najwyżej połowa okna (tak samo przycina ją siatka w style.css)
  const OPEN_MS = 15e3; // odświeżanie przy otwartym panelu
  const SHUT_MS = 120e3; // … i przy zwiniętym (sam licznik na uchwycie)
  const PORT_FRESH_MS = 5e3; // powrót do okna, najechanie na port: świeży stan, gdy ostatnie pytanie jest starsze
  const CLICK_FRESH_MS = 1500; // klik w działający port: starszy stan sprawdzamy przed otwarciem karty
  const PORT_WAIT_MS = 2000; // … ale dłużej nie czekamy (aktywacja użytkownika do window.open trwa ok. 5 s)
  // Przeciąganie za uchwyt zwijania zaczyna się od takiego ruchu w bok; mniej to zwykły klik (zwija panel). Lepiej
  // przesunąć brzeg o 3 px przy drgnięciu ręki niż niechcący zwinąć panel przy próbie chwycenia.
  const TAB_SLOP = 3;
  const WIDE = matchMedia('(min-width: 1101px)'); // trzy kolumny; węziej panel jest blokiem między mapą a Budowami
  // Dwa otwarte panele zostawiłyby mapie najwyżej 820 px (bez minimapy, Kronika na pół mapy): jeden panel naraz.
  const CRAMPED = matchMedia('(min-width: 1101px) and (max-width: 1499px)');
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NEUTRAL = '#a8916a'; // znak tematu bez żywej sesji (przygaszony)
  const DAY = 864e5;

  // ---------- drobiazgi ----------
  const str = (v) => (v == null ? '' : String(v));
  const arr = (v) => (Array.isArray(v) ? v : []);
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const isEn = () => window.KISI18n?.lang === 'en';
  const tr = (pl, en) => (isEn() ? en : pl);
  // Element z atrybutami i dziećmi; tekst zawsze jako węzły tekstowe (nigdy HTML).
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else e.setAttribute(k, v === true ? '' : String(v));
    }
    for (const k of kids.flat()) {
      if (k == null || k === false || k === '') continue;
      e.append(k instanceof Node ? k : document.createTextNode(String(k)));
    }
    return e;
  }
  const sep = () => h('span', { class: 'tp-sep', 'aria-hidden': 'true' }, ' · ');
  // Liczebniki: [1, 2–4, 5+] („1 plik, 3 pliki, 5 plików, 22 pliki”).
  function plural(n, [one, few, many]) {
    const a = Math.abs(n);
    if (a === 1) return one;
    const d = a % 10;
    const t = a % 100;
    return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
  }
  const pad = (n) => String(n).padStart(2, '0');
  const hm = (ts) => {
    const d = new Date(ts);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const dm = (ts) => {
    const d = new Date(ts);
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}${d.getFullYear() !== new Date().getFullYear() ? `.${d.getFullYear()}` : ''}`;
  };
  const midnight = () => new Date().setHours(0, 0, 0, 0);
  // „przed chwilą”, „5 min temu”, „3 h temu”, „wczoraj”, „4 dni temu”, „12.09”.
  function ago(ts) {
    ts = num(ts);
    if (!ts) return '';
    const s = (Date.now() - ts) / 1000;
    const m0 = midnight();
    if (s < 45) return tr('przed chwilą', 'just now');
    if (s < 3600) return `${Math.max(1, Math.round(s / 60))} ${tr('min temu', 'min ago')}`;
    if (ts >= m0) return `${Math.round(s / 3600)} ${tr('h temu', 'h ago')}`;
    if (ts >= m0 - DAY) return tr('wczoraj', 'yesterday');
    const d = Math.round((m0 - new Date(ts).setHours(0, 0, 0, 0)) / DAY);
    return d < 30 ? `${d} ${isEn() ? (d === 1 ? 'day ago' : 'days ago') : `${plural(d, ['dzień', 'dni', 'dni'])} temu`}` : dm(ts);
  }
  // „dziś 18:45”, „wczoraj 22:10”, dalej jak ago().
  function when(ts) {
    ts = num(ts);
    if (!ts) return '';
    const m0 = midnight();
    if (ts >= m0) return `${tr('dziś', 'today')} ${hm(ts)}`;
    if (ts >= m0 - DAY) return `${tr('wczoraj', 'yesterday')} ${hm(ts)}`;
    return ago(ts);
  }
  // Gałąź bez przedrostka typu (feature/, bugfix/…) oraz opcjonalnego prefiksu z ustawień (branchPrefix); pełna nazwa w dymku.
  const shortBranch = (b) => {
    let s = str(b).replace(/^(?:feature|feat|bugfix|fix|hotfix|chore)\//, '');
    const pref = str(window.KIS_CONFIG?.topics?.branchPrefix).trim();
    if (pref && s.startsWith(pref)) s = s.slice(pref.length);
    return s;
  };
  const folder = (p) => str(p).replace(/\/+$/, '').split('/').pop() || str(p);
  const whoText = (w) => {
    const s = str(w).trim();
    const l = s.toLowerCase();
    return l === 'ty' || l === 'you' ? tr('Ty', 'You') : l === 'claude' ? 'Claude' : s;
  };
  // Odnośnik tylko http/https; wszystko inne (ścieżki, file:, javascript:) zostaje tekstem.
  function safeHref(v) {
    try {
      const u = new URL(str(v).trim());
      return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
    } catch (e) {
      return null;
    }
  }
  const validPort = (p) => (Number.isInteger(p) && p > 0 && p < 65536 ? p : null);
  const COLOR = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/i;
  // Kropka w kolorze projektu (config.json → products); kolor sprawdzony wyrażeniem, inaczej neutralna.
  function pdot(color) {
    const dot = h('i', { class: 'tp-pdot', 'aria-hidden': 'true' });
    if (COLOR.test(str(color))) dot.style.background = str(color);
    return dot;
  }

  // Styl mapy (THEME) i hak silnika — oba istnieją dopiero po wczytaniu stylu i core/app.js.
  let THEME = null;
  window.KISBoot?.ready?.then((t) => {
    THEME = t;
    // Start na ciasnym ekranie z zapamiętanymi otwartymi Tematami: Budowy zwijają się na ten czas (bez zapisu i bez
    // animacji), tak jak po otwarciu Tematów kliknięciem; zwinięcie Tematów je przywróci.
    const M = map();
    if (isOpen() && CRAMPED.matches && M?.sideOpen?.()) {
      M.setSide(false, { instant: true });
      swapped = 'side';
    }
    if (isOpen()) render();
    labels();
  });
  const words = () => THEME?.words || {};
  const map = () => window.KISMap || null;
  // Znak drużyny: mała flaga w kolorze jej budowy, taka jak ta, którą niesie główny agent (bez nazwy modelu). Kolor
  // sprawdzamy, więc w SVG nie trafia nic z danych. Klasa .shield daje rozmiar z reguł panelu.
  function shield(color, cls) {
    const c = COLOR.test(str(color)) ? str(color) : NEUTRAL;
    const wrap = h('span', { class: `tp-sign${cls ? ` ${cls}` : ''}`, 'aria-hidden': 'true' });
    const tpl = document.createElement('template');
    tpl.innerHTML = `<svg class="shield" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.6 1.5 V19" stroke="#7a5a2c" stroke-width="1.6" stroke-linecap="round"/><circle cx="3.6" cy="1.7" r="1.4" fill="#c99a45"/><path d="M4.6 3 H19 L16.4 8.2 L19 13.4 H4.6 Z" fill="${c}" stroke="rgba(26,15,6,.55)" stroke-width=".8" stroke-linejoin="round"/></svg>`;
    wrap.append(tpl.content);
    return wrap;
  }
  const statusText = (st) => {
    const W = words();
    return st === 'waiting' ? W.statusWaiting || 'czeka na Twoją decyzję' : st === 'idle' ? W.statusIdle || 'czeka na Twoją wiadomość' : W.statusBusy || 'pracuje';
  };
  const dismissedSessions = new Set(JSON.parse(localStorage.getItem('kis:tp:dismissed-sessions') || '[]'));

  // Żywe sesje z listy (id albo obiekty z API), które są teraz na mapie; bez powtórzeń i bez ukrytych przez użytkownika.
  function liveSessions(list) {
    const M = map();
    const out = [];
    const seen = new Set();
    for (const s of arr(list)) {
      const id = str(typeof s === 'string' ? s : s?.id);
      if (!id || seen.has(id) || dismissedSessions.has(id)) continue;
      seen.add(id);
      let live = null;
      try { live = M?.session?.(id) || null; } catch (e) { live = null; }
      if (live) out.push({ id, color: live.color, name: str(live.name), status: live.status, title: str(live.title || s?.title), vendor: live.vendor || s?.vendor, vscode: !!live.vscode });
    }
    return out;
  }

  // ---------- stan ----------
  let mode = null; // 'live' | 'demo' — z silnika ('kis:mode')
  let data = null; // ostatnia odpowiedź serwera albo dane Pokazu
  let state = 'wait'; // wait | load | ok | missing (serwer bez /api/topics) | error | down
  let errText = '';
  let askedAt = 0; // ostatnie pytanie do serwera
  let gotAt = 0; // z kiedy są pokazane dane
  let asking = null;
  let timer = 0;
  let stale = true; // treść do przebudowania przy najbliższym otwarciu
  let lastHtml = '';
  let pressAt = 0; // wciśnięty przycisk myszy w panelu: lista nie przebudowuje się pod kursorem
  // Rozwinięte: karty tematów (t:<id>), wszystkie uwagi karty (w:<id>), sekcje zwinięte domyślnie (sec:<status>),
  // gałęzie bez tematu (orph:<repo>) i worktree bez tematu i sesji (idle:<repo>).
  const unfolded = new Set();
  // Zwinięcie projektów i ich sekcji (klucze „proj:” i „p:”) pamiętamy w przeglądarce między odświeżeniami.
  const FOLD_KEY = 'kis:tp:fold';
  const keepFold = (k) => k.startsWith('proj:') || k.startsWith('p:');
  try { for (const k of JSON.parse(localStorage.getItem(FOLD_KEY) || '[]')) if (typeof k === 'string' && keepFold(k)) unfolded.add(k); } catch { /* brak pamięci */ }
  const saveFold = () => {
    try { localStorage.setItem(FOLD_KEY, JSON.stringify([...unfolded].filter(keepFold))); } catch { /* brak pamięci */ }
  };
  let shownProjects = []; // [{ key, busy }] z ostatniego widoku projektów — dla „zwiń / rozwiń wszystkie”
  let swapped = null; // ciasny ekran: 'side' — Tematy zwinęły Budowy, 'topics' — Budowy zwinęły Tematy
  let coByPath = new Map(); // ścieżka -> checkout z data.projects (stan gałęzi worktree tematu, port)
  let activeForm = null; // klucz otwartego formularza akcji (np. 'edit:id', 'merge:id', 'close:id', 'wt:/ścieżka')
  let actionBusy = false;
  let actionError = '';
  let searchQuery = ''; // fraza wyszukiwania po nazwie tematu lub fragmencie opisu/notatki/gałęzi
  const PL_FOLD = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };

  const isOpen = () => B.classList.contains('topics-open');

  // ---------- liczniki: uchwyt i nagłówek ----------
  // Ostrzeżenia ogólne: z listy całości te bez tematu (serwer powtarza tam też ostrzeżenia tematów, z polem topic).
  const generalWarnings = (d) => arr(d?.warnings).filter((w) => w && w.text && !w.topic);
  function counts() {
    if (!data || state === 'missing') return null;
    const tps = arr(data.topics);
    const inProgress = num(data.summary?.inProgress) ?? tps.filter((t) => t?.status === 'w-pracy').length;
    // Uwagi to ostrzeżenia (severity „warn”) tematów i ogólne, każde raz; informacje (kolejność scalania, łagodny
    // limit) nie zapalają licznika.
    let warn = 0;
    for (const w of generalWarnings(data)) if (w.severity !== 'info') warn += 1;
    for (const t of tps) for (const w of arr(t?.warnings)) if (w && w.severity !== 'info') warn += 1;
    return { inProgress, warn };
  }
  function counterText(c = counts()) {
    if (!c) return '';
    const wipStr = isEn() ? `${c.inProgress} active` : `${c.inProgress} w pracy`;
    const warnStr = c.warn ? (isEn() ? `${c.warn} ${c.warn === 1 ? 'alert' : 'alerts'}` : `${c.warn} ${plural(c.warn, ['uwaga', 'uwagi', 'uwag'])}`) : '';
    return [wipStr, warnStr].filter(Boolean).join(' · ');
  }
  function renderCounter() {
    const c = counts();
    if (cntEl) {
      const kids = [];
      if (c) {
        kids.push(h('span', {}, isEn() ? `${c.inProgress} active` : `${c.inProgress} w pracy`));
        if (c.warn) kids.push(h('span', { class: 'tt-warn' }, h('i', { class: 'tt-seal' }), isEn() ? `${c.warn} ${c.warn === 1 ? 'alert' : 'alerts'}` : `${c.warn} ${plural(c.warn, ['uwaga', 'uwagi', 'uwag'])}`));
      }
      cntEl.replaceChildren(...kids);
    }
    if (sumEl) sumEl.textContent = mode === 'demo' && c ? `${tr('Pokaz', 'Demo')} · ${counterText(c)}` : counterText(c);
    labels();
  }
  function labels() {
    const open = isOpen();
    const c = counterText();
    const swap = !open && CRAMPED.matches && map()?.sideOpen?.() ? ' — panel Budowy zwinie się na ten czas' : '';
    const label = open ? 'Zwiń panel Tematy' : `Rozwiń panel Tematy${c ? ` (${c})` : ''}${swap}`;
    tab.setAttribute('aria-expanded', String(open));
    tab.setAttribute('aria-label', label);
    // Otwarty panel na szerokim ekranie: uchwyt chwyta też brzeg (przeciągnięcie w bok zmienia szerokość).
    tab.title = open && WIDE.matches && grip ? `${label} · przeciągnij w bok, żeby zmienić szerokość` : label;
    head.setAttribute('aria-expanded', String(open));
    head.title = open ? 'Zwiń panel Tematy' : 'Rozwiń panel Tematy';
    // Na szerokim ekranie nagłówek robi to samo co uchwyt tuż przed nim: jeden przystanek Tab mniej.
    head.tabIndex = WIDE.matches ? -1 : 0;
  }
  WIDE.addEventListener('change', labels);
  CRAMPED.addEventListener('change', labels);

  // ---------- szerokość: przeciąganie brzegu ----------
  // Wybrana szerokość (prefW) idzie do --tp-open-w na .stage; siatka przycina ją do W_MIN – min(W_MAX, pół okna), więc
  // węższe okno zwęża panel, a szersze oddaje mu wybraną szerokość. Przeciąganie myszą: kolumna zmienia się bez przejścia
  // (body.tp-resizing), mapa trzyma skalę od pierwszej zmiany (KISMap.slidePanel z hold), a po puszczeniu brzegu cała
  // mapa płynnie dopasowuje się do nowej szerokości (KISMap.panelDone). Strzałki, Home/End, Enter i dwuklik przesuwają
  // brzeg przejściem siatki, jak zwijanie. Na wąskim ekranie (≤ 1100 px) brzegu nie ma.
  const wMax = () => Math.max(W_MIN, Math.min(W_MAX, Math.floor(innerWidth / 2)));
  const clampW = (w) => Math.round(Math.min(wMax(), Math.max(W_MIN, w)));
  let prefW = W_DEF;
  const shownW = () => clampW(prefW);
  function gripAria() {
    if (!grip) return;
    const w = shownW();
    grip.setAttribute('aria-valuenow', String(w));
    grip.setAttribute('aria-valuemax', String(wMax()));
    grip.setAttribute('aria-valuetext', `${w} px${w === W_DEF ? ' (domyślna)' : ''}`);
  }
  function setWidth(w, save) {
    prefW = Math.round(Math.min(W_MAX, Math.max(W_MIN, w)));
    stage?.style.setProperty('--tp-open-w', `${prefW}px`);
    gripAria();
    if (save) {
      try { localStorage.setItem(W_KEY, String(prefW)); } catch (e) { /* bez zapamiętania */ }
    }
  }
  // Zapamiętana szerokość — przed przywróceniem otwartego panelu niżej, więc panel otwiera się od razu w niej.
  try {
    const v = Number(localStorage.getItem(W_KEY));
    if (v >= W_MIN && v <= W_MAX) setWidth(v, false);
  } catch (e) { /* bez pamięci przeglądarki: domyślna */ }
  gripAria();
  window.addEventListener('resize', gripAria);
  const canResize = () => !!grip && WIDE.matches && isOpen();
  // Brzeg przesuwa się przejściem siatki (jak zwijanie): mapa trzyma skalę, a na końcu dopasowuje się do szerokości.
  function slideTo(w) {
    if (clampW(w) !== shownW()) map()?.slidePanel?.('left');
    setWidth(w, true);
  }
  let drag = null; // { id, x, w, held, want, raf } — wciśnięty wskaźnik na brzegu (albo na uchwycie zwijania)
  let tabDragged = false; // przeciągnięto za uchwyt zwijania: klik po puszczeniu nie zwija panelu
  function dragTo(d, w) {
    if (!d.held) {
      d.held = true;
      map()?.slidePanel?.('left', { hold: true });
    }
    setWidth(w, false);
  }
  // Początek przeciągania z punktu x (przechwyt wskaźnika ustawia wołający).
  function startDrag(id, x) {
    drag = { id, x, w: shownW(), held: false, want: null, raf: 0 };
    B.classList.add('tp-resizing');
  }
  // Ruch wskaźnika: najwyżej jedna zmiana szerokości na klatkę.
  function moveDrag(e) {
    const d = drag;
    if (!d || e.pointerId !== d.id) return;
    d.want = clampW(d.w + e.clientX - d.x);
    if (d.raf) return;
    d.raf = requestAnimationFrame(() => {
      d.raf = 0;
      if (drag !== d || d.want == null) return;
      const w = d.want;
      d.want = null;
      if (w !== shownW()) dragTo(d, w);
    });
  }
  function endDrag(e) {
    const d = drag;
    if (!d || (e && e.pointerId !== d.id)) return;
    drag = null;
    cancelAnimationFrame(d.raf);
    if (d.want != null && d.want !== shownW()) dragTo(d, d.want);
    // Ostatnia szerokość jeszcze bez przejścia (styl policzony przed zdjęciem klasy), potem przejścia wracają.
    if (stage) void getComputedStyle(stage).gridTemplateColumns;
    B.classList.remove('tp-resizing');
    if (d.held) {
      setWidth(prefW, true);
      map()?.panelDone?.();
    }
  }
  if (grip) {
    grip.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !canResize()) return;
      e.preventDefault(); // bez zaznaczania tekstu w trakcie przeciągania
      try { grip.setPointerCapture(e.pointerId); } catch (err) { /* bez przechwytu ruch dochodzi, póki wskaźnik jest nad brzegiem */ }
      startDrag(e.pointerId, e.clientX);
    });
    grip.addEventListener('pointermove', moveDrag);
    grip.addEventListener('pointerup', endDrag);
    grip.addEventListener('pointercancel', endDrag);
    grip.addEventListener('lostpointercapture', endDrag);
    // Uchwyt zwijania leży na środku brzegu i to jego chwyta się najpierw: przy otwartym panelu wciśnięcie i ruch
    // w bok o co najmniej TAB_SLOP px przesuwa brzeg tak samo jak #topicsGrip; bez ruchu to zwykły klik (zwija panel).
    let tabPress = null; // { id, x } — wciśnięty uchwyt, jeszcze bez ruchu w bok
    tab.addEventListener('pointerdown', (e) => {
      tabPress = e.button === 0 && e.isPrimary && !drag && canResize() ? { id: e.pointerId, x: e.clientX } : null;
      // Przechwyt od razu: już pierwszy ruch w bok wychodzi zwykle poza wąski (22 px) uchwyt. Klik bez ruchu dochodzi
      // do uchwytu jak zawsze.
      if (tabPress) {
        try { tab.setPointerCapture(e.pointerId); } catch (err) { /* bez przechwytu ruch dochodzi, póki wskaźnik jest nad uchwytem */ }
      }
    });
    tab.addEventListener('pointermove', (e) => {
      const p = tabPress;
      if (p && e.pointerId === p.id && Math.abs(e.clientX - p.x) >= TAB_SLOP) {
        tabPress = null;
        tabDragged = true;
        startDrag(e.pointerId, p.x);
      }
      moveDrag(e);
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      tab.addEventListener(ev, (e) => {
        tabPress = null;
        endDrag(e);
        // Klik po puszczeniu przychodzi w tym samym zadaniu co pointerup (i go pomijamy); potem uchwyt znowu zwija.
        if (tabDragged) setTimeout(() => { tabDragged = false; }, 0);
      });
    }
    grip.addEventListener('dblclick', () => {
      if (canResize()) slideTo(W_DEF);
    });
    grip.addEventListener('keydown', (e) => {
      if (!canResize() || e.altKey || e.ctrlKey || e.metaKey) return;
      const cur = shownW();
      const step = e.shiftKey ? 80 : 20;
      const to = { ArrowLeft: cur - step, ArrowRight: cur + step, Home: W_MIN, End: wMax(), Enter: W_DEF }[e.key];
      if (to == null) return;
      e.preventDefault();
      if (clampW(to) !== cur || prefW !== clampW(to)) slideTo(clampW(to));
    });
  }

  // ---------- otwieranie i zwijanie ----------
  function setOpen(open, how = {}) {
    if (open === isOpen()) return;
    const M = map();
    // Ciasny ekran, zmiana z ręki (how.user): otwarcie Tematów zwija Budowy na ten czas (bez zapisu wyboru Budów),
    // a zwinięcie Tematów przywraca Budowy, jeśli to one je zwinęły. Oba panele przesuwają się tym samym przejściem.
    if (how.user && M?.setSide) {
      if (open && CRAMPED.matches && M.sideOpen()) {
        M.setSide(false);
        swapped = 'side';
      } else if (!open && swapped === 'side') {
        swapped = null;
        if (!M.sideOpen()) M.setSide(true);
      } else swapped = null;
    }
    // Szeroki ekran: kolumna panelu przesuwa się, a mapa trzyma skalę i na końcu dopasowuje się (core/app.js).
    if (how.animate !== false && WIDE.matches) M?.slidePanel?.('left');
    B.classList.toggle('topics-open', open);
    if (how.save !== false) {
      try { localStorage.setItem(KEY, open ? 'open' : 'collapsed'); } catch (e) { /* bez zapamiętania */ }
    }
    labels();
    if (open) {
      if (stale) render();
      refresh(PORT_FRESH_MS);
    } else schedule();
  }
  tab.addEventListener('click', () => {
    if (tabDragged) {
      tabDragged = false;
      return;
    }
    setOpen(!isOpen(), { user: true });
  });
  head.addEventListener('click', () => {
    const was = isOpen();
    setOpen(!was, { user: true });
    // Zwinięty szeroki panel znika z ekranu: fokus przechodzi na uchwyt.
    if (was && WIDE.matches) tab.focus({ preventScroll: true });
  });
  // Budowy zmienione z ręki (core/app.js, uchwyt Budów). Ciasny ekran: otwarte Budowy zwijają Tematy (zapisane jako
  // zwinięte — po przeładowaniu widać to samo), a zwinięte z powrotem przywracają je, jeśli to one je zwinęły.
  window.addEventListener('kis:side', (e) => {
    const sideOpen = !e.detail?.collapsed;
    if (sideOpen && CRAMPED.matches && isOpen()) {
      setOpen(false);
      swapped = 'topics';
    } else if (!sideOpen && swapped === 'topics') {
      swapped = null;
      setOpen(true);
    } else swapped = null;
    labels();
  });
  // Zapamiętany otwarty panel ustawiamy bez animacji (osobna klasa niż body.no-anim panelu Budowy, więc oba
  // przywrócenia się nie gryzą), zanim silnik dopasuje mapę do szerokości przy starcie.
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* bez pamięci przeglądarki */ }
  if (saved === 'open') {
    B.classList.add('tp-instant');
    setOpen(true, { animate: false, save: false });
    requestAnimationFrame(() => requestAnimationFrame(() => B.classList.remove('tp-instant')));
  } else labels();

  // ---------- dane ----------
  function foldStr(s) {
    return str(s).toLowerCase().replace(/[ąćęłńóśźż]/g, (c) => PL_FOLD[c] || c);
  }
  function normSearch(s) {
    return foldStr(s).trim();
  }
  function matchesQuery(haystack, qNorm) {
    if (!qNorm) return true;
    const hNorm = foldStr(haystack);
    return qNorm.split(/\s+/).filter(Boolean).every((part) => hNorm.includes(part));
  }
  // Podświetlanie szukanych słów w drzewie DOM przez bezpieczne opakowanie węzłów tekstowych w <mark class="tp-hl">.
  function highlightInDom(rootEl, qNorm) {
    if (!qNorm || !rootEl) return;
    const tokens = [...new Set(qNorm.split(/\s+/).filter(Boolean))].sort((a, b) => b.length - a.length);
    if (!tokens.length) return;
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = node.parentElement;
        if (!p || p.closest('input, textarea, select, script, style, .vh, .tp-ord')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const textNodes = [];
    let cur;
    while ((cur = walker.nextNode())) textNodes.push(cur);
    for (const node of textNodes) {
      const orig = node.nodeValue;
      const folded = foldStr(orig);
      const ranges = [];
      for (const tok of tokens) {
        let idx = 0;
        while ((idx = folded.indexOf(tok, idx)) !== -1) {
          ranges.push([idx, idx + tok.length]);
          idx += tok.length;
        }
      }
      if (!ranges.length) continue;
      ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
      const merged = [ranges[0]];
      for (let i = 1; i < ranges.length; i += 1) {
        const prev = merged[merged.length - 1];
        if (ranges[i][0] <= prev[1]) prev[1] = Math.max(prev[1], ranges[i][1]);
        else merged.push(ranges[i]);
      }
      const frag = document.createDocumentFragment();
      let pos = 0;
      for (const [start, end] of merged) {
        if (start > pos) frag.append(document.createTextNode(orig.slice(pos, start)));
        frag.append(h('mark', { class: 'tp-hl' }, orig.slice(start, end)));
        pos = end;
      }
      if (pos < orig.length) frag.append(document.createTextNode(orig.slice(pos)));
      node.parentNode.replaceChild(frag, node);
    }
  }
  function topicMatches(t, qNorm) {
    if (!qNorm) return true;
    const fields = [
      t?.name, t?.id, t?.project, t?.goal, t?.next, t?.waitingFor, t?.who, t?.stack, t?.note,
      t?.clickup?.id, t?.clickup?.status, t?.clickup?.label, t?.clickup?.url,
      t?.worktree?.path, t?.worktree?.branch, t?.worktree?.port ? `:${t.worktree.port}` : '',
      ...arr(t?.branches).flatMap((b) => [b?.name, b?.note]),
      ...arr(t?.materials).flatMap((m) => [m?.label, m?.path, m?.href]),
    ].filter(Boolean).join(' ');
    return matchesQuery(fields, qNorm);
  }
  function checkoutMatches(c, topic, qNorm) {
    if (!qNorm) return true;
    if (topic && topicMatches(topic, qNorm)) return true;
    const fields = [
      c?.branch, c?.path, c?.port ? `:${c.port}` : '',
      c?.clickup?.id, c?.clickup?.status, c?.clickup?.label,
    ].filter(Boolean).join(' ');
    return matchesQuery(fields, qNorm);
  }
  let activeFilter = 'all'; // 'all' | 'active' | 'port' | 'merge' | 'clickup'
  const pillsBar = $('#topicsPills');
  if (pillsBar) {
    if (isEn()) {
      const EN = { all: 'All', active: '🔥 Active', port: '🌐 With port', merge: '⏳ To merge', clickup: 'CU Tasks' };
      pillsBar.querySelectorAll('.tp-pill').forEach((p) => { if (EN[p.dataset.filter]) p.textContent = EN[p.dataset.filter]; });
    }
    pillsBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.tp-pill');
      if (!btn) return;
      activeFilter = btn.dataset.filter || 'all';
      pillsBar.querySelectorAll('.tp-pill').forEach((p) => p.classList.toggle('active', p === btn));
      render();
    });
  }

  function filterPillMatches(t) {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'active') return t?.status === 'w-pracy' || liveSessions(t?.worktree?.sessions).length > 0;
    if (activeFilter === 'port') return Boolean(validPort(t?.worktree?.port));
    if (activeFilter === 'merge') return t?.status === 'czeka-na-kogos' || str(t?.clickup?.status).includes('merge');
    const isCu = window.KIS_CONFIG?.clickupEnabled !== false;
    if (activeFilter === 'clickup' && !isCu) return false;
    return true;
  }

  if (searchInp) {
    const syncSearch = () => {
      searchQuery = searchInp.value || '';
      if (searchClear) searchClear.hidden = !searchQuery;
      render();
    };
    searchInp.addEventListener('input', syncSearch);
    searchInp.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && searchInp.value) {
        e.stopPropagation();
        searchInp.value = '';
        syncSearch();
      }
    });
    searchClear?.addEventListener('click', () => {
      searchInp.value = '';
      syncSearch();
      searchInp.focus();
    });
  }
  const editingInput = () => {
    if (activeForm) return true;
    const ae = document.activeElement;
    return Boolean(ae && box.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT'));
  };
  const demoData = () => {
    try { return window.DemoTopics?.data(Date.now()) || null; } catch (e) { return null; }
  };
  // Wciśnięty przycisk myszy w panelu (najwyżej 1,5 s): przebudowa podmieniłaby element pod kursorem i klik by przepadł
  // — np. gdy odpowiedź na pytanie z najechania na port przychodzi między wciśnięciem a puszczeniem.
  const pressed = () => pressAt > 0 && Date.now() - pressAt < 1500;
  function changed() {
    stale = true;
    renderCounter();
    // W trakcie przeciągania brzegu, pod wciśniętym przyciskiem albo przy otwartym formularzu lista czeka;
    // przebuduje ją puszczenie przycisku, zamknięcie formularza albo najbliższe tyknięcie co 3 s.
    if (isOpen() && !drag && !pressed() && !editingInput()) render();
  }
  // Jedno pytanie naraz; 404 = serwer sprzed panelu (spokojny komunikat, bez ponawiania do ponownego połączenia).
  // Obietnica spełnia się, gdy odpowiedź jest już w panelu (changed) — także dla kolejnych wołań w trakcie pytania.
  function load() {
    if (mode !== 'live') return Promise.resolve();
    if (asking) return asking;
    clearTimeout(timer);
    askedAt = Date.now();
    asking = ask().finally(() => { asking = null; });
    return asking;
  }
  async function ask() {
    await (async () => {
      const ctl = new AbortController();
      const kill = setTimeout(() => ctl.abort(), 20e3);
      try {
        const res = await fetch('/api/topics', { cache: 'no-store', signal: ctl.signal, headers: { Accept: 'application/json' } });
        if (res.status === 404) {
          state = 'missing';
          data = null;
        } else if (!res.ok) {
          let msg = '';
          try { msg = str((await res.json())?.error); } catch (e) { /* odpowiedź bez JSON */ }
          state = 'error';
          errText = msg || `odpowiedź serwera ${res.status}`;
        } else {
          let j = null;
          try { j = await res.json(); } catch (e) { j = null; }
          if (j && typeof j === 'object' && !Array.isArray(j)) {
            data = j;
            state = 'ok';
            errText = '';
            gotAt = Date.now();
          } else {
            state = 'error';
            errText = 'serwer zwrócił niezrozumiałą odpowiedź';
          }
        }
      } catch (e) {
        // Brak połączenia albo przerwane pytanie: zostają ostatnie dane z dopiskiem.
        state = 'down';
      } finally {
        clearTimeout(kill);
      }
    })();
    if (mode !== 'live') return;
    changed();
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (mode !== 'live' || document.hidden || state === 'missing') return;
    const every = isOpen() ? OPEN_MS : SHUT_MS;
    timer = setTimeout(load, Math.max(1e3, askedAt + every - Date.now()));
  }
  // Rozwinięcie panelu i powrót karty z tła: dane starsze niż `age` — od razu, inaczej zwykły rytm.
  function refresh(age) {
    if (mode === 'demo') {
      if (Date.now() - gotAt > 60e3) useDemo();
      return;
    }
    if (mode !== 'live' || document.hidden) return;
    if (state !== 'missing' && Date.now() - askedAt >= age) load();
    else schedule();
  }
  function useDemo() {
    data = demoData();
    state = data ? 'ok' : 'error';
    errText = data ? '' : 'brak przykładowych tematów';
    gotAt = Date.now();
    changed();
  }
  // Powrót karty z tła albo okna przeglądarki (np. z terminala, w którym właśnie włączono albo wyłączono podgląd):
  // otwarty panel bierze stan portów najwyżej sprzed PORT_FRESH_MS (serwer odpowiada z pamięci, ok. 1–3 ms).
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(timer);
    else refresh(isOpen() ? PORT_FRESH_MS : SHUT_MS);
  });
  window.addEventListener('focus', () => { if (isOpen()) refresh(PORT_FRESH_MS); });
  let connects = 0; // połączenia strumienia od ostatniej zmiany trybu (pierwsze to zwykły start)
  window.addEventListener('kis:mode', (e) => {
    mode = e.detail?.mode === 'demo' ? 'demo' : 'live';
    clearTimeout(timer);
    errText = '';
    connects = 0;
    if (mode === 'demo') {
      useDemo();
      return;
    }
    // Prawdziwe gałęzie nigdy nie mieszają się z Pokazem: po powrocie na żywo panel czeka na świeże dane.
    data = null;
    state = 'load';
    askedAt = 0;
    changed();
    load();
  });
  // Strumień serwera połączył się znowu (np. po restarcie usługi): stary serwer mógł zostać zastąpiony nowym,
  // a niedostępny — wrócić.
  window.addEventListener('kis:live', () => {
    connects += 1;
    if (connects > 1 && mode === 'live' && state !== 'ok' && state !== 'load') load();
  });

  // Obsługa Modala dodawania/edycji Celu i Zadania
  const goalModal = $('#goalModal');
  const goalModalForm = $('#goalModalForm');
  const goalModalClose = $('#goalModalClose');
  const goalModalCancel = $('#goalModalCancel');
  const goalModalErr = $('#goalModalErr');
  const hudAddGoal = $('#hudAddGoal');

  function openGoalModal(topic = null) {
    if (!goalModal || !goalModalForm) return;
    const isCu = window.KIS_CONFIG?.clickupEnabled !== false;
    const cuRow = $('#goalModalCuRow');
    if (cuRow) cuRow.hidden = !isCu;

    const titleEl = $('#goalModalTitle');
    if (titleEl) titleEl.textContent = topic ? (topic.name ? `Edytuj: ${topic.name}` : 'Edytuj cel / zadanie') : 'Nowy Cel / Zadanie';

    goalModalForm.elements.topicId.value = topic?.id || '';
    goalModalForm.elements.goal.value = topic?.goal || '';
    goalModalForm.elements.project.value = topic?.project || '';
    goalModalForm.elements.branch.value = topic?.worktree?.branch || topic?.branch || '';
    if (goalModalForm.elements.clickup) {
      goalModalForm.elements.clickup.value = topic?.clickup?.url || topic?.clickup?.id || '';
    }
    goalModalForm.elements.next.value = topic?.next || '';

    if (goalModalErr) {
      goalModalErr.textContent = '';
      goalModalErr.hidden = true;
    }
    goalModal.hidden = false;
    goalModalForm.elements.goal?.focus();
  }

  function closeGoalModal() {
    if (goalModal) goalModal.hidden = true;
  }

  hudAddGoal?.addEventListener('click', () => openGoalModal(null));
  goalModalClose?.addEventListener('click', closeGoalModal);
  goalModalCancel?.addEventListener('click', closeGoalModal);
  goalModal?.addEventListener('click', (e) => {
    if (e.target === goalModal) closeGoalModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && goalModal && !goalModal.hidden) closeGoalModal();
  });

  goalModalForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = goalModalForm.elements.topicId.value.trim();
    const goalVal = goalModalForm.elements.goal.value.trim();
    const projVal = goalModalForm.elements.project.value.trim();
    const branchVal = goalModalForm.elements.branch.value.trim();
    const cuVal = goalModalForm.elements.clickup?.value.trim() || '';
    const nextVal = goalModalForm.elements.next.value.trim();

    if (!goalVal) return;
    const submitBtn = $('#goalModalSubmit');
    if (submitBtn) submitBtn.disabled = true;

    try {
      await runAction({
        action: 'update-topic',
        id: id || undefined,
        name: id ? undefined : (branchVal || goalVal.slice(0, 40)),
        goal: goalVal,
        project: projVal,
        branch: branchVal,
        clickupInput: cuVal,
        next: nextVal,
      });
      closeGoalModal();
    } catch (err) {
      if (goalModalErr) {
        goalModalErr.textContent = String(err?.message || err);
        goalModalErr.hidden = false;
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
  const getSections = () => [
    ['w-pracy', tr('Teraz w pracy', 'In progress'), true],
    ['czeka-na-ciebie', tr('Czeka na Ciebie', 'Waiting for you'), true],
    ['czeka-na-kogos', tr('Czeka na kogoś', 'Waiting for others'), true],
    ['odlozony', tr('Odłożone', 'Parked'), true],
    ['zakonczony', tr('Zakończone', 'Completed'), true],
  ];
  const SECTIONS = getSections();
  const STATUSES = new Set(SECTIONS.map((s) => s[0]));
  const statusOf = (t) => (STATUSES.has(t?.status) ? t.status : 'w-pracy');
  const slugs = new Map();
  // Id elementu (aria-controls) z klucza: tylko bezpieczne znaki i numer, gdy dwa klucze dają ten sam skrót.
  function domId(prefix, key) {
    const k = `${prefix}:${key}`;
    if (!slugs.has(k)) slugs.set(k, `${prefix}-${str(key).replace(/[^\w-]/g, '_').slice(0, 40)}-${slugs.size}`);
    return slugs.get(k);
  }
  function note(text, cls = '') {
    return h('p', { class: `pd-static tp-note${cls ? ` ${cls}` : ''}` }, text);
  }
  // „klucz: wartość” w kształcie wskaźnika planu z panelu Budowy (style ubierają .plan-ind / .pi-k).
  function kv(k, v, who) {
    return h('div', { class: 'plan-ind tp-kv' }, h('span', { class: 'pi-k' }, k), h('span', { class: 'pi-cur' }, v, who ? h('span', { class: 'tp-who' }, ` · ${who}`) : null));
  }
  // Stan portu z serwera (API.md, „Porty podglądu”: portUp — true coś tam nasłuchuje, false nic, null nie sprawdzono;
  // zbiorczo ports.up: port → to samo, ports.checkedAt — kiedy sprawdzono). Stan to cecha portu, a nie checkoutu: gdy
  // obiekt go nie niesie, bierzemy go z ports.up albo z innego miejsca odpowiedzi z tym samym portem (build()).
  let upByPort = new Map();
  let portsAt = 0;
  const portUp = (port, v) => (typeof v === 'boolean' ? v : upByPort.get(validPort(port)) ?? null);
  const checking = new Set(); // porty „nie działa” sprawdzane właśnie na życzenie (klik): słowo „sprawdzam…”
  // Port podglądu ze znakiem i słowem stanu: działa — odnośnik http://localhost:<port> (nowa karta; przed otwarciem
  // panel sprawdza stan jeszcze raz, gdy jest starszy niż CLICK_FRESH_MS — openPort); nie działa — numer bez odnośnika
  // do martwej strony, a klik sprawdza od razu jeszcze raz (recheck); nie sprawdzono (np. serwer sprzed sprawdzania
  // portów) — neutralny odnośnik, który nie udaje „działa”. Pokaz: przykładowe porty, znak i słowo bez odnośnika.
  // where — folder worktree do dymka (nazwa folderu nie udaje wtedy gałęzi).
  function portLink(port, up, k, where) {
    const p = validPort(port);
    if (!p) return null;
    const url = `http://localhost:${p}`;
    const at = where ? ` · ${str(where)}` : '';
    const checked = portsAt && up != null ? ` (sprawdzono ${hm(portsAt)})` : '';
    const cls = up === true ? 'up' : up === false ? 'down' : 'unk';
    const busy = up === false && mode !== 'demo' && checking.has(p);
    const word = up === true ? tr('działa', 'up') : up === false ? (busy ? tr('sprawdzam…', 'checking…') : tr('nie działa', 'down')) : tr('nie sprawdzono', 'unchecked');
    const kids = [h('i', { class: 'tp-pst', 'aria-hidden': 'true' }), h('span', { class: 'tp-pn' }, `:${p}`), h('span', { class: 'tp-pword' }, word)];
    if (mode === 'demo') return h('span', { class: `tp-port ${cls} demo`, title: `Pokaz — przykładowy port ${p} (${word}); tu nic się nie otwiera`, 'data-k': k }, kids);
    if (up === false) {
      return h('button', { type: 'button', class: 'tp-port down', 'data-act': 'recheck', 'data-port': p, 'data-k': k, 'aria-busy': busy ? 'true' : null,
        title: `Port ${p}: nic tu teraz nie nasłuchuje${checked} — podgląd nie działa · kliknij, żeby sprawdzić jeszcze raz${at}` },
      kids, h('span', { class: 'vh' }, busy ? ' — sprawdzam' : ' — sprawdź jeszcze raz'));
    }
    const old = !portsAt && data && !data.ports ? ' (serwer Agent Kingdom sprzed sprawdzania portów)' : '';
    return h('a', { class: `tp-port ${cls}`, href: url, target: '_blank', rel: 'noopener noreferrer', 'data-port': p, 'data-k': k,
      title: `${up === true ? `Port ${p} działa${checked}` : `Nie sprawdzono, czy port ${p} działa${old}`} — otwórz ${url} w nowej karcie${at}` }, kids);
  }
  const COPY_SVG = '<svg class="tp-copy-svg" viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25v-7.5z"/><path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25v-7.5zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25h-7.5z"/></svg>';
  const TERM_SVG = '<svg class="tp-term-svg" viewBox="0 0 16 16" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M0 2.75C0 1.784.784 1 1.75 1h12.5c.966 0 1.75.784 1.75 1.75v10.5A1.75 1.75 0 0 1 14.25 15H1.75A1.75 1.75 0 0 1 0 13.25V2.75zm1.75-.25a.25.25 0 0 0-.25.25v10.5c0 .138.112.25.25.25h12.5a.25.25 0 0 0 .25-.25V2.75a.25.25 0 0 0-.25-.25H1.75zM3.72 5.22a.75.75 0 0 1 1.06 0l2.5 2.5a.75.75 0 0 1 0 1.06l-2.5 2.5a.75.75 0 1 1-1.06-1.06L5.69 8 3.72 6.03a.75.75 0 0 1 0-1.06zm5.03 5.53h3.5a.75.75 0 0 1 0 1.5h-3.5a.75.75 0 0 1 0-1.5z"/></svg>';
  const BRANCH_SVG = '<svg class="tp-branch-svg" viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M11.75 2.5a2.25 2.25 0 1 0-1.55 2.15l-.01.35v1.5a1.5 1.5 0 0 1-1.5 1.5H6.5a2.5 2.5 0 0 0-2.5 2.5v.35a2.25 2.25 0 1 0 1.5 0V8a1 1 0 0 1 1-1h2.19a3 3 0 0 0 3-3V5a2.25 2.25 0 0 0 1.06-.35 2.25 2.25 0 0 0-.5-2.15zM3.25 12a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5zm8.5-8.5a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5z"/></svg>';
  const PARK_SVG = '<svg class="tp-act-svg" viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M4.5 3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h1.5a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H4.5zm5.5 0a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h1.5a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H10z"/></svg>';
  const CLOSE_SVG = '<svg class="tp-act-svg" viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M2.5 3.5A1.5 1.5 0 0 1 4 2h8a1.5 1.5 0 0 1 1.5 1.5v1A1.5 1.5 0 0 1 12 6H4a1.5 1.5 0 0 1-1.5-1.5v-1zm1.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h8a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5H4zM3 7.5A.5.5 0 0 1 3.5 7h9a.5.5 0 0 1 .5.5v5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 12.5v-5zm1 .5v4.5a.5.5 0 0 0 .5.5h7a.5.5 0 0 0 .5-.5V8H4z"/></svg>';

  function branchIcon() {
    const span = h('span', { class: 'tp-branch-icon' });
    span.innerHTML = BRANCH_SVG;
    return span;
  }

  function copyBtn(text, k, customTitle) {
    const span = h('span', { class: 'tp-copy-icon' });
    span.innerHTML = COPY_SVG;
    return h('button', {
      type: 'button',
      class: 'tp-icon-btn tp-copy',
      'data-act': 'copy',
      'data-copy': text,
      'data-k': k,
      title: customTitle || `Kopiuj ścieżkę: ${text}`,
      'aria-label': customTitle || `Kopiuj ścieżkę ${text}`,
    }, span);
  }

  function editorBtn(dir, k, topicId, extraCls = '') {
    const ed = window.KISEditors?.active?.() || { name: 'VS Code', shortName: 'VS' };
    const iconSpan = h('span', { class: 'tp-ed-icon' });
    if (ed.svg) iconSpan.innerHTML = ed.svg;
    return h('button', {
      type: 'button',
      class: `tp-icon-btn tp-code ${extraCls}`.trim(),
      'data-act': 'codedir',
      'data-path': dir,
      'data-topic-id': topicId || '',
      'data-k': `${k}:codedir`,
      title: `Otwórz w ${ed.name}: ${dir}`,
      'aria-label': `Otwórz w ${ed.name} folder: ${dir}`,
    }, iconSpan);
  }

  function termBtn(dir, k, topicId) {
    const span = h('span', { class: 'tp-term-icon' });
    span.innerHTML = TERM_SVG;
    return h('button', {
      type: 'button',
      class: 'tp-icon-btn tp-term',
      'data-act': 'termcmd',
      'data-path': dir,
      'data-topic-id': topicId || '',
      'data-k': `${k}:term`,
      title: `Otwórz terminal w tym folderze i pokaż git status (${dir})`,
      'aria-label': `Otwórz terminal z git status w folderze: ${dir}`,
    }, span);
  }
  // Znak i opis stanu gałęzi (API.md: merged | server | in-other-server-branch | local-agreed | unpushed | missing).
  const HOUSE = 'M1.4 6.3 6 2.1l4.6 4.2v4.5H7.5V7.9H4.5v2.9H1.4z';
  const UP = 'M5 10.5V2M1.6 5.2 5 1.8l3.4 3.4';
  function svgMark(cls, d, view) {
    const NS = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', cls);
    s.setAttribute('viewBox', view);
    s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    s.append(p);
    return s;
  }
  // Stan do pokazania: gałąź umówiona jako tylko lokalna, a pod swoją nazwą na serwerze, to „local-pushed” (API.md:
  // ostrzeżenie local-pushed, pole onRemote); serwer bez onRemote — po samym stanie „server”.
  const effState = (x) => (x?.local && (x.onRemote ?? x.state === 'server') ? 'local-pushed' : str(x?.state));
  // Opis stanu: klasa, znak (świeży element przy każdym użyciu), pełny i krótki opis, dymek.
  function stateInfo(st, n) {
    const k = num(n) || 0;
    const commits = k ? `${k} ${isEn() ? (k === 1 ? 'commit' : 'commits') : plural(k, ['commit', 'commity', 'commitów'])}` : tr('commity', 'commits');
    const mk = () => h('i', { class: 'mk' });
    switch (st) {
      case 'merged': return { cls: 'done tp-merged', mark: mk, text: tr('scalona', 'merged'), short: tr('scalona', 'merged'), title: tr('już w głównej gałęzi serwera (weszła do mastera)', 'already merged into remote main branch') };
      case 'base': return {
        cls: 'tp-base', mark: () => h('i', { class: 'tp-ring' }), text: tr('z mastera (bez własnych commitów)', 'from main (0 own commits)'), short: tr('z mastera (0 commitów)', 'from main (0 commits)'),
        title: tr('gałąź odbita z mastera — nie ma jeszcze własnych commitów', 'branched from main — no commits of its own yet'),
      };
      case 'server': return { cls: 'done', mark: mk, text: tr('na serwerze', 'on remote'), short: '', title: tr('na serwerze (stan z ostatniego fetch albo push)', 'on remote (as of last fetch or push)') };
      case 'in-other-server-branch': return { cls: 'done tp-part', mark: mk, text: tr('w innej gałęzi serwera', 'in another remote branch'), short: tr('w innej gałęzi', 'in other branch'), title: tr('commity są na serwerze w innej gałęzi', 'commits are on remote in another branch') };
      case 'local-agreed': return {
        cls: 'tp-local', mark: () => svgMark('tp-house', HOUSE, '0 0 12 12'), text: tr('tylko lokalnie — umówione', 'local only — agreed'), short: tr('tylko lokalnie', 'local only'),
        title: `${tr('celowo tylko lokalnie', 'intentionally local only')}${k ? ` (${commits})` : ''}`,
      };
      case 'local-pushed': return {
        cls: 'tp-up tp-lpushed', mark: () => h('span', { class: 'tp-lp' }, svgMark('tp-house', HOUSE, '0 0 12 12'), svgMark('tp-uparr', UP, '0 0 10 12')),
        text: tr('miała zostać lokalnie — jest na serwerze', 'marked local-only — pushed to remote'), short: tr('lokalna, a na serwerze', 'local, on remote'),
        title: tr('w rejestrze tylko lokalnie, a gałąź o tej nazwie jest na serwerze', 'marked local-only in registry, but exists on remote'),
      };
      case 'unpushed': return {
        cls: 'tp-up', mark: () => h('span', { class: 'tp-arrow' }, svgMark('tp-uparr', UP, '0 0 10 12'), h('b', {}, k ? String(k) : '')),
        text: tr('niewypchnięte', 'unpushed'), short: tr('niewypchnięte', 'unpushed'), title: `${commits} ${tr('poza serwerem', 'unpushed')}`,
      };
      case 'missing': return { cls: 'tp-missing', mark: () => h('i', { class: 'tp-ring' }), text: tr('brak', 'missing'), short: tr('brak', 'missing'), title: tr('tej gałęzi nie ma lokalnie', 'branch does not exist locally') };
      default: return null;
    }
  }
  // mode: 'full' — znak i pełny opis; 'short' — znak i krótkie słowo („na serwerze”: sam znak); 'bare' — sam znak
  // (opis w dymku i dla czytnika ekranu), np. w kolumnie znaków listy gałęzi.
  function stateMark(st, n, extraTitle = '', mode = 'full') {
    const s = stateInfo(st, n);
    if (!s) return null;
    const word = mode === 'full' ? s.text : mode === 'short' ? s.short : '';
    return h('span', { class: `tp-st ${s.cls}`, title: [s.title, extraTitle].filter(Boolean).join(' · ') }, s.mark(),
      word ? h('span', {}, word) : h('span', { class: 'vh' }, s.text));
  }
  // Samo krótkie słowo stanu przy nazwie gałęzi, gdy znak stoi w osobnej kolumnie; „na serwerze” — bez słowa.
  function stateWord(st, n) {
    const s = st === 'server' ? null : stateInfo(st, n);
    return s?.short ? h('span', { class: `tp-sw${s.cls.includes('tp-up') ? ' up' : ''}`, 'aria-hidden': 'true' }, s.short) : null;
  }
  function dirtyLine(d) {
    const files = num(d?.files);
    if (!files) return null;
    return h('div', { class: 'tp-dirty' }, h('i', { class: 'tp-ink', 'aria-hidden': 'true' }), `niezatwierdzone: ${files} ${plural(files, ['plik', 'pliki', 'plików'])}${num(d.lastChangeAt) ? ` · ${when(d.lastChangeAt)}` : ''}`);
  }
  function warnList(list) {
    const ul = h('ul', { class: 'tp-warns' });
    for (const w of arr(list)) {
      const text = str(w?.text);
      if (!text) continue;
      const info = w.severity === 'info';
      ul.append(h('li', { class: info ? 'info' : 'warn' },
        info ? h('i', { class: 'tp-dia', 'aria-hidden': 'true' }) : h('span', { class: 'seal', 'aria-hidden': 'true' }, '!'),
        h('span', {}, h('span', { class: 'vh' }, info ? 'Informacja: ' : 'Uwaga: '), text)));
    }
    return ul.childElementCount ? ul : null;
  }
  const vTag = (v) => (window.vendorTag ? window.vendorTag(v) : (v || 'CLAUDE').toUpperCase());
  function sessionLines(sessions, k) {
    const ed = window.KISEditors?.active?.() || { name: 'VS Code', shortName: 'VS' };
    return sessions.map((s) => {
      const vt = vTag(s.vendor);
      const isAgy = s.vendor === 'antigravity';
      const sEd = isAgy ? (window.KISEditors?.get?.('antigravity') || ed) : ed;
      const acts = [];
      if (s.vscode && map()?.mode?.() === 'live') {
        const edIco = h('span', { class: 'tp-btn-ico' });
        if (sEd.svg) edIco.innerHTML = sEd.svg;
        acts.push(h('button', {
          type: 'button',
          class: `tp-act-btn tp-sess-btn tp-code-btn${s.status === 'waiting' ? ' alarm' : ''}`,
          'data-act': 'code',
          'data-id': s.id,
          'data-k': `${k}:code:${s.id}`,
          title: `Przejdź do okna ${sEd.name} tej sesji`,
          'aria-label': `Otwórz w ${sEd.name}: ${s.name || s.title || 'sesja'}`,
        }, edIco, h('span', { class: 'tp-act-lbl' }, sEd.shortName || (isAgy ? 'AGY' : 'VS'))));
      }
      const mapIco = h('span', { class: 'tp-btn-ico' });
      mapIco.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>';
      acts.push(h('button', {
        type: 'button',
        class: 'tp-act-btn tp-sess-btn tp-show-btn',
        'data-act': 'show',
        'data-id': s.id,
        'data-k': `${k}:show:${s.id}`,
        title: `${tr('Pokaż na mapie', 'Show on map')}: ${s.name || s.title || 'sesja'}`,
        'aria-label': `${tr('Pokaż na mapie', 'Show on map')}: ${s.name || s.title || 'sesja'}`,
      }, mapIco, h('span', { class: 'tp-act-lbl' }, tr('Na mapie', 'On map'))));

      acts.push(h('button', {
        type: 'button',
        class: 'tp-act-btn tp-sess-btn tp-dismiss-btn',
        'data-act': 'dismiss-sess',
        'data-id': s.id,
        'data-k': `${k}:dismiss:${s.id}`,
        title: 'Ukryj tę postać / sesję z panelu',
        'aria-label': `Ukryj sesję ${s.name || s.id}`,
      }, '✕'));

      const hasTask = Boolean(s.title && s.title !== s.name);
      return h('div', { class: 'tp-sess', title: s.title || null },
        h('div', { class: 'tp-sess-main' },
          h('div', { class: 'tp-sess-t' },
            shield(s.color, 'tp-mini'),
            h('span', { class: `v-tag v-${String(s.vendor || 'claude').toLowerCase()}` }, vt),
            ' ',
            h('b', {}, s.name || 'sesja'),
            ` ${statusText(s.status)}`),
          hasTask ? h('div', { class: 'tp-sess-task', title: s.title },
            h('span', { class: 'tp-sess-arrow', 'aria-hidden': 'true' }, '↳'),
            h('span', { class: 'tp-sess-task-txt' }, s.title)) : null),
        h('div', { class: 'tp-sess-acts' }, acts));
    });
  }
  function materials(list, k) {
    const items = arr(list).filter((m) => m && (m.href || m.path || m.label));
    if (!items.length) return null;
    const ul = h('ul', { class: 'tp-mat' });
    items.forEach((m, i) => {
      const label = str(m.label);
      const href = safeHref(m.href);
      // Ścieżka (API: materials[].path; w Pokazie bywa w href) — tekst z przyciskiem kopiowania, nigdy odnośnik.
      const where = str(m.path) || (href ? '' : str(m.href));
      if (href) ul.append(h('li', {}, h('a', { href, target: '_blank', rel: 'noopener noreferrer', title: href, 'data-k': `${k}:mat:${i}` }, label || href)));
      else if (where) ul.append(h('li', {}, label && label !== where ? h('span', { class: 'tp-mlabel' }, `${label}: `) : null, h('span', { class: 'tp-path' }, where), ' ', copyBtn(where, `${k}:copy:${i}`)));
      else ul.append(h('li', {}, label));
    });
    return h('div', { class: 'tp-block' }, cap('Materiały'), ul);
  }
  // Podpis bloku w szczegółach — ten sam znacznik co „następny krok” (style ubierają .plan-ind .pi-k).
  const cap = (text) => h('div', { class: 'plan-ind tp-cap' }, h('span', { class: 'pi-k' }, text));
  // Uwaga przy gałęzi bez powtórzeń: bez stanu umówionej lokalnej („tylko lokalnie — umówione (do testów); nigdy nie
  // wypychać” → „do testów; nigdy nie wypychać”) i bez numeru kolejności z początku („2 · kalendarzyk…” przy 2.).
  const branchNote = (b, i) => {
    let n = str(b.note).trim();
    const st = effState(b);
    if (st === 'local-agreed' || st === 'local-pushed') {
      n = n.replace(/^tylko lokalnie\s*[—–-]?\s*(umówione)?\s*/i, '').replace(/^\(([^)]*)\)\s*[;,]?\s*/, '$1; ').replace(/[;,]\s*$/, '').trim();
    }
    return n.replace(new RegExp(`^${i + 1}\\s*[·.:)]\\s*`), '').trim();
  };
  // Gałęzie w kolejności scalania: numer, znak stanu w osobnej kolumnie (znaki stoją jeden pod drugim), nazwa i słowo
  // stanu (przy „na serwerze” sam znak), przy gałęzi w worktree — port tego checkoutu (albo folder); pod spodem uwaga
  // z rejestru i informacja o kolejności scalania (stack-order) przy gałęzi, której dotyczy.
  function branchList(t, wt, infos, k) {
    const brs = arr(t.branches).filter((b) => b && b.name).slice().sort((a, b) => (num(a.order) ?? 0) - (num(b.order) ?? 0));
    if (!brs.length) return null;
    const ol = h('ol', { class: 'tp-branches' });
    brs.forEach((b, i) => {
      const st = effState(b);
      const meta = [str(b.name), b.tip ? str(b.tip) : '', num(b.at) ? `ostatni commit ${ago(b.at)}` : ''].filter(Boolean).join(' · ');
      const track = [b.upstream ? str(b.upstream) : '', num(b.behind) ? `serwer ma ${b.behind} ${plural(b.behind, ['nowszy commit', 'nowsze commity', 'nowszych commitów'])}` : ''].filter(Boolean).join(' · ');
      const here = str(b.worktree) || (wt?.branch && b.name === wt.branch ? str(wt.path) : '');
      let where = null;
      if (here) {
        const co = coByPath.get(here);
        const own = wt && here === str(wt.path) ? wt : null;
        const port = validPort(co?.port) || validPort(own?.port);
        const up = portUp(port, validPort(co?.port) ? co.portUp : own?.portUp);
        where = port ? portLink(port, up, `${k}:bport:${i}`, here) : h('span', { class: 'tp-bwt', title: here }, `w ${folder(here)}`);
      }
      const note = branchNote(b, i);
      ol.append(h('li', { class: here ? 'here' : null },
        h('span', { class: 'tp-ord', 'aria-hidden': 'true' }, String(i + 1)),
        stateMark(st, b.unpushed, track, 'bare') || h('span', {}),
        h('span', { class: 'tp-bline' }, h('span', { class: 'tp-bn', title: meta }, shortBranch(b.name)), stateWord(st, b.unpushed), where),
        note ? h('span', { class: 'tp-bnote' }, note) : null,
        arr(infos).filter((w) => w.branch === b.name).map((w) => h('span', { class: 'tp-bnote tp-order' }, h('i', { class: 'tp-dia', 'aria-hidden': 'true' }), str(w.text)))));
    });
    return h('div', { class: 'tp-block' }, cap('Gałęzie w kolejności scalania'), ol);
  }
  function details(t, id, open, compact, k) {
    const wt = t.worktree && typeof t.worktree === 'object' ? t.worktree : null;
    // Informacje (kolejność scalania) są tu, przy gałęziach, a nie na karcie; te bez znanej gałęzi — pod listą.
    const infos = arr(t.warnings).filter((w) => w && w.text && w.severity === 'info');
    const names = new Set(arr(t.branches).map((b) => b?.name));
    const loose = infos.filter((w) => !w.branch || !names.has(w.branch));
    const d = h('div', { class: 'tp-det', id, hidden: !open },
      compact && t.next ? kv('następny krok', str(t.next), whoText(t.who)) : null,
      compact && t.waitingFor ? kv('czeka na', str(t.waitingFor)) : null,
      branchList(t, wt, infos, k),
      loose.length ? warnList(loose) : null,
      t.stack ? kv('stoi na', str(t.stack)) : null,
      t.note ? h('p', { class: 'tp-notatka' }, str(t.note)) : null,
      materials(t.materials, k));
    // Ścieżka worktree (albo repozytorium) jako tekst z przyciskiem kopiowania.
    const where = wt?.path ? ['worktree', str(wt.path), wt.exists === false] : t.repo ? ['repozytorium', str(t.repo), false] : null;
    if (where) {
      d.append(h('div', { class: 'plan-ind tp-kv tp-wt' }, h('span', { class: 'pi-k' }, where[0]),
        h('span', { class: 'pi-cur' }, h('span', { class: 'tp-path' }, where[1]), ' ', where[2] ? h('span', { class: 'tp-gone' }, '(folderu nie ma) ') : null,
          copyBtn(where[1], `${k}:copy:${where[0]}`))));
    }
    const dates = [num(t.startedAt) ? `${tr('od', 'since')} ${dm(t.startedAt)}` : '', num(t.changedAt) ? `${tr('zmieniono', 'changed')} ${ago(t.changedAt)}` : ''].filter(Boolean).join(' · ');
    if (dates) d.append(h('div', { class: 'tp-dates' }, dates));
    return d;
  }
  // Gałąź, na której stoi worktree tematu, z jej stanem i portem podglądu (folder worktree jest w dymku portu i w
  // szczegółach — jego nazwa nie udaje gałęzi). Stan z gałęzi tematu, a gdy jej tam nie ma — z checkoutu.
  function wtBranchLine(t, wt, k) {
    if (!wt || !(wt.branch || wt.detached)) return null;
    const c = coByPath.get(str(wt.path)) || null;
    const b = wt.branch ? arr(t.branches).find((x) => x && x.name === wt.branch) || c : null;
    const name = wt.branch
      ? h('span', { class: 'tp-bn', title: [str(wt.branch), str(wt.head)].filter(Boolean).join(' · ') }, shortBranch(wt.branch))
      : h('span', { class: 'tp-bn', title: 'odłączony HEAD' }, `odłączony HEAD ${str(wt.head)}`);
    return h('div', { class: 'plan-ind tp-kv tp-cur' }, h('span', { class: 'pi-k' }, tr('gałąź', 'branch')),
      h('span', { class: 'pi-cur' }, branchIcon(), ' ', name, b ? stateMark(effState(b), b.unpushed, '', 'short') : null, portLink(wt.port, portUp(wt.port, wt.portUp), `${k}:port`, wt.path)));
  }
  // Karta tematu: nazwa (przycisk rozwijający szczegóły), projekt z kropką w jego kolorze, gałąź worktree ze stanem
  // i portem, następny krok, uwagi (najwyżej dwie, reszta pod „jeszcze N”), żywe sesje z „pokaż na mapie”;
  // szczegóły: gałęzie z kolejnością scalania, „stoi na”, notatka, materiały, ścieżka, daty.
  // Plakietka ClickUp (link do zadania + status taska w ClickUpie).
  function clickupBadge(cu, k) {
    if (!cu || typeof cu !== 'object') return null;
    const id = str(cu.id) || 'ClickUp';
    const st = str(cu.status);
    const label = str(cu.label);
    const href = safeHref(cu.url);
    const title = [id, st ? `status: ${st}` : '', label, href || ''].filter(Boolean).join(' · ');
    const kids = [
      h('span', { class: 'tp-cu-id' }, id),
      st ? h('span', { class: 'tp-cu-st' }, ` · ${st}`) : null,
    ];
    if (href && mode !== 'demo') {
      return h('a', { class: 'plan-btn tp-cu', href, target: '_blank', rel: 'noopener noreferrer', 'data-k': k, title: `Otwórz w ClickUp: ${title}` }, kids, h('span', { class: 'tp-cu-arr', 'aria-hidden': 'true' }, ' ↗'));
    }
    return h('span', { class: 'plan-btn tp-cu', title, 'data-k': k }, kids);
  }
  // Podsumowanie fizycznego stanu gałęzi na karcie tematu (widoczne od razu, gdy temat ma więcej niż 1 gałąź
  // albo nie pokazuje już tej jedynej gałęzi w wierszu worktree).
  function branchSummaryLine(t, hasWtLine) {
    const brs = arr(t.branches).filter((b) => b && b.name);
    if (!brs.length) return null;
    const nonLocal = brs.filter((b) => !b.local);
    const merged = nonLocal.filter((b) => b.state === 'merged');
    const base = nonLocal.filter((b) => b.state === 'base');
    const server = nonLocal.filter((b) => b.state === 'server' || b.state === 'in-other-server-branch');
    const unpushed = brs.filter((b) => effState(b) === 'unpushed');
    if (nonLocal.length > 0 && merged.length === nonLocal.length && !unpushed.length) {
      return h('div', { class: 'plan-ind tp-kv tp-bsum tp-bsum-done' },
        h('span', { class: 'pi-k' }, 'stan gita'),
        h('span', { class: 'pi-cur' }, stateMark('merged', 0, '', 'bare'), ` wszystkie gałęzie (${merged.length}/${nonLocal.length}) w masterze — na produkcji`));
    }
    // Jeśli temat ma tylko 1 gałąź i jest ona już pokazana wyżej w wierszu „gałąź”, nie dublujemy jej stanu.
    if (hasWtLine && brs.length === 1) return null;
    const parts = [];
    if (merged.length) parts.push(`${merged.length} w masterze`);
    if (server.length) parts.push(`${server.length} na serwerze (czeka na merge)`);
    if (unpushed.length) parts.push(`${unpushed.length} niewypchnięta`);
    if (base.length) parts.push(`${base.length} świeża z mastera (0 własnych commitów)`);
    const localCount = brs.filter((b) => b.local).length;
    if (localCount) parts.push(`${localCount} tylko lokalnie`);
    if (!parts.length) return null;
    return h('div', { class: 'plan-ind tp-kv tp-bsum' },
      h('span', { class: 'pi-k' }, `gałęzie (${brs.length})`),
      h('span', { class: 'pi-cur' }, parts.join(' · ')));
  }
  // Wiersz przycisków akcji tematu z podziałem na wiersz narzędziowy (VS Code / Port / Gałąź) i wiersz zarządzania statusem.
  function topicActions(t, wt, sessions, k, compact) {
    const id = str(t.id);
    const navItems = [];
    const statusItems = [];
    let closeBtn = null;

    if (!sessions.some((s) => s.vscode)) {
      const dir = wt?.path && wt.exists !== false ? str(wt.path) : str(t.repo);
      if (dir.startsWith('/') && map()?.mode?.() === 'live') {
        navItems.push(editorBtn(dir, k, id, 'tp-act-primary'));
        navItems.push(termBtn(dir, k, id));
        navItems.push(copyBtn(dir, `${k}:copypath`, 'Kopiuj ścieżkę folderu'));
      }
    }
    if (wt?.port) {
      const p = validPort(wt.port);
      if (p) {
        const up = portUp(p, wt.portUp);
        navItems.push(portLink(p, up, `${k}:navport`, wt.path));
      }
    }

    if (mode === 'live' && id) {
      const fkEdit = `edit:${id}`;
      const fkMerge = `merge:${id}`;
      const fkClose = `close:${id}`;
      const hasWt = Boolean(wt?.path && wt.exists !== false);
      const nonLocal = arr(t.branches).filter((b) => b && !b.local);
      const allMerged = nonLocal.length > 0 && nonLocal.every((b) => b.state === 'merged');
      const isCu = window.KIS_CONFIG?.clickupEnabled !== false;
      statusItems.push(h('button', {
        type: 'button', class: 'plan-btn tp-act-btn',
        'data-act': 'modal-edit', 'data-id': id, 'data-k': `${k}:fedit`,
        title: isCu ? tr('Ustaw lub zmień link ClickUp, cel albo projekt tematu', 'Set or edit ClickUp link, Goal, or project') : tr('Ustaw lub zmień cel albo projekt tematu', 'Set or edit Goal or project'),
      }, t.goal ? tr('📝 Cel', '📝 Goal') : tr('📝 + Cel', '📝 + Goal')));
      if (isCu && !compact && t.status !== 'zakonczony' && t.status !== 'czeka-na-kogos' && !allMerged) {
        statusItems.push(h('button', {
          type: 'button', class: `plan-btn tp-act-btn${activeForm === fkMerge ? ' on' : ''}`,
          'data-act': 'form', 'data-form': fkMerge, 'data-k': `${k}:fmerge`,
          title: tr('Oznacz temat jako przekazany do merge i powiąż z zadaniem w ClickUpie', 'Mark topic as handed over for merge and link with ClickUp'),
        }, tr('⏩ Do merge', '⏩ To merge')));
      }
      if (t.status !== 'odlozony' && t.status !== 'zakonczony') {
        statusItems.push(h('button', {
          type: 'button', class: 'plan-btn tp-act-btn tp-act-park',
          'data-act': 'park-topic', 'data-id': id, 'data-k': `${k}:park`,
          disabled: actionBusy ? true : null,
          title: tr('Odłóż temat na później (przenieś do sekcji Odłożone)', 'Park topic for later (move to Parked)'),
        }, tr('⏸ Odłóż', '⏸ Park')));
      } else {
        statusItems.push(h('button', {
          type: 'button', class: 'plan-btn tp-act-btn tp-act-resume',
          'data-act': 'resume-topic', 'data-id': id, 'data-k': `${k}:resume`,
          disabled: actionBusy ? true : null,
          title: tr('Wznów pracę nad tematem (przenieś do Teraz w pracy)', 'Resume work on topic (move to In progress)'),
        }, tr('▶ Wznów', '▶ Resume')));
      }
      if (t.status === 'zakonczony') {
        if (!t.archived) {
          statusItems.push(h('button', {
            type: 'button', class: 'plan-btn tp-act-btn tp-act-archive',
            'data-act': 'archive-topic', 'data-id': id, 'data-k': `${k}:arch`,
            disabled: actionBusy ? true : null,
            title: 'Schowaj ten temat do archiwum (nie obciąża listy)',
          }, '📦 Zarchiwizuj'));
        } else {
          statusItems.push(h('button', {
            type: 'button', class: 'plan-btn tp-act-btn tp-act-unarchive',
            'data-act': 'unarchive-topic', 'data-id': id, 'data-k': `${k}:unarch`,
            disabled: actionBusy ? true : null,
            title: 'Przywróć ten temat z archiwum do widocznych zakończonych',
          }, '📦 Przywróć'));
        }
      }
      if (t.status !== 'zakonczony' || hasWt) {
        closeBtn = h('button', {
          type: 'button', class: `plan-btn tp-act-btn tp-act-danger${allMerged ? ' ready' : ''}${activeForm === fkClose ? ' on' : ''}`,
          'data-act': 'form', 'data-form': fkClose, 'data-k': `${k}:fclose`,
          title: hasWt ? tr('Zapisz stan dla potomnych, zamknij temat i posprzątaj worktree', 'Save posterity note, close topic, and clean up worktree') : tr('Zamknij i zarchiwizuj temat w Zakończonych', 'Close and archive topic in Completed'),
        }, hasWt ? (allMerged ? tr('✓ Usuń worktree', '✓ Remove worktree') : tr('✕ Zamknij worktree', '✕ Close worktree')) : tr('✕ Zamknij', '✕ Close'));
      }
    }

    if (!navItems.length && !statusItems.length && !closeBtn) return null;
    const rows = [];
    if (navItems.length) {
      const bName = wt?.branch ? shortBranch(wt.branch) : '';
      rows.push(h('div', { class: 'tp-acts-row' },
        h('div', { class: 'tp-acts-group' }, navItems),
        bName ? h('span', { class: 'tp-bwt', title: wt?.branch }, branchIcon(), ' ', bName) : null));
    }
    if (statusItems.length || closeBtn) {
      rows.push(h('div', { class: 'tp-acts-row' },
        h('div', { class: 'tp-acts-group' }, statusItems),
        closeBtn));
    }
    return h('div', { class: 'tp-acts' }, rows);
  }
  function topicFormBox(t, wt, k) {
    const id = str(t.id);
    if (!id || mode !== 'live') return null;
    const fkEdit = `edit:${id}`;
    const fkMerge = `merge:${id}`;
    const fkClose = `close:${id}`;
    if (activeForm !== fkEdit && activeForm !== fkMerge && activeForm !== fkClose) return null;
    const cuVal = str(t.clickup?.url || t.clickup?.id);
    const cuSt = str(t.clickup?.status);
    const errEl = actionError ? h('p', { class: 'tp-form-err' }, actionError) : null;
    if (activeForm === fkEdit) {
      return h('div', { class: 'tp-form', 'data-topic-id': id },
        h('div', { class: 'tp-form-title' }, 'Skrót tematu: Cel (Goal) i ClickUp'),
        h('label', { class: 'tp-flbl' }, 'Cel tematu (Goal — kiedy uznajemy za skończone):',
          h('input', { type: 'text', class: 'tp-finp', name: 'goal', value: str(t.goal), placeholder: 'np. Działające pinezki PDF po stronie klienta i merge do mastera', 'data-k': `${k}:inp:goal` })),
        h('label', { class: 'tp-flbl' }, 'Task w ClickUpie (wklej link https://app.clickup.com/t/… lub kod CU-…):',
          h('input', { type: 'text', class: 'tp-finp', name: 'clickupInput', value: cuVal, placeholder: 'np. CU-12345abc albo https://app.clickup.com/t/…', 'data-k': `${k}:inp:cu` })),
        h('div', { class: 'tp-frow' },
          h('label', { class: 'tp-flbl' }, 'Status w ClickUpie:',
            h('input', { type: 'text', class: 'tp-finp', name: 'clickupStatus', value: cuSt, placeholder: 'np. w pracy / do merge / na produkcji', 'data-k': `${k}:inp:cust` })),
          h('label', { class: 'tp-flbl' }, 'Projekt / obszar:',
            h('input', { type: 'text', class: 'tp-finp', name: 'project', value: str(t.project), placeholder: 'np. ShopFlow, StudioPRO, Design System', 'data-k': `${k}:inp:proj` }))),
        h('label', { class: 'tp-flbl' }, 'Następny krok:',
          h('input', { type: 'text', class: 'tp-finp', name: 'next', value: str(t.next), placeholder: 'Co dalej?', 'data-k': `${k}:inp:next` })),
        errEl,
        h('div', { class: 'tp-fbtns' },
          h('button', { type: 'button', class: 'plan-btn tp-fprimary', 'data-act': 'save-edit', 'data-id': id, disabled: actionBusy ? true : null }, actionBusy ? 'Zapisywanie…' : 'Zapisz'),
          h('button', { type: 'button', class: 'plan-btn', 'data-act': 'cancel-form' }, 'Anuluj')));
    }
    if (activeForm === fkMerge) {
      const defRev = str(window.KIS_CONFIG?.topics?.defaultReviewer) || 'reviewer';
      return h('div', { class: 'tp-form', 'data-topic-id': id },
        h('div', { class: 'tp-form-title' }, 'Przekazano do merge / ClickUp'),
        h('label', { class: 'tp-flbl' }, 'Link lub ID taska w ClickUpie:',
          h('input', { type: 'text', class: 'tp-finp', name: 'clickupInput', value: cuVal, placeholder: 'np. CU-12345abc albo link do ClickUpa', 'data-k': `${k}:m:cu` })),
        h('div', { class: 'tp-frow' },
          h('label', { class: 'tp-flbl' }, 'Kto merguje:',
            h('input', { type: 'text', class: 'tp-finp', name: 'who', value: str(t.who) && str(t.who) !== 'ty' ? str(t.who) : defRev, placeholder: `np. ${defRev}`, 'data-k': `${k}:m:who` })),
          h('label', { class: 'tp-flbl' }, 'Status taska CU:',
            h('input', { type: 'text', class: 'tp-finp', name: 'clickupStatus', value: cuSt || 'do merge', 'data-k': `${k}:m:st` }))),
        h('label', { class: 'tp-flbl' }, 'Krótka notatka (opcjonalnie):',
          h('input', { type: 'text', class: 'tp-finp', name: 'note', value: '', placeholder: 'np. Przekazane na ClickUpie, czeka na wydanie do mastera', 'data-k': `${k}:m:note` })),
        errEl,
        h('div', { class: 'tp-fbtns' },
          h('button', { type: 'button', class: 'plan-btn tp-fprimary', 'data-act': 'save-merge', 'data-id': id, disabled: actionBusy ? true : null }, actionBusy ? 'Zapisywanie…' : 'Oznacz jako przekazane do merge'),
          h('button', { type: 'button', class: 'plan-btn', 'data-act': 'cancel-form' }, 'Anuluj')));
    }
    if (activeForm === fkClose) {
      const hasWt = Boolean(wt?.path && wt.exists !== false);
      const dirtyFiles = num(wt?.dirty?.files);
      const unpushedWt = num(wt?.unpushed) || (/lokalne commity/.test(actionError) ? 1 : 0);
      const needForce = Boolean(dirtyFiles || unpushedWt);
      return h('div', { class: 'tp-form', 'data-topic-id': id },
        h('div', { class: 'tp-form-title' }, hasWt ? `Zamknięcie tematu i worktree (${folder(wt.path)})` : 'Zamknięcie i archiwizacja tematu'),
        hasWt ? h('p', { class: 'tp-fhint' }, dirtyFiles
          ? `⚠️ Uwaga: w katalogu worktree są niezatwierdzone zmiany (${dirtyFiles} plików). Aby skasować katalog, zatwierdź zmiany lub zaznacz poniżej opcję wymuszenia (force).`
          : `Skasowanie worktree zatrzyma jego podgląd (port ${wt.port || 'brak'}), usunie bazę testową, skasuje katalog ${wt.path} i zapisze ślad dla potomnych w rejestrze.`) : null,
        hasWt && !dirtyFiles && unpushedWt ? h('p', { class: 'tp-fhint' },
          `Uwaga: na gałęzi są lokalne commity, których nie ma na serwerze${num(wt?.unpushed) ? ` (${num(wt.unpushed)})` : ''}. Usunięcie katalogu worktree nie kasuje gałęzi — commity zostają w repozytorium. Zaznacz wymuszenie, jeśli to ma być tylko lokalna gałąź, albo najpierw wypchnij.`) : null,
        hasWt && needForce ? h('label', { class: 'tp-flbl tp-force-wrap' },
          h('input', { type: 'checkbox', name: 'force', value: '1' }),
          'Wymuś usunięcie (skasuj katalog mimo niezatwierdzonych zmian lub niewypchniętych commitów)') : null,
        h('label', { class: 'tp-flbl' }, 'Notatka dla potomnych (opcjonalnie — zapisze się w historii tematu):',
          h('input', { type: 'text', class: 'tp-finp', name: 'note', value: '', placeholder: 'np. Zmergowane do mastera, wdrożone na produkcję', 'data-k': `${k}:c:note` })),
        errEl,
        h('div', { class: 'tp-fbtns' },
          hasWt ? h('button', {
            type: 'button', class: 'plan-btn tp-fprimary tp-fdanger',
            'data-act': 'do-close-wt', 'data-id': id, 'data-path': str(wt.path),
            disabled: actionBusy ? true : null,
          }, actionBusy ? 'Sprzątanie worktree…' : (needForce ? 'Zamknij temat i usuń worktree (zaznacz wymuszenie)' : 'Zamknij temat i usuń worktree')) : null,
          hasWt && t.status !== 'zakonczony' ? h('button', {
            type: 'button', class: 'plan-btn',
            'data-act': 'do-close-wt', 'data-id': id, 'data-path': str(wt.path), 'data-keep': '1',
            disabled: actionBusy ? true : null,
          }, 'Usuń sam worktree (zostaw temat)') : null,
          h('button', {
            type: 'button', class: `plan-btn${hasWt ? '' : ' tp-fprimary'}`,
            'data-act': 'do-close-topic', 'data-id': id, disabled: actionBusy ? true : null,
          }, actionBusy ? 'Zamykanie…' : (hasWt ? 'Tylko zamknij temat (zostaw worktree)' : 'Zamknij i przenieś do Zakończonych')),
          h('button', {
            type: 'button', class: 'plan-btn tp-act-danger',
            'data-act': 'delete-topic', 'data-id': id, 'data-with-wt': hasWt ? '1' : '0',
            disabled: actionBusy ? true : null,
            title: 'Całkowicie usuń temat z rejestru tematy.json',
            style: 'margin-left:auto;',
          }, '🗑 Usuń z rejestru'),
          h('button', { type: 'button', class: 'plan-btn', 'data-act': 'cancel-form' }, 'Anuluj')));
    }
    return null;
  }
  function topicCard(t, compact, qNorm = '') {
    const id = str(t.id) || str(t.name);
    const k = `t:${id}`;
    const wt = t.worktree && typeof t.worktree === 'object' ? t.worktree : null;
    // Gdy szukamy frazy, która występuje w szczegółach (notatce, gałęziach, materiałach) lub w zwiniętej sekcji —
    // automatycznie rozwijamy szczegóły karty, żeby podświetlona fraza była od razu widoczna.
    const detailText = [
      t?.stack, t?.note,
      ...arr(t?.branches).flatMap((b) => [b?.name, b?.note]),
      ...arr(t?.materials).flatMap((m) => [m?.label, m?.path, m?.href]),
      compact ? t?.next : '', compact ? t?.waitingFor : '',
    ].filter(Boolean).join(' ');
    const openBySearch = Boolean(qNorm && matchesQuery(detailText, qNorm));
    const open = unfolded.has(k) || openBySearch;
    const detId = domId('tpd', id);
    const sessions = liveSessions(t.sessions);
    const meta = h('div', { class: 'meta tp-card-meta' });
    if (t.project) meta.append(h('span', { class: 'tp-proj-pill' }, pdot(t.color), str(t.project)));
    const cu = clickupBadge(t.clickup, `${k}:cu`);
    if (cu) meta.append(cu);
    const line = wtBranchLine(t, wt, k);
    // Worktree bez gałęzi (zwykły folder albo folderu nie ma): nazwa folderu z portem w wierszu projektu.
    if (wt?.path && !line) {
      meta.append(h('span', { class: 'tp-wtname', title: str(wt.path) }, folder(wt.path)));
      const pl = portLink(wt.port, portUp(wt.port, wt.portUp), `${k}:port`, wt.path);
      if (pl) meta.append(' ', pl);
    }
    if (compact && num(t.changedAt)) meta.append(h('span', { class: 'tp-ago-tag' }, `${tr('zmieniono', 'changed')} ${ago(t.changedAt)}`));
    // Pomijamy ostrzeżenie unpushed-unmarked dla gałęzi, która stoi w worktree i już pokazuje „↑N niewypchnięte” w wierszu GAŁĄŹ.
    const rawWarns = arr(t.warnings).filter((w) => {
      if (!w || !w.text || w.severity === 'info') return false;
      if (line && w.kind === 'unpushed-unmarked' && wt?.branch && w.branch === wt.branch) return false;
      return true;
    });
    const warns = [...(t.error ? [{ severity: 'warn', text: `nie udało się odczytać repozytorium tematu: ${str(t.error)}` }] : []), ...rawWarns];
    const wk = `w:${id}`;
    const allWarns = unfolded.has(wk);
    const extra = warns.length - 2;
    const bsum = !compact ? branchSummaryLine(t, Boolean(line)) : null;
    const hasFocusBox = !compact && (t.goal || t.next || t.waitingFor);
    const focusBox = hasFocusBox ? h('div', { class: 'tp-focus-box' },
      t.goal ? kv('cel', str(t.goal)) : null,
      t.next ? kv('następny krok', str(t.next), whoText(t.who)) : null,
      t.waitingFor ? kv('czeka na', str(t.waitingFor)) : null) : null;
    const main = h('div', { class: 'tp-main' },
      h('div', { class: 'tp-card-head' },
        h('h4', {}, h('button', { type: 'button', class: 'tp-name', 'data-act': 'fold', 'data-key': k, 'data-k': k, 'aria-expanded': String(open), 'aria-controls': detId, title: str(t.name) || null }, str(t.name) || '(temat bez nazwy)')),
        meta.childNodes.length ? meta : null),
      focusBox,
      line,
      bsum,
      // Niezatwierdzone zmiany pokazuje ostrzeżenie z serwera; sama linia — tylko gdy go nie ma.
      !compact && wt && !arr(t.warnings).some((w) => w?.kind === 'uncommitted') ? dirtyLine(wt.dirty) : null,
      warnList(allWarns ? warns : warns.slice(0, 2)),
      extra > 0 ? h('button', { type: 'button', class: 'tp-link tp-more', 'data-act': 'fold', 'data-key': wk, 'data-k': wk, 'aria-expanded': String(allWarns) },
        allWarns ? 'zwiń uwagi' : `jeszcze ${extra} ${plural(extra, ['uwaga', 'uwagi', 'uwag'])}`) : null,
      sessionLines(sessions, k),
      details(t, detId, open, compact, k),
      topicActions(t, wt, sessions, k, compact),
      topicFormBox(t, wt, k));
    return h('div', { class: `tp-item${compact ? ' compact' : ''}`, 'data-topic': id, id: domId('tpi', id) },
      h('div', { class: `site-row tp-row${open ? ' on' : ''}`, 'data-act': 'row', 'data-key': k }, shield(sessions[0]?.color, sessions.length ? '' : 'off'), main));
  }
  function section(st, title, fold, list, forceOpen = false, qNorm = '') {
    const k = `sec:${st}`;
    const id = domId('tps', st);
    const open = forceOpen || !fold || unfolded.has(k);
    const sorted = list.slice().sort((a, b) => (num(b.lastActivityAt) ?? num(b.changedAt) ?? 0) - (num(a.lastActivityAt) ?? num(a.changedAt) ?? 0));

    if (st === 'zakonczony') {
      const activeDone = sorted.filter((t) => !t.archived);
      const archivedDone = sorted.filter((t) => t.archived);
      const archOpen = unfolded.has('sec:archived');
      const countLabel = archivedDone.length ? `${activeDone.length} (+${archivedDone.length})` : String(activeDone.length);

      const archBtn = (mode === 'live' && activeDone.length > 0)
        ? h('span', {
            role: 'button',
            tabindex: '0',
            class: 'tp-act-btn tp-arch-all-btn',
            'data-act': 'archive-all-closed',
            title: 'Przenieś wszystkie widoczne zakończone tematy do archiwum',
            'aria-label': 'Zarchiwizuj wszystkie zakończone tematy',
          },
            h('span', { class: 'tp-btn-ico', 'aria-hidden': 'true' }, '📦'),
            h('span', { class: 'tp-act-lbl' }, 'Zarchiwizuj'))
        : null;

      const heading = fold
        ? h('h3', { class: 'tp-sec-bar' },
            h('button', { type: 'button', class: 'tp-fold-btn', 'data-act': 'fold', 'data-key': k, 'data-k': k, 'aria-expanded': String(open), 'aria-controls': id },
              h('span', { class: 'tp-sec-title' }, title),
              archBtn,
              h('span', { class: 'tp-n' }, countLabel)))
        : h('h3', { class: 'tp-sec-bar' }, h('span', { class: 'tp-sec-title' }, title), archBtn, h('span', { class: 'tp-n' }, countLabel));

      const items = [];
      if (activeDone.length) {
        items.push(...activeDone.map((t) => topicCard(t, fold, qNorm)));
      } else if (!archivedDone.length) {
        items.push(h('p', { class: 'none' }, 'Brak zakończonych tematów.'));
      }

      if (archivedDone.length > 0) {
        items.push(h('div', { class: 'tp-arch-block' },
          h('button', {
            type: 'button',
            class: 'tp-fold-btn tp-arch-btn',
            'data-act': 'fold',
            'data-key': 'sec:archived',
            'aria-expanded': String(archOpen),
            title: archOpen ? 'Zwiń archiwum' : 'Rozwiń schowane tematy w archiwum',
          },
            h('span', { class: 'tp-arch-title' }, `📦 Archiwum (${archivedDone.length})`),
            h('span', { class: 'tp-arch-hint' }, archOpen ? 'zwiń' : 'pokaż schowane')),
          archOpen ? h('div', { class: 'tp-list tp-arch-list' }, archivedDone.map((t) => topicCard(t, true, qNorm))) : null));
      }

      return h('section', { class: `tp-sec st-${st}` }, heading, h('div', { class: 'tp-list', id, hidden: !open }, items));
    }

    // Zwinięta sekcja mówi, ile ma uwag — licznik na uchwycie liczy je także tutaj.
    const nWarn = fold ? list.reduce((n, t) => n + arr(t.warnings).filter((w) => w && w.severity !== 'info').length, 0) : 0;
    const heading = fold
      ? h('h3', { class: 'tp-sec-bar' }, h('button', { type: 'button', class: 'tp-fold-btn', 'data-act': 'fold', 'data-key': k, 'data-k': k, 'aria-expanded': String(open), 'aria-controls': id },
        h('span', { class: 'tp-sec-title' }, title),
        h('span', { class: 'tp-n' }, String(list.length)),
        nWarn ? h('span', { class: 'tp-fold-warn' }, h('span', { class: 'seal', 'aria-hidden': 'true' }, '!'), `${nWarn} ${plural(nWarn, ['uwaga', 'uwagi', 'uwag'])}`) : null))
      : h('h3', { class: 'tp-sec-bar' }, h('span', { class: 'tp-sec-title' }, title), h('span', { class: 'tp-n' }, String(list.length)));
    return h('section', { class: `tp-sec st-${st}` }, heading, h('div', { class: 'tp-list', id, hidden: !open }, sorted.map((t) => topicCard(t, fold, qNorm))));
  }
  // „Na czym stoisz” (góra panelu): w każdym projekcie checkouty, w których coś się dzieje — główny katalog, żywa
  // sesja, niezatwierdzone zmiany albo temat w toku (nie odłożony, nie zakończony) — i foldery bez Gita z sesją.
  // Worktree, których gałąź jest już scalona do mastera (na produkcji), pokazujemy w wydzielonej podgrupie z przyciskiem
  // „Posprzątaj worktree” (zapisuje stan dla potomnych w tematy.json i usuwa katalog + podgląd).
  const ACTIVE = new Set(['w-pracy', 'czeka-na-ciebie', 'czeka-na-kogos']);
  function heroSign(live, k) {
    if (!live.length) return shield(null, 'tp-mini off');
    const s = live[0];
    const who = live.map((x) => `${x.name || 'sesja'} ${statusText(x.status)}`).join(', ');
    return h('button', { type: 'button', class: 'tp-hero', 'data-act': 'show', 'data-id': s.id, 'data-k': `${k}:show`, title: `${who} — pokaż na mapie`, 'aria-label': `Pokaż na mapie: ${s.name || s.title || 'sesja'}` }, shield(s.color, 'tp-mini'));
  }
  function hereRow(c, live, topic, repo, multiRepo = false) {
    const k = `here:${str(c.path)}`;
    const files = num(c.dirty?.files);
    const unpushedCount = effState(c) === 'unpushed' ? (num(c.unpushed) || 1) : 0;
    const track = num(c.behind) ? `serwer ma ${c.behind} ${plural(c.behind, ['nowszy commit', 'nowsze commity', 'nowszych commitów'])}` : '';
    const name = c.detached ? `odłączony HEAD ${str(c.head)}` : c.branch ? shortBranch(c.branch) : folder(c.path);
    // W projekcie z kilkoma repozytoriami każde ma swój „główny katalog”: dopisujemy, którego repo to dotyczy.
    const where = c.main ? (multiRepo && repo?.root ? `${tr('główny katalog', 'main folder')} ${folder(repo.root)}` : tr('główny katalog', 'main folder')) : `${tr('w', 'in')} ${folder(c.path)}`;
    const sub = [where, topic ? str(topic.name) : ''].filter(Boolean).join(' · ');
    const port = portLink(c.port, portUp(c.port, c.portUp), `${k}:port`, c.path);
    const cu = clickupBadge(c.clickup || topic?.clickup, `${k}:cu`);
    const fkWt = `wt:${str(c.path)}`;
    const fkDirty = `dirty:${str(c.path)}`;
    const topicAllMerged = !topic || !arr(topic.branches).some((b) => b && !b.local && b.state !== 'merged');
    const isMergedReady = !c.main && c.exists !== false && !files && effState(c) === 'merged' && topicAllMerged;
    const canManageWt = mode === 'live' && !c.main && c.exists !== false;
    const hasVsCode = live.some((s) => s.vscode);
    const rowActs = [];
    if (mode === 'live' && !hasVsCode && str(c.path).startsWith('/')) {
      rowActs.push(editorBtn(str(c.path), `${k}:code`, topic?.id, 'tp-hbtn'));
      rowActs.push(termBtn(str(c.path), `${k}:term`, topic?.id));
    }
    if (cu) rowActs.push(cu);
    if (mode === 'live' && topic && ACTIVE.has(statusOf(topic))) {
      const parkIcon = h('span', { class: 'tp-btn-ico' });
      parkIcon.innerHTML = PARK_SVG;
      rowActs.push(h('button', {
        type: 'button', class: 'plan-btn tp-act-btn tp-act-park tp-hbtn',
        'data-act': 'park-topic', 'data-id': str(topic.id), 'data-k': `${k}:park`,
        disabled: actionBusy ? true : null,
        title: 'Odłóż ten temat na później (przenieś do sekcji Odłożone)',
      }, parkIcon, h('span', { class: 'tp-act-lbl' }, 'Odłóż')));
    }
    if (canManageWt) {
      const closeIcon = h('span', { class: 'tp-btn-ico' });
      closeIcon.innerHTML = CLOSE_SVG;
      rowActs.push(h('button', {
        type: 'button', class: `plan-btn tp-act-btn tp-act-close${isMergedReady ? ' ready' : ''} tp-hbtn${activeForm === fkWt ? ' on' : ''}`,
        'data-act': 'form', 'data-form': fkWt, 'data-k': `${k}:clean`,
        title: isMergedReady
          ? 'Gałąź jest już w masterze — zapisz ślad w rejestrze, wyłącz podgląd i skasuj worktree'
          : 'Zamknij temat i/lub posprzątaj worktree (zapisuje stan dla potomnych w tematy.json)',
      }, closeIcon, h('span', { class: 'tp-act-lbl' }, isMergedReady ? 'Posprzątaj worktree' : 'Zamknij / worktree')));
    }
    // Główny katalog na gałęzi, która jest już w gałęzi głównej serwera: katalogu nie kasujemy, tylko wracamy na
    // gałąź główną, usuwamy scaloną gałąź lokalną i zamykamy jej temat (akcja finish-main-branch).
    const mainName = str(repo?.mainBranch) || 'master';
    const fkMain = `main:${str(c.path)}`;
    const canFinishMain = mode === 'live' && c.main && c.exists !== false && !c.detached && c.branch
      && shortBranch(c.branch) !== mainName && effState(c) === 'merged';
    if (canFinishMain) {
      rowActs.push(h('button', {
        type: 'button', class: `plan-btn tp-act-btn tp-act-close ready tp-hbtn${activeForm === fkMain ? ' on' : ''}`,
        'data-act': 'form', 'data-form': fkMain, 'data-k': `${k}:finish`,
        title: `Gałąź jest już w ${mainName}: wróć na ${mainName}, usuń gałąź lokalną${topic ? ' i zamknij temat' : ''}`,
      }, `✓ Zamknij: wróć na ${mainName}`));
    }
    const mainBlock = files ? `W katalogu są niezatwierdzone zmiany (${files} ${plural(files, ['plik', 'pliki', 'plików'])}). Zatwierdź je albo odrzuć przed zmianą gałęzi.`
      : live.length ? `W tym katalogu pracuje teraz sesja (${live.map((x) => x.name || 'sesja').join(', ')}). Zmiana gałęzi pod nią namiesza jej w plikach: najpierw ją zakończ.` : '';
    const mainForm = canFinishMain && activeForm === fkMain ? h('div', { class: 'tp-form tp-hform' },
      h('div', { class: 'tp-form-title' }, `Zamknij ${shortBranch(c.branch)}`),
      h('p', { class: 'tp-fhint' }, mainBlock || `Gałąź jest już w ${mainName} na serwerze. Główny katalog przełączę na ${mainName} i pobiorę jego najnowszą wersję, usunę lokalną gałąź ${shortBranch(c.branch)}${topic ? ` i zamknę temat „${str(topic.name)}”` : ''}. Nic nie wysyłam na serwer.`),
      h('label', { class: 'tp-flbl' }, 'Notatka dla potomnych (opcjonalnie):',
        h('input', { type: 'text', class: 'tp-finp', name: 'note', value: '', placeholder: 'np. Wydane na produkcję', 'data-k': `${k}:mainnote` })),
      actionError ? h('p', { class: 'tp-form-err' }, actionError) : null,
      h('div', { class: 'tp-fbtns' },
        h('button', {
          type: 'button', class: 'plan-btn tp-fprimary',
          'data-act': 'do-finish-main', 'data-path': str(c.path), 'data-id': topic ? str(topic.id) : '',
          disabled: (actionBusy || mainBlock) ? true : null,
        }, actionBusy ? 'Zamykanie…' : `Wróć na ${mainName}${topic ? ' i zamknij temat' : ''}`),
        h('button', { type: 'button', class: 'plan-btn', 'data-act': 'cancel-form' }, 'Anuluj'))) : null;
    const ST_TXT = { '??': 'nowy, nieśledzony', UU: 'konflikt', A: 'dodany', D: 'usunięty', M: 'zmieniony', R: 'przeniesiony', C: 'skopiowany' };
    const stText = (st) => {
      const x = str(st);
      if (ST_TXT[x]) return ST_TXT[x];
      const ch = x.replace(/\./g, '')[0] || '';
      return ST_TXT[ch] || 'zmieniony';
    };
    const dirtyForm = activeForm === fkDirty && files ? h('div', { class: 'tp-form tp-hform', 'data-wt-path': str(c.path) },
      h('div', { class: 'tp-form-title' }, `Niezatwierdzone zmiany: ${files} ${plural(files, ['plik', 'pliki', 'plików'])}`),
      h('ul', { class: 'tp-dirty-list' }, arr(c.dirty?.list).map((e) => h('li', {},
        h('span', { class: 'tp-dirty-st' }, stText(e.st)), ' ', h('code', {}, str(e.f))))),
      num(c.dirty?.more) ? h('p', { class: 'tp-fhint' }, `…i jeszcze ${c.dirty.more} ${plural(c.dirty.more, ['plik', 'pliki', 'plików'])}`) : null,
      h('p', { class: 'tp-fhint' }, 'Żeby zobaczyć szczegóły zmian: otwórz folder w VS Code (przycisk niżej albo skopiuj polecenie) i wejdź w panel „Source Control”. Z terminala: git diff.'),
      h('div', { class: 'tp-fbtns' },
        h('button', { type: 'button', class: 'plan-btn', 'data-act': 'copy', 'data-copy': `code "${str(c.path)}"`, 'data-k': `${k}:cpcode` }, 'Kopiuj: code „folder”'),
        h('button', { type: 'button', class: 'plan-btn', 'data-act': 'copy', 'data-copy': `cd "${str(c.path)}" && git status && git diff`, 'data-k': `${k}:cpgit` }, 'Kopiuj: git status + diff'),
        h('button', { type: 'button', class: 'plan-btn', 'data-act': 'cancel-form' }, 'Zamknij'))) : null;
    const blockWtDelete = Boolean(files || unpushedCount);
    const wtForm = activeForm === fkWt ? h('div', { class: 'tp-form tp-hform', 'data-wt-path': str(c.path) },
      h('div', { class: 'tp-form-title' }, `${topic ? `Temat „${str(topic.name)}” i worktree ` : 'Worktree '}${folder(c.path)}`),
      h('p', { class: 'tp-fhint' }, files
        ? `Uwaga: w katalogu worktree są niezatwierdzone zmiany (${files} plików). Zatwierdź lub odrzuć je w VS Code przed skasowaniem katalogu.`
        : unpushedCount
          ? `Uwaga: na gałęzi są niewypchnięte lokalne commity (${unpushedCount}). Wypchnij je na serwer przed skasowaniem katalogu.`
          : `Skasowanie worktree zatrzyma podgląd (port ${c.port || 'brak'}), usunie bazę testową i folder ${folder(c.path)} oraz zapisze ślad dla potomnych w tematy.json.`),
      h('label', { class: 'tp-flbl' }, 'Notatka dla potomnych (opcjonalnie):',
        h('input', { type: 'text', class: 'tp-finp', name: 'note', value: '', placeholder: 'np. Przekazane / na produkcji, posprzątano lokalny worktree', 'data-k': `${k}:wtnote` })),
      actionError ? h('p', { class: 'tp-form-err' }, actionError) : null,
      h('div', { class: 'tp-fbtns' },
        h('button', {
          type: 'button', class: 'plan-btn tp-fprimary tp-fdanger',
          'data-act': 'do-close-wt', 'data-path': str(c.path), 'data-id': topic ? str(topic.id) : '',
          disabled: (actionBusy || blockWtDelete) ? true : null,
        }, actionBusy ? 'Usuwanie worktree…' : (topic ? 'Zamknij temat i usuń worktree' : 'Zapisz stan i usuń worktree')),
        topic && topic.status !== 'zakonczony' ? h('button', {
          type: 'button', class: 'plan-btn',
          'data-act': 'do-close-wt', 'data-path': str(c.path), 'data-id': str(topic.id), 'data-keep': '1',
          disabled: (actionBusy || blockWtDelete) ? true : null,
        }, 'Usuń sam worktree (zostaw temat)') : null,
        topic && topic.status !== 'zakonczony' ? h('button', {
          type: 'button', class: 'plan-btn',
          'data-act': 'do-close-topic', 'data-id': str(topic.id),
          disabled: actionBusy ? true : null,
        }, 'Tylko zamknij temat (zostaw worktree)') : null,
        h('button', { type: 'button', class: 'plan-btn', 'data-act': 'cancel-form' }, 'Anuluj'))) : null;
    return h('li', { class: `tp-hrow${!c.main && effState(c) === 'merged' ? ' tp-hrow-merged' : ''}` },
      heroSign(live, k),
      h('span', { class: 'tp-hb' },
        branchIcon(),
        h('span', { class: 'tp-bn', title: [str(c.branch), str(c.head)].filter(Boolean).join(' · ') || null }, name),
        c.detached ? null : stateMark(effState(c), c.unpushed, track, 'short'),
        files ? h('button', { type: 'button', class: `tp-hdirty tp-hdirty-btn${activeForm === fkDirty ? ' on' : ''}`, 'data-act': 'form', 'data-form': fkDirty, 'data-k': `${k}:dirty`, title: `niezatwierdzone zmiany: ${files} ${plural(files, ['plik', 'pliki', 'plików'])}${num(c.dirty.lastChangeAt) ? `, ${when(c.dirty.lastChangeAt)}` : ''} — kliknij, żeby zobaczyć, które` },
          h('i', { class: 'tp-ink', 'aria-hidden': 'true' }), h('span', { class: 'vh' }, 'niezatwierdzone pliki: '), String(files)) : null,
        port ? h('span', { class: 'tp-hport-right' }, port) : null),
      h('span', { class: 'tp-hsub', title: [str(c.path), topic ? `temat: ${str(topic.name)}` : ''].filter(Boolean).join(' · ') },
        topic ? h('a', { class: 'tp-goto tp-htopic', href: `#${domId('tpi', str(topic.id))}`, 'data-act': 'goto', 'data-id': str(topic.id), 'data-k': `${k}:goto`, title: 'Przejdź do karty tematu poniżej' }, str(topic.name)) : null,
        topic ? sep() : null,
        h('span', { class: 'tp-hwhere' }, where)),
      rowActs.length ? h('div', { class: 'tp-hacts' }, rowActs) : null,
      dirtyForm, wtForm, mainForm);
  }
  function hereStrip(d, byTopic, qNorm = '') {
    const hk = 'hide:sec:here';
    const hid = domId('tps', 'here');
    const hopen = Boolean(qNorm) || !unfolded.has(hk);
    const secBody = h('div', { class: 'tp-here-body', id: hid, hidden: !hopen });
    let count = 0;
    for (const p of arr(d.projects)) {
      if (!p) continue;
      const activeRows = [];
      const mergedRows = [];
      const mainRows = [];
      let rest = 0;
      let restRepo = '';
      const multiRepo = arr(p.repos).filter(Boolean).length > 1;
      for (const r of arr(p.repos)) {
        for (const c of arr(r?.checkouts)) {
          if (!c?.path) continue;
          const topic = c.topic ? byTopic.get(str(c.topic)) : null;
          if (qNorm && !checkoutMatches(c, topic, qNorm)) continue;
          const live = liveSessions(c.sessions);
          const topicAllMerged = !topic || !arr(topic.branches).some((b) => b && !b.local && b.state !== 'merged');
          const isMergedWt = !c.main && effState(c) === 'merged' && topicAllMerged && !live.length && !num(c.dirty?.files);
          const isParkedOrClosed = topic && (topic.status === 'odlozony' || topic.status === 'zakonczony');
          const isActivelyBusy = live.length > 0 || num(c.dirty?.files) > 0;
          if (isParkedOrClosed && !isActivelyBusy) {
            rest += 1;
            restRepo ||= str(r.root);
            continue;
          }
          if (qNorm || c.main || live.length || num(c.dirty?.files) || (topic && ACTIVE.has(statusOf(topic))) || isMergedWt) {
            const row = hereRow(c, live, topic, r, multiRepo);
            const quietMain = c.main && !live.length && !num(c.dirty?.files) && !(topic && ACTIVE.has(statusOf(topic)))
              && !(effState(c) === 'merged' && c.branch && shortBranch(c.branch) !== (str(r?.mainBranch) || 'master'));
            if (isMergedWt) mergedRows.push(row);
            else if (quietMain && !qNorm) mainRows.push(row);
            else activeRows.push(row);
          } else {
            rest += 1;
            restRepo ||= str(r.root);
          }
        }
      }
      for (const f of arr(p.folders)) {
        const live = liveSessions(f?.sessions);
        if (!f?.path || !live.length) continue;
        if (qNorm && !matchesQuery(`${f.label || ''} ${f.path || ''}`, qNorm)) continue;
        activeRows.push(h('li', { class: 'tp-hrow' }, heroSign(live, `here:${str(f.path)}`),
          h('span', { class: 'tp-hb' }, h('span', { class: 'tp-bn', title: str(f.path) }, str(f.label) || folder(f.path))),
          h('span', { class: 'tp-hsub' }, 'folder bez Gita')));
      }
      if (!activeRows.length && !mergedRows.length && !mainRows.length) continue;
      count += activeRows.length + mergedRows.length + mainRows.length;
      const block = h('div', { class: 'tp-hproj' }, h('h4', { class: 'tp-ph' }, pdot(p.color), str(p.name) || 'Projekt'));
      if (activeRows.length) block.append(h('ul', { class: 'tp-hlist' }, activeRows));
      if (mainRows.length) {
        const gk = `main-group:${str(p.name)}`;
        const gid = domId('tpg', p.name);
        const gopen = unfolded.has(gk);
        block.append(h('div', { class: 'tp-hmerged tp-hmain-group' },
          h('button', {
            type: 'button', class: 'tp-fold-btn tp-small tp-hmerged-btn',
            'data-act': 'fold', 'data-key': gk, 'data-k': gk,
            'aria-expanded': String(gopen), 'aria-controls': gid,
          }, `Główne katalogi — bez zmian i bez sesji (${mainRows.length})`),
          h('ul', { class: 'tp-hlist tp-hlist-main', id: gid, hidden: !gopen }, mainRows)));
      }
      if (mergedRows.length) {
        const mk = `merged:${str(p.name)}`;
        const mid = domId('tpm', p.name);
        const mopen = !unfolded.has(`hide:${mk}`);
        block.append(h('div', { class: 'tp-hmerged' },
          h('button', {
            type: 'button', class: 'tp-fold-btn tp-small tp-hmerged-btn',
            'data-act': 'fold', 'data-key': `hide:${mk}`, 'data-k': mk,
            'aria-expanded': String(mopen), 'aria-controls': mid,
          }, tr(`✓ Już w masterze (na produkcji) — worktree do zamknięcia (${mergedRows.length})`, `✓ Already in main (production) — worktrees to close (${mergedRows.length})`)),
          h('ul', { class: 'tp-hlist tp-hlist-merged', id: mid, hidden: !mopen }, mergedRows)));
      }
      if (rest) {
        block.append(h('button', { type: 'button', class: 'tp-link tp-small tp-hmore', 'data-act': 'where', 'data-repo': restRepo, 'data-k': `where:${str(p.name)}` },
          isEn() ? `${rest} more ${rest === 1 ? 'checkout' : 'checkouts'} — in list below` : `jeszcze ${rest} ${plural(rest, ['checkout', 'checkouty', 'checkoutów'])} — w spisie na dole`));
      }
      secBody.append(block);
    }
    if (!count) return null;
    const heading = h('h3', { class: 'tp-sec-bar' },
      h('button', { type: 'button', class: 'tp-fold-btn', 'data-act': 'fold', 'data-key': hk, 'data-k': hk, 'aria-expanded': String(hopen), 'aria-controls': hid },
        h('span', { class: 'tp-sec-title' }, tr('Na czym stoisz', 'Where you stand')),
        h('span', { class: 'tp-n' }, String(count))));
    return h('section', { class: 'tp-sec tp-here' }, heading, secBody);
  }
  // Wiersz spisu „Repozytoria i foldery”: folder (główny katalog albo worktree) z portem, gałąź i jej stan,
  // niezatwierdzone zmiany, żywe sesje i temat.
  function checkoutRow(c, byTopic) {
    const k = `co:${str(c.path)}`;
    const sessions = liveSessions(c.sessions);
    const branch = c.detached ? h('span', { class: 'tp-bn', title: 'odłączony HEAD' }, `odłączony HEAD ${str(c.head)}`)
      : c.branch ? h('span', { class: 'tp-bn', title: [str(c.branch), c.head ? str(c.head) : ''].filter(Boolean).join(' · ') }, shortBranch(c.branch)) : null;
    const tid = str(c.topic);
    const topic = tid ? byTopic.get(tid) : null;
    const track = num(c.behind) ? `serwer ma ${c.behind} ${plural(c.behind, ['nowszy commit', 'nowsze commity', 'nowszych commitów'])}` : '';
    return h('li', { class: `site-row tp-co${c.main ? ' main' : ''}` },
      shield(sessions[0]?.color, sessions.length ? 'tp-mini' : 'tp-mini off'),
      h('div', { class: 'tp-main' },
        h('div', { class: 'tp-co-h' },
          h('h4', { title: str(c.path) }, folder(c.path)),
          c.main ? h('span', { class: 'tp-kind' }, 'główny katalog') : null,
          portLink(c.port, portUp(c.port, c.portUp), `${k}:port`, c.path)),
        branch ? h('div', { class: 'tp-bline' }, branch, c.detached ? null : stateMark(effState(c), c.unpushed, track)) : null,
        dirtyLine(c.dirty),
        sessionLines(sessions, k),
        // Odnośnik w obrębie panelu do karty tematu (rozwija ją i przenosi do niej fokus).
        tid ? h('div', { class: 'tp-co-topic' }, 'temat: ', topic
          ? h('a', { class: 'tp-goto', href: `#${domId('tpi', tid)}`, 'data-act': 'goto', 'data-id': tid, 'data-k': `${k}:goto` }, str(topic.name) || tid)
          : h('span', {}, tid)) : null));
  }
  function whereSection(d, byTopic) {
    const projects = arr(d.projects).filter((p) => p && (arr(p.repos).length || arr(p.folders).length));
    if (!projects.length) return null;
    const wk = 'sec:where';
    const wid = 'tp-where-body';
    const wopen = unfolded.has(wk);
    const secBody = h('div', { class: 'tp-where-body', id: wid, hidden: !wopen });
    const heading = h('h3', { class: 'tp-sec-bar' },
      h('button', { type: 'button', class: 'tp-fold-btn', 'data-act': 'fold', 'data-key': wk, 'data-k': wk, 'aria-expanded': String(wopen), 'aria-controls': wid },
        h('span', { class: 'tp-sec-title' }, tr('Repozytoria i foldery', 'Repositories & Folders')),
        h('span', { class: 'tp-n' }, String(projects.length))));
    const sec = h('section', { class: 'tp-sec tp-where' }, heading, secBody);
    // Najpierw checkouty, w których coś się dzieje (główny katalog, niezatwierdzone zmiany, żywa sesja, temat);
    // worktree bez tematu i bez sesji (np. stare eksperymenty) — zwinięte pod jednym przyciskiem.
    const rank = (c) => (c.main ? 0 : num(c.dirty?.files) ? 1 : liveSessions(c.sessions).length ? 2 : c.topic ? 3 : 4);
    for (const p of projects) {
      const pr = h('div', { class: 'tp-proj' }, h('h4', { class: 'tp-ph' }, pdot(p.color), str(p.name) || 'Projekt'));
      for (const r of arr(p.repos)) {
        if (!r) continue;
        const bits = [num(r.lastFetchAt) ? `ostatni fetch ${ago(r.lastFetchAt)}` : 'bez fetch', num(r.branchCount) != null ? `${r.branchCount} ${plural(r.branchCount, ['gałąź', 'gałęzie', 'gałęzi'])}` : ''];
        pr.append(h('div', { class: 'tp-repo', title: str(r.root), 'data-repo': str(r.root), 'data-k': `repo:${str(r.root)}`, tabindex: '-1' }, h('b', {}, folder(r.root)), ` · ${bits.filter(Boolean).join(' · ')}`));
        if (r.error) pr.append(warnList([{ severity: 'warn', text: `nie udało się odczytać repozytorium: ${str(r.error)}` }]) || '');
        const cos = arr(r.checkouts).filter(Boolean).map((c, i) => ({ c, i, rank: rank(c) })).sort((a, b) => a.rank - b.rank || a.i - b.i);
        const busy = cos.filter((x) => x.rank < 4).map((x) => x.c);
        const idle = cos.filter((x) => x.rank === 4).map((x) => x.c);
        if (busy.length) pr.append(h('ul', { class: 'tp-cos' }, busy.map((c) => checkoutRow(c, byTopic))));
        if (idle.length) {
          const ik = `idle:${str(r.root)}`;
          const iid = domId('tpw', r.root);
          const iopen = unfolded.has(ik);
          pr.append(h('div', { class: 'tp-orph tp-idle' },
            h('button', { type: 'button', class: 'tp-fold-btn tp-small', 'data-act': 'fold', 'data-key': ik, 'data-k': ik, 'aria-expanded': String(iopen), 'aria-controls': iid },
              `${busy.length ? 'Inne worktree' : 'Worktree'} bez tematu i bez sesji (${idle.length})`),
            h('ul', { class: 'tp-cos', id: iid, hidden: !iopen }, idle.map((c) => checkoutRow(c, byTopic)))));
        }
        const orph = arr(r.orphans).filter((o) => o && o.name);
        if (orph.length) {
          const k = `orph:${str(r.root)}`;
          const id = domId('tpo', r.root);
          const open = unfolded.has(k);
          pr.append(h('div', { class: 'tp-orph', 'data-repo': str(r.root) },
            h('button', { type: 'button', class: 'tp-fold-btn tp-small', 'data-act': 'fold', 'data-key': k, 'data-k': k, 'aria-expanded': String(open), 'aria-controls': id },
              `Gałęzie z commitami poza serwerem bez tematu (${orph.length})`),
            h('ul', { class: 'tp-orph-list', id, hidden: !open }, orph.map((o) => h('li', {},
              h('span', { class: 'tp-bn', title: str(o.name) }, shortBranch(o.name)), ' ',
              stateMark('unpushed', o.unpushed, '', 'bare'), num(o.at) ? h('span', { class: 'tp-when' }, ` · ostatni commit ${ago(o.at)}`) : null)))));
        }
        const sil = arr(r.silenced).filter(Boolean);
        if (sil.length) {
          pr.append(h('p', { class: 'tp-small tp-silenced', title: sil.join('\n') }, `Wyciszone gałęzie bez tematu: ${sil.length}`,
            mode === 'live' ? [sep(), h('button', { type: 'button', class: 'tp-link', 'data-act': 'unsilence-branch', 'data-repo': str(r.root), 'data-all': sil.join('\n'), 'data-k': `unsil:${str(r.root)}` }, 'przywróć uwagę')] : null));
        }
      }
      const folders = arr(p.folders).filter((f) => f && f.path);
      if (folders.length) {
        pr.append(h('ul', { class: 'tp-cos' }, folders.map((f) => {
          const k = `fo:${str(f.path)}`;
          const sessions = liveSessions(f.sessions);
          return h('li', { class: 'site-row tp-co tp-plain' },
            shield(sessions[0]?.color, sessions.length ? 'tp-mini' : 'tp-mini off'),
            h('div', { class: 'tp-main' },
              h('div', { class: 'tp-co-h' }, h('h4', { title: str(f.path) }, str(f.label) || folder(f.path)), h('span', { class: 'tp-kind' }, 'folder bez Gita')),
              sessionLines(sessions, k)));
        })));
      }
      secBody.append(pr);
    }
    return sec;
  }
  function footer(d) {
    if (mode === 'demo') {
      return h('footer', { class: 'tp-foot tp-foot-dock' }, h('p', {}, 'Pokaz: przykładowe tematy, gałęzie i foldery (nic z dysku)'));
    }
    const repos = [];
    for (const p of arr(d?.projects)) for (const r of arr(p?.repos)) if (r) repos.push(r);
    const fetched = repos.filter((r) => num(r.lastFetchAt)).sort((a, b) => b.lastFetchAt - a.lastFetchAt);
    const shown = fetched.slice(0, 3).map((r) => `${folder(r.root)} ${when(r.lastFetchAt)}`).join(', ');
    const more = fetched.length > 3 ? ` i ${fetched.length - 3} ${plural(fetched.length - 3, ['inne', 'inne', 'innych'])}` : '';
    // Serwer sprzed sprawdzania portów (odpowiedź bez pola ports): porty są „nie sprawdzono” — mówimy dlaczego.
    const anyPort = arr(d?.topics).some((t) => validPort(t?.worktree?.port)) || repos.some((r) => arr(r.checkouts).some((c) => validPort(c?.port)));

    const refreshSvg = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>';
    const diskSvg = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 12H2M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" y1="16" x2="6.01" y2="16"/><line x1="10" y1="16" x2="10.01" y2="16"/></svg>';

    const diskIco = h('span', { class: 'tp-foot-ico' });
    diskIco.innerHTML = diskSvg;
    const refIco = h('span', { class: 'tp-btn-ico' });
    refIco.innerHTML = refreshSvg;

    const topRow = h('div', { class: 'tp-foot-top' },
      h('span', { class: 'tp-foot-disk', title: fetched.map((r) => `${str(r.root)}: ${when(r.lastFetchAt)}`).join('\n') || null },
        diskIco,
        ' Stan z dysku',
        fetched.length ? ` · fetch: ${shown}${more}` : ''));

    const botRow = h('div', { class: 'tp-foot-bot' },
      h('div', { class: 'tp-foot-sync' },
        h('span', { class: 'tp-live-dot', 'aria-hidden': 'true' }),
        h('span', { class: 'tp-foot-time' }, gotAt ? `odświeżono ${hm(gotAt)}` : 'oczekiwanie…'),
        dismissedSessions.size > 0 ? h('span', { class: 'tp-foot-dismissed' },
          ` · ${dismissedSessions.size} ukryte `,
          h('button', { type: 'button', class: 'tp-link tp-restore-btn', 'data-act': 'restore-sessions', title: 'Przywróć wszystkie ukryte postacie do widoku' }, 'przywróć')) : null),
      h('button', {
        type: 'button',
        class: 'tp-act-btn tp-refresh-btn',
        'data-act': 'refresh',
        'data-k': 'refresh',
        title: 'Odśwież stan z serwera i dysku',
      },
        refIco,
        h('span', { class: 'tp-act-lbl' }, 'Odśwież')));

    return h('footer', { class: 'tp-foot tp-foot-dock' },
      d && !d.ports && anyPort ? h('p', { class: 'tp-oldports' }, 'Porty bez stanu „działa / nie działa”: serwer starszy.') : null,
      topRow,
      botRow);
  }
  // Cała treść panelu (bez nagłówka); wynik do porównania z poprzednim, żeby nie przebudowywać bez potrzeby.

  // ---------- Układ P1: projekt → statusy ----------
  // Temat to jednostka, folder (worktree) jest jego załącznikiem, a projekt tematu wynika z folderu (gdy go ma).
  // Worktree bez tematu ląduje w „Bez tematu — do decyzji” z „Utwórz temat” / „Podepnij do tematu”.
  // Główne katalogi to podsekcja projektu (otwarta tylko, gdy coś się w nich dzieje).
  const P_OPEN = new Set(['w-pracy', 'czeka-na-ciebie', 'czeka-na-kogos', 'orphan']);
  function pSec(pkey, st, title, count, items, qNorm, defOpen = P_OPEN.has(st), warn = false) {
    const k = `p:${pkey}:${st}`;
    const open = Boolean(qNorm) || (defOpen !== unfolded.has(k));
    const id = domId('tpp', `${pkey}:${st}`);
    return h('section', { class: `tp-psec st-${st}` },
      h('h4', { class: 'tp-psec-bar' },
        h('button', { type: 'button', class: 'tp-fold-btn', 'data-act': 'fold', 'data-key': k, 'data-k': k, 'aria-expanded': String(open), 'aria-controls': id },
          h('span', { class: `tp-psec-title${warn ? ' tp-psec-warn' : ''}` }, title),
          h('span', { class: 'tp-n' }, String(count)))),
      h('div', { class: 'tp-list', id, hidden: !open }, items));
  }
  const humanFolder = (p) => folder(p).replace(/[-_[]?\d{4,5}\]?$/, '').replace(/^RD-/, '').replace(/[-_]+/g, ' ').trim();
  function orphanRow(o, P) {
    const { c, r, multiRepo } = o;
    const row = hereRow(c, liveSessions(c.sessions), null, r, multiRepo);
    if (mode !== 'live') return row;
    const fk = `new:${str(c.path)}`;
    const k = `orph:${str(c.path)}`;
    let acts = row.querySelector('.tp-hacts');
    if (!acts) {
      acts = h('div', { class: 'tp-hacts' });
      row.querySelector('.tp-hsub')?.after(acts);
    }
    acts.prepend(h('button', {
      type: 'button', class: `plan-btn tp-act-btn tp-hbtn tp-act-new${activeForm === fk ? ' on' : ''}`,
      'data-act': 'form', 'data-form': fk, 'data-k': `${k}:new`,
      title: 'Każdy worktree ma temat: utwórz nowy albo podepnij ten folder do istniejącego tematu',
    }, '+ Temat'));
    if (activeForm === fk) {
      const candidates = P.topics.filter((t) => t.status !== 'zakonczony' && !t.worktree?.path)
        .sort((a, b) => str(a.name).localeCompare(str(b.name), 'pl'));
      const data = {
        'data-path': str(c.path), 'data-branch': c.branch ? str(c.branch) : '', 'data-project': str(P.name),
        'data-repo': str(r?.root), 'data-port': c.port ? String(c.port) : '',
      };
      row.append(h('div', { class: 'tp-form tp-hform' },
        h('div', { class: 'tp-form-title' }, `Temat dla folderu ${folder(c.path)}`),
        h('label', { class: 'tp-flbl' }, 'Nazwa nowego tematu:',
          h('input', { type: 'text', class: 'tp-finp', name: 'name', value: humanFolder(c.path), 'data-k': `${k}:name` })),
        h('label', { class: 'tp-flbl' }, 'Status:',
          h('select', { class: 'tp-finp', name: 'status', 'data-k': `${k}:st` },
            h('option', { value: 'odlozony' }, 'Odłożone'),
            h('option', { value: 'w-pracy' }, 'Teraz w pracy'),
            h('option', { value: 'czeka-na-ciebie' }, 'Czeka na Ciebie'))),
        actionError ? h('p', { class: 'tp-form-err' }, actionError) : null,
        h('div', { class: 'tp-fbtns' },
          h('button', { type: 'button', class: 'plan-btn tp-fprimary', 'data-act': 'do-create-topic', ...data, disabled: actionBusy ? true : null }, actionBusy ? 'Zapisywanie…' : 'Utwórz temat')),
        candidates.length ? h('label', { class: 'tp-flbl' }, `…albo podepnij do istniejącego tematu w ${str(P.name)}:`,
          h('select', { class: 'tp-finp', name: 'attachId', 'data-k': `${k}:att` },
            h('option', { value: '' }, '— wybierz temat —'),
            candidates.map((t) => h('option', { value: str(t.id) }, `${str(t.name)} (${getSections().find((x) => x[0] === statusOf(t))?.[1] || str(t.status)})`)))) : null,
        h('div', { class: 'tp-fbtns' },
          candidates.length ? h('button', { type: 'button', class: 'plan-btn', 'data-act': 'do-attach-folder', ...data, disabled: actionBusy ? true : null }, 'Podepnij') : null,
          h('button', { type: 'button', class: 'plan-btn', 'data-act': 'cancel-form' }, 'Anuluj'))));
    }
    return row;
  }
  function projectView(d, topics, qNorm, sections) {
    const out = document.createDocumentFragment();
    const other = tr('Inne', 'Other');
    const projOfPath = new Map();
    const projects = new Map();
    const ensure = (name, color) => {
      if (!projects.has(name)) projects.set(name, { name, color: null, mains: [], orphans: [], folders: [], topics: [] });
      const P = projects.get(name);
      if (!P.color && color) P.color = color;
      return P;
    };
    for (const p of arr(d.projects)) {
      if (!p) continue;
      const P = ensure(str(p.name) || other, p.color);
      const multiRepo = arr(p.repos).filter(Boolean).length > 1;
      for (const r of arr(p.repos)) {
        if (r?.root) projOfPath.set(str(r.root), P.name);
        for (const c of arr(r?.checkouts)) {
          if (!c?.path) continue;
          projOfPath.set(str(c.path), P.name);
          if (qNorm && !checkoutMatches(c, c.topic ? { name: '' } : null, qNorm)) continue;
          if (c.main) P.mains.push({ c, r, multiRepo });
          else if (!c.topic && c.exists !== false) P.orphans.push({ c, r, multiRepo });
        }
      }
      for (const f of arr(p.folders)) {
        if (!f?.path || !liveSessions(f.sessions).length) continue;
        if (qNorm && !matchesQuery(`${f.label || ''} ${f.path || ''}`, qNorm)) continue;
        P.folders.push(f);
      }
    }
    for (const t of topics) {
      const name = projOfPath.get(str(t.worktree?.path)) || projOfPath.get(str(t.repo)) || str(t.project) || other;
      ensure(name, t.color).topics.push(t);
    }
    const isBusyMain = (c) => liveSessions(c.sessions).length > 0 || num(c.dirty?.files) > 0;
    const activeOf = (P) => P.topics.filter((t) => ACTIVE.has(statusOf(t))).length + P.orphans.length
      + P.mains.filter(({ c }) => isBusyMain(c)).length + P.folders.length;
    const lastOf = (P) => Math.max(0, ...P.topics.map((t) => num(t.lastActivityAt) ?? num(t.changedAt) ?? 0));
    const list = [...projects.values()]
      .filter((P) => P.topics.length || P.orphans.length || P.mains.length || P.folders.length)
      .filter((P) => !qNorm || P.topics.length || P.orphans.length || P.mains.length || P.folders.length)
      .sort((a, b) => (Number(activeOf(b) > 0) - Number(activeOf(a) > 0)) || (a.name === other) - (b.name === other)
        || (lastOf(b) - lastOf(a)) || a.name.localeCompare(b.name, 'pl'));
    if (!list.length) return null;
    shownProjects = list.map((P) => ({ key: `proj:${P.name}`, busy: activeOf(P) > 0 }));
    if (!qNorm && list.length > 1) {
      const anyOpen = shownProjects.some(({ key, busy }) => busy !== unfolded.has(key));
      out.append(h('div', { class: 'tp-pfold-all' },
        h('button', { type: 'button', class: 'tp-link tp-small', 'data-act': 'fold-projects', 'data-open': anyOpen ? '0' : '1', 'data-k': 'fold-projects' },
          anyOpen ? tr('Zwiń wszystkie projekty', 'Collapse all projects') : tr('Rozwiń wszystkie projekty', 'Expand all projects'))));
    }
    for (const P of list) {
      const pk = `proj:${P.name}`;
      const busy = activeOf(P) > 0;
      const popen = Boolean(qNorm) || (busy !== unfolded.has(pk));
      const pid = domId('tpj', P.name);
      const by = new Map(sections.map(([st]) => [st, []]));
      for (const t of P.topics) by.get(statusOf(t))?.push(t);
      const n = (st) => by.get(st)?.length || 0;
      const sortT = (a, b) => (num(b.lastActivityAt) ?? num(b.changedAt) ?? 0) - (num(a.lastActivityAt) ?? num(a.changedAt) ?? 0);
      const bits = [];
      if (n('w-pracy')) bits.push(h('span', {}, h('b', {}, String(n('w-pracy'))), tr(' w pracy', ' in progress')));
      if (n('czeka-na-ciebie')) bits.push(h('span', {}, h('b', {}, String(n('czeka-na-ciebie'))), tr(' czeka na Ciebie', ' waiting for you')));
      if (n('czeka-na-kogos')) bits.push(h('span', {}, h('b', {}, String(n('czeka-na-kogos'))), tr(' na kogoś', ' on others')));
      if (P.orphans.length) bits.push(h('span', { class: 'tp-pc-warn' }, `${P.orphans.length} ${tr('bez tematu', 'without topic')}`));
      if (n('odlozony')) bits.push(h('span', {}, `${n('odlozony')} ${tr('odłożone', 'parked')}`));
      const counts = h('span', { class: 'tp-pcounts' });
      bits.forEach((b, i) => { if (i) counts.append(' · '); counts.append(b); });
      const body = h('div', { class: 'tp-pbody', id: pid, hidden: !popen });
      const secs = [];
      for (const [st, title] of sections) {
        if (st === 'odlozony' || st === 'zakonczony') continue;
        const ts = (by.get(st) || []).slice().sort(sortT);
        if (ts.length) secs.push(pSec(P.name, st, title, ts.length, ts.map((t) => topicCard(t, true, qNorm)), qNorm));
      }
      if (P.orphans.length) {
        secs.push(pSec(P.name, 'orphan', tr('Bez tematu — do decyzji', 'No topic — decide'), P.orphans.length,
          h('ul', { class: 'tp-hlist' }, P.orphans.map((o) => orphanRow(o, P))), qNorm, true, true));
      }
      if (P.folders.length) {
        secs.push(pSec(P.name, 'folders', tr('Foldery bez Gita z sesją', 'Non-git folders with a session'), P.folders.length,
          h('ul', { class: 'tp-hlist' }, P.folders.map((f) => h('li', { class: 'tp-hrow' }, heroSign(liveSessions(f.sessions), `here:${str(f.path)}`),
            h('span', { class: 'tp-hb' }, h('span', { class: 'tp-bn', title: str(f.path) }, str(f.label) || folder(f.path))),
            h('span', { class: 'tp-hsub' }, 'folder bez Gita')))), qNorm, true));
      }
      for (const st of ['odlozony', 'zakonczony']) {
        const title = sections.find((x) => x[0] === st)?.[1];
        const ts = (by.get(st) || []).filter((t) => st !== 'zakonczony' || !t.archived).sort(sortT);
        if (title && ts.length) secs.push(pSec(P.name, st, title, ts.length, ts.map((t) => topicCard(t, true, qNorm)), qNorm));
      }
      if (P.mains.length) {
        const mBusy = P.mains.some(({ c }) => isBusyMain(c));
        secs.push(pSec(P.name, 'main', tr('Główne katalogi', 'Main directories'), P.mains.length,
          h('ul', { class: 'tp-hlist' }, P.mains.map(({ c, r, multiRepo }) => {
            const topic = c.topic ? topics.find((t) => str(t.id) === str(c.topic)) : null;
            return hereRow(c, liveSessions(c.sessions), topic || null, r, multiRepo);
          })), qNorm, mBusy));
      }
      if (!secs.length) body.append(h('p', { class: 'none' }, tr('Brak otwartych tematów.', 'No open topics.')));
      body.append(...secs);
      out.append(h('section', { class: `tp-pblock${busy ? '' : ' tp-pblock-quiet'}` },
        h('h3', { class: 'tp-pblock-h' },
          h('button', { type: 'button', class: 'tp-fold-btn', 'data-act': 'fold', 'data-key': pk, 'data-k': pk, 'aria-expanded': String(popen), 'aria-controls': pid },
            pdot(P.color), h('span', { class: 'tp-pname' }, P.name), counts)),
        body));
    }
    return out;
  }

  // Gałęzie z commitami poza serwerem, bez tematu — rozwinięte pod uwagą, z decyzją przy każdej:
  // „Wycisz” (gałąź zostaje w Gicie, uwaga znika; zapis w rejestrze), „Podepnij do tematu”, kopia polecenia usunięcia.
  function orphanBranches(d, repoRoot, topics) {
    let repo = null;
    let projName = '';
    for (const p of arr(d.projects)) for (const r of arr(p?.repos)) if (str(r?.root) === repoRoot) { repo = r; projName = str(p.name); }
    const list = arr(repo?.orphans).filter((o) => o && o.name);
    const box2 = h('div', { class: 'tp-worph' },
      h('p', { class: 'tp-fhint' }, 'Te gałęzie są tylko na Twoim dysku i nie należą do żadnego tematu. Usuwać nie musisz: „Wycisz” chowa uwagę, a gałąź zostaje w Gicie. Gałęzi z cudzymi commitami nie usuwaj — to mogą być kopie pracy kolegów.'));
    if (!list.length) return box2;
    const cands = topics.filter((t) => t.status !== 'zakonczony' && (!projName || str(t.project) === projName))
      .sort((a, b) => str(a.name).localeCompare(str(b.name), 'pl'));
    const ul2 = h('ul', { class: 'tp-worph-list' });
    for (const o of list) {
      const k = `worb:${repoRoot}:${o.name}`;
      const fk = `oatt:${repoRoot}:${o.name}`;
      const authors = arr(o.authors).map((a) => `${str(a.name)}${arr(o.authors).length > 1 ? ` (${num(a.commits)})` : ''}`).join(', ');
      const foreign = arr(o.authors).some((a) => a && a.mine === false);
      const acts = h('span', { class: 'tp-worph-acts' });
      if (mode === 'live') {
        acts.append(
          h('button', { type: 'button', class: 'plan-btn tp-act-btn tp-hbtn', 'data-act': 'silence-branch', 'data-repo': repoRoot, 'data-branch': str(o.name), 'data-k': `${k}:sil`, disabled: actionBusy ? true : null, title: 'Ukryj tę uwagę — gałąź zostaje w Gicie, decyzja zapisze się w rejestrze tematów' }, 'Wycisz'),
          h('button', { type: 'button', class: `plan-btn tp-act-btn tp-hbtn${activeForm === fk ? ' on' : ''}`, 'data-act': 'form', 'data-form': fk, 'data-k': `${k}:att` }, 'Podepnij do tematu'));
      }
      if (o.worktree) {
        acts.append(editorBtn(str(o.worktree), `${k}:code`, null, 'tp-hbtn'), termBtn(str(o.worktree), `${k}:term`, null));
      } else if (!foreign) {
        acts.append(copyBtn(`git -C "${repoRoot}" branch -D "${str(o.name)}"`, `${k}:del`, 'Kopiuj polecenie usunięcia gałęzi (uruchamiasz sam w terminalu; tylko lokalnie, serwer bez zmian)'));
      }
      const li = h('li', {},
        h('span', { class: 'tp-bn', title: str(o.name) }, shortBranch(o.name)), ' ',
        stateMark('unpushed', o.unpushed, '', 'bare'),
        num(o.at) ? h('span', { class: 'tp-when' }, ` · ${ago(o.at)}`) : null,
        authors ? h('span', { class: `tp-worph-auth${foreign ? ' foreign' : ''}`, title: foreign ? 'Commity innej osoby — nie usuwaj bez pytania' : 'Twoje commity' }, ` · ${foreign ? 'cudze: ' : ''}${authors}`) : null,
        o.worktree ? h('span', { class: 'tp-when' }, ` · w folderze ${folder(o.worktree)} — wypchnij z terminala`) : null,
        acts);
      if (activeForm === fk) {
        li.append(h('div', { class: 'tp-form tp-hform' },
          h('label', { class: 'tp-flbl' }, `Temat${projName ? ` w ${projName}` : ''}, do którego należy ta gałąź:`,
            h('select', { class: 'tp-finp', name: 'attachId', 'data-k': `${k}:sel` },
              h('option', { value: '' }, '— wybierz temat —'),
              cands.map((t) => h('option', { value: str(t.id) }, str(t.name))))),
          actionError ? h('p', { class: 'tp-form-err' }, actionError) : null,
          h('div', { class: 'tp-fbtns' },
            h('button', { type: 'button', class: 'plan-btn tp-fprimary', 'data-act': 'do-attach-folder', 'data-branch': str(o.name), 'data-repo': repoRoot, disabled: actionBusy ? true : null }, 'Podepnij'),
            h('button', { type: 'button', class: 'plan-btn', 'data-act': 'cancel-form' }, 'Anuluj'))));
      }
      ul2.append(li);
    }
    box2.append(ul2);
    if (mode === 'live' && list.length > 1) {
      box2.append(h('div', { class: 'tp-fbtns' },
        h('button', { type: 'button', class: 'plan-btn', 'data-act': 'silence-branch', 'data-repo': repoRoot, 'data-all': list.map((o) => str(o.name)).join('\n'), 'data-k': `worph-all:${repoRoot}`, disabled: actionBusy ? true : null }, `Wycisz wszystkie (${list.length})`)));
    }
    return box2;
  }
  function build() {
    const root = document.createDocumentFragment();
    const d = data;
    if (mode === 'demo') root.append(note(tr('Pokaz — przykładowe tematy', 'Demo — sample topics'), 'tp-demo'));
    if (state === 'wait' || (state === 'load' && !d)) {
      root.append(h('p', { class: 'none' }, 'Wczytywanie tematów…'));
      return root;
    }
    if (state === 'missing') {
      root.append(note('Panel Tematy potrzebuje nowszej wersji serwera Agent Kingdom. Pokaże dane po ponownym uruchomieniu usługi (systemctl --user restart agent-kingdom).'),
        h('p', { class: 'tp-foot' }, h('button', { type: 'button', class: 'plan-btn tp-refresh', 'data-act': 'refresh', 'data-k': 'refresh' }, 'Sprawdź ponownie')));
      return root;
    }
    if (state === 'down') root.append(note(d ? `Serwer Agent Kingdom nie odpowiada — widać stan z ${hm(gotAt)}; spróbuję ponownie za chwilę.` : 'Serwer Agent Kingdom nie odpowiada — spróbuję ponownie za chwilę.', 'warn'));
    if (state === 'error') root.append(note(`Nie udało się zebrać stanu repozytoriów: ${errText}.${d ? ` Widać stan z ${hm(gotAt)}.` : ''}`, 'warn'));
    if (!d) {
      root.append(footer(null));
      return root;
    }
    const reg = d.registry && typeof d.registry === 'object' ? d.registry : {};
    const topics = arr(d.topics).filter((t) => t && typeof t === 'object');
    if (mode !== 'demo') {
      if (reg.error) root.append(note(`Rejestr tematów jest uszkodzony (${str(reg.error)}) — w dowolnej sesji: «popraw rejestr tematów».`, 'warn'));
      else if (reg.found === false) {
        root.append(h('div', { class: 'pd-static tp-note tp-start' },
          h('p', {}, 'Rejestru tematów jeszcze nie ma. Wystarczy jedno zdanie w dowolnej sesji Claude Code:'),
          h('ul', {}, h('li', {}, '«nowy temat: …» — zakłada temat'), h('li', {}, '«odkładam to», «wracam do …», «co teraz?»')),
          h('p', {}, 'Poniżej i tak widać, gdzie stoisz w każdym repozytorium.')));
      } else if (reg.draft) root.append(note('Pierwsza wersja rejestru — sprawdź i popraw (w dowolnej sesji: «popraw temat …»)', 'tp-draft'));
    }
    const byTopic = new Map(topics.map((t) => [str(t.id), t]));
    coByPath = new Map();
    upByPort = new Map();
    portsAt = num(d.ports?.checkedAt) || 0;
    const knownUp = (port, v) => {
      const p = validPort(port);
      if (p && typeof v === 'boolean' && !upByPort.has(p)) upByPort.set(p, v);
    };
    const up = d.ports?.up && typeof d.ports.up === 'object' ? d.ports.up : {};
    for (const [port, v] of Object.entries(up)) knownUp(Number(port), v);
    for (const p of arr(d.projects)) {
      for (const r of arr(p?.repos)) {
        for (const c of arr(r?.checkouts)) {
          if (c?.path) coByPath.set(str(c.path), c);
          knownUp(c?.port, c?.portUp);
        }
      }
    }
    for (const t of topics) knownUp(t.worktree?.port, t.worktree?.portUp);
    const qNorm = normSearch(searchQuery);
    const filteredTopics = topics.filter((t) => topicMatches(t, qNorm) && filterPillMatches(t));
    const tCfg = window.KIS_CONFIG?.topics || {};
    const showHere = tCfg.showHere !== false;
    const showWarnings = tCfg.showWarnings !== false;
    const showRepos = tCfg.showReposTree !== false;

    // Na górze odpowiedź na „na czym stoję” i uwagi ogólne, niżej tematy, na dole pełny spis repozytoriów i folderów.
    const byProject = tCfg.layout !== 'status';
    if (showHere && !byProject) {
      root.append(hereStrip(d, byTopic, qNorm) || '');
    }
    const general = (qNorm || !showWarnings) ? [] : generalWarnings(d);
    if (!qNorm && showWarnings && d.gitError) general.unshift({ kind: 'git', severity: 'warn', text: `Git nie odpowiada: ${str(d.gitError)}` });
    if (general.length) {
      const ul = warnList(general);
      // Gałęzie bez tematu: „pokaż listę” rozwija ich listę w spisie „Repozytoria i foldery”.
      // Niezatwierdzone zmiany spoza tematów: przycisk edytora otwiera ten folder od razu do sprawdzenia i commitu.
      general.forEach((w, i) => {
        const targetEl = ul?.children[i]?.lastChild;
        if (!targetEl) return;
        if (w.kind === 'orphans' && w.repo) {
          const ok = `worph:${str(w.repo)}`;
          const oopen = unfolded.has(ok);
          targetEl.append(sep(), h('button', { type: 'button', class: 'tp-link', 'data-act': 'fold', 'data-key': ok, 'data-k': ok, 'aria-expanded': String(oopen) },
            oopen ? tr('zwiń', 'collapse') : tr('pokaż i zdecyduj', 'show and decide')));
          if (oopen) ul.children[i].append(orphanBranches(d, str(w.repo), topics));
        } else if (w.kind === 'uncommitted' && w.path && mode === 'live') {
          targetEl.append(' ',
            editorBtn(str(w.path), `wcode:${str(w.path)}`, null, 'tp-hbtn'),
            ' ', termBtn(str(w.path), `wterm:${str(w.path)}`),
            ' ', copyBtn(str(w.path), `wcopy:${str(w.path)}`));
        }
      });
      root.append(h('section', { class: 'tp-sec tp-alerts' }, h('h3', {}, tr('Uwaga', 'Alerts')), ul));
    }
    const allSecs = getSections();
    const customOrder = Array.isArray(tCfg.sectionOrder) && tCfg.sectionOrder.length ? tCfg.sectionOrder : null;
    const curSections = customOrder ? customOrder.map((key) => allSecs.find((s) => s[0] === key)).filter(Boolean) : allSecs;
    const groups = new Map(allSecs.map(([st]) => [st, []]));
    for (const t of filteredTopics) groups.get(statusOf(t)).push(t);
    let any = false;
    if (byProject) {
      const pv = projectView(d, filteredTopics, qNorm, curSections);
      if (pv) {
        any = true;
        root.append(pv);
      }
    }
    for (const [st, title, fold] of byProject ? [] : curSections) {
      const list = groups.get(st);
      if (!list?.length) continue;
      any = true;
      root.append(section(st, title, !!fold, list, Boolean(qNorm), qNorm));
    }
    if (!any && qNorm) {
      root.append(h('p', { class: 'none' }, tr(`Brak tematów pasujących do „${searchQuery.trim()}”.`, `No topics matching "${searchQuery.trim()}".`)));
    } else if (!any && reg.found !== false && !reg.error) {
      root.append(h('p', { class: 'none' }, tr('W rejestrze nie ma jeszcze tematów — powiedz w dowolnej sesji «nowy temat: …».', 'No topics in the registry yet — say "new topic: …" in any Claude Code session.')));
    }
    if (!qNorm && showRepos) root.append(whereSection(d, byTopic) || '');
    root.append(footer(d));
    return root;
  }
  function render() {
    stale = false;
    const frag = build();
    const probe = document.createElement('div');
    probe.append(frag);
    const qNorm = normSearch(searchQuery);
    if (qNorm) highlightInDom(probe, qNorm);
    const html = probe.innerHTML;
    if (html === lastHtml) return;
    lastHtml = html;
    // Przebudowa zostawia fokus na tym samym przycisku (data-k) i przewinięcie panelu.
    const ae = document.activeElement;
    const fk = ae && box.contains(ae) ? ae.dataset.k : null;
    const top = panel.scrollTop;
    box.replaceChildren(...probe.childNodes);
    panel.scrollTop = top;
    if (fk) box.querySelector(`[data-k="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true });
  }
  // Co 3 s przy otwartym panelu: sesje przychodzą i odchodzą na mapie co sekundę, a „… temu” starzeje się co minutę.
  // Pod wciśniętym przyciskiem myszy, przy zaznaczonym tekście, otwartym formularzu i w trakcie przeciągania brzegu
  // (#topicsGrip leży poza panelem) lista czeka (klik ani zaznaczenie nie giną, przeciąganie nie gubi klatek).
  setInterval(() => {
    if (!isOpen() || document.hidden || !data || drag || Date.now() - pressAt < 1500 || editingInput()) return;
    const sel = window.getSelection?.();
    if (sel && !sel.isCollapsed && panel.contains(sel.anchorNode)) return;
    render();
  }, 3000);
  panel.addEventListener('pointerdown', () => { pressAt = Date.now(); });
  // Puszczenie: dane, które przyszły pod wciśniętym przyciskiem (changed), trafiają do panelu zaraz po kliku (klik
  // przychodzi w tym samym zadaniu co puszczenie, przebudowa — w następnym).
  for (const ev of ['pointerup', 'pointercancel']) {
    window.addEventListener(ev, () => {
      const was = pressAt;
      pressAt = 0;
      if (was && stale) setTimeout(() => { if (stale && !pressAt && !drag && isOpen() && !editingInput()) render(); }, 0);
    });
  }

  // ---------- działania ----------
  async function runAction(payload) {
    if (mode !== 'live' || actionBusy) return;
    actionBusy = true;
    actionError = '';
    render();
    try {
      const res = await fetch('/api/topics/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok || !j?.ok) {
        actionError = str(j?.error) || `Błąd serwera (${res.status})`;
      } else {
        activeForm = null;
        actionError = '';
        if (j.topics && typeof j.topics === 'object') {
          data = j.topics;
          state = 'ok';
          gotAt = Date.now();
          askedAt = Date.now();
        } else {
          await load();
        }
      }
    } catch (err) {
      actionError = str(err?.message) || 'Nie udało się połączyć z serwerem Agent Kingdom';
    } finally {
      actionBusy = false;
      renderCounter();
      render();
    }
  }
  function formValues(btn) {
    const form = btn.closest('.tp-form');
    const out = {};
    if (!form) return out;
    for (const inp of form.querySelectorAll('input[name], select[name], textarea[name]')) {
      if (inp.type === 'checkbox') out[inp.name] = inp.checked;
      else out[inp.name] = inp.value;
    }
    return out;
  }
  function toggle(k) {
    if (unfolded.has(k)) unfolded.delete(k);
    else unfolded.add(k);
    if (keepFold(k)) saveFold();
    render();
  }
  // Projekt jest otwarty, gdy busy !== unfolded.has(klucz) — więc „wszystkie otwarte” to klucz tylko przy cichych.
  function foldAllProjects(open) {
    for (const { key, busy } of shownProjects) {
      if (open !== busy) unfolded.add(key);
      else unfolded.delete(key);
    }
    saveFold();
    render();
  }
  function show(id) {
    let ok = false;
    try { ok = !!map()?.focusSession?.(id); } catch (e) { ok = false; }
    // Na wąskim ekranie mapa jest nad panelami: przewijamy do niej.
    if (ok && !WIDE.matches) $('#mapWrap')?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
  }
  function gotoTopic(id) {
    const t = arr(data?.topics).find((x) => str(x?.id) === id);
    if (!t) return;
    const st = statusOf(t);
    if (SECTIONS.find((s) => s[0] === st)?.[2]) unfolded.add(`sec:${st}`);
    unfolded.add(`t:${id}`);
    render();
    const btn = box.querySelector(`[data-k="${CSS.escape(`t:${id}`)}"]`);
    btn?.closest('.tp-item')?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'nearest' });
    btn?.focus({ preventScroll: true });
  }
  async function copy(b) {
    const text = b.dataset.copy || '';
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (e) {
      // Zapas bez Clipboard API: zaznaczenie w ukrytym polu.
      const ta = h('textarea', { class: 'vh', readonly: true, 'aria-hidden': 'true' });
      ta.value = text;
      document.body.append(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      ta.remove();
    }
    const k = b.dataset.k;
    const cur = (k && box.querySelector(`[data-k="${CSS.escape(k)}"]`)) || b;
    const wasTitle = cur.title;
    cur.title = ok ? 'Skopiowano do schowka!' : 'Nie udało się skopiować';
    cur.classList.add(ok ? 'tp-copied' : 'tp-copy-err');
    setTimeout(() => {
      if (cur.isConnected) {
        cur.title = wasTitle;
        cur.classList.remove('tp-copied', 'tp-copy-err');
      }
    }, 1600);
  }
  function refreshNow() {
    if (mode === 'demo') useDemo();
    else if (mode === 'live') load();
  }
  const portNow = (p) => upByPort.get(validPort(Number(p))) ?? null; // stan portu z ostatnio zbudowanej treści
  const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
  // Klik w działający (albo niesprawdzony) port: stan starszy niż CLICK_FRESH_MS — albo pytanie w toku — najpierw
  // sprawdzamy (serwer: ok. 1–3 ms z pamięci, do ok. 0,2 s z liczeniem gita; najwyżej PORT_WAIT_MS), a kartę otwieramy
  // tylko wtedy, gdy port dalej działa albo stanu nie znamy; gdy padł, panel pokazuje już „nie działa”. Kliknięcie
  // z klawiszem (nowa karta w tle, nowe okno) i środkowy przycisk zostają przeglądarce.
  async function openPort(e, a) {
    if (mode !== 'live' || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (!asking && state === 'ok' && Date.now() - askedAt < CLICK_FRESH_MS) return;
    e.preventDefault();
    const url = a.href;
    await Promise.race([load(), sleep(PORT_WAIT_MS)]);
    if (portNow(a.dataset.port) === false) return;
    window.open(url, '_blank', 'noopener');
  }
  // „nie działa”: klik sprawdza od razu jeszcze raz („sprawdzam…” we wszystkich miejscach z tym portem, co najmniej
  // 0,4 s, żeby było widać, że sprawdziło — także gdy w tym czasie treść się przebuduje); gdy port już działa —
  // otwiera go jak odnośnik (aktywacja użytkownika trwa ok. 5 s, odpowiedź przychodzi w ułamku sekundy).
  async function recheck(b) {
    const p = validPort(Number(b.dataset.port));
    if (mode !== 'live' || !p || checking.has(p)) return;
    checking.add(p);
    render();
    try {
      await Promise.all([Promise.race([load(), sleep(PORT_WAIT_MS)]), sleep(400)]);
    } finally {
      checking.delete(p);
      if (isOpen() && !drag) render();
    }
    if (portNow(p) === true) window.open(`http://localhost:${p}`, '_blank', 'noopener');
  }
  // Najechanie na port albo fokus na nim: stan najwyżej sprzed PORT_FRESH_MS, zanim padnie klik.
  const portHover = (e) => { if (e.target.closest?.('.tp-port')) refresh(PORT_FRESH_MS); };
  box.addEventListener('pointerover', portHover);
  box.addEventListener('focusin', portHover);
  box.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.act === 'archive-all-closed') {
      e.preventDefault();
      e.stopPropagation();
      runAction({ action: 'archive-all-closed' });
      return;
    }
    if (e.key === 'Escape' && activeForm && !actionBusy) {
      e.stopPropagation();
      activeForm = null;
      actionError = '';
      render();
    }
  });
  box.addEventListener('click', (e) => {
    const pl = e.target.closest('a.tp-port[data-port]');
    if (pl && box.contains(pl)) {
      openPort(e, pl);
      return;
    }
    const t = e.target.closest('[data-act]');
    if (!t || !box.contains(t)) return;
    const act = t.dataset.act;
    if (act === 'row') {
      // Klik w wiersz tematu (poza przyciskami, odnośnikami, formularzami i rozwiniętymi szczegółami) rozwija szczegóły;
      // zaznaczanie tekstu go nie zwija.
      if (e.target.closest('a, button, input, select, textarea, label, .tp-form, .tp-det')) return;
      const sel = window.getSelection?.();
      if (sel && !sel.isCollapsed) return;
      toggle(t.dataset.key);
    } else if (act === 'modal-edit') {
      const tid = t.dataset.id;
      const topic = arr(data?.topics).find((x) => x?.id === tid);
      if (topic) openGoalModal(topic);
    } else if (act === 'fold') toggle(t.dataset.key);
    else if (act === 'fold-projects') foldAllProjects(t.dataset.open === '1');
    else if (act === 'form') {
      const fk = t.dataset.form || '';
      activeForm = activeForm === fk ? null : fk;
      actionError = '';
      render();
      if (activeForm) {
        const firstInp = box.querySelector('.tp-form input');
        firstInp?.focus();
      }
    } else if (act === 'cancel-form') {
      activeForm = null;
      actionError = '';
      render();
    } else if (act === 'save-edit') {
      const v = formValues(t);
      runAction({
        action: 'update-topic',
        id: t.dataset.id,
        goal: v.goal ?? '',
        clickupInput: v.clickupInput ?? '',
        clickupStatus: v.clickupStatus ?? '',
        project: v.project ?? '',
        next: v.next ?? '',
      });
    } else if (act === 'save-merge') {
      const v = formValues(t);
      runAction({
        action: 'handover-merge',
        id: t.dataset.id,
        clickupInput: v.clickupInput ?? '',
        clickupStatus: v.clickupStatus || 'do merge',
        who: v.who || str(window.KIS_CONFIG?.topics?.defaultReviewer) || 'reviewer',
        note: v.note || '',
      });
    } else if (act === 'park-topic') {
      unfolded.add('sec:odlozony');
      runAction({
        action: 'update-topic',
        id: t.dataset.id,
        status: 'odlozony',
      });
    } else if (act === 'resume-topic') {
      unfolded.add('sec:w-pracy');
      runAction({
        action: 'update-topic',
        id: t.dataset.id,
        status: 'w-pracy',
      });
    } else if (act === 'do-close-topic') {
      const v = formValues(t);
      runAction({
        action: 'close-topic',
        id: t.dataset.id,
        note: v.note || '',
      });
    } else if (act === 'do-close-wt') {
      const v = formValues(t);
      runAction({
        action: 'close-worktree',
        path: t.dataset.path,
        topicId: t.dataset.id || null,
        closeTopic: t.dataset.keep !== '1',
        note: v.note || '',
        force: Boolean(v.force),
      });
    } else if (act === 'silence-branch' || act === 'unsilence-branch') {
      const branches = t.dataset.all ? t.dataset.all.split('\n').filter(Boolean) : [t.dataset.branch];
      runAction({ action: 'silence-branch', repo: t.dataset.repo, branches, unsilence: act === 'unsilence-branch' });
    } else if (act === 'do-create-topic' || act === 'do-attach-folder') {
      const v = formValues(t);
      if (act === 'do-attach-folder' && !v.attachId) {
        actionError = 'Wybierz temat z listy.';
        render();
        return;
      }
      const base = {
        worktree: t.dataset.path, branch: t.dataset.branch || '', repo: t.dataset.repo || '',
        ...(t.dataset.port ? { port: Number(t.dataset.port) } : {}),
      };
      runAction(act === 'do-create-topic'
        ? { action: 'create-topic', ...base, name: v.name || '', status: v.status || 'odlozony', project: t.dataset.project || '' }
        : { action: 'attach-folder', ...base, id: v.attachId });
    } else if (act === 'do-finish-main') {
      const v = formValues(t);
      runAction({
        action: 'finish-main-branch',
        path: t.dataset.path,
        topicId: t.dataset.id || null,
        note: v.note || '',
      });
    } else if (act === 'delete-topic') {
      if (!confirm('Czy na pewno chcesz bezpowrotnie usunąć ten temat z rejestru tematy.json?')) return;
      runAction({
        action: 'delete-topic',
        id: t.dataset.id,
        deleteWorktree: t.dataset.withWt === '1',
      });
    } else if (act === 'archive-topic') {
      runAction({ action: 'archive-topic', id: t.dataset.id });
    } else if (act === 'unarchive-topic') {
      runAction({ action: 'unarchive-topic', id: t.dataset.id });
    } else if (act === 'archive-all-closed') {
      e.stopPropagation();
      runAction({ action: 'archive-all-closed' });
    } else if (act === 'dismiss-sess') {
      const sid = t.dataset.id;
      if (sid) {
        dismissedSessions.add(sid);
        try { localStorage.setItem('kis:tp:dismissed-sessions', JSON.stringify([...dismissedSessions])); } catch {}
        render();
      }
    } else if (act === 'restore-sessions') {
      dismissedSessions.clear();
      try { localStorage.removeItem('kis:tp:dismissed-sessions'); } catch {}
      render();
    } else if (act === 'show') show(t.dataset.id);
    else if (act === 'code') map()?.openInCode?.(t.dataset.id, t);
    else if (act === 'codedir') {
      const topId = t.dataset.topicId;
      if (topId) {
        const top = arr(data?.topics).find((x) => str(x?.id) === topId);
        if (top && top.status === 'odlozony') {
          unfolded.add('sec:w-pracy');
          runAction({ action: 'update-topic', id: topId, status: 'w-pracy' });
        }
      }
      map()?.openFolderInCode?.(t.dataset.path, t);
    }
    else if (act === 'termcmd') {
      const topId = t.dataset.topicId;
      if (topId) {
        const top = arr(data?.topics).find((x) => str(x?.id) === topId);
        if (top && top.status === 'odlozony') {
          unfolded.add('sec:w-pracy');
          runAction({ action: 'update-topic', id: topId, status: 'w-pracy' });
        }
      }
      const dir = t.dataset.path;
      if (dir) {
        // Otwiera terminal w tym folderze z od razu wykonanym „git status”; polecenie i tak trafia do schowka (zapas).
        const cmd = `cd "${dir}" && git status`;
        if (mode === 'live') {
          fetch('/api/open-terminal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dir }) })
            .then((r) => { if (t.isConnected) t.title = r.ok ? 'Otworzono terminal z git status (polecenie jest też w schowku)' : `Nie udało się otworzyć terminala — skopiowano: ${cmd}`; })
            .catch(() => {});
        }
        const ta = h('textarea', { class: 'vh', readonly: true, 'aria-hidden': 'true' });
        ta.value = cmd;
        document.body.append(ta);
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch { ok = false; }
        ta.remove();
        if (!ok) navigator.clipboard?.writeText?.(cmd).catch(() => {});
        const was = t.title;
        t.title = `Skopiowano: ${cmd}`;
        t.classList.add('tp-copied');
        setTimeout(() => {
          if (t.isConnected) {
            t.title = was;
            t.classList.remove('tp-copied');
          }
        }, 1600);
      }
    }
    else if (act === 'copy') copy(t);
    else if (act === 'recheck') recheck(t);
    else if (act === 'refresh') refreshNow();
    else if (act === 'goto') {
      e.preventDefault();
      gotoTopic(t.dataset.id);
    }
    else if (act === 'orphans') {
      unfolded.add('sec:where'); // lista leży w zwiniętej sekcji „Repozytoria i foldery” — bez tego klik nic nie pokazywał
      unfolded.add(`orph:${t.dataset.repo}`);
      render();
      const list = [...box.querySelectorAll('.tp-orph')].find((x) => x.dataset.repo === t.dataset.repo);
      list?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'nearest' });
      list?.querySelector('button')?.focus({ preventScroll: true });
    } else if (act === 'where') {
      // „jeszcze N checkoutów”: spis repozytorium na dole, z rozwiniętymi worktree bez tematu i sesji.
      const repo = t.dataset.repo || '';
      unfolded.add('sec:where');
      if (repo) unfolded.add(`idle:${repo}`);
      render();
      const target = [...box.querySelectorAll('.tp-repo')].find((x) => x.dataset.repo === repo) || box.querySelector('.tp-where');
      target?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
      target?.focus?.({ preventScroll: true });
    }
  });
})();
