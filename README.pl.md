# Agent Kingdom — Twoi agenci przy pracy

> 🇬🇧 **English version:** [README.md](README.md) · **Przewodnik dla agentów:** [`docs/AGENTS.pl.md`](docs/AGENTS.pl.md) · **Architektura:** [`docs/ARCHITECTURE.pl.md`](docs/ARCHITECTURE.pl.md) · **Skórki:** [`docs/THEMES.pl.md`](docs/THEMES.pl.md) · **Tematy:** [`docs/TOPICS.pl.md`](docs/TOPICS.pl.md)

Lokalna, izometryczna mapa na żywo oraz panel zarządzania tematami, gałęziami Git i worktree dla sesji **Claude Code**, **Codex**, **Gemini / Antigravity**. Zero zewnętrznych zależności (`node_modules`), działa w 100% lokalnie na Twoim komputerze.

---

## ⚡ Szybki start (1 minuta)

Wymagany **Node.js 18+** oraz Git (bez `npm install`):

```bash
git clone https://github.com/twoje-konto/agent-kingdom.git
cd agent-kingdom
node server.mjs --open
```

Działa pod adresem `http://127.0.0.1:4777`.

---

## 🚀 Instalatory 1-komendowe (Działanie jako usługa w tle)

Agent Kingdom posiada gotowe, stabilne instalatory konfigurujące aplikację jako usługę użytkownika uruchamianą przy starcie systemu:

### 🐧 Ubuntu / Debian / Linux (usługa systemd --user)
```bash
./scripts/install-linux.sh
# lub uniwersalny skrypt:
./install.sh
```
- Konfiguruje usługę `~/.config/systemd/user/agent-kingdom.service`.
- Tworzy skrót CLI `~/.local/bin/agent-kingdom` oraz aktywator menu programów.
- Zarządzanie: `systemctl --user status agent-kingdom`

### 🍏 macOS (usługa launchd)
```bash
./scripts/install-macos.sh
# lub uniwersalny skrypt:
./install.sh
```
- Tworzy `~/Library/LaunchAgents/com.agentkingdom.service.plist`.
- Logi zapisywane w `~/Library/Logs/AgentKingdom/`.

### 🪟 Windows (Startup / PowerShell / Batch)
Uruchom w PowerShell (lub kliknij dwukrotnie `scripts\install-windows.bat`):
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-windows.ps1
```
- Tworzy cichy proces w folderze Autostart (`shell:startup`).
- W repozytorium znajdziesz też `start.bat` oraz `stop.bat` do natychmiastowego uruchamiania i zatrzymywania.

---

## Główne możliwości

- **Izometryczna mapa 50×50 na żywo:** Każda sesja Claude Code to przywódca drużyny z własnym kolorem i placem budowy; subagenci to pomocnicy. Postacie chodzą między warsztatami zależnie od wykonywanej czynności (pisanie kodu `forge`, czytanie `archive`, testy `drill`, bazy danych `treasury`, dokumentacja `scribe`, grafika `painter`, git/wdrożenia `harbor`, przeglądarka `boats`).
- **Sygnał, gdy agent czeka na Ciebie:** Gdy sesja potrzebuje Twojej zgody lub decyzji, postać idzie pod Pałac / Buleuterion / Fotel Klienta i uderza w gong.
- **3 wbudowane skórki + łatwe tworzenie własnych:**
  - **Antyk (`antyk`)** — Sparta: hoplici i peltaści na polach Lakonii.
  - **Ateny (`ateny`)** — Ateny Peryklesa: architekci i rzemieślnicy wokół Agory.
  - **Naparstkowo (`naparstkowo`)** — akwarelowe skrzaty w mosiężnych naparstkach na podłodze pracowni.
- **Panel „Tematy”:** Pokazuje na czym stoisz w każdym projekcie — łączy rejestr `~/.claude/stan-repo/tematy.json` z Gitem na dysku, odróżnia gałęzie scalone (`✓ scalona`) od świeżo odbitych z mastera (`○ z mastera (0 commitów)`), obsługuje zadania ClickUp (`CU-...`), odkładanie/wznawianie tematów, wyszukiwarkę z podświetlaniem fraz oraz bezpieczne zamykanie worktree.
- **Wygodny panel Ustawień (`⚙ Ustawienia`):** W górnym pasku możesz bez edycji plików JSON zmienić nazwę krainy, język (`PL` / `EN`), widoczne skórki, listę projektów oraz jednym kliknięciem zainstalować skill dla Claude Code (`topics-tracker`).

---

## Dokumentacja

- [`docs/AGENTS.pl.md`](docs/AGENTS.pl.md) — **Przewodnik dla agentów**: zwięzłe kompendium techniczne: skąd są dane, jak działają postacie, jak dorobić własne widoki.
- [`docs/ARCHITECTURE.pl.md`](docs/ARCHITECTURE.pl.md) — Co gdzie jest i jak działa (w punktach).
- [`docs/THEMES.pl.md`](docs/THEMES.pl.md) — Jak są zbudowane skórki i jak dorobić własną w 5 krokach.
- [`docs/TOPICS.pl.md`](docs/TOPICS.pl.md) — Jak działa panel Tematy, stany gałęzi Git, ClickUp i sprzątanie worktree.
- [`INSTALACJA-Z-CLAUDE.md`](INSTALACJA-Z-CLAUDE.md) — Instrukcja instalacji przy asyście Claude Code.

---

## Licencja

[MIT](LICENSE)
