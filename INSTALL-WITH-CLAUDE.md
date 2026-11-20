# Installation with Claude Code

> 🇵🇱 **Wersja polska:** [`INSTALACJA-Z-CLAUDE.md`](INSTALACJA-Z-CLAUDE.md)

Open a terminal in this directory, run `claude` and paste:

```text
Install this application for me as a user background service on port 4777 (systemd --user on Linux / launchd on macOS / Startup task on Windows), start it, and open http://localhost:4777 in my browser.
```

Or run the bundled installer directly:
- **Linux:** `./scripts/install-linux.sh`
- **macOS:** `./scripts/install-macos.sh`
- **Windows:** `.\scripts\install-windows.bat`

After opening `http://localhost:4777`, click the **⚙ Settings** button in the top bar to:
- Change realm title, default theme (`Antyk`, `Ateny`, `Naparstkowo`), and language (`PL` / `EN`).
- Add your own projects and colors.
- 1-click install the `topics-tracker` skill to `~/.claude/skills/`.

