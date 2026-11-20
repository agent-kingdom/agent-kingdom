@echo off
setlocal
echo Stopping any running Agent Kingdom / node server.mjs processes...
for /f "tokens=2" %%i in ('wmic process where "commandline like '%%server.mjs%%'" get processid ^| findstr /r "[0-9]"') do (
  echo Terminating process PID: %%i
  taskkill /F /PID %%i >nul 2>&1
)
echo Done.
pause

