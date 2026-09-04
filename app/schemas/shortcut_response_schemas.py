from app.schemas.base.response_schemas import SuccessfulResponse
from app.schemas.shortcut_schemas import ShortcutFullBody

#   Список шаблонов
class ResponseShortcut(SuccessfulResponse):
    data: list[ShortcutFullBody]