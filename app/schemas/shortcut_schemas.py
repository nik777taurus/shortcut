from uuid import UUID
from datetime import datetime
from enum import StrEnum, IntEnum

from pydantic import BaseModel


#   Данные для сохранения в реестре
class RegistryShortcut(StrEnum):
    SHORTCUT = "shortcut"
    SHORTCUTS = "shortcuts"

class ShortcutItem(BaseModel):
    id: str
    text: str | None = None
    value: str | None = None


#   Тело короткой ссылки
class ShortcutBody(BaseModel):
    shortcut_id: UUID | None = None             #   ID короткой ссылки
    title: str                                  #   Заголовок короткой ссылки
    description: str | None = None              #   Короткое описание
    target: str                                 #   Адрес для перенаправления


class ShortcutFullBody(ShortcutBody):
    shortcut_id: UUID
    status: str | None = None
    shortcut: str                      #   Короткий адрес
    created_date: datetime
    modified_date: datetime
 
