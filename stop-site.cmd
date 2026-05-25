@echo off
setlocal
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -like '*server.js*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; Write-Host \"Stopped server process $($_.ProcessId)\" }"
if errorlevel 1 (
  echo No Crazy Amazing Shirts server process is currently running.
)
endlocal
