from app.exceptions.main_exceptions import NotFoundException
from app.services.redis_service import redis_service




class RedirectService:
    

    async def resolve_target(
        self,
        shortcut_code: str,
    ) -> str:

        cached = await redis_service.get_shortcut(shortcut_code)

        if cached is None:
            raise NotFoundException

        if cached.get("status") != "active":
            raise NotFoundException

        target = cached.get("target")

        if not target:
            raise NotFoundException

        return target


redirect_service = RedirectService()