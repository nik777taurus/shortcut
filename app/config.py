from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List


class Settings(BaseSettings):
    ENVIRONMENT: str
    SERVICE_NAME: str

    SERVICE_REGISTRY_URL: str

    # Redis для временных публичных ссылок и Fast Track
    REDIS_URL: str = "redis://127.0.0.1:6379/0"

    # Сколько живёт гостевая ссылка.
    # Пока 24 часа только как DEV-значение — продуктовый TTL потом согласовать.
    PUBLIC_SHORTCUT_TTL_SECONDS: int = 86400

    # Настройки http-клиента
    UHTTP_TIMEOUT: float = 20
    UHTTP_RESOLVE_IP: bool = False
    UHTTP_LOG_DNS: bool = False
    UHTTP_LOG_RESPONSE: bool = False
    UHTTP_VERIFY_SSL: bool = False

    # Настройки nestorlog
    NLOG_ENABLED: bool = True
    NLOG_LEVELS: List[str] = ["DEBUG", "INFO",
                              "ERROR"]  # обязательно включать ERROR!
    NLOG_HANDLER: str = "stdout"
    NLOG_MAX_BYTES: int = 2048
    NLOG_TIME_PRECISION: str = "milliseconds"
    NLOG_ASYNC_SEND: bool = True
    NLOG_FILE_PATH: str = "/var/log/service/logs.json"  # для file handler

    # Настройки авторизации
    AUTH_PATH: str
    AUTH_ENABLED: bool

    JWT_ALGORITHM: str
    ACCESS_TOKEN_PUBLIC_KEY: str

    ALLOWED_HOSTS: str = "http://127.0.0.1 http://10.0.0.21"
    VERSION: str = "0.1.0"

    # Публичные короткие ссылки (для фронтенда без авторизации)
    # SHORTCUT_BASE_HOST - хост без схемы; фронт копирует https://${shortUrl}
    SHORTCUT_BASE_HOST: str = "localhost:8000"
    SHORTCUT_REDIRECT_PREFIX: str = "s"
    PUBLIC_PROJECT_ID: str = "00000000-0000-0000-0000-000000000000"

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()
