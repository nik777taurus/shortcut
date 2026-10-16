#!/usr/bin/env bash
set -u
BASE=${BASE:-http://localhost:8000}
DIR=$(cd "$(dirname "$0")" && pwd)
TOKEN=$(tr -d '\n' < "$DIR/demo/secrets/token.txt")
PROJECT=11111111-1111-1111-1111-111111111111
AUTH=(-H "Authorization: Bearer $TOKEN" -H "Project-ID: $PROJECT" -H "Content-Type: application/json")
pass=0; fail=0
ok(){ echo "  PASS: $1"; pass=$((pass+1)); }
no(){ echo "  FAIL: $1"; fail=$((fail+1)); }
py(){ python3 -c "$1"; }

echo "1) Сервисы"
[ "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/docs")" = 200 ] && ok "api (8000/docs)" || no "api (8000)"
[ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:5173/)" = 200 ] && ok "frontend (5173)" || no "frontend (5173)"
[ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8080/)" = 200 ] && ok "registry (8080)" || no "registry (8080)"

echo "2) Список ссылок"
N=$(curl -s "${AUTH[@]}" "$BASE/shortcuts/" | py "import sys,json;print(len(json.load(sys.stdin)['data']))")
[ "$N" -ge 1 ] && ok "GET /shortcuts/ -> $N ссылок" || no "GET /shortcuts/ пусто"

echo "3) Создание кампании"
NAME="Проверка $(date +%s)"
CID=$(curl -s "${AUTH[@]}" -X POST "$BASE/campaign/" -d "{\"name\":\"$NAME\",\"tags\":[\"check\"]}" | py "import sys,json;print(json.load(sys.stdin)['data'][0]['campaignId'])")
[ -n "$CID" ] && ok "POST /campaign/ -> $CID" || no "POST /campaign/"

echo "4) У кампании нет статуса"
HAS=$(curl -s "${AUTH[@]}" "$BASE/campaign/$CID" | py "import sys,json;print('status' in json.load(sys.stdin)['data'][0])")
[ "$HAS" = False ] && ok "статуса кампании нет" || no "у кампании есть status"

echo "5) Создание ссылки в кампании"
OUT=$(curl -s "${AUTH[@]}" -X POST "$BASE/shortcut/" -d "{\"title\":\"Проверка\",\"target\":\"https://example.com/check\",\"tags\":[\"check\"],\"campaign_id\":\"$CID\"}")
CODE=$(echo "$OUT" | py "import sys,json;print(json.load(sys.stdin)['data'][0]['shortcut'])")
SID=$(echo "$OUT" | py "import sys,json;print(json.load(sys.stdin)['data'][0]['shortcutId'])")
[ -n "$CODE" ] && ok "POST /shortcut/ -> /s/$CODE" || no "POST /shortcut/"

echo "6) Имя кампании подтягивается к ссылке"
CNAME=$(curl -s "${AUTH[@]}" "$BASE/shortcuts/" | py "import sys,json;d=[x for x in json.load(sys.stdin)['data'] if x['shortcutId']=='$SID'];print(d[0].get('campaign') if d else '')")
[ "$CNAME" = "$NAME" ] && ok "campaign='$CNAME'" || no "campaign='$CNAME' (ожидали '$NAME')"

echo "7) Переход по короткой ссылке 302 + счётчик"
R1=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/s/$CODE")
[ "$R1" = 302 ] && ok "GET /s/$CODE -> 302" || no "GET /s/$CODE -> $R1"
curl -s -D - -o /dev/null "$BASE/s/$CODE" | grep -qi "cache-control: no-store" \
  && ok "редирект без кэша (Cache-Control: no-store)" \
  || no "редирект кэшируется (нет Cache-Control: no-store)"
curl -s -o /dev/null "$BASE/s/$CODE"; sleep 1
CL=$(curl -s "${AUTH[@]}" "$BASE/shortcut/$SID" | py "import sys,json;print(json.load(sys.stdin)['data'][0]['clicksCount'])")
[ "$CL" -ge 1 ] && ok "clicksCount=$CL" || no "clicksCount=$CL"

echo "8) Выключение ссылки -> inactive, редирект 404"
curl -s -o /dev/null "${AUTH[@]}" -X PATCH "$BASE/shortcut/$SID/status" -d '{"status":"inactive"}'
ST=$(curl -s "${AUTH[@]}" "$BASE/shortcut/$SID" | py "import sys,json;print(json.load(sys.stdin)['data'][0]['status'])")
R2=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/s/$CODE")
[ "$ST" = inactive ] && ok "status=inactive" || no "status=$ST"
[ "$R2" = 404 ] && ok "GET /s/$CODE -> 404" || no "GET /s/$CODE -> $R2"

echo "9) Включение назад -> 302"
curl -s -o /dev/null "${AUTH[@]}" -X PATCH "$BASE/shortcut/$SID/status" -d '{"status":"active"}'
R3=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/s/$CODE")
[ "$R3" = 302 ] && ok "GET /s/$CODE -> 302" || no "GET /s/$CODE -> $R3"

echo "10) Удаления в API нет (DELETE -> 405)"
D=$(curl -s -o /dev/null -w '%{http_code}' "${AUTH[@]}" -X DELETE "$BASE/shortcut/$SID")
[ "$D" = 405 ] && ok "DELETE /shortcut/{id} -> 405" || no "DELETE /shortcut/{id} -> $D"

echo "11) Метки (теги) подгружаются"
TAGS=$(curl -s "${AUTH[@]}" "$BASE/tags/" | py "import sys,json;print(','.join(x['name'] for x in json.load(sys.stdin)['data']))")
echo "$TAGS" | grep -q "promo" && ok "GET /tags/ содержит 'promo'" || no "GET /tags/ -> '$TAGS'"

echo "12) Статистика ссылки"
SB=$(curl -s "${AUTH[@]}" "$BASE/shortcut/$SID/statistics?days=7")
LEN=$(echo "$SB" | py "import sys,json;print(len(json.load(sys.stdin)['data'][0]['byDay']))")
[ "$LEN" = 7 ] && ok "GET /shortcut/{id}/statistics byDay=7" || no "byDay=$LEN"

echo "13) Статистика кампании"
CS=$(curl -s "${AUTH[@]}" "$BASE/campaign/$CID/statistics")
LC=$(echo "$CS" | py "import sys,json;print(json.load(sys.stdin)['data'][0]['linksCount'])")
[ "$LC" -ge 1 ] && ok "GET /campaign/{id}/statistics linksCount=$LC" || no "linksCount=$LC"

echo "14) Заблокированная ссылка (демо-данные)"
B=$(curl -s "${AUTH[@]}" "$BASE/shortcuts/" | py "import sys,json;print(len([x for x in json.load(sys.stdin)['data'] if x['status']=='blocked' and x.get('blockReason')]))")
[ "$B" -ge 1 ] && ok "есть blocked-ссылка с причиной ($B)" || no "blocked-ссылок с причиной нет"
BCODE=$(curl -s "${AUTH[@]}" "$BASE/shortcuts/" | py "import sys,json;d=[x['shortcut'] for x in json.load(sys.stdin)['data'] if x['status']=='blocked'];print(d[0] if d else '')")
if [ -n "$BCODE" ]; then
  BR=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/s/$BCODE")
  [ "$BR" != 302 ] && ok "blocked /s/$BCODE не редиректит ($BR)" || no "blocked /s/$BCODE редиректит (302)"
fi

echo "15) Редактирование кампании (name/description)"
curl -s -o /dev/null "${AUTH[@]}" -X PATCH "$BASE/campaign/$CID" -d "{\"name\":\"$NAME (изм)\",\"description\":\"тест\"}"
NEWNAME=$(curl -s "${AUTH[@]}" "$BASE/campaigns/" | py "import sys,json;d=[x for x in json.load(sys.stdin)['data'] if x['campaignId']=='$CID'];print(d[0]['name'] if d else '')")
[ "$NEWNAME" = "$NAME (изм)" ] && ok "name обновлён" || no "name=$NEWNAME"

echo
echo "======================"
echo "PASS=$pass  FAIL=$fail"
[ "$fail" = 0 ] && echo ">>> ВСЁ ЗЕЛЁНОЕ" || echo ">>> ЕСТЬ FAIL"
