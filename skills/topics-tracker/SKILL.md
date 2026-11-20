---
name: topics-tracker
description: Prowadzi rejestr tematów w ~/.claude/stan-repo/tematy.json dla panelu „Tematy” (Agent Kingdom). Użyj, gdy użytkownik mówi o nowym temacie, odłożeniu tematu, wznowieniu, przekazaniu do merge, powiązaniu z ClickUp lub pyta „na czym stoję / co teraz?”.
---

# Skill: Rejestr Tematów (`~/.claude/stan-repo/tematy.json`)

Ten skill pozwala agentowi (Claude Code / Codex) prowadzić plik `~/.claude/stan-repo/tematy.json`, który zasila lewy panel **Tematy** na mapie agentów.

## 1. Gdzie leży rejestr

Plik JSON: `~/.claude/stan-repo/tematy.json` (zapisuj zawsze atomowo albo z zachowaniem istniejących nieznanych pól).

## 2. Struktura pliku `tematy.json`

```json
{
  "wersja": 1,
  "szkic": false,
  "zaktualizowano": "2026-11-03T12:00:00+01:00",
  "limitWPracy": 3,
  "tematy": [
    {
      "id": "krotki-identyfikator",
      "nazwa": "Czytelna nazwa tematu",
      "projekt": "Nazwa Projektu",
      "cel": "Jedno zdanie określające cel biznesowy i kryterium zamknięcia (DoD).",
      "clickup": {
        "id": "CU-869abc123",
        "adres": "https://app.clickup.com/t/869abc123",
        "status": "w pracy"
      },
      "repo": "/ pelna/sciezka/do/repo",
      "worktree": "/pelna/sciezka/do/worktree-8088",
      "port": 8088,
      "status": "w-pracy",
      "galezie": [
        { "nazwa": "feature/moja-galaz", "lokalnie": false, "uwaga": null }
      ],
      "stoiNa": "etap 1 → etap 2",
      "nastepnyKrok": "Co dokładnie trzeba teraz zrobić",
      "ktoRobi": "ty",
      "czekaNa": null,
      "materialy": [
        { "opis": "plan", "sciezka": "/pelna/sciezka/plan.md" }
      ],
      "notatka": "Ważne ustalenia dla potomnych",
      "od": "2026-11-01",
      "zmieniono": "2026-11-03T12:00:00+01:00"
    }
  ]
}
```

## 3. Dozwolone wartości `status`

- `w-pracy` — temat aktywnie realizowany (zalecany limit: `limitWPracy`, domyślnie 3).
- `czeka-na-ciebie` — wymaga decyzji, review lub akcji człowieka.
- `czeka-na-kogos` — przekazany do merge / code review lub czeka na inną osobę (`czekaNa`, `ktoRobi`).
- `odlozony` — odłożony na później (na półce).
- `zakonczony` — scalony do głównej gałęzi i zamknięty.

## 4. Zasady aktualizacji

1. Gdy zaczynasz nowe zadanie na gałęzi lub w worktree, dopisz lub zaktualizuj temat ze statusem `w-pracy`, uzupełnij `cel`, `repo`, `worktree`, `galezie` i `nastepnyKrok`.
2. Gdy użytkownik podaje link lub ID zadania z ClickUp (`CU-...`), zapisz go w polu `clickup`.
3. Gdy kończysz etap i czekasz na decyzję użytkownika, ustaw `status: "czeka-na-ciebie"`, `ktoRobi: "ty"` i konkretny `nastepnyKrok`.
4. Nie usuwaj zamkniętych tematów — ustaw `status: "zakonczony"` i dopisz w `notatka` krótkie podsumowanie dla potomnych.

5. Każdy worktree ma temat. Gdy zakładasz worktree albo widzisz worktree bez tematu, utwórz albo podepnij temat (najpierw sprawdź, czy pasuje istniejący — bez dubli). Główny katalog repozytorium temat mieć nie musi.

## 5. ClickUp (opcjonalnie)

Ustawienia są w aplikacji (Ustawienia → „Lista ClickUp na nowe tematy”). Odczyt: `curl -s http://127.0.0.1:4777/api/settings` → `clickupEnabled`, `clickupInboxListId`. Działa tylko, gdy oba są ustawione i działa konektor ClickUp (narzędzia `mcp__clickup__*`, logowanie OAuth przez `/mcp`, bez kluczy w plikach). Bez tego pomiń tę sekcję.

1. Nowy temat = nowy task na tej liście (nazwa tematu; w opisie: cel, projekt, folder/gałąź, następny krok). Zapisz w temacie `clickup`.
2. Gdy zmieniają się założenia (cel, zakres, decyzja, następny krok, status), zaktualizuj opis taska. Opis to aktualny stan w kilku punktach plus krótka lista „Ustalenia” z datami — zastępuj, nie dopisuj bez końca.
3. Gdy powstaje artefakt, demo, makieta albo plik z ustaleniami, zapytaj „Dopisać do taska w ClickUpie?” i po zgodzie dodaj link albo załącznik.
4. Status taska idzie za statusem tematu.
