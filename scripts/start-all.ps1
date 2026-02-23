param(
  [switch]$NoInstall
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$apiDir = Join-Path $root 'api-gateway'
$simDir = Join-Path $root 'device-simulator'

Write-Host '[start-all] Starting Mosquitto...'
docker compose -f (Join-Path $root 'infra/docker-compose.yml') up -d | Out-Null

if (-not $NoInstall) {
  Write-Host '[start-all] Installing api-gateway dependencies...'
  cmd /c npm install | Out-Null
  Push-Location $simDir
  Write-Host '[start-all] Installing device-simulator dependencies...'
  cmd /c npm install | Out-Null
  Pop-Location
}

Push-Location $apiDir
if (-not (Test-Path '.env')) { Copy-Item '.env.example' '.env' }
Pop-Location

Push-Location $simDir
if (-not (Test-Path '.env')) { Copy-Item '.env.example' '.env' }
Pop-Location

Write-Host '[start-all] Cleaning old service processes...'
Get-CimInstance Win32_Process |
  Where-Object { $_.Name -eq 'node.exe' -and ($_.CommandLine -match 'src/server.js' -or $_.CommandLine -match 'src/index.js') } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }

$logDir = Join-Path $env:TEMP 'iot-telemetry-hub-logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$apiOut = Join-Path $logDir 'api.live.out.log'
$apiErr = Join-Path $logDir 'api.live.err.log'
$simOut = Join-Path $logDir 'sim.live.out.log'
$simErr = Join-Path $logDir 'sim.live.err.log'

Write-Host '[start-all] Starting api-gateway...'
$apiProc = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c','npm run dev' -WorkingDirectory $apiDir -PassThru -WindowStyle Hidden -RedirectStandardOutput $apiOut -RedirectStandardError $apiErr
Start-Sleep -Seconds 2

Write-Host '[start-all] Starting device-simulator...'
$simProc = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c','npm run dev' -WorkingDirectory $simDir -PassThru -WindowStyle Hidden -RedirectStandardOutput $simOut -RedirectStandardError $simErr
Start-Sleep -Seconds 4

try {
  $health = Invoke-WebRequest -Uri 'http://localhost:3000/health' -UseBasicParsing
  if ($health.StatusCode -eq 200) {
    Write-Host "[start-all] API health OK (PID: $($apiProc.Id)), SIM PID: $($simProc.Id)"
  } else {
    Write-Warning "[start-all] API health returned $($health.StatusCode)"
  }
} catch {
  Write-Warning "[start-all] API health check failed: $($_.Exception.Message)"
}

Write-Host '[start-all] Done.'
