# Agent Kingdom — Windows Uninstall Script
$StartupFolder = [System.Environment]::GetFolderPath([System.Environment+SpecialFolder]::Startup)

foreach ($name in @("AgentKingdom.lnk", "QuestAIcrew.lnk")) {
    $ShortcutPath = Join-Path $StartupFolder $name
    if (Test-Path $ShortcutPath) {
        Remove-Item -Force $ShortcutPath
        Write-Host "✔ Removed shortcut $name from Startup folder." -ForegroundColor Green
    }
}

# Kill running processes
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like "*server.mjs*" } | ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force
    Write-Host "✔ Stopped running server process (PID: $($_.ProcessId))." -ForegroundColor Green
}

Write-Host "Agent Kingdom autostart uninstalled successfully." -ForegroundColor Cyan
