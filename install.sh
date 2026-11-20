#!/usr/bin/env bash
# Agent Kingdom — Universal Unix/Linux/macOS Installer
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OS_TYPE="$(uname -s)"

case "${OS_TYPE}" in
  Linux*)
    echo "Detected operating system: Linux (Ubuntu/Debian/Arch/Fedora)"
    exec "${SCRIPT_DIR}/scripts/install-linux.sh" "$@"
    ;;
  Darwin*)
    echo "Detected operating system: macOS"
    exec "${SCRIPT_DIR}/scripts/install-macos.sh" "$@"
    ;;
  MINGW*|MSYS*|CYGWIN*)
    echo "Detected Windows environment."
    echo "Please run: powershell -ExecutionPolicy Bypass -File scripts\\install-windows.ps1"
    exit 0
    ;;
  *)
    echo "❌ Unknown or unsupported operating system: ${OS_TYPE}"
    echo "You can still run Agent Kingdom directly with: node server.mjs"
    exit 1
    ;;
esac

