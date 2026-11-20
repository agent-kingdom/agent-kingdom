# Architektura — co gdzie jest i jak działa (w skrócie)

> 🇬🇧 **English version:** [`ARCHITECTURE.md`](ARCHITECTURE.md) · **Tworzenie skórek:** [`THEMES.pl.md`](THEMES.pl.md) · **Panel Tematy:** [`TOPICS.pl.md`](TOPICS.pl.md)

Zero zewnętrznych zależności (`node_modules`). Czysty Node.js (18+) po stronie serwera i czysty JS + SVG/Canvas w przeglądarce.

## 1. Mapa katalogów

- [`server.mjs`](../server.mjs) — lokalny serwer HTTP (`127.0.0.1:4777`), strumień SSE (`/api/stream`), API planów (`/api/plan`), tematów (`/api/topics`) i ustawień (`/api/settings`).
- [`bin/cli.mjs`](../bin/cli.mjs) — punkt wejścia CLI (`npx agent-kingdom [--open] [--port=4777]`).
- [`config.json`](../config.json) / `config.local.json` — konfiguracja domyślna i lokalna (zapisywana przez panel **⚙ Ustawienia** w UI).
- `lib/` — logika backendu:
  - [`lib/collector.mjs`](../lib/collector.mjs) — czyta żywe sesje Claude Code z `~/.claude/sessions` i ich transkrypcje `.jsonl`; Codex (`~/.codex`) i Antigravity (`~/.gemini/antigravity*/brain`) dochodzą z [`lib/sources/`](../lib/sources/).
  - [`lib/classify.mjs`](../lib/classify.mjs) — klasyfikuje używane narzędzia na strefy pracy (`forge`, `archive`, `drill`, `treasury`, `scribe`, `painter`, `harbor`, `boats`).
  - [`lib/plans.mjs`](../lib/plans.mjs) — parsuje pliki `plan.md`, etapy i listy zadań `TodoWrite`.
  - [`lib/topics.mjs`](../lib/topics.mjs) — łączy rejestr `~/.claude/stan-repo/tematy.json` ze stanem Gita na dysku (bez połączeń sieciowych) i sprawdza porty podglądów.
- `public/core/` — wspólny silnik frontendu (niezależny od wybranej skórki):
  - [`public/core/themes.js`](../public/core/themes.js) + [`public/core/boot.js`](../public/core/boot.js) — rejestr i ładowarka skórek.
  - [`public/core/i18n.js`](../public/core/i18n.js) — słownik i przełącznik języków (`PL` / `EN`).
  - [`public/core/app.js`](../public/core/app.js) — silnik mapy izometrycznej 50×50, ruch postaci (A*), wypiek bitmap, panel **Budowy** i **Kronika**.
  - [`public/core/topics.js`](../public/core/topics.js) — lewy panel **Tematy** z wyszukiwarką, podświetlaniem fraz i akcjami.
  - [`public/core/settings.js`](../public/core/settings.js) — panel administracyjny **⚙ Ustawienia**.
  - [`public/core/legend.js`](../public/core/legend.js) — rozwijana **Legenda** modeli i czynności.
  - [`public/core/demo.js`](../public/core/demo.js), [`demo-plans.js`](../public/core/demo-plans.js), [`demo-topics.js`](../public/core/demo-topics.js) — dane trybu **Pokaz (Demo)**.
- `public/themes/` — skórki mapy (`antyk`, `ateny`, `naparstkowo`) oraz [`catalog.js`](../public/themes/catalog.js).
- [`skills/topics-tracker/SKILL.md`](../skills/topics-tracker/SKILL.md) — skill dla Claude Code automatycznie prowadzący `tematy.json`.

## 2. Przepływ danych (3 pętle)

1. **Mapa na żywo (co 1 s):** `Collector` sprawdza sesje w `~/.claude` → klasyfikuje ostatnią akcję agenta → wysyła migawkę przez `/api/stream` (SSE) → `core/app.js` przesuwa postacie na odpowiednie stanowisko.
2. **Panel Tematy (co 15–20 s):** `lib/topics.mjs` czyta `~/.claude/stan-repo/tematy.json` + odpytuje lokalnego Gita (`git worktree list`, `for-each-ref`, `status`) + sprawdza otwarte porty TCP → `core/topics.js` rysuje karty tematów.
3. **Panel Ustawień (`⚙`):** odczytuje i zapisuje `config.local.json` przez `/api/settings` oraz instaluje skill do `~/.claude/skills/topics-tracker/SKILL.md`.

## 3. Żelazne reguły projektu

- **Dokumentacja dwujęzyczna:** Każdy dokument w repozytorium posiada wersję polską (`*.pl.md`) oraz angielską (`*.md`). Wszelkie zmiany są nanoszone w obu wersjach.
- **Nazwy po angielsku:** Zmienne, funkcje, pliki i pola API mają nazwy angielskie. Komentarze są częściowo po angielsku, a częściowo po polsku; silnik mapy, skórki i narzędzia są opisane głównie po polsku.
- **Tylko localhost i tylko odczyt Gita:** serwer nasłuchuje wyłącznie na `127.0.0.1`, odrzuca obce nagłówki `Host`, a komendy Gita nigdy nie wykonują `git fetch` ani `git push`.
- **Rozdział silnika od skórek:** `public/core/*` nie zna nazw ani rysunków konkretnej skórki — wszystko czyta z `THEME = KISThemes.resolve()`.
- **Jedno zadanie = jeden kolor:** każda sesja (budowa) dostaje unikalny kolor z palety `THEME.team`, noszony przez głównego agenta i jego subagentów.

