# Antyk (Sparta) — styl domyślny

Wzorzec stylu mapy: miasto-państwo w duchu Settlersów i Anno, starożytna Sparta. Ten styl ma wyglądać piksel w piksel
tak samo jak przed podziałem na rdzeń i style; jego liczby (skala postaci, przyroda, wypiek, teren, kolory drużyn,
kształt wstęgi) są wartościami domyślnymi rdzenia (`core/themes.js`, `Terrain.DEFAULT_LOOK` w `core/terrain.js`).

**Stan.** Styl domyślny: otwiera się bez `?theme=`, gdy nie wybrano innego, a także wtedy, gdy plik wybranego stylu się
nie wczytał. Wybiera się go kontrolką „Styl mapy” albo adresem `?theme=antyk`. Na jego stronach nie wczytuje się żaden
plik innego stylu. Po każdej zmianie rdzenia Antyk ma zostać piksel w piksel taki sam (sprawdza się to zrzutami).

| Plik | Co jest w środku |
| --- | --- |
| `art.js` | postać sk7 (`figure7`: zapas lalki i zrzuty porównawcze z `?rig=0`) i kit rysunkowy lalki `A.ak7`, wojownik (`A.warrior`: hoplita z hełmem i tarczą, peltast z peltą — posągi, reliefy i zapas rdzenia), narzędzia `A.TOOLS`, łodzie zwiadowców, sztandar i flaga drużyny (`A.standard`, `A.flag`), rekwizyty (amfory, kowadła, kukły, sztalugi, namioty, ognisko), pomnik z posągiem z brązu, zapasowa przyroda wektorowa i dawne budowle (`A.site`, `A.STRUCT_HEIGHT` — zapas silnika); gradienty wojowników `w-*` |
| `textures.js` | fabryka 13 faktur (trawa, sucha trawa, ziemia, piasek, mokry piasek, bruk, nabrzeże, skała, pszenica, winnica, woda, głębia, piana) przez `KISCore.textures`; baza IndexedDB `sparta-textures` |
| `nature.js` | malowana przyroda (oliwki, cyprysy, platany, pinie, krzewy, głazy, trzciny, kwiaty), malowana na stronie przy każdym wczytaniu, i obrazy gór Tajgetu, które malują Workery (`KISCore.workerPool`) i trzyma baza `sparta-nature` (`KISCore.imageCache`) |
| `landscape.js` | `Landscape.mountains`: trzy pasma gór za tylnymi krawędziami mapy |
| `places/*.js` | 10 miejsc pracy: Pałac Króla, Biblioteka, Skarbiec, Kuźnia, Pisarnia, Pracownia malarza, Plac ćwiczeń, Obozowisko, Przystań, Przystań łodzi; ich geometria jest wzorem dla każdego stylu (`../CONTRACT.md` §4) |
| `structures.js` | 7 budowli zadań (Twierdza, Machina oblężnicza, Trirema, Posąg, Teatr, Świątynia, Stoa), wystrój placu budowy i wytyczone działki |
| `rig/` | lalka ze stawami postaci agentów (niżej, „Postacie”) |
| `theme.js` | słowa (hoplici, peltaści, rozkaz, agora; cztery formy odmiany: „22 hoplitów”), imiona greckie, kolory drużyn, ikony statystyk, tarcza z lambdą, kolor napisu na wstędze |

Wygląd Antyku to zarazem baza `public/style.css` (pasek, pergamin, tabliczki, wstęgi, pozy wojowników), dlatego Antyk
nie ma własnego arkusza. Nowy styl może stanąć na Antyku (`base: 'antyk'` w `../catalog.js`): dostaje wtedy wszystkie jego
rysunki, słowa i planszę, a własne pliki podmieniają je kawałek po kawałku.

**Pamięć przeglądarki.** Faktury w IndexedDB `sparta-textures` (magazyn `tex`; wersja to skrót kodu fabryki), obrazy gór
w `sparta-nature` (magazyn `img`; przy otwarciu kasujemy obrazy innych wersji, więc żaden inny styl nie może używać tej
bazy). Dzięki nim powrót do Antyku jest wyraźnie szybszy niż pierwsze wejście. Wspólne klucze `localStorage`
i `sessionStorage` opisuje `../CONTRACT.md` §8.

## Postacie (lalka ze stawami)

Agenci to wektorowa lalka ze stawami na wspólnym silniku `core/rig.js` (`KISRig`, opis: `docs/RIG.pl.md`). Ateny są klientem
wzorcowym tego silnika; Antyk ma własną instancję `window.AkRig` (`rig/engine.js`), jedyny nowy obiekt globalny stylu.
Rysunek zostaje wektorowy: bez `<image>`, bez wypieku do obrazów i bez filtrów CSS na postaciach. Ścieżki części są
pocięte z rysunku sk7 (`art.js`, kit `A.ak7`), więc wygląd zgadza się z dawnymi pozami, ale postać rusza każdym stawem.

**Kto jest kim.** Bohater zadania to hoplita (skala 1,45), pomocnik to peltast (1,25). Status z modelu agenta zmienia strój:

| Status | Bohater | Pomocnik |
| --- | --- | --- |
| `poor` | periojk: spłowiała eksomis, filcowy pilos, boso, tribon na plecach | helota: kynē, diphthera, zawiniątko |
| `modest` | hoplita: hełm koryncki z grzebieniem, aspis z maczugą Heraklesa (episema bez liter), płaszcz | peltast: pilos albo alopekis, pelta |
| `rich` | lochagos: poprzeczny grzebień, wypolerowane nagolenniki, ksyfos | Skirita: pilos z brązu, okute buty |
| `royal` | król: złocony hełm i pancerz, eskorta dwóch hippeis | książę: hełm koryncki, eskorta heloty |

Jedno zadanie to jedna barwa drużyny na całym oddziale: wełna płaszcza i tuniki, grzebień, lico tarczy, płat sztandaru;
u ubogich spłowiała wełna, łata i szarfa. Przy pracy klip zakłada strój czynności (`set`: kowal, tragarz, atleta,
wioślarz, kopacz, śpiący, panoplia); ubogi pracuje we własnym stroju.

**Napisy.** Jedyny napis w rysunkach postaci to nazwa modelu na tabliczce sztandaru (`rig/standard.js`) i znak dostawcy
na płacie — udokumentowany wyjątek; tekst nigdy nie jest lustrzany. Żadnych emoji ani cyfr w rysunkach.

**Pliki `rig/`** (kolejność wczytywania z `../catalog.js`; każdy plik zaczyna się strażnikiem `data-theme === 'antyk'`,
bo Ateny dziedziczą pliki Antyku):

| Plik | Co jest w środku |
| --- | --- |
| `skeleton.js` | wymiary kości (`AkRig.bones`), stopa dla generatora chodu, punkty obrotu części |
| `engine.js` | instancja `KISRig` (klasy `r-<kość>`, `ak-rp-*`, `ak-rs-*`, `ak-t-*`, klatki `ak-<klip>-<kość>`), rejestr części i rekwizytów, `render`, ładunek `.tool`, wybór rekwizytów na lalkę (rodzaj, ubóstwo, wariant) |
| `rig.css` | stałe reguły: ubogi we własnym stroju, hełm zsunięty na ciemię przy pulpicie, wadze i sztaludze, lustro ciała w łodzi |
| `parts/base.js`, `hoplite.js`, `peltast.js`, `poor.js`, `roles.js` | anatomia, stroje statusów i stroje czynności |
| `props.js` | rekwizyty w dłoni z punktem kontaktu `tip` (dory, oszczepy, młot, szczypce, rylec, kalamos, pędzel, motyka, odważniki, skytale…) i ładunki (amfora, skrzynia, worek) |
| `standard.js` | sztandar: znak dostawcy, tabliczka z nazwą modelu, falery wysiłku (`effort`), wbity przy pracy, niesiony w marszu |
| `escort.js` | eskorta króla i księcia |
| `clips/*.js` | klipy czynności, mierzone na rysunkach miejsc (`places/*.js`): postój z wariantami, marsz i noszenie (generator chodu), Kuźnia, budowa (4 warianty), Biblioteka, Pisarnia (wosk, papirus), Pracownia malarza, Plac ćwiczeń (obwody przy kukłach, lekkoatletyka, sparing w parze), Skarbiec (ważący, tragarz w pętli), Przystań (4 warianty), rejs, Obóz, Pałac (i wersja alarmowa), eskorta |
| `legend.js` | `figure.legend()`: wycinki legendy z rekwizytami stanowisk |

**Zasady klipów.** Postać pracuje przodem do budynku, narzędzie dotyka rekwizytu miejsca (pole `contacts` klipu to punkt
kontaktu w pikselach mapy), stopy na ziemi nie ślizgają się, pętla się domyka, poza z t = 0 jest pozą pracy (przy
`prefers-reduced-motion` postać stoi w niej bez ruchu). Rozmaitość dają warianty `data-v` z ziarna postaci, fazy i tempa.

**Sprawdzanie.** `node --test tools/rig/antyk.test.mjs` (zasięg IK, domknięte pętle, kontakt narzędzi < 1 px, brak
poślizgu stóp, prędkość stopy w marszu równa prędkości mapy, zakres CSS i izolacja od Aten, budżet DOM). Arkusze klatek:
`node tools/rig/contact.cjs --theme antyk --clip <klip> --tier all` (`--hero 0` pomocnik, `--flip 1` odbicie,
`--where 1` klipy z rolą stanowiska albo z `sync`, `--v N` wariant, `--tool crate` ładunek). Podgląd miejsca z postaciami:
`dev/place.html?theme=antyk&key=<miejsce>`. Dawna postać sk7 do porównania: `?rig=0`.

## Paleta (ciepła, śródziemnomorska, bez nasyconych współczesnych kolorów)

marmur `#ebe4d4`, wapień `#d9ccb0`, piaskowiec `#cdb78e`, tynk `#e6dbc3`, ciemny kamień `#8f8270`, dachówka `#a64b2a` /
`#b4633b`, drewno `#8b5a2b` / `#6b4421`, brąz `#c99a45`, karmazynowe płótno `#8f1a17`, żelazo `#45464e`, zieleń oliwki
`#7b9156`. Miejsca są neutralne — kolory drużyn należą do agentów i budów:
`#b3261e #1f5fa8 #2e7d32 #c9a227 #6a3d9a #d2691e #0f7c7a #e2dccb #5b5f66 #8b4513`.

Budynki mają być reprezentacyjne: cokół i stylobat, kolumny, belkowanie, frontony, dachy z dachówki, drzwi, okna, schody,
posągi, sztandary, kosze z ogniem, rośliny w donicach, płoty. Faktury ścian: `A.boxM(..., 'stone' | 'brick' | 'plank' | 'plaster')`,
dachy `A.gableX/gableY` (z dachówką), bruk na wierzchu `'pave'`. Kontrakt plików: `../CONTRACT.md`.
