# Czcionki strony

Wszystkie czcionki są serwowane lokalnie z tego folderu (deklaracje `@font-face` na początku `public/style.css`), więc
strona działa bez internetu. Każdy krój jest podzielony na dwa pliki według zakresu znaków (`unicode-range`):
podstawowa łacina oraz łacina rozszerzona, w której są polskie litery ą ć ę ł ń ś ź ż. Przeglądarka pobiera drugi plik
dopiero wtedy, gdy na stronie pojawia się taki znak.

| Plik | Krój | Zakres znaków | Do czego |
| --- | --- | --- | --- |
| `46932d16807a.woff2` | Cinzel (zmienna grubość 400–900) | łacina | nagłówki, tabliczki, przyciski Antyku |
| `56d3066b13fa.woff2` | Cinzel (zmienna grubość 400–900) | łacina rozszerzona | jw. |
| `ef73a8c5497d.woff2` | EB Garamond (zmienna grubość 400–800) | łacina | tekst strony i mapy, nagłówki Naparstkowa |
| `3c5ecd696270.woff2` | EB Garamond (zmienna grubość 400–800) | łacina rozszerzona | jw. |
| `981cfa5703e9.woff2` | EB Garamond Italic | łacina | jw. |
| `b004307aa524.woff2` | EB Garamond Italic | łacina rozszerzona | jw. |
| `inter-latin-wght-normal.woff2` | Inter (zmienna grubość 100–900) | łacina | tekst do czytania w panelach (zmienna `--read-font`) |
| `inter-latin-ext-wght-normal.woff2` | Inter (zmienna grubość 100–900) | łacina rozszerzona | jw. |
| `inter-latin-wght-italic.woff2` | Inter Italic (zmienna grubość 100–900) | łacina | jw. |
| `inter-latin-ext-wght-italic.woff2` | Inter Italic (zmienna grubość 100–900) | łacina rozszerzona | jw. |

## Licencje

Wszystkie trzy kroje są na licencji **SIL Open Font License 1.1** (OFL). Pozwala ona używać czcionek, dołączać je do
programów i rozpowszechniać razem z nimi. Nie wolno sprzedawać samych czcionek ani nazywać ich zmienionych wersji
zastrzeżonymi nazwami.

- **Inter** — Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter). Pełny tekst licencji:
  [`OFL-Inter.txt`](OFL-Inter.txt). Pliki pochodzą z pakietu `@fontsource-variable/inter` 5.3.0 (wersja Google Fonts
  v20, tylko oś grubości `wght`).
- **Cinzel** — Copyright 2020 The Cinzel Project Authors (https://github.com/NDISCOVER/Cinzel). Pełny tekst licencji:
  [`OFL-Cinzel.txt`](OFL-Cinzel.txt).
- **EB Garamond** — Copyright 2017 The EB Garamond Project Authors (https://github.com/octaviopardo/EBGaramond12).
  Pełny tekst licencji: [`OFL-EBGaramond.txt`](OFL-EBGaramond.txt).

Informacje o prawach autorskich pochodzą z tabel nazw w samych plikach czcionek. Tekst licencji OFL 1.1 jest dla
wszystkich krojów ten sam; można go też przeczytać na https://openfontlicense.org.
