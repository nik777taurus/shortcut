#!/usr/bin/env bash
# Реалистичные демо-данные: очистка + кампании + ссылки + клики.
# Запуск:  bash demo/tools/seed_demo.sh
set -u
BASE=${BASE:-http://localhost:8000}
REGISTRY=${REGISTRY:-http://localhost:8080}
DIR=$(cd "$(dirname "$0")/../.." && pwd)
COMPOSE="$DIR/demo/compose.yml"
TOKEN=$(tr -d '\n' < "$DIR/demo/secrets/token.txt")
PROJECT=11111111-1111-1111-1111-111111111111
AUTH=(-H "Authorization: Bearer $TOKEN" -H "Project-ID: $PROJECT" -H "Content-Type: application/json")
py(){ python3 -c "$1"; }

echo "== 1. Очистка =="
curl -s -X POST "$REGISTRY/__reset/" >/dev/null 2>&1 || true
docker compose -f "$COMPOSE" exec -T redis redis-cli FLUSHALL >/dev/null 2>&1 || true
echo "  очищено"

echo "== 2. Кампании =="
declare -A CAMP
create_campaign(){ # name|description|tags
  IFS='|' read -r name desc tags <<< "$1"
  local tagsjson id
  tagsjson=$(py "print(__import__('json').dumps('$tags'.split(',')))")
  id=$(curl -s "${AUTH[@]}" -X POST "$BASE/campaign/" \
    -d "{\"name\":\"$name\",\"description\":\"$desc\",\"tags\":$tagsjson}" \
    | py "import sys,json;print(json.load(sys.stdin)['data'][0]['campaignId'])")
  CAMP["$name"]="$id"
  echo "  + $name"
}
create_campaign "Летняя распродажа 2026|Промо летней коллекции и скидки|summer,promo"
create_campaign "Чёрная пятница|Ноябрьская распродажа|sale,promo"
create_campaign "Веб-семинары Q3|Регистрации на онлайн-встречи|events,webinar"
create_campaign "Привлечение подписчиков|Рост базы email-подписчиков|email,marketing"

echo "== 3. Ссылки =="
seed_clicks(){ # code total
  local code=$1 total=$2 args
  args=$(py "
import datetime
total=int('$total')
days=[datetime.date.today()-datetime.timedelta(days=i) for i in range(7)][::-1]
base,extra=divmod(total,7)
parts=[base+(1 if i<extra else 0) for i in range(7)]
out=[]
for d,v in zip(days,parts):
    out.append('clicks:%s:%s' % ('$code', d.strftime('%Y-%m-%d')))
    out.append(str(v))
print(' '.join(out))
")
  docker compose -f "$COMPOSE" exec -T redis redis-cli MSET $args >/dev/null 2>&1 || true
  docker compose -f "$COMPOSE" exec -T redis redis-cli SET "clicks:$code" "$total" >/dev/null 2>&1 || true
}

create_link(){ # title|target|description|tags|campaign|clicks|status
  IFS='|' read -r title target desc tags campaign clicks status <<< "$1"
  local tagsjson cid payload out code sid
  tagsjson=$(py "print(__import__('json').dumps('$tags'.split(',') if '$tags' else []))")
  if [ -n "$campaign" ]; then cid="\"${CAMP[$campaign]}\""; else cid="null"; fi
  payload="{\"title\":\"$title\",\"target\":\"$target\",\"description\":\"$desc\",\"tags\":$tagsjson,\"campaign_id\":$cid}"
  out=$(curl -s "${AUTH[@]}" -X POST "$BASE/shortcut/" -d "$payload")
  code=$(echo "$out" | py "import sys,json;print(json.load(sys.stdin)['data'][0]['shortcut'])")
  sid=$(echo "$out" | py "import sys,json;print(json.load(sys.stdin)['data'][0]['shortcutId'])")
  seed_clicks "$code" "$clicks"
  if [ "$status" = "inactive" ]; then
    curl -s -o /dev/null "${AUTH[@]}" -X PATCH "$BASE/shortcut/$sid/status" -d '{"status":"inactive"}'
  fi
  if [ "$status" = "blocked" ]; then
    curl -s -o /dev/null -X PATCH "$REGISTRY/shortcut/$sid/" \
      -H 'Content-Type: application/json' \
      -d '{"data":{"blocked":true,"block_reason":"Целевой сайт помечен как вредоносный"},"meta":{"status":"blocked"}}'
    docker compose -f "$COMPOSE" exec -T redis redis-cli DEL "shortcut:$code" >/dev/null 2>&1 || true
  fi
  echo "  + $title  ->  /s/$code  (${clicks} переходов, $status)"
}
create_link "Главный лендинг распродажи|https://shop.omninotice.ru/summer|Летняя коллекция|summer,landing|Летняя распродажа 2026|128|active"
create_link "Партнёрская ссылка|http://malware.example/landing|Ссылка заблокирована модератором|partner||3|blocked"
create_link "Скидка 30% на первый заказ|https://shop.omninotice.ru/promo30|Промокод для новых клиентов|promo,discount|Чёрная пятница|342|active"
create_link "Инструкция по настройке|https://docs.omninotice.ru/setup|Пошаговая настройка сервиса|docs|Веб-семинары Q3|12|inactive"
create_link "Каталог новинок|https://shop.omninotice.ru/new|Новые поступления|catalog|Летняя распродажа 2026|57|active"
create_link "Регистрация на вебинар: аналитика|https://events.omninotice.ru/webinar-analytics|Встреча 15 октября|events,webinar|Веб-семинары Q3|89|active"
create_link "Регистрация на вебинар: маркетинг|https://events.omninotice.ru/webinar-marketing|Встреча 22 октября|events|Веб-семинары Q3|41|active"
create_link "Подписка на рассылку|https://shop.omninotice.ru/subscribe|Рост базы email-подписчиков|email,marketing|Привлечение подписчиков|205|active"
create_link "Telegram-канал|https://t.me/omninotice|Анонсы акций и новостей|social|Привлечение подписчиков|76|active"

echo "== 4. Итог =="
curl -s "${AUTH[@]}" "$BASE/campaigns/?page_size=100" | py "
import sys,json
for c in json.load(sys.stdin)['data']:
    print(f\"  {c['name']:<26} ссылок={c['linksCount']:<3} кликов={c['totalClicks']}\")"
curl -s "${AUTH[@]}" "$BASE/shortcuts/?page_size=100" | py "
import sys,json
d=json.load(sys.stdin)['data']
print(f'  всего ссылок: {len(d)}')
for x in d:
    print(f\"    {x['shortcut']:<7} {x['status']:<9} кликов={x['clicksCount']:<4} {x['title']}\")"
