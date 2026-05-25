$ErrorActionPreference = 'Stop'

$processes = Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -like '*server.js' }

if (-not $processes) {
  Write-Host 'No Crazy Amazing Shirts server process is currently running.'
  exit 0
}

foreach ($process in $processes) {
  Stop-Process -Id $process.ProcessId -Force
  Write-Host "Stopped server process $($process.ProcessId)"
}
