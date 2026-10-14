from app.exceptions.main_exceptions import NotFoundException
from app.services.redis_service import redis_service


class RedirectService:

    async def resolve_target(
        self,
        shortcut_code: str,
    ) -> str:

        # Получаем короткую ссылку из Redis
        cached = await redis_service.get_shortcut(shortcut_code)

        if cached is None:
            raise NotFoundException

        # Проверяем, что ссылка активна
        if cached.get("status") != "active":
            raise NotFoundException

        # Получаем целевой URL
        target = cached.get("target")

        if not target:
            raise NotFoundException

        # Ссылка существует и активна —
        # засчитываем переход
        await redis_service.increment_clicks(shortcut_code)

        return target


redirect_service = RedirectService()