
from uuid import UUID
from typing import Annotated
from fastapi import APIRouter, Request, status, Header

from app.services.base.utils import HeaderAlias

from app.libs.nestorlog import nlog
from app.services.redis_service import redis_service
from app.libs.auth import validate_permissions
from app.libs.auth.token import token_info

from app.schemas.base.response_schemas import (
    ResponseDetail,
    ResponseInfo,
    SuccessfulResponse
)
from app.schemas.shortcut_schemas import (
    PublicShortcutCreateBody,
    UrlSafetyCheckBody,
)
from app.schemas.shortcut_response_schemas import (
    ResponsePublicShortcut,
    ResponseUrlSafety,
    ResponseQrCode,
)

from app.services.shortcut_service import shortcut_service
from app.services.security_service import security_service

from app.exceptions.main_exceptions import NotFoundException
from app.exceptions.shortcut_exceptions import ShortcutNotFound


router = APIRouter(tags=["Публичные короткие ссылки (фронтенд)"])


@router.post(
    "/public/shortcut/",
    status_code=status.HTTP_201_CREATED,
    response_model=ResponsePublicShortcut,
    response_model_exclude_none=True,
    summary="Создать короткую ссылку без авторизации",
)
@nlog
async def create_public_shortcut(
    request: Request,
    data: PublicShortcutCreateBody,
) -> ResponsePublicShortcut:
    result = await shortcut_service.create_public_item(
        request=request,
        url=data.url,
    )
    return ResponsePublicShortcut(
        detail=ResponseDetail(
            code="OK",
            message="Короткая ссылка создана",
        ),
        data=[result],
        info=ResponseInfo(),
    )


@router.post(
    "/public/check-url/",
    response_model=ResponseUrlSafety,
    response_model_exclude_none=True,
    summary="Проверить URL на безопасность",
)
@nlog
async def check_url_safety(
    request: Request,
    data: UrlSafetyCheckBody,
) -> ResponseUrlSafety:
    result = security_service.check_url(data.url)
    return ResponseUrlSafety(
        detail=ResponseDetail(
            code="OK",
            message="Проверка выполнена",
        ),
        data=[result],
        info=ResponseInfo(),
    )


@router.get(
    "/public/qr/{shortcut_code}",
    response_model=ResponseQrCode,
    response_model_exclude_none=True,
    summary="Получить QR-код для короткой ссылки",
)
@nlog
async def get_qr_code(
    request: Request,
    shortcut_code: str,
) -> ResponseQrCode:
    cached = await redis_service.get_shortcut(shortcut_code)

    if cached is None:
        raise ShortcutNotFound

    if cached.get("status") != "active":
        raise ShortcutNotFound

    result = shortcut_service.build_qr_result(shortcut_code)
    return ResponseQrCode(
        detail=ResponseDetail(
            code="OK",
            message="QR-код сформирован",
        ),
        data=[result],
        info=ResponseInfo(),
    )


# ---------------------------------------------------------
# Сохранение гостевой ссылки после авторизации
# ---------------------------------------------------------
@router.post(
    "/shortcut/{shortcut_code}/claim",
    status_code=status.HTTP_200_OK,
    response_model=SuccessfulResponse,
    response_model_exclude_none=True,
    summary="Сохранить публичную ссылку после авторизации",
)
@nlog
@validate_permissions()
async def claim_public_shortcut(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
    shortcut_code: str,
) -> SuccessfulResponse:

    token = token_info(request)

    account_id = token.account_id
    user_id = token.user_id

    try:
        result = await shortcut_service.claim_public_shortcut(
            request=request,
            project_id=project_id,
            shortcut_code=shortcut_code,
            account_id=account_id,
            user_id=user_id,
        )

    except NotFoundException:
        raise ShortcutNotFound

    return SuccessfulResponse(
        detail=ResponseDetail(
            code="OK",
            message="Публичная ссылка сохранена в реестре",
        ),
        data=[result],
        info=ResponseInfo(),
    )
