from fastapi import FastAPI, status
from fastapi.exceptions import RequestValidationError
from fastapi.encoders import jsonable_encoder
from starlette.middleware.cors import CORSMiddleware
from starlette.responses import JSONResponse
from contextlib import asynccontextmanager


from app.config import settings

from app.libs.auth import init_auth
from app.libs.uhttp import HTTPClient
from app.libs.session_context import SessionContextMiddleware
from app.libs.nestorlog import init_logger

from app.routers.info import router as info_router
from app.routers.shortcut_methods import router as shortcut_router
from app.routers.campaign_methods import router as campaign_router
from app.routers.statistics_methods import router as statistics_router
from app.routers.tag_methods import router as tag_router
from app.routers.public_shortcut import router as public_shortcut_router

from app.schemas.base.response_schemas import ResponseDetail, ExceptionDetail

from app.services.redis_service import redis_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Подключение HTTP-клиента
    app.requests_client = HTTPClient(
        timeout=settings.UHTTP_TIMEOUT,
        resolve_ip=settings.UHTTP_RESOLVE_IP,
        log_dns=settings.UHTTP_LOG_DNS,
        log_responses=settings.UHTTP_LOG_RESPONSE,
        verify_ssl=settings.UHTTP_VERIFY_SSL,
    )
    print("STARTUP: HTTP client initialized.")

    # Инициализация логгера
    init_logger(
        service_name=settings.SERVICE_NAME,
        settings=settings
    )

    #   Подключение авторизации
    init_auth(app)

    try:
        yield
    finally:
        # При завершении закрываем клиент
        await redis_service.close()
        await app.requests_client.close()


app = FastAPI(
    title="Короткие ссылки",
    lifespan=lifespan,
    version=settings.VERSION
)

app.add_middleware(SessionContextMiddleware)

app.include_router(info_router)
app.include_router(shortcut_router)
app.include_router(campaign_router)
app.include_router(statistics_router)
app.include_router(tag_router)
app.include_router(public_shortcut_router)

origins = settings.ALLOWED_HOSTS.split()

app.add_middleware(
    CORSMiddleware,
    # allow_origins=origins,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request, exc):
    error_type = exc.errors()[0].get('type')
    location = exc.errors()[0].get('loc')
    message = exc.errors()[0].get('msg')
    request_input = exc.errors()[0].get('input')
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content=jsonable_encoder(
            ExceptionDetail(
                detail=ResponseDetail(
                    code="BAD_REQUEST",
                    message=f'Type: {error_type}, location: {location}. {message}. Input: {request_input}'
                )
            )
        )
    )
