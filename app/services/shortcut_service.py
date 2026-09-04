from uuid import UUID, uuid4
from datetime import datetime

from fastapi import Request

from app.config import settings
from app.libs.base62 import hex_to_base62
from app.schemas.shortcut_schemas import RegistryShortcut, ShortcutCompression, ShortcutFullBody
from app.services.base.registry.items import ItemsService
from app.services.base.utils import get_account, generate_object_code
from app.exceptions.main_exceptions import NotFoundException


class ShortcutService:
    def __init__(self, base_registry_url: str = None):
        self.base_registry_url = base_registry_url or settings.SERVICE_REGISTRY_URL
        self.items_service = ItemsService(
            single_name=RegistryShortcut.SHORTCUT,
            plural_name=RegistryShortcut.SHORTCUTS,
            base_registry_url=self.base_registry_url,
        )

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

        object_code = generate_object_code(project_id, get_account(account_id), shortcut_value)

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
    #   description: str - новое описание (опционально, None удаляет поле)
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
        description: str | None = None,
        account_id: UUID = None,
        user_id: UUID = None,
        check_account: bool = True,
    ) -> dict:
        updated_data = {}
        if title is not None:
            updated_data["title"] = title
        if target is not None:
            updated_data["target"] = target
        if description is not None:
            updated_data["description"] = description
        elif description is None and "description" in updated_data:
            del updated_data["description"]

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

# Глобальный экземпляр сервиса
shortcut_service = ShortcutService()