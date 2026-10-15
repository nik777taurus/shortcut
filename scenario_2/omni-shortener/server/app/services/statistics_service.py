from uuid import UUID
from datetime import datetime, timedelta, timezone

from fastapi import Request

from app.config import settings

from app.schemas.shortcut_schemas import (
    RegistryShortcut,
    RegistryCampaign,
    StatisticsFullBody,
)

from app.services.base.registry.items import ItemsService
from app.services.redis_service import redis_service

from app.exceptions.main_exceptions import NotFoundException


# Период по умолчанию и границы — в днях.
DEFAULT_PERIOD_DAYS = 30


class StatisticsService:

    def __init__(self, base_registry_url: str = None):
        self.base_registry_url = (
            base_registry_url
            or settings.SERVICE_REGISTRY_URL
        )

        self.shortcuts_service = ItemsService(
            single_name=RegistryShortcut.SHORTCUT,
            plural_name=RegistryShortcut.SHORTCUTS,
            base_registry_url=self.base_registry_url,
        )

        self.campaigns_service = ItemsService(
            single_name=RegistryCampaign.CAMPAIGN,
            plural_name=RegistryCampaign.CAMPAIGNS,
            base_registry_url=self.base_registry_url,
        )

    # ---------------------------------------------------------
    # Диапазон дат
    # ---------------------------------------------------------

    @staticmethod
    def _days_range(days: int) -> list[str]:
        today = datetime.now(timezone.utc).date()

        return [
            (today - timedelta(days=offset)).strftime(
                "%Y-%m-%d"
            )
            for offset in range(days - 1, -1, -1)
        ]

    # ---------------------------------------------------------
    # Сбор статистики по набору коротких кодов
    # ---------------------------------------------------------

    async def _collect(
        self,
        shortcut_codes: list[str],
        days: int,
        links_count: int | None = None,
    ) -> StatisticsFullBody:

        date_range = self._days_range(days)

        totals = {day: 0 for day in date_range}
        total = 0

        for code in shortcut_codes:
            total += await redis_service.get_clicks(code)

            for point in await redis_service.get_clicks_by_day(
                code,
                days,
            ):
                totals[point["date"]] = (
                    totals.get(point["date"], 0)
                    + point["value"]
                )

        by_day = [
            {"date": day, "value": totals.get(day, 0)}
            for day in date_range
        ]

        # Уникальные переходы в MVP отдельно не считаем —
        # unique совпадает с total.
        return StatisticsFullBody(
            total=total,
            unique=total,
            byDay=by_day,
            linksCount=links_count,
        )

    # ---------------------------------------------------------
    # Статистика по ссылке
    # ---------------------------------------------------------

    async def get_shortcut_statistics(
        self,
        request: Request,
        project_id: UUID,
        shortcut_id: UUID,
        account_id: UUID = None,
        days: int = DEFAULT_PERIOD_DAYS,
    ) -> StatisticsFullBody:

        raw = await self.shortcuts_service.get(
            request=request,
            object_id=shortcut_id,
            project_id=project_id,
            account_id=account_id,
            check_account=True,
            check_user=False,
            active_records=True,
        )

        if (
            raw.get("object_type")
            != RegistryShortcut.SHORTCUT
        ):
            raise NotFoundException

        code = (raw.get("data") or {}).get("shortcut")

        if not code:
            raise NotFoundException

        return await self._collect([code], days)

    # ---------------------------------------------------------
    # Статистика по кампании
    # ---------------------------------------------------------

    async def get_campaign_statistics(
        self,
        request: Request,
        project_id: UUID,
        campaign_id: UUID,
        account_id: UUID = None,
        days: int = DEFAULT_PERIOD_DAYS,
    ) -> StatisticsFullBody:

        raw = await self.campaigns_service.get(
            request=request,
            object_id=campaign_id,
            project_id=project_id,
            account_id=account_id,
            check_account=True,
            check_user=False,
            active_records=True,
        )

        if (
            raw.get("object_type")
            != RegistryCampaign.CAMPAIGN
        ):
            raise NotFoundException

        result = await self.shortcuts_service.items(
            request=request,
            project_id=project_id,
            account_id=raw.get("account_id"),
            check_account=True,
            check_user=False,
            active_records=True,
            object_type=RegistryShortcut.SHORTCUT,
            data__campaign_id=str(campaign_id),
        )

        links = result.get("results") or []

        codes = [
            (item.get("data") or {}).get("shortcut")
            for item in links
        ]

        codes = [code for code in codes if code]

        return await self._collect(
            codes,
            days,
            links_count=len(links),
        )


statistics_service = StatisticsService()
