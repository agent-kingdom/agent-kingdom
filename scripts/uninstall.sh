#!/usr/bin/env bash
# Agent Kingdom — Uninstallation script for Linux / macOS
set -e

OS_TYPE="$(uname -s)"

echo "=== Agent Kingdom Uninstallation ==="

if [ "${OS_TYPE}" = "Linux" ]; then
  if command -v systemctl >/dev/null 2>&1; then
    echo "Stopping and disabling systemd user service..."
    systemctl --user stop agent-kingdom.service 2>/dev/null || true
    systemctl --user disable agent-kingdom.service 2>/dev/null || true
    systemctl --user stop quest-ai-crew.service 2>/dev/null || true
    systemctl --user disable quest-ai-crew.service 2>/dev/null || true
  fi
  rm -f "${HOME}/.config/systemd/user/agent-kingdom.service" "${HOME}/.config/systemd/user/quest-ai-crew.service"
  rm -f "${HOME}/.local/bin/agent-kingdom" "${HOME}/.local/bin/quest-ai-crew"
  rm -f "${HOME}/.local/share/applications/agent-kingdom.desktop" "${HOME}/.local/share/applications/quest-ai-crew.desktop"
  if command -v systemctl >/dev/null 2>&1; then
    systemctl --user daemon-reload 2>/dev/null || true
  fi
  echo "✔ Linux user service and shortcuts removed."

elif [ "${OS_TYPE}" = "Darwin" ]; then
  for plist in "${HOME}/Library/LaunchAgents/com.agentkingdom.service.plist" "${HOME}/Library/LaunchAgents/com.questaicrew.service.plist"; do
    if [ -f "${plist}" ]; then
      echo "Unloading macOS launchd service: ${plist}..."
      launchctl unload -w "${plist}" 2>/dev/null || true
      rm -f "${plist}"
    fi
  done
  rm -f "${HOME}/.local/bin/agent-kingdom" "${HOME}/.local/bin/quest-ai-crew"
  echo "✔ macOS launchd service and shortcuts removed."
fi

# Stop any lingering background node process running server.mjs
pkill -f "node server.mjs" 2>/dev/null || true
echo "✔ Any running server.mjs processes terminated."
echo "Uninstallation complete."
