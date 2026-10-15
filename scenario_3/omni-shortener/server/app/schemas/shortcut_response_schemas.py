from app.schemas.base.response_schemas import SuccessfulResponse

from app.schemas.shortcut_schemas import (
    ShortcutFullBody,
    CampaignFullBody,
    PublicLinkData,
    UrlSafetyResult,
    QrCodeResult,
    StatisticsFullBody,
    TagFullBody,
)


class ResponseShortcut(SuccessfulResponse):
    data: list[ShortcutFullBody]


class ResponseCampaign(SuccessfulResponse):
    data: list[CampaignFullBody]


class ResponseStatistics(SuccessfulResponse):
    data: list[StatisticsFullBody]


class ResponseTag(SuccessfulResponse):
    data: list[TagFullBody]


class ResponsePublicShortcut(SuccessfulResponse):
    data: list[PublicLinkData]


class ResponseUrlSafety(SuccessfulResponse):
    data: list[UrlSafetyResult]


class ResponseQrCode(SuccessfulResponse):
    data: list[QrCodeResult]
