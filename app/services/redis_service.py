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

    @staticmethod
    def _key(shortcut_code: str) -> str:
        return f"shortcut:{shortcut_code}"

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

    async def get_shortcut(self, shortcut_code: str) -> dict | None:
        value = await self.redis.get(
            self._key(shortcut_code)
        )

        if value is None:
            return None

        return json.loads(value)

    async def delete_shortcut(self, shortcut_code: str) -> None:
        await self.redis.delete(
            self._key(shortcut_code)
        )

    async def close(self) -> None:
        await self.redis.aclose()


redis_service = RedisService()
