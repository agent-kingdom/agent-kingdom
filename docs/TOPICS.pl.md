# Panel „Tematy” — założenia i działanie

> 🇬🇧 **English version:** [`TOPICS.md`](TOPICS.md) · **Architektura:** [`ARCHITECTURE.pl.md`](ARCHITECTURE.pl.md) · **Tworzenie skórek:** [`THEMES.pl.md`](THEMES.pl.md)

Lewy panel **Tematy** pokazuje na żywo, na czym stoisz w każdym projekcie: łącząc rejestr tematów (`~/.claude/stan-repo/tematy.json`) z fizycznym stanem repozytoriów Git i portów na dysku.

## 1. Układ panelu (od góry do dołu)

1. **Wyszukiwarka (`Szukaj tematu / opisu…`):** filtruje na żywo po nazwie, celu, ClickUpie, notatkach i gałęziach oraz podświetla szukaną frazę na żółto (`<mark class="tp-hl">`).
2. **Na czym stoisz:** aktywne katalogi i worktree pogrupowane po projektach. Worktree już scalone do głównej gałęzi lądują w zwijanej podsekcji `✓ Już w masterze — worktree do zamknięcia`.
3. **Uwaga:** ostrzeżenia ogólne (przekroczony limit WIP, niezatwierdzone zmiany poza tematami, osierocone gałęzie).
4. **Sekcje tematów wg statusu:**
   - `Teraz w pracy` (`w-pracy`)
   - `Czeka na Ciebie` (`czeka-na-ciebie`)
   - `Czeka na kogoś` (`czeka-na-kogos` — np. przekazane do merge)
   - `Odłożone` (`odlozony` — domyślnie zwinięte)
   - `Zakończone` (`zakonczony` — domyślnie zwinięte)
5. **Repozytoria i foldery:** pełny spis wszystkich checkoutów i worktree na dysku.

## 2. Stany gałęzi (jak są liczone bez sieci)

- **`merged` (`✓ scalona`):** gałąź ma własne commity (sprawdzone w reflogu `.git/logs/refs/heads/<gałąź>`) i jej czubek jest przodkiem głównej gałęzi (`origin/main` lub `origin/master`).
- **`base` (`○ z mastera (0 commitów)`):** świeżo odbita gałąź z głównej gałęzi, która nie ma jeszcze ani jednego własnego commita (nie jest oznaczana jako scalona!).
- **`server` (`✓ na serwerze`):** czubek gałęzi jest wypchnięty na `origin/<gałąź>`, czeka na merge.
- **`unpushed` (`↑N niewypchnięte`):** gałąź ma lokalne commity poza serwerem.
- **`local-agreed` (`⌂ tylko lokalnie`):** gałąź oznaczona w rejestrze jako `lokalnie: true` (nie generuje ostrzeżenia o niewypchniętych commitach).

## 3. Akcje dostępne z poziomu karty (`POST /api/topics/action`)

- **`+ ClickUp / Cel` (`update-topic`):** zapisuje jednozdaniowy cel (`cel`), link lub kod zadania ClickUp (`CU-...` + status), projekt i następny krok.
- **`Przekazano do merge` (`handover-merge`):** przełącza status na `czeka-na-kogos`, ustawia osobę mergującą (`defaultReviewer` z Ustawień) i status ClickUp `do merge`.
- **`Odłóż` / `Wznów`:** jednym kliknięciem przenosi temat między `Odłożone` (`odlozony`) a `Teraz w pracy` (`w-pracy`).
- **`Zamknij / worktree` (`close-topic` / `close-worktree`):**
  - sprawdza, czy w worktree nie ma niezatwierdzonych zmian ani niewypchniętych commitów,
  - uruchamia opcjonalny skrypt `worktreeCleanupCmd` (z Ustawień) i `git worktree remove`,
  - dopisuje notatkę dla potomnych (z SHA commita i datą) w `tematy.json` i przenosi temat do `Zakończone`.

