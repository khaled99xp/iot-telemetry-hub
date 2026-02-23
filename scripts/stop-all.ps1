$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path -Parent $PSScriptRoot

Write-Host '[stop-all] Stopping node services...'
Get-CimInstance Win32_Process |
  Where-Object { $_.Name -eq 'node.exe' -and ($_.CommandLine -match 'src/server.js' -or $_.CommandLine -match 'src/index.js') } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }

Write-Host '[stop-all] Stopping Mosquitto...'
docker compose -f (Join-Path $root 'infra/docker-compose.yml') down | Out-Null

Write-Host '[stop-all] Done.'
