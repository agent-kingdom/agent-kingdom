# Guided Installation with an AI Agent

> 🇵🇱 **Wersja polska:** [`INSTALACJA-Z-CLAUDE.md`](INSTALACJA-Z-CLAUDE.md)

The easiest way: let your agent set it up with you. Open a terminal in this folder and start your agent:

- **Claude Code:** run `claude` and type **`/start-kingdom`**
- **Codex / Antigravity / other agents:** open this folder and type **`/start-kingdom`** — or just write "start kingdom". Both read the skill from `.agents/skills/` and the [`AGENTS.md`](AGENTS.md) file, which point to the same steps.

The agent talks in your language and asks one question at a time:

1. checks your system, Node.js, Git and which agents you use (Claude Code, Codex, Antigravity),
2. sets the realm name, language, theme, where your code lives and your projects with their colors,
3. installs Agent Kingdom as a background service (Linux / macOS / Windows) or just runs it once,
4. installs the Topics skill for Claude Code and turns on reading your plan limits — each only after you say yes,
5. optionally connects ClickUp, so a task is created for every new topic,
6. opens `http://localhost:4777` and shows you where the Legend and Settings are.

The steps are in [`.agents/skills/start-kingdom/SKILL.md`](.agents/skills/start-kingdom/SKILL.md) if you want to read them first.

## Without an agent

- **Linux:** `./scripts/install-linux.sh`
- **macOS:** `./scripts/install-macos.sh`
- **Windows:** `.\scripts\install-windows.bat`

Then open `http://localhost:4777` and click **⚙ Settings** in the top bar to set the realm name, theme, language, projects, the `topics-tracker` skill and ClickUp. All keys: [README → Configuration](README.md#configuration).
