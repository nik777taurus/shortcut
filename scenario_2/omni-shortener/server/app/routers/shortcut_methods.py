from uuid import UUID
from typing import Annotated
from datetime import datetime

from fastapi import APIRouter, Request, Header, Depends, status

from app.libs.auth import validate_permissions
from app.libs.auth.token import token_info
from app.libs.nestorlog import nlog

from app.schemas.base.response_schemas import (
    SuccessfulResponse,
    ResponseDetail,
    ResponseInfo,
)
from app.schemas.base.pagination_schemas import PaginationParams
from app.schemas.shortcut_schemas import (
    ShortcutCreateBody,
    ShortcutUpdateBody,
    ShortcutStatusBody,
)
from app.schemas.shortcut_response_schemas import ResponseShortcut

from app.services.base.utils import HeaderAlias
from app.services.shortcut_service import UNSET, shortcut_service

from app.exceptions.main_exceptions import (
    DeletedException,
    NotFoundException,
)
from app.exceptions.shortcut_exceptions import (
    ShortcutNotFound,
    ShortcutsNotFound,
)


router = APIRouter(
    tags=["Управление короткими ссылками (JWT)"]
)


# ---------------------------------------------------------
# Список коротких ссылок
# ---------------------------------------------------------

@router.get(
    "/shortcuts/",
    response_model=ResponseShortcut,
    response_model_exclude_none=True,
    summary="Получить список коротких ссылок",
)
@nlog
@validate_permissions("GET_SHORTCUTS")
async def get_shortcut_list(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    pagination: Annotated[
        PaginationParams,
        Depends(),
    ],
    search: str | None = None,
    created_after: datetime | None = None,
    created_before: datetime | None = None,
    status_filter: str | None = None,
    campaign_id: UUID | None = None,
    tag: str | None = None,
    sort_by: str | None = None,
    sort_order: str = "desc",
):
    token = token_info(request)
    account_id = token.account_id

    try:
        result = await shortcut_service.get_list(
            request=request,
            project_id=project_id,
            account_id=account_id,
            limit=pagination.limit,
            offset=pagination.offset,
            search=search,
            created_after=created_after,
            created_before=created_before,
            status_filter=status_filter,
            campaign_id=campaign_id,
            tag=tag,
            sort_by=sort_by,
            sort_order=sort_order,
        )

    except NotFoundException:
        raise ShortcutsNotFound

    return ResponseShortcut(
        detail=ResponseDetail(
            code="OK",
            message="Короткие ссылки получены",
        ),
        data=result.get("results", []),
        info=ResponseInfo(
            total=result.get("total", 0),
            count=result.get("count", 0),
            page=pagination.page,
            page_size=pagination.per_page,
        ),
    )


# ---------------------------------------------------------
# Одна короткая ссылка
# ---------------------------------------------------------

@router.get(
    "/shortcut/{shortcut_id}",
    response_model=ResponseShortcut,
    response_model_exclude_none=True,
    summary="Получить короткую ссылку по ID",
)
@nlog
@validate_permissions()
async def get_shortcut(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    shortcut_id: UUID,
):
    token = token_info(request)
    account_id = token.account_id

    try:
        result = await shortcut_service.get_item(
            request=request,
            project_id=project_id,
            shortcut_id=shortcut_id,
            account_id=account_id,
        )

    except NotFoundException:
        raise ShortcutNotFound

    return ResponseShortcut(
        detail=ResponseDetail(
            code="OK",
            message="Короткая ссылка получена",
        ),
        data=[result],
        info=ResponseInfo(),
    )


# ---------------------------------------------------------
# Создание постоянной короткой ссылки
# ---------------------------------------------------------

@router.post(
    "/shortcut/",
    status_code=status.HTTP_201_CREATED,
    response_model=SuccessfulResponse,
    response_model_exclude_none=True,
    summary="Создать постоянную короткую ссылку",
)
@nlog
@validate_permissions()
async def create_shortcut(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    data: ShortcutCreateBody,
) -> SuccessfulResponse:

    token = token_info(request)

    account_id = token.account_id
    user_id = token.user_id

    result = await shortcut_service.create_item(
        request=request,
        project_id=project_id,
        title=data.title,
        target=data.target,
        description=data.description,
        tags=data.tags,
        campaign_id=data.campaign_id,
        account_id=account_id,
        user_id=user_id,
    )

    return SuccessfulResponse(
        detail=ResponseDetail(
            code="OK",
            message="Короткая ссылка создана",
        ),
        data=[result],
        info=ResponseInfo(),
    )


# ---------------------------------------------------------
# Изменение короткой ссылки
# ---------------------------------------------------------

@router.patch(
    "/shortcut/{shortcut_id}",
    response_model=SuccessfulResponse,
    response_model_exclude_none=True,
    summary="Изменить короткую ссылку",
)
@nlog
@validate_permissions()
async def update_shortcut(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    shortcut_id: UUID,
    data: ShortcutUpdateBody,
) -> SuccessfulResponse:

    token = token_info(request)

    account_id = token.account_id
    user_id = token.user_id

    try:
        await shortcut_service.update_item(
            request=request,
            project_id=project_id,
            shortcut_id=shortcut_id,
            title=data.title,
            target=data.target,
            description=(
                data.description
                if "description" in data.model_fields_set
                else UNSET
            ),
            tags=(
                data.tags
                if "tags" in data.model_fields_set
                else UNSET
            ),
            campaign_id=(
                data.campaign_id
                if "campaign_id" in data.model_fields_set
                else UNSET
            ),
            account_id=account_id,
            user_id=user_id,
        )

    except NotFoundException:
        raise ShortcutNotFound

    return SuccessfulResponse(
        detail=ResponseDetail(
            code="OK",
            message="Короткая ссылка изменена",
        ),
        info=ResponseInfo(),
    )


# ---------------------------------------------------------
# Смена статуса короткой ссылки
# ---------------------------------------------------------

@router.patch(
    "/shortcut/{shortcut_id}/status",
    response_model=SuccessfulResponse,
    response_model_exclude_none=True,
    summary="Включить/выключить короткую ссылку",
)
@nlog
@validate_permissions()
async def set_shortcut_status(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    shortcut_id: UUID,
    data: ShortcutStatusBody,
) -> SuccessfulResponse:

    token = token_info(request)

    account_id = token.account_id
    user_id = token.user_id

    try:
        await shortcut_service.set_status(
            request=request,
            project_id=project_id,
            shortcut_id=shortcut_id,
            status=data.status,
            account_id=account_id,
            user_id=user_id,
        )

    except NotFoundException:
        raise ShortcutNotFound

    except DeletedException:
        raise ShortcutNotFound

    return SuccessfulResponse(
        detail=ResponseDetail(
            code="OK",
            message="Статус короткой ссылки изменён",
        ),
        info=ResponseInfo(),
    )


# ---------------------------------------------------------
# Удаление короткой ссылки
# ---------------------------------------------------------

@router.delete(
    "/shortcut/{shortcut_id}",
    status_code=status.HTTP_200_OK,
    response_model=SuccessfulResponse,
    response_model_exclude_none=True,
    summary="Удалить короткую ссылку",
)
@nlog
@validate_permissions()
async def delete_shortcut(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    shortcut_id: UUID,
) -> SuccessfulResponse:

    token = token_info(request)

    account_id = token.account_id
    user_id = token.user_id

    try:
        await shortcut_service.delete_item(
            request=request,
            project_id=project_id,
            shortcut_id=shortcut_id,
            account_id=account_id,
            user_id=user_id,
        )

    except NotFoundException:
        raise ShortcutNotFound

    except DeletedException:
        pass

    return SuccessfulResponse(
        detail=ResponseDetail(
            code="OK",
            message="Короткая ссылка удалена",
        ),
        info=ResponseInfo(),
    )


