@echo off
setlocal
cd /d "%~dp0\.."
echo Launching PowerShell installer...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install-windows.ps1"
pause

