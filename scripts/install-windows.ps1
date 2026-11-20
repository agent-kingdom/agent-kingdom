# Agent Kingdom — Windows PowerShell Installer
# Run: powershell -ExecutionPolicy Bypass -File .\scripts\install-windows.ps1

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoDir = Split-Path -Parent $ScriptDir

Write-Host "=== Agent Kingdom Windows Installer ===" -ForegroundColor Cyan
Write-Host "Target repository directory: $RepoDir"

# 1. Check Node.js
try {
    $NodeVerStr = node -v
    Write-Host "✔ Node.js detected: $NodeVerStr" -ForegroundColor Green
    $MajorVer = [int]($NodeVerStr -replace '^v(\d+)\..*','$1')
    if ($MajorVer -lt 18) {
        Write-Host "❌ Error: Node.js version $NodeVerStr is too old. Required: v18 or newer." -ForegroundColor Red
        Exit 1
    }
} catch {
    Write-Host ""
    Write-Host "❌ Error: Node.js is not found in PATH." -ForegroundColor Red
    Write-Host "Please install Node.js 18+ (LTS) using Winget or direct download:" -ForegroundColor Yellow
    Write-Host "  winget install OpenJS.NodeJS.LTS" -ForegroundColor White
    Write-Host "or download from: https://nodejs.org" -ForegroundColor White
    Exit 1
}

# 2. Check Git (optional warning)
try {
    $GitVer = git --version
    Write-Host "✔ Git detected: $GitVer" -ForegroundColor Green
} catch {
    Write-Host "⚠ Warning: Git not found in PATH. Some topic tracking features may be limited." -ForegroundColor Yellow
}

# 3. Create background silent runner script (VBScript to avoid hanging CMD window)
$VbsPath = Join-Path $ScriptDir "run-background.vbs"
$VbsContent = @"
Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "$RepoDir"
WshShell.Run "node server.mjs", 0, False
"@
Set-Content -Path $VbsPath -Value $VbsContent -Encoding ASCII
Write-Host "✔ Created background runner: $VbsPath" -ForegroundColor Green

# 4. Add to Windows Startup folder for the current user
$StartupFolder = [System.Environment]::GetFolderPath([System.Environment+SpecialFolder]::Startup)
$ShortcutPath = Join-Path $StartupFolder "AgentKingdom.lnk"

# Clean up legacy shortcut if present
$OldShortcut = Join-Path $StartupFolder "QuestAIcrew.lnk"
if (Test-Path $OldShortcut) { Remove-Item -Force $OldShortcut }

$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = "wscript.exe"
$Shortcut.Arguments = "`"$VbsPath`""
$Shortcut.WorkingDirectory = $RepoDir
$Shortcut.Description = "Agent Kingdom - Live AI Agent Status OS"
$Shortcut.Save()
Write-Host "✔ Added autostart shortcut to Windows Startup: $ShortcutPath" -ForegroundColor Green

# 5. Start the server right now
Write-Host "Starting Agent Kingdom server in background..." -ForegroundColor Cyan
Start-Process "wscript.exe" -ArgumentList "`"$VbsPath`"" -WorkingDirectory $RepoDir

Start-Sleep -Seconds 2

# 6. Open in default browser
try {
    Start-Process "http://localhost:4777"
} catch {}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "🎉 Agent Kingdom installed and running on Windows!" -ForegroundColor Green
Write-Host "   URL: http://localhost:4777" -ForegroundColor White
Write-Host ""
Write-Host "Helpful commands:" -ForegroundColor Yellow
Write-Host "   Start manually:  .\start.bat" -ForegroundColor White
Write-Host "   Stop server:     .\stop.bat" -ForegroundColor White
Write-Host "   Uninstall:       powershell -File .\scripts\uninstall-windows.ps1" -ForegroundColor White
Write-Host "==========================================================" -ForegroundColor Cyan
