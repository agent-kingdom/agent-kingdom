# Agent Kingdom — Your AI Agents at Work

> 🇵🇱 **Polska wersja:** [README.pl.md](README.pl.md) · **Agent Guide:** [`docs/AGENTS.md`](docs/AGENTS.md) · **Architecture:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · **Themes:** [`docs/THEMES.md`](docs/THEMES.md) · **Topics:** [`docs/TOPICS.md`](docs/TOPICS.md)

**Agent Kingdom** is a zero-dependency, local live isometric strategy map and Git/worktree topic tracker for AI coding sessions (**Claude Code**, **Codex**, **Gemini / Antigravity**).

---

## ⚡ 1-Minute Quick Start

Requires **Node.js 18+** and Git (zero `npm install` needed):

```bash
git clone https://github.com/your-org/agent-kingdom.git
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

## Key Features

- **Live Isometric Map (50×50):** Each active session is a squad leader with its own team color and build site; subagents are helpers. Agents walk between stations based on the tool they are using (`forge` for code, `archive` for reading/search, `drill` for tests, `treasury` for DB, `scribe` for docs, `painter` for UI, `harbor` for git/deploy, `boats` for web).
- **Audio & Visual Alerts:** When an agent needs your approval or decision, it kneels at the Palace / Bouleuterion / Client Armchair and rings a gong/bell.
- **3 Built-in Themes + Custom Theme Engine:**
  - **Sparta (`antyk`)** — Hoplites & peltasts on the fields of Laconia.
  - **Periclean Athens (`ateny`)** — Architects & craftsmen around the Agora and Acropolis.
  - **Thimbleton (`naparstkowo`)** — Watercolor sprites in brass thimbles on a designer's studio floor.
- **"Topics" Side Panel (`Tematy`):** Tracks all your ongoing topics (`~/.claude/stan-repo/tematy.json`), Git branches (`merged` vs `base` 0-commit vs `unpushed`), worktrees, live preview ports, ClickUp links (`CU-...`), and 1-click worktree cleanup.
- **Built-in Admin Panel (`⚙ Settings`):** Configure your realm name, language (`PL` / `EN`), active themes, project path matchers, and install the bundled Claude Code skill (`topics-tracker`) with a single click.

---

## Documentation

- [`docs/AGENTS.md`](docs/AGENTS.md) — **Agent Developer Guide**: concise technical reference on data flow, character rigs, and building custom views.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Directory map, data flow, and core rules.
- [`docs/THEMES.md`](docs/THEMES.md) — How themes work and how to create your own theme in 5 steps.
- [`docs/TOPICS.md`](docs/TOPICS.md) — How the Topics panel, Git branch states, ClickUp linking, and worktree cleanup work.
- [`public/themes/CONTRACT.md`](public/themes/CONTRACT.md) — Full technical contract for theme authors.

---

## License

[MIT](LICENSE)
