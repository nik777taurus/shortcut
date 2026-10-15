from uuid import UUID
from datetime import datetime
from enum import StrEnum
from typing import Literal
from urllib.parse import urlparse

from pydantic import BaseModel, Field, field_validator


# ---------------------------------------------------------
# Данные для сохранения в Registry
# ---------------------------------------------------------

class RegistryShortcut(StrEnum):
    SHORTCUT = "shortcut"
    SHORTCUTS = "shortcuts"


# ---------------------------------------------------------
# Методы компрессии
# ---------------------------------------------------------

class ShortcutCompression(StrEnum):
    FULL = "full"
    PLAIN = "plain"


class ShortcutItem(BaseModel):
    id: str
    text: str | None = None
    value: str | None = None


# ---------------------------------------------------------
# Создание постоянной короткой ссылки
# ---------------------------------------------------------

class ShortcutCreateBody(BaseModel):
    """Создание постоянной короткой ссылки."""

    title: str = Field(
        ...,
        description="Название короткой ссылки",
        examples=["Рассылка сентября"],
    )

    target: str = Field(
        ...,
        description="Целевой URL",
        examples=["https://example.com/promo"],
    )

    description: str | None = Field(
        default=None,
        description="Описание короткой ссылки",
        examples=["Ссылка для рекламной рассылки"],
    )

    tags: list[str] = Field(
        default_factory=list,
        description="Метки ссылки",
        examples=[["telegram", "соцсети"]],
    )

    campaign_id: UUID | None = Field(
        default=None,
        description="ID кампании, к которой привязана ссылка",
    )

    @field_validator("target")
    @classmethod
    def validate_target(cls, value: str) -> str:
        trimmed = (value or "").strip()

        if not trimmed:
            raise ValueError("Введите ссылку")

        parsed = urlparse(trimmed)

        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError(
                "Некорректный URL. Используйте http:// или https://"
            )

        return trimmed


class ShortcutStatusBody(BaseModel):
    """Смена статуса короткой ссылки (активна/неактивна)."""

    status: Literal["active", "inactive"] = Field(
        ...,
        description="Новый статус ссылки",
        examples=["inactive"],
    )


# ---------------------------------------------------------
# Редактирование постоянной короткой ссылки
# ---------------------------------------------------------

class ShortcutUpdateBody(BaseModel):
    """Редактирование короткой ссылки."""

    title: str | None = None

    target: str | None = Field(
        default=None,
        description="Новый целевой URL",
        examples=["https://example.com/new-page"],
    )

    description: str | None = None

    tags: list[str] | None = None

    campaign_id: UUID | None = None

    @field_validator("target")
    @classmethod
    def validate_target(cls, value: str | None) -> str | None:
        if value is None:
            return None

        trimmed = value.strip()

        if not trimmed:
            raise ValueError("Введите ссылку")

        parsed = urlparse(trimmed)

        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError(
                "Некорректный URL. Используйте http:// или https://"
            )

        return trimmed


# ---------------------------------------------------------
# Ответ frontend для постоянной короткой ссылки
# GET /shortcuts/
# GET /shortcut/{shortcut_id}
# ---------------------------------------------------------

class ShortcutFullBody(BaseModel):
    """Данные короткой ссылки для frontend."""

    shortcutId: UUID = Field(
        ...,
        description="ID короткой ссылки",
    )

    title: str = Field(
        ...,
        description="Название короткой ссылки",
        examples=["Рассылка сентября"],
    )

    target: str = Field(
        ...,
        description="Целевой URL",
        examples=["https://example.com/promo"],
    )

    description: str | None = Field(
        default=None,
        description="Описание короткой ссылки",
    )

    shortUrl: str = Field(
        ...,
        description="Готовая короткая ссылка",
        examples=["localhost:8001/s/Ab3xQ9"],
    )

    shortcut: str = Field(
        ...,
        description="Короткий код",
        examples=["Ab3xQ9"],
    )

    status: Literal["active", "inactive", "blocked"] = Field(
        ...,
        description=(
            "Статус ссылки: active — включена, inactive — выключена, "
            "blocked — заблокирована модератором."
        ),
        examples=["active"],
    )

    blockReason: str | None = Field(
        default=None,
        description="Причина блокировки (только при status=blocked)",
    )

    qrImageUrl: str | None = Field(
        default=None,
        description="URL изображения QR-кода",
    )

    clicksCount: int = Field(
        default=0,
        ge=0,
        description="Количество переходов",
        examples=[15],
    )

    createdAt: datetime = Field(
        ...,
        description="Дата создания",
    )

    modifiedAt: datetime = Field(
        ...,
        description="Дата последнего изменения",
    )

    tags: list[str] = Field(
        default_factory=list,
        description="Метки ссылки",
        examples=[["telegram", "соцсети"]],
    )

    campaignId: UUID | None = Field(
        default=None,
        description="ID кампании, к которой привязана ссылка",
    )

    campaign: str | None = Field(
        default=None,
        description="Название кампании, к которой привязана ссылка",
    )


# ---------------------------------------------------------
# Кампании
# ---------------------------------------------------------

class RegistryCampaign(StrEnum):
    CAMPAIGN = "campaign"
    CAMPAIGNS = "campaigns"


class CampaignCreateBody(BaseModel):
    """Создание кампании."""

    name: str = Field(
        ...,
        description="Название кампании",
        examples=["Осенняя распродажа"],
    )

    description: str | None = Field(
        default=None,
        description="Описание кампании",
    )

    tags: list[str] = Field(
        default_factory=list,
        description="Метки кампании",
    )

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        trimmed = (value or "").strip()

        if not trimmed:
            raise ValueError("Введите название кампании")

        return trimmed


class CampaignUpdateBody(BaseModel):
    """Редактирование кампании."""

    name: str | None = None

    description: str | None = None

    tags: list[str] | None = None


class CampaignFullBody(BaseModel):
    """Данные кампании для frontend."""

    campaignId: UUID = Field(..., description="ID кампании")

    name: str = Field(..., description="Название кампании")

    description: str | None = Field(
        default=None,
        description="Описание кампании",
    )

    tags: list[str] = Field(
        default_factory=list,
        description="Метки кампании",
    )

    linksCount: int = Field(
        default=0,
        ge=0,
        description="Количество ссылок в кампании",
    )

    totalClicks: int = Field(
        default=0,
        ge=0,
        description="Суммарное количество переходов по ссылкам кампании",
    )

    createdAt: datetime = Field(
        ...,
        description="Дата создания",
    )

    modifiedAt: datetime = Field(
        ...,
        description="Дата последнего изменения",
    )


# ---------------------------------------------------------
# Публичный API
# ---------------------------------------------------------

class PublicShortcutCreateBody(BaseModel):
    """Тело запроса гостевого сокращения."""

    url: str = Field(
        ...,
        description="Длинный URL для сокращения",
        examples=["https://example.com/path"],
    )

    @field_validator("url")
    @classmethod
    def validate_url(cls, value: str) -> str:
        trimmed = (value or "").strip()

        if not trimmed:
            raise ValueError("Введите ссылку")

        parsed = urlparse(trimmed)

        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError(
                "Некорректный URL. Проверьте формат URL."
            )

        return trimmed


class PublicLinkData(BaseModel):
    """Ответ публичного API."""

    shortUrl: str
    originalUrl: str
    createdAt: str
    isSecure: bool

    shortcut_id: UUID | None = None
    shortcut: str | None = None
    securityScore: int | None = None


# ---------------------------------------------------------
# Проверка безопасности URL
# ---------------------------------------------------------

class UrlSafetyCheckBody(BaseModel):
    url: str = Field(
        ...,
        description="URL для проверки безопасности",
    )

    @field_validator("url")
    @classmethod
    def validate_url(cls, value: str) -> str:
        trimmed = (value or "").strip()

        if not trimmed:
            raise ValueError("Введите ссылку")

        return trimmed


class UrlSafetyResult(BaseModel):
    """Результат проверки безопасности."""

    url: str

    threatLevel: Literal[
        "safe",
        "suspicious",
        "blocked",
    ]

    isSafe: bool
    isSuspicious: bool
    isBlocked: bool

    reasons: list[str]

    score: int
    timestamp: str
    checkedBy: str

    recommendations: list[str]

    error: str | None = None


# ---------------------------------------------------------
# QR-код
# ---------------------------------------------------------

class QrCodeResult(BaseModel):
    shortUrl: str
    qrImageUrl: str
    shortcut: str


# ---------------------------------------------------------
# Статистика
# ---------------------------------------------------------

class StatisticsPoint(BaseModel):
    """Точка статистики за день."""

    date: str = Field(..., description="Дата в формате YYYY-MM-DD")

    value: int = Field(
        ...,
        ge=0,
        description="Количество переходов за день",
    )


class StatisticsFullBody(BaseModel):
    """Статистика переходов по ссылке или кампании."""

    total: int = Field(
        ...,
        ge=0,
        description="Всего переходов",
    )

    unique: int = Field(
        ...,
        ge=0,
        description=(
            "Уникальных переходов. В MVP совпадает с total — "
            "отдельный учёт уникальных переходов не ведётся."
        ),
    )

    byDay: list[StatisticsPoint] = Field(
        default_factory=list,
        description="Разбивка переходов по дням",
    )

    linksCount: int | None = Field(
        default=None,
        ge=0,
        description="Количество ссылок (только для статистики кампании)",
    )


# ---------------------------------------------------------
# Метки (теги)
# ---------------------------------------------------------

class TagFullBody(BaseModel):
    """Метка (тег), используемая в ссылках и кампаниях."""

    name: str = Field(
        ...,
        description="Значение метки",
        examples=["telegram"],
    )

    count: int = Field(
        default=0,
        ge=0,
        description="Сколько объектов используют метку",
    )
