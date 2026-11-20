# Skórki (Themes) — jak działają i jak dorobić własną

> 🇬🇧 **English version:** [`THEMES.md`](THEMES.md) · **Architektura:** [`ARCHITECTURE.pl.md`](ARCHITECTURE.pl.md) · **Panel Tematy:** [`TOPICS.pl.md`](TOPICS.pl.md)

Silnik mapy (`public/core/`) jest wspólny. Skórka (`public/themes/<klucz>/`) podmienia wygląd terenu, budynki, postacie, kolory oraz słownictwo.

## Skórki w repozytorium

| Klucz | Wygląd | Baza | Postacie |
| --- | --- | --- | --- |
| [`antyk`](../public/themes/antyk/README.md) | Sparta, miasto-państwo w duchu Settlersów i Anno; skórka domyślna | — | wojownicy wektorowi (SVG) |
| [`naparstkowo`](../public/themes/naparstkowo/README.md) | skrzaty w mosiężnych naparstkach na podłodze pokoju projektantki, akwarela | — (samodzielna) | skrzaty wektorowe (SVG); tło pokoju to malowane i fotograficzne obrazy `.webp` |
| `ateny` | Ateny Peryklesa: obywatele w chitonach, triremy, Akropol | `antyk` | malowana lalka ze stawami i IK (`public/themes/ateny/rig/`, części `.webp`) |

Każda skórka jest osobna i trzyma się tego samego kontraktu plików ([`CONTRACT.md`](../public/themes/CONTRACT.md)); skórka pochodna (`base`) podmienia tylko to, co ma inne. Jak postacie chodzą, pracują i pokazują stany (szkielety, klipy, pozy): [`RIG.md`](RIG.md).

## 1. Części wspólne (co jest stałe w każdej skórce)

- **Siatka 50×50 pól** i rzut izometryczny (`Art.iso(gx, gy, h)` — pole to romb 64×32 px).
- **10 miejsc pracy (warsztatów)** na stałych działkach wokół agory:
  `palace` (decyzje), `archive` (czytanie/szukanie), `treasury` (bazy danych), `forge` (kod), `scribe` (teksty), `painter` (grafika/UI), `drill` (testy), `camp` (odpoczynek), `harbor` (wdrożenia/git), `boats` (sieć/przeglądarka).
- **7 typów budów** na zewnętrznym pierścieniu (działki 8×8):
  `fort` (feature), `catapult` (bug/code), `trireme` (ship), `statue` (design), `theater` (content), `temple` (research), `stoa` (data).
- **Praca na widoku:** agenci zawsze stoją na podwórzu **przed** budynkiem (w punktach `spots`), nigdy wewnątrz.

## 2. Jak dorobić własną skórkę w 5 krokach

Najprościej oprzeć nową skórkę na istniejącej (`base: 'antyk'`) i podmieniać elementy kawałek po kawałku:

1. **Utwórz folder** `public/themes/moja-skorka/` i plik `theme.js`:
   ```js
   KISThemes.register('moja-skorka', {
     words: {
       hero: ['kapitan', 'kapitanowie', 'kapitanów', 'kapitanów'],
       helper: ['marynarz', 'marynarze', 'marynarzy', 'marynarzy'],
       page: { title: 'Moja Kraina', tagline: 'Załoga przy pracy' },
       places: { forge: ['Stocznia', 'pisanie kodu'], palace: ['Mostek', 'decyzje'] },
     },
     wordsEn: {
       hero: ['captain', 'captains', 'captains', 'captains'],
       helper: ['sailor', 'sailors', 'sailors', 'sailors'],
       page: { title: 'My Realm', tagline: 'Crew at work' },
       places: { forge: ['Shipyard', 'writing code'], palace: ['Bridge', 'decisions'] },
     },
   });
   ```
2. **Zarejestruj skórkę** w [`public/themes/catalog.js`](../public/themes/catalog.js):
   ```js
   KISThemes.register('moja-skorka', {
     label: 'Moja Skórka',
     labelEn: 'My Theme',
     short: 'Moja',
     base: 'antyk', // dziedziczy brakujące rysunki i animacje z Antyku
     files: {
       css: ['themes/moja-skorka/theme.css'],
       theme: ['themes/moja-skorka/theme.js'],
     },
   });
   ```
3. **Podmieniaj wybrane grupy plików** w `files` (wszystkie są opcjonalne, gdy masz `base`):
   - `css` — kolory paska i paneli: same zmienne z „palety strony” w `style.css` (`html[data-theme="moja-skorka"] { --hud-top: …; --crimson: …; }`),
   - `art` — postać (`Art.warrior`), narzędzia (`Art.TOOLS`), pomnik na środku (`Art.monument`),
   - `places` — własne rysunki warsztatów (`window.Places.forge = { ... }`),
   - `structures` — własne rysunki budów (`window.Structures.fort = { ... }`),
   - `textures` i `look` — faktury i kolory podłoża.
4. **Sprawdź na stronach podglądu deweloperskiego:**
   - `http://localhost:4777/?theme=moja-skorka&demo` — cała mapa w trybie Pokaz,
   - `http://localhost:4777/dev/gallery.html?theme=moja-skorka` — przegląd wszystkich warsztatów,
   - `http://localhost:4777/dev/structures.html?theme=moja-skorka` — przegląd budów,
   - `http://localhost:4777/dev/poses.html?theme=moja-skorka` — przegląd postaci i póz.
5. **Włącz skórkę** w panelu **⚙ Ustawienia** (albo w `config.json` → `themes`).

## 3. Kolorystyki (warianty barw jednej skórki)

Kolorystyka zmienia barwy paska, tabliczek, paneli i Kroniki; mapa zostaje bez zmian. Użytkownik wybiera ją w **⚙ Ustawienia → Kolorystyka stylu**, zmiana działa od razu i jest zapamiętana w przeglądarce osobno dla każdej skórki. Antyk i Ateny mają: Wyjściowa, Czytelna, Gaj oliwny, Jasny wapień, Noc.

Nowa kolorystyka to dwa kroki:

1. Blok zmiennych w [`public/themes/antyk/palettes.css`](../public/themes/antyk/palettes.css) (bez własnych reguł, tylko zmienne, które mają być inne):
   ```css
   html[data-palette="morze"]:is([data-theme="antyk"], [data-theme-base~="antyk"]) {
     --hud-top: #1b2f45; --hud-bot: #14243a; --crimson: #1f4e79; --parch-1: #fcf9f1;
   }
   ```
2. Wpis w `palettes` stylu Antyk w `catalog.js`: `{ key: 'morze', label: 'Morze', labelEn: 'Sea', swatch: ['#1b2f45', '#fcf9f1', '#1f4e79', '#a3201b'] }`.

Lista zmiennych z opisem ról: blok `:root` na początku [`public/style.css`](../public/style.css) i [`CONTRACT.md` §7.1](../public/themes/CONTRACT.md).

> Pełna specyfikacja techniczna wszystkich haków SVG, wymiarów działek i wypieku bitmap: [`public/themes/CONTRACT.md`](../public/themes/CONTRACT.md).

