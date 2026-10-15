from uuid import UUID

from fastapi import Request

from app.config import settings

from app.schemas.shortcut_schemas import (
    RegistryShortcut,
    RegistryCampaign,
)

from app.services.base.registry.items import ItemsService


# Сколько объектов каждого типа просматриваем
# при сборке списка меток.
TAGS_SCAN_LIMIT = 200


class TagService:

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
    # Сводный список меток (тегов)
    # ---------------------------------------------------------

    async def get_tags(
        self,
        request: Request,
        project_id: UUID,
        account_id: UUID = None,
        limit: int = 200,
    ) -> list[dict]:

        counts: dict[str, int] = {}

        sources = (
            (
                self.shortcuts_service,
                RegistryShortcut.SHORTCUT,
            ),
            (
                self.campaigns_service,
                RegistryCampaign.CAMPAIGN,
            ),
        )

        for service, object_type in sources:
            result = await service.items(
                request=request,
                project_id=project_id,
                account_id=account_id,
                check_account=account_id is not None,
                check_user=False,
                limit=limit,
                active_records=True,
                object_type=object_type,
            )

            for item in result.get("results") or []:
                for tag in (item.get("data") or {}).get(
                    "tags"
                ) or []:
                    name = str(tag).strip()

                    if not name:
                        continue

                    counts[name] = counts.get(name, 0) + 1

        return [
            {"name": name, "count": count}
            for name, count in sorted(counts.items())
        ]


tag_service = TagService()
