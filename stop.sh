#!/usr/bin/env bash
# Останавливает демо: фронт (vite) + docker compose.
# Данные сохраняются в volume'ах. Полная очистка: stop.sh --purge
set -uo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
COMPOSE="$ROOT/demo/compose.yml"
PURGE=0
[ "${1:-}" = "--purge" ] && PURGE=1

echo "== Фронт =="
if [ -f "$ROOT/.demo-frontend.pid" ]; then
  PID=$(cat "$ROOT/.demo-frontend.pid")
  # убиваем всю группу процессов (npm + vite)
  kill -- -"$PID" 2>/dev/null || kill "$PID" 2>/dev/null || true
  rm -f "$ROOT/.demo-frontend.pid"
  echo "  остановлен (pid $PID)"
else
  echo "  pid-файла нет"
fi
# подчистим возможные осиротевшие vite этого проекта
pkill -f "omni-shortener/client/node_modules/.bin/vite" 2>/dev/null && echo "  добиты осиротевшие vite" || true

echo "== Docker =="
if [ "$PURGE" = 1 ]; then
  docker compose -f "$COMPOSE" down -v
  echo "  остановлено + данные удалены (--purge)"
else
  docker compose -f "$COMPOSE" down
  echo "  остановлено (данные сохранены)"
fi
