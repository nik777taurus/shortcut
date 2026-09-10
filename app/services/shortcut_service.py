from uuid import UUID, uuid4
from datetime import datetime, timezone
from urllib.parse import quote, urlparse
from app.services.redis_service import redis_service

from fastapi import Request


from app.config import settings
from app.libs.base62 import hex_to_base62
from app.schemas.shortcut_schemas import (
    RegistryShortcut,
    ShortcutCompression,
    ShortcutFullBody,
    PublicLinkData,
    QrCodeResult,
)
from app.services.base.registry.items import ItemsService
from app.services.base.utils import get_account, get_project, generate_object_code
from app.services.security_service import security_service
from app.exceptions.main_exceptions import NotFoundException
from app.exceptions.shortcut_exceptions import UrlBlockedException

# Отличие "None" (удалить поле) от "не передано" в PATCH
UNSET = object()


class ShortcutService:
    def __init__(self, base_registry_url: str = None):
        self.base_registry_url = base_registry_url or settings.SERVICE_REGISTRY_URL
        self.items_service = ItemsService(
            single_name=RegistryShortcut.SHORTCUT,
            plural_name=RegistryShortcut.SHORTCUTS,
            base_registry_url=self.base_registry_url,
        )

    def build_qr_result(
        self,
        shortcut_code: str,
    ) -> dict:
        short_url = self._build_short_url_full(shortcut_code)

        qr_url = (
            "https://api.qrserver.com/v1/create-qr-code/"
            f"?size=300x300&data={quote(short_url, safe='')}"
        )

        return {
            "shortcut": shortcut_code,
            "shortUrl": short_url,
            "qrImageUrl": qr_url,
        }

    def _serialize_shortlink(self, raw: dict) -> ShortcutFullBody:
        data = raw.get("data", {})
        meta = raw.get("meta", {})
        return ShortcutFullBody(
            shortcut_id=raw["id"],
            title=data.get("title"),
            description=data.get("description"),
            target=data.get("target"),
            status=meta.get("status"),
            shortcut=data.get("shortcut"),
            created_date=raw.get("created_date"),
            modified_date=raw.get("modified_date"),
        )

    # Возвращает список коротких ссылок с пагинацией и фильтрацией
    # Входные параметры:
    #   request: Request - объект запроса FastAPI
    #   project_id: UUID - ID проекта
    #   account_id: UUID - ID аккаунта (опционально)
    #   limit: int - количество записей на страницу (опционально)
    #   offset: int - смещение от начала списка (опционально)
    #   sort_by: str - поле для сортировки (опционально)
    #   order_by: str - направление сортировки: asc или desc (опционально)
    #   created_after: datetime - фильтр по дате создания (опционально)
    #   created_before: datetime - фильтр по дате создания (опционально)
    #   modified_after: datetime - фильтр по дате изменения (опционально)
    #   modified_before: datetime - фильтр по дате изменения (опционально)
    # Выходные параметры:
    #   dict - словарь с полями count, total, next, previous, results
    async def get_list(
        self,
        request: Request,
        project_id: UUID,
        account_id: UUID = None,
        limit: int = None,
        offset: int = None,
        sort_by: str = None,
        order_by: str = None,
        created_after: datetime = None,
        created_before: datetime = None,
        modified_after: datetime = None,
        modified_before: datetime = None,
    ) -> dict:
        result = await self.items_service.items(
            request=request,
            project_id=project_id,
            account_id=account_id,
            check_account=account_id is not None,
            check_user=False,
            limit=limit,
            offset=offset,
            sort_by=sort_by,
            order_by=order_by,
            created_after=created_after,
            created_before=created_before,
            modified_after=modified_after,
            modified_before=modified_before,
            active_records=True,
            object_type=RegistryShortcut.SHORTCUT,
        )

        if result.get("count", 0) == 0:
            raise NotFoundException

        return {
            "count": result.get("count", 0),
            "total": result.get("total", 0),
            "next": result.get("next"),
            "previous": result.get("previous"),
            "results": [self._serialize_shortlink(item) for item in result.get("results", [])],
        }

    # Получает одну короткую ссылку по ID
    # Входные параметры:
    #   request: Request - объект запроса FastAPI
    #   project_id: UUID - ID проекта
    #   shortcut_id: UUID - ID короткой ссылки
    #   account_id: UUID - ID аккаунта (опционально)
    #   check_account: bool - проверять принадлежность к аккаунту (по умолчанию True)
    # Выходные параметры:
    #   ShortcutFullBody - объект короткой ссылки
    # Исключения:
    #   NotFoundException - если объект не найден или не является короткой ссылкой
    async def get_item(
        self,
        request: Request,
        project_id: UUID,
        shortcut_id: UUID,
        account_id: UUID = None,
        check_account: bool = True,
    ) -> ShortcutFullBody:
        result = await self.items_service.get(
            request=request,
            object_id=shortcut_id,
            project_id=project_id,
            account_id=account_id,
            check_account=check_account,
            check_user=False,
            active_records=True,
        )

        if result.get("object_type") != RegistryShortcut.SHORTCUT:
            raise NotFoundException

        return self._serialize_shortlink(result)

    # Создаёт новую короткую ссылку
    # Входные параметры:
    #   request: Request - объект запроса FastAPI
    #   project_id: UUID - ID проекта
    #   title: str - заголовок короткой ссылки
    #   target: str - адрес для перенаправления
    #   description: str - короткое описание (опционально)
    #   shortcut_id: UUID - ID короткой ссылки (опционально, генерируется при отсутствии)
    #   compression: ShortcutCompression - тип сжатия (по умолчанию FULL)
    #   shortcut: str - значение короткого адреса (обязательно при compression=PLAIN)
    #   account_id: UUID - ID аккаунта (опционально)
    #   user_id: UUID - ID пользователя (опционально)
    # Выходные параметры:
    #   dict - словарь с полями shortcut_id и shortcut
    # Исключения:
    #   DuplicateException - если object_code уже существует (проксируется от реестра)
    async def create_item(
        self,
        request: Request,
        project_id: UUID,
        title: str,
        target: str,
        description: str | None = None,
        shortcut_id: UUID | None = None,
        compression: ShortcutCompression = ShortcutCompression.FULL,
        shortcut: str | None = None,
        account_id: UUID = None,
        user_id: UUID = None,
    ) -> dict:
        if shortcut_id is None:
            shortcut_id = uuid4()

        raw_id = str(shortcut_id).replace("-", "")

        if compression == ShortcutCompression.FULL:
            shortcut_value = hex_to_base62(raw_id[:8])
        else:
            shortcut_value = shortcut

        object_data = {
            "title": title,
            "target": target,
            "compression": compression.value,
            "shortcut": shortcut_value,
        }
        if description is not None:
            object_data["description"] = description

        meta = {"status": "active"}

        object_code = generate_object_code(
            project_id, get_account(account_id), shortcut_value)

        await self.items_service.create(
            request=request,
            object_id=shortcut_id,
            object_type=RegistryShortcut.SHORTCUT,
            object_code=object_code,
            data=object_data,
            meta=meta,
            project_id=project_id,
            account_id=account_id,
            user_id=user_id,
        )

        return {
            "shortcut_id": shortcut_id,
            "shortcut": shortcut_value,
        }

    # Частично обновляет короткую ссылку
    # Входные параметры:
    #   request: Request - объект запроса FastAPI
    #   project_id: UUID - ID проекта
    #   shortcut_id: UUID - ID короткой ссылки
    #   title: str - новый заголовок (опционально)
    #   target: str - новый адрес для перенаправления (опционально)
    #   description: str | None | UNSET - не передано: не менять; None: удалить поле; str: записать
    #   account_id: UUID - ID аккаунта (опционально)
    #   user_id: UUID - ID пользователя (опционально)
    #   check_account: bool - проверять принадлежность к аккаунту (по умолчанию True)
    # Выходные параметры:
    #   dict - обновлённый объект короткой ссылки
    # Исключения:
    #   NotFoundException - если объект не найден или не является короткой ссылкой
    async def update_item(
        self,
        request: Request,
        project_id: UUID,
        shortcut_id: UUID,
        title: str | None = None,
        target: str | None = None,
        description: str | None | object = UNSET,
        account_id: UUID = None,
        user_id: UUID = None,
        check_account: bool = True,
    ) -> dict:
        updated_data = {}
        if title is not None:
            updated_data["title"] = title
        if target is not None:
            updated_data["target"] = target
        if description is not UNSET:
            updated_data["description"] = description

        result = await self.items_service.patch(
            request=request,
            object_id=shortcut_id,
            project_id=project_id,
            account_id=account_id,
            user_id=user_id,
            check_account=check_account,
            check_user=False,
            data=updated_data,
        )

        return result

    # Мягко удаляет короткую ссылку
    # Входные параметры:
    #   request: Request - объект запроса FastAPI
    #   project_id: UUID - ID проекта
    #   shortcut_id: UUID - ID короткой ссылки
    #   account_id: UUID - ID аккаунта (опционально)
    #   user_id: UUID - ID пользователя (опционально)
    #   check_account: bool - проверять принадлежность к аккаунту (по умолчанию True)
    # Выходные параметры:
    #   dict - объект короткой ссылки с обновлённым статусом
    # Исключения:
    #   NotFoundException - если объект не найден
    #   DeletedException - если объект уже удалён
    async def delete_item(
        self,
        request: Request,
        project_id: UUID,
        shortcut_id: UUID,
        account_id: UUID = None,
        user_id: UUID = None,
        check_account: bool = True,
    ) -> dict:
        result = await self.items_service.delete(
            request=request,
            object_id=shortcut_id,
            project_id=project_id,
            account_id=account_id,
            user_id=user_id,
            check_account=check_account,
            check_user=False,
            change_code=True,
        )

        return result

    def _public_project_id(self) -> UUID:
        return get_project(settings.PUBLIC_PROJECT_ID)

    def _build_short_url(self, shortcut_code: str) -> str:
        """Формат без схемы: host/s/code - фронт копирует как https://${shortUrl}."""
        host = settings.SHORTCUT_BASE_HOST.rstrip("/")
        prefix = settings.SHORTCUT_REDIRECT_PREFIX.strip("/")
        if prefix:
            return f"{host}/{prefix}/{shortcut_code}"
        return f"{host}/{shortcut_code}"

    def _build_short_url_full(self, shortcut_code: str) -> str:
        return f"https://{self._build_short_url(shortcut_code)}"

    def _title_from_url(self, url: str) -> str:
        hostname = urlparse(url).hostname or "link"
        return f"Ссылка {hostname}"

    def to_public_link_data(
        self,
        *,
        shortcut_code: str,
        original_url: str,
        created_at: datetime | str | None,
        is_secure: bool,
        shortcut_id: UUID | None = None,
        security_score: int | None = None,
    ) -> PublicLinkData:
        if isinstance(created_at, datetime):
            created_iso = created_at.astimezone(timezone.utc).isoformat()
        elif created_at:
            created_iso = str(created_at)
        else:
            created_iso = datetime.now(timezone.utc).isoformat()

        return PublicLinkData(
            shortUrl=self._build_short_url(shortcut_code),
            originalUrl=original_url,
            createdAt=created_iso,
            isSecure=is_secure,
            shortcut_id=shortcut_id,
            shortcut=shortcut_code,
            securityScore=security_score,
        )

    # Создаёт публичную (гостевую) короткую ссылку для фронтенда
    async def create_public_item(
        self,
        request: Request,
        url: str,
    ) -> PublicLinkData:

        # 1. Проверяем безопасность URL
        safety = security_service.check_url(url)

        if safety.isBlocked:
            raise UrlBlockedException(
                safety.reasons[0]
                if safety.reasons
                else "Ссылка заблокирована из-за соображений безопасности."
            )

        # 2. Генерируем ID и короткий код
        shortcut_id = uuid4()

        raw_id = str(shortcut_id).replace("-", "")
        shortcut_code = hex_to_base62(raw_id[:8])

        # 3. Гостевую ссылку НЕ сохраняем в Registry.
        # Она временно живёт в Redis.
        await redis_service.save_temporary_shortcut(
            shortcut_code=shortcut_code,
            target=url,
        )

        # 4. Возвращаем результат frontend
        return self.to_public_link_data(
            shortcut_code=shortcut_code,
            original_url=url,
            created_at=datetime.now(timezone.utc),
            is_secure=safety.isSafe,
            shortcut_id=shortcut_id,
            security_score=safety.score,
        )

    # Ищет короткую ссылку по коду (data.shortcut) в публичном проекте
    async def get_by_shortcut_code(
        self,
        request: Request,
        shortcut_code: str,
    ) -> ShortcutFullBody:
        project_id = self._public_project_id()

        result = await self.items_service.items(
            request=request,
            project_id=project_id,
            account_id=None,
            check_account=False,
            check_user=False,
            limit=1,
            offset=0,
            active_records=True,
            object_type=RegistryShortcut.SHORTCUT,
            data__shortcut=shortcut_code,
        )

        results = result.get("results") or []
        if not results:
            raise NotFoundException

        item = results[0]
        if item.get("object_type") and item.get("object_type") != RegistryShortcut.SHORTCUT:
            raise NotFoundException

        return self._serialize_shortlink(item)

    # async def resolve_target(
    #     self,
    #     request: Request,
    #     shortcut_code: str,
    # ) -> str:

    #     # 1. FAST TRACK: сначала Redis
    #     cached = await redis_service.get_shortcut(shortcut_code)

    #     if cached is not None:
    #         if cached.get("status") != "active":
    #             raise NotFoundException

    #         target = cached.get("target")

    #         if not target:
    #             raise NotFoundException

    #         return target

        # 2. Cache miss.
        # Значит, возможно, это постоянная ссылка зарегистрированного пользователя.
        item = await self.get_by_shortcut_code(
            request,
            shortcut_code,
        )

        if not item.target:
            raise NotFoundException

        if item.status != "active":
            raise NotFoundException

        # 3. Нашли в Registry -> кладём в Redis
        await redis_service.save_permanent_cache(
            shortcut_code=shortcut_code,
            target=item.target,
        )

        return item.target


# Глобальный экземпляр сервиса
shortcut_service = ShortcutService()
