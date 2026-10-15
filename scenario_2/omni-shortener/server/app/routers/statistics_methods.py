from uuid import UUID
from typing import Annotated

from fastapi import APIRouter, Request, Header, Query

from app.libs.auth import validate_permissions
from app.libs.auth.token import token_info
from app.libs.nestorlog import nlog

from app.schemas.base.response_schemas import (
    ResponseDetail,
    ResponseInfo,
)
from app.schemas.shortcut_response_schemas import ResponseStatistics

from app.services.base.utils import HeaderAlias
from app.services.statistics_service import statistics_service

from app.exceptions.main_exceptions import NotFoundException
from app.exceptions.shortcut_exceptions import ShortcutNotFound


router = APIRouter(
    tags=["Статистика (JWT)"]
)


# ---------------------------------------------------------
# Статистика по ссылке
# ---------------------------------------------------------

@router.get(
    "/shortcut/{shortcut_id}/statistics",
    response_model=ResponseStatistics,
    response_model_exclude_none=True,
    summary="Статистика переходов по короткой ссылке",
)
@nlog
@validate_permissions()
async def get_shortcut_statistics(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    shortcut_id: UUID,
    days: int = Query(
        default=30,
        ge=1,
        le=365,
        description="Период статистики в днях",
    ),
):
    token = token_info(request)
    account_id = token.account_id

    try:
        result = await statistics_service.get_shortcut_statistics(
            request=request,
            project_id=project_id,
            shortcut_id=shortcut_id,
            account_id=account_id,
            days=days,
        )

    except NotFoundException:
        raise ShortcutNotFound

    return ResponseStatistics(
        detail=ResponseDetail(
            code="OK",
            message="Статистика ссылки получена",
        ),
        data=[result],
        info=ResponseInfo(),
    )


# ---------------------------------------------------------
# Статистика по кампании
# ---------------------------------------------------------

@router.get(
    "/campaign/{campaign_id}/statistics",
    response_model=ResponseStatistics,
    response_model_exclude_none=True,
    summary="Статистика переходов по кампании",
)
@nlog
@validate_permissions()
async def get_campaign_statistics(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    campaign_id: UUID,
    days: int = Query(
        default=30,
        ge=1,
        le=365,
        description="Период статистики в днях",
    ),
):
    token = token_info(request)
    account_id = token.account_id

    try:
        result = await statistics_service.get_campaign_statistics(
            request=request,
            project_id=project_id,
            campaign_id=campaign_id,
            account_id=account_id,
            days=days,
        )

    except NotFoundException:
        raise ShortcutNotFound

    return ResponseStatistics(
        detail=ResponseDetail(
            code="OK",
            message="Статистика кампании получена",
        ),
        data=[result],
        info=ResponseInfo(),
    )
