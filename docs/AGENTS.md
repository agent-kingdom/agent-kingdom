# Agent Developer Guide — Quick Reference & Custom Views

> 🇵🇱 **Wersja polska:** [`AGENTS.pl.md`](AGENTS.pl.md) · **Architecture:** [`ARCHITECTURE.md`](ARCHITECTURE.md) · **Themes:** [`THEMES.md`](THEMES.md) · **Topics:** [`TOPICS.md`](TOPICS.md)

This document is a concise, factual technical reference for AI agents (Claude Code, OpenAI Codex, Antigravity/Gemini) and developers who clone the repository and want to understand how it works or build custom views.

---

## 1. Quick Start

- **Prerequisites:** Node.js 18+ and Git.
- **Dependencies:** **Zero external npm packages.** Do not run `npm install` (pure Node standard libraries: `node:http`, `node:fs`, `node:child_process`, `node:sqlite`).
- **Start server:**
  ```bash
  node server.mjs --open
  ```
  Runs on `http://127.0.0.1:4777`.

---

## 2. How It Works & Where the Data Comes From

```
┌────────────────────────────────────────────────────────┐
│ DATA SOURCES (Local Disk Only)                         │
│ • Claude Code:    ~/.claude/sessions/*.json + .jsonl   │
│ • OpenAI Codex:   ~/.codex/sessions/*.jsonl            │
│ • Antigravity:    .gemini/antigravity/.../transcript   │
│ • Topics registry: ~/.claude/stan-repo/tematy.json     │
│ • Local Git:       git worktree list, status, branch   │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│ BACKEND ENGINE (Pure Node.js)                          │
│ • lib/collector.mjs: reads transcripts, detects model  │
│ • lib/classify.mjs:  maps tool calls -> 10 stations    │
│ • lib/topics.mjs:    merges git state + localhost ports│
│ • lib/plans.mjs:     parses plan.md & TodoWrite tasks  │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼ SSE Stream & REST API
┌────────────────────────────────────────────────────────┐
│ FRONTEND ENGINE (public/core/ + public/themes/)        │
│ • 50x50 isometric grid, character rigs per theme       │
│ • Live agent movement, topics panel, settings          │
└────────────────────────────────────────────────────────┘
```

### The 3 Main Data Loops:
1. **Live Agents Loop (every 1s via SSE `/api/stream`):**
   - `Collector` (`lib/collector.mjs`) scans local agent session logs.
   - `lib/classify.mjs` parses tool calls (e.g. `Bash` running `npm test` → `drill`, `FileEdit` → `forge`, `Read/Grep` → `archive`, web search → `boats`).
   - Streams JSON array of agents with: `id`, `name`, `model`, `vendor`, `station`, `status`, `task`.
2. **Topics & Git Loop (every 15–20s via `/api/topics`):**
   - Reads `~/.claude/stan-repo/tematy.json`.
   - Cross-checks with physical `git worktree list` and `git status --porcelain` (100% offline, zero `git fetch`/`push`).
   - Tests local TCP ports (e.g. 3000, 5173, 8080) to detect running preview servers.
3. **Active Plans Loop (via `/api/plan`):**
   - Reads `plan.md` or `TodoWrite` milestones in active workspaces.

---

## 3. How Characters Look & Animation Rigs

Characters are **not GIF/PNG spritesheets**: each theme draws them in code and animates them with CSS and the engine's clock. Antyk and Naparstkowo draw vector SVG figures; Ateny assembles a jointed puppet from painted raster parts (`.webp`) posed by bones and IK (`public/themes/ateny/rig/`). Naparstkowo's room background is also made of images. Details of rigs, clips and poses: [`RIG.md`](RIG.md).

- **Hierarchy:**
  - **Hero (`hero`):** Main agent leading a topic/branch.
  - **Helper (`helper`):** Parallel subagent, background task, or apprentice.
- **Attributes:**
  - **Tunic / Armor Color (`THEME.team`):** Assigned per task/session so you can see which agents belong to the same work stream.
  - **Model Rank Badge:** Visual badge displaying LLM model tier (Opus, Sonnet, Haiku, GPT-4o, Gemini Pro/Flash).
  - **Tool Props (`Art.TOOLS`):** Hammer, scroll, pickaxe, sword, spyglass, compass matching the active tool.
- **The 10 Fixed Workstations (Surrounding the central Agora):**
  1. `palace` — High-level architecture, decisions, planning.
  2. `forge` — Writing and editing code files.
  3. `archive` — Reading files, searching codebase, grep.
  4. `drill` — Running tests, builds, linting.
  5. `harbor` — Git branches, commits, PR handovers.
  6. `boats` — Web search, external HTTP requests, documentation lookup.
  7. `scribe` — Documentation, markdown files, summary writing.
  8. `treasury` — Databases, SQL, state management.
  9. `painter` — Frontend UI, CSS, graphics.
  10. `camp` — Idle, resting, waiting for user prompt.

---

## 4. How to Create Custom Views / Skins / Themes

You do not need to rewrite the map engine. Themes inherit from `base: 'antyk'` and override only what you need.

### Step 1: Create your theme folder
```bash
mkdir -p public/themes/cyberpunk
```

### Step 2: Register in `public/themes/catalog.js`
Add an entry to `public/themes/catalog.js`:
```js
KISThemes.register('cyberpunk', {
  label: 'Cyberpunk',
  labelEn: 'Cyberpunk',
  short: 'Cyber',
  base: 'antyk', // inherits all missing art, sounds, and structures
  files: {
    css: ['themes/cyberpunk/theme.css'],
    theme: ['themes/cyberpunk/theme.js'],
  },
});
```

### Step 3: Add vocabulary & styling
Create `public/themes/cyberpunk/theme.js`:
```js
KISThemes.register('cyberpunk', {
  words: {
    hero: ['netrunner', 'netrunnerzy', 'netrunnerów', 'netrunnerów'],
    helper: ['bot', 'boty', 'botów', 'botów'],
    page: { title: 'Cyber City', tagline: 'AI operacje w sieci' },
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

Create `public/themes/cyberpunk/theme.css`:
```css
html[data-theme="cyberpunk"] {
  --crimson: #00ffcc;
  --gold: #ff007f;
}
```

### Step 4: Preview Live (No server restart required!)
- **Full Map in Demo Mode:** `http://localhost:4777/?theme=cyberpunk&demo`
- **Workstations Gallery:** `http://localhost:4777/dev/gallery.html?theme=cyberpunk`
- **Character Poses & Rigs:** `http://localhost:4777/dev/poses.html?theme=cyberpunk`
- **Construction Sites:** `http://localhost:4777/dev/structures.html?theme=cyberpunk`

---

## 5. Extensible Code Editor Registry (`public/core/editors.js`)

You can register any IDE or code editor with a single line:

```js
window.KISEditors.register('sublime', {
  name: 'Sublime Text',
  icon: '⚡',
  urlScheme: (dir) => `subl://open?url=file://${encodeURI(dir)}`,
});
```
Built-in editors: `vscode`, `cursor`, `windsurf`, `zed`, `idea`. The user chooses their active editor in **⚙ Settings**.

---

## 6. Worktree Cleanup & Topic Deletion

- **Safe vs Force Removal:** `POST /api/topics/action` with `action: 'close-worktree'` safely rejects dirty worktrees by default, but supports `force: true` to invoke `git worktree remove --force` followed by `git worktree prune`.
- **Permanent Topic Deletion:** `action: 'delete-topic'` permanently deletes a topic from `tematy.json`, optionally deleting its worktree (`deleteWorktree: true`).

---

## 7. Golden Rules for Autonomous Agents

1. **Zero External Dependencies:** Never add runtime dependencies to `package.json`. Standard Node.js only.
2. **Localhost & Read-Only Git:** The server must strictly bind to `127.0.0.1`. Never execute remote Git operations (`git fetch`, `git push`).
3. **Bilingual Documentation:** All documentation files must exist in both Polish (`*.pl.md`) and English (`*.md`). Keep both synchronized.
4. **English Codebase:** All code, variable names, functions, and comments must be in English.
5. **Decoupled Architecture:** Do not hardcode theme names into `public/core/`. Always resolve via `THEME = KISThemes.resolve()`.

