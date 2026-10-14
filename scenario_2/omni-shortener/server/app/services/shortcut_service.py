from uuid import UUID, uuid4
from datetime import datetime, timezone
from urllib.parse import quote, urlparse

from fastapi import Request

from app.config import settings
from app.libs.base62 import hex_to_base62

from app.schemas.shortcut_schemas import (
    RegistryShortcut,
    RegistryCampaign,
    ShortcutCompression,
    ShortcutFullBody,
    PublicLinkData,
)

from app.services.base.registry.items import ItemsService
from app.services.base.utils import (
    get_account,
    get_project,
    generate_object_code,
)

from app.services.redis_service import redis_service
from app.services.security_service import security_service

from app.exceptions.main_exceptions import (
    DeletedException,
    NotFoundException,
)
from app.exceptions.shortcut_exceptions import UrlBlockedException


UNSET = object()


class ShortcutService:

    def __init__(self, base_registry_url: str = None):
        self.base_registry_url = (
            base_registry_url
            or settings.SERVICE_REGISTRY_URL
        )

        self.items_service = ItemsService(
            single_name=RegistryShortcut.SHORTCUT,
            plural_name=RegistryShortcut.SHORTCUTS,
            base_registry_url=self.base_registry_url,
        )

        # Сервис нужен, чтобы подтянуть название кампании ссылки.
        self.campaigns_service = ItemsService(
            single_name=RegistryCampaign.CAMPAIGN,
            plural_name=RegistryCampaign.CAMPAIGNS,
            base_registry_url=self.base_registry_url,
        )

    # ---------------------------------------------------------
    # QR
    # ---------------------------------------------------------

    def build_qr_result(
        self,
        shortcut_code: str,
    ) -> dict:

        short_url = self._build_short_url_full(
            shortcut_code
        )

        qr_url = (
            "https://api.qrserver.com/v1/create-qr-code/"
            f"?size=300x300&data="
            f"{quote(short_url, safe='')}"
        )

        return {
            "shortcut": shortcut_code,
            "shortUrl": short_url,
            "qrImageUrl": qr_url,
        }

    # ---------------------------------------------------------
    # Registry -> frontend
    # ---------------------------------------------------------

    def _serialize_shortlink(
        self,
        raw: dict,
        campaign_name: str | None = None,
    ) -> ShortcutFullBody:

        data = raw.get("data", {})
        meta = raw.get("meta", {})

        shortcut_code = data.get("shortcut")
        created_date = raw.get("created_date")
        modified_date = raw.get("modified_date")

        if not shortcut_code:
            raise NotFoundException

        if not created_date:
            raise NotFoundException

        if not modified_date:
            modified_date = created_date

        short_url = self._build_short_url(
            shortcut_code
        )

        qr_result = self.build_qr_result(
            shortcut_code
        )

        # Для MVP постоянная ссылка не имеет срока действия.
        # Статус для frontend: active / inactive.
        # inactive == ссылка выключена пользователем (data.enabled=False)
        # либо удалена в Registry (meta.status=inactive).
        status = "active"

        if (
            data.get("enabled") is False
            or meta.get("status") == "inactive"
        ):
            status = "inactive"

        return ShortcutFullBody(
            shortcutId=raw["id"],
            title=data.get("title") or "",
            target=data.get("target") or "",
            description=data.get("description"),
            shortUrl=short_url,
            shortcut=shortcut_code,
            status=status,
            qrImageUrl=qr_result["qrImageUrl"],
            clicksCount=0,
            createdAt=created_date,
            modifiedAt=modified_date,
            tags=data.get("tags") or [],
            campaignId=data.get("campaign_id"),
            campaign=campaign_name,
        )

    # ---------------------------------------------------------
    # Название кампании ссылки
    # ---------------------------------------------------------

    async def _resolve_campaign_name(
        self,
        request: Request,
        project_id: UUID,
        campaign_id,
    ) -> str | None:

        if not campaign_id:
            return None

        try:
            result = await self.campaigns_service.get(
                request=request,
                object_id=UUID(str(campaign_id)),
                project_id=project_id,
                check_account=False,
                check_user=False,
                active_records=True,
            )

        except Exception:
            return None

        return (result.get("data") or {}).get("name")

    # ---------------------------------------------------------
    # Список
    # ---------------------------------------------------------

    async def get_list(
        self,
        request: Request,
        project_id: UUID,
        account_id: UUID = None,
        limit: int = None,
        offset: int = None,
        search: str | None = None,
        created_after: datetime | None = None,
        created_before: datetime | None = None,
        status_filter: str | None = None,
        campaign_id: UUID | None = None,
        tag: str | None = None,
        sort_by: str | None = None,
        sort_order: str = "desc",
    ) -> dict:

        result = await self.items_service.items(
            request=request,
            project_id=project_id,
            account_id=account_id,
            check_account=account_id is not None,
            check_user=False,
            limit=limit,
            offset=offset,
            created_after=created_after,
            created_before=created_before,
            active_records=True,
            object_type=RegistryShortcut.SHORTCUT,
        )

        shortcuts = []

        normalized_search = (
            search.strip().lower()
            if search
            else None
        )

        normalized_status = (
            status_filter.strip().lower()
            if status_filter
            else None
        )

        normalized_tag = (
            tag.strip().lower()
            if tag
            else None
        )

        for item in result.get("results", []):
            campaign_name = await self._resolve_campaign_name(
                request,
                project_id,
                (item.get("data") or {}).get("campaign_id"),
            )

            shortcut = self._serialize_shortlink(
                item,
                campaign_name=campaign_name,
            )

            # Поиск по названию
            if normalized_search:
                title = shortcut.title.lower()

                if normalized_search not in title:
                    continue

            # Фильтр по статусу
            if normalized_status:
                if shortcut.status != normalized_status:
                    continue

            # Фильтр по кампании
            if campaign_id:
                if str(shortcut.campaignId) != str(campaign_id):
                    continue

            # Фильтр по метке
            if normalized_tag:
                if normalized_tag not in [
                    t.lower() for t in shortcut.tags
                ]:
                    continue

            # Количество переходов
            shortcut.clicksCount = (
                await redis_service.get_clicks(
                    shortcut.shortcut
                )
            )

            shortcuts.append(shortcut)

        # -------------------------------------------------
        # Сортировка
        # -------------------------------------------------

        reverse = sort_order.lower() == "desc"

        if sort_by in (
            "createdAt",
            "created_date",
        ):
            shortcuts.sort(
                key=lambda item: item.createdAt,
                reverse=reverse,
            )

        elif sort_by in (
            "clicksCount",
            "clicks_count",
        ):
            shortcuts.sort(
                key=lambda item: item.clicksCount,
                reverse=reverse,
            )

        elif sort_by == "status":
            shortcuts.sort(
                key=lambda item: item.status,
                reverse=reverse,
            )

        return {
            "count": len(shortcuts),
            "total": len(shortcuts),
            "next": result.get("next"),
            "previous": result.get("previous"),
            "results": shortcuts,
        }

    # ---------------------------------------------------------
    # Одна ссылка
    # ---------------------------------------------------------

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

        if (
            result.get("object_type")
            != RegistryShortcut.SHORTCUT
        ):
            raise NotFoundException

        campaign_name = await self._resolve_campaign_name(
            request,
            project_id,
            (result.get("data") or {}).get("campaign_id"),
        )

        shortcut = self._serialize_shortlink(
            result,
            campaign_name=campaign_name,
        )

        shortcut.clicksCount = (
            await redis_service.get_clicks(
                shortcut.shortcut
            )
        )

        return shortcut

    # ---------------------------------------------------------
    # Создание постоянной ссылки
    # ---------------------------------------------------------

    async def create_item(
        self,
        request: Request,
        project_id: UUID,
        title: str,
        target: str,
        description: str | None = None,
        tags: list[str] | None = None,
        campaign_id: UUID | None = None,
        shortcut_id: UUID | None = None,
        compression: ShortcutCompression = (
            ShortcutCompression.FULL
        ),
        shortcut: str | None = None,
        account_id: UUID = None,
        user_id: UUID = None,
    ) -> dict:

        if shortcut_id is None:
            shortcut_id = uuid4()

        raw_id = str(shortcut_id).replace(
            "-",
            "",
        )

        if compression == ShortcutCompression.FULL:
            shortcut_value = hex_to_base62(
                raw_id[:8]
            )
        else:
            shortcut_value = shortcut

        if not shortcut_value:
            raise ValueError(
                "Не удалось сформировать короткий код"
            )

        object_data = {
            "title": title,
            "target": target,
            "compression": compression.value,
            "shortcut": shortcut_value,
        }

        if description is not None:
            object_data["description"] = description

        if tags:
            object_data["tags"] = tags

        if campaign_id is not None:
            object_data["campaign_id"] = str(campaign_id)

        object_data["enabled"] = True

        meta = {
            "status": "active",
        }

        object_code = generate_object_code(
            project_id,
            get_account(account_id),
            shortcut_value,
        )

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

        # Постоянная ссылка хранится в Registry.
        # В Redis держим кэш для быстрого Fast Track redirect.
        # TTL для постоянной ссылки НЕ устанавливаем.
        await redis_service.save_permanent_cache(
            shortcut_code=shortcut_value,
            target=target,
        )

        return {
            "shortcutId": shortcut_id,
            "shortUrl": self._build_short_url(
                shortcut_value
            ),
            "shortcut": shortcut_value,
            "status": "active",
        }

    # ---------------------------------------------------------
    # Изменение ссылки
    # ---------------------------------------------------------

    async def update_item(
        self,
        request: Request,
        project_id: UUID,
        shortcut_id: UUID,
        title: str | None = None,
        target: str | None = None,
        description: str | None | object = UNSET,
        tags: list[str] | None | object = UNSET,
        campaign_id: UUID | None | object = UNSET,
        account_id: UUID = None,
        user_id: UUID = None,
        check_account: bool = True,
    ) -> dict:

        current_item = await self.get_item(
            request=request,
            project_id=project_id,
            shortcut_id=shortcut_id,
            account_id=account_id,
            check_account=check_account,
        )

        updated_data = {}

        if title is not None:
            updated_data["title"] = title

        if target is not None:
            updated_data["target"] = target

        if description is not UNSET:
            updated_data["description"] = description

        if tags is not UNSET:
            updated_data["tags"] = tags

        if campaign_id is not UNSET:
            updated_data["campaign_id"] = (
                str(campaign_id)
                if campaign_id is not None
                else None
            )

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

        # Если target изменился,
        # сразу обновляем Fast Track cache.
        if target is not None:
            await redis_service.save_permanent_cache(
                shortcut_code=current_item.shortcut,
                target=target,
            )

        return result

    # ---------------------------------------------------------
    # Смена статуса ссылки (активна/неактивна)
    # ---------------------------------------------------------

    async def set_status(
        self,
        request: Request,
        project_id: UUID,
        shortcut_id: UUID,
        status: str,
        account_id: UUID = None,
        user_id: UUID = None,
        check_account: bool = True,
    ) -> dict:

        # Берём объект без учёта active_records,
        # чтобы уметь включать уже выключенную ссылку.
        current = await self.items_service.get(
            request=request,
            object_id=shortcut_id,
            project_id=project_id,
            account_id=account_id,
            check_account=check_account,
            check_user=False,
            active_records=False,
        )

        if (
            current.get("object_type")
            != RegistryShortcut.SHORTCUT
        ):
            raise NotFoundException

        data = current.get("data") or {}
        shortcut_code = data.get("shortcut")
        target = data.get("target")

        if not shortcut_code:
            raise NotFoundException

        enabled = status == "active"

        result = await self.items_service.patch(
            request=request,
            object_id=shortcut_id,
            project_id=project_id,
            account_id=account_id,
            user_id=user_id,
            check_account=check_account,
            check_user=False,
            data={"enabled": enabled},
        )

        # Выключенную ссылку убираем из Fast Track кэша,
        # при включении — возвращаем.
        if not enabled:
            await redis_service.delete_shortcut(
                shortcut_code
            )

        elif target:
            await redis_service.save_permanent_cache(
                shortcut_code=shortcut_code,
                target=target,
            )

        return result

    # ---------------------------------------------------------
    # Удаление ссылки
    # ---------------------------------------------------------

    async def delete_item(
        self,
        request: Request,
        project_id: UUID,
        shortcut_id: UUID,
        account_id: UUID = None,
        user_id: UUID = None,
        check_account: bool = True,
    ) -> dict:

        current_item = await self.get_item(
            request=request,
            project_id=project_id,
            shortcut_id=shortcut_id,
            account_id=account_id,
            check_account=check_account,
        )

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

        # Удаляем Fast Track cache.
        await redis_service.delete_shortcut(
            current_item.shortcut
        )

        return result

    # ---------------------------------------------------------
    # Public helpers
    # ---------------------------------------------------------

    def _public_project_id(self) -> UUID:
        return get_project(
            settings.PUBLIC_PROJECT_ID
        )

    def _build_short_url(
        self,
        shortcut_code: str,
    ) -> str:

        host = settings.SHORTCUT_BASE_HOST.rstrip(
            "/"
        )

        prefix = (
            settings.SHORTCUT_REDIRECT_PREFIX
            .strip("/")
        )

        if prefix:
            return (
                f"{host}/{prefix}/"
                f"{shortcut_code}"
            )

        return f"{host}/{shortcut_code}"

    def _build_short_url_full(
        self,
        shortcut_code: str,
    ) -> str:

        return (
            f"https://"
            f"{self._build_short_url(shortcut_code)}"
        )

    def _title_from_url(
        self,
        url: str,
    ) -> str:

        hostname = (
            urlparse(url).hostname
            or "link"
        )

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
            created_iso = (
                created_at
                .astimezone(timezone.utc)
                .isoformat()
            )

        elif created_at:
            created_iso = str(created_at)

        else:
            created_iso = (
                datetime.now(timezone.utc)
                .isoformat()
            )

        return PublicLinkData(
            shortUrl=self._build_short_url(
                shortcut_code
            ),
            originalUrl=original_url,
            createdAt=created_iso,
            isSecure=is_secure,
            shortcut_id=shortcut_id,
            shortcut=shortcut_code,
            securityScore=security_score,
        )

    # ---------------------------------------------------------
    # Создание временной гостевой ссылки
    # ---------------------------------------------------------

    async def create_public_item(
        self,
        request: Request,
        url: str,
    ) -> PublicLinkData:

        safety = security_service.check_url(
            url
        )

        if safety.isBlocked:
            raise UrlBlockedException(
                safety.reasons[0]
                if safety.reasons
                else (
                    "Ссылка заблокирована "
                    "из-за соображений безопасности."
                )
            )

        shortcut_id = uuid4()

        raw_id = str(shortcut_id).replace(
            "-",
            "",
        )

        shortcut_code = hex_to_base62(
            raw_id[:8]
        )

        # Публичная ссылка существует в Redis 48 часов.
        # Сам TTL задаётся в RedisService.
        await redis_service.save_temporary_shortcut(
            shortcut_code=shortcut_code,
            target=url,
        )

        return self.to_public_link_data(
            shortcut_code=shortcut_code,
            original_url=url,
            created_at=datetime.now(
                timezone.utc
            ),
            is_secure=safety.isSafe,
            shortcut_id=shortcut_id,
            security_score=safety.score,
        )

    # ---------------------------------------------------------
    # Registry lookup по short code
    # ---------------------------------------------------------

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

        if (
            item.get("object_type")
            and item.get("object_type")
            != RegistryShortcut.SHORTCUT
        ):
            raise NotFoundException

        return self._serialize_shortlink(
            item
        )

    # ---------------------------------------------------------
    # Сохранение гостевой ссылки после авторизации
    # ---------------------------------------------------------

    async def claim_public_shortcut(
        self,
        request: Request,
        project_id: UUID,
        shortcut_code: str,
        account_id: UUID,
        user_id: UUID,
    ) -> dict:

        # Гостевая ссылка пока находится в Redis.
        cached = await redis_service.get_shortcut(
            shortcut_code
        )

        # Если прошло 48 часов,
        # Redis уже удалил её по TTL.
        if cached is None:
            raise NotFoundException

        # Claim разрешён только для гостевой ссылки.
        if not cached.get("temporary"):
            raise ValueError(
                "Короткая ссылка уже сохранена"
            )

        target = cached.get("target")

        if not target:
            raise NotFoundException

        # Сохраняем в Registry,
        # сохраняя ТОТ ЖЕ short code.
        #
        # create_item() после успешного сохранения
        # сам заменит временную Redis-запись
        # на permanent cache без TTL.
        result = await self.create_item(
            request=request,
            project_id=project_id,
            title=self._title_from_url(target),
            target=target,
            description=None,
            compression=ShortcutCompression.PLAIN,
            shortcut=shortcut_code,
            account_id=account_id,
            user_id=user_id,
        )

        return result


shortcut_service = ShortcutService()
