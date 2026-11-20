# Kontrakt stylu mapy

Agent Kingdom ma **jeden silnik** (`public/core/`) i dowolnie wiele **stylów mapy** (motywów) w `public/themes/<klucz>/`.
Styl daje rysunki, planszę, słowa i wygląd strony do każdego miejsca, które zna silnik. Nie zmienia zachowania: ta sama
siatka 50×50, działki, drzwi, stanowiska, drogi, place budów, ranking, plany, dźwięk i dane. Na stronie działa jeden
styl. Wybiera go kontrolka **„Styl mapy”** w lewym górnym rogu mapy albo `?theme=<klucz>` w adresie. Zmiana stylu
przeładowuje stronę i przywraca jej stan (README, „Jak przełączyć”).

- `antyk` — domyślny (Sparta) i wzorcowy: ma wyglądać piksel w piksel jak przed podziałem na rdzeń i style, a jego
  liczby są wartościami domyślnymi rdzenia ([antyk/README.md](antyk/README.md)).
- `naparstkowo` — skrzaty w naparstkach na podłodze pokoju projektantki, akwarela
  ([naparstkowo/README.md](naparstkowo/README.md)).
- `ateny` — na bazie `antyk` (`base: 'antyk'`): Ateny, postacie to malowane lalki na stawach z odwrotną kinematyką
  w `ateny/rig/` (opis szkieletu i klipów: [docs/RIG.md](../../docs/RIG.md)).

Każdy styl trzyma się tych samych zasad wyglądu: jakość dobrej gry strategicznej, bez emoji i dziecinnych ikon; agenci
pracują na widoku, przed budynkami (§4.2); jedno zadanie = jeden kolor, który nosi cała drużyna; wstęgi i opisy są małe
i nie zasłaniają mapy; różnorodność zamiast powtórek; żadnych liter ani cyfr w rysunkach; żadnych cudzych postaci,
marek i logo.

Jedyny wyjątek od „żadnych liter”: flaga albo proporzec postaci może nieść nazwę modelu agenta (np.
`modelInfo(vendor, model).label`), małą i czytelną dopiero po przybliżeniu — tak robią Ateny, a każdy styl może tak samo.

## 1. Pliki i wczytywanie

Każdy styl ma jeden wpis w `public/themes/catalog.js`:

```js
KISThemes.register('<klucz>', {
  label: 'Naparstkowo',   // nazwa na przycisku kontrolki „Styl mapy” i w dymku („Styl mapy: Naparstkowo”)
  short: 'Naparstek',     // krótka nazwa na wąskiej mapie (≤ 800 px szerokości): znak + short, pełna nazwa w dymku
  hidden: true,           // opcjonalnie: styl tylko przez ?theme=<klucz> (w trakcie budowy); kontrolka go nie pokazuje
  base: 'antyk',          // opcjonalnie: styl, na którym ten stoi — dowolny (niżej „Baza”)
  page: {
    icon: '<svg viewBox="-10 -10 20 20">…</svg>',  // znak stylu na przycisku kontrolki
    favicon: 'data:image/svg+xml,…',              // ikona karty, ustawiana od razu (bez mignięcia domyślnej)
    emblem: '<svg class="emblem" …>…</svg>',      // zastępuje znak w pasku u góry
  },
  files: {                                        // ścieżki względem public/
    css: ['themes/<klucz>/theme.css'],            // arkusze stylu: do <head> od razu, po style.css
    art: [...], textures: [...], nature: [...], landscape: [...], places: [...], structures: [...],
    theme: [...],                                 // zawsze na końcu: słowa, UI, wygląd planszy, parametry
  },
});
```

**Wybór stylu** (`KISThemes.pick()`): `?theme=<klucz>` (także ukryty) → zapamiętany wybór `localStorage['kis-theme']`
(ukryty pomijamy, nieistniejący usuwamy) → `antyk`. Nieznany `?theme=` daje ostrzeżenie w konsoli i Antyk. Kontrolka
„Styl mapy” pojawia się przy co najmniej dwóch stylach; style ukryte pokazuje tylko wtedy, gdy adres ma `?theme=`.

**Kolejność.** `index.html` ma w `<head>`, po `style.css`: `core/themes.js` (rejestr) → `themes/catalog.js` (wpisy
stylów) → `core/boot.js` (ładowarka). Ładowarka:

1. od razu: `data-theme="<klucz>"` na `<html>` (i `data-theme-base="<baza…>"`, gdy styl ma bazę), arkusze baz i stylu
   z `blocking="render"` (pierwsza klatka jest już w tym stylu), ikona karty (ze stylu albo z najbliższej bazy);
2. po wczytaniu dokumentu: `data-theme` na `<body>`, znak w pasku (`page.emblem`), potem skrypty z `async = false`
   (pobierają się równolegle, wykonują po kolei):
   - rdzeń: `core/art.js, core/textures-kit.js, core/paint-kit.js, core/terrain.js, core/landscape.js`;
   - tylko na mapie: `core/sound.js, core/demo.js, core/demo-plans.js`;
   - grupy stylu w kolejności `art, textures, nature, landscape, places, structures, theme`, w każdej grupie najpierw
     pliki baz, potem własne;
   - na końcu silnik `core/app.js`, który raz czyta `THEME = KISThemes.resolve()`.

`window.KISBoot = { theme, base, root, ready, files }`: `files` to pełna lista wczytywanych plików (w konsoli widać
kolejność), a `ready` spełnia się THEME po ostatnim skrypcie (na to czekają strony podglądu). Strony podglądu
(`public/dev`) mają w znaczniku ładowarki `data-engine="off"` (bez silnika, dźwięku i pokazu) i `data-groups="art,places,…"`
(tylko te grupy; `?nature=1` w adresie dokłada przyrodę). Bez `?theme=` pokazują styl wybrany na mapie.

**Plik, który się nie wczytał.** Gdy nie dojdzie plik stylu innego niż domyślny (z dowolnej grupy albo arkusz), strona
raz przeładowuje się w Antyku. Wybór zostaje zapamiętany: znacznik `kis-theme-fail` w `sessionStorage` działa tylko na
jedno wczytanie, więc następne F5 próbuje wybranego stylu znowu. Z `?theme=` w adresie strona zostaje przy wybranym stylu
(ktoś go właśnie sprawdza). Gdy karta nie ma `sessionStorage`, wybór jest zapominany (inaczej pętla przeładowań). Błąd
pliku rdzenia nie zmienia stylu.

**Baza.** `base: '<klucz>'` może wskazać dowolny styl, także taki, który sam ma bazę (`KISThemes.chain(klucz)` =
`[baza bazy…, baza, klucz]`). Ładowarka wczytuje przed własnymi wszystkie pliki bazy: arkusze i każdą grupę, także
`theme`, a brakującą ikonę karty i znak w pasku (`page.favicon`, `page.emblem`) bierze z najbliższej bazy. `resolve()`
kładzie części bazy (słowa, imiona, kolory, UI, postać, przyroda, wygląd, animacje) pod częściami stylu. Styl podaje więc
tylko to, co ma inne, a własne moduły (`Places.<klucz>`, `Structures.<typ>`, rysunki w `Art`) podmieniają moduły bazy
jeden po drugim. Znak na przycisku kontrolki (`page.icon`) styl daje zawsze sam. Arkusze bazy obejmują styl pochodny
tylko wtedy, gdy ich reguły zaczynają się od `html:is([data-theme="<baza>"], [data-theme-base~="<baza>"])` (§7).

Pliki stylu wypełniają te same zmienne globalne co zawsze, więc moduły zostają małe i niezależne:

| Zmienna | Kto ją tworzy | Co dokłada styl |
| --- | --- | --- |
| `window.Art` | `core/art.js`: rzut, bryły, ściany, cienie, `fire`, `smoke`, `ANIM`, `DEFS` rdzenia | `Object.assign(window.Art, {…})`: postać, narzędzia, łodzie, flagi, pomnik, przyroda, własne definicje (`A.DEFS += …`) — §3 |
| `window.Places` | styl | `window.Places.<klucz> = {…}` dla 10 kluczy — §4 |
| `window.Structures` | styl | `fort … stoa`, `decor`, `lot` — §5 |
| `window.Textures` | styl, przez `KISCore.textures` | 13 faktur planszy — §6.1 |
| `window.Landscape` | `core/landscape.js`: `coastX`, `seaAt`, `outside`, puste `mountains` | `Landscape.mountains`: tło za tylnymi krawędziami — §6.3 |
| `KISThemes` | `core/themes.js` | `KISThemes.register('<klucz>', { words, names, team, ui, figure, nature, look, anim })` — §2 |
| `KISCore` | `core/textures-kit.js` (`textures`), `core/paint-kit.js` (`imageCache`, `workerPool`) | korzysta z nich — §6.1, §6.3 |
| `window.NatureMountainsPending` | styl, którego tło maluje się później | liczba obrazów tła w toku — §6.3 |

Styl nie zmienia `public/core/*`, `public/style.css`, folderów innych stylów ani ich wpisów w `catalog.js`. Potrzebny
nowy hak silnika? Najpierw rdzeń (neutralny, z wartością domyślną równą liczbom Antyku), potem styl.

## 2. Części stylu: `KISThemes.register(klucz, część)`

Części scalają się w głąb: obiekty klucz po kluczu, a tablice, funkcje i wartości zastępują poprzednie, więc styl może
rejestrować z kilku plików. Wszystko jest opcjonalne: brakująca wartość = wartość domyślna rdzenia (neutralne słowa
i liczby Antyku; całość w konsoli: `KISThemes.defaults`). Silnik czyta wszystko raz: `THEME = KISThemes.resolve()`.
Prócz części `THEME` ma `key, label, short, hidden, base` i rysunki: `art` (`window.Art`), `places`, `structures`,
`textures`, `landscape`.

**Granica silnik–styl.** Każda funkcja w `figure`, `ui`, `nature` i `look` jest pod strażą: wyjątek trafia raz do
konsoli (`[motywy] <ścieżka>: błąd w funkcji stylu, dalej wartość domyślna`), a wynik daje funkcja domyślna rdzenia
(gdy jej brak — `undefined`, a silnik ma własny zapas). Strażnik wiąże `this` z obiektem części, więc `this.tool(…)`
w `figure.render` działa. Wywołania rysunków (miejsca, pomnik, przyroda, budowy, działki, tło, postać) silnik też łapie:
zepsuty rysunek znika z mapy albo zastępuje go zapas rdzenia, w konsoli zostaje błąd, a reszta mapy działa.

| Klucz | Kształt | Domyślnie (rdzeń) | Antyk | Do czego |
| --- | --- | --- | --- | --- |
| `words` | §2.1 | neutralne polskie słowa | własny słownik (`antyk/theme.js`) | każdy napis silnika |
| `names` | `{ heroes: string[], helpers: string[] }` | Ada, Bruno…; Alfa, Beta… | imiona greckie | imię agenta: z jego id, bez powtórek, póki starcza imion |
| `team` | `string[10]`, `#rrggbb` | paleta Antyku | ta sama | jedno zadanie = jeden kolor; `team[i]` to kolor i-tej działki budowy (nowa budowa bierze pierwszą wolną, więc pierwsze kolory widać najczęściej) |
| `ui.icons` | `{ hero, busy, waiting, idle, helper }` → SVG 32×32 | proste znaki | hełm, młot, pieczęć, ognisko, pelta | statystyki w pasku |
| `ui.shield(color)` | → `<svg class="shield" …>` | koło w kolorze drużyny | tarcza z lambdą | znak drużyny w panelu „Budowy” (kolor już bezpieczny dla atrybutu) |
| `ui.ribbon(w, color)` | → SVG ciała wstęgi o szerokości `w`, środek w (0,0) | wstęga Antyku z jaskółczymi ogonami | ta sama | wstęgi budów; napis i pieczęć „!” kładzie silnik |
| `ui.inkOn(color)` | → kolor napisu | jasność > 0,6 → `#2a1708`, inaczej `#f6ead0` | ciemny tylko na `#e2dccb` i `#c9a227` | napis na wstędze |
| `figure` | §3.1 | skala i narzędzia Antyku | wartości rdzenia | postacie na mapie i w podglądzie |
| `nature` | §2.2 | liczby Antyku | wartości rdzenia | co rośnie gdzie |
| `look` | §6.2 | `Terrain.DEFAULT_LOOK` + klucze silnika | wartości rdzenia | plansza, minimapa, wypiek, podgląd |
| `anim` | `string[]` | `[]` | — | dodatkowe klasy animacji, które zostają żywe nad wypieczoną bitmapą (suma z bazami) |

### 2.1 Słowa (`words`)

Napisy i odmiany po liczebniku `[1, 2–4, 5+, 22–24…]`, np. `['projektant', 'projektanci', 'projektantów', 'projektantów']`.
Czwarta forma jest opcjonalna i służy rzeczownikom męskoosobowym: silnik bierze ją dla 22–24, 32–34, 102–104…
(„22 projektantów”, ale „2 projektanci”). Bez niej bierze formę 2–4, co pasuje do „22 skrzaty”.

- jednostki `hero`, `helper`, `worker`; role `heroRole`, `helperRole`, `helperRoleWorkflow`; zespół: `squad`
  („zespół: 3 pomocników”), `squadOf` i `leaderOf` (dopełniacz: „120 akcji projektanta, 300 zespołu”);
- `acts.{forge, archive, drill, treasury, scribe, painter, harbor, sail, site, camp, palace, walk, carry}` — co agent tam robi;
- `atAgora`, `goingTo` (przedrostek, np. „idzie: ”), `placeSite`, `placeAgora`;
- `statusWaiting`, `statusIdle`, `statusBusy` (panel), `alarm` (podpowiedź budowy), `orderLabel` (etykieta polecenia);
- `stats.{busy, waiting, idle, heroTitle, busyTitle, waitingTitle, idleTitle, helperTitle}` (pasek);
- `sound.{off, blocked, on}` (dymek przycisku dźwięku);
- `page.{title, brand, tagline, emptyTitle, emptyText, namesTitle, labelsTitle, soundTitle, chronicle, chronicleEmpty, mapLabel, hint}`
  (silnik wpisuje je do strony przy starcie; `emptyText` to tekst przed przyciskiem „Pokaz”);
- `places.<klucz>: [nazwa, podpis]` i `structures.<typ>: nazwa` — wygrywają z nazwami w modułach rysunków (przydatne, gdy
  styl stoi na cudzych rysunkach); `placesFallback`, `structuresFallback` — tylko gdy modułu brak.

Ogólne napisy zostają w silniku: plany, połączenie, „Budowy”, „Produkty”, „Postęp budowy”, rodzaje zadań.

### 2.2 Przyroda (`nature`)

Progi losowania na polach łąki i plaży, domyślnie (Antyk): `tree 0.075, grove 0.6, groveNoise 0.58, bush [0.955, 0.82],
bushClump 0.62, rock [0.94, 0.74], rockClump 0.66, flowers 0.9, reeds 0.18, sandRock 0.93`; pas przed przednią krawędzią
mapy `front { groveNoise 0.55, grove 0.5, tree 0.06, bush 0.94 }`; skala rodzaju `kindScale { cypress 1.1 }`. Do tego
`pickTree(v, grove, has) → rodzaj` i `pickFront(v, has) → rodzaj` (`has(rodzaj)`: czy styl ma ten rysunek) oraz
`shadow { rodzaj: [rx, ry] }` — miękki cień na płótnie terenu, `[0, 0]` = bez cienia (domyślnie `olive [20, 8],
cypress [11, 5], oak [27, 11], pine [26, 10], bush [10, 4], rock [11, 4.5], reeds [8, 3], flowers [0, 0]`). Rodzaje to
sloty rdzenia: `olive, cypress, oak, pine, bush, rock, reeds, flowers`. Slot bez rysunku silnik pomija.

## 3. Rysunki (`window.Art`)

### 3.1 Postać

Silnik rysuje agenta jako `<g class="w hero|peltast act-<czynność> v-<dostawca>" transform="translate(sx,sy) scale(strona·k,k)">`
z pierścieniem wyboru (`<ellipse class="ring">`) i wynikiem
`THEME.figure.render({ color, hero, toolKey, seed, vendor, model, effort, tier, lite })` w środku:

- `seed` — skrót id agenta (warianty, faza i tempo ruchu);
- `vendor` — dostawca (`claude`, `codex`, `gemini`, `antigravity`…; ten sam co w klasie `v-<dostawca>` na `.w`
  i `atag-<dostawca>` na opisie);
- `model` — surowa nazwa modelu albo pusty napis; `window.modelInfo(vendor, model)` z `core/model-info.js` daje
  `{ id, label, family, tier }`;
- `effort` — poziom wysiłku sesji (pomocnik dziedziczy go po sesji) albo pusty napis;
- `tier` — status postaci z `modelInfo`: `poor | modest | rich | royal` (pusty napis, gdy `modelInfo` go nie zna);
- `lite` — lekka grafika (przełącznik „Lekka grafika” w menu Widok, `?lite=1|0`, `<html data-lite>`): bez orszaku
  i innych rysunków zastępczych (lektyka, eskorta, palankin) — sama lalka w częściach swojego statusu. Silnik
  lalki (`KISRig.render`) pomija wtedy `render.alt`; styl z własnym orszakiem poza `alt` sprawdza `lite` sam.
  Po przełączeniu silnik rysuje postacie od nowa, a ozdoby mapy i śpiących w obozie zatrzymuje sam;
- `variant` — tylko w legendzie: wariant ruchu z `figure.legend().variants` (na mapie go nie ma; wariant bierz z `seed`);
- `zzz`, `boat` — na mapie silnik ich **nie podaje**, więc obowiązują wartości domyślne: `boat = true` (każda postać
  niesie schowaną łódź, widać ją tylko w `act-sail`) i `zzz = false` („zzz” nad śpiącym rysuje silnik w warstwie
  napisów). Legenda i strony podglądu dają `zzz: true` przy `camp` i `boat: true` tylko przy `sail`.

Silnik rysuje postać od nowa, gdy zmieni się kolor drużyny, model albo effort. Przy zmianie czynności nie rysuje jej od
nowa: podmienia tylko klasę `act-*` i wnętrze pierwszego `.tool`, wynikiem `figure.tool(klucz)`.

Zalecany sposób budowania postaci to wspólna lalka rdzenia (`core/rig.js`, opis w [docs/RIG.md](../../docs/RIG.md)):
szkielet na stawach z odwrotną kinematyką i klipami ruchu na czynność, ten sam, na którym stoją Ateny. Styl daje
części, stroje i klipy, a pozy z `style.css` (niżej) go nie dotyczą. Szkielet z `style.css` zostaje dla prostych postaci.

| `figure` | Domyślnie | Znaczenie |
| --- | --- | --- |
| `render({ color, hero, toolKey, seed, vendor, model, effort, tier, variant, zzz = false, boat = true })` | `A.boatBack(color) + A.warrior({ shield: color, banner: color, kind: hero ? 'hero' : 'peltast', tool, zzz }) + A.boatFront(color)` (łódź, gdy są oba rysunki i `boat`); bez `A.warrior` — prosta postać rdzenia na tym samym szkielecie | postać w układzie własnym |
| `tool(klucz)` | `A.TOOLS[klucz] \|\| ''` | narzędzie w dłoni |
| `toolOf` | `walk spear, forge hammer, archive scroll, drill thrust, treasury amphora, scribe tablet, painter brush, harbor crate, sail none, site scroll, camp spear, palace sealed` | czynność → klucz narzędzia (styl może mieć własne klucze, np. `archive: 'book'`); przy noszeniu (`carry`) — narzędzie miejsca |
| `scale` | `{ hero: 1.45, helper: 1.1 }` | skala postaci |
| `tagLift` | `58` | opis nad postacią: `sy − tagLift·k` |
| `sleepHead` | `[−20, −15]` | skąd wznosi się „zzz” nad leżącym (rysuje je silnik: `<g class="zzz-l">` w warstwie napisów) |
| `ring` | `[13, 5.5]` | pierścień wyboru (rx, ry) |
| `legend()` | brak | dane legendy postaci (`core/legend.js`, niżej); bez `tiers` legenda nie pokazuje części „Kto to jest” |
| `farScale(k)` | `null` | przy oddaleniu silnik mnoży skalę postaci (i odstępy opisu i „zzz”) przez `max(1, farScale(k))`, zaokrąglone do 0,02; `k` = piksele ekranu na jednostkę mapy (cała mapa ≈ 0,4–0,6, telefon ≈ 0,15). Naparstkowo: `min(1.5, max(1, 0.68 / k))` |

Stały obrys widoczny tylko przy oddaleniu: kopia konturu części pod nią z `vector-effect="non-scaling-stroke"`
(Naparstkowo `art.js`, `OLS`); po przybliżeniu przykrywa ją własny, skalowany obrys części.

Szkielet jest wspólny, bo pozy w `style.css` są wspólne:

- stopy w (0,0), twarzą w prawo ekranu, ok. 36 jednostek do szczytu nakrycia głowy (×1,45 ≈ 52 px);
- `<ellipse class="shadow">` pod stopami (`style.css` wypełnia ją `url(#w-shd)`, czekający `url(#w-shd-a)` — styl
  definiuje własne id i nadpisuje `.w .shadow`);
- `<g class="fig">` trzyma resztę (pozy ją obracają i przesuwają, np. leżenie w `act-camp`);
- `<g class="std">` w `.fig`: znak drużyny na plecach (schowany, gdy postać leży);
- nogi `<g transform="translate(-2,-11)"><g class="leg l">` i `translate(2.2,-11)` + `leg r` (oś w biodrze, długość ≈ 11);
- `<g class="head">` (kiwanie, rozglądanie);
- ramię `<g transform="translate(4,-21)"><g class="arm">…<g class="tool"></g>…</g></g>` — oś w barku, ramię zwisa w +y,
  dłoń w (0; 8,3); **dokładnie jedno** `.tool`;
- opcjonalnie `<g class="zzz">` (strony podglądu), łódź `<g class="boatb">` / `<g class="boatf">` z `<g class="oar">`
  i `<ellipse class="ripple">` (widać ją tylko w `act-sail`);
- `.paint` na końcu pędzla (kolory z `@keyframes palette`; styl może mieć własne).

Narzędzia wiszą od dłoni wzdłuż +y. Klasy `hero`/`peltast` na `.w` to słownictwo silnika i zostają. Postacie są bez
filtrów (jest ich wiele i żyją w SVG). Klasy stanu na `.w`, które styl może ubrać w CSS: `alert` (czeka na decyzję),
`sel` (wybrany), `hover`, `dim` (inna drużyna, gdy budowa jest w skupieniu), `enter`, `leaving`.

Atrybuty na `.w`, które silnik trzyma na bieżąco (dla CSS stylu i jego skryptów; te same daje legenda):

| Atrybut / klasa | Wartości | Znaczenie |
| --- | --- | --- |
| `v-<dostawca>` (klasa) | `v-claude`, `v-codex`, `v-gemini`, `v-antigravity`… | dostawca agenta; wspólny `style.css` barwi nim tylko pierścień wyboru |
| `data-status` | `busy`, `waiting`, `idle`, `dormant` | stan agenta: pracuje, czeka na decyzję (razem z `.alert`), bezczynny, uśpiona sesja (jak w panelu); pozwala odróżnić pomocnika, który naprawdę pracuje, od czekającego |
| `data-face` | `1`, `-1` | kierunek: w prawo / w lewo ekranu (to samo co znak w `scale(…)`; nie szukaj go w `transform`) |
| `data-returning` | `1` albo brak | pomocnik idzie z powrotem do swojej sesji, zanim zniknie (potem dostaje `.leaving`); styl może pokazać „wraca z raportem” |
| `data-role` | słowo stanowiska | tylko przy pracy na stanowisku z `role` (§4.3) |
| `data-v` | wariant | tylko w legendzie, gdy styl podał `variants` (także na `<svg class="lg-fig">`) |

Zdarzenie `kis-view` na `window` (`detail: { k, svg }`) przychodzi po każdej zmianie widoku: `k` to piksele ekranu na
jednostkę mapy. Styl może po nim np. wstrzymać postacie poza ekranem albo uprościć je przy oddaleniu (Ateny:
`rig/rig.js`).

Stałe ruchu, tylko do odczytu, w `window.KISMotion` (`core/themes.js`, dostępne już przy wczytywaniu plików stylu;
silnik czyta je stamtąd):

```js
window.KISMotion = {
  speed: 3.1,                                          // pola na sekundę
  factor: { hero: 1, helper: 1.15, carry: 0.7, sail: 0.75 }, // mnożnik prędkości: sesja, pomocnik, noszenie, rejs
  dwellMs: 4000,                                       // minimalny pobyt w jednym miejscu
  loopPauseMs: [1400, 1600],                           // pętla stanowiska: postój po kursie z ładunkiem, postój przy pracy
};
```

Prędkość postaci na mapie to `speed · factor[rodzaj]` pól na sekundę (`farScale` jej nie zmienia). Krok stylu zgrywa się
z nią z tych liczb, nie z własnych kopii.

Legenda postaci (`core/legend.js`) rysuje te same postacie tym samym `render` i bierze od stylu opcjonalne
`figure.legend()`:

```js
{
  tiers: [{ tier, act, model, look }], // statusy od najwyższego: czynność i model postaci wzorcowej, opis stroju
  views: { '<klucz>': [x, y, w, h] },  // wycinki (klucz: tier, czynność albo czynność+wariant); domyślnie [-13, -46, 40, 50]
  stage(act, v) { return '<svg…>'; },  // stanowisko za postacią
  where: { '<czynność>': 'tekst' },    // opis miejsca zamiast words.acts
  variants: { '<czynność>': [v, …] },  // kilka postaci w jednej karcie: render dostaje variant, .w i <svg> mają data-v
  prune: '.rp, .rs',                   // selektor części, które legenda usuwa, gdy są ukryte (display: none); domyślnie '.rp, .rs'
}
```

### 3.2 Rzeczy w kolorze drużyny, pomnik, przyroda, definicje

- `A.flag(gx, gy, z, color, h = 26)`, `A.standard(gx, gy, z, color, h = 48)` — flagi i proporce dla własnych budów
  i miejsc stylu (silnik ich nie woła).
- `A.monument(x0, y0)` — środek agory; silnik woła `A.monument(22.5, 22.5)` i blokuje stopę 3×3 od pola (22,22). Zwraca
  napis SVG **albo listę kawałków** `{ d, s }` / `{ ground: true, s }` jak miejsca (dywan to kawałek `ground`). Pomnik nie
  ma `.loc`, więc `.glow` jest tam nieruchome — użyj `sway`. Cień jego bloku na terenie: `look.monumentShadow`.
- Przyroda: `A.olive, A.cypress, A.bush, A.rock` (wymagane) i `A.oak, A.pine, A.reeds, A.flowers` (opcjonalne), każde
  `(gx, gy, k) → svg` ze stopą w `A.iso(gx, gy)`; `A.NATURE_DEFS` (definicje), `A.NATURE_SCALE { rodzaj: mnożnik }`;
  `A.mountain` tylko dla własnego tła.
- Zapas budów: gdy styl nie ma budowli danego typu, silnik woła `A.site(type, x0, y0, p, color, id)`, a bez niego rysuje
  prostą bryłę rdzenia z pasem w kolorze drużyny (brak `stoa` → `temple`). Wysokość budowli: `Structures.<typ>.height`,
  potem `A.STRUCT_HEIGHT[typ]`, potem 100.
- Definicje: `DEFS` rdzenia mają id `stoneL/R, brickL/R, plankL/R, plasterL/R, tileL/R, paveT, plankT, aoV, litR, roofV,
  gCol, gGlow, gParch, gWood, gBronze, w-puff`. Własne dokładaj przez `A.DEFS += '…'` z przedrostkiem stylu (Naparstkowo:
  `n-`, `nap-kit-`, `nap-<miejsce>-`, `nst-`, `nbg-`). Id muszą być niepowtarzalne na stronie; wygrywa pierwsza
  definicja danego id.

## 4. Miejsca pracy (`window.Places.<klucz>`)

Każde miejsce pracy to jeden plik, który sam się rejestruje:

```js
'use strict';
// <jedna linia po polsku: co to za miejsce>
(window.Places = window.Places || {}).<klucz> = {
  name: 'Kuźnia',                 // nazwa (words.places stylu wygrywa)
  sub: 'pisanie kodu',            // co tu robią agenci, w słowach z programowania (małą literą)
  plot: [6, 6],                   // działka [W, D] w polach — STAŁA dla klucza (§4.6)
  ground: [{ rect: [x, y, w, d], type: 'paved' }],  // nawierzchnie dla malarza terenu: paved | dirt | sand | quay | grass
  block: [[x, y, w, d]],          // prostokąty pól (całkowite), po których nie da się chodzić: budynki, duże rekwizyty
  walk: [[x, y, w, d]],           // opcjonalnie: pola do chodzenia nawet nad wodą (molo, pomost)
  water: [[x, y, w, d]],          // opcjonalnie: pola, które muszą być morzem (basen portu pod statkiem)
  door: [x, y],                   // pole, na którym kończą się trasy; do chodzenia, na brzegu działki od strony agory
  spots: [                        // 3–5 stanowisk, współrzędne ułamkowe; opcjonalnie z: wysokość stanowiska w px
    { x: 4.6, y: 2.2, face: 1, act: 'forge' },                     // face: 1 — patrzy w prawo ekranu, -1 — w lewo
    { x: 2.0, y: 4.7, face: -1, loop: [[1.5, 4.7], [3.4, 4.7]] },  // loop: przy pracy chodzi tam i z powrotem (noszenie)
  ],
  sail: [[x, y], …],              // tylko boats: pętla rejsu łódką (§4.6)
  sign: [x, y, h],                // kotwica tabliczki z nazwą nad budynkiem, h = wysokość w px
  draw(x0, y0, A) {               // A = window.Art; pole bezwzględne = x0 + lokalne x, y0 + lokalne y
    return [
      { d: x0 + 2 + y0 + 2, s: '<svg budynku>' },                     // głębokość = gx + gy środka kawałka
      { d: x0 + 4.9 + y0 + 1.9, s: A.anvil(x0 + 4.9, y0 + 1.9) },     // każdy rekwizyt to osobny kawałek
      { ground: true, s: A.shadowBox(x0 + 0.5, y0 + 0.5, 3, 3, 90) }, // kawałki ground: pod wszystkimi obiektami
    ];
  },
};
```

Wszystkie współrzędne są **lokalne dla działki**: (0,0) to jej tylny róg (góra ekranu), `x` rośnie w prawo w dół ekranu,
`y` w lewo w dół. Silnik stawia działkę w jej kotwicy na mapie. Nowy styl zachowuje 1:1 z modułu Antyku `plot, ground,
block, walk, water, door, spots, sail` i `sign[x, y]`, a zmienia `draw()`, `name`, `sub` i wysokość tabliczki. Inne
podłogi rysuje kawałkami `ground: true`, nie zmienia logicznych typów nawierzchni. Moduł bez `plot`, `door`, `spots` albo
`draw` silnik zastępuje prostym domem rdzenia na tej samej działce.

### 4.1 Rzut i skala

- `A.iso(gx, gy, h)` → `[x, y]` na ekranie; pole to romb 64×32 px; `h` to wysokość w px (w górę).
- Widoczne ściany bryły: **lewa** (`y = y0 + d`, patrzy w lewo w dół ekranu, ciemniejsza) i **prawa** (`x = x0 + w`, patrzy
  w prawo w dół, średnia) plus wierzch. Światło pada z prawej u góry; cienie na ziemi padają w lewo ekranu (`A.shadowBox`).
- Hoplita ma ok. **52 px** do szczytu nakrycia głowy (78 px ze znakiem na plecach) i ok. 35 px szerokości. Drzwi 44–52 px,
  jedna kondygnacja 56–64 px. Obwiednia wysokości miejsc (obowiązuje każdy styl, bo na niej sprawdzono zasłanianie
  stanowisk budów): palace 160–200, archive 120–150, treasury 110–140, forge 90–120 (+ komin), scribe/painter 80–110,
  magazyn 80–100, kolumnada placu ćwiczeń 70–85.
- Prymitywy rdzenia: `iso, n1, pts, poly, seg, at, shade, shadow, box, boxM, faceL, faceR, topQ, shadowBox, stairs,
  merlons, gableX, gableY, pyramid, column, wheel, fire, smoke`. `faceL(Y, x1, x2, z1, z2)` i `faceR(X, y1, y2, z1, z2)`
  dają czworokąt na ścianie. `A.boxM(…, mat)` bierze `stone | brick | plank | plaster`, dachy `A.gableX/gableY`, bruk na
  wierzchu `'pave'`. `A.part` jest tylko dla budów. Paleta Antyku i jego pomocnicze rysunki: `antyk/README.md`.

### 4.2 Najważniejsza zasada: praca NA ZEWNĄTRZ, na widoku

- Każde miejsce ma **podwórze przed budynkiem** (większe lokalne x albo y), na którym agenci pracują. Agenci nigdy nie
  wchodzą do środka, nie stoją za ścianami i nie zasłaniają ich dachy.
- Nic wysokiego nie stoi między stanowiskiem a widzem (ok. 1,5 pola w stronę +x/+y od stanowiska).
- Stanowiska leżą na polach do chodzenia (nie w `block`), osiągalnych od `door`.
- Rekwizyty mówią, co się robi. Dla pracującego twarzą w prawo (`face: 1`) rekwizyt ok. `(x + 0.32, y − 0.36)`, w lewo
  (`face: −1`) ok. `(x − 0.36, y + 0.32)` — lekko za nim, więc pracujący jest rysowany przed rekwizytem.

### 4.3 Pozy i animacje

Pozę daje `act` stanowiska (domyślnie klucz miejsca): `forge` kucie, `archive` czytanie na wysokości piersi, `drill`
pchnięcie do przodu (rekwizyt ok. 0,45 pola przed nim), `treasury` dźwiganie (z `loop`: noszenie), `scribe` pisanie,
`painter` pociągnięcia na wysokości barku (sztaluga ok. 0,4 pola przed nim), `harbor` ładunek nad głową (z `loop`:
noszenie), `camp` leżenie na plecach głową w lewo z „zzz” (ciało sięga ok. 70 px w lewo od stanowiska — połóż tam matę),
`palace` klęczenie z czymś uniesionym, `site` wskazywanie planu (tylko budowy), `sail` wiosłowanie (prowadzi silnik,
tylko `boats`). W drodze postać ma `act-walk`, a w pętli stanowiska (`loop`: skarbiec, port) między kursami
`act-carry` — noszenie z narzędziem miejsca w dłoni (`toolOf` czynności miejsca); w drodze i przy noszeniu nie ma
`data-role`.

Stanowisko może mieć też `role: '<słowo>'`. Silnik nic z nią nie robi, tylko przy pracy na tym stanowisku daje postaci
`data-role="<słowo>"` (w drodze atrybutu nie ma). Styl wybiera po niej animację, np. walkę w parze na dwóch
stanowiskach twarzą w twarz (Ateny: `themes/ateny/places/drill.js`, `rig/clips/spar.js`).

Klasy, które można dać elementom SVG w kawałkach:

- zawsze ruchome: `fl` (płomień), `cloth` (powiewająca flaga; oś w lokalnym 0,0 grupy), `bob` (unoszenie na wodzie),
  `wave`, `sway` (rzecz wisząca, kołysze się wokół lokalnego 0,0);
- ruchome tylko, gdy ktoś pracuje w miejscu (silnik dodaje miejscu `.active`; obóz jest aktywny zawsze): `smoke`
  (`A.smoke(p)`), `glow` (wypełnienie `url(#gGlow)` albo własne), iskry (`spark`), `wobble`, `hoist`, `turn` (±5° wokół
  lokalnego 0,0), `spin` (ciągły obrót wokół lokalnego 0,0);
- łodzie przy przystani `boats`: `moored m0`, `m1`, `m2` — silnik dodaje `.away`, gdy łódź wypłynęła z agentem.

`style.css` daje dymowi z ogniska `url(#campSmoke)` (definiuje go `camp.js` Antyku): zdefiniuj własne `#campSmoke` albo
nadpisz `.loc-camp .smoke .puff` w arkuszu stylu. Silnik daje grupom miejsca klasy `loc loc-<klucz>`.

### 4.4 Wypiek

Przy starcie silnik **wypieka** każdy nieruchomy kawałek do bitmapy (z ziarnem i światłem — `look.bake`). Dlatego:

1. Kawałek może używać gradientów zdefiniowanych w innym kawałku tego samego pliku (silnik zbiera przed wypiekiem
   wszystkie definicje z id), ale id muszą być niepowtarzalne między plikami.
2. Elementy z klasą animacji (`A.ANIM` + `THEME.anim`: `fl, cloth, smoke, glow, sparks, spark, wobble, hoist, turn, spin,
   sway, swing, bob, moored, dust, wave, paint, puff`) silnik wyjmuje i rysuje **nad** bitmapą kawałka. Nic nieruchomego
   w tym samym kawałku nie powinno ich przykrywać — takie części daj do osobnego, późniejszego kawałka. Nigdy nie dawaj
   filtra elementowi animowanemu.
3. Filtry (akwarela) są w porządku na rysunkach wypiekanych, oszczędnie: kawałek większy niż 9 mln px przy 2× nie jest
   wypiekany i zostaje żywym SVG.

### 4.5 Chodzenie

Agenci idą od drzwi przez środki pól (A*, 8 kierunków, bez ścinania rogów przy polach zablokowanych) do środka pola
stanowiska, a potem na stanowisko. Środki pól przy stanowiskach trzymaj co najmniej ok. 0,3 pola od rekwizytów, których
pól nie ma w `block`, i nie stawiaj stanowiska na polu wysokiego rekwizytu.

### 4.6 Działki (stałe)

Mapa ma 50×50 pól. Miasto (agora 20..26 pośrodku, osiem kwartałów 7×7 z ulicami szerokości 1 pola) mieści warsztaty;
port leży na wschodnim brzegu (morze dla bezwzględnego x ≳ 42); budowy tworzą zewnętrzny pierścień.

| klucz | działka [W,D] | kotwica (bezwzględna) | drzwi od strony | uwagi |
| --- | --- | --- | --- | --- |
| palace | 7×7 | (12,12) | przedni róg (+x,+y) | kwartał północny; czekający klęczą u stóp budynku |
| scribe | 6×6 | (20,12) | krawędź +y | |
| treasury | 6×6 | (28,12) | krawędź +y | |
| archive | 6×6 | (12,20) | krawędź +x | |
| drill | 7×6 | (28,20) | krawędź −x | |
| forge | 6×6 | (12,28) | krawędź +x | |
| painter | 6×6 | (20,28) | krawędź −y | |
| camp | 6×6 | (28,28) | krawędź −y | 5 stanowisk do spania |
| boats | 5×5 | (36,13) | krawędź +y | morze na wschód od działki; pomost w `walk`; łodzie przy pomoście `moored m0..m2`; pętla `sail` lokalnie w x 7,6..12 i y −8..6 (bezwzględnie x 43,6..48; silnik ściska ją do tego pasa) |
| harbor | 6×5 | (36,21) | krawędź +y | nabrzeże, żuraw, molo w `walk`, statek nad `water` |

## 5. Budowy (`window.Structures`)

`window.Structures.<typ> = { name, height, shadow: [[x, y, w, d, h], …], foot?: [x, y, w, d], draw(x0, y0, p, color, id, A, opts) }`
na placu 4×4; silnik skaluje rysunek o s/4 (s = 3..6, rośnie z projektem) wokół środka placu. `id` = `s<numer działki>`
(przedrostek definicji tej budowy). `opts = { busy }` mówi, czy drużyna pracuje (zmiana przerysowuje budowę), więc część
może mieć klasę animacji tylko przy pracy, a przy odpoczynku wypiec się z budowlą (Naparstkowo: bidło krosna). Puste
`shadow: []` wyłącza cień silnika (prostokąty `A.shadowBox` w brązie Antyku); własny cień rysuj w `decor.back`.
Typy: `fort` (nowa funkcjonalność), `catapult` (naprawa, kod, skrypty), `trireme` (wdrożenie), `statue` (grafika i UI),
`theater` (treści), `temple` (research), `stoa` (dane i raporty). Opcjonalne `foot` to prostokąt podstawy budowli — dla
własnego `decor` (wykop, linie wytyczenia). `name` widać w podpowiedziach i panelu (`words.structures` wygrywa).

`Structures.decor(x0, y0, p, color, busy, A, { crane: 'left' | 'right', type })` zwraca `{ back, front }`. Silnik rysuje
`back` w warstwie gruntu, pod wszystkimi obiektami, więc musi być płaskie (ubita ziemia, wykop, cień żurawia, tylne
liny): wszystko, co wystaje ponad ok. 10 px, idzie do `front`, rysowanego zaraz po budowli, przed pracującymi.

Części jeszcze niezbudowane nie są rysowane. Plan leży płasko (linie na ziemi i na podstawie); najwyżej następna warstwa
ma cienki ciemny obrys (ok. 0,8 px, krycie 0,3, bez wypełnienia). **Nigdy nie rysuj jasnej, półprzezroczystej bryły**:
na tle wygląda jak mgła albo szkło. Silnik podaje postęp rysunku `p = 0,18 + 0,82 × prawdziwy postęp` (wciąż 0..1);
podpowiedzi pokazują prawdziwy procent.

`Structures.lot(x0, y0, size, A)` zwraca napis SVG (albo kawałki) wytyczonej, pustej działki: nic wyższego niż ok. 32 px,
bez wypełnienia gruntu. Silnik woła ją z `size = 7` dla każdej działki, rysuje na głębokości `x0 + y0 + size` i chowa,
gdy na działce stoi budowa.

Budowy są wypiekane do bitmap (lżejsze ziarno: `look.bake.siteGrain`) w podwójnym buforze. Definicja jednej budowy musi
leżeć w tym samym napisie, który jej używa (budowla albo `front`), albo w `decor.back`. Żywe zostają tylko elementy
z klasą animacji. Grupa budowy ma klasę stanu drużyny `busy | idle | waiting`; `swing`, `hoist`, `turn` i `dust` ruszają
się na budowie tylko przy `busy`.

Stanowiska na budowie (lokalnie, przed skalowaniem) przy rozmiarze 3–4: (5.2, 4.55) przy stole planów, (4.7, 2.6),
(2.6, 4.7), (4.7, 1.4), (1.4, 4.7), (4.55, 5.2). Przy większych (5–6) drużyna staje wzdłuż otwartej ściany działki
(`BIG_SPOTS` w `core/app.js`); wysokie części budowli trzymaj z dala od nich.

## 6. Plansza

### 6.1 Faktury

```js
window.Textures = KISCore.textures(factory, { db: 'kis-textures-<klucz>' });   // Antyk zostaje przy 'sparta-textures'
```

`factory()` zwraca `{ grass, dryGrass, dirt, sand, wetSand, paving, quay, rock, wheat, vineyard, water, deepWater, foam }`,
każde `(seed) → { w, h, data }` (RGBA `Uint8ClampedArray`, bez szwów, wymiary wielokrotnością 64×32). To czysta
arytmetyka: bez DOM i bez odwołań poza funkcję, bo Workery dostają `factory.toString()`. Skrót tego tekstu to wersja
pikseli w IndexedDB (zmiana kodu, także wcięć, liczy faktury raz od nowa). Każdy styl ma **własną bazę**. Wynik:
`Textures.<nazwa>(seed)` → nowe płótno i nieprzeliczalne `Textures.prepare(nazwy = wszystkie, seed = 1)` → Promise
(pamięć → IndexedDB → Worker → liczenie na miejscu); silnik woła `prepare(undefined, 7)` przed malowaniem terenu.
Klasa terenu → faktura: `grass` łąka, `dryGrass` łaty szumu na łące, `paving` (bruk, agora), `quay`, `dirt` (podwórza;
też nawierzchnia dróg, zob. `look.road.texture`), `sand`/`wetSand` (brzeg), `rock` (pas piargu i pola skał),
`wheat`/`vineyard` (do 11 pól uprawnych), `water`/`deepWater`, `foam` (koronka piany przy brzegu).

### 6.2 Wygląd planszy (`look`)

`Terrain.DEFAULT_LOOK` (`core/terrain.js`, wartości Antyku) plus klucze silnika. Styl nadpisuje dowolną część:

- `haze [r,g,b]`, `forest [r,g,b]`, `far { grass, dry, rock, sand, water, deep }` (barwy dalekiego planu; z fakturami
  zastępują je średnie barwy faktur), `farGrain`, `blur { klasa: px }`, `fill { deepWater, other }` (podkład bez faktur),
  `edgeAO [kolor, grubość, kolor, grubość] | null`, `tufts`, `fieldEdge | null`;
- `road { texture: 'dirt', fill, shoulder, shoulderWidth, apron, edge, edgeAlpha, width, ruts | null, rutWidth, rutOffset,
  strip | null, stripDash, stripWidth }`;
- `shallows [[grubość, kolor], …]`, `wetEdge [[grubość, kolor], …]`, `foam { texture, color, alpha: [z fakturą, bez],
  dashRGB, dashes } | null`;
- `shadowRGB 'r,g,b'` (miękkie cienie budynków i drzew), `band { scree, forest, haze, relief }` (pas za tylnymi
  krawędziami; `relief: false` wyłącza światłocień pagórków na dalekim planie, dla płaskiej podłogi), `noTex { … }`
  (paleta bez faktur);
- `tint { color, alpha, op = 'source-atop' } | null` — laserunek na obu płótnach na koniec;
- `paintUnder(ctx, info) | null` — własne szczegóły na płótnie głównym we współrzędnych świata, malowane **przed**
  miękkimi cieniami budynków i drzew (cienie kładą się na nich): podłogi, drogi, brzegi. Naparstkowo maluje tu
  centymetry krawieckie, brzeg misy, frędzle dywaników i podwyższone podwórka;
- `paintExtra(ctx, info) | null` — to samo, malowane na samym końcu, nad wszystkim. Oba haki dostają
  `info: { N, iso, at, roads, shoreLines, shore, land, fields, vn, R, minX, minY, W, H, scale, coast, sea, sand }`:
  `at(gx, gy)` — klasa terenu (także poza mapą), `roads[i] = { p: [[x, y]…], taper }` (wygładzone, w px świata),
  `land` i `shore` — ścieżki `Path2D` lądu i brzegu, `vn(x, y, seed)` — gładki szum, `R()` — losowanie
  deterministyczne, `sea(gy)` / `sand(gy)` — gx linii wody i granicy piasku na gładkiej krzywej brzegu (`null` bez
  brzegu), `coast(gy)` — linia brzegu silnika. **Płótno główne ma ok. 3720×2200 px.** Chrome rysuje każde wywołanie
  z `ctx.filter` na osobnej warstwie wielkości bieżącego przycięcia, więc każde rozmycie przycinaj do ciasnego prostokąta
  wokół rysunku (Naparstkowo `look.js`: `clipBox`). Bez tego jedno rozmycie kosztuje ok. 45 ms przy każdym wczytaniu
  (przy rysowaniu programowym);
- klucze silnika: `glints` (błyski słońca na morzu), `monumentShadow [x0, y0, w, d, h, krycie] | null`,
  `minimap { bg, place, siteStroke, view }`, `bake { grain, siteGrain, light, grainCanvas, quality }` (`grainCanvas`: płótno albo
  funkcja → płótno; `null` = szum rdzenia; `quality` — jakość WebP wypieku, domyślnie 1), `preview { useTeam, grass: [4 tony], paved, dirt, sand, quay, sea,
  lot: [4 tony], bg: { place, structures, nature, poses } }` (podłoga i tło stron podglądu; `useTeam: true` maluje
  budowy i postacie w podglądzie kolorami drużyn stylu).

### 6.3 Tło i topologia

`coastX(y)`, `seaAt(x, y)`, `outside(x, y)` należą do **rdzenia** (`core/landscape.js`): przystanie i pętla rejsu
potrzebują morza na wschodzie. Styl dokłada `window.Landscape.mountains = ({ A, iso, hash, vnoise, isLand }) => svg`:
tło za tylnymi krawędziami (Antyk: Tajget; Naparstkowo: wielkie meble), rysowane w warstwie terenu pod wszystkimi
obiektami. Tło, które maluje swoje obrazy później (Workery, pamięć IndexedDB), trzyma w `window.NatureMountainsPending`
liczbę obrazów w toku (0, gdy gotowe; nazwa z gór Antyku): na to czekają narzędzia zrzutów i strony podglądu.

Do takiego malowania rdzeń daje `core/paint-kit.js`, żeby styl nie kopiował infrastruktury:

- `KISCore.imageCache({ db, store = 'img', version, wait = 600 })` → `{ get(k), put(k, v), whenReady(fn) }`: obrazy
  (zwykle Bloby webp) pod kluczem `${version}|${k}`. Przy otwarciu wczytuje do pamięci obrazy tej wersji i **kasuje obrazy
  innych wersji** (wersja = skrót kodu malarza), więc każdy styl potrzebuje własnej bazy (`db`). `whenReady(fn)` woła
  `fn` po wczytaniu bazy albo po `wait` ms, gdy baza milczy (tryb prywatny).
- `KISCore.workerPool({ src, size, dog = 20000, idle = 3000, needs = [] })` → `{ run(task), queued, busy }`: `src` to kod
  Workera jako tekst; Workerów jest `size` (domyślnie 4), ale nie więcej niż liczba rdzeni − 1 i co najmniej jeden;
  powstają przy pierwszym zadaniu, a bezczynne są zwalniane po `idle` ms. `run({ msg, ok(data), fail(why, retry), front })`
  wstawia zadanie do kolejki (`front` — na jej początek). Worker, który padł albo nie odpowiedział przez `dog` ms, jest
  zwalniany, a zadanie wraca do kolejki, jeśli `fail` wywoła `retry()`. Bez Workerów (brak, zakaz, brak globalnego
  obiektu z `needs`, np. `'OffscreenCanvas'`) — od razu `fail(powód, null)` i styl maluje na stronie.

Antyk używa obu (`antyk/nature.js`, góry). Naparstkowo (`naparstkowo/landscape.js`) ma jeszcze własną kopię tego samego
mechanizmu, z bazą `kis-nature-naparstkowo`.

## 7. CSS

`style.css` to wspólna baza: układ, pasek, panele, plany, klasy animacji z §4 z ich klatkami, szkielet postaci i pozy
(`.w.act-* …`) oraz reguły tylko dla klas Antyku (`.w .wsk …`, bliźniaki `-m` postaci odbitych). Wspólny arkusz nie
zmienia ruchu postaci według dostawcy (`v-<dostawca>` barwi tylko pierścień); efekty dostawców rysuje i animuje styl. Tym samym jest to wygląd
Antyku, który nie ma własnego arkusza. Arkusze stylu (`files.css`) wczytują się po nim, z `blocking="render"` (strona nie
maluje się, zanim dojdą), i nadpisują te same selektory. Zasady:

- Reguły zaczynaj od `html[data-theme="<klucz>"]`. Styl, który ma służyć za bazę innym, zaczyna je od
  `html:is([data-theme="<klucz>"], [data-theme-base~="<klucz>"])`; inaczej styl pochodny dostaje jego rysunki i słowa,
  ale pasek, panele i CSS postaci Antyku.
- Klasy silnika do ubrania: postać (§3.1), `.loc.active`, `.site.busy|idle|waiting`, `.site.rise|fall`, `.ribbon.waiting`
  i `.wax` (pieczęć „!”), `.sign`, `.atag` (opisy), `.zzz-l`, `.dim`, `body.hide-names`, `body.show-tags`,
  `.theme-pick` (kontrolka „Styl mapy”).
- Przy `prefers-reduced-motion: reduce` baza wyłącza każdą animację z `!important`; w stylu nigdy nie pisz
  `animation … !important`, a animacje stylu trzymaj w `@media (prefers-reduced-motion: no-preference)`.
- Czcionki tylko lokalne (`public/fonts`: Cinzel, EB Garamond); strona działa bez internetu.
- Panel planu (`.plan-drawer`, tabele `.md`, kod, listy zadań, znaczniki etapów) wymaga pełnej przeróbki, jeśli
  zmieniasz papier.

### 7.1 Paleta strony i kolorystyki

Wszystkie barwy wyglądu strony (pasek, tabliczki, pergamin, nakładki na mapie, alarm) są zmiennymi w jednym bloku
`:root` na początku `style.css` („paleta strony”). Reguły w `style.css` używają tych zmiennych, a półprzezroczyste
odcienie liczą z nich: `color-mix(in srgb, var(--bronze) 20%, transparent)`. Nowa barwa w regule to najpierw zmienna
w palecie (albo istniejąca, gdy rola się zgadza), dopiero potem reguła. Poza paletą zostają barwy, które coś znaczą
i mają własne tło: mapa i minimapa (z pieczęcią „!” na wstędze), modele i źródła sesji, kolory drużyn, stany gita i pasy
sekcji w panelu Tematy, przyciski akcji („Nowy cel”, „Zapisz”, zielone i czerwone przyciski Tematów), postęp planu.

| Grupa | Zmienne |
| --- | --- |
| zmienne stylu | `--wood`, `--bronze`, `--bronze-l`, `--gold`, `--ink`, `--ink-2`, `--crimson` (akcent) — ustawia je każdy styl, także Naparstkowo |
| barwy Antyku | `--page-ink`, `--page-ink-2`, `--page-accent`, `--page-bronze`, `--page-bronze-l` — niżej |
| pasek | `--stage-bg` (tło między paskiem, mapą i panelami), `--hud-top`, `--hud-bot`, `--hud-ink`, `--hud-text`, `--hud-text-2`, `--stat-top`, `--stat-bot`, `--stat-border`, `--shade` |
| tabliczki | `--plate-top`, `--plate-mid`, `--plate-bot`, `--plate-border`, `--plate-text`, `--plate-hi`, `--plate-on-*` (wciśnięta), `--plate-off-*` (nieaktywna w przełączniku), `--tab-top`, `--tab-bot`, `--tab-text` (uchwyty paneli), `--knob-top`, `--knob-bot` (okrągły „zamknij”) |
| pergamin | `--parch-1…3` (środek → brzeg), `--parch-border`, `--parch-rule`, `--parch-rule-2`, `--parch-dash`, `--parch-light` (jasne nakładki), `--parch-input`, `--pop-bg`, `--ink-strong`, `--ink-ok`, `--ink-err`, `--ink-placeholder`, `--on-accent`, `--tint-alarm`, `--tint-wait` |
| nakładki na mapie | `--overlay`, `--overlay-text`, `--overlay-text-2` |
| alarm | `--alarm`, `--alarm-2`, `--alarm-d`, `--alarm-ink`, `--alarm-stripe`, `--alarm-glow`, `--alarm-hud-text`, `--alarm-text` (napis i pas alarmu na pergaminie) |

**Barwy Antyku (`--page-*`).** Zmienne stylu ustawia też Naparstkowo, więc reguła, która przed paletą miała barwę
Antyku na sztywno, nie bierze `var(--ink)`, tylko `var(--page-ink)`. W `:root` `--page-*` mają barwy Antyku, więc
Naparstkowo wygląda jak dotąd. Blok `html:is([data-theme="antyk"], [data-theme-base~="antyk"])` w `style.css` łączy
je ze zmiennymi stylu (`--page-ink: var(--ink)` …), więc w Antyku i Atenach idą za akcentem stylu i kolorystyką.
Ten sam blok ustawia `--alarm-text` na czerwień alarmu: w Atenach napisy alarmu nie biorą błękitu akcentu.
Nazwy z przedrostkiem `--paper-*` są zajęte przez Naparstkowo; pergamin palety to `--parch-*`.

**Styl** zmienia wygląd strony, podając tylko zmienne na `html[data-theme="<klucz>"]` (Ateny: akcent i `--plate-on-*`
w `themes/ateny/theme.css`). Własne reguły z kolorami są potrzebne tylko wtedy, gdy zmienia się kształt, jak
w Naparstkowie.

**Kolorystyka** to wariant barw jednego stylu, który użytkownik wybiera w Ustawieniach. Zmienia barwy strony, nie mapę.
Wpis stylu w `catalog.js` ma:

```js
swatch: ['#4a2e18', '#f6ead0', '#8f1a17', '#a3201b'],  // podgląd „Wyjściowej”: pasek, pergamin, akcent, alarm
palettes: [{ key: 'oliwka', label: 'Gaj oliwny', labelEn: 'Olive grove', swatch: [...] }, ...],
```

a jego arkusz (Antyk: `themes/antyk/palettes.css`) ma na każdą kolorystykę jeden blok zmiennych, bez reguł:
`html[data-palette="<klucz>"]:is([data-theme="<styl>"], [data-theme-base~="<styl>"]) { --… }`. Dwa atrybuty
w selektorze wygrywają ze zmiennymi stylu. Blok podaje tylko zmienne, które ma inne. Gdy dwie role mają tę samą barwę,
druga odwołuje się do pierwszej (`--alarm-stripe: var(--alarm)`). Styl z bazą dziedziczy `palettes` i `swatch`
najbliższej bazy, która je ma (Ateny dostają kolorystyki Antyku), a może podać własne. Ładowarka ustawia `data-palette`
na `<html>` przed pierwszą klatką (`KISThemes.pickPalette`). Ustawienia zmieniają go na żywo
(`KISThemes.setPalette(klucz)`, zdarzenie `kis:palette`), bez przeładowania, a inne karty dostają zmianę przez
zdarzenie `storage`. Nieznany zapamiętany klucz oznacza kolorystykę wyjściową. Tekst ma mieć co najmniej 4,5 : 1 do
najciemniejszego miejsca tła, a obwódki pól co najmniej 3 : 1.

## 8. Pamięć przeglądarki

| Co | Antyk | inne style |
| --- | --- | --- |
| faktury (IndexedDB, `KISCore.textures`, magazyn `tex`) | `sparta-textures` | `kis-textures-<klucz>` |
| malowane obrazy tła (IndexedDB, magazyn `img`) | `sparta-nature` (`KISCore.imageCache`) | `kis-nature-<klucz>` |
| wspólne dla wszystkich stylów | `localStorage`: `sparta-side` (zwinięty panel), `sparta-sound` (dźwięk); `sessionStorage`: `sparta-rung` (sygnały, które już zabrzmiały, i `demo:palace` / `demo:camp` — limit sygnałów Pokazu), `kis-sites` (działki i ranking budów dla pierwszej migawki po przeładowaniu) | |
| styl | `localStorage`: `kis-theme` (wybór), `kis-palette:<klucz>` (kolorystyka stylu, §7.1); `sessionStorage`: `kis-switch` (stan widoku na czas przeładowania, ≤ 15 s, czytany raz), `kis-theme-fail` (styl, który się nie wczytał; tylko na jedno wczytanie) | |

Pamięć bazy obrazów kasuje obrazy innych wersji, więc dwa style nie mogą dzielić jednej bazy.

## 9. Jak sprawdzić

Uruchom własny serwer (`PORT=48xx node server.mjs`; produkcja to 4777) i dodaj `?theme=<klucz>` do każdej strony:

- `/?theme=<klucz>&demo` — mapa z danymi przykładowymi; `/?theme=<klucz>` — na żywo; z `?theme=` kontrolka „Styl mapy”
  pokazuje też style ukryte;
- `/dev/place.html?key=<miejsce>&theme=<klucz>` (+ `&debug=1`: pola zablokowane na czerwono, drzwi na żółto, stanowiska
  na niebiesko, pętle przerywane, krzyżyk tabliczki; `&zoom=2`; `&nature=1` dokłada przyrodę);
- `/dev/gallery.html?theme=<klucz>` — wszystkie miejsca;
- `/dev/structures.html?theme=<klucz>` (+ `s=3..6`, `p=0.18,0.5,1`, `idle`, `crane=left`, `types=fort,lot`, `bake=1`);
- `/dev/poses.html?theme=<klucz>` — każda poza, odbicia, zbliżenia i pomnik;
- `/dev/nature.html?theme=<klucz>` (+ `mtn=1`, jeśli jest `A.mountain`), `/dev/textures.html?theme=<klucz>`.

Zrzuty: Playwright (`chromium.launch()`), czekaj na `document.body.dataset.baked === '1'` (mapa; przy tle malowanym później także na
`window.NatureMountainsPending === 0`) albo `dataset.ready === '1'` (strony podglądu). Obejrzyj je i trzymaj 0 błędów
w konsoli. Antyk po każdej zmianie rdzenia musi zostać piksel w piksel taki sam.

## 10. Nowy styl krok po kroku

1. Folder `public/themes/<klucz>/` z plikami grup, których potrzebujesz. Najprościej zacząć od `base: 'antyk'` (albo innego
   stylu) i podmieniać moduły po kolei.
2. Jeden wpis `KISThemes.register('<klucz>', { label, short, hidden: true, base, page, files })` w `themes/catalog.js`.
   Kontrolka „Styl mapy” sama dostaje przycisk (znak `page.icon`, nazwa `label`, na wąskiej mapie `short`).
3. Słowa, imiona, kolory drużyn i UI w `theme.js` (cztery formy odmiany dla rzeczowników męskoosobowych); wygląd planszy
   i przyroda w `look.js`; parametry postaci obok jej rysunku.
4. Własne bazy IndexedDB, własny przedrostek id definicji, arkusze zaczynające się od `html[data-theme="<klucz>"]`
   (albo `html:is(…)`, jeśli styl ma być bazą).
5. Sprawdź każdą stronę podglądu i mapę z `?theme=<klucz>`, potem usuń `hidden` (i `base`, gdy każda grupa jest już
   własna).
6. Kolorystyki (opcjonalnie): blok zmiennych na kolorystykę w arkuszu stylu i lista `palettes` w jego wpisie (§7.1).
   Styl z bazą dostaje kolorystyki bazy bez żadnej pracy.
