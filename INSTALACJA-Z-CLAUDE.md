# Instalacja z Claude Code

> 🇬🇧 **English version:** [`INSTALL-WITH-CLAUDE.md`](INSTALL-WITH-CLAUDE.md)

Otwórz terminal w tym folderze, uruchom `claude` i wklej:

```text
Zainstaluj mi tę aplikację jako usługę użytkownika działającą w tle na porcie 4777 (systemd --user na Linuksie / launchd na macOS / Harmonogram zadań na Windowsie), uruchom ją i otwórz http://localhost:4777 w przeglądarce.
```

Możesz też uruchomić gotowy instalator bezpośrednio w terminalu:
- **Linux / Ubuntu:** `./scripts/install-linux.sh`
- **macOS:** `./scripts/install-macos.sh`
- **Windows:** `.\scripts\install-windows.bat`

Po otwarciu `http://localhost:4777` kliknij przycisk **⚙ Ustawienia** w górnym pasku, aby:
- zmienić nazwę krainy, domyślną skórkę (`Antyk`, `Ateny`, `Naparstkowo`) i język (`PL` / `EN`),
- dodać swoje projekty i kolory,
- jednym kliknięciem zainstalować skill `topics-tracker` w `~/.claude/skills/`.
