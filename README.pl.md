# Agent Kingdom — Twoi agenci przy pracy

> 🇬🇧 **English version:** [README.md](README.md) · **Przewodnik dla agentów:** [`docs/AGENTS.pl.md`](docs/AGENTS.pl.md) · **Architektura:** [`docs/ARCHITECTURE.pl.md`](docs/ARCHITECTURE.pl.md) · **Skórki:** [`docs/THEMES.pl.md`](docs/THEMES.pl.md) · **Tematy:** [`docs/TOPICS.pl.md`](docs/TOPICS.pl.md) · **Źródła danych:** [`docs/SOURCES.pl.md`](docs/SOURCES.pl.md)

Lokalna, izometryczna mapa na żywo oraz panel zarządzania tematami, gałęziami Git i worktree dla sesji **Claude Code**, **Codex**, **Gemini / Antigravity**. Zero zewnętrznych zależności (`node_modules`), działa w 100% lokalnie na Twoim komputerze.

<p align="center">
  <img src="docs/img/hero.webp" alt="Agent Kingdom: agenci AI chodzą między warsztatami na żywej izometrycznej mapie" width="100%">
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-a3241f">
  <img alt="Node.js 18+" src="https://img.shields.io/badge/node-18%2B-3c873a">
  <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-c99a45">
  <img alt="Claude Code, Codex, Antigravity" src="https://img.shields.io/badge/agents-Claude%20Code%20%C2%B7%20Codex%20%C2%B7%20Antigravity-1f4fa3">
</p>

---

## 🧭 Instalacja z agentem (polecana)

Sklonuj repozytorium, otwórz terminal w jego folderze i uruchom agenta:

- **Claude Code:** `claude`, potem wpisz **`/start-kingdom`**
- **Codex / Antigravity:** otwórz folder i wpisz **`/start-kingdom`** (albo po prostu napisz „start kingdom”)

Agent sprawdzi system i których agentów używasz, zapyta o jedną rzecz naraz (nazwa krainy, język, skórka, projekty, usługa w tle, skill Tematów, limity planu, ClickUp) i na koniec otworzy mapę. Szczegóły: [`INSTALACJA-Z-CLAUDE.md`](INSTALACJA-Z-CLAUDE.md).

---

## ⚡ Szybki start (1 minuta)

Wymagany **Node.js 18+** oraz Git (bez `npm install`):

```bash
git clone https://github.com/agent-kingdom/agent-kingdom.git
cd agent-kingdom
node server.mjs --open
```

Działa pod adresem `http://127.0.0.1:4777`.

---

## 🚀 Instalatory 1-komendowe (Działanie jako usługa w tle)

Agent Kingdom posiada gotowe, stabilne instalatory konfigurujące aplikację jako usługę użytkownika uruchamianą przy starcie systemu:

### 🐧 Ubuntu / Debian / Linux (usługa systemd --user)
```bash
./scripts/install-linux.sh
# lub uniwersalny skrypt:
./install.sh
```
- Konfiguruje usługę `~/.config/systemd/user/agent-kingdom.service`.
- Tworzy skrót CLI `~/.local/bin/agent-kingdom` oraz aktywator menu programów.
- Zarządzanie: `systemctl --user status agent-kingdom`

### 🍏 macOS (usługa launchd)
```bash
./scripts/install-macos.sh
# lub uniwersalny skrypt:
./install.sh
```
- Tworzy `~/Library/LaunchAgents/com.agentkingdom.service.plist`.
- Logi zapisywane w `~/Library/Logs/AgentKingdom/`.

### 🪟 Windows (Startup / PowerShell / Batch)
Uruchom w PowerShell (lub kliknij dwukrotnie `scripts\install-windows.bat`):
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-windows.ps1
```
- Tworzy cichy proces w folderze Autostart (`shell:startup`).
- W repozytorium znajdziesz też `start.bat` oraz `stop.bat` do natychmiastowego uruchamiania i zatrzymywania.

---

## Co czyta

Agent Kingdom czyta tylko pliki, które agenci i tak zapisują na Twoim dysku. W samych agentach nic nie trzeba instalować.

| Agent | Skąd | Co widać na mapie |
| --- | --- | --- |
| **Claude Code** (CLI, VS Code, aplikacja) | `~/.claude/sessions` i transkrypcje sesji | sesje, **subagenci** i **agenci workflow** jako pomocnicy, bieżące narzędzie, model i poziom wysiłku, lista zadań i plan |
| **Codex** (CLI i Codex Desktop) | `~/.codex/sessions`, `session_index.jsonl`, `state_*.sqlite` | sesje, bieżące narzędzie, model |
| **Antigravity** (Gemini, także modele Claude/GPT w środku) | `~/.gemini/antigravity*/brain`, bazy rozmów | rozmowy, bieżące narzędzie, model (wymaga Node 22.5+ dla `node:sqlite`) |

Subagentów i workflow pokazujemy dla Claude Code; sesje Codex i Antigravity to pojedynczy przywódcy.

Jak dokładnie czytamy statusy, modele i limity planu, plik po pliku — i jedyne zapytanie do sieci — opisuje [`docs/SOURCES.pl.md`](docs/SOURCES.pl.md).

---

## Główne możliwości

- **Izometryczna mapa 50×50 na żywo:** Każda sesja Claude Code, Codex albo Antigravity to przywódca drużyny z własnym kolorem i placem budowy; subagenci i agenci workflow Claude Code to jego pomocnicy. Postacie chodzą między warsztatami zależnie od wykonywanej czynności (pisanie kodu `forge`, czytanie `archive`, testy `drill`, bazy danych `treasury`, dokumentacja `scribe`, grafika `painter`, git/wdrożenia `harbor`, przeglądarka `boats`).
- **Kolory:** Jedno zadanie = jeden kolor drużyny: na plecach postaci, na flagach budowy i na wstędze, więc dwie sesje w tym samym projekcie też się odróżniają. Projekty mają własne kolory (`products`: dopasowanie ścieżki, nazwa, kolor — w Ustawieniach albo dobierane automatycznie), widoczne w panelu Tematy.
- **Flagi i rangi:** Każda sesja ma flagę w kolorze drużyny z modelem głównego agenta, poziomem wysiłku (low … max) i liczbą agentów przy zadaniu. Flaga powiewa, gdy agent pracuje, zamienia się w gong, gdy czeka na Ciebie, i zwisa z „zzz”, gdy drzemie. Postacie są ubrane według rangi modelu (biedny, skromny, bogaty, królewski — najmocniejsze modele jadą w lektyce), niezależnie od dostawcy.
- **Sygnał, gdy agent czeka na Ciebie:** Gdy sesja potrzebuje Twojej zgody lub decyzji, postać idzie pod Pałac / Buleuterion / Fotel Klienta i uderza w gong.
- **Skarbiec (limity planu):** Ile zostało z limitów subskrypcji — Claude (okno 5-godzinne i tygodniowe), Codex i Antigravity — oraz które sesje zużywają najwięcej.
- **3 wbudowane skórki + łatwe tworzenie własnych:**
  - **Antyk (`antyk`)** — Sparta: hoplici i peltaści na polach Lakonii.
  - **Ateny (`ateny`)** — Ateny Peryklesa: architekci i rzemieślnicy wokół Agory.
  - **Naparstkowo (`naparstkowo`)** — akwarelowe skrzaty w mosiężnych naparstkach na podłodze pracowni.
- **Panel „Tematy”:** Pokazuje na czym stoisz w każdym projekcie — łączy rejestr `~/.claude/stan-repo/tematy.json` z Gitem na dysku, odróżnia gałęzie scalone (`✓ scalona`) od świeżo odbitych z mastera (`○ z mastera (0 commitów)`), obsługuje zadania ClickUp (`CU-...`), odkładanie/wznawianie tematów, wyszukiwarkę z podświetlaniem fraz oraz bezpieczne zamykanie worktree.
- **Wygodny panel Ustawień (`⚙ Ustawienia`):** W górnym pasku możesz bez edycji plików JSON zmienić nazwę krainy, język (`PL` / `EN`), widoczne skórki, listę projektów oraz jednym kliknięciem zainstalować skill dla Claude Code (`topics-tracker`).

---

## Jak to wygląda

<p align="center">
  <img src="docs/img/screenshot.webp" alt="Całe okno: panel Tematy z gałęziami i portami po lewej, mapa pośrodku, budowy z planami i postępem po prawej, limity planu w nagłówku" width="100%">
</p>

Całe okno: po lewej **Tematy** (co jest w toku w każdym projekcie, gałęzie, worktree, porty podglądu, ostrzeżenia), pośrodku mapa z **Kroniką** ostatnich czynności, po prawej **Budowy** (każde zadanie z modelem, aplikacją, planem i postępem), a w nagłówku tabliczka **Skarbca** z limitami planu. Zrzuty pochodzą z wbudowanego pokazu (`Źródło → Pokaz`), nie z prawdziwych sesji (na zrzutach wersja angielska).

<table>
<tr>
<td width="34%" valign="top"><img src="docs/img/treasury.webp" alt="Skarbiec: limity Claude, Codex i Antigravity z czasem odnowienia oraz to, które zadania zużywają najwięcej"></td>
<td valign="top">

### Skarbiec

Ile zostało z każdego okna planu, kiedy się odnowi i czy w obecnym tempie wystarczy — dla **Claude** (okno 5-godzinne i tygodniowe), **Codex** i **Antigravity** obok siebie. Niżej: **kto zużywa** — udział każdego zadania Claude w wydatkach z ostatnich 5 godzin.

Skąd biorą się liczby: [`docs/SOURCES.pl.md`](docs/SOURCES.pl.md#skarbiec-limity-planu).

</td>
</tr>
</table>

### Trzy światy, jeden silnik

| Sparta (`antyk`) | Ateny Peryklesa (`ateny`) | Naparstkowo (`naparstkowo`) |
| :---: | :---: | :---: |
| <img src="docs/img/theme-antyk.webp" alt="Skórka Sparta"> | <img src="docs/img/theme-ateny.webp" alt="Skórka Ateny"> | <img src="docs/img/theme-naparstkowo.webp" alt="Skórka Naparstkowo"> |

---

## Kto jest kim na mapie

To samo, z żywymi postaciami w ruchu, pokazuje w aplikacji przycisk **Legenda** w górnym pasku.

**Postacie.** Każda sesja agenta to przywódca drużyny, a jej subagenci i agenci workflow (tylko Claude Code) to pomocnicy. Wszyscy z jednej drużyny noszą jej kolor.

| | Antyk | Ateny | Naparstkowo |
| --- | --- | --- | --- |
| Przywódca (sesja) | hoplita | architekt | projektant |
| Pomocnik (subagent, agent workflow) | peltast | rzemieślnik | pomocnik |

**Miejsca.** Postać idzie tam, gdzie pasuje to, co agent właśnie robi (rozpoznawane po narzędziu, którego używa):

| Co robi agent | Antyk | Ateny | Naparstkowo |
| --- | --- | --- | --- |
| Pisze i zmienia kod | Kuźnia | Brązownia | Szwalnia |
| Czyta pliki, szuka w kodzie, przegląda historię Gita | Biblioteka | Metroon | Biblioteka Wzorników |
| Uruchamia testy, buildy, skrypty, Dockera | Plac ćwiczeń | Palestra | Przymierzalnia |
| Pyta bazy danych (nosi amfory / srebro / guziki) | Skarbiec | Mennica | Pasmanteria |
| Pisze dokumenty, notatki, pocztę | Pisarnia | Stoa Królewska | Pisarnia |
| Robi grafikę, style i strony | Pracownia malarza | Pracownia waz | Pracownia |
| Zatwierdza i wypycha zmiany, otwiera PR, wdraża (ładuje statek) | Przystań | Pireus | Przystań Paczek |
| Szuka w sieci, czyta strony, używa przeglądarki (**płynie łodzią**) | Przystań łodzi | Przystań gońców | Przystań Łódeczek |
| Myśli, planuje, deleguje | budowa drużyny | budowa drużyny | budowa drużyny |
| **Czeka na Twoją decyzję** (zgoda, pytanie) — klęka i bije w gong | Pałac Króla | Buleuterion | Fotel Klienta |
| Czeka na Twoją wiadomość (skończył turę) | Obozowisko | Sympozjon | Drzemkownia |

**Budowy.** Każda drużyna stawia na swojej działce budowlę, a jej rodzaj zależy od typu zadania (rozpoznawanego z poleceń w sesji):

| Typ zadania | Antyk | Ateny | Naparstkowo |
| --- | --- | --- | --- |
| Nowa funkcjonalność, inne | Twierdza | Brama Dipylon | Domek z kartonu |
| Naprawa, programowanie, skrypty i utrzymanie | Machina oblężnicza | Żółw taranowy | Krosno |
| Wdrożenie | Trirema | Trirema | Papierowy okręt |
| Grafika i UI | Posąg | Posąg Ateny | Fotel z konturu |
| Treści | Teatr | Teatr | Teatrzyk |
| Research | Świątynia | Świątynia jońska | Globus |
| Dane i raporty | Stoa | Stoa Pstra | Kredens |

---

## ClickUp (opcjonalnie)

Agent może sam prowadzić zadania w ClickUpie, równolegle z tematami w panelu:

- **nowy temat = nowe zadanie** na wybranej liście ClickUp (nazwa, a w opisie cel, projekt, folder/gałąź i następny krok), a link trafia do tematu jako `CU-…`;
- gdy zmieniają się ustalenia (cel, zakres, decyzja, następny krok), agent aktualizuje opis zadania: aktualny stan w kilku punktach i krótka lista „Ustalenia” z datami;
- gdy powstaje makieta, demo albo plik z ustaleniami, agent pyta, czy dopiąć link do zadania;
- status zadania idzie za statusem tematu („Przekaż do scalenia” ustawia `ready for merge`).

Jak włączyć:

1. W agencie podłącz konektor ClickUp (w Claude Code: `/mcp` → ClickUp, logowanie OAuth). Agent Kingdom nie przechowuje żadnych kluczy ClickUp — z ClickUpem rozmawia agent przez swój konektor.
2. W **⚙ Ustawieniach** zainstaluj skill `topics-tracker` i wpisz „Listę ClickUp na nowe tematy” (link do listy albo jej ID).
3. Od teraz przy nowym temacie agent sam zakłada zadanie. Bez konektora albo bez listy ta część jest po prostu pomijana, a linki `CU-…` w gałęziach i notatkach nadal są rozpoznawane i klikalne w panelu.

---

## Konfiguracja

Wszystko poniżej zmienisz w **⚙ Ustawieniach**, które zapisują to do `config.local.json`. Żeby edytować ręcznie, skopiuj przykład i zmień, co trzeba:

```bash
cp config.local.example.json config.local.json
```

`config.json` to ustawienia domyślne; `config.local.json` je nadpisuje (a `topics` scala klucz po kluczu). `config.local.json` jest w `.gitignore`, więc Twoje projekty i ścieżki zostają na Twoim komputerze.

| Klucz | Do czego służy | Przykład / domyślnie |
| --- | --- | --- |
| `name` | Nazwa krainy w górnym pasku | `"Agent Kingdom"` |
| `lang` | Język interfejsu: `pl` albo `en` | `"pl"` |
| `theme` | Skórka na starcie | `"antyk"` |
| `themes` | Skórki dostępne w przełączniku | `["antyk", "ateny", "naparstkowo"]` |
| `logo` | Własne logo jako data URL (wgraj w Ustawieniach, maks. 400 KB); `null` = domyślny herb | `null` |
| `products` | Twoje projekty: `match` to wyrażenie regularne sprawdzane na ścieżce folderu sesji, `name` to nazwa, `color` kolor projektu. Foldery spoza listy dostają nazwę i kolor automatycznie | `[{ "match": "shopflow", "name": "ShopFlow", "color": "#3b82f6" }]` |
| `clickupEnabled` | Pokazuj linki do zadań ClickUp (`CU-…`) w panelu Tematy | `true` |
| `clickupInboxListId` | Lista ClickUp (ID albo link), na którą trafiają nowe tematy | `""` |
| `topics.wipLimit` | Ile tematów może być „w pracy”, zanim panel ostrzeże | `3` |
| `topics.defaultReviewer` | Na kogo czeka temat oddany bez podania osoby | `"reviewer"` |
| `topics.registryFile` | Plik rejestru tematów | `"~/.claude/stan-repo/tematy.json"` |
| `topics.roots` | Foldery, w których wolno szukać repozytoriów; puste = katalog domowy | `["~", "/srv/repos"]` |
| `topics.repos` | Dodatkowe repozytoria pokazywane zawsze, oprócz tych z sesji i tematów | `["~/code/moja-apka"]` |
| `topics.myAuthors` | Twoje inne nazwy albo e-maile w gicie (stare commity), żeby gałęzie były rozpoznane jako Twoje | `["stary@example.com"]` |
| `topics.worktreeCleanupCmd` | Komenda uruchamiana przed `git worktree remove`; `{path}` zastępuje ścieżka worktree (bez niego jest dopisywana na końcu) | `""` |
| `topics.branchPrefix` | Prefiks gałęzi ukrywany w panelu (pełna nazwa w dymku) | `"team/"` |
| `topics.editor` | Edytor otwierany z panelu: `vscode`, `cursor`, `windsurf`, `zed`, `idea` | `"vscode"` |
| `topics.portCheck` | Jak sprawdzać porty podglądu: `proc` (Linux, bez łączenia), `connect`, puste = automatycznie | `""` |
| `topics.sectionOrder` | Kolejność sekcji w panelu Tematy | `["w-pracy", "czeka-na-ciebie", "czeka-na-kogos", "odlozony", "zakonczony"]` |
| `topics.showHere` | Pasek „Na czym stoisz” na górze | `true` |
| `topics.showWarnings` | Sekcja ostrzeżeń (niezatwierdzone zmiany, gałęzie bez tematu, błędy gita) | `true` |
| `topics.showReposTree` | Drzewo „Repozytoria i foldery” na dole | `true` |

Tylko w `config.json` (albo z linii poleceń): `port` (domyślnie `4777`, też `--port=` albo `PORT`) i `pollMs` (co ile czytać agentów, domyślnie `1000`).

---

## Dokumentacja

- [`docs/AGENTS.pl.md`](docs/AGENTS.pl.md) — **Przewodnik dla agentów**: zwięzłe kompendium techniczne: skąd są dane, jak działają postacie, jak dorobić własne widoki.
- [`docs/ARCHITECTURE.pl.md`](docs/ARCHITECTURE.pl.md) — Co gdzie jest i jak działa (w punktach).
- [`docs/THEMES.pl.md`](docs/THEMES.pl.md) — Jak są zbudowane skórki i jak dorobić własną w 5 krokach.
- [`docs/SOURCES.pl.md`](docs/SOURCES.pl.md) — Skąd są statusy agentów, modele i limity planu, osobno dla każdego agenta, i co zostaje prywatne.
- [`docs/TOPICS.pl.md`](docs/TOPICS.pl.md) — Jak działa panel Tematy, stany gałęzi Git, ClickUp i sprzątanie worktree.
- [`INSTALACJA-Z-CLAUDE.md`](INSTALACJA-Z-CLAUDE.md) — Instalacja prowadzona przez agenta AI (`/start-kingdom`).

---

## Licencja

Kod jest udostępniony na licencji [MIT](LICENSE). Dołączone czcionki (Cinzel, EB Garamond, Inter) są na licencji SIL Open Font License 1.1 — zobacz [`public/fonts/`](public/fonts/README.md).

**Marka KIS.** Nazwa i logo KIS widoczne w skórce Naparstkowo (dywan, obrazek w ramie i „lampa KISera”) są znakami towarowymi ich właściciela i **nie** są objęte licencją MIT. Możesz używać i udostępniać Agent Kingdom z nimi w niezmienionej postaci, ale nie możesz używać nazwy ani logo KIS we własnych produktach, forkach ani usługach. Jeśli publikujesz zmienioną wersję, zastąp je własnym znakiem. To samo po angielsku: [`NOTICE.md`](NOTICE.md).
