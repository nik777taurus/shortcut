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
    CampaignCreateBody,
    CampaignUpdateBody,
    CampaignStatusBody,
)
from app.schemas.shortcut_response_schemas import ResponseCampaign

from app.services.base.utils import HeaderAlias
from app.services.campaign_service import UNSET, campaign_service

from app.exceptions.main_exceptions import (
    DeletedException,
    NotFoundException,
)
from app.exceptions.shortcut_exceptions import (
    ShortcutNotFound,
    ShortcutsNotFound,
)


router = APIRouter(
    tags=["Управление кампаниями (JWT)"]
)


# ---------------------------------------------------------
# Список кампаний
# ---------------------------------------------------------

@router.get(
    "/campaigns/",
    response_model=ResponseCampaign,
    response_model_exclude_none=True,
    summary="Получить список кампаний",
)
@nlog
@validate_permissions("GET_SHORTCUTS")
async def get_campaign_list(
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
    status_filter: str | None = None,
    sort_by: str | None = None,
    sort_order: str = "desc",
):
    token = token_info(request)
    account_id = token.account_id

    try:
        result = await campaign_service.get_list(
            request=request,
            project_id=project_id,
            account_id=account_id,
            limit=pagination.limit,
            offset=pagination.offset,
            search=search,
            status_filter=status_filter,
            sort_by=sort_by,
            sort_order=sort_order,
        )

    except NotFoundException:
        raise ShortcutsNotFound

    return ResponseCampaign(
        detail=ResponseDetail(
            code="OK",
            message="Кампании получены",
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
# Одна кампания
# ---------------------------------------------------------

@router.get(
    "/campaign/{campaign_id}",
    response_model=ResponseCampaign,
    response_model_exclude_none=True,
    summary="Получить кампанию по ID",
)
@nlog
@validate_permissions()
async def get_campaign(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    campaign_id: UUID,
):
    token = token_info(request)
    account_id = token.account_id

    try:
        result = await campaign_service.get_item(
            request=request,
            project_id=project_id,
            campaign_id=campaign_id,
            account_id=account_id,
        )

    except NotFoundException:
        raise ShortcutNotFound

    return ResponseCampaign(
        detail=ResponseDetail(
            code="OK",
            message="Кампания получена",
        ),
        data=[result],
        info=ResponseInfo(),
    )


# ---------------------------------------------------------
# Создание кампании
# ---------------------------------------------------------

@router.post(
    "/campaign/",
    status_code=status.HTTP_201_CREATED,
    response_model=ResponseCampaign,
    response_model_exclude_none=True,
    summary="Создать кампанию",
)
@nlog
@validate_permissions()
async def create_campaign(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    data: CampaignCreateBody,
) -> ResponseCampaign:

    token = token_info(request)

    account_id = token.account_id
    user_id = token.user_id

    result = await campaign_service.create_item(
        request=request,
        project_id=project_id,
        name=data.name,
        description=data.description,
        tags=data.tags,
        account_id=account_id,
        user_id=user_id,
    )

    return ResponseCampaign(
        detail=ResponseDetail(
            code="OK",
            message="Кампания создана",
        ),
        data=[result],
        info=ResponseInfo(),
    )


# ---------------------------------------------------------
# Изменение кампании
# ---------------------------------------------------------

@router.patch(
    "/campaign/{campaign_id}",
    response_model=ResponseCampaign,
    response_model_exclude_none=True,
    summary="Изменить кампанию",
)
@nlog
@validate_permissions()
async def update_campaign(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    campaign_id: UUID,
    data: CampaignUpdateBody,
) -> ResponseCampaign:

    token = token_info(request)

    account_id = token.account_id
    user_id = token.user_id

    try:
        result = await campaign_service.update_item(
            request=request,
            project_id=project_id,
            campaign_id=campaign_id,
            name=data.name,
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
            account_id=account_id,
            user_id=user_id,
        )

    except NotFoundException:
        raise ShortcutNotFound

    return ResponseCampaign(
        detail=ResponseDetail(
            code="OK",
            message="Кампания изменена",
        ),
        data=[result],
        info=ResponseInfo(),
    )


# ---------------------------------------------------------
# Смена статуса кампании
# ---------------------------------------------------------

@router.patch(
    "/campaign/{campaign_id}/status",
    response_model=SuccessfulResponse,
    response_model_exclude_none=True,
    summary="Сменить статус кампании",
)
@nlog
@validate_permissions()
async def set_campaign_status(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    campaign_id: UUID,
    data: CampaignStatusBody,
) -> SuccessfulResponse:

    token = token_info(request)

    account_id = token.account_id
    user_id = token.user_id

    try:
        await campaign_service.set_status(
            request=request,
            project_id=project_id,
            campaign_id=campaign_id,
            status=data.status,
            account_id=account_id,
            user_id=user_id,
        )

    except (NotFoundException, DeletedException):
        raise ShortcutNotFound

    return SuccessfulResponse(
        detail=ResponseDetail(
            code="OK",
            message="Статус кампании изменён",
        ),
        info=ResponseInfo(),
    )


# ---------------------------------------------------------
# Удаление кампании
# ---------------------------------------------------------

@router.delete(
    "/campaign/{campaign_id}",
    status_code=status.HTTP_200_OK,
    response_model=SuccessfulResponse,
    response_model_exclude_none=True,
    summary="Удалить кампанию",
)
@nlog
@validate_permissions()
async def delete_campaign(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    campaign_id: UUID,
) -> SuccessfulResponse:

    token = token_info(request)

    account_id = token.account_id
    user_id = token.user_id

    try:
        await campaign_service.delete_item(
            request=request,
            project_id=project_id,
            campaign_id=campaign_id,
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
            message="Кампания удалена",
        ),
        info=ResponseInfo(),
    )
