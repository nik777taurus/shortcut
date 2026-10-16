# start.ps1 — запуск демо коротких ссылок (Windows / PowerShell)
# Аналог start.sh, но без bash и без python. Запуск:
#   powershell -ExecutionPolicy Bypass -File .\start.ps1
# Флаги:  -Scenario 2|3  какой сценарий показать (по умолчанию 2)
#         -Reseed        перезалить демо-данные
#         -NoFront       только бэкенд, без фронта (vite)
[CmdletBinding()]
param(
  [ValidateSet(2, 3)][int]$Scenario = 2,
  [switch]$Reseed,
  [switch]$NoFront
)
$ErrorActionPreference = 'Stop'
$ROOT = $PSScriptRoot
if (-not $ROOT) { $ROOT = (Get-Location).Path }
$DEMO = Join-Path $ROOT 'demo'
$COMPOSE = Join-Path $DEMO 'compose.yml'
$CLIENT = if ($env:CLIENT) { $env:CLIENT }
  elseif ($Scenario -eq 3) { Join-Path $ROOT 'client\scenario_3\omni-shortener\client' }
  else { Join-Path $ROOT 'client\scenario_2\omni-shortener\client' }
$BASE = 'http://localhost:8000'
$PROJECT = '11111111-1111-1111-1111-111111111111'
$RESEED = [bool]$Reseed
$NO_FRONT = [bool]$NoFront

function Get-HttpCode($url) {
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -Method GET -MaximumRedirection 0 -ErrorAction Stop
    return [int]$r.StatusCode
  } catch {
    if ($_.Exception.Response) { return [int]$_.Exception.Response.StatusCode }
    return 0
  }
}

Write-Host '== 1/4  Демо-бэкенд (docker compose) =='
$imgs = @('shortcut-demo-api:latest', 'shortcut-demo-registry:latest', 'shortcut-demo-fast-track:latest')
$missing = $false
foreach ($i in $imgs) {
  docker image inspect $i 2>&1 | Out-Null
  if ($LASTEXITCODE -ne 0) { $missing = $true }
}
if ($missing) {
  Write-Host '  образов нет — собираю (нужен доступ к сети)...'
  docker compose -f $COMPOSE build
  if ($LASTEXITCODE -ne 0) { Write-Host '  ОШИБКА: не удалось собрать образы'; exit 1 }
}
docker compose -f $COMPOSE up -d
if ($LASTEXITCODE -ne 0) { Write-Host '  ОШИБКА: compose up упал'; exit 1 }

Write-Host '== 2/4  Ждём готовности API и реестра =='
$api = 0
for ($i = 0; $i -lt 60; $i++) {
  $api = Get-HttpCode "$BASE/docs"
  $reg = Get-HttpCode 'http://localhost:8080/'
  if ($api -eq 200 -and $reg -eq 200) { break }
  Start-Sleep -Seconds 1
}
if ($api -ne 200) {
  Write-Host '  ОШИБКА: сервисы не поднялись. Последние логи:'
  docker compose -f $COMPOSE logs --tail 20
  exit 1
}

Write-Host '== 3/4  Демо-данные =='
$TOKEN = (Get-Content (Join-Path $DEMO 'secrets\token.txt') -Raw).Trim()
$auth = @{ 'Authorization' = "Bearer $TOKEN"; 'Project-ID' = $PROJECT; 'Content-Type' = 'application/json' }
$count = 0
try {
  $lst = Invoke-RestMethod -Uri "$BASE/shortcuts/?page_size=100" -Headers $auth -Method GET
  $count = @($lst.data).Count
} catch { $count = 0 }
if ($RESEED -or $count -eq 0) {
  & (Join-Path $DEMO 'tools\seed.ps1')
} else {
  Write-Host "  уже есть $count ссылок (перезалить: -Reseed)"
}

if ($NO_FRONT) {
  Write-Host '== 4/4  Фронт пропущен (-NoFront) =='
  Write-Host ''
  Write-Host "Готово. API: $BASE/docs   Реестр: http://localhost:8080"
  exit 0
}

Write-Host '== 4/4  Фронтенд (vite) =='
if (-not (Test-Path $CLIENT)) { Write-Host "  ОШИБКА: нет папки фронта: $CLIENT"; exit 1 }

# если сцепка фронта с API потерялась — вернём патчем (bash-версия)
$apiIndex = Join-Path $CLIENT 'src\services\api\index.ts'
if (-not (Test-Path $apiIndex) -and (Test-Path (Join-Path $DEMO 'frontend-demo.patch'))) {
  Write-Host '  сцепка фронта отсутствует — применяю frontend-demo.patch...'
  Push-Location (Join-Path $ROOT 'client')
  git apply (Join-Path $DEMO 'frontend-demo.patch')
  if ($LASTEXITCODE -ne 0) { Pop-Location; Write-Host '  ОШИБКА: не удалось применить патч'; exit 1 }
  Pop-Location
}

if (-not (Test-Path (Join-Path $CLIENT 'node_modules'))) {
  Write-Host '  node_modules нет — запускаю npm install...'
  Push-Location $CLIENT
  npm install --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { Pop-Location; Write-Host '  npm install упал'; exit 1 }
  Pop-Location
}

# .env.local из секретов демо
@(
  "VITE_API_URL=$BASE"
  "VITE_DEMO_TOKEN=$TOKEN"
  "VITE_PROJECT_ID=$PROJECT"
) | Set-Content -Path (Join-Path $CLIENT '.env.local') -Encoding ASCII

if ((Get-HttpCode 'http://localhost:5173/') -eq 200) {
  Write-Host '  порт 5173 уже занят (вероятно, старый vite) — сначала: .\stop.ps1'
  exit 1
}

$log = Join-Path $ROOT '.demo-frontend.log'
$errlog = Join-Path $ROOT '.demo-frontend.err.log'
$pidfile = Join-Path $ROOT '.demo-frontend.pid'
# поднимаем vite в фоне (через cmd.exe, т.к. npm — это npm.cmd на Windows)
$p = Start-Process -FilePath 'cmd.exe' `
  -ArgumentList '/c', 'npm run dev -- --port 5173 --strictPort' `
  -WorkingDirectory $CLIENT `
  -RedirectStandardOutput $log -RedirectStandardError $errlog `
  -WindowStyle Hidden -PassThru
$p.Id | Set-Content -Path $pidfile

for ($i = 0; $i -lt 30; $i++) {
  if ((Get-HttpCode 'http://localhost:5173/') -eq 200) { break }
  Start-Sleep -Seconds 1
}

if ((Get-HttpCode 'http://localhost:5173/') -ne 200) {
  Write-Host '  ВНИМАНИЕ: фронт не ответил на http://localhost:5173'
  foreach ($f in @($errlog, $log)) {
    if (Test-Path $f) {
      Write-Host "  --- $([System.IO.Path]::GetFileName($f)) (хвост) ---"
      Get-Content $f -Tail 20 | ForEach-Object { Write-Host "  $_" }
    }
  }
  $allLog = ((Get-Content $errlog -Raw -ErrorAction SilentlyContinue) + (Get-Content $log -Raw -ErrorAction SilentlyContinue))
  if ($allLog -match 'native binding') {
    Write-Host '  Похоже на баг npm с платформенными зависимостями (rolldown). Исправление:'
    Write-Host "    Remove-Item -Recurse -Force '$CLIENT\node_modules'"
    Write-Host "    cd '$CLIENT'; npm install   # затем снова: .\start.ps1"
  }
}

Write-Host ''
Write-Host '======================================================'
Write-Host ' Демо поднято:'
Write-Host "   Сценарий: $Scenario"
Write-Host "   Фронт:  http://localhost:5173"
Write-Host "   API:    $BASE/docs"
Write-Host '   Реестр: http://localhost:8080'
Write-Host ' Проверка:  .\verify.ps1'
Write-Host ' Стоп:      .\stop.ps1'
Write-Host '======================================================'
