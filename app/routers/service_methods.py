from uuid import UUID
from typing import Annotated

from fastapi import APIRouter, Request, Header

from app.config import settings

from app.libs.auth import validate_permissions
from app.libs.nestorlog import nlog, nestor

from app.exceptions.main_exceptions import NotImplementedException
from app.schemas.base.response_schemas import SuccessfulResponse, ResponseDetail, ResponseInfo
from app.services.base.utils import HeaderAlias


router = APIRouter(tags=["Методы сервиса"])


@router.get("/examples", response_model=SuccessfulResponse, response_model_exclude_none=True, summary='Получить примеры вывода')
@nlog
@validate_permissions
async def get_example_output(
    request: Request,
    project_id: Annotated[UUID, Header(alias=HeaderAlias.PROJECT_ID)],
    page: int = 1,
    per_page: int = 20,
):
    raise NotImplementedException

    per_page = min(per_page, 50)
    offset = (page - 1) * per_page
    limit = per_page

    output = [ {"foo": "bar"} ]

    response = SuccessfulResponse(
        detail=ResponseDetail(
            code='OK',
            message='Запрос успешно обработан'
        ),
        data=output,
        info=ResponseInfo(
            total=result.get('total'),
            count=result.get('count'),
            page=page,
            page_size=per_page
        ),
    )
    return response


@router.post('/example/', status_code=201, response_model=SuccessfulResponse, response_model_exclude_none=True, summary='Создать пример')
@nlog
@validate_permissions
async def create_example(
    request: Request,
    project_id: Annotated[UUID, Header(alias=HeaderAlias.PROJECT_ID)],
    data: dict
) -> SuccessfulResponse:
    raise NotImplementedException

    return SuccessfulResponse(
        detail=ResponseDetail(
            code='OK',
            message='Пример создан'
        ),
        info=ResponseInfo(),
    )
