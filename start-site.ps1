$ErrorActionPreference = 'Stop'

$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$node = Get-Command node -ErrorAction SilentlyContinue

if (-not $node) {
  $nodePath = 'C:\Program Files\nodejs\node.exe'
  if (-not (Test-Path $nodePath)) {
    Write-Host 'Node.js was not found on this machine.'
    Write-Host 'Install Node.js from https://nodejs.org and then rerun this script.'
    exit 1
  }
  $node = [pscustomobject]@{ Source = $nodePath }
}

if (-not (Test-Path (Join-Path $scriptPath '.env'))) {
  Write-Host 'No .env file was found.'
  Write-Host 'Create .env from .env.example and add your Stripe keys before starting the site.'
  exit 1
}

$serverPath = Join-Path $scriptPath 'server.js'

$process = Start-Process -FilePath $node.Source -ArgumentList $serverPath -WorkingDirectory $scriptPath -PassThru -WindowStyle Hidden

Write-Host "Server started with PID $($process.Id)"
Write-Host 'Open http://localhost:3000 in your browser.'
