# Короткие ссылки

FastAPI-сервис сокращения ссылок: короткие ссылки, кампании, метки (теги)
и статистика переходов.

Сервис проектируется как единый бэкенд для всех трёх сценариев продукта.
В текущей версии реализована серверная часть сценария 2/3 (кампании, метки,
статусы ссылок, статистика), структура рассчитана на дальнейшее включение
остальных сценариев.

Для постоянного хранения используется внешний Registry (`SERVICE_REGISTRY_URL`).
Redis используется для быстрого редиректа, счётчиков переходов и временных
публичных ссылок. Fast Track — отдельный сервис для перехода по коротким ссылкам.

## Локальный запуск

1. Создать `.env`:

```bash
cp .env.example .env
```

Для локального запуска без авторизации:

```env
AUTH_ENABLED=false
```

2. Поднять сервисы через Docker Compose:

```bash
docker compose -f compose.local.yml up --build
```

После запуска:

- Shortcut API: `http://localhost:8000`
- Swagger (документация): `http://localhost:8000/docs`
- Fast Track: `http://localhost:8001`
- Fast Track Swagger: `http://localhost:8001/docs`
- Redis: `localhost:6379`

Swagger доступен на каждом билде отдельной ссылкой (`/docs`).

## Формат ответов

Все ответы приходят в едином конверте:

```json
{
  "detail": { "code": "OK", "message": "Короткие ссылки получены" },
  "data": [],
  "info": { "api_version": "0.1.0", "count": 10, "total": 10, "page": 1, "page_size": 20 }
}
```

- `detail.code`, `detail.message` — статус операции (`OK` при успехе);
- `data` — массив объектов; даже одиночный объект приходит массивом из одного
  элемента;
- `info` — служебные поля и пагинация (`count`, `total`, `page`, `page_size`),
  присутствуют не во всех ответах.

При ошибке приходит только `detail`:

```json
{ "detail": { "code": "BAD_REQUEST", "message": "Field required" } }
```

## Авторизация и токенизация

Все авторизованные запросы принимают два заголовка:

- `Authorization: Bearer <access_token>` — токен платформы;
- `Project-ID: <UUID>` — идентификатор проекта (обязателен).

Проверка токена включается в `.env`:

```env
AUTH_ENABLED=true
AUTH_PATH=./auth.yml
JWT_ALGORITHM=RS256
ACCESS_TOKEN_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----"
```

Для локального запуска без авторизации достаточно `AUTH_ENABLED=false` — тогда
заголовки не проверяются (удобно при отладке фронта).

Токен выпускается сервисом авторизации платформы по схеме server-to-server и
живёт ограниченное время (порядка 1 часа). По истечении запрашивается новый тем
же способом:

```bash
curl -X POST "https://api.users.skroy.ru/auth/token" \
  -H "Project-ID: <PROJECT_ID>" \
  -F "username=<USERNAME>" \
  -F "password=<PASSWORD>"
```

В ответе приходит `access_token` — он подставляется в заголовок `Authorization`
при последующих запросах:

```bash
curl "http://localhost:8000/shortcuts/" \
  -H "Authorization: Bearer <access_token>" \
  -H "Project-ID: <PROJECT_ID>"
```

## Публичные маршруты

- `POST /public/shortcut/` — создать короткую ссылку без авторизации
- `POST /public/check-url/` — проверить URL
- `GET /public/qr/{code}` — получить QR-код
- `GET /s/{code}` — перейти по короткой ссылке через Fast Track

## Авторизованные маршруты

Короткие ссылки:

- `GET /shortcuts/` — список (фильтры: `search`, `status_filter`,
  `campaign_id`, `tag`, `created_after`, `created_before`, `sort_by`, `sort_order`)
- `GET /shortcut/{id}`
- `POST /shortcut/`
- `PATCH /shortcut/{id}`
- `PATCH /shortcut/{id}/status` — включить/выключить (`active` / `inactive`)
- `GET /shortcut/{id}/statistics` — статистика переходов (`days`, по умолчанию 30)

Кампании:

- `GET /campaigns/` — список (фильтры: `search`, `sort_by`, `sort_order`)
- `GET /campaign/{id}`
- `POST /campaign/`
- `PATCH /campaign/{id}`
- `GET /campaign/{id}/statistics` — статистика переходов (`days`, по умолчанию 30)

Метки (теги):

- `GET /tags/` — сводный список меток, используемых в ссылках и кампаниях

Ссылки и кампании не удаляются: при необходимости ссылку можно выключить
(`inactive`).

## Статусы ссылки

- `active` — включена;
- `inactive` — выключена пользователем;
- `blocked` — заблокирована модератором; причина приходит в поле `blockReason`.

## Статистика

Статистика считается по счётчикам Redis (обновляются при переходе через
Fast Track). Отдаётся `total` (всего переходов), `unique` (в MVP совпадает с
`total` — отдельный учёт уникальных переходов не ведётся) и `byDay` —
разбивка по дням. Для кампании дополнительно приходит `linksCount`.
