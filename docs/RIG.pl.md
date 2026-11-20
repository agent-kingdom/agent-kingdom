# Lalka ze stawami (KISRig)

[English](RIG.md)

`public/core/rig.js` to wspólny silnik lalki. Skórka opisuje szkielet, części i klipy ruchu. Silnik próbkuje każdy klip,
liczy kinematykę odwrotną dwóch kości dla rąk i nóg i zapisuje zwykłe `@keyframes` CSS. W klatce nie działa żaden
JavaScript. Pierwszym klientem są Ateny (`public/themes/ateny/rig/`, malowane części z obrazów). Antyk i Naparstkowo
mogą zbudować własne lalki na tym samym silniku, z częściami wektorowymi.

Każda skórka tworzy własną instancję, z własnym przedrostkiem klas i klatek oraz własnym zakresem CSS. Dwie skórki na
jednej stronie nigdy się nie zderzają. To ważne, bo Ateny wczytują najpierw wszystkie pliki Antyku (`base: 'antyk'`).

## Spis treści

- [Jak to działa](#jak-to-działa)
- [API](#api)
- [`KISRig.create(cfg)`](#kisrigcreatecfg)
- [Szkielet](#szkielet)
- [Części](#części)
- [Klipy](#klipy)
- [Przydział klipów i warianty](#przydział-klipów-i-warianty)
- [Statusy](#statusy)
- [render](#render)
- [Pary](#pary)
- [Postacie poza ekranem](#postacie-poza-ekranem)
- [Chód](#chód)
- [Skórki wektorowe: przebiegi, warstwy, kości stylu](#skórki-wektorowe-przebiegi-warstwy-kości-stylu)
- [Nowa skórka krok po kroku](#nowa-skórka-krok-po-kroku)
- [Podgląd i testy](#podgląd-i-testy)
- [Ateny](#ateny)

## Jak to działa

1. Plik klipu woła `R.clip(nazwa, def)`. Klip to lista kluczy w czasie: cele miednicy, dłoni i stóp oraz kilka kątów.
2. `compile()` działa raz po wczytaniu wszystkich plików (albo leniwie z `render()` i `puppet()`, gdy coś się
   zmieniło). Dla każdego klipu:
   - uzupełnia brakujące pola w przód i wstecz (`normalize`);
   - próbkuje klip mniej więcej co 1/30 s oraz w czasie każdego klucza;
   - rozwiązuje każdą próbkę (`solve`: miednica i tułów dają barki, `ik2` daje kąty rąk i nóg);
   - rozwija kąty, żeby nigdy nie obracały się o pełny obrót (`unwrap`);
   - odrzuca próbki, które interpolacja liniowa odtwarza w granicach tolerancji kości (`simplify`, Douglas-Peucker;
     czasy kluczy zostają zawsze);
   - zapisuje `@keyframes <ns>-<klip>-<kość>` z przebiegiem `linear`. Łagodzenie jest już w próbkach.
3. Wszystko trafia do jednego `<style>`. Animacje są w `@media (prefers-reduced-motion: no-preference)`. Poza z t = 0
   jest poza nim, więc przy ograniczonym ruchu każda postać nadal pokazuje czytelną pozę pracy.
4. `render()` zwraca znaczniki postaci: jedna `<g>` na kość, w każdej jej część. Klip działa na postać przez selektory
   CSS na elemencie `.w` silnika (`act-*`, `hero`/`peltast`, `data-v`, `data-role`).

## API

Moduł (czyste funkcje, bez instancji):

| Element | Sygnatura | Co robi |
| --- | --- | --- |
| `KISRig.create` | `(cfg) → R` | nowa instancja skórki (niżej) |
| `KISRig.gait` | `(cfg) → G` | generator chodu zgrany z prędkością silnika ([Chód](#chód)) |
| `KISRig.motion` | `() → { speed, factor: { hero, helper, carry, sail }, dwellMs, loopPauseMs }` | stałe ruchu silnika: `window.KISMotion` (`core/themes.js`) z wartościami zapasowymi (3,1; 1, 1,15, 0,7, 0,75; 4000; [1400, 1600]) |
| `KISRig.ik2` | `(S, T, a, b, bend = 1) → { th1, th2, joint, end, over }` | IK dwóch kości od początku `S` do celu `T`, długości `a`, `b`; `bend > 0` zgina staw ku +x (kolano), `< 0` ku −x (łokieć); `over` = o ile cel był poza zasięgiem |
| `KISRig.bezier` | `(x1, y1, x2, y2) → (x) → y` | cubic-bezier jak w CSS |
| `KISRig.EASE`, `KISRig.easeOf` | `{ linear, in, out, inout }`, `(e, nazwa, tag) → fn` | łagodzenie kluczy |
| `KISRig.normalize` | `(nazwa, def, S, tag, gaitActs, extra = []) → klucze[]` | pełne klucze klipu; `extra` to nazwy dodatkowych kanałów (kości stylu) |
| `KISRig.sampleKeys` | `(klucze, t) → poza` | poza w chwili `t` |
| `KISRig.solve` | `(poza, S, warn?) → { joints, bones }` | położenia stawów i transformacje kości |
| `KISRig.unwrap`, `KISRig.simplify` | `(V, wymiary)`, `(T, V, tol, wymuszone) → idx[]` | pomoc przy przebiegach |
| `KISRig.seedVars` | `(seed) → { v, d, s }` | wariant 0–3, przesunięcie fazy 0…−24 s, tempo 0,92–1,08 |
| `KISRig.instances` | `R[]` | wszystkie instancje utworzone na stronie |
| `KISRig.active` | `() → R \| null` | instancja, której `cfg.theme` to `<html data-theme>` (przy kilku ostatnia utworzona) |
| `KISRig.byTheme` | `(klucz) → R \| null` | instancja z `cfg.theme === klucz` |
| `KISRig.rotv` | `([x, y], st.) → [x, y]` | obrót wektora (do `auto` kości stylu) |

Instancja `R = KISRig.create(cfg)`:

| Element | Sygnatura | Co robi |
| --- | --- | --- |
| `R.clip` | `(nazwa, def) → R` | rejestruje klip; późniejszy klip o tej samej nazwie go zastępuje |
| `R.compile` | `() → boolean` | kompiluje wszystkie klipy do arkusza; `false`, póki nie ma szkieletu |
| `R.render` | `(opts) → string` | znaczniki postaci dla `figure.render` (CONTRACT §3.1) |
| `R.puppet` | `({ tier, team, seed, mirrored, hero, tool, ctx }) → { body, propsB, propsF }` | sama lalka, bez cienia i flagi; `tool` to znaczniki slotu ładunku (`cfg.toolSlot`), `ctx` to pola dokładane do `ctx` każdej części i rekwizytu |
| `R.poseAt` | `(nazwa, u) → stawy` | stawy klipu w ułamku pętli `u` (0…1), w u względem kości root, do tego `root`, `rot`, `face` (tylko gdy klip go ma) i `extra: { <id kości>: wartości }` (tylko gdy styl ma `extraBones`) |
| `R.pairs` | `() → void` | od razu sprawdza stanowiska par (na mapie działa też samo) |
| `R.partOf` | `(zestaw, klucz, strona, zBazą = true) → część` | szukanie części (zestaw statusu, potem `base`) |
| `R.warnOnce` | `(msg)` | ostrzeżenie w konsoli raz na treść |
| `R.parts`, `R.clips`, `R.skeleton`, `R.extraBones`, `R.routes` | gettery | dane części, mapa klipów, policzony szkielet, kości stylu, nazwa klipu → selektory korzenia |
| `R.ns`, `R.root`, `R.rootClass`, `R.cls`, `R.kinds`, `R.passes`, `R.scope`, `R.theme`, `R.tiers`, `R.isMap` | wartości | nazwy i ustawienia instancji (`R.cls = { bone, prop, set, base, tier }` to przedrostki klas) |

## `KISRig.create(cfg)`

Wymagane są tylko `bones` i `parts`. Pozostałe pola mają wartości domyślne.

| Pole | Domyślnie | Znaczenie |
| --- | --- | --- |
| `ns` | `'rig'` | przedrostek klatek (`<ns>-<klip>-<kość>`), zmienne CSS `--<ns>-t`, `--<ns>-d`, `--<ns>-s`, `--<ns>-tm`, klasy `<ns>-<status>`, `<ns>-banner`, `<ns>-off`, `<ns>-flip`, grupy przebiegów `<ns>-<przebieg>`; także klasa korzenia, gdy nie ma `root` |
| `root` | `ns` | klasa korzenia lalki, w którą celują selektory klipów (`.w.act-forge .<root>`), np. `'np-rig'` |
| `rootClass` | `''` | dodatkowe klasy korzenia przed `root`, np. `'rig'` (`core/legend.js` ustawia `data-v` na `.rig`) |
| `cls` | — | nadpisanie przedrostków klas `{ bone, prop, set, base, tier }` (domyślnie `<pfx>-`, `<pfx>p`, `<pfx>s`, `<pfx>b`, `<ns>-`), np. `{ prop: 'ak-rp', set: 'ak-rs', base: 'ak-rb', tier: 'ak-t-' }` |
| `passes` | — | np. `['ol', 'fill']`: hierarchia kości budowana raz na przebieg ([Skórki wektorowe](#skórki-wektorowe-przebiegi-warstwy-kości-stylu)) |
| `extraBones` | `[]` | tablica albo funkcja → kości stylu (peleryna…) ([Skórki wektorowe](#skórki-wektorowe-przebiegi-warstwy-kości-stylu)) |
| `toolSlot` | `''` | `'N'` albo `'F'`: jedno `<g class="tool">` (slot ładunku silnika, `figure.tool`) w punkcie chwytu tej dłoni, nad dłonią |
| `pfx` | `ns` | przedrostek klas kości i części: `<pfx>-<kość>`, rekwizyty `<pfx>p` / `<pfx>p-<klip>-<nazwa>`, części stroju `<pfx>s` / `<pfx>s-<zestaw>`, części statusu `<pfx>b-<kość>` |
| `scope` | `''` | selektor przed każdą regułą, np. `'html[data-theme="antyk"]'` |
| `theme` | — | klucz skórki. Przegląd mapy i pary działają tylko, gdy `<html data-theme>` to ta skórka. Po nim strona podglądu wybiera instancję |
| `tag` | `'KISRig'` | nazwa w ostrzeżeniach konsoli |
| `styleId` | `'<ns>-clips'` | id elementu `<style>` |
| `css` | `''` | dodatkowy stały CSS na końcu arkusza |
| `baseCss` | `false` | `true`: silnik sam dopisuje stałe reguły lalki, w zakresie (`transform-box`, ukryte rekwizyty i części stroju, nielustrzane `<ns>-flip`, `will-change`, pauza dla `<ns>-off`). Ateny trzymają te reguły w `rig/rig.css` |
| `bones` | — | obiekt albo funkcja → wymiary szkieletu ([Szkielet](#szkielet)) |
| `parts` | — | obiekt albo funkcja → `{ sets: { base, <status>…, <strój>… }, props }` ([Części](#części)) |
| `drawPart(part, ctx)` | wektor | znaczniki jednej części ([Części](#części)) |
| `propPart(p, ctx)` | `parts.props[p.src]` przez `drawPart` | znaczniki rekwizytu bez `svg` |
| `skipProps(clip, ctx)` | — | `true` pomija rekwizyty klipu w tej lalce (Ateny: rekwizyty lektyki tylko u dostojnika) |
| `kinds` | `{ hero: 'hero', helper: 'peltast' }` | klasy `.w`, które wybierają `durHero` / `durHelper` |
| `variants` | `4` | liczba wariantów `data-v` |
| `gaitActs` | `['walk', 'carry']` | czynności, w których miednicę liczy chód (bez łagodnego prostowania płytkich zniżeń) |
| `pairs` | `[]` | grupy ról stanowisk, które walczą albo pracują w parze, np. `[['spar-a', 'spar-b']]` |
| `tiers` | `['poor', 'modest', 'rich']` | statusy pokazywane razem w podglądzie przy `tier=all` |
| `onScan(g, { k, off })` | — | woła się dla każdej `.w` przy każdym przeglądzie mapy ([Postacie poza ekranem](#postacie-poza-ekranem)) |
| `view` | `true` | `false` wyłącza przegląd mapy |
| `render` | `{}` | haki `render()` ([render](#render)) |

## Szkielet

Drzewo kości jest stałe (jedna postać widziana z boku, twarzą ku +x). Skórka wybiera jego wymiary:

```
root > hip > [ armF > uaF > faF > handF,
               thighF > shinF > footF,
               thighN > shinN > footN,
               skirt,
               torso > ( head, uaN > faN > handN ) ]
```

- **N** to strona bliższa (ku widzowi), **F** dalsza. Dalsza ręka rysuje się przed nogami, ale za tułowiem, więc jej
  bark (`armF`) to animowana translacja w `hip`.
- Jednostki `u`: stopy stoją w (0, 0), +y w dół. Ateny mają ok. 36 u od podeszew do czubka głowy.
- Każda kość to `<g class="<pfx>-<kość>">` i obraca się wokół własnego (0, 0). Przesunięcie stawu jest w nadrzędnej
  `<g transform="translate(…)">`.
- Kąty: 0° = kość zwisa pionowo; dodatni = zgodnie ze wskazówkami zegara (koniec kości idzie ku −x).

Pola `bones` (wszystkie w u):

| Pole | Znaczenie |
| --- | --- |
| `ua`, `fa`, `thigh`, `shin` | długości ramienia, przedramienia, uda, goleni |
| `ankle` | wysokość kostki nad podeszwą (cel stopy w klipie leży na ziemi, kostka o `ankle` wyżej) |
| `hipStand` | `[x, y]` kości hip w pozie stojącej (jej `y` to wysokość stania) |
| `torsoAt` | staw pasa względem kości hip |
| `neck`, `shoulderN`, `shoulderF` | względem stawu pasa |
| `hipN`, `hipF` | stawy biodrowe względem kości hip |
| `grip` | `[x, y]` punktu chwytu w kości dłoni (tu wiszą narzędzia ze `slot: 'toolN'/'toolF'`) |
| `hand`, `torso`, `waist` | opcjonalne, informacyjne (zapisuje je `cut.py` Aten) |

## Części

`parts().sets` przypisuje nazwie zestawu części po kluczach. Klucze: `torso`, `head`, `skirt`, `ua`, `fa`, `hand`,
`thigh`, `shin`, `foot` oraz `hat` (tylko zestawy strojów). Klucz może też kończyć się na `N` albo `F` (`uaN`, `uaF`)
dla części jednej strony. Kolejność szukania: zestaw statusu (`modest`, `rich`…), potem `base`. Strona dalsza bez
własnej części bierze część wspólną:

- część z obrazu (`f`) bierze `far` albo ten sam plik z przyrostkiem `_far.webp`;
- część wektorowa bierze `far` (inny obiekt części) albo samą siebie; funkcja rysująca dostaje `side: 'F'`.

**Część wektorowa** (domyślne `drawPart`):

```js
{ svg: '<path d="…"/>' }
{ svg: ({ team, tier, seed, mirrored, side, key, bone, set }) => `<path fill="${team}" d="…"/>` }
```

Silnik owija wynik w `<g class="…">` z klasą części kości. Część rysuje się w układzie kości: staw w (0, 0), kość
zwisa wzdłuż +y (ramię od (0, 0) do (0, ua)). `team` to barwa drużyny `#rrggbb` małymi literami. `mirrored` jest
`false`, chyba że poda ją wywołujący (silnik odbija całą `.w` przez `scale(-1,1)`; napisy, które nie mogą być
lustrzane, dostają `<ns>-flip`).

**Część z obrazu** (Ateny): `{ f, w, h, ax, ay, dye }`. Plik względem katalogu lalki, `ax, ay` to staw w pikselach,
`px` (w `parts()`) to pikseli na u. Skórka z obrazami daje własne `drawPart` (zob. `ateny/rig/rig.js`, `partTag`:
`<image>` i farbowanie na kolor drużyny).

`ctx` dla `drawPart`: `{ team, tier, seed, mirrored, cls, bone, key, side, set?, later }`. `cls` musi trafić na
zewnętrzny element (po nim CSS pokazuje i chowa części). `later: true` oznacza części stroju, domyślnie schowane.

## Klipy

```js
R.clip('forge', {
  act: 'forge',              // czynność silnika (.w.act-forge); '*' = każda czynność bez własnego klipu; może być tablica
  where: '[data-role="bag"]',// opcjonalny dodatkowy warunek na .w (rola stanowiska, CONTRACT §4.3), własna grupa wariantów
  selector: '.w.hero.act-walk .rig', // opcjonalnie: dokładny selektor korzenia zamiast act/where/v (zakres dochodzi sam)
  v: 1,                      // opcjonalny wariant 0–3 (data-v z ziarna)
  dur: 6.4,                  // długość pętli w sekundach
  durHero: 0.46, durHelper: 0.4, // opcjonalna stała długość pętli bohatera / pomocnika (bez tempa postaci)
  sync: true,                // opcjonalnie: opóźnienie 0 i stałe tempo, start od t = 0 przy wejściu w klip (pary, krótkie postoje w pętli)
  gait: true,                // opcjonalnie: tempo × var(--<ns>-tm, 1) i bez łagodnego prostowania miednicy (chód z generatora)
  set: 'smith',              // opcjonalny strój czynności: jego części zastępują części statusu (głowa i stopy zostają)
  props: { hammer: { slot: 'toolN', svg: '<path …/>' } },
  keys: [ { t: 0, hip: [0, -19.4], handN: [6, -20], show: ['hammer'] }, … ],
});
```

Klucze (`t` w sekundach; pominięte pole zachowuje poprzednią wartość; pole, które pojawia się dopiero później,
obowiązuje też wstecz, żeby klip nie skakał ze stanu domyślnego):

| Klucz | Typ | Znaczenie |
| --- | --- | --- |
| `root`, `rot` | `[x, y]`, st. | przesunięcie i obrót całej postaci (leżenie, wiosłowanie) |
| `hip` | `[x, y]` | położenie miednicy (stanie ≈ `hipStand`; niżej = przysiad) |
| `hipa` | st. | pochylenie miednicy |
| `lean` | st. | pochylenie tułowia względem miednicy (dodatnie = w przód) |
| `head` | st. | kąt głowy względem tułowia |
| `handN`, `handF` | `[x, y]` | cele nadgarstków (między kluczami prosta) |
| `handNp`, `handFp` | `[kąt, wyprost]` | nadgarstek we współrzędnych biegunowych wokół barku: 0° = ręka zwisa, 90° = poziomo w przód; `wyprost` = ułamek długości ręki. Ruch po łuku, więc szybki zamach nie skraca ręki |
| `handNa`, `handFa` | st. | kąt dłoni bezwzględnie (przejście liczone względem przedramienia, więc dłoń się nie kręci) |
| `footN`, `footF` | `[x, y]` | cele podeszew (ziemia to y = 0) |
| `footNa`, `footFa` | st. | kąty stóp (dodatni = palce w dół) |
| `elbowN`, `elbowF`, `kneeN`, `kneeF` | −1…1 | strona zgięcia (`bend` w `ik2`); domyślnie −1 (łokcie) i 1 (kolana) |
| `skirt`, `skirtS` | st., `[sx, sy]` | kąt i skala spódnicy; bez `skirt` idzie za udami |
| `shadow` | `[x, sx, sy]` | transformacja cienia; domyślnie idzie za stopami |
| `face` | ±1 | odbicie całej lalki: `scale(face, 1)` w kości root (tylko w klipach, które go podają; wartości pośrednie ściskają postać, czyli obrót) |
| `<kanał>` | liczba albo tablica | kanał kości stylu (`extraBones[].channel`), np. `cape` |
| `show`, `hide` | nazwy | rekwizyty włączane albo wyłączane w tym kluczu (skokowo) |
| `ease` | `'linear' \| 'in' \| 'out' \| 'inout' \| [x1, y1, x2, y2]` | łagodzenie od tego klucza do następnego (domyślnie `inout`) |

Nieznane pola klipu, klucza i rekwizytu (`contacts`, `note`, `tip`…) kompilator pomija, więc mogą nieść metadane
testów.

Ostatni klucz powinien równać się pierwszemu, inaczej pętla skacze (silnik ostrzega). Cele poza zasięgiem są
przycinane i zgłaszane raz na klip (`cel handN poza zasięgiem`).

Pola rekwizytu: `svg` (napis albo `fn(ctx)`) albo `src` (część z `parts().props`, przez `propPart`); położenie
`at: [x, y]`, `rot`, `scale`; warstwa `slot: 'toolN' | 'toolF'` (w dłoni, w punkcie `grip`; `front: true` rysuje go
na dłoni) albo `z: 'propsB' | 'propsF'` (za albo przed całą lalką, domyślnie `propsF`); `anim: { '0%': 'translate(…)', … }`
(własne klatki transformacji na zegarze klipu). Rekwizyt widać tylko w czynności jego klipu.

## Przydział klipów i warianty

- Klip z `act` bez `v` obejmuje wszystkie warianty czynności.
- Gdy część klipów czynności ma `v`, każdy wariant 0–3 dostaje klip: własny `v`, inaczej klip czynności bez `v`,
  inaczej warianty z klipami są rozdawane kolejno. Żaden wariant nie spada na idle.
- Klipy z `where` tworzą własną grupę. Ich selektor jest dłuższy, więc wygrywa z grupą bez `where`.
- `act: '*'` to zapas dla każdej czynności. Idzie pierwszy, z najniższą swoistością.
- Ziarno postaci daje `data-v`, losową fazę `--<ns>-d` i tempo `--<ns>-s` (`seedVars`), więc sąsiedzi nie ruszają się
  razem. `dur` dzieli się przez tempo, chyba że klip ma `durHero`, `durHelper` albo `sync`.
- `sync: true`: opóźnienie `0s` i stałe tempo. Animacja CSS startuje od nowa przy zmianie nazwy, więc postać, która
  wchodzi w czynność, zaczyna klip od t = 0 (postoje nosicieli w pętli, w czynności tylko 1,4–1,6 s). Pary dodatkowo
  zerują czas startu ([Pary](#pary)).
- `gait: true`: czas pętli mnożony przez `var(--<ns>-tm, 1)` (także `durHero` / `durHelper`), więc styl dopasowuje
  krok do skali postaci jedną regułą CSS, np. `.w.peltast.act-walk .np-rig{--np-tm:1.1}`.

## Statusy

Status (poziom stroju) wynika z modelu: `window.modelInfo(vendor, model).tier` (`core/model-info.js`): `poor`,
`modest`, `rich`, `royal`. Silnik nie podaje `tier`; liczy go `render()`. Strony podglądu mogą go wymusić (`tier`
w `opts`). Skórka może zmienić regułę przez `render.tierOf(o)`. Status to po prostu nazwa zestawu w `parts().sets`;
brakujące klucze biorą `base`.

## render

`R.render(opts)` przyjmuje opcje `figure.render` z CONTRACT §3.1 (`color, hero, toolKey, seed, vendor, model, effort,
tier, zzz, boat`, oraz `mirrored`). Opcje niepodane biorą wartości domyślne: `hero: true, toolKey: '', seed: 0,
zzz: false, vendor: '', model: '', effort: ''`, potem `render.defaults`. Wynik:

```
<g class="<rootClass> <root> <cls.tier><status>" data-v data-tier data-vendor data-tool style="--<ns>-d:…;--<ns>-s:…">
  cień, layers.back, <g class="<ns>-banner">layers.banner</g>, <g class="propsB">,
  ciało lalki, layers.front, <g class="propsF">, layers.over
</g>
```

Haki w `cfg.render`: `defaults`; `defaultColor` (gdy `color` to nie `#rrggbb`, domyślnie `#b3261e`); `tierOf(o)`;
`alt(o)` (znaczniki czegoś innego zamiast lalki, np. lektyki Aten, albo `null`); `layers(o) → { back, banner, front,
over }`; `shadow` (znaczniki; domyślnie elipsa z klasą `shadow <pfx>-shadow`, prowadzona kością `shadow`); `tool(o)` (początkowa
zawartość slotu ładunku, zwykle `figure.tool(o.toolKey)`); `ctx(o)` (obiekt dokładany do `ctx` każdej części
i rekwizytu, np. `{ kind, teamD }`). `o` to opcje oraz `team` i `tier`. `ctx` części ma zawsze `hero` z `opts`.

## Pary

`cfg.pairs: [['spar-a', 'spar-b']]`: gdy przy każdej roli grupy pracuje postać (`.w[data-role]`, CONTRACT §4.3), te
postacie dostają `data-paired`. Klipy pary pisz z `where: '[data-paired]'` i `sync: true`. Silnik zeruje wtedy ich
czas startu animacji, więc obie postacie są w tej samej fazie niezależnie od chwili dojścia. Samotna postać na
stanowisku pary bierze grupę bez `where`. Działa na `MutationObserver` dla `data-role` i co 4 s.

## Postacie poza ekranem

Na mapie silnik słucha `kis-view` (`{ k, svg }`, wysyła je `core/app.js` po przesunięciu i przybliżeniu) i sprawdza
co 0,7 s. `.w` dalej niż ok. 45 jednostek postaci poza widokiem dostaje `<ns>-off`. Zatrzymaj jej animacje regułą
`.w.<ns>-off .<ns> g { animation-play-state: paused }` (w `baseCss` albo we własnym arkuszu). `onScan(g, { k, off })`
woła się dla każdej postaci (Ateny pieką tam części w pełnej rozdzielczości dla widocznych postaci). Strony w `/dev/`
nie robią przeglądu.

## Chód

`KISRig.gait(cfg)` liczy klucze chodu z mechaniki stopy (lądowanie na pięcie, przetoczenie, odbicie, przeniesienie po
łuku). Stopa na ziemi cofa się dokładnie z prędkością mapy, więc stopy się nie ślizgają.

```js
const G = KISRig.gait({
  bones,                                // szkielet skórki (ankle, grip, torsoAt, shoulderN…)
  foot: { heel: 1.25, ball: 2.9, toe: 1.8 }, // geometria stopy w u
  scale: { hero: 1.45, helper: 1.1 },   // figure.scale skórki
  lateral: 34,                          // jednostki mapy na pole w poziomie ekranu (domyślnie 34)
  pole: [6.5, -24], poleTilt: 2.6,      // opcjonalnie: gdzie dalsza dłoń trzyma drzewce
});
const T = G.rd(G.cycle(krok, G.M.factor.helper, G.K.helper)); // czas pętli zgrany z prędkością silnika
const keys = G.keys({ T, stride: krok, duty: 0.5, hipX: 0.9, hipY: -18.4, lean: 6, pose: (ph, s) => ({ handN: … }) });
```

`G.M` to `KISRig.motion()` w chwili wywołania (prędkość i mnożniki z `window.KISMotion`). Elementy: `keys(o)`,
`foot(ph, o)`, `hand(sh, ua, fa, lenU, lenF)`, `shoulder(hipX, hipY, lean, side)`, `poleWrist(a, drop)` (alias
`flagWrist`), `cycle(stride, mul, k)`, `K`, `M`, `MAP_SPEED`, `FOOT`, `BONES` i pomocnicze `rad, deg, TAU, rd, lerp,
smooth`. Pełne przykłady: `ateny/rig/clips/walk.js` i `carry.js`. `mapSpeed` (px mapy na sekundę) zastępuje
prędkość z `KISMotion.speed × lateral`; `foot.ankle` działa, gdy w `bones` nie ma `ankle`.

## Skórki wektorowe: przebiegi, warstwy, kości stylu

Dla skórek rysowanych ścieżkami SVG (Antyk, Naparstkowo). Wszystko tu jest opcjonalne; bez tego znaczniki i CSS są
dokładnie takie jak wcześniej.

**Kolejność lalki** (od tyłu) w `R.puppet`:

```
<root> > hip > [ torsoB?, armF > uaF > faF > handF, thighF > shinF > footF, thighN > shinN > footN, skirt,
                 torso > ( część torso, head (+ hat), uaN > faN > handN, torsoF? ) ]
dłoń: slot tool<strona>, część dłoni, slot tool<strona>f, <g class="tool"> (tylko strona cfg.toolSlot)
```

Nazwy z tego drzewa (`torsoB`, `armF`, `thighF`, `thighN`, `skirt`, `torso`, `head`, `uaN`, `torsoF`, `faN`, `handN`,
`toolN`, `toolNf`, `tool`, `part`, `hat`…) to wartości `before` / `after` kości stylu.

- **Dwa przebiegi** (`cfg.passes: ['ol', 'fill']`). Cała hierarchia kości powstaje raz na przebieg, każda
  w `<g class="<ns>-<przebieg>">` (`np-ol`, potem `np-fill`). Funkcja części dostaje `ctx.pass` i rysuje obrys (`ol`)
  albo wypełnienie. Reguły celują w kości po klasie (`.<root> .<pfx>-<kość>`), więc obie kopie ruszają się razem;
  wszystkie obrysy leżą pod wszystkimi wypełnieniami i widać tylko obrys całej sylwetki. Rekwizyty klipów, sloty dłoni
  i slot ładunku są tylko w ostatnim przebiegu. Przebieg chowa się zwykłym CSS (`.np-near .np-ol{display:none}`).
- **`layer: 'over'`** w części: rysuje się po dzieciach kości (naramiennik peleryny nad bliższą ręką na `uaN`).
- **Warstwy tułowia** (klucze części bez strony): `torsoB` to tylna kopia tułowia, pierwsze dziecko `hip`, w grupie
  z tą samą klasą kości `<pfx>-torso` (rusza się dokładnie jak tułów: płaszcz, tarcza na plecach); `torsoF` rysuje się
  w tułowiu po bliższej ręce (naramiennik). Powstają tylko, gdy któryś zestaw ma taką część. Strój czynności (`set:`
  klipu) podmienia je jak każdą część (chowa `<cls.base>-torsoB`).
- **Slot ładunku** (`cfg.toolSlot: 'N'`): dokładnie jedno `<g class="tool">` w punkcie `grip` tej dłoni, po części
  dłoni. `core/app.js` podmienia jego zawartość na `figure.tool(key)` przy każdej zmianie czynności; pierwszą
  zawartość daje `cfg.render.tool(o)`.
- **Kości stylu** (`cfg.extraBones`): każda `{ id, parent, before | after, at, fmt, auto, channel, part, rest, tol,
  angles }`:

  | Pole | Znaczenie |
  | --- | --- |
  | `id` | id kości → klasa `<pfx>-<id>`, klatki `<ns>-<klip>-<id>` |
  | `parent` | kość rdzenia (`root`, `hip`, `torso`, `head`, `uaN`, `faN`, `handN`, `uaF`…, `thighN`…) albo inna kość stylu; domyślnie `hip` |
  | `before`, `after` | nazwa rodzeństwa w rodzicu (drzewo wyżej); bez nich ostatnie dziecko (wciąż pod częściami `over` rodzica) |
  | `at` | `[x, y]` staw w układzie rodzica (owijający `translate`) |
  | `fmt` | `'rotate'` `[a]` (domyślnie), `'translate'` `[x, y]`, `'tr'` `[x, y, a]`, `'trs'` `[x, y, a, sx, sy]`, `'rs'` `[a, sx, sy]` albo funkcja `v → transform` (wtedy podaj `rest`, `tol`, `angles`) |
  | `auto(pose, joints, info)` | wartości w każdej próbce. `pose` to próbkowane kanały (w tym `lean`, `hip`, `hipa` i `channel` tej kości), `joints` to rozwiązane stawy w układzie korzenia, `info = { bones, S, clip, t, dur, inHip(pt) }` (`inHip` przelicza punkt z układu korzenia na układ miednicy). Zwraca liczbę albo tablicę; brakujące pozycje biorą `rest` |
  | `channel` | nazwa klucza klipu (liczba albo tablica) przekazywana w `pose`; bez `auto` to sama wartość |
  | `part` | klucz części (domyślnie `id`); szukany jak każda część (status, potem `base`, stroje czynności) |
  | `rest`, `tol`, `angles` | wartość, gdy nic nie podano, tolerancja upraszczania na wymiar, wymiary kątowe do unwrap |

  Klip bez kanału (i bez `auto`) trzyma kość w `rest` z `animation:none`, więc nigdy nie dziedziczy animacji idle.
  Przykład (peleryna Naparstkowa: zaczep jedzie z tułowiem, kąt 0,65·lean plus kołysanie z klipu, rąbek nie niżej niż
  0,6 u nad ziemią):

  ```js
  extraBones: [{
    id: 'cape', parent: 'hip', before: 'armF', at: bones.torsoAt, fmt: 'trs', channel: 'cape',
    auto: (p, j) => {
      const t = KISRig.rotv([0.3, -5.5], p.lean);           // zaczep względem pasa, obrócony z tułowiem
      const sy = Math.min(1, (-(j.waist[1] + t[1]) - 0.6) / 20.4);
      return [t[0], t[1], 0.65 * p.lean + (p.cape || 0), 1, sy];
    },
  }, { id: 'capeS', parent: 'torso', after: 'uaN', at: bones.shoulderN }]
  ```

- **Znaczniki budowane przez styl.** Styl może zamiast `R.puppet` / `R.render` złożyć własne znaczniki: `R.compile()`
  potrzebuje tylko `bones`. Użyj klasy korzenia `R.root` (i `R.rootClass`), grup kości `<g class="${R.cls.bone}<kość>">`
  ze stawami z `R.skeleton` i rekwizytów przez `R.cls.prop`. Klasę kości może mieć dowolnie wiele grup.

## Nowa skórka krok po kroku

1. **Pliki.** Dodaj katalog, np. `themes/antyk/rig/` z `rig.js` (instancja), `parts.js` (szkielet i części wektorowe)
   i `clips/*.js`. Wpisz je do grupy `art` skórki w `themes/catalog.js`, po `art.js`. `core/rig.js` wczytuje już
   `core/boot.js` razem z rdzeniem.
2. **Instancja.**
   ```js
   const R = KISRig.create({
     ns: 'ak', scope: 'html[data-theme="antyk"]', theme: 'antyk', tag: 'AntykRig', baseCss: true,
     bones: () => window.AK_RIG.bones, parts: () => window.AK_RIG,
     pairs: [['spar-a', 'spar-b']],
     render: { layers: (o) => ({ banner: mojaFlaga(o) }) },
   });
   window.AkRig = R;
   ```
   Wybierz krótkie `ns`, którego nie używa inna skórka. Z ustawionym `scope` reguły nie działają, gdy skórka jest
   tylko bazą (Ateny wczytują Antyk, ale `<html data-theme>` to `ateny`).
3. **Szkielet i części.** Zmierz długości kości na swoim rysunku (te same jednostki co postać na mapie: stopy
   w (0, 0), +y w dół). Każdą część rysuj w układzie jej kości. Barwę drużyny bierz z `ctx.team`.
4. **Klipy.** Zacznij od `idle` (`act: '*'`) i `walk` (z `KISRig.gait`), potem jeden klip na czynność. Punkty
   kontaktu stanowisk są w pikselach mapy; podziel je przez `scale.hero` albo `scale.helper` (dlatego niektóre
   czynności mają klip bohatera i pomocnika). Przesunięcia poziome są wspólne dla skórek (CONTRACT §4), wysokości
   są własne.
5. **Podłączenie postaci.** W `art.js`: `figure.render = (o) => R.render(o)`. Zostaw `tool`, `scale`, `tagLift`
   i resztę kontraktu postaci. Animacje póz `.fig` ze `style.css` lalki nie dotyczą.
6. **Sprawdź** podglądem i testami niżej.

## Podgląd i testy

- `public/dev/rig.html?theme=<klucz>` pokazuje lalkę dowolnej skórki (domyślnie `ateny`). Bierze instancję, której
  `cfg.theme` to skórka strony. Parametry: `clip=forge,archive`, `tier=modest|all`, `frames=8`, `t=0.35`, `ts=0,0.3`,
  `hero=0|1`, `v=0..3`, `seed`, `color=%23rrggbb`, `scale`, `cols`, `flip=1`, `flag=0`, `cellw`, `debug=1` (szkielet
  na wierzchu), `live=1` (bez zatrzymania), `label=0`, `tool=<toolKey>` (slot ładunku), `where=1` (figura dostaje
  atrybuty `data-*` z `where` / `selector` klipu, np. klip pary `spar-a`), `figs=klip:status:kolor:t:hero:v;…`.
  Skala bohatera i pomocnika pochodzi z `THEME.figure.scale`, klasy rodzaju `.w` z `R.kinds`; `.w` ma `data-face`.
  Klipy z `sync` dostają opóźnienie klatki tylko w podglądzie. Strona ustawia `body[data-ready="1"]`, gdy części są
  upieczone i zdekodowane (styl bez `<image>` nie czeka).
- Arkusz klatek:
  ```
  NODE_PATH=/sciezka/node_modules node tools/rig/contact.cjs --port 4777 --theme ateny --clip forge --tier all --out /tmp/forge.png
  ```
  `--chrome <ścieżka>` albo `CHROME=<ścieżka>` wybiera przeglądarkę (domyślnie własna Playwrighta). Pozostałe opcje
  `--klucz wartość` idą do adresu podglądu. Ostrzeżenia konsoli (zasięg IK, skok pętli) idą na stderr; błędy konsoli
  dają kod wyjścia 1.
- `node --test tools/rig/ik.test.mjs`: IK, unwrap, compile i poseAt, instancja z częściami wektorowymi, zakresem
  i przedrostkiem, czas cyklu chodu i po jednym teście na funkcję skórek wektorowych (przebiegi, kości stylu, warstwy,
  klasy korzenia, tempo chodu i sync, nieznane pola, face, `KISRig.active`). Wczytuje `core/rig.js` i `ateny/rig/rig.js` w `vm` z atrapą dokumentu.

## Ateny

`themes/ateny/rig/` to klient silnika (`ns: 'rig'`, `pfx: 'r'`, bez zakresu, arkusz `#at-rig-clips`), dostępny jako
`window.AtRig` (instancja oraz `whenBaked()`, `partTag()` i `banner`, `litter`, `legend` dopisywane przez `flag.js`,
`litter.js`, `legend.js`). Tylko w Atenach:

- `parts-data.js` (generuje `tools/rig/cut.py`) i `sets/*.js` (generują `tools/rig/costume_*.py`): części z obrazów.
  Części `dye: true` są farbowane na kolor drużyny w Web Workerach (najpierw w 1/4 rozdzielczości, pełna dla
  widocznych postaci po przybliżeniu). `dye: 'blue'` farbuje tylko niebieskie piksele.
- Statusy: `poor` (łachmany, zostają także w strojach czynności), `modest`, `rich`, `royal` (niesiony w lektyce,
  `litter.js`).
- Stroje czynności: `smith` (kuźnia), `boxer` (palestra), `sailor` (port, rejs).
- `flag.js`: sztandar drużyny (`AtRig.banner`); w marszu drzewce w dalszej dłoni (chwyt `[6.5, -24]`, dlatego
  `walk.js` podaje generatorowi `pole`), przy pracy wbite za postacią.
- `legend.js`: statusy, kadry i rekwizyty sceny w legendzie postaci.
- `rig.css`: stałe reguły (osie kości, ukryte rekwizyty, pauza poza ekranem, kołysanie łodzi w `act-sail`).
- `window.AtGait` to `KISRig.gait(…)` ze stopą i drzewcem Aten.
