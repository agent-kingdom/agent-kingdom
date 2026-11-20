@echo off
setlocal
cd /d "%~dp0"
echo Starting Agent Kingdom...
start http://localhost:4777
node server.mjs
pause

