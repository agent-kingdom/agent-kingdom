# Instalacja z pomocą agenta AI

> 🇬🇧 **English version:** [`INSTALL-WITH-CLAUDE.md`](INSTALL-WITH-CLAUDE.md)

Najprościej: niech agent zainstaluje to razem z Tobą. Otwórz terminal w tym folderze i uruchom agenta:

- **Claude Code:** uruchom `claude` i wpisz **`/start-kingdom`**
- **Codex / Antigravity / inni agenci:** otwórz ten folder i wpisz **`/start-kingdom`** — albo po prostu napisz „start kingdom”. Oba czytają skill z `.agents/skills/` i plik [`AGENTS.md`](AGENTS.md), które prowadzą do tych samych kroków.

Agent mówi w Twoim języku i pyta o jedną rzecz naraz:

1. sprawdza system, Node.js, Gita i których agentów używasz (Claude Code, Codex, Antigravity),
2. ustawia nazwę krainy, język, skórkę, gdzie trzymasz kod oraz Twoje projekty i ich kolory,
3. instaluje Agent Kingdom jako usługę w tle (Linux / macOS / Windows) albo tylko uruchamia go raz,
4. instaluje skill Tematów dla Claude Code i włącza odczyt limitów planu — każde dopiero po Twoim „tak”,
5. opcjonalnie podłącza ClickUp, żeby do każdego nowego tematu powstawało zadanie,
6. otwiera `http://localhost:4777` i pokazuje, gdzie są Legenda i Ustawienia.

Kroki są w [`.agents/skills/start-kingdom/SKILL.md`](.agents/skills/start-kingdom/SKILL.md), jeśli chcesz je najpierw przeczytać.

## Bez agenta

- **Linux / Ubuntu:** `./scripts/install-linux.sh`
- **macOS:** `./scripts/install-macos.sh`
- **Windows:** `.\scripts\install-windows.bat`

Potem otwórz `http://localhost:4777` i kliknij **⚙ Ustawienia** w górnym pasku: nazwa krainy, skórka, język, projekty, skill `topics-tracker` i ClickUp. Wszystkie klucze: [README → Konfiguracja](README.pl.md#konfiguracja).
