# Naparstkowo — „Kierunek 3”

Ta sama żywa mapa przebrana za wioskę skrzatów w mosiężnych naparstkach na podłodze słonecznego pokoju projektantki:
bielony dąb, trawertynowe podwórka i dywaniki, drogi z rozwiniętych centymetrów krawieckich, ceramiczna misa z wodą
wzdłuż wschodniej ściany, wielkie meble, rośliny w donicach i okna za tylnymi krawędziami, warsztaty z wielkich
przedmiotów (fotel-jajo z fioletowego bukle, maszyna do pisania, komoda z szufladkami, wieża wzorników, maszyna do szycia,
pudełko akwareli, parawany, kanapa, stolik z paczkami, domek z miarki), lampa KISera nad różowym dywanem z paskami KIS.
Akwarela i gwasz na ciepłym papierze z cienką sepiową kreską; akcenty KIS: koral `#f48270`, malina `#c3549d`, fiolet
`#7f549e`, ciemny fiolet `#593c78`. Kolory zespołów (jedno zadanie = jeden kolor) są tylko na pelerynach, chorągiewkach,
budowach i wstęgach.

**Stan.** Styl jest kompletny, widoczny i samodzielny: nie pożycza niczego z Antyku (wpis w `../catalog.js` bez `base`
i bez `hidden`), a na jego stronach nie wczytuje się żaden plik Antyku. Wybiera się go kontrolką „Styl mapy” (na wąskiej
mapie przycisk „Naparstek”) albo adresem `?theme=naparstkowo`. Kontrakt plików: `../CONTRACT.md`.

| Plik | Co jest w środku |
| --- | --- |
| `art.js`, `figure.css` | `art.js`: papierowe łódki (`A.boatBack`, `A.boatFront`), chorągiewki budów (`A.flag`, `A.standard`), płomień świecy (`A.fire`), lampa KISera z dywanem (`A.monument`), gradienty `n-*` (kierunkowe z bliźniakiem `-m`) i `A.npButton(cx, cy, r, rim)` — przyszyty guzik proporca budowy (kremowy, wypukły, rant w ciemnym kolorze zespołu, cztery drobne dziurki, bez nici); część `figure` w `KISThemes.register` (`toolOf`, `tagLift`, `sleepHead`, `farScale`, `render`, `tool`, `legend`) tylko woła lalkę z `rig/`. `figure.css`: gradienty jako zmienne (odbicie przez `data-face="-1"`), cienie pod stopami, zamknięte oczy śpiącego, świecenie narzędzia i lampki przy pracy, „zzz”, plama ciepłego światła z kremową fastrygą pod czekającym na decyzję, efekty miejsc |
| `rig/` | postacie: wektorowa lalka skrzata na wspólnym silniku `core/rig.js` (`window.KISRig`, `docs/RIG.md`); opis niżej, w części „Postacie” |
| `textures.js` | 13 faktur planszy: dąb bielony w deskach (`grass`, `rock`), plamy słońca na deskach (`dryGrass`), trawertyn (`paving`), tek (`quay`), juta (`dirt`), szkliwo brzegu misy (`sand`, `wetSand`), chodnik w pasy i dywan w kratkę (`wheat`, `vineyard`), woda w misie (`water`, `deepWater`), pusta `foam`; malowane obrazy `img/ngr-*.webp` (dąb, trawertyn, tek i juta w 2048×1024, czyli 2 px na 1 px świata: `texScale` płótna faktury); baza IndexedDB `kis-textures-naparstkowo` |
| `look.js` | wygląd planszy (`look`): ciepła mgiełka, szaro-fioletowe cienie, płaska podłoga (`band`, `relief: false`), minimapa, ziarno papieru przy wypieku, kolory stron podglądu (`preview`) i rysunek na płótnie terenu (`paintUnder`: centymetry krawieckie zamiast dróg, brzeg i ścianka misy, wykwity w wodzie, podwyższone trawertynowe podwórka, lamówki mat jutowych, frędzle dywaników, cień wielkich mebli; każde rozmycie przycięte do ciasnego prostokąta, `clipBox`); `terrainScale: 2` — płótno terenu 7440×4400 (ok. 125 MB zamiast 31 MB, budowa ok. 1,5× dłużej), żeby podłoga przy z3–z4 była ostra jak meble; rozstawienie roślin (`nature`) |
| `nature.js` | zestaw akwarelowy `window.NapBoard.kit` i sloty przyrody, malowane na stronie przy każdym wczytaniu: oliwka w donicy (`olive`), sansewieria (`cypress`), monstera (`oak`), fikus w koszu (`pine`), paprocie i sukulenty w miseczkach (`bush`), drobiazgi z przybornika — szpulki, guziki, kłębki, naparstki (`rock`), pędzle w słoiku i trawy w doniczkach (`reeds`), wazoniki i płatki (`flowers`) |
| `landscape.js` | `Landscape.mountains`: wielki pokój za tylnymi krawędziami (ściany, dwa okna z firankami, oprawiony znak KIS, regał, komoda, sofa, puf, fotel, rośliny w donicach, daleki brzeg misy), malowany w Workerach (bez nich na stronie); pamięć obrazów i pula Workerów z rdzenia (`KISCore.imageCache`, `KISCore.workerPool`), baza `kis-nature-naparstkowo` |
| `places/kit.js`, `places/*.js` | wspólny zestaw rysunkowy miejsc `window.NapKit` (paleta, akwarela, bryły, cienie, dywaniki, drobiazgi; pierwszy plik grupy `places` w katalogu) i 10 miejsc pracy na działkach Antyku (geometria 1:1, inne są tylko wysokości tabliczek). Błąd w jednym miejscu nie psuje pozostałych; gdyby zawiódł sam zestaw, silnik stawia na działkach zapasowe domy, a reszta mapy działa |
| `structures.js` | 7 budowli (domek z kartonu, krosno, papierowy okręt, fotel z konturu, teatrzyk, globus, kredens), `decor` (mata do cięcia, żuraw z lampki biurkowej, stolik z planem, proporzec zespołu z guzikiem `A.npButton`, własne szaro-fioletowe cienie, bo `shadow: []`) i `lot` (wykrój: szpilki z nitką) |
| `theme.js` | słowa (projektanci, pomocnicy, skrzaty, Fotel Klienta, Drzemkownia, „Życzenie”, „Notatnik”…; projektant i pomocnik z czwartą formą: „22 projektantów”, „24 pomocników”), imiona, kolory zespołów (każdy na tyle ciemny, że kremowy napis wstęgi ma kontrast co najmniej 4,5:1), ikony statystyk, znak zespołu w panelu „Budowy” (próbka z ząbkowanym brzegiem i przyszytym guzikiem w rogu, rysowanym jak `A.npButton`, bez nici), wstęga budowy jak naszywka z ząbkowanymi końcami, kolor napisu na wstędze |
| `theme.css` | wygląd strony: pasek z papieru z paskiem KIS, lniane przyciski, papierowe panele, podpowiedzi i plan, tabliczki miejsc jak metki, kontrolka „Styl mapy”, kapitaliki EB Garamond, podpowiedź sterowania na kremowym pasku pod minimapą (czytelna na każdym tle; na mapie węższej niż ok. 1100 px kończy się wielokropkiem przed Notatnikiem); reguły zaczynają się od `html:is([data-theme="naparstkowo"], [data-theme-base~="naparstkowo"])`, więc ubierają też styl zbudowany na Naparstkowie (`base: 'naparstkowo'`) |

## Postacie (`rig/`)

Skrzaty to wektorowa lalka z kośćmi na wspólnym silniku `core/rig.js` (ten sam co w Atenach): jedna instancja
`window.NapRig`, zakres CSS `html:is([data-theme="naparstkowo"], [data-theme-base~="naparstkowo"])`, klasy `np-*`,
`@keyframes np-*`. Pliki wczytuje `../catalog.js` (`window.npRigFiles`) według `rig/manifest.js`, tylko gdy wybrany
styl jest Naparstkowem albo stoi na nim; na stronach Aten i Antyku nie wczytuje się żaden plik z `rig/`, a gdyby się
wczytał, `rig/draw.js` sprawdza `<html data-theme>` i nic nie definiuje.

| Plik | Co jest w środku |
| --- | --- |
| `rig/manifest.js` | lista części i klipów (`NP_RIG_MANIFEST`); nowy klip to wpis tutaj |
| `rig/draw.js` | wspólny rysunek (`window.NpDraw`): geometria ścieżek, wygląd z `seed` (skóra, włosy, fryzura, piegi), kształty części, naparstek w czterech statusach, rekwizyty (szpulka, paczka, guzik, manekin, belka wagi) |
| `rig/skeleton.js` | wymiary kości (`NP_RIG_BONES`) i kości stylu (`NP_RIG_EXTRA`): peleryna, naramiennik, fartuch, naparstek, ładunek, flaga w dłoni |
| `rig/parts/base.js` | części statusu „modest” w dwóch przebiegach: `ol` (jeden ciągły obrys sylwetki z daleka, bez kresek w stawach) i `fill` |
| `rig/parts/poor.js`, `rich.js`, `royal.js` | statusy według modelu: cyna i len z łatami; mosiądz, aksamitna kamizelka i szal z centymetra; porcelana albo srebro, brokat i peleryna z żakardu. `poor.js` zakłada wspólny zestaw `NP_RIG_PARTS.kit` |
| `rig/parts/sets.js` | stroje czynności (`set:` w klipie) jako nakładki na część statusu: `glove` (Szwalnia), `tape` (Przymierzalnia), `paperhat` (rejs), `stained` (Pracownia) |
| `rig/rig.js` | spięcie z rdzeniem (`KISRig.create`), `render()` (łódź, flaga, palankin dla `royal`), ładunki (`tools`), pomocniki klipów `reachKeys` (cele dłoni i stóp w zasięgu) i `unslide` (stopa przesuwana po podłodze dostaje łuk kroku); nagłówek pliku to instrukcja dla autorów części i klipów |
| `rig/flag.js` | flaga-szpilka (`NapRig.banner`, `NapRig.flagHeld`): próbka w barwie zespołu ze ściegiem dostawcy (`FLAG_MOTIFS`), wszywka z nazwą modelu (jedyny napis na postaci, nigdy lustrzany) i krzyżyki wysiłku; wbita przy pracy (dłuższa szpilka: wszywka zawsze nad naparstkiem i lampką), niesiona w marszu odchylona do tyłu z płatem wlokącym się za postacią, w rejsie wbita w rufę łódki jak maszt z proporcem |
| `rig/palanquin.js` | palankin dostojnika (`royal`): poduszka na drutach, czterech tragarzy, parasol z serwetki, maszyna postoju `data-park` (`hold` → `lower` → `out` → `set` → `leave` → `back`) |
| `rig/view.js` | widok mapy: `--np-fb` (powiększenie z daleka, kontrskala przy pracy, tempo chodu), `html.np-near` (z bliska bez przebiegu obrysów), przekazanie rekwizytu miejsca (`NapRig.takes`, `data-np-prop` → `np-taken`) |
| `rig/legend.js` | dane legendy „Kto to jest” (statusy, stanowiska za postacią, motywy dostawców) |
| `rig/rig.css` | stałe reguły lalki: kości, flagi wg czynności, kontrskala przy pracy, mnożnik tempa chodu, pauza poza ekranem |
| `rig/clips/*.js` | klipy: `idle`, `walk` (projektant maszeruje, pomocnik podskakuje), `carry` (paczka, paczka pod brodą, toczony guzik), `forge`, `drill` i `fit` (para), `treasury` (ważenie i postój nosiciela), `harbor`, `sail`, `archive`, `scribe`, `painter`, cztery warianty budowy `site-*`, `camp`, `palace`, `palanquin` |

**Zasady.** Zespół (jedno zadanie) ma jeden kolor: peleryna, naramiennik, próbka flagi (także jako proporzec na rufie
łódki w rejsie), pasek naparstka `rich` i kocyk śpiącego w Drzemkowni (peleryna jest wtedy zdjęta, więc barwę zespołu
niesie kocyk). Agenci pracują widocznie przed budynkiem: klipy rysują narzędzie i część stanowiska, a kontakt narzędzia z miejscem
jest mniejszy niż 1 px mapy (przy oddaleniu lalka przy pracy wraca do zwykłej wielkości, więc kontakt się nie zmienia).
Bez emoji, bez liter i cyfr w rysunkach (wyjątek: nazwa modelu na wszywce flagi; „zzz” śpiącego rysuje silnik), bez
filtrów CSS na postaciach, animacje tylko przy `prefers-reduced-motion: no-preference` (bez ruchu zostaje czytelna poza
z t = 0). Klipy mają kilka taktów i warianty z `seed`, projektant i pomocnik mają osobne klipy w swojej skali
(k = 1,45 i 1,1).

**Sprawdzanie.** `node --test tools/rig/naparstkowo.test.mjs` (kompilacja bez ostrzeżeń, zasięg IK, domknięte pętle,
kontakt narzędzi z metadanych klipów `checks`, `rowPts`, `contactOf` poniżej 1 px, cele dłoni w kluczach, stopy bez
poślizgu i bez sunięcia, prędkość stopy w marszu ±2 %, zakres CSS, napisy, statusy, izolacja). Arkusze klatek:
`NODE_PATH=… node tools/rig/contact.cjs --port <p> --theme naparstkowo --clip <klip> --tier all --frames 12 --out x.png`
(`--hero 0` pomocnik, `--flip 1` odbicie, `--debug 1` szkielet, `--where 1` klipy pary i palankinu).

**Czytelność na widoku całej mapy** (art bible, dodatek 12): przy oddaleniu skrzaty rosną do 1,5× (`figure.farScale` —
silnik mnoży przez to skalę postaci, „zzz” i opisu), a główne części postaci mają pod spodem kontur o stałej grubości
na ekranie (`vector-effect="non-scaling-stroke"`, 1 px widocznego brzegu): z daleka ciemny obrys oddziela jasnego skrzata
od jasnej podłogi, po przybliżeniu chowa się pod własnym obrysem części. Przy pracy świeci grot narzędzia i lampka na
naparstku, śpiący mają „zzz”, czekający na decyzję klęczy przy Fotelu Klienta w plamie ciepłego światła z kremową fastrygą
(kreska o stałej grubości).

**Pamięć przeglądarki.** Dwie własne bazy IndexedDB, nigdy bazy Antyku:

- `kis-textures-naparstkowo` (magazyn `tex`): faktury z `textures.js` przez `KISCore.textures`; wersja to skrót kodu fabryki;
- `kis-nature-naparstkowo` (magazyn `img`): obrazy mebli i roślin tła z `landscape.js` (Bloby webp) przez
  `KISCore.imageCache`, pod kluczem `<wersja>|<kawałek>`; wersja to skrót kodu malarza i układu pokoju, a obrazy innych
  wersji kasujemy przy otwarciu.

Rośliny na mapie (`nature.js`) i wypieczone miejsca nie trafiają do pamięci, ale nic w pierwszym wczytaniu nie trwa
długo: powrót do stylu nie jest wyraźnie szybszy od pierwszego wejścia, a już pierwsze wejście jest szybsze niż powrót
do Antyku.

Dla innych plików: `nature.js` wystawia zestaw akwarelowy jako `window.NapBoard.kit` (działa też w Workerach), a
`landscape.js` dokłada `NapBoard.room` i `NapBoard.pieces`; obrazy tła liczy `window.NatureMountainsPending` (nazwa
z Antyku, tej samej flagi czekają narzędzia zrzutów).

Przedrostki identyfikatorów definicji SVG: `n-` (postacie, w `art.js`; statusy lalki używają też `n-tin`, `n-ag`, `n-br2`, `n-mop`), `nap-kit-` i `nap-<miejsce>-` (miejsca), `nst-` (budowy),
`nbg-` (tło); rośliny są gotowymi obrazami i definicji nie mają (`A.NATURE_DEFS` puste). Animacje tylko z klas kontraktu
(bez filtrów na częściach animowanych i postaciach); akwarela (filtry) tylko na rysunkach wypiekanych. Bez cudzych
postaci: naturalne odcienie skóry, sztywne mosiężne naparstki zamiast miękkich czapek, bez grzybowych domków, skrzydełek
i znaków znanych bajek; żadnych liter ani cyfr w rysunkach.

Podgląd: `/?theme=naparstkowo&demo`, `/dev/gallery.html?theme=naparstkowo`, `/dev/place.html?key=palace&theme=naparstkowo&debug=1`,
`/dev/structures.html?theme=naparstkowo`, `/dev/rig.html?theme=naparstkowo&clip=forge&tier=all`, `/dev/nature.html?theme=naparstkowo`,
`/dev/textures.html?theme=naparstkowo`.
