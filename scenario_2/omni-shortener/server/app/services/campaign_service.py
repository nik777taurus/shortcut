from uuid import UUID, uuid4

from fastapi import Request

from app.config import settings

from app.schemas.shortcut_schemas import (
    RegistryShortcut,
    RegistryCampaign,
    CampaignFullBody,
)

from app.services.base.registry.items import ItemsService
from app.services.base.utils import (
    get_account,
    generate_object_code,
)
from app.services.redis_service import redis_service

from app.exceptions.main_exceptions import NotFoundException


UNSET = object()


class CampaignService:

    def __init__(self, base_registry_url: str = None):
        self.base_registry_url = (
            base_registry_url
            or settings.SERVICE_REGISTRY_URL
        )

        self.items_service = ItemsService(
            single_name=RegistryCampaign.CAMPAIGN,
            plural_name=RegistryCampaign.CAMPAIGNS,
            base_registry_url=self.base_registry_url,
        )

        # Нужен для подсчёта ссылок и переходов по кампании.
        self.shortcuts_service = ItemsService(
            single_name=RegistryShortcut.SHORTCUT,
            plural_name=RegistryShortcut.SHORTCUTS,
            base_registry_url=self.base_registry_url,
        )

    # ---------------------------------------------------------
    # Registry -> frontend
    # ---------------------------------------------------------

    def _serialize_campaign(
        self,
        raw: dict,
        links_count: int = 0,
        total_clicks: int = 0,
    ) -> CampaignFullBody:

        data = raw.get("data", {})
        meta = raw.get("meta", {})

        created_date = raw.get("created_date")
        modified_date = raw.get("modified_date")

        if not created_date:
            raise NotFoundException

        if not modified_date:
            modified_date = created_date

        status = meta.get("status", "active")

        if status not in ("active", "paused", "finished"):
            status = "active"

        return CampaignFullBody(
            campaignId=raw["id"],
            name=data.get("name") or "",
            description=data.get("description"),
            status=status,
            tags=data.get("tags") or [],
            linksCount=links_count,
            totalClicks=total_clicks,
            createdAt=created_date,
            modifiedAt=modified_date,
        )

    # ---------------------------------------------------------
    # Счётчики кампании
    # ---------------------------------------------------------

    async def _get_counters(
        self,
        request: Request,
        project_id: UUID,
        campaign_id: UUID,
        account_id: UUID = None,
    ) -> tuple[int, int]:

        result = await self.shortcuts_service.items(
            request=request,
            project_id=project_id,
            account_id=account_id,
            check_account=account_id is not None,
            check_user=False,
            active_records=True,
            object_type=RegistryShortcut.SHORTCUT,
            data__campaign_id=str(campaign_id),
        )

        links = result.get("results") or []

        total_clicks = 0

        for item in links:
            code = (item.get("data") or {}).get("shortcut")

            if code:
                total_clicks += await redis_service.get_clicks(
                    code
                )

        return len(links), total_clicks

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
        status_filter: str | None = None,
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
            active_records=True,
            object_type=RegistryCampaign.CAMPAIGN,
        )

        campaigns = []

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

        for item in result.get("results", []):
            links_count, total_clicks = await self._get_counters(
                request,
                project_id,
                item["id"],
                account_id=item.get("account_id"),
            )

            campaign = self._serialize_campaign(
                item,
                links_count=links_count,
                total_clicks=total_clicks,
            )

            if normalized_search:
                if normalized_search not in campaign.name.lower():
                    continue

            if normalized_status:
                if campaign.status != normalized_status:
                    continue

            campaigns.append(campaign)

        reverse = sort_order.lower() == "desc"

        if sort_by in ("createdAt", "created_date"):
            campaigns.sort(
                key=lambda item: item.createdAt,
                reverse=reverse,
            )

        elif sort_by in ("linksCount", "links_count"):
            campaigns.sort(
                key=lambda item: item.linksCount,
                reverse=reverse,
            )

        elif sort_by in ("totalClicks", "total_clicks"):
            campaigns.sort(
                key=lambda item: item.totalClicks,
                reverse=reverse,
            )

        return {
            "count": len(campaigns),
            "total": len(campaigns),
            "next": result.get("next"),
            "previous": result.get("previous"),
            "results": campaigns,
        }

    # ---------------------------------------------------------
    # Одна кампания
    # ---------------------------------------------------------

    async def get_item(
        self,
        request: Request,
        project_id: UUID,
        campaign_id: UUID,
        account_id: UUID = None,
        check_account: bool = True,
    ) -> CampaignFullBody:

        result = await self.items_service.get(
            request=request,
            object_id=campaign_id,
            project_id=project_id,
            account_id=account_id,
            check_account=check_account,
            check_user=False,
            active_records=True,
        )

        if (
            result.get("object_type")
            != RegistryCampaign.CAMPAIGN
        ):
            raise NotFoundException

        links_count, total_clicks = await self._get_counters(
            request,
            project_id,
            campaign_id,
            account_id=result.get("account_id"),
        )

        return self._serialize_campaign(
            result,
            links_count=links_count,
            total_clicks=total_clicks,
        )

    # ---------------------------------------------------------
    # Создание кампании
    # ---------------------------------------------------------

    async def create_item(
        self,
        request: Request,
        project_id: UUID,
        name: str,
        description: str | None = None,
        tags: list[str] | None = None,
        account_id: UUID = None,
        user_id: UUID = None,
    ) -> CampaignFullBody:

        campaign_id = uuid4()

        object_code = generate_object_code(
            project_id,
            get_account(account_id),
            str(campaign_id),
        )

        item = await self.items_service.create(
            request=request,
            object_id=campaign_id,
            object_type=RegistryCampaign.CAMPAIGN,
            object_code=object_code,
            data={
                "name": name,
                "description": description,
                "tags": tags or [],
            },
            meta={"status": "active"},
            project_id=project_id,
            account_id=account_id,
            user_id=user_id,
        )

        return self._serialize_campaign(item)

    # ---------------------------------------------------------
    # Изменение кампании
    # ---------------------------------------------------------

    async def update_item(
        self,
        request: Request,
        project_id: UUID,
        campaign_id: UUID,
        name: str | None = None,
        description: str | None | object = UNSET,
        tags: list[str] | None | object = UNSET,
        account_id: UUID = None,
        user_id: UUID = None,
        check_account: bool = True,
    ) -> CampaignFullBody:

        updated_data = {}

        if name is not None:
            updated_data["name"] = name

        if description is not UNSET:
            updated_data["description"] = description

        if tags is not UNSET:
            updated_data["tags"] = tags

        result = await self.items_service.patch(
            request=request,
            object_id=campaign_id,
            project_id=project_id,
            account_id=account_id,
            user_id=user_id,
            check_account=check_account,
            check_user=False,
            data=updated_data,
        )

        links_count, total_clicks = await self._get_counters(
            request,
            project_id,
            campaign_id,
            account_id=result.get("account_id") or account_id,
        )

        return self._serialize_campaign(
            result,
            links_count=links_count,
            total_clicks=total_clicks,
        )

    # ---------------------------------------------------------
    # Смена статуса кампании
    # ---------------------------------------------------------

    async def set_status(
        self,
        request: Request,
        project_id: UUID,
        campaign_id: UUID,
        status: str,
        account_id: UUID = None,
        user_id: UUID = None,
        check_account: bool = True,
    ) -> dict:

        # Статус кампании храним в meta (как у ссылок).
        return await self.items_service.set_status(
            request=request,
            object_id=campaign_id,
            project_id=project_id,
            account_id=account_id,
            user_id=user_id,
            check_account=check_account,
            check_user=False,
            status=status,
            change_code=False,
        )

    # ---------------------------------------------------------
    # Удаление кампании
    # ---------------------------------------------------------

    async def delete_item(
        self,
        request: Request,
        project_id: UUID,
        campaign_id: UUID,
        account_id: UUID = None,
        user_id: UUID = None,
        check_account: bool = True,
    ) -> dict:

        return await self.items_service.delete(
            request=request,
            object_id=campaign_id,
            project_id=project_id,
            account_id=account_id,
            user_id=user_id,
            check_account=check_account,
            check_user=False,
            change_code=False,
        )


campaign_service = CampaignService()
