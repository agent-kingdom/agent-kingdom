#!/usr/bin/env bash
# Agent Kingdom — Linux / Ubuntu Installer (systemd user service)
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo "=== Agent Kingdom Linux / Ubuntu Installer ==="
echo "Target repository directory: ${REPO_DIR}"

# 1. Check Node.js >= 18
if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "❌ Error: Node.js is not installed."
  echo "Please install Node.js 18+ and rerun this script:"
  echo "  Ubuntu/Debian: curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs"
  echo "  Arch Linux:    sudo pacman -S nodejs"
  echo "  Fedora:        sudo dnf install -y nodejs"
  exit 1
fi

NODE_VER=$(node -v | sed 's/^v//' | cut -d. -f1)
if [ "${NODE_VER}" -lt 18 ]; then
  echo "❌ Error: Node.js version $(node -v) is too old. Required: v18 or newer."
  exit 1
fi
echo "✔ Node.js $(node -v) detected ($(which node))"

# 2. Check Git
if ! command -v git >/dev/null 2>&1; then
  echo "⚠ Warning: git is not installed. Some topic features might be limited."
else
  echo "✔ Git detected ($(git --version))"
fi

NODE_BIN=$(command -v node)

# 3. Create systemd user service directory
SYSTEMD_USER_DIR="${HOME}/.config/systemd/user"
mkdir -p "${SYSTEMD_USER_DIR}"

SERVICE_FILE="${SYSTEMD_USER_DIR}/agent-kingdom.service"

# Cleanup old legacy service if it existed
if command -v systemctl >/dev/null 2>&1; then
  systemctl --user stop quest-ai-crew.service 2>/dev/null || true
  systemctl --user disable quest-ai-crew.service 2>/dev/null || true
  rm -f "${SYSTEMD_USER_DIR}/quest-ai-crew.service"
fi

echo "Creating systemd user service at: ${SERVICE_FILE}"
cat <<EOF > "${SERVICE_FILE}"
[Unit]
Description=Agent Kingdom - Live AI Agent Status OS & Topics Tracker
After=network.target

[Service]
Type=simple
WorkingDirectory=${REPO_DIR}
ExecStart=${NODE_BIN} ${REPO_DIR}/server.mjs
Restart=on-failure
RestartSec=3s
Environment=NODE_ENV=production
Environment=PORT=4777

[Install]
WantedBy=default.target
EOF

# 4. Enable and start systemd service
if command -v systemctl >/dev/null 2>&1; then
  echo "Reloading systemd daemon and enabling service..."
  systemctl --user daemon-reload
  systemctl --user enable agent-kingdom.service
  systemctl --user restart agent-kingdom.service
  echo "✔ Systemd user service started successfully."
else
  echo "⚠ systemctl not found; service file generated but not started automatically."
fi

# 5. Create CLI helper shortcut in ~/.local/bin
LOCAL_BIN="${HOME}/.local/bin"
mkdir -p "${LOCAL_BIN}"
CLI_LINK="${LOCAL_BIN}/agent-kingdom"

cat <<EOF > "${CLI_LINK}"
#!/usr/bin/env bash
exec "${NODE_BIN}" "${REPO_DIR}/server.mjs" "\$@"
EOF
chmod +x "${CLI_LINK}"
ln -sf "${CLI_LINK}" "${LOCAL_BIN}/quest-ai-crew" 2>/dev/null || true
echo "✔ Created CLI command at ${CLI_LINK}"

# 6. Create Desktop launcher entry
APP_DIR="${HOME}/.local/share/applications"
mkdir -p "${APP_DIR}"
DESKTOP_FILE="${APP_DIR}/agent-kingdom.desktop"
rm -f "${APP_DIR}/quest-ai-crew.desktop"

cat <<EOF > "${DESKTOP_FILE}"
[Desktop Entry]
Version=1.0
Name=Agent Kingdom
Comment=Live Isometric Strategy Map for AI Coding Agents
Exec=xdg-open http://localhost:4777
Icon=utilities-system-monitor
Terminal=false
Type=Application
Categories=Development;Utility;
EOF
chmod +x "${DESKTOP_FILE}"
echo "✔ Created Desktop entry at ${DESKTOP_FILE}"

echo ""
echo "=========================================================="
echo "🎉 Agent Kingdom installed and running!"
echo "   URL:    http://localhost:4777"
echo ""
echo "Helpful management commands:"
echo "   Check status:  systemctl --user status agent-kingdom"
echo "   View live logs: journalctl --user -u agent-kingdom -f"
echo "   Restart:       systemctl --user restart agent-kingdom"
echo "   Stop:          systemctl --user stop agent-kingdom"
echo "   Uninstall:     ${REPO_DIR}/scripts/uninstall.sh"
echo "=========================================================="
