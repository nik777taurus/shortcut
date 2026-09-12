import json

from redis.asyncio import Redis

from app.config import settings


class RedisService:
    def __init__(self):
        self.redis = Redis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
        )

    # ---------------------------------------------------------
    # Redis keys
    # ---------------------------------------------------------

    @staticmethod
    def _key(shortcut_code: str) -> str:
        return f"shortcut:{shortcut_code}"

    @staticmethod
    def _clicks_key(shortcut_code: str) -> str:
        return f"clicks:{shortcut_code}"

    # ---------------------------------------------------------
    # Временная публичная ссылка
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
            ex=settings.PUBLIC_SHORTCUT_TTL_SECONDS,
        )

    # ---------------------------------------------------------
    # Постоянный кэш Fast Track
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
    # Удаление ссылки из кэша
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
        """
        Увеличивает количество переходов по ссылке на 1.

        Redis INCR атомарный, поэтому одновременные переходы
        не должны приводить к потере счётчика.
        """
        clicks = await self.redis.incr(
            self._clicks_key(shortcut_code)
        )

        return int(clicks)

    async def get_clicks(
        self,
        shortcut_code: str,
    ) -> int:
        """
        Возвращает количество переходов.
        Если переходов ещё не было, возвращает 0.
        """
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
        """
        Удаляет счётчик переходов.
        """
        await self.redis.delete(
            self._clicks_key(shortcut_code)
        )

    # ---------------------------------------------------------
    # Закрытие Redis
    # ---------------------------------------------------------

    async def close(self) -> None:
        await self.redis.aclose()


redis_service = RedisService()
