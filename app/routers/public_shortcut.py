from fastapi import APIRouter, Request, status
from fastapi.responses import RedirectResponse

from app.libs.nestorlog import nlog

from app.schemas.base.response_schemas import ResponseDetail, ResponseInfo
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
    try:
        await shortcut_service.resolve_target(
            request,
            shortcut_code
        )
    except NotFoundException:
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


@router.get(
    "/s/{shortcut_code}",
    summary="Редирект по короткому коду",
    include_in_schema=True,
)
@nlog
async def redirect_shortcut(
    request: Request,
    shortcut_code: str,
):
    try:
        target = await shortcut_service.resolve_target(request, shortcut_code)
    except NotFoundException:
        raise ShortcutNotFound

    return RedirectResponse(url=target, status_code=status.HTTP_302_FOUND)
