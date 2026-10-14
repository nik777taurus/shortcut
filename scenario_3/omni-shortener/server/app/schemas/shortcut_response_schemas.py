from app.schemas.base.response_schemas import SuccessfulResponse

from app.schemas.shortcut_schemas import (
    ShortcutFullBody,
    PublicLinkData,
    UrlSafetyResult,
    QrCodeResult,
)


class ResponseShortcut(SuccessfulResponse):
    data: list[ShortcutFullBody]


class ResponsePublicShortcut(SuccessfulResponse):
    data: list[PublicLinkData]


class ResponseUrlSafety(SuccessfulResponse):
    data: list[UrlSafetyResult]


class ResponseQrCode(SuccessfulResponse):
    data: list[QrCodeResult]
