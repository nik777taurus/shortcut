# stop.ps1 — остановка демо (фронт vite + docker compose)
# Данные сохраняются в volume'ах. Полная очистка: .\stop.ps1 -Purge
[CmdletBinding()]
param([switch]$Purge)
$ROOT = $PSScriptRoot
if (-not $ROOT) { $ROOT = (Get-Location).Path }
$COMPOSE = Join-Path $ROOT 'demo\compose.yml'
$isWin = ($env:OS -eq 'Windows_NT')

Write-Host '== Фронт =='
$pidfile = Join-Path $ROOT '.demo-frontend.pid'
if (Test-Path $pidfile) {
  $fpid = (Get-Content $pidfile -Raw).Trim()
  try { Stop-Process -Id $fpid -Force -ErrorAction Stop; Write-Host "  остановлен (pid $fpid)" } catch { Write-Host "  процесс $fpid уже не запущен" }
  Remove-Item $pidfile -Force -ErrorAction SilentlyContinue
} else {
  Write-Host '  pid-файла нет'
}
if ($isWin) {
  # добить осиротевшие vite этого проекта
  Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -like '*omni-shortener*' -and $_.CommandLine -like '*vite*' } |
    ForEach-Object { try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop } catch {} }
} elseif (Get-Command pkill -ErrorAction SilentlyContinue) {
  pkill -f 'omni-shortener/client/node_modules/.bin/vite' 2>$null
}

Write-Host '== Docker =='
if ($Purge) {
  docker compose -f $COMPOSE down -v
  Write-Host '  остановлено + данные удалены (-Purge)'
} else {
  docker compose -f $COMPOSE down
  Write-Host '  остановлено (данные сохранены)'
}
