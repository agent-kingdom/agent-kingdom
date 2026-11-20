# Architecture — Components & How It Works (Summary)

> 🇵🇱 **Wersja polska:** [`ARCHITECTURE.pl.md`](ARCHITECTURE.pl.md) · **Theme creation:** [`THEMES.md`](THEMES.md) · **Topics panel:** [`TOPICS.md`](TOPICS.md)

Zero external dependencies (`node_modules`). Pure Node.js (18+) on the server side and pure JS + SVG/Canvas in the browser.

## 1. Directory Structure

- [`server.mjs`](../server.mjs) — Local HTTP server (`127.0.0.1:4777`), SSE stream (`/api/stream`), plans API (`/api/plan`), topics API (`/api/topics`), and settings API (`/api/settings`).
- [`bin/cli.mjs`](../bin/cli.mjs) — CLI entry point (`npx agent-kingdom [--open] [--port=4777]`).
- [`config.json`](../config.json) / `config.local.json` — Default and local configuration (saved via the **⚙ Settings** UI panel).
- `lib/` — Backend logic:
  - [`lib/collector.mjs`](../lib/collector.mjs) — Reads live Claude Code sessions from `~/.claude/sessions` and their `.jsonl` transcripts; Codex (`~/.codex`) and Antigravity (`~/.gemini/antigravity*/brain`) come from [`lib/sources/`](../lib/sources/).
  - [`lib/classify.mjs`](../lib/classify.mjs) — Classifies agent tool calls into work stations (`forge`, `archive`, `drill`, `treasury`, `scribe`, `painter`, `harbor`, `boats`).
  - [`lib/plans.mjs`](../lib/plans.mjs) — Parses `plan.md` files, milestones, and `TodoWrite` task lists.
  - [`lib/topics.mjs`](../lib/topics.mjs) — Connects `~/.claude/stan-repo/tematy.json` registry with physical Git status on disk (without network queries) and checks preview ports.
- `public/core/` — Shared frontend engine (theme-agnostic):
  - [`public/core/themes.js`](../public/core/themes.js) + [`public/core/boot.js`](../public/core/boot.js) — Theme registry and dynamic loader.
  - [`public/core/i18n.js`](../public/core/i18n.js) — Dictionary and language switcher (`PL` / `EN`).
  - [`public/core/app.js`](../public/core/app.js) — 50×50 isometric map engine, A* character pathfinding, bitmap baking, **Builds** panel, and **Chronicle**.
  - [`public/core/topics.js`](../public/core/topics.js) — Left **Topics** panel with search, phrase highlighting, and topic actions.
  - [`public/core/settings.js`](../public/core/settings.js) — Admin panel (**⚙ Settings**).
  - [`public/core/legend.js`](../public/core/legend.js) — Expandable **Legend** of models and actions.
  - [`public/core/demo.js`](../public/core/demo.js), [`demo-plans.js`](../public/core/demo-plans.js), [`demo-topics.js`](../public/core/demo-topics.js) — Demo mode mock data.
- `public/themes/` — Map skins (`antyk`, `ateny`, `naparstkowo`) and [`catalog.js`](../public/themes/catalog.js).
- [`skills/topics-tracker/SKILL.md`](../skills/topics-tracker/SKILL.md) — Claude Code skill that automatically maintains `tematy.json`.

## 2. Data Flow (3 Main Loops)

1. **Live Map (every 1 s):** `Collector` inspects sessions in `~/.claude` → classifies the agent's latest tool action → emits a snapshot over SSE (`/api/stream`) → `core/app.js` moves characters to the corresponding station.
2. **Topics Panel (every 15–20 s):** `lib/topics.mjs` reads `~/.claude/stan-repo/tematy.json` + queries local Git (`git worktree list`, `for-each-ref`, `status`) + checks open TCP ports → `core/topics.js` renders the topic cards.
3. **Settings Panel (`⚙`):** Reads and writes `config.local.json` via `/api/settings` and installs the Claude Code skill to `~/.claude/skills/topics-tracker/SKILL.md`.

## 3. Core Project Rules

- **Bilingual Documentation:** All documentation files must exist in both Polish (`*.pl.md`) and English (`*.md`). Every change in one language must be reflected in the other.
- **Names in English:** Variables, functions, files and API fields are named in English. Comments are partly in English and partly in Polish; the map engine, themes and tools are commented mostly in Polish.
- **Localhost only & Read-only Git:** The server listens strictly on `127.0.0.1`, validates `Host` headers, and Git inspection commands never invoke `git fetch` or `git push`.
- **Engine / Theme Decoupling:** `public/core/*` has zero hardcoded references to specific theme names or artwork; all theme assets and vocabulary are resolved dynamically via `THEME = KISThemes.resolve()`.
- **One Task = One Color:** Each session (building site) is assigned a unique color from `THEME.team`, worn by the leader and their helpers.

