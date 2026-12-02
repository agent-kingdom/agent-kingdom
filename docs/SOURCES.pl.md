# Skąd Agent Kingdom wie, co robią Twoi agenci

> 🇬🇧 **English version:** [`SOURCES.md`](SOURCES.md)

Agent Kingdom nie podłącza się do agentów. **Czyta tylko pliki, które agenci i tak zapisują na Twoim dysku**, mniej więcej co sekundę, i zamienia je w mapę. Nic nie jest nigdzie wysyłane, z jednym wyjątkiem opisanym w [Skarbcu](#skarbiec-limity-planu): odczytem limitów Claude na żywo.

Duże pliki czytamy od końca, a potem śledzimy tylko to, co dopisano (jak `tail -f`), więc obserwowanie długiej sesji prawie nic nie kosztuje.

---

## Statusy w skrócie

| Status | Co znaczy | Na mapie |
| --- | --- | --- |
| **busy** (pracuje) | agent pracuje (narzędzie działa albo właśnie skończyło) | idzie do miejsca bieżącej czynności |
| **waiting** (czeka na decyzję) | agent potrzebuje Twojej zgody albo odpowiedzi | klęka pod Pałacem / Buleuterionem / Fotelem Klienta i bije w gong |
| **idle** (czeka na wiadomość) | skończył turę, czeka na Twoją następną wiadomość | odpoczywa w Obozowisku / Sympozjonie / Drzemkowni |
| **dormant** (uśpiony) | czeka i milczy od 15 minut (pewnie zamknięty) | drzemie, „zzz” |

Co agent robi (kod, czytanie, testy, baza, dokumenty, grafika, git, sieć) rozpoznajemy po **narzędziu, którego używa**, i jego argumentach — np. `Edit` na pliku to kod, `Bash` z `npm test` to testy, `git push` to wdrożenie. Reguły są w [`lib/classify.mjs`](../lib/classify.mjs).

---

## Claude Code

Czyta [`lib/collector.mjs`](../lib/collector.mjs). Działa dla CLI, rozszerzenia VS Code i aplikacji desktopowej — wszystkie zapisują te same pliki.

| Plik | Co z niego bierzemy |
| --- | --- |
| `~/.claude/sessions/<pid>.json` | które sesje żyją, ich folder i status (`busy` / `idle` / `waiting`) |
| `~/.claude/projects/<folder>/<sesja>.jsonl` | transkrypcja: wywołania narzędzi (czynność), tytuł, ostatnie polecenie, **model** i **effort**, lista zadań (`TodoWrite`), zatwierdzony plan |
| `<sesja>/subagents/agent-*.jsonl` (+ `meta.json`) | **subagenci** — każdy to pomocnik w drużynie, z własną czynnością i modelem |
| `<sesja>/subagents/workflows/wf_*/` | **agenci workflow** — też pomocnicy; nazwa workflow i liczba agentów ze skryptu |
| `<sesja>/workflows/wf_*.json` | workflow się skończył (zakończony albo przerwany) |
| `~/.claude/plans/*.md`, `<projekt>/.ai/tasks/*/plan.md` | plany w panelu bocznym |

**Gdy brakuje statusu.** Niektóre aplikacje (np. Code w aplikacji desktopowej Claude) nie zapisują statusu i trzymają proces po zamknięciu okna. Wtedy wnioskujemy z transkrypcji: działające narzędzie albo zapis w ostatnich 60 sekundach to **busy**; inaczej **idle**; po 15 minutach ciszy **dormant**. Nieznany status nigdy nie jest pokazywany jako praca.

**Pomocnicy.** Subagent bez zapisów od 12 minut (i bez działającego narzędzia) jest uznany za skończonego; po 20 minutach znika z mapy. Esc albo zatrzymanie zadania kończy go od razu.

---

## Codex

Czyta [`lib/sources/codex.mjs`](../lib/sources/codex.mjs). CLI i Codex Desktop.

| Plik | Co z niego bierzemy |
| --- | --- |
| `~/.codex/state_*.sqlite` (Codex Desktop, nowsze CLI) | lista wątków: id, folder, tytuł, ostatnia aktywność |
| `~/.codex/session_index.jsonl` (starsze CLI) | to samo dla starszych wersji |
| `~/.codex/sessions/RRRR/MM/DD/rollout-*.jsonl` | zdarzenia wątku: polecenia, komendy, zmiany plików, wyszukiwania w sieci, wywołania MCP; **model** z `turn_context` |

- **Status:** `task_started` → busy, `task_complete` / `turn_aborted` → idle. Codex nie zapisuje czekania na zgodę w sposób, który da się odczytać, więc agenci Codex nigdy nie są pokazywani jako *czekający na decyzję*.
- Wątek bez aktywności od 60 minut znika z mapy.
- Sesje Codex to pojedynczy przywódcy — Codex nie ma widocznych dla nas subagentów.
- Odczyt bazy SQLite wymaga Node **22.5+** (`node:sqlite`); na starszym Node używamy indeksu JSONL.

---

## Antigravity

Czyta [`lib/sources/antigravity.mjs`](../lib/sources/antigravity.mjs).

| Plik | Co z niego bierzemy |
| --- | --- |
| `~/.gemini/antigravity/brain/<id>/.system_generated/logs/transcript.jsonl` (także `antigravity-ide/`) | kroki rozmowy: wywołania narzędzi i ich argumenty, czyli czynność i folder roboczy |
| `~/.gemini/antigravity/conversations/<id>.db` | **model** każdej tury (np. `gemini-3.8-flash-high`, `claude-opus-5-5-medium` — końcówka to poziom effort) |

- **Status:** wywołanie narzędzia → busy; `ask_question` / `ask_permission` → **waiting**; zakończony krok (`DONE`) → idle.
- Folder roboczy bierzemy ze ścieżek bezwzględnych w argumentach narzędzi (Antigravity nie zapisuje go wprost).
- Baza rozmowy należy do działającej aplikacji, więc otwieramy ją tylko do odczytu jako *immutable* (bez blokad). Najnowsze tury mogą pojawić się z kilkusekundowym opóźnieniem. Stare rozmowy w formacie `.pb` nie mają czytelnego modelu.
- Odczyt modelu wymaga Node **22.5+**. Rozmowa bez aktywności od 60 minut znika z mapy.

---

## Skarbiec (limity planu)

Czyta [`lib/treasury.mjs`](../lib/treasury.mjs). Tabliczka pokazuje, **ile zostało z każdego okna subskrypcji** i kiedy się odnowi, oraz **które sesje zużywają najwięcej**.

### Claude

Trzy źródła, wygrywa najświeższe:

1. **Linia statusu (skarbnik).** Claude Code przekazuje skryptowi linii statusu bieżące `rate_limits` (okno 5-godzinne i tygodniowe: zużyty %, czas odnowienia). Gdy włączysz to w aplikacji, Agent Kingdom ustawia [`tools/skarbnik.mjs`](../tools/skarbnik.mjs) jako linię statusu w `~/.claude/settings.json` (kopia: `settings.json.agent-kingdom.bak`; dotychczasowa linia statusu dalej działa za nim). Skrypt zapisuje `~/.claude/agent-kingdom/limits.json`. Świeże tylko, gdy działa jakaś sesja Claude Code.
2. **`~/.claude.json` → `cachedUsageUtilization`.** Claude Code zapisuje tam te same liczby, ilekroć sam pobiera zużycie (`/usage`, ostrzeżenia o limicie, widok zużycia w IDE).
3. **Odczyt na żywo.** Co 15 minut Agent Kingdom pyta `api.anthropic.com/api/oauth/usage` — to samo zapytanie tylko do odczytu, które robi `/usage` — tokenem, który Claude Code już trzyma w `~/.claude/.credentials.json`. Token nigdy nie jest tu odświeżany ani zmieniany; gdy go brak albo wygasł, zapytanie jest pomijane. Po błędzie (401, 429, sieć) czeka 30 minut i respektuje `Retry-After`. **To jedyne zapytanie sieciowe, jakie robi Agent Kingdom.**

**Kto zużywa.** Każda odpowiedź asystenta w transkrypcji Claude zapisuje swoje tokeny (`message.usage`). Ważymy je przybliżoną ceną względną (wejście 1, zapis cache 1,25, odczyt cache 0,1, wyjście 5, razy rodzina modelu: Opus 5, Sonnet 3, Haiku 1) i sumujemy na sesję z ostatnich 5 godzin. Anthropic nie podaje, ile tokenów to 1% okna, więc Agent Kingdom się tego **uczy**: dwa odczyty limitu w tym samym oknie i ważone zużycie między nimi dają „procent na jednostkę”. Między odczytami tabliczka pokazuje szacunek. Udział sesji to więc szacunek, nie faktura.

### Codex

Najnowszy plik rollout w `~/.codex/sessions` niesie `rate_limits` w każdym zdarzeniu `token_count`: okno główne i dodatkowe (zużyty %, długość okna, czas odnowienia) oraz typ planu i kredyty. Nic nie trzeba ustawiać.

- Nic nie liczymy: bierzemy ostatni wpis `rate_limits` z najnowszego pliku rollout, dokładnie tak, jak OpenAI podało go Codexowi. Zostało = 100 − zużyty %.
- Okno do 6 godzin pokazujemy jako okno 5-godzinne, okno około 7 dni jako tygodniowe.
- Odczyt jest tak świeży jak ostatnia tura Codexa. Jeśli czas odnowienia już minął, okno jest pokazywane jako pełne ze znakiem „?” (prawdziwe zużycie od odnowienia nie jest znane, dopóki Codex znów nie popracuje).
- Kredyty pokazujemy, gdy plan je ma (saldo albo bez limitu).

### Antigravity

Antigravity trzyma stan zalogowanego użytkownika w swojej bazie ustawień (`~/.config/Antigravity/User/globalStorage/state.vscdb` na Linuksie; `~/Library/Application Support/Antigravity/…` na macOS; `%APPDATA%\Antigravity\…` na Windowsie), klucz `antigravityUnifiedStateSync.userStatus`. Są tam modele z pozostałym limitem i czasem odnowienia oraz nazwa planu. Tu też nic nie liczymy — to liczby, które pokazuje sam Antigravity:

- każdy model ma **pozostały ułamek** limitu (brak wartości = wyczerpany) i czas odnowienia;
- modele grupujemy w rodziny po pierwszym słowie nazwy (Gemini, Claude, GPT-OSS…); rodzina pokazuje model z **najmniejszym** zapasem;
- rodziny z tym samym zapasem i czasem odnowienia to jedna wspólna pula, więc łączymy je w jeden pasek (np. „Claude · GPT-OSS”);
- model po czasie odnowienia pokazujemy jako pełny, nawet jeśli Antigravity jeszcze nie odświeżył wartości.

Odczyt bazy wymaga Node **22.5+**. Format jest wewnętrzny i nieudokumentowany — gdy się zmieni, pasek po prostu znika zamiast pokazywać złe liczby.

### Kto zużywa — tylko Claude

Udział sesji liczymy wyłącznie z transkrypcji Claude. Codex i Antigravity podają limity w całości, bez podziału na rozmowy, więc ich sesje nie mają udziału na tabliczce.

---

## Prywatność

- Wszystko czytane jest lokalnie; serwer słucha tylko na `127.0.0.1`.
- Z komputera wychodzi tylko jedno zapytanie: opisany wyżej odczyt limitów Claude, do Anthropic, Twoim własnym tokenem. Bez tokenu nie jest wykonywane.
- Agent Kingdom nigdy nie zapisuje do plików agentów. Poza własnym folderem zmienia tylko to, co włączysz w Ustawieniach: skill `topics-tracker` w `~/.claude/skills/` i linię statusu w `~/.claude/settings.json` (oba da się usunąć z aplikacji).
