# Короткие ссылки

FastAPI-сервис сокращения ссылок. Persist - внешний Registry (`SERVICE_REGISTRY_URL`), своей PostgreSQL/Redis нет.

## Локальный запуск

1. Python 3.12, зависимости:

```bash
pip install -r requirements.txt
```

2. Конфиг. В репозитории нет `.env` - секреты и адреса окружения. Скопируйте пример:

```bash
cp .env.example .env
```

Обязательно заполните `SERVICE_REGISTRY_URL`. Для JWT нужны `AUTH_PATH`, `JWT_ALGORITHM`, `ACCESS_TOKEN_PUBLIC_KEY` (или `AUTH_ENABLED=false` для локального старта без проверки токена).

3. Запуск:

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Документация API: `http://127.0.0.1:8000/docs`.

## Публичные маршруты (фронтенд)

- `POST /public/shortcut/` - создать короткую ссылку без авторизации
- `POST /public/check-url/` - проверка URL
- `GET /public/qr/{code}` - QR
- `GET /s/{code}` - редирект на исходный URL

Авторизованный CRUD конструктора: `/shortcut*`, заголовки `Authorization` и `Project-ID`.
