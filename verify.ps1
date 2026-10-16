# verify.ps1 — проверка демо (те же 21 проверка, что verify.sh, без python)
# Запуск:  powershell -ExecutionPolicy Bypass -File .\verify.ps1
$ErrorActionPreference = 'Stop'
$ROOT = $PSScriptRoot
if (-not $ROOT) { $ROOT = (Get-Location).Path }
$DEMO = Join-Path $ROOT 'demo'
$BASE = 'http://localhost:8000'
$REGISTRY = 'http://localhost:8080'
$PROJECT = '11111111-1111-1111-1111-111111111111'
$TOKEN = (Get-Content (Join-Path $DEMO 'secrets\token.txt') -Raw).Trim()
$script:pass = 0; $script:fail = 0
function Ok($m) { Write-Host "  PASS: $m"; $script:pass++ }
function No($m) { Write-Host "  FAIL: $m"; $script:fail++ }
$H = @{ 'Authorization' = "Bearer $TOKEN"; 'Project-ID' = $PROJECT; 'Content-Type' = 'application/json' }

function Get-HttpCode($url, $method = 'GET') {
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -Method $method -MaximumRedirection 0 -ErrorAction Stop
    return [int]$r.StatusCode
  } catch {
    if ($_.Exception.Response) { return [int]$_.Exception.Response.StatusCode }
    return 0
  }
}
function Get-RespHeader($url, $name) {
  try { $r = Invoke-WebRequest -Uri $url -UseBasicParsing -MaximumRedirection 0 -ErrorAction Stop; $resp = $r }
  catch { $resp = $_.Exception.Response }
  if (-not $resp) { return $null }
  # PowerShell 7: HttpResponseMessage — перебираем заголовки
  if ($resp -is [System.Net.Http.HttpResponseMessage]) {
    $vals = @()
    foreach ($h in $resp.Headers)       { if ($h.Key -ieq $name) { $vals += ($h.Value -join ',') } }
    foreach ($h in $resp.Content.Headers){ if ($h.Key -ieq $name) { $vals += ($h.Value -join ',') } }
    if ($vals.Count) { return ($vals -join ',') }
    return $null
  }
  # Windows PowerShell 5.1: WebHeaderCollection
  try { $v = $resp.Headers[$name]; if ($v) { return ($v -join ',') } } catch {}
  return $null
}
function ApiReq($url) { Invoke-RestMethod -Uri $url -Headers $H }
function Has-Prop($obj, $name) { return [bool]($obj.PSObject.Properties.Name -contains $name) }

Write-Host '1) Сервисы'
if ((Get-HttpCode "$BASE/docs") -eq 200) { Ok 'api (8000/docs)' } else { No 'api (8000)' }
if ((Get-HttpCode 'http://localhost:5173/') -eq 200) { Ok 'frontend (5173)' } else { No 'frontend (5173)' }
if ((Get-HttpCode "$REGISTRY/") -eq 200) { Ok 'registry (8080)' } else { No 'registry (8080)' }

Write-Host '2) Список ссылок'
$all = ApiReq "$BASE/shortcuts/"
$N = @($all.data).Count
if ($N -ge 1) { Ok "GET /shortcuts/ -> $N ссылок" } else { No 'GET /shortcuts/ пусто' }

Write-Host '3) Создание кампании'
$NAME = "Проверка $([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())"
$cbody = @{ name = $NAME; tags = @('check') } | ConvertTo-Json -Depth 5 -Compress
$cr = Invoke-RestMethod -Uri "$BASE/campaign/" -Method POST -Headers $H -Body $cbody -UseBasicParsing
$CID = $cr.data[0].campaignId
if ($CID) { Ok "POST /campaign/ -> $CID" } else { No 'POST /campaign/' }

Write-Host '4) У кампании нет статуса'
$cd = ApiReq "$BASE/campaign/$CID"
if (-not (Has-Prop $cd.data[0] 'status')) { Ok 'статуса кампании нет' } else { No 'у кампании есть status' }

Write-Host '5) Создание ссылки в кампании'
$lbody = @{ title = 'Проверка'; target = 'https://example.com/check'; tags = @('check'); campaign_id = $CID } | ConvertTo-Json -Depth 5 -Compress
$lr = Invoke-RestMethod -Uri "$BASE/shortcut/" -Method POST -Headers $H -Body $lbody -UseBasicParsing
$CODE = $lr.data[0].shortcut; $SID = $lr.data[0].shortcutId
if ($CODE) { Ok "POST /shortcut/ -> /s/$CODE" } else { No 'POST /shortcut/' }

Write-Host '6) Имя кампании подтягивается к ссылке'
$lst = ApiReq "$BASE/shortcuts/"
$item = @($lst.data | Where-Object { $_.shortcutId -eq $SID })[0]
$CNAME = if ($item) { $item.campaign } else { '' }
if ($CNAME -eq $NAME) { Ok "campaign='$CNAME'" } else { No "campaign='$CNAME' (ожидали '$NAME')" }

Write-Host '7) Переход по короткой ссылке 302 + счётчик'
$R1 = Get-HttpCode "$BASE/s/$CODE"
if ($R1 -eq 302) { Ok "GET /s/$CODE -> 302" } else { No "GET /s/$CODE -> $R1" }
$cc = Get-RespHeader "$BASE/s/$CODE" 'Cache-Control'
if ($cc -and $cc.ToLower().Contains('no-store')) { Ok 'редирект без кэша (Cache-Control: no-store)' } else { No 'редирект кэшируется (нет Cache-Control: no-store)' }
$null = Get-HttpCode "$BASE/s/$CODE"; Start-Sleep -Seconds 1
$det = ApiReq "$BASE/shortcut/$SID"
$CL = $det.data[0].clicksCount
if ($CL -ge 1) { Ok "clicksCount=$CL" } else { No "clicksCount=$CL" }

Write-Host '8) Выключение ссылки -> inactive, редирект 404'
$null = Invoke-RestMethod -Uri "$BASE/shortcut/$SID/status" -Method PATCH -Headers $H -Body '{"status":"inactive"}' -UseBasicParsing
$ST = (ApiReq "$BASE/shortcut/$SID").data[0].status
$R2 = Get-HttpCode "$BASE/s/$CODE"
if ($ST -eq 'inactive') { Ok 'status=inactive' } else { No "status=$ST" }
if ($R2 -eq 404) { Ok "GET /s/$CODE -> 404" } else { No "GET /s/$CODE -> $R2" }

Write-Host '9) Включение назад -> 302'
$null = Invoke-RestMethod -Uri "$BASE/shortcut/$SID/status" -Method PATCH -Headers $H -Body '{"status":"active"}' -UseBasicParsing
$R3 = Get-HttpCode "$BASE/s/$CODE"
if ($R3 -eq 302) { Ok "GET /s/$CODE -> 302" } else { No "GET /s/$CODE -> $R3" }

Write-Host '10) Удаления в API нет (DELETE -> 405)'
$D = Get-HttpCode "$BASE/shortcut/$SID" 'DELETE'
if ($D -eq 405) { Ok 'DELETE /shortcut/{id} -> 405' } else { No "DELETE /shortcut/{id} -> $D" }

Write-Host '11) Метки (теги) подгружаются'
$TAGS = ((ApiReq "$BASE/tags/").data | ForEach-Object { $_.name }) -join ','
if ($TAGS -match 'promo') { Ok "GET /tags/ содержит 'promo'" } else { No "GET /tags/ -> '$TAGS'" }

Write-Host '12) Статистика ссылки'
$SB = ApiReq "$BASE/shortcut/$SID/statistics?days=7"
$LEN = @($SB.data[0].byDay).Count
if ($LEN -eq 7) { Ok 'GET /shortcut/{id}/statistics byDay=7' } else { No "byDay=$LEN" }

Write-Host '13) Статистика кампании'
$CS = ApiReq "$BASE/campaign/$CID/statistics"
$LC = $CS.data[0].linksCount
if ($LC -ge 1) { Ok "GET /campaign/{id}/statistics linksCount=$LC" } else { No "linksCount=$LC" }

Write-Host '14) Заблокированная ссылка (демо-данные)'
$bl = @($lst.data | Where-Object { $_.status -eq 'blocked' -and $_.blockReason })
if ($bl.Count -ge 1) { Ok "есть blocked-ссылка с причиной ($($bl.Count))" } else { No 'blocked-ссылок с причиной нет' }
$bcode = (@($lst.data | Where-Object { $_.status -eq 'blocked' })[0]).shortcut
if ($bcode) {
  $BR = Get-HttpCode "$BASE/s/$bcode"
  if ($BR -ne 302) { Ok "blocked /s/$bcode не редиректит ($BR)" } else { No "blocked /s/$bcode редиректит (302)" }
}

Write-Host '15) Редактирование кампании (name/description)'
$pbody = @{ name = "$NAME (изм)"; description = 'тест' } | ConvertTo-Json -Depth 5 -Compress
$null = Invoke-RestMethod -Uri "$BASE/campaign/$CID" -Method PATCH -Headers $H -Body $pbody -UseBasicParsing
$cs2 = ApiReq "$BASE/campaigns/"
$NEWNAME = (@($cs2.data | Where-Object { $_.campaignId -eq $CID })[0]).name
if ($NEWNAME -eq "$NAME (изм)") { Ok 'name обновлён' } else { No "name=$NEWNAME" }

Write-Host ''
Write-Host '======================'
Write-Host "PASS=$($script:pass)  FAIL=$($script:fail)"
if ($script:fail -eq 0) { Write-Host '>>> ВСЁ ЗЕЛЁНОЕ' } else { Write-Host '>>> ЕСТЬ FAIL' }
