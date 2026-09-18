from app.exceptions.main_exceptions import AlreadyExistsException, BadRequestException, NotFoundException


class ShortcutExists(AlreadyExistsException):
    def __init__(self):
        super().__init__(code="SHORTCUT_EXISTS", message="Короткая ссылка с таким идентификатором уже существует")


class ShortcutNotFound(NotFoundException):
    def __init__(self):
        super().__init__(code="SHORTCUT_NOT_FOUND", message="Короткая ссылка не найдена")


class ShortcutsNotFound(NotFoundException):
    def __init__(self):
        super().__init__(code="SHORTCUTS_NOT_FOUND", message="Короткие ссылки не найдены")


class UrlBlockedException(BadRequestException):
    def __init__(self, message: str = "Ссылка заблокирована из-за соображений безопасности."):
        super().__init__(code="URL_BLOCKED", message=message)


class InvalidUrlException(BadRequestException):
    def __init__(self, message: str = "Некорректный URL. Проверьте формат URL."):
        super().__init__(code="INVALID_URL", message=message)
