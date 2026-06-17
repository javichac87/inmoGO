$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root "backend"
$backendPort = 9010
$apiUrl = "http://127.0.0.1:$backendPort"
$runId = Get-Date -Format "yyyyMMdd-HHmmss"

function Stop-PortListener {
  param(
    [int]$Port
  )

  $listeners = @(cmd /c "netstat -ano | findstr :$Port")

  foreach ($listener in $listeners) {
    if ($listener -notmatch "LISTENING\s+(\d+)\s*$") {
      continue
    }

    $processId = [int]$Matches[1]
    try {
      Stop-Process -Id $processId -Force -ErrorAction Stop
    } catch {
      # Ignore processes that already exited between the netstat read and stop.
    }
  }
}

Stop-PortListener -Port $backendPort
Stop-PortListener -Port 8085
Stop-PortListener -Port 8084
Stop-PortListener -Port 8000
Start-Sleep -Milliseconds 400

$backendOut = Join-Path $env:TEMP "inmogo-backend-$runId.out.log"
$backendErr = Join-Path $env:TEMP "inmogo-backend-$runId.err.log"

$python = if (Test-Path (Join-Path $backend ".venv\Scripts\python.exe")) {
  Join-Path $backend ".venv\Scripts\python.exe"
} else {
  "python"
}

Start-Process -FilePath $python `
  -ArgumentList @("-m", "uvicorn", "app.main:app", "--port", $backendPort) `
  -WorkingDirectory $backend `
  -WindowStyle Hidden `
  -RedirectStandardOutput $backendOut `
  -RedirectStandardError $backendErr

$frontendOut = Join-Path $env:TEMP "inmogo-frontend-$runId.out.log"
$frontendErr = Join-Path $env:TEMP "inmogo-frontend-$runId.err.log"

$frontendCommand = "Set-Location '$root'; `$env:EXPO_PUBLIC_API_URL = '$apiUrl'; `$env:EXPO_UNSTABLE_HEADLESS = '1'; npm run web"

Start-Process -FilePath "powershell.exe" `
  -ArgumentList @("-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", $frontendCommand) `
  -WindowStyle Hidden `
  -RedirectStandardOutput $frontendOut `
  -RedirectStandardError $frontendErr
