# Przewodnik dla Agentów — Szybka Ściąga i Tworzenie Własnych Widoków

> 🇬🇧 **English version:** [`AGENTS.md`](AGENTS.md) · **Architektura:** [`ARCHITECTURE.pl.md`](ARCHITECTURE.pl.md) · **Skórki:** [`THEMES.pl.md`](THEMES.pl.md) · **Tematy:** [`TOPICS.pl.md`](TOPICS.pl.md)

Ten dokument to zwięzłe, rzeczowe podsumowanie techniczne dla agentów AI (Claude Code, OpenAI Codex, Antigravity/Gemini) oraz programistów, którzy pobierają kod z repozytorium i chcą zrozumieć, jak działa system lub stworzyć własne widoki/skórki.

---

## 1. Szybki Start

- **Wymagania:** Node.js 18+ oraz Git.
- **Zależności:** **Zero zewnętrznych pakietów npm.** Nie uruchamiaj `npm install` (aplikacja opiera się wyłącznie na bibliotece standardowej Node.js: `node:http`, `node:fs`, `node:child_process`, `node:sqlite`).
- **Uruchomienie serwera:**
  ```bash
  node server.mjs --open
  ```
  Aplikacja startuje pod adresem `http://127.0.0.1:4777`.

---

## 2. Jak to działa i skąd pochodzą dane

```
┌────────────────────────────────────────────────────────┐
│ ŹRÓDŁA DANYCH (Wyłącznie dysk lokalny)                 │
│ • Claude Code:    ~/.claude/sessions/*.json + .jsonl   │
│ • OpenAI Codex:   ~/.codex/sessions/*.jsonl            │
│ • Antigravity:    .gemini/antigravity/.../transcript   │
│ • Rejestr celów:  ~/.claude/stan-repo/tematy.json      │
│ • Lokalny Git:    git worktree list, status, branch    │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│ BACKEND (Czysty Node.js)                               │
│ • lib/collector.mjs: czyta transkrypcje, wykrywa model │
│ • lib/classify.mjs:  mapuje narzędzia -> 10 stacji     │
│ • lib/topics.mjs:    łączy stan gita + porty localhost │
│ • lib/plans.mjs:     parsuje plan.md i zadania Todo    │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼ Strumień SSE i API REST
┌────────────────────────────────────────────────────────┐
│ FRONTEND (public/core/ + public/themes/)               │
│ • Siatka izometryczna 50x50, rigi postaci skórek       │
│ • Ruch postaci na żywo, panel tematów, ustawienia      │
└────────────────────────────────────────────────────────┘
```

### 3 Główne Pętle Danych:
1. **Pętla Agentów na żywo (co 1 s przez SSE `/api/stream`):**
   - `Collector` (`lib/collector.mjs`) skanuje lokalne sesje agentów.
   - `lib/classify.mjs` analizuje wywołania narzędzi (np. `Bash` wykonujący testy → `drill`, `FileEdit` → `forge`, czytanie kodu `Read/Grep` → `archive`, przeglądarka → `boats`).
   - Wysyła tablicę JSON z agentami: `id`, `name`, `model`, `vendor`, `station`, `status`, `task`.
2. **Pętla Tematów i Gita (co 15–20 s przez `/api/topics`):**
   - Odczytuje rejestr `~/.claude/stan-repo/tematy.json`.
   - Łączy dane z fizycznym `git worktree list` i `git status --porcelain` (100% offline, zero zapytań sieciowych `fetch`/`push`).
   - Sprawdza lokalne porty TCP (np. 3000, 5173, 8080), wykrywając uruchomione serwery deweloperskie.
3. **Pętla Aktywnych Planów (przez `/api/plan`):**
   - Odczytuje pliki `plan.md` lub listy zadań `TodoWrite` w aktywnych katalogach roboczych.

---

## 3. Jak wyglądają postaci i system animacji

Postacie **nie są animacjami GIF ani arkuszami klatek PNG**: każda skórka rysuje je w kodzie i animuje przez CSS oraz zegar silnika. Antyk i Naparstkowo rysują postacie wektorowe (SVG); Ateny składają lalkę ze stawami z malowanych części rastrowych (`.webp`), ustawianą przez kości i IK (`public/themes/ateny/rig/`). Tło pokoju w Naparstkowie też składa się z obrazów. Szczegóły szkieletów, klipów i póz: [`RIG.md`](RIG.md).

- **Hierarchia postaci:**
  - **Bohater (`hero`):** Główny agent prowadzący dany cel/gałąź.
  - **Rzemieślnik / Pomocnik (`helper`):** Równoległy subagent, zadanie w tle lub asystent.
- **Atrybuty wizualne:**
  - **Kolor tuniki/zbroi (`THEME.team`):** Przypisywany do zadania/sesji — od razu widać, którzy agenci pracują nad tym samym projektem.
  - **Tarcza rangi modelu:** Wizualny medalion z nazwą modelu LLM (Opus, Sonnet, Haiku, GPT-4o, Gemini Pro/Flash).
  - **Trzymane narzędzie (`Art.TOOLS`):** Młot, zwój, kilof, miecz, luneta lub kompas w zależności od aktualnego wywołania narzędzia.
- **10 Stałych Stacji Roboczych (wokół centralnej agory):**
  1. `palace` (pałac) — Decyzje architektoniczne, myślenie, planowanie.
  2. `forge` (kuźnia) — Pisanie i edycja kodu.
  3. `archive` (archiwum) — Czytanie plików, przeszukiwanie bazy kodu, grep.
  4. `drill` (plac ćwiczeń) — Uruchamianie testów, buildów, linterów.
  5. `harbor` (przystań) — Gałęzie gita, commity, przekazywanie do scalenia.
  6. `boats` (łodzie) — Przeglądarka www, wyszukiwanie w sieci, zapytania HTTP.
  7. `scribe` (skryba) — Dokumentacja, pliki markdown, podsumowania.
  8. `treasury` (skarbiec) — Bazy danych, SQL, stan aplikacji.
  9. `painter` (pracownia malarza) — Interfejs użytkownika, CSS, stylistyka.
  10. `camp` (obóz) — Bezczynność, odpoczynek, oczekiwanie na prompt użytkownika.

---

## 4. Jak stworzyć własny widok / skórkę / mapę

Nie musisz modyfikować silnika mapy. Nowe skórki dziedziczą z `base: 'antyk'` i nadpisują tylko wybrane elementy.

### Krok 1: Utwórz folder skórki
```bash
mkdir -p public/themes/cyberpunk
```

### Krok 2: Zarejestruj skórkę w `public/themes/catalog.js`
Dodaj wpis do `public/themes/catalog.js`:
```js
KISThemes.register('cyberpunk', {
  label: 'Cyberpunk',
  labelEn: 'Cyberpunk',
  short: 'Cyber',
  base: 'antyk', // dziedziczy brakujące grafiki, dźwięki i budowle z Antyku
  files: {
    css: ['themes/cyberpunk/theme.css'],
    theme: ['themes/cyberpunk/theme.js'],
  },
});
```

### Krok 3: Dodaj słownictwo i styl
Utwórz plik `public/themes/cyberpunk/theme.js`:
```js
KISThemes.register('cyberpunk', {
  words: {
    hero: ['netrunner', 'netrunnerzy', 'netrunnerów', 'netrunnerów'],
    helper: ['bot', 'boty', 'botów', 'botów'],
    page: { title: 'Cyber City', tagline: 'Operacje AI w sieci' },
    places: { forge: ['Terminal', 'kompilacja kodu'], palace: ['Mainframe', 'architektura'] },
  },
  wordsEn: {
    hero: ['netrunner', 'netrunners', 'netrunners', 'netrunners'],
    helper: ['bot', 'bots', 'bots', 'bots'],
    page: { title: 'Cyber City', tagline: 'AI network operations' },
    places: { forge: ['Terminal', 'code compilation'], palace: ['Mainframe', 'architecture'] },
  },
});
```

Utwórz plik `public/themes/cyberpunk/theme.css`:
```css
html[data-theme="cyberpunk"] {
  --crimson: #00ffcc;
  --gold: #ff007f;
}
```

### Krok 4: Podgląd na żywo (bez restartu serwera!)
- **Pełna mapa w trybie Pokazu:** `http://localhost:4777/?theme=cyberpunk&demo`
- **Galeria stacji roboczych:** `http://localhost:4777/dev/gallery.html?theme=cyberpunk`
- **Pozy i rigi postaci:** `http://localhost:4777/dev/poses.html?theme=cyberpunk`
- **Place budowy:** `http://localhost:4777/dev/structures.html?theme=cyberpunk`

---

## 5. Rozszerzalny Rejestr Edytorów Kodu (`public/core/editors.js`)

Możesz zarejestrować dowolne IDE lub edytor kodu jedną linijką:

```js
window.KISEditors.register('sublime', {
  name: 'Sublime Text',
  icon: '⚡',
  urlScheme: (dir) => `subl://open?url=file://${encodeURI(dir)}`,
});
```
Wbudowane edytory: `vscode`, `cursor`, `windsurf`, `zed`, `idea`. Użytkownik wybiera swój domyślny edytor w **⚙ Ustawienia**.

---

## 6. Sprzątanie Worktree i Usuwanie Tematów

- **Bezpieczne vs Wymuszone usunięcie:** Akcja `POST /api/topics/action` z `action: 'close-worktree'` domyślnie blokuje usunięcie worktree z niezatwierdzonymi zmianami, ale wspiera parametr `force: true`, który wykonuje `git worktree remove --force`, po czym `git worktree prune`.
- **Trwałe usuwanie tematów:** Akcja `action: 'delete-topic'` trwale usuwa temat z `tematy.json` (z opcjonalnym usunięciem worktree: `deleteWorktree: true`).

---

## 7. Złote Zasady dla Agentów w tym Kodzie

1. **Zero Zewnętrznych Zależności:** Nigdy nie dodawaj bibliotek do `package.json`. Tylko standardowy Node.js.
2. **Tylko Localhost i Git Read-Only:** Serwer nasłuchuje wyłącznie na `127.0.0.1`. Zakaz zdalnych operacji gita (`git fetch`, `git push`).
3. **Dokumentacja Dwujęzyczna:** Każdy dokument musi istnieć w wersji angielskiej (`*.md`) i polskiej (`*.pl.md`).
4. **Kod po Angielsku:** Wszystkie zmienne, funkcje i komentarze w kodzie piszemy wyłącznie po angielsku.
5. **Separacja Silnika od Skórek:** Żadnych nazw skórek wpisanych na sztywno w `public/core/`. Wszystko przez `THEME = KISThemes.resolve()`.

