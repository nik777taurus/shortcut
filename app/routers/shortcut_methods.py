from uuid import UUID
from typing import Annotated
from datetime import datetime

from fastapi import APIRouter, Request, Header, Depends

from app.config import settings

from app.libs.auth import validate_permissions
from app.libs.nestorlog import nlog, nestor

from app.exceptions.main_exceptions import NotImplementedException

from app.schemas.base.response_schemas import SuccessfulResponse, ResponseDetail, ResponseInfo
from app.schemas.base.pagination_schemas import PaginationParams
from app.schemas.shortcut_schemas import ShortcutBody
from app.schemas.shortcut_response_schemas import ResponseShortcut

from app.services.base.utils import HeaderAlias


router = APIRouter(tags=["Управление и просмотр коротких ссылок"])


@router.get("/shortcuts/", response_model=ResponseShortcut, response_model_exclude_none=True, summary='Вывести список коротких ссылок')
@nlog
@validate_permissions('GET_SHORTCUTS')
async def get_shortcut_list(
    request: Request,
    project_id: Annotated[UUID, Header(alias=HeaderAlias.PROJECT_ID)],
    pagination: Annotated[PaginationParams, Depends()],
    created_after: datetime | None = None,
    created_before: datetime | None = None
):
    raise NotImplementedException

    output = [ {"foo": "bar"} ]

    response = ResponseShortcut(
        detail=ResponseDetail(
            code='OK',
            message='Короткие ссылки получены'
        ),
        data=output,
        info=ResponseInfo(
            total=result.get('total'),
            count=result.get('count'),
            page=pagination.page,
            page_size=pagination.per_page
        ),
    )
    return response


@router.get("/shortcut/{shortcut_id}", response_model=ResponseShortcut, response_model_exclude_none=True, summary='Получить короткую ссылку по ID')
@nlog
@validate_permissions
async def get_shortcut(
    request: Request,
    project_id: Annotated[UUID, Header(alias=HeaderAlias.PROJECT_ID)],
    shortcut_id: UUID
):
    raise NotImplementedException

    per_page = min(per_page, 50)
    offset = (page - 1) * per_page
    limit = per_page

    output = [ {"foo": "bar"} ]

    response = ResponseShortcut(
        detail=ResponseDetail(
            code='OK',
            message='Короткая ссылка получена'
        ),
        data=output,
        info=ResponseInfo(),
    )
    return response


@router.post('/shortcut/', status_code=201, response_model=SuccessfulResponse, response_model_exclude_none=True, summary='Создать короткую ссылку')
@nlog
@validate_permissions
async def create_shortcut(
    request: Request,
    project_id: Annotated[UUID, Header(alias=HeaderAlias.PROJECT_ID)],
    data: ShortcutBody
) -> SuccessfulResponse:
    raise NotImplementedException


    output = {}

    return SuccessfulResponse(
        detail=ResponseDetail(
            code='OK',
            data=output,
            message='Короткая ссылка создана'
        ),
        info=ResponseInfo(),
    )


@router.patch('/shortcut/{shortcut_id}', response_model=SuccessfulResponse, response_model_exclude_none=True, summary='Изменить короткую ссылку')
@nlog
@validate_permissions
async def update_shortcut(
    request: Request,
    project_id: Annotated[UUID, Header(alias=HeaderAlias.PROJECT_ID)],
    shortcut_id: UUID,
    data: ShortcutBody
) -> SuccessfulResponse:
    raise NotImplementedException

    return SuccessfulResponse(
        detail=ResponseDetail(
            code='OK',
            message='Короткая ссылка изменена'
        ),
        info=ResponseInfo(),
    )

