$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path -Parent $PSScriptRoot

Write-Host '--- Docker ---'
docker ps --filter name=iot-mosquitto --format "table {{.Names}}`t{{.Status}}`t{{.Ports}}"

Write-Host ''
Write-Host '--- Node Services ---'
Get-CimInstance Win32_Process |
  Where-Object { $_.Name -eq 'node.exe' -and ($_.CommandLine -match 'src/server.js' -or $_.CommandLine -match 'src/index.js') } |
  Select-Object ProcessId, CommandLine |
  Format-Table -AutoSize

Write-Host ''
Write-Host '--- API Health ---'
try {
  (Invoke-WebRequest -Uri 'http://localhost:3000/health' -UseBasicParsing).StatusCode
} catch {
  Write-Host 'unreachable'
}
