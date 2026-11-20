'use strict';
// Słownik dwujęzyczny (PL / EN) dla silnika mapy, skórek (Antyk, Ateny, Naparstkowo i własnych przez wordsEn),
// paska HUD, panelu Budowy, Legendy, panelu Tematy oraz panelu Ustawień (Admin).
window.KISI18n = (() => {
  const KEY = 'kis-lang';
  const pickLang = () => {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'en' || q === 'pl') return q;
    } catch { /* ignore */ }
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === 'en' || saved === 'pl') return saved;
    } catch { /* ignore */ }
    if (window.KIS_CONFIG?.lang === 'en' || window.KIS_CONFIG?.lang === 'pl') return window.KIS_CONFIG.lang;
    return 'pl';
  };

  const lang = pickLang();
  document.documentElement.lang = lang;

  const tr = (pl, en) => (lang === 'en' ? en : pl);

  function setLang(next) {
    const target = next === 'en' ? 'en' : 'pl';
    try { localStorage.setItem(KEY, target); } catch { /* ignore */ }
    try {
      const u = new URL(location.href);
      if (u.searchParams.has('lang')) {
        u.searchParams.set('lang', target);
        history.replaceState(history.state, '', u);
      }
    } catch { /* ignore */ }
    location.reload();
  }

  // Tłumaczenia nazw skórek w przełączniku „Styl mapy” / „Map style”
  const THEME_LABELS_EN = {
    antyk: { label: 'Sparta', short: 'Sparta' },
    ateny: { label: 'Athens', short: 'Athens' },
    naparstkowo: { label: 'Thimbleton', short: 'Thimble' },
  };

  // Angielskie słowniki dla rdzenia i wbudowanych skórek (własna skórka może też podać wordsEn w KISThemes.register).
  const WORDS_EN = {
    core: {
      hero: ['agent', 'agents', 'agents', 'agents'],
      helper: ['helper', 'helpers', 'helpers', 'helpers'],
      worker: ['agent', 'agents', 'agents', 'agents'],
      heroRole: 'Claude Code session, team lead',
      helperRole: 'Subagent, team support',
      helperRoleWorkflow: 'Workflow agent, team support',
      squad: 'team',
      squadOf: 'team',
      leaderOf: 'lead',
      tiers: { poor: 'modest', modest: 'standard', rich: 'senior', royal: 'dignitary' },
      acts: {
        forge: 'writes code', archive: 'reads & searches', drill: 'runs tests', treasury: 'queries database',
        scribe: 'writes docs', painter: 'designs UI & art', harbor: 'ships changes', sail: 'browses the web',
        site: 'plans at the site', camp: 'waits for your message', palace: 'waits for your decision', walk: 'on the way', carry: 'carries cargo',
      },
      atAgora: 'waiting in the square for a free plot',
      goingTo: 'going to: ',
      placeSite: 'site',
      placeAgora: 'square',
      statusWaiting: 'waiting for your decision',
      statusIdle: 'waiting for your message',
      statusBusy: 'working',
      alarm: 'Session is waiting for your decision.',
      orderLabel: 'Prompt',
      stats: {
        busy: 'working', waiting: 'awaiting decision', idle: 'awaiting message',
        heroTitle: 'Claude Code sessions', busyTitle: 'Sessions and subagents currently working',
        waitingTitle: 'Sessions waiting for your decision', idleTitle: 'Sessions waiting for your message',
        helperTitle: 'Subagents and workflow agents',
      },
      sound: {
        off: 'Sound muted (chime when someone awaits your decision or message)',
        blocked: 'Sound enabled: click anywhere on the page to allow audio',
        on: 'Sound enabled: chime when someone awaits your decision or message',
      },
      page: {
        title: `${window.KIS_CONFIG?.name || 'Agent Kingdom'} — agents at work`,
        brand: window.KIS_CONFIG?.name || 'Agent Kingdom',
        tagline: 'Your AI agents at work',
        emptyTitle: 'All quiet on the map',
        emptyText: 'No agent is working right now. Start a Claude Code session or switch to ',
        namesTitle: 'Task names above build sites',
        labelsTitle: 'Place names and labels above agents',
        soundTitle: 'Chime when an agent awaits your decision or message',
        chronicle: 'Chronicle',
        chronicleEmpty: 'The chronicle is empty.',
        mapLabel: 'Map of agents at work',
        hint: 'scroll: zoom · drag: pan · hover: details · click site: focus · double-click: fit map',
      },
      placesFallback: {
        palace: ['Decisions', 'awaiting your decision'], archive: ['Archive', 'reading & search'], treasury: ['Treasury', 'databases'],
        forge: ['Workshop', 'writing code'], scribe: ['Scriptorium', 'docs & copy'], painter: ['Studio', 'graphics & UI'],
        drill: ['Proving Ground', 'tests & builds'], camp: ['Camp', 'awaiting your message'], harbor: ['Harbor', 'git & deploys'], boats: ['Dock', 'web & browser'],
      },
      structuresFallback: { fort: 'Build', catapult: 'Bugfix', trireme: 'Release', statue: 'Design', theater: 'Content', temple: 'Research', stoa: 'Data' },
    },
    antyk: {
      hero: ['hoplite', 'hoplites', 'hoplites', 'hoplites'],
      helper: ['peltast', 'peltasts', 'peltasts', 'peltasts'],
      worker: ['warrior', 'warriors', 'warriors', 'warriors'],
      heroRole: 'Hoplite, squad leader',
      helperRole: 'Peltast, squad support',
      helperRoleWorkflow: 'Workflow peltast, squad support',
      squad: 'squad',
      squadOf: 'squad',
      leaderOf: 'leader',
      acts: {
        forge: 'forges in the Smithy', archive: 'studies scrolls in the Library', drill: 'trains at the Drill Ground',
        treasury: 'carries amphorae in the Treasury', scribe: 'writes in the Scriptorium', painter: 'paints in the Studio',
        harbor: 'loads a trireme at the Harbor', sail: 'sails a scout boat', site: 'confers at the build site',
        camp: 'rests in the Encampment', palace: 'awaits your order', walk: 'on the march', carry: 'carries supplies',
      },
      atAgora: 'waiting in the agora for a build site',
      goingTo: 'marching to: ',
      placeSite: 'build site',
      placeAgora: 'agora',
      statusWaiting: 'awaiting your order',
      statusIdle: 'resting, awaiting message',
      statusBusy: 'working',
      alarm: 'Squad leader awaits your order at the Palace.',
      orderLabel: 'Order',
      stats: { busy: 'at work', waiting: 'awaiting order', idle: 'resting' },
      sound: {
        off: 'Sound muted (gong when someone awaits your order at the palace; campfire crackle when resting)',
        blocked: 'Sound enabled: click the page so the browser allows audio',
        on: 'Sound enabled: gong when awaiting order at the palace; campfire crackle when resting',
      },
      page: {
        emptyTitle: 'Quiet on the fields of Laconia',
        labelsTitle: 'Place names and labels above warriors',
        soundTitle: 'Gong when awaiting your decision at the palace; campfire crackle at camp',
      },
      places: {
        palace: ["King's Palace", 'awaiting your order'], archive: ['Library', 'reading & search'], treasury: ['Treasury', 'databases'],
        forge: ['Smithy', 'writing code'], scribe: ['Scriptorium', 'docs & copy'], painter: ["Painter's Studio", 'graphics & UI'],
        drill: ['Drill Ground', 'tests & builds'], camp: ['Encampment', 'awaiting your message'], harbor: ['Harbor', 'git & deploys'], boats: ['Boat Dock', 'web & browser'],
      },
      placesFallback: {
        palace: ["King's Palace", 'awaiting your order'], archive: ['Library', 'reading & search'], treasury: ['Treasury', 'databases'],
        forge: ['Smithy', 'writing code'], scribe: ['Scriptorium', 'docs & copy'], painter: ["Painter's Studio", 'graphics & UI'],
        drill: ['Drill Ground', 'tests & builds'], camp: ['Encampment', 'awaiting your message'], harbor: ['Harbor', 'git & deploys'], boats: ['Boat Dock', 'web & browser'],
      },
      structures: { fort: 'Fortress', catapult: 'Siege Engine', trireme: 'Trireme', statue: 'Statue', theater: 'Theater', temple: 'Temple', stoa: 'Stoa' },
      structuresFallback: { fort: 'Fortress', catapult: 'Siege Engine', trireme: 'Trireme', statue: 'Statue', theater: 'Theater', temple: 'Temple', stoa: 'Stoa' },
    },
    ateny: {
      hero: ['architect', 'architects', 'architects', 'architects'],
      helper: ['craftsman', 'craftsmen', 'craftsmen', 'craftsmen'],
      worker: ['Athenian', 'Athenians', 'Athenians', 'Athenians'],
      heroRole: 'Architect, leads the crew',
      helperRole: 'Craftsman, works in the crew',
      helperRoleWorkflow: 'Workflow craftsman, works in the crew',
      squad: 'crew',
      squadOf: 'crew',
      leaderOf: 'architect',
      acts: {
        forge: 'casts bronze in the Foundry', archive: 'reads scrolls in the Metroon', drill: 'trains in the Palaestra',
        treasury: 'carries silver in the Mint', scribe: 'writes in the Royal Stoa', painter: 'paints vases in the Pottery',
        harbor: 'loads a trireme in Piraeus', sail: 'sails a courier boat', site: 'confers at the build site',
        camp: 'dozes after the symposium', palace: 'waits with an olive branch for your decision',
        walk: 'on the way', carry: 'carries cargo',
      },
      atAgora: 'waiting in the agora for a build site',
      goingTo: 'going to: ',
      placeSite: 'build site',
      placeAgora: 'agora',
      statusWaiting: 'awaiting your decision',
      statusIdle: 'dozing, awaiting message',
      statusBusy: 'working',
      alarm: 'Architect awaits your decision before the Bouleuterion.',
      orderLabel: 'Decree',
      stats: {
        busy: 'at work', waiting: 'awaiting decision', idle: 'dozing',
        heroTitle: 'Claude Code sessions (architects)',
        busyTitle: 'Architects and craftsmen currently working',
        waitingTitle: 'Sessions awaiting your decision (at the Bouleuterion)',
        idleTitle: 'Sessions awaiting your message (at the Symposium)',
        helperTitle: 'Subagents and workflow agents (craftsmen)',
      },
      sound: {
        off: 'Sound muted (bronze bell when awaiting decision at Bouleuterion; embers when resting)',
        blocked: 'Sound enabled: click the page so the browser allows audio',
        on: 'Sound enabled: bronze bell when awaiting decision; embers crackle when resting',
      },
      page: {
        title: `${window.KIS_CONFIG?.name || 'Agent Kingdom'}: Athens — architects at work`,
        tagline: 'Your architects at work',
        emptyTitle: 'Quiet in the Agora',
        emptyText: 'No architect is working right now. Start a Claude Code session or switch to ',
        labelsTitle: 'Place names and labels above Athenians',
        soundTitle: 'Bronze bell when awaiting decision; embers crackle at the Symposium',
        chronicle: 'Chronicle',
        chronicleEmpty: 'The chronicle is empty.',
        mapLabel: 'Map of Athens: architects at work',
      },
      places: {
        palace: ['Bouleuterion', 'awaiting your decision'], archive: ['Metroon', 'reading & search'],
        treasury: ['Mint', 'databases'], forge: ['Bronze Foundry', 'writing code'],
        scribe: ['Royal Stoa', 'docs & copy'], painter: ['Vase Workshop', 'graphics & UI'],
        drill: ['Palaestra', 'tests & builds'], camp: ['Symposium', 'awaiting your message'],
        harbor: ['Piraeus', 'git & deploys'], boats: ["Couriers' Dock", 'web & browser'],
      },
      placesFallback: {
        palace: ['Bouleuterion', 'awaiting your decision'], archive: ['Metroon', 'reading & search'],
        treasury: ['Mint', 'databases'], forge: ['Bronze Foundry', 'writing code'],
        scribe: ['Royal Stoa', 'docs & copy'], painter: ['Vase Workshop', 'graphics & UI'],
        drill: ['Palaestra', 'tests & builds'], camp: ['Symposium', 'awaiting your message'],
        harbor: ['Piraeus', 'git & deploys'], boats: ["Couriers' Dock", 'web & browser'],
      },
      structures: {
        fort: 'Dipylon Gate', catapult: 'Battering Tortoise', trireme: 'Trireme', statue: 'Statue of Athena',
        theater: 'Theater', temple: 'Ionic Temple', stoa: 'Stoa Poikile',
      },
      structuresFallback: {
        fort: 'Dipylon Gate', catapult: 'Battering Tortoise', trireme: 'Trireme', statue: 'Statue of Athena',
        theater: 'Theater', temple: 'Ionic Temple', stoa: 'Stoa Poikile',
      },
    },
    naparstkowo: {
      hero: ['designer', 'designers', 'designers', 'designers'],
      helper: ['assistant', 'assistants', 'assistants', 'assistants'],
      worker: ['sprite', 'sprites', 'sprites'],
      heroRole: 'Designer, leads the team',
      helperRole: 'Assistant, supports the team',
      helperRoleWorkflow: 'Workflow assistant, supports the team',
      squad: 'team',
      squadOf: 'team',
      leaderOf: 'designer',
      acts: {
        forge: 'sews in the Sewing Room', archive: 'browses swatches in the Swatch Library', drill: 'fits in the Fitting Room',
        treasury: 'sorts buttons in the Haberdashery', scribe: 'types at the Desk', painter: 'paints in the Studio',
        harbor: 'packs parcels at the Parcel Dock', sail: 'sails a paper boat', site: 'confers at the build mat',
        camp: 'naps in the Nap Nook', palace: 'waits for your decision', walk: 'on the way', carry: 'carries supplies',
      },
      atAgora: 'waiting under the Lamp for a free mat',
      placeSite: 'build mat',
      placeAgora: 'Lamp Square',
      statusWaiting: 'awaiting your decision',
      statusIdle: 'napping, awaiting message',
      statusBusy: 'working',
      alarm: 'Designer awaits your decision by the Client Armchair.',
      orderLabel: 'Wish',
      stats: { busy: 'at work', waiting: 'awaiting decision', idle: 'napping' },
      sound: {
        off: 'Sound muted (chime when awaiting your decision; candle crackle when napping)',
        blocked: 'Sound enabled: click the page so the browser allows audio',
        on: 'Sound enabled: chime when awaiting decision; candle crackle when napping',
      },
      page: {
        title: `${window.KIS_CONFIG?.name || 'Agent Kingdom'}: Thimbleton — sprites at work`,
        tagline: 'Your sprites at work',
        emptyTitle: 'Quiet in Thimbleton',
        emptyText: 'No sprite is working right now. Start a Claude Code session or switch to ',
        labelsTitle: 'Place names and labels above sprites',
        soundTitle: 'Chime when awaiting your decision; candle crackle in the Nap Nook',
        chronicle: 'Notebook',
        chronicleEmpty: 'The notebook is empty.',
        mapLabel: 'Map of sprites at work',
      },
      places: {
        palace: ['Client Armchair', 'awaiting your decision'], archive: ['Swatch Library', 'reading & search'],
        treasury: ['Haberdashery', 'databases'], forge: ['Sewing Room', 'writing code'], scribe: ['Typewriter Desk', 'docs & copy'],
        painter: ['Watercolor Studio', 'graphics & UI'], drill: ['Fitting Room', 'tests & builds'],
        camp: ['Nap Nook', 'awaiting your message'], harbor: ['Parcel Dock', 'git & deploys'],
        boats: ['Paper Boat Dock', 'web & browser'],
      },
      structures: { fort: 'Cardboard House', catapult: 'Loom', trireme: 'Paper Ship', statue: 'Contour Armchair', theater: 'Puppet Theater', temple: 'Globe', stoa: 'Sideboard' },
    },
  };

  // Podpięcie pod KISThemes (wczytane tuż przed i18n.js)
  if (window.KISThemes && lang === 'en') {
    const origList = window.KISThemes.list;
    window.KISThemes.list = (opts) => origList(opts).map((item) => {
      const def = window.KISThemes.get(item.key);
      const en = THEME_LABELS_EN[item.key] || {};
      return {
        ...item,
        label: def?.labelEn || en.label || item.label,
        short: def?.shortEn || en.short || def?.labelEn || en.label || item.short,
      };
    });

    const origResolve = window.KISThemes.resolve;
    let patched = null;
    window.KISThemes.resolve = () => {
      if (patched) return patched;
      const T = origResolve();
      const chain = window.KISThemes.chain(T.key);
      let words = window.KISThemes.merge(T.words, WORDS_EN.core);
      for (const k of chain) {
        if (WORDS_EN[k]) words = window.KISThemes.merge(words, WORDS_EN[k]);
        const d = window.KISThemes.get(k);
        if (d?.wordsEn) words = window.KISThemes.merge(words, d.wordsEn);
      }
      if (window.KIS_CONFIG?.name) {
        words.page = { ...words.page, brand: window.KIS_CONFIG.name };
      }
      const enLbl = THEME_LABELS_EN[T.key] || {};
      const def = window.KISThemes.get(T.key) || {};
      T.label = def.labelEn || enLbl.label || T.label;
      T.short = def.shortEn || enLbl.short || T.label;
      T.words = words;
      patched = T;
      return T;
    };
  } else if (window.KISThemes && window.KIS_CONFIG?.name) {
    const origResolve = window.KISThemes.resolve;
    let patched = null;
    window.KISThemes.resolve = () => {
      if (patched) return patched;
      const T = origResolve();
      T.words.page = {
        ...T.words.page,
        brand: window.KIS_CONFIG.name,
        title: `${window.KIS_CONFIG.name} — agenci przy pracy`,
      };
      patched = T;
      return T;
    };
  }

  function applyDom() {
    const $ = (s) => document.querySelector(s);
    if (window.KIS_CONFIG?.name) {
      const h1 = $('.hud .brand h1');
      if (h1) h1.textContent = window.KIS_CONFIG.name;
    }
    const langBtn = $('#toggleLang');
    if (langBtn) {
      langBtn.textContent = lang === 'en' ? 'EN' : 'PL';
      langBtn.title = tr('Język interfejsu: Polski (kliknij, aby przełączyć na angielski)', 'Interface language: English (click to switch to Polish)');
      langBtn.addEventListener('click', () => setLang(lang === 'en' ? 'pl' : 'en'));
    }
    const setBtn = $('#toggleSettings');
    if (setBtn) {
      setBtn.title = tr('Ustawienia krainy, projektów i skilli', 'Realm, projects, and skills settings');
      setBtn.setAttribute('aria-label', tr('Ustawienia', 'Settings'));
      const lbl = setBtn.querySelector('.lbl');
      // W menu „Widok” to wejście do pełnego panelu Ustawień.
      if (lbl) lbl.textContent = setBtn.closest('#viewMenu') ? tr('Wszystkie ustawienia…', 'All settings…') : tr('Ustawienia', 'Settings');
    }
    if (lang !== 'en') return;

    const connSpan = $('#conn span');
    if (connSpan && connSpan.textContent === 'łączenie…') connSpan.textContent = 'connecting…';
    const modeSel = $('#modeSelect');
    if (modeSel) {
      modeSel.title = 'Data source: Live or Demo';
      modeSel.setAttribute('aria-label', 'Data source');
      const optLive = modeSel.querySelector('option[value="live"]');
      const optDemo = modeSel.querySelector('option[value="demo"]');
      if (optLive) optLive.textContent = '● Live';
      if (optDemo) optDemo.textContent = '◎ Demo';
    }
    const liveBtn = $('.controls [data-mode="live"]');
    if (liveBtn) liveBtn.textContent = 'Live';
    for (const b of document.querySelectorAll('[data-mode="demo"]')) b.textContent = 'Demo';
    const namesBtn = $('#toggleNames');
    if (namesBtn) namesBtn.textContent = 'Names';
    const labelsBtn = $('#toggleLabels');
    if (labelsBtn) labelsBtn.textContent = 'Labels';
    const soundLbl = $('#toggleSound .lbl');
    if (soundLbl) soundLbl.textContent = 'Sound';
    const legendBtn = $('#toggleLegend');
    if (legendBtn) {
      legendBtn.title = 'Legend: which model is who and what each character activity means';
      legendBtn.setAttribute('aria-label', 'Legend');
      const l = legendBtn.querySelector('.lbl');
      if (l) l.textContent = 'Legend';
    }
    const fitBtn = $('#fitView');
    if (fitBtn) {
      fitBtn.setAttribute('aria-label', 'Fit map');
      const f = fitBtn.querySelector('.full');
      const s = fitBtn.querySelector('.short');
      if (f) f.textContent = 'Fit map';
      if (s) s.textContent = 'Map';
    }
    const ttBtn = $('#toggleTopics');
    if (ttBtn) {
      ttBtn.title = 'Toggle Topics panel';
      ttBtn.setAttribute('aria-label', 'Toggle Topics panel');
      const l = ttBtn.querySelector('.tt-lbl');
      if (l) l.textContent = 'Topics';
    }
    const tHead = $('#topicsHead');
    if (tHead) tHead.textContent = 'Topics';
    const tSearch = $('#topicsSearch');
    if (tSearch) {
      tSearch.placeholder = 'Search topic / description…';
      tSearch.setAttribute('aria-label', 'Search topics by name or description');
    }
    const tBodyNone = $('#topicsBody .none');
    if (tBodyNone) tBodyNone.textContent = 'Loading topics…';
    const themeLbl = $('#themePickLbl');
    if (themeLbl) themeLbl.textContent = 'Map style';
    const sideH2 = $('#sidePanel > h2');
    if (sideH2) sideH2.textContent = 'Sites';
    const sideH3 = $('#sidePanel > h3');
    if (sideH3) sideH3.textContent = 'Projects';
    const tSide = $('#toggleSide');
    if (tSide) {
      tSide.title = 'Toggle side panel';
      tSide.setAttribute('aria-label', 'Toggle side panel');
    }
    const pKicker = $('#planKicker');
    if (pKicker) pKicker.textContent = 'Build plan';
    const pClose = $('#planClose');
    if (pClose) {
      pClose.title = 'Close (Esc)';
      pClose.setAttribute('aria-label', 'Close plan (Esc)');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyDom, { once: true });
  else applyDom();

  return { lang, tr, setLang, applyDom };
})();

