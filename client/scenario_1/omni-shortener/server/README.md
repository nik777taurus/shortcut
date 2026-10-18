# Короткие ссылки

FastAPI-сервис сокращения ссылок.

Для постоянного хранения используется внешний Registry (`SERVICE_REGISTRY_URL`).
Redis используется для временного хранения и быстрого редиректа.
Fast Track — отдельный сервис для перехода по коротким ссылкам.

## Локальный запуск

1. Установить зависимости:

```bash
pip install -r requirements.txt
```

2. Создать `.env`:

```bash
cp .env.example .env
```

Для локального запуска без авторизации:

```env
AUTH_ENABLED=false
```

3. Запустить проект через Docker Compose:

```bash
docker compose -f compose.local.yml up --build
```

После запуска:

- Shortcut API: `http://localhost:8000`
- Swagger: `http://localhost:8000/docs`
- Fast Track: `http://localhost:8001`
- Fast Track Swagger: `http://localhost:8001/docs`
- Redis: `localhost:6379`

## Публичные маршруты

- `POST /public/shortcut/` — создать короткую ссылку без авторизации
- `POST /public/check-url/` — проверить URL
- `GET /public/qr/{code}` — получить QR-код
- `GET /s/{code}` — перейти по короткой ссылке через Fast Track

## Авторизованный CRUD

- `GET /shortcuts/`
- `GET /shortcut/{id}`
- `POST /shortcut/`
- `PATCH /shortcut/{id}`
- `DELETE /shortcut/{id}`

Для авторизованных запросов используются `Authorization` и `Project-ID`.

Постоянные ссылки хранятся в Registry, Redis используется для быстрого доступа и временных публичных ссылок.