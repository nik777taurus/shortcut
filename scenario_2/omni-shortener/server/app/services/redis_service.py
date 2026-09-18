import json

from redis.asyncio import Redis

from app.config import settings


class RedisService:

    PUBLIC_SHORTCUT_TTL_SECONDS = 48 * 60 * 60

    def __init__(self):
        self.redis = Redis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
        )

    @staticmethod
    def _key(shortcut_code: str) -> str:
        return f"shortcut:{shortcut_code}"

    @staticmethod
    def _clicks_key(shortcut_code: str) -> str:
        return f"clicks:{shortcut_code}"

    # ---------------------------------------------------------
    # Временная гостевая ссылка
    # ---------------------------------------------------------

    async def save_temporary_shortcut(
        self,
        shortcut_code: str,
        target: str,
    ) -> None:

        value = {
            "target": target,
            "status": "active",
            "temporary": True,
        }

        await self.redis.set(
            self._key(shortcut_code),
            json.dumps(value),
            ex=self.PUBLIC_SHORTCUT_TTL_SECONDS,
        )

    # ---------------------------------------------------------
    # Постоянный Fast Track cache
    # ---------------------------------------------------------

    async def save_permanent_cache(
        self,
        shortcut_code: str,
        target: str,
    ) -> None:

        value = {
            "target": target,
            "status": "active",
            "temporary": False,
        }

        # TTL здесь НЕТ.
        await self.redis.set(
            self._key(shortcut_code),
            json.dumps(value),
        )

    # ---------------------------------------------------------
    # Получение ссылки
    # ---------------------------------------------------------

    async def get_shortcut(
        self,
        shortcut_code: str,
    ) -> dict | None:

        value = await self.redis.get(
            self._key(shortcut_code)
        )

        if value is None:
            return None

        return json.loads(value)

    # ---------------------------------------------------------
    # Удаление ссылки
    # ---------------------------------------------------------

    async def delete_shortcut(
        self,
        shortcut_code: str,
    ) -> None:

        await self.redis.delete(
            self._key(shortcut_code)
        )

    # ---------------------------------------------------------
    # Счётчик переходов
    # ---------------------------------------------------------

    async def increment_clicks(
        self,
        shortcut_code: str,
    ) -> int:

        clicks = await self.redis.incr(
            self._clicks_key(shortcut_code)
        )

        return int(clicks)

    async def get_clicks(
        self,
        shortcut_code: str,
    ) -> int:

        clicks = await self.redis.get(
            self._clicks_key(shortcut_code)
        )

        if clicks is None:
            return 0

        return int(clicks)

    async def delete_clicks(
        self,
        shortcut_code: str,
    ) -> None:

        await self.redis.delete(
            self._clicks_key(shortcut_code)
        )

    async def close(self) -> None:
        await self.redis.aclose()


redis_service = RedisService()
