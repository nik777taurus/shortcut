from app.exceptions.main_exceptions import AlreadyExistsException, BadLogicException, NotFoundException

class ShortcutExists(AlreadyExistsException):
    def __init__(self):
        super().__init__(code="SHORTCUT_EXISTS", message="Короткая ссылка с таким идентификатором уже существует")


class ShortcutNotFound(NotFoundException):
    def __init__(self):
        super().__init__(code="SHORTCUT_NOT_FOUND", message="Короткая ссылка не найдена")


class ShortcutsNotFound(NotFoundException):
    def __init__(self):
        super().__init__(code="SHORTCUTS_NOT_FOUND", message="Короткие ссылки не найдены")

