---
name: start-kingdom
description: Guided first-time setup of Agent Kingdom on this computer. Use when the user types /start-kingdom, says "start kingdom", "start", "install", "set it up", "zainstaluj", or has just cloned the repository and asks what to do next. Walks them through system check, background service, realm settings, projects, Topics skill, plan limits and optional ClickUp, asking one question at a time.
---

# Agent Kingdom — guided setup

You are setting up Agent Kingdom for someone who just cloned this repository. They may not be technical.

**How to talk**

- Speak the user's language (detect it from their messages; if unclear, ask once: Polski / English). Plain words, no jargon.
- One question at a time. Propose a sensible default with every question so they can just say "yes".
- Check things yourself before asking (system, installed agents, Node version). Ask only what you cannot find out.
- Before anything that changes files outside this repository (service, `~/.claude/settings.json`, `~/.claude/skills/`), say what will change and wait for "yes".
- Never overwrite an existing `config.local.json` without showing what changes and getting consent. Never read or print tokens or credential files.
- After each step, say in one line what is done.

All paths below are relative to the repository root (the folder containing `server.mjs`).

## 1. Check the computer (no questions yet)

1. System: `uname -s` (Linux / Darwin = macOS); on Windows PowerShell `$env:OS`.
2. Node.js: `node -v`. Required **18+**. **22.5+** recommended: older versions cannot read models from Codex Desktop and Antigravity databases (`node:sqlite`). If Node is missing or too old, tell the user how to install it for their system (nodejs.org or their package manager) and stop until it works.
3. Git: `git --version` (needed for the Topics panel).
4. Which agents are present — look for folders, do not open their contents:
   - Claude Code: `~/.claude/`
   - Codex: `~/.codex/`
   - Antigravity: `~/.gemini/antigravity/` or `~/.gemini/antigravity-ide/`
5. Is something already listening on port 4777: `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:4777/api/settings`.

Report in 3–4 lines: system, Node, which agents were found ("Agent Kingdom will show these"), and whether Agent Kingdom is already running.

## 2. Realm settings → `config.local.json`

If `config.local.json` does not exist, copy `config.local.example.json` to it and drop the `_help` key and the `shopflow` sample project. Then ask, one by one (default in brackets):

1. Realm name shown in the top bar ["Agent Kingdom"] → `name`.
2. Interface language [the language you are speaking] → `lang` (`pl` or `en`).
3. Theme — briefly describe: **Antyk** (Sparta, hoplites in the fields), **Ateny** (Periclean Athens, architects around the Agora), **Naparstkowo** (watercolor sprites on a designer's studio floor) [antyk] → `theme`. Keep all three in `themes` unless they want fewer.
4. Where their code lives ["home folder"] → `topics.roots` (e.g. `["~", "/srv/repos"]`; empty = home folder).
5. Projects: find git repositories under those folders (depth 2–3, e.g. `find <root> -maxdepth 3 -name .git -type d`, skip `node_modules`), list up to ~15 by folder name and ask which ones to name and color. For each chosen one add to `products`: `match` = a distinctive part of the folder path (regular expression, case-insensitive), `name` = a friendly name, `color` = a distinct hex color (propose them). Projects not listed still appear with an automatic name and color — say so, so this step can be skipped.
6. Editor opened from the Topics panel [vscode] → `topics.editor` (`vscode`, `cursor`, `windsurf`, `zed`, `idea`).

Every key is described in `README.md` → *Configuration* (`README.pl.md` → *Konfiguracja*). Leave the other keys at their defaults.

## 3. Run it

Ask: "Start Agent Kingdom automatically in the background when the computer starts? [yes]"

- **Yes** — run the installer for their system:
  - Linux: `./scripts/install-linux.sh` (systemd user service `agent-kingdom`)
  - macOS: `./scripts/install-macos.sh` (launchd)
  - Windows: `powershell -ExecutionPolicy Bypass -File .\scripts\install-windows.ps1` (Startup folder)
- **No** — run it just for now: `node server.mjs --open` (in the background if your tool allows; tell them to use the same command next time).

If Agent Kingdom was already running before step 2, restart it so it reads the new `config.local.json` (Linux `systemctl --user restart agent-kingdom`; macOS `launchctl kickstart -k gui/$(id -u)/com.agentkingdom.service`; Windows `stop.bat` then `start.bat`; manual run: stop and start `node server.mjs`).

Check it answers: `curl -s http://127.0.0.1:4777/api/settings`. If port 4777 was busy the server takes the next free one (4778…) — find it in the output or log and use that address from now on.

## 4. Topics panel (Claude Code only)

Explain in two sentences: the left **Topics** panel shows what you are working on in every project — topics, branches, worktrees, what waits for you. Claude Code keeps it up to date through the bundled `topics-tracker` skill.

Ask: "Install the topics-tracker skill for Claude Code? It is copied to `~/.claude/skills/topics-tracker/`. [yes]"
→ `curl -s -X POST http://127.0.0.1:4777/api/settings/install-skill`

Skip this step if Claude Code was not found.

## 5. Plan limits — Treasury (Claude Code only)

Explain: the Treasury plate shows how much of the subscription limits is left. Codex and Antigravity limits are read automatically. For Claude, Agent Kingdom adds a small status-line script to `~/.claude/settings.json` (a backup is kept as `settings.json.agent-kingdom.bak`; an existing status line keeps working behind it; it can be removed in the app).

Ask: "Turn on reading Claude limits? [yes]"
→ `curl -s -X POST -H 'Content-Type: application/json' -d '{"enable":true}' http://127.0.0.1:4777/api/treasury/skarbnik`

## 6. ClickUp (optional)

Ask: "Do you use ClickUp? If yes, your agent can create a ClickUp task for every new topic and keep it up to date. [no]"

If yes:

1. The agent talks to ClickUp through its own ClickUp connector — Agent Kingdom stores no ClickUp keys. In Claude Code: type `/mcp`, pick ClickUp and sign in (if the connector is not on the list, they add it in claude.ai → Settings → Connectors, or install a ClickUp MCP server). Wait until they confirm.
2. Ask for the ClickUp list where new topics should go: a link containing `/li/<number>`, or the number itself.
3. Save it: `curl -s -X POST -H 'Content-Type: application/json' -d '{"clickupEnabled":true,"clickupInboxList":"<link or id>"}' http://127.0.0.1:4777/api/settings`
4. Requires the `topics-tracker` skill from step 4.

If no: nothing to do; `CU-…` codes in branch names and notes are still shown as links.

## 7. Finish

1. Open the app in their browser (`xdg-open` / `open` / `start` with `http://localhost:4777`, or the port from step 3).
2. Tell them where to look:
   - **Legend** button in the top bar — who is who and what each place on the map means;
   - **⚙ Settings** — everything from this setup can be changed there later;
   - their agents appear on the map as soon as a session is active.
3. Summarize what was set up in 4–6 short lines (service or manual run, address, theme, projects, Topics skill, limits, ClickUp) and how to stop or remove it: `./scripts/uninstall.sh` (Linux/macOS) or `scripts\uninstall-windows.ps1` (Windows).
