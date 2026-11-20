#!/usr/bin/env bash
# Agent Kingdom — macOS Installer (launchd user service)
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo "=== Agent Kingdom macOS Installer ==="
echo "Target repository directory: ${REPO_DIR}"

# 1. Check Node.js >= 18
if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "❌ Error: Node.js is not installed."
  echo "Please install Node.js 18+ and rerun this script:"
  echo "  Homebrew: brew install node"
  echo "  or NVM:   nvm install --lts"
  exit 1
fi

NODE_VER=$(node -v | sed 's/^v//' | cut -d. -f1)
if [ "${NODE_VER}" -lt 18 ]; then
  echo "❌ Error: Node.js version $(node -v) is too old. Required: v18 or newer."
  exit 1
fi
echo "✔ Node.js $(node -v) detected ($(which node))"

NODE_BIN=$(command -v node)

# 2. Check Git
if ! command -v git >/dev/null 2>&1; then
  echo "⚠ Warning: git is not installed. You may install it with: xcode-select --install"
else
  echo "✔ Git detected ($(git --version))"
fi

# 3. Create LaunchAgents directory & Log directory
LAUNCH_DIR="${HOME}/Library/LaunchAgents"
LOG_DIR="${HOME}/Library/Logs/AgentKingdom"
mkdir -p "${LAUNCH_DIR}"
mkdir -p "${LOG_DIR}"

PLIST_FILE="${LAUNCH_DIR}/com.agentkingdom.service.plist"

# Clean up any legacy plist
OLD_PLIST="${LAUNCH_DIR}/com.questaicrew.service.plist"
if [ -f "${OLD_PLIST}" ]; then
  launchctl unload -w "${OLD_PLIST}" 2>/dev/null || true
  rm -f "${OLD_PLIST}"
fi

echo "Creating launchd service plist at: ${PLIST_FILE}"
cat <<EOF > "${PLIST_FILE}"
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.agentkingdom.service</string>
  <key>ProgramArguments</key>
  <array>
    <string>${NODE_BIN}</string>
    <string>${REPO_DIR}/server.mjs</string>
  </array>
  <key>WorkingDirectory</key>
  <string>${REPO_DIR}</string>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>StandardOutPath</key>
  <string>${LOG_DIR}/agent-kingdom.out.log</string>
  <key>StandardErrorPath</key>
  <string>${LOG_DIR}/agent-kingdom.err.log</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PORT</key>
    <string>4777</string>
    <key>NODE_ENV</key>
    <string>production</string>
  </dict>
</dict>
</plist>
EOF

# 4. Load launchd service
echo "Loading and starting service via launchctl..."
launchctl unload "${PLIST_FILE}" 2>/dev/null || true
launchctl load -w "${PLIST_FILE}"
echo "✔ LaunchAgent service started successfully."

# 5. Create CLI helper shortcut in ~/.local/bin or /usr/local/bin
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

echo ""
echo "=========================================================="
echo "🎉 Agent Kingdom installed and running on macOS!"
echo "   URL:    http://localhost:4777"
echo ""
echo "Helpful management commands:"
echo "   View logs:     tail -f ${LOG_DIR}/agent-kingdom.out.log"
echo "   Restart:       launchctl unload ${PLIST_FILE} && launchctl load -w ${PLIST_FILE}"
echo "   Stop:          launchctl unload -w ${PLIST_FILE}"
echo "   Uninstall:     ${REPO_DIR}/scripts/uninstall.sh"
echo "=========================================================="
