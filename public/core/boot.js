'use strict';
// Ładowarka strony: wybiera styl mapy (KISThemes.pick), od razu w <head> wstawia jego arkusze stylów i ikonę karty,
// a po wczytaniu dokumentu skrypty po kolei: rdzeń, pliki motywu grupami i na końcu silnik (core/app.js).
// Skrypty wstawiamy z async = false: pobierają się równolegle, a wykonują w kolejności wstawienia.
// Atrybuty znacznika <script src=".../core/boot.js">:
//   data-engine="off"          strona podglądu (public/dev): bez silnika, dźwięku i pokazu
//   data-groups="art,places"   tylko te grupy plików motywu (domyślnie wszystkie); ?nature=1 w adresie dokłada przyrodę
// window.KISBoot = { theme, base, root, ready, files }: ready spełnia się THEME (KISThemes.resolve()) po ostatnim skrypcie.
// Motyw z „base” (themes/catalog.js) stoi na swojej bazie: najpierw pliki bazy (arkusze i każda grupa), potem własne,
// a <html> dostaje data-theme-base="<baza…>" — arkusze bazy obejmują wtedy także motyw pochodny (CONTRACT §1).
(() => {
  const T = window.KISThemes;
  const me = document.currentScript;
  const root = new URL('../', me.src); // katalog public/
  const engine = me.dataset.engine !== 'off';
  const GROUPS = ['art', 'textures', 'nature', 'landscape', 'places', 'structures', 'theme'];
  let groups = me.dataset.groups ? me.dataset.groups.split(',').map((s) => s.trim()).filter(Boolean) : GROUPS;
  try {
    if (new URLSearchParams(location.search).get('nature') === '1' && !groups.includes('nature')) groups = [...groups, 'nature'];
  } catch (e) { /* bez adresu */ }
  const CORE = ['core/model-info.js', 'core/rig.js', 'core/art.js', 'core/textures-kit.js', 'core/paint-kit.js', 'core/terrain.js', 'core/landscape.js'];
  // Tylko na mapie: dźwięk, Pokaz (agenci, plany, tematy) i panel Tematy — przed silnikiem; z silnikiem panel rozmawia
  // przez window.KISMap i zdarzenia 'kis:mode' / 'kis:live'.
  const CORE_APP = ['core/editors.js', 'core/sound.js', 'core/demo.js', 'core/demo-plans.js', 'core/demo-topics.js', 'core/topics.js', 'core/legend.js', 'core/settings.js'];

  const key = T.pick();
  T.key = key;
  const chain = T.chain(key); // [baza…, motyw]
  const defs = chain.map((k) => T.get(k) || {});
  const def = defs[defs.length - 1];
  // Ikona karty i znak w pasku: z motywu, a gdy ich nie ma — z najbliższej bazy.
  const page = Object.assign({}, ...defs.map((d) => d.page || {}));
  document.documentElement.dataset.theme = key;
  if (chain.length > 1) document.documentElement.dataset.themeBase = chain.slice(0, -1).join(' ');
  // Kolorystyka strony (CONTRACT §7.1): przed pierwszą klatką, razem z arkuszami, więc nie ma mignięcia wyjściowych barw.
  T.applyPalette(T.pickPalette(key));
  const href = (p) => new URL(p, root).href;

  const failed = [];
  let reloading = false;
  // Plik stylu innego niż domyślny nie doszedł (zerwane połączenie, restart serwera, brak pliku): raz wracamy do
  // domyślnego. Wybór zostaje zapamiętany — znacznik porażki w pamięci karty działa tylko na następne wczytanie,
  // więc kolejne F5 spróbuje znowu (bez pętli przeładowań). Przy ?theme= w adresie zostajemy (ktoś właśnie sprawdza
  // ten styl).
  function onFail(item) {
    failed.push(item.f);
    console.warn(`[motywy] nie wczytano ${item.f}`);
    if (item.g === 'core' || item.g === 'engine' || key === T.DEFAULT || reloading) return;
    let param = false;
    try { param = new URLSearchParams(location.search).has('theme'); } catch (e) { /* bez adresu */ }
    if (param) return;
    reloading = true;
    // Bez pamięci karty znacznik się nie zapisze — wtedy, jak dawniej, zapominamy wybór (inaczej pętla przeładowań).
    if (!T.markFailed(key)) T.forget();
    location.reload();
  }

  // Od razu: arkusze motywu i jego baz (po style.css, więc nadpisują bazę strony) i ikona karty. blocking="render":
  // przeglądarka nie maluje strony, zanim arkusze dojdą (inaczej pierwsze klatki pokazałyby wygląd domyślny).
  for (const d of defs) {
    for (const css of d.files?.css || []) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.setAttribute('blocking', 'render');
      l.href = href(css);
      l.onerror = () => onFail({ f: css, g: 'css' });
      document.head.append(l);
    }
  }
  if (page.favicon) {
    let l = document.querySelector('link[rel="icon"]');
    if (!l) {
      l = document.createElement('link');
      l.rel = 'icon';
      document.head.append(l);
    }
    l.href = page.favicon;
  }

  // Pliki motywu grupami; w każdej grupie najpierw pliki baz, więc motyw może zacząć od cudzych rysunków i słów
  // i podmieniać je po kawałku.
  const files = [];
  for (const g of GROUPS) {
    if (!groups.includes(g)) continue;
    for (const d of defs) files.push(...(d.files?.[g] || []).map((f) => ({ f, g, base: d !== def })));
  }
  const list = [
    ...CORE.map((f) => ({ f, g: 'core' })),
    ...(engine ? CORE_APP.map((f) => ({ f, g: 'core' })) : []),
    ...files,
    ...(engine ? [{ f: 'core/app.js', g: 'engine' }] : []),
  ];

  let done;
  const ready = new Promise((r) => { done = r; });
  window.KISBoot = { theme: key, base: chain.slice(0, -1), root: root.href, ready, files: list.map((x) => x.f) };

  function go() {
    document.body.dataset.theme = key;
    if (page.emblem) {
      const e = document.querySelector('.hud .emblem');
      if (e) e.outerHTML = page.emblem;
    }
    let left = list.length;
    const settle = () => {
      left -= 1;
      if (!left) done(T.resolve());
    };
    if (!left) {
      done(T.resolve());
      return;
    }
    for (const item of list) {
      const s = document.createElement('script');
      s.src = href(item.f);
      s.async = false;
      s.onload = settle;
      s.onerror = () => {
        onFail(item);
        settle();
      };
      document.head.append(s);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
  else go();
})();
