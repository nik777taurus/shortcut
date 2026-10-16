#!/usr/bin/env bash
# Запуск демо коротких ссылок.
#   bash start.sh                  # сценарий 2 (реестр ссылок) — по умолчанию
#   bash start.sh --scenario 3     # сценарий 3 (кампании, UTM, аналитика)
#   bash start.sh --reseed         # перезалить демо-данные
#   bash start.sh --no-front       # только бэкенд, без фронта (vite)
set -uo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
DEMO="$ROOT/demo"
COMPOSE="$DEMO/compose.yml"
BASE="http://localhost:8000"

SCENARIO=2
RESEED=0
NO_FRONT=0
while [ $# -gt 0 ]; do
  case "$1" in
    --reseed) RESEED=1; shift ;;
    --no-front) NO_FRONT=1; shift ;;
    --scenario=2) SCENARIO=2; shift ;;
    --scenario=3) SCENARIO=3; shift ;;
    --scenario) SCENARIO="${2:-2}"; shift 2 ;;
    -h|--help) sed -n '2,6p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Неизвестный аргумент: $1"; exit 2 ;;
  esac
done

if [ -n "${CLIENT:-}" ]; then :; elif [ "$SCENARIO" = 3 ]; then
  CLIENT="$ROOT/client/scenario_3/omni-shortener/client"
else
  CLIENT="$ROOT/client/scenario_2/omni-shortener/client"
fi

py(){ python3 -c "$1"; }

echo "== 1/4  Демо-бэкенд (docker compose) =="
if ! docker image inspect shortcut-demo-api:latest >/dev/null 2>&1 \
  || ! docker image inspect shortcut-demo-registry:latest >/dev/null 2>&1 \
  || ! docker image inspect shortcut-demo-fast-track:latest >/dev/null 2>&1; then
  echo "  образов нет — собираю (нужен доступ к сети)..."
  docker compose -f "$COMPOSE" build || { echo "  ОШИБКА: не удалось собрать образы"; exit 1; }
fi
docker compose -f "$COMPOSE" up -d

echo "== 2/4  Ждём готовности API и реестра =="
api=""
for _ in $(seq 1 60); do
  api=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/docs" 2>/dev/null || true)
  reg=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8080/ 2>/dev/null || true)
  [ "$api" = 200 ] && [ "$reg" = 200 ] && break
  sleep 1
done
if [ "$api" != 200 ]; then
  echo "  ОШИБКА: сервисы не поднялись. Последние логи:"
  docker compose -f "$COMPOSE" logs --tail 20
  exit 1
fi

echo "== 3/4  Демо-данные =="
TOKEN=$(tr -d '\n' < "$DEMO/secrets/token.txt")
PROJECT=11111111-1111-1111-1111-111111111111
count=$(curl -s -H "Authorization: Bearer $TOKEN" -H "Project-ID: $PROJECT" \
  "$BASE/shortcuts/?page_size=100" | py "import sys,json;print(len(json.load(sys.stdin).get('data',[])))" 2>/dev/null || echo 0)
count=${count:-0}
if [ "$RESEED" = 1 ] || [ "$count" = 0 ]; then
  bash "$DEMO/tools/seed_demo.sh"
else
  echo "  уже есть $count ссылок (перезалить: --reseed)"
fi

if [ "$NO_FRONT" = 1 ]; then
  echo "== 4/4  Фронт пропущен (--no-front) =="
  echo
  echo "Готово. API: $BASE/docs   Реестр: http://localhost:8080"
  exit 0
fi

echo "== 4/4  Фронтенд (vite) =="
if [ ! -d "$CLIENT" ]; then
  echo "  ОШИБКА: нет папки фронта: $CLIENT"; exit 1
fi

# если сцепка фронта с API потерялась (например, сбросили worktree) — вернём патчем
if [ ! -f "$CLIENT/src/services/api/index.ts" ] && [ -f "$DEMO/frontend-demo.patch" ]; then
  echo "  сцепка фронта отсутствует — применяю frontend-demo.patch..."
  ( cd "$ROOT/client" && git apply "$DEMO/frontend-demo.patch" ) \
    || { echo "  ОШИБКА: не удалось применить патч (правился вручную?)"; exit 1; }
fi

if [ ! -d "$CLIENT/node_modules" ]; then
  echo "  node_modules нет — запускаю npm install..."
  ( cd "$CLIENT" && npm install ) || { echo "  npm install упал"; exit 1; }
fi

# .env.local генерируем из секретов демо, чтобы не расходились токены
cat > "$CLIENT/.env.local" <<EOF
VITE_API_URL=$BASE
VITE_DEMO_TOKEN=$TOKEN
VITE_PROJECT_ID=$PROJECT
EOF

if curl -s -o /dev/null http://localhost:5173/ 2>/dev/null; then
  echo "  порт 5173 уже занят (вероятно, старый vite) — сначала: bash $ROOT/stop.sh"
  exit 1
fi

( cd "$CLIENT" && setsid nohup npm run dev -- --port 5173 --strictPort </dev/null >"$ROOT/.demo-frontend.log" 2>&1 & echo $! >"$ROOT/.demo-frontend.pid" ; disown ) </dev/null >/dev/null 2>&1

for _ in $(seq 1 30); do
  [ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:5173/ 2>/dev/null)" = 200 ] && break
  sleep 1
done

if [ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:5173/ 2>/dev/null)" != 200 ]; then
  echo "  ВНИМАНИЕ: фронт не ответил на http://localhost:5173"
  if [ -f "$ROOT/.demo-frontend.log" ]; then
    echo "  --- .demo-frontend.log (хвост) ---"
    tail -20 "$ROOT/.demo-frontend.log" | sed 's/^/  /'
  fi
  if grep -q 'native binding' "$ROOT/.demo-frontend.log" 2>/dev/null; then
    echo "  Похоже на баг npm с платформенными зависимостями (rolldown). Исправление:"
    echo "    rm -rf \"$CLIENT/node_modules\" && (cd \"$CLIENT\" && npm install)   # затем снова: bash start.sh"
  fi
fi

echo
echo "======================================================"
echo " Демо поднято:"
echo "   Сценарий: $SCENARIO"
echo "   Фронт:  http://localhost:5173"
echo "   API:    $BASE/docs"
echo "   Реестр: http://localhost:8080"
echo " Проверка:  bash $ROOT/verify.sh"
echo " Стоп:      bash $ROOT/stop.sh"
echo "======================================================"
