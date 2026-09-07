from uuid import UUID
from typing import Annotated
from datetime import datetime

from fastapi import APIRouter, Request, Header, Depends, status

from app.config import settings

from app.libs.auth import validate_permissions
from app.libs.auth.token import token_info
from app.libs.nestorlog import nlog

from app.schemas.base.response_schemas import SuccessfulResponse, ResponseDetail, ResponseInfo
from app.schemas.base.pagination_schemas import PaginationParams
from app.schemas.shortcut_schemas import ShortcutBody, ShortcutCreateBody
from app.schemas.shortcut_response_schemas import ResponseShortcut

from app.services.base.utils import HeaderAlias
from app.services.shortcut_service import UNSET, shortcut_service

from app.exceptions.main_exceptions import DeletedException, NotFoundException
from app.exceptions.shortcut_exceptions import ShortcutNotFound, ShortcutsNotFound


router = APIRouter(tags=["Управление и просмотр коротких ссылок"])


@router.get("/shortcuts/", response_model=ResponseShortcut, response_model_exclude_none=True, summary='Вывести список коротких ссылок')
@nlog
@validate_permissions('GET_SHORTCUTS')
async def get_shortcut_list(
    request: Request,
    project_id: Annotated[UUID, Header(alias=HeaderAlias.PROJECT_ID)],
    pagination: Annotated[PaginationParams, Depends()],
    created_after: datetime | None = None,
    created_before: datetime | None = None,
    modified_after: datetime | None = None,
    modified_before: datetime | None = None,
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
            created_after=created_after,
            created_before=created_before,
            modified_after=modified_after,
            modified_before=modified_before,
        )
    except NotFoundException:
        raise ShortcutsNotFound

    response = ResponseShortcut(
        detail=ResponseDetail(
            code='OK',
            message='Короткие ссылки получены'
        ),
        data=result.get("results", []),
        info=ResponseInfo(
            total=result.get("total", 0),
            count=result.get("count", 0),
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

    response = ResponseShortcut(
        detail=ResponseDetail(
            code='OK',
            message='Короткая ссылка получена'
        ),
        data=[result],
        info=ResponseInfo(),
    )
    return response


@router.post('/shortcut/', status_code=status.HTTP_201_CREATED, response_model=SuccessfulResponse, response_model_exclude_none=True, summary='Создать короткую ссылку')
@nlog
@validate_permissions
async def create_shortcut(
    request: Request,
    project_id: Annotated[UUID, Header(alias=HeaderAlias.PROJECT_ID)],
    data: ShortcutCreateBody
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
        shortcut_id=data.shortcut_id,
        compression=data.compression,
        shortcut=data.shortcut,
        account_id=account_id,
        user_id=user_id,
    )

    return SuccessfulResponse(
        detail=ResponseDetail(
            code='OK',
            message='Короткая ссылка создана'
        ),
        data=[result],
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
            description=data.description if "description" in data.model_fields_set else UNSET,
            account_id=account_id,
            user_id=user_id,
        )
    except NotFoundException:
        raise ShortcutNotFound

    return SuccessfulResponse(
        detail=ResponseDetail(
            code='OK',
            message='Короткая ссылка изменена'
        ),
        info=ResponseInfo(),
    )


@router.delete('/shortcut/{shortcut_id}', status_code=status.HTTP_200_OK, response_model=SuccessfulResponse, response_model_exclude_none=True, summary='Удалить короткую ссылку')
@nlog
@validate_permissions
async def delete_shortcut(
    request: Request,
    project_id: Annotated[UUID, Header(alias=HeaderAlias.PROJECT_ID)],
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
            code='OK',
            message='Короткая ссылка удалена'
        ),
        info=ResponseInfo(),
    )