# Локальное демо: сервис коротких ссылок (сценарии 2 и 3)

Демо серверной части (ссылки + кампании) с подключёнными клиентами. Поднимается
**одной командой**, работает без доступа к внешним реестрам и без токенов платформы.
Подходит для локального показа и для передачи коллегам.

По умолчанию стартует **сценарий 2** (реестр ссылок). Сценарий 3 (кампании, UTM,
аналитика) — тот же бэкенд, другой экран — запускается флагом `--scenario 3`
(PowerShell: `-Scenario 3`).

## Быстрый старт

**Windows (PowerShell):**
```powershell
cd ~\shortlink-demo
powershell -ExecutionPolicy Bypass -File .\start.ps1            # сценарий 2
powershell -ExecutionPolicy Bypass -File .\start.ps1 -Scenario 3  # сценарий 3
```

**Linux / macOS / Git Bash / WSL2:**
```bash
cd ~/shortlink-demo
./start.sh                  # сценарий 2
./start.sh --scenario 3     # сценарий 3
```

Откроется:
- Фронт:  http://localhost:5173
- API/Swagger: http://localhost:8000/docs
- Заглушка реестра: http://localhost:8080

Скрипт сам: поднимает docker-стек, ждёт готовности, заливает демо-данные, если база
пустая, генерирует фронту `.env.local` из секретов и стартует vite.

Остановить (Windows — `.\stop.ps1`):
```bash
./stop.sh            # данные сохраняются
./stop.sh --purge    # вместе с данными (volume'ы удаляются)
```

Проверка сквозного сценария (21 проверка; Windows — `.\verify.ps1`):
```bash
./verify.sh
```

> Первый запуск `./start.sh` собирает docker-образы (может занять минуту);
> дальше запуск быстрый за счёт кэша слоёв.

## Требования
- docker + docker compose v2
- node/npm (для фронта)
- **Windows:** достаточно PowerShell (встроен) — `start.ps1`/`stop.ps1`/`verify.ps1`
  не требуют bash и python. В Docker Desktop → **Settings → Resources → File sharing**
  добавь диск с проектом (например `C:\`) и перезапусти Docker.
- **Linux/macOS/Git Bash:** `python3` (для `verify.sh`/`seed_demo.sh`).

## Полезные команды
```bash
./start.sh --scenario 3  # сценарий 3 (кампании/UTM/аналитика); Windows: .\start.ps1 -Scenario 3
./start.sh --no-front    # только бэкенд (без vite);   Windows: .\start.ps1 -NoFront
./start.sh --reseed      # перезалить демо-данные;     Windows: .\start.ps1 -Reseed
bash demo/tools/seed_demo.sh     # только сид;        Windows: powershell -File .\demo\tools\seed.ps1
docker compose -f demo/compose.yml logs -f api   # логи API
```

## Что внутри
```
shortlink-demo/
├── start.sh / start.ps1 / stop.sh / stop.ps1 / verify.sh / verify.ps1
├── README.md / ПРОВЕРКА.md / ПЕРЕДАЧА.md / ИНСТРУКЦИЯ_фронт.md
├── demo/
│   ├── compose.yml          стек: redis, registry(заглушка), api, gateway, fast-track
│   ├── Dockerfile.registry  образ для заглушки реестра
│   ├── gateway.py           маршрут /s/* -> fast-track, остальное -> api; + CORS
│   ├── registry_app.py      заглушка внешнего реестра (хранение в /data/registry.json)
│   ├── frontend-demo.patch  сцепка фронта с API (авто-применяется, если потерялась)
│   ├── secrets/             токен и ключи демо (token.txt, private/public_key.pem, api.env)
│   └── tools/
│       ├── make_token.py    перегенерировать токен/ключи и api.env
│       ├── seed_demo.sh     демо-данные (9 ссылок / 4 кампании, клики)
│       └── seed.ps1         то же для Windows (без python)
└── client/                  исходники фронта и сервера (сценарии 1, 2, 3)
```

Порты: api 8000, фронт 5173, реестр-заглушка 8080, fast-track 8001, redis 6379.

## Данные и состояние
- Ссылки и кампании — в заглушке реестра, клики — в redis. Оба хранилища вынесены в
  docker-volume (`registry-data`, `redis-data`), поэтому демо-данные **переживают**
  `stop.sh`/`start.sh`. Полный сброс — `./stop.sh --purge`.
- Демо-токен (`demo/secrets/token.txt`) подписан локальным ключом и валиден ~30 дней.
  Если истёк: `python3 demo/tools/make_token.py` (перевыпустит токен, ключи и api.env).
- Фронту нужен `.env.local` (`VITE_API_URL`, `VITE_DEMO_TOKEN`, `VITE_PROJECT_ID`) —
  `start.sh` пишет его сам из секретов.

## Передача коллеге (два способа)

**A. Образы + код демо (без git-репозитория).** Достаточно отдать папку `shortlink-demo`
и три docker-образа:
```bash
docker save shortcut-demo-api:latest shortcut-demo-registry:latest \
  shortcut-demo-fast-track:latest -o demo-images.tar
```
У получателя:
```bash
docker load -i demo-images.tar
./start.sh
```
(Или залить образы в реестр и заменить `image:` в `demo/compose.yml`.)

**B. Из исходников.** Нужна вся папка `shortlink-demo` (включая `client/` — серверный
код, и `demo/Dockerfile.registry`). `start.sh` сам собирает образы из Dockerfile'ов,
если их нет локально. Требует доступа к реестру пакетов (pip/npm).

## Что показать на демо
Один и тот же живой бэкенд, два экрана:

- **Сценарий 2** (`./start.sh`, по умолчанию) — реестр ссылок: создание/правка
  ссылок, статусы (активна / неактивна / заблокирована с причиной), метки, привязка
  к кампании, счётчик переходов, редирект, статистика (всего / уникальные / по дням).
- **Сценарий 3** (`./start.sh --scenario 3`) — кампании: список кампаний, карточка
  кампании с аналитикой по дням, создание ссылки в кампании с UTM-конструктором.

Удаления нет — ссылку выключают. У кампаний статусов нет. Плюс публичный
сценарий 1 (короткая ссылка + редирект).

**Отдельный пункт — токенизация.** Вход построен на JWT (RS256): права берутся из токена
Центра пользователей, сервис их проверяет. В демо токен выпускается локально тем же
форматом (`demo/tools/make_token.py`), потому что учётной записи Омни пока нет. На демо
об этом рассказываем отдельно.
