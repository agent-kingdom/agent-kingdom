# Agent Kingdom — Your AI Agents at Work

> 🇵🇱 **Polska wersja:** [README.pl.md](README.pl.md) · **Agent Guide:** [`docs/AGENTS.md`](docs/AGENTS.md) · **Architecture:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · **Themes:** [`docs/THEMES.md`](docs/THEMES.md) · **Topics:** [`docs/TOPICS.md`](docs/TOPICS.md) · **Data sources:** [`docs/SOURCES.md`](docs/SOURCES.md)

**Agent Kingdom** is a zero-dependency, local live isometric strategy map and Git/worktree topic tracker for AI coding sessions (**Claude Code**, **Codex**, **Gemini / Antigravity**).

---

## 🧭 Guided Setup with Your Agent (recommended)

Clone the repository, open a terminal in its folder and start your agent:

- **Claude Code:** `claude`, then type **`/start-kingdom`**
- **Codex / Antigravity:** open the folder and type **`/start-kingdom`** (or just write "start kingdom")

The agent checks your system and which agents you use, asks one question at a time (realm name, language, theme, projects, background service, Topics skill, plan limits, ClickUp) and opens the map when done. Details: [`INSTALL-WITH-CLAUDE.md`](INSTALL-WITH-CLAUDE.md).

---

## ⚡ 1-Minute Quick Start

Requires **Node.js 18+** and Git (zero `npm install` needed):

```bash
git clone https://github.com/agent-kingdom/agent-kingdom.git
cd agent-kingdom
node server.mjs --open
```

Runs on `http://127.0.0.1:4777`.

---

## 🚀 One-Command Installers (Background Service)

Agent Kingdom includes production-grade installers that set up the server as a background service starting on boot:

### 🐧 Ubuntu / Debian / Linux (systemd user service)
```bash
./scripts/install-linux.sh
# or universal launcher:
./install.sh
```
- Sets up and enables `~/.config/systemd/user/agent-kingdom.service`
- Creates CLI shortcut `~/.local/bin/agent-kingdom` and desktop launcher.
- Manage with: `systemctl --user status agent-kingdom`

### 🍏 macOS (launchd service)
```bash
./scripts/install-macos.sh
# or universal launcher:
./install.sh
```
- Sets up `~/Library/LaunchAgents/com.agentkingdom.service.plist`
- Logs saved to `~/Library/Logs/AgentKingdom/`

### 🪟 Windows (Startup / PowerShell / Batch)
Run in PowerShell (or double-click `scripts\install-windows.bat`):
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-windows.ps1
```
- Sets up silent background runner in your user Startup folder (`shell:startup`).
- Also includes `start.bat` and `stop.bat` for portable double-click control.

---

## What It Reads

Agent Kingdom only reads files the agents already write on your disk. Nothing has to be installed inside the agents.

| Agent | Source | What appears on the map |
| --- | --- | --- |
| **Claude Code** (CLI, VS Code, desktop) | `~/.claude/sessions` and session transcripts | sessions, **subagents** and **workflow agents** as helpers, current tool, model and effort, task list and plan |
| **Codex** (CLI and Codex Desktop) | `~/.codex/sessions`, `session_index.jsonl`, `state_*.sqlite` | sessions, current tool, model |
| **Antigravity** (Gemini, also Claude/GPT models inside it) | `~/.gemini/antigravity*/brain`, conversation databases | conversations, current tool, model (needs Node 22.5+ for `node:sqlite`) |

Subagents and workflows are shown for Claude Code; Codex and Antigravity sessions appear as single leaders.

How statuses, models and plan limits are read, file by file — and the one network request — is in [`docs/SOURCES.md`](docs/SOURCES.md).

---

## Key Features

- **Live Isometric Map (50×50):** Each active session of Claude Code, Codex or Antigravity is a squad leader with its own team color and build site; Claude Code subagents and workflow agents are its helpers. Agents walk between stations based on the tool they are using (`forge` for code, `archive` for reading/search, `drill` for tests, `treasury` for DB, `scribe` for docs, `painter` for UI, `harbor` for git/deploy, `boats` for web).
- **Colors:** One task = one team color, worn on the agents' backs, the build-site flags and the ribbon, so two sessions in the same project are still told apart. Projects have their own colors too (`products`: path match, name, color — set in Settings, or picked automatically), shown in the Topics panel.
- **Flags and ranks:** Each session has a flag in its team color showing the main agent's model, effort level (low … max) and how many agents work on the task. The flag waves while the agent works, turns into a gong when it waits for you, and hangs with "zzz" when it dozes. Characters are dressed by model rank (poor, modest, rich, royal — the top models ride in a litter), whatever vendor runs them.
- **Audio & Visual Alerts:** When an agent needs your approval or decision, it kneels at the Palace / Bouleuterion / Client Armchair and rings a gong/bell.
- **Treasury (plan limits):** How much of your subscription limits is left — Claude (5-hour and weekly window), Codex and Antigravity — and which sessions spend the most.
- **3 Built-in Themes + Custom Theme Engine:**
  - **Sparta (`antyk`)** — Hoplites & peltasts on the fields of Laconia.
  - **Periclean Athens (`ateny`)** — Architects & craftsmen around the Agora and Acropolis.
  - **Thimbleton (`naparstkowo`)** — Watercolor sprites in brass thimbles on a designer's studio floor.
- **"Topics" Side Panel (`Tematy`):** Tracks all your ongoing topics (`~/.claude/stan-repo/tematy.json`), Git branches (`merged` vs `base` 0-commit vs `unpushed`), worktrees, live preview ports, ClickUp links (`CU-...`), and 1-click worktree cleanup.
- **Built-in Admin Panel (`⚙ Settings`):** Configure your realm name, language (`PL` / `EN`), active themes, project path matchers, and install the bundled Claude Code skill (`topics-tracker`) with a single click.

---

## Who Is Who on the Map

The **Legend** button in the top bar shows the same inside the app, with live animated figures.

**Characters.** Every agent session is a squad leader; its subagents and workflow agents (Claude Code only) are helpers. Everyone in one squad wears its color.

| | Sparta (`antyk`) | Athens (`ateny`) | Thimbleton (`naparstkowo`) |
| --- | --- | --- | --- |
| Leader (session) | hoplite | architect | designer |
| Helper (subagent, workflow agent) | peltast | craftsman | assistant |

**Places.** A figure walks to the place that matches what the agent is doing right now (recognized from the tool it uses):

| What the agent does | Sparta | Athens | Thimbleton |
| --- | --- | --- | --- |
| Writes and edits code | Smithy | Bronze Foundry | Sewing Room |
| Reads files, searches code, inspects Git history | Library | Metroon | Swatch Library |
| Runs tests, builds, scripts, Docker | Drill Ground | Palaestra | Fitting Room |
| Queries databases (carries amphorae / silver / buttons) | Treasury | Mint | Haberdashery |
| Writes documents, notes, emails | Scriptorium | Royal Stoa | Typewriter Desk |
| Creates graphics, styles and UI | Painter's Studio | Vase Workshop | Watercolor Studio |
| Commits, pushes, opens PRs, deploys (loads the ship) | Harbor | Piraeus | Parcel Dock |
| Searches the web, reads pages, uses a browser (**sails a boat**) | Boat Dock | Couriers' Dock | Paper Boat Dock |
| Thinks, plans, delegates | squad's build site | squad's build site | squad's build site |
| **Waits for your decision** (approval, question) — kneels and rings the gong | King's Palace | Bouleuterion | Client Armchair |
| Waits for your message (turn finished) | Encampment | Symposium | Nap Nook |

**Build sites.** Each squad raises a building on its own plot; the kind depends on the task type (recognized from the session's prompts):

| Task type | Sparta | Athens | Thimbleton |
| --- | --- | --- | --- |
| New feature, other | Fortress | Dipylon Gate | Cardboard House |
| Bug fix, coding, scripts and maintenance | Siege engine | Battering-ram tortoise | Loom |
| Deployment | Trireme | Trireme | Paper Ship |
| Graphics and UI | Statue | Statue of Athena | Outline Armchair |
| Content | Theater | Theater | Puppet Theater |
| Research | Temple | Ionic Temple | Globe |
| Data and reports | Stoa | Painted Stoa | Cupboard |

---

## ClickUp (Optional)

Your agent can keep ClickUp tasks in step with the topics in the panel:

- **new topic = new task** on a ClickUp list you choose (name, plus goal, project, folder/branch and next step in the description), and the link is saved on the topic as `CU-…`;
- when the plan changes (goal, scope, decision, next step), the agent updates the task description: the current state in a few points plus a short dated "Decisions" list;
- when a mockup, demo or notes file appears, the agent asks whether to attach the link to the task;
- the task status follows the topic status ("Hand over for merge" sets `ready for merge`).

How to turn it on:

1. Connect the ClickUp connector in your agent (in Claude Code: `/mcp` → ClickUp, OAuth sign-in). Agent Kingdom stores no ClickUp keys — the agent talks to ClickUp through its own connector.
2. In **⚙ Settings**, install the `topics-tracker` skill and set the "ClickUp list for new topics" (list link or ID).
3. From then on the agent creates a task for every new topic. Without the connector or the list this part is simply skipped; `CU-…` links in branches and notes are still recognized and clickable in the panel.

---

## Configuration

Everything below can be changed in **⚙ Settings**, which saves it to `config.local.json`. To edit by hand, copy the example and change what you need:

```bash
cp config.local.example.json config.local.json
```

`config.json` holds the defaults; `config.local.json` overrides them (and `topics` is merged key by key). `config.local.json` is git-ignored, so your projects and paths stay on your machine.

| Key | What it does | Example / default |
| --- | --- | --- |
| `name` | Realm name shown in the top bar | `"Agent Kingdom"` |
| `lang` | Interface language: `pl` or `en` | `"pl"` |
| `theme` | Theme shown at start | `"antyk"` |
| `themes` | Themes available in the switcher | `["antyk", "ateny", "naparstkowo"]` |
| `logo` | Your own logo as a data URL (upload it in Settings, max 400 KB); `null` = default crest | `null` |
| `products` | Your projects: `match` is a regular expression tested against the session's folder path, `name` is the label, `color` the project color. Unlisted folders get a name and color automatically | `[{ "match": "shopflow", "name": "ShopFlow", "color": "#3b82f6" }]` |
| `clickupEnabled` | Show ClickUp task links (`CU-…`) in the Topics panel | `true` |
| `clickupInboxListId` | ClickUp list (ID or link) where new topics go | `""` |
| `topics.wipLimit` | How many topics can be "in progress" before the panel warns you | `3` |
| `topics.defaultReviewer` | Who a topic waits on when you hand it over without a name | `"reviewer"` |
| `topics.registryFile` | Topics registry file | `"~/.claude/stan-repo/tematy.json"` |
| `topics.roots` | Folders where repositories may be scanned; empty = your home folder | `["~", "/srv/repos"]` |
| `topics.repos` | Extra repositories to always show, besides those found from sessions and topics | `["~/code/my-app"]` |
| `topics.myAuthors` | Your other git names or e-mails (old commits), so your branches are recognized as yours | `["old@example.com"]` |
| `topics.worktreeCleanupCmd` | Command run before `git worktree remove`; `{path}` is replaced by the worktree path (appended if missing) | `""` |
| `topics.branchPrefix` | Branch prefix hidden in the panel (full name in the tooltip) | `"team/"` |
| `topics.editor` | Editor opened from the panel: `vscode`, `cursor`, `windsurf`, `zed`, `idea` | `"vscode"` |
| `topics.portCheck` | How preview ports are checked: `proc` (Linux, no connection), `connect`, empty = automatic | `""` |
| `topics.sectionOrder` | Order of sections in the Topics panel | `["w-pracy", "czeka-na-ciebie", "czeka-na-kogos", "odlozony", "zakonczony"]` |
| `topics.showHere` | Top "Where you stand" strip | `true` |
| `topics.showWarnings` | Warnings section (uncommitted changes, branches without a topic, git errors) | `true` |
| `topics.showReposTree` | Bottom "Repositories & folders" tree | `true` |

Only in `config.json` (or on the command line): `port` (default `4777`, also `--port=` or `PORT`) and `pollMs` (how often agents are read, default `1000`).

---

## Documentation

- [`docs/AGENTS.md`](docs/AGENTS.md) — **Agent Developer Guide**: concise technical reference on data flow, character rigs, and building custom views.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Directory map, data flow, and core rules.
- [`docs/THEMES.md`](docs/THEMES.md) — How themes work and how to create your own theme in 5 steps.
- [`docs/SOURCES.md`](docs/SOURCES.md) — Where agent status, models and plan limits come from, per agent, and what stays private.
- [`docs/TOPICS.md`](docs/TOPICS.md) — How the Topics panel, Git branch states, ClickUp linking, and worktree cleanup work.
- [`public/themes/CONTRACT.md`](public/themes/CONTRACT.md) — Full technical contract for theme authors.
- [`INSTALL-WITH-CLAUDE.md`](INSTALL-WITH-CLAUDE.md) — Guided installation with an AI agent (`/start-kingdom`).

---

## License

The code is released under the [MIT](LICENSE) license. The bundled fonts (Cinzel, EB Garamond, Inter) are under the SIL Open Font License 1.1 — see [`public/fonts/`](public/fonts/README.md).

**KIS brand.** The KIS name and logo shown in the Thimbleton (`naparstkowo`) theme (the rug, the framed sign and the "KISer lamp") are trademarks of their owner and are **not** licensed under MIT. You may use and share Agent Kingdom with them as they are, but you may not use the KIS name or logo for your own products, forks or services. If you publish a modified version, replace them with your own mark.
