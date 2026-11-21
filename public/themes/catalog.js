'use strict';
// Katalog stylów mapy (motywów). Nowy styl = pliki w themes/<klucz>/ i jeden wpis tutaj; silnik się nie zmienia.
// Ścieżki są względem katalogu public/. Ładowarka (core/boot.js) wstawia arkusze „css” od razu w <head>, a skrypty
// po rdzeniu grupami w tej kolejności: art, textures, nature, landscape, places, structures, theme (słowa, UI,
// parametry), na końcu silnik. Kontrakt plików motywu: themes/CONTRACT.md.
//   label / short  nazwa stylu w kontrolce „Styl mapy” (i w dymku) / krótka nazwa na wąskiej mapie (≤ 800 px)
//   hidden         styl dostępny tylko przez ?theme=<klucz> (w trakcie budowy); kontrolka go nie pokazuje
//   base           styl, na którym nowy styl stoi: wszystkie pliki bazy (arkusze i każda grupa) wczytują się przed
//                  własnymi, a części bazy (słowa, imiona, kolory, UI, postać, przyroda, wygląd, animacje) leżą pod
//                  własnymi — nowy styl podmienia tylko to, co ma inne. <html> dostaje data-theme-base="<baza>", więc
//                  arkusze bazy obejmują styl pochodny, gdy ich reguły zaczynają się od
//                  html:is([data-theme="<baza>"], [data-theme-base~="<baza>"])
//   page           favicon (adres) i emblem (SVG znaku w pasku) ustawia ładowarka przed skryptami; icon (SVG)
//                  to znak stylu na przycisku kontrolki „Styl mapy”
KISThemes.register('antyk', {
  label: 'Antyk',
  short: 'Antyk',
  page: {
    icon: '<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="8.6" fill="#a3241f" stroke="#c99a45" stroke-width="1.8"/><path d="M-3,3.6 L0,-4 L3,3.6" fill="none" stroke="#f3e5c4" stroke-width="1.8"/></svg>',
  },
  // Kolorystyki strony (CONTRACT §7.1): barwy w themes/antyk/palettes.css, jeden blok zmiennych na kolorystykę.
  // Ateny stoją na Antyku, więc dostają tę samą listę. swatch to tylko podgląd w Ustawieniach: pasek, pergamin,
  // akcent (Czytelna: atrament, bo akcent bierze ze stylu), alarm — te same wartości co w palettes.css.
  // swatch samego wpisu stylu to podgląd „Wyjściowej”.
  swatch: ['#4a2e18', '#f6ead0', '#8f1a17', '#a3201b'],
  palettes: [
    { key: 'czytelna', label: 'Czytelna', labelEn: 'High contrast', swatch: ['#4a2d17', '#fcf7ea', '#24160a', '#b3261e'] },
    { key: 'oliwka', label: 'Gaj oliwny', labelEn: 'Olive grove', swatch: ['#4a2814', '#fbf7ec', '#3f5a2a', '#b8321f'] },
    { key: 'wapien', label: 'Jasny wapień', labelEn: 'Light limestone', swatch: ['#eee6d4', '#fcf8ee', '#a8813f', '#b23a26'] },
    { key: 'noc', label: 'Noc', labelEn: 'Night', swatch: ['#4a2e18', '#2e241a', '#e2b866', '#cc3a24'] },
  ],
  files: {
    css: ['themes/antyk/figure.css', 'themes/antyk/palettes.css', 'themes/antyk/rig/rig.css'],
    // Lalka ze stawami (themes/antyk/rig/, silnik core/rig.js): szkielet, silnik, części, rekwizyty, sztandar, eskorta, klipy.
    art: ['themes/antyk/art.js', ...['skeleton', 'engine', 'parts/base', 'parts/hoplite', 'parts/peltast', 'parts/poor',
      'parts/roles', 'props', 'standard', 'escort', 'clips/idle', 'clips/walk', 'clips/carry', 'clips/forge',
      'clips/archive', 'clips/scribe', 'clips/painter', 'clips/drill', 'clips/spar', 'clips/treasury',
      'clips/harbor', 'clips/sail', 'clips/site', 'clips/camp', 'clips/palace', 'clips/escort', 'legend']
      .map((k) => `themes/antyk/rig/${k}.js`)],
    textures: ['themes/antyk/textures.js'],
    nature: ['themes/antyk/nature.js'],
    landscape: ['themes/antyk/landscape.js'],
    places: ['palace', 'archive', 'treasury', 'forge', 'scribe', 'painter', 'drill', 'camp', 'harbor', 'boats'].map((k) => `themes/antyk/places/${k}.js`),
    structures: ['themes/antyk/structures.js'],
    theme: ['themes/antyk/theme.js'],
  },
});

KISThemes.register('naparstkowo', {
  label: 'Naparstkowo',
  short: 'Naparstek',
  page: {
    icon: '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M-6.4,6 L-6,-2.6 C-5.6,-7.6 5.6,-7.6 6,-2.6 L6.4,6 Z" fill="#c99a45" stroke="#6b4a33" stroke-width="1.1"/><rect x="-7.4" y="4.6" width="14.8" height="2.8" rx="1.4" fill="#e4bd72" stroke="#6b4a33" stroke-width=".9"/><circle cx="0" cy="-8" r="1.9" fill="#f48270"/></svg>',
    favicon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-10 -10 20 20'%3E%3Cpath d='M-6.4,6 L-6,-2.6 C-5.6,-7.6 5.6,-7.6 6,-2.6 L6.4,6 Z' fill='%23c99a45' stroke='%236b4a33' stroke-width='1.1'/%3E%3Crect x='-7.4' y='4.6' width='14.8' height='2.8' rx='1.4' fill='%23e4bd72' stroke='%236b4a33' stroke-width='.9'/%3E%3Ccircle cx='0' cy='-8' r='1.9' fill='%23f48270'/%3E%3C/svg%3E",
    emblem: '<svg class="emblem" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9" fill="#f6efe2" stroke="#c99a45" stroke-width="1.4"/><path d="M-5.2,4.6 L-4.9,-1.8 C-4.6,-6.2 4.6,-6.2 4.9,-1.8 L5.2,4.6 Z" fill="#c99a45" stroke="#6b4a33" stroke-width=".7"/><g fill="#8a6125" opacity=".75"><circle cx="-2.4" cy="-1.6" r=".55"/><circle cx="0" cy="-1.6" r=".55"/><circle cx="2.4" cy="-1.6" r=".55"/><circle cx="-1.2" cy=".6" r=".55"/><circle cx="1.2" cy=".6" r=".55"/><circle cx="-2.4" cy="2.6" r=".55"/><circle cx="0" cy="2.6" r=".55"/><circle cx="2.4" cy="2.6" r=".55"/></g><rect x="-6.1" y="3.8" width="12.2" height="2.4" rx="1.2" fill="#e4bd72" stroke="#6b4a33" stroke-width=".6"/><path d="M-1.6,-6.6 L1.6,-6.6 L2.6,-4.2 L-2.6,-4.2 Z" fill="#f48270" stroke="#6b4a33" stroke-width=".5"/></svg>',
  },
  files: {
    css: ['themes/naparstkowo/theme.css', 'themes/naparstkowo/figure.css', 'themes/naparstkowo/rig/rig.css'],
    art: ['themes/naparstkowo/art.js'], // + pliki lalki (rig/manifest.js, niżej)
    textures: ['themes/naparstkowo/textures.js'],
    nature: ['themes/naparstkowo/nature.js'],
    landscape: [...['kit', 'sofa', 'sideboard', 'armchair', 'ottoman', 'yarn', 'shelf', 'monstera', 'olive', 'ficus', 'walls'].map((k) => `themes/naparstkowo/room/${k}.js`), 'themes/naparstkowo/landscape.js'],
    places: ['kit', 'palace', 'archive', 'treasury', 'forge', 'scribe', 'painter', 'drill', 'camp', 'harbor', 'boats'].map((k) => `themes/naparstkowo/places/${k}.js`),
    structures: ['themes/naparstkowo/structures.js'],
    theme: ['themes/naparstkowo/look.js', 'themes/naparstkowo/theme.js'],
  },
});
// Pliki lalki Naparstkowa (wektorowy skrzat na core/rig.js; docs/RIG.md). Listę części i klipów trzyma
// themes/naparstkowo/rig/manifest.js; wchodzi do strumienia strony tuż za tym plikiem (przed core/boot.js), a drugi
// skrypt dopisuje pliki do grupy art. Manifest wczytuje się tylko wtedy, gdy wybrany styl (?theme=, zapamiętany wybór)
// może być Naparstkowem albo stać na nim: strona Antyku ani Aten nie pobiera żadnego pliku z themes/naparstkowo/rig/.
window.npRigFiles = (m = {}) => {
  const list = ['rig/draw', 'rig/skeleton', ...(m.parts || []).map((k) => `rig/parts/${k}`), 'rig/rig', 'rig/flag', 'rig/palanquin', 'rig/view', 'rig/legend', ...(m.clips || []).map((k) => `rig/clips/${k}`)];
  const art = KISThemes.get('naparstkowo').files.art;
  KISThemes.register('naparstkowo', { files: { art: [...art, ...list.map((k) => `themes/naparstkowo/${k}.js`)] } });
};
(() => {
  let k = '';
  try { k = new URLSearchParams(location.search).get('theme') || localStorage.getItem('kis-theme') || ''; } catch (e) { /* bez adresu i pamięci */ }
  // Styl zarejestrowany wcześniej: jego łańcuch baz; zarejestrowany później (Ateny i niżej): wszystko poza znanymi
  // stylami bez Naparstkowa.
  const want = KISThemes.get(k) ? KISThemes.chain(k).includes('naparstkowo') : !!k && !['antyk', 'ateny'].includes(k);
  if (want) document.write(`<script src="${new URL('naparstkowo/rig/manifest.js', document.currentScript.src).href}"><\/script><script>window.npRigFiles(window.NP_RIG_MANIFEST)<\/script>`);
})();

// Ateny Peryklesa: ten sam silnik na bazie Antyku — obywatele w chitonach i himationach, triremy z ateńskimi żaglami,
// budowle agory i Akropol w oddali. Własne pliki podmieniają moduły Antyku kawałek po kawałku; do końca budowy ukryty.
KISThemes.register('ateny', {
  label: 'Ateny',
  short: 'Ateny',
  base: 'antyk',
  swatch: ['#4a2e18', '#f6ead0', '#24496b', '#a3201b'], // barwy wyjściowe: akcent egejski (themes/ateny/theme.css)
  page: {
    icon: '<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="8.6" fill="#3d5466" stroke="#c99a45" stroke-width="1.8"/><g transform="translate(.9,.1) scale(.9)"><path d="M-1.9,-2.2 C-3.9,-1.2 -4.6,1.6 -4.0,3.9 L-6.4,6.9 L-2.7,6.1 C-1.4,6.9 0.9,7.1 2.3,6.3 C3.9,5.3 4.5,2.7 3.9,0.4 C3.5,-1.2 2.7,-2.2 1.7,-2.6 Z" fill="#ece4d0"/><path d="M-2.1,-4.3 C-2.1,-6.5 -0.6,-7.4 1.0,-7.4 C2.6,-7.4 4.1,-6.5 4.1,-4.3 C4.1,-2.6 2.8,-1.4 1.0,-1.4 C-0.8,-1.4 -2.1,-2.6 -2.1,-4.3 Z" fill="#ece4d0"/><circle cx="-.25" cy="-4.5" r="1.2" fill="#3d5466"/><circle cx="2.25" cy="-4.5" r="1.2" fill="#3d5466"/><circle cx="-.1" cy="-4.5" r=".5" fill="#ece4d0"/><circle cx="2.4" cy="-4.5" r=".5" fill="#ece4d0"/><path d="M.55,-3.3 L1.45,-3.3 L1.0,-2.3 Z" fill="#3d5466"/><path d="M-2.9,-.2 C-2.5,2.0 -1.9,3.9 -.6,5.4" fill="none" stroke="#3d5466" stroke-width=".65" stroke-linecap="round"/><path d="M.9,.3 q.7,.6 1.4,0 M.6,2.0 q.7,.6 1.4,0 M1.3,3.7 q.6,.5 1.2,0" fill="none" stroke="#3d5466" stroke-width=".45" stroke-linecap="round" opacity=".8"/><path d="M.4,6.7 V7.9 M1.9,6.5 V7.7" stroke="#ece4d0" stroke-width=".8" stroke-linecap="round"/></g></svg>',
    favicon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-10 -10 20 20'%3E%3Ccircle r='9' fill='%23c9c6bd' stroke='%236f6a5f' stroke-width='1.2'/%3E%3Cg transform='translate(.9,.2) scale(.95)'%3E%3Cpath d='M-1.9,-2.2 C-3.9,-1.2 -4.6,1.6 -4.0,3.9 L-6.4,6.9 L-2.7,6.1 C-1.4,6.9 0.9,7.1 2.3,6.3 C3.9,5.3 4.5,2.7 3.9,0.4 C3.5,-1.2 2.7,-2.2 1.7,-2.6 Z' fill='%233f3c36'/%3E%3Cpath d='M-2.1,-4.3 C-2.1,-6.5 -0.6,-7.4 1.0,-7.4 C2.6,-7.4 4.1,-6.5 4.1,-4.3 C4.1,-2.6 2.8,-1.4 1.0,-1.4 C-0.8,-1.4 -2.1,-2.6 -2.1,-4.3 Z' fill='%233f3c36'/%3E%3Ccircle cx='-.25' cy='-4.5' r='1.2' fill='%23c9c6bd'/%3E%3Ccircle cx='2.25' cy='-4.5' r='1.2' fill='%23c9c6bd'/%3E%3Ccircle cx='-.1' cy='-4.5' r='.5' fill='%233f3c36'/%3E%3Ccircle cx='2.4' cy='-4.5' r='.5' fill='%233f3c36'/%3E%3Cpath d='M.55,-3.3 L1.45,-3.3 L1.0,-2.3 Z' fill='%23c9c6bd'/%3E%3Cpath d='M-2.9,-.2 C-2.5,2.0 -1.9,3.9 -.6,5.4' fill='none' stroke='%23c9c6bd' stroke-width='.65' stroke-linecap='round'/%3E%3Cpath d='M.9,.3 q.7,.6 1.4,0 M.6,2.0 q.7,.6 1.4,0 M1.3,3.7 q.6,.5 1.2,0' fill='none' stroke='%23c9c6bd' stroke-width='.45' stroke-linecap='round' opacity='.8'/%3E%3Cpath d='M.4,6.7 V7.9 M1.9,6.5 V7.7' stroke='%233f3c36' stroke-width='.8' stroke-linecap='round'/%3E%3C/g%3E%3C/svg%3E",
    emblem: '<svg class="emblem" viewBox="-10 -10 20 20" aria-hidden="true"><defs><radialGradient id="at-emb-g" cx="40%" cy="34%" r="72%"><stop offset="0" stop-color="#e2dfd6"/><stop offset=".55" stop-color="#c9c6bd"/><stop offset="1" stop-color="#9c978b"/></radialGradient></defs><circle r="9" fill="url(#at-emb-g)" stroke="#6f6a5f" stroke-width=".9"/><circle r="7.8" fill="none" stroke="#a7a296" stroke-width=".45"/><g transform="translate(1.3,.4) scale(.86)"><path d="M-1.9,-2.2 C-3.9,-1.2 -4.6,1.6 -4.0,3.9 L-6.4,6.9 L-2.7,6.1 C-1.4,6.9 0.9,7.1 2.3,6.3 C3.9,5.3 4.5,2.7 3.9,0.4 C3.5,-1.2 2.7,-2.2 1.7,-2.6 Z" fill="#4f4c45"/><path d="M-2.1,-4.3 C-2.1,-6.5 -0.6,-7.4 1.0,-7.4 C2.6,-7.4 4.1,-6.5 4.1,-4.3 C4.1,-2.6 2.8,-1.4 1.0,-1.4 C-0.8,-1.4 -2.1,-2.6 -2.1,-4.3 Z" fill="#4f4c45"/><circle cx="-.25" cy="-4.5" r="1.2" fill="#c6c2b8"/><circle cx="2.25" cy="-4.5" r="1.2" fill="#c6c2b8"/><circle cx="-.1" cy="-4.5" r=".5" fill="#4f4c45"/><circle cx="2.4" cy="-4.5" r=".5" fill="#4f4c45"/><path d="M.55,-3.3 L1.45,-3.3 L1.0,-2.3 Z" fill="#c6c2b8"/><path d="M-2.9,-.2 C-2.5,2.0 -1.9,3.9 -.6,5.4" fill="none" stroke="#c6c2b8" stroke-width=".65" stroke-linecap="round"/><path d="M.9,.3 q.7,.6 1.4,0 M.6,2.0 q.7,.6 1.4,0 M1.3,3.7 q.6,.5 1.2,0" fill="none" stroke="#c6c2b8" stroke-width=".45" stroke-linecap="round" opacity=".8"/><path d="M.4,6.7 V7.9 M1.9,6.5 V7.7" stroke="#4f4c45" stroke-width=".8" stroke-linecap="round"/><path d="M-7.6,-1.2 L-4.9,-6.6" stroke="#4f4c45" stroke-width=".5"/><path d="M-6.9,-2.6 c-1.4,-.4 -2,-1.4 -1.9,-2.2 c1,.1 1.8,.9 1.9,2.2 Z M-5.9,-4.5 c1.3,-.6 2.3,-.4 2.6,.2 c-.8,.6 -1.9,.6 -2.6,-.2 Z M-5.5,-5.4 c-1.2,-.7 -1.6,-1.7 -1.4,-2.4 c1,.3 1.5,1.2 1.4,2.4 Z" fill="#4f4c45"/></g><circle cx="-6.1" cy="1.5" r="1.85" fill="#4f4c45"/><circle cx="-5.35" cy=".9" r="1.55" fill="#c8c4ba"/></svg>',
  },
  files: {
    css: ['themes/ateny/theme.css', 'themes/ateny/figure.css', 'themes/ateny/rig/rig.css'],
    art: ['themes/ateny/art.js', 'themes/ateny/monument.js', 'themes/ateny/ships.js'],
    landscape: ['themes/ateny/landscape.js'],
    places: ['kit', 'palace', 'archive', 'treasury', 'forge', 'scribe', 'painter', 'drill', 'camp', 'harbor', 'boats'].map((k) => `themes/ateny/places/${k}.js`),
    structures: ['themes/ateny/structures.js'],
    theme: ['themes/ateny/look.js', 'themes/ateny/theme.js'],
  },
});
// ateny-sceneria: malowane obrazy sceny Aten (window.AT_IMG, data URI) — pierwsze w grupie art Aten, przed art.js.
KISThemes.register('ateny', { files: { art: ['themes/ateny/img/at-img.js', ...KISThemes.get('ateny').files.art] } });

// Pliki lalki Aten (docs/RIG.md; wspólny silnik core/rig.js wczytuje core/boot.js razem z rdzeniem). Listę klipów
// i strojów trzyma themes/ateny/rig/manifest.js i musi ona być znana, zanim core/boot.js policzy pliki grup. Skrypty
// stylu dochodzą dopiero po boot.js, więc manifest wchodzi do strumienia strony tuż za tym plikiem, a drugi skrypt
// dopisuje pliki lalki do grupy art. Nowy klip albo strój to tylko wpis w manifeście.
window.atRigFiles = (m = {}) => {
  const list = ['parts-data', 'rig', 'flag', 'litter', 'legend', ...(m.sets || []).map((k) => `sets/${k}`), ...(m.clips || []).map((k) => `clips/${k}`)];
  const art = KISThemes.get('ateny').files.art;
  KISThemes.register('ateny', { files: { art: [...art, ...list.map((k) => `themes/ateny/rig/${k}.js`)] } });
};
document.write(`<script src="${new URL('ateny/rig/manifest.js', document.currentScript.src).href}"><\/script><script>window.atRigFiles(window.AT_RIG_MANIFEST)<\/script>`);

// Malowane części lalek (themes/<styl>/rig/paint-data.js, tools/rig/paint): tylko dla lalki wybranego stylu, przed
// plikami lalki. Brak pliku to tylko wektor (zwykły <script> wstawiony w strumień — bez onFail z core/boot.js).
(() => {
  let k = '';
  try { k = KISThemes.pick(); } catch (e) { /* bez adresu i pamięci */ }
  const chain = KISThemes.get(k) ? KISThemes.chain(k) : [];
  const own = chain.slice().reverse().find((c) => ['ateny', 'naparstkowo', 'antyk'].includes(c));
  if (own === 'antyk' || own === 'naparstkowo') document.write(`<script src="${new URL(`${own}/rig/paint-data.js`, document.currentScript.src).href}"><\/script>`);
})();
