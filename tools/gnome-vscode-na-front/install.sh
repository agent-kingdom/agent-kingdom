#!/usr/bin/env bash
# Kopiuje rozszerzenie do ~/.local/share/gnome-shell/extensions i je włącza.
# Pod Waylandem GNOME wczytuje nowe rozszerzenie dopiero po ponownym zalogowaniu.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
uuid="$(sed -n 's/.*"uuid": *"\([^"]*\)".*/\1/p' "$here/metadata.json")"
dest="$HOME/.local/share/gnome-shell/extensions/$uuid"
mkdir -p "$dest"
cp "$here/metadata.json" "$here/extension.js" "$dest/"
gnome-extensions enable "$uuid" 2>/dev/null || echo "Włączę się po ponownym zalogowaniu: potem uruchom: gnome-extensions enable $uuid"
echo "Zainstalowano w $dest. Wyloguj się i zaloguj ponownie."
