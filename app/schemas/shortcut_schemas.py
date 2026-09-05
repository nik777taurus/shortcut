from uuid import UUID
from datetime import datetime
from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, Field, field_validator


#   Данные для сохранения в реестре
class RegistryShortcut(StrEnum):
    SHORTCUT = "shortcut"
    SHORTCUTS = "shortcuts"


#   Методы компрессии
class ShortcutCompression(StrEnum):
    FULL = "full"
    PLAIN = "plain"


class ShortcutItem(BaseModel):
    id: str
    text: str | None = None
    value: str | None = None


#   Тело короткой ссылки
class ShortcutBody(BaseModel):
    shortcut_id: UUID | None = None                               #   ID короткой ссылки
    title: str | None = None                                      #   Заголовок короткой ссылки
    description: str | None = None                                #   Короткое описание
    target: str  | None = None                                    #   Адрес для перенаправления
    compression: ShortcutCompression = ShortcutCompression.FULL   #   Метод компрессии
    shortcut: str | None = None


#   Тело короткой ссылки при вставке данных
class ShortcutCreateBody(ShortcutBody):
    title: str
    target: str


class ShortcutFullBody(ShortcutBody):
    shortcut_id: UUID
    status: str | None = None
    shortcut: str                      #   Короткий адрес
    created_date: datetime
    modified_date: datetime


#   --- Публичный API для фронтенда ---

class PublicShortcutCreateBody(BaseModel):
    """Тело запроса гостевого сокращения (как на лендинге)."""
    url: str = Field(..., description="Длинный URL для сокращения", examples=["https://example.com/path"])

    @field_validator("url")
    @classmethod
    def validate_url(cls, value: str) -> str:
        trimmed = (value or "").strip()
        if not trimmed:
            raise ValueError("Введите ссылку")
        from urllib.parse import urlparse
        parsed = urlparse(trimmed)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError("Некорректный URL. Проверьте формат URL.")
        return trimmed


class PublicLinkData(BaseModel):
    """Ответ в формате, совместимом с фронтендом (LinkData)."""
    shortUrl: str
    originalUrl: str
    createdAt: str
    isSecure: bool
    shortcut_id: UUID | None = None
    shortcut: str | None = None
    securityScore: int | None = None


class UrlSafetyCheckBody(BaseModel):
    url: str = Field(..., description="URL для проверки безопасности")

    @field_validator("url")
    @classmethod
    def validate_url(cls, value: str) -> str:
        trimmed = (value or "").strip()
        if not trimmed:
            raise ValueError("Введите ссылку")
        return trimmed


class UrlSafetyResult(BaseModel):
    """Результат проверки безопасности (совместим с SafetyResult на фронте)."""
    url: str
    threatLevel: Literal["safe", "suspicious", "blocked"]
    isSafe: bool
    isSuspicious: bool
    isBlocked: bool
    reasons: list[str]
    score: int
    timestamp: str
    checkedBy: str
    recommendations: list[str]
    error: str | None = None


class QrCodeResult(BaseModel):
    shortUrl: str
    qrImageUrl: str
    shortcut: str
