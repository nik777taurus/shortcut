from uuid import UUID
from typing import Annotated

from fastapi import APIRouter, Request, Header

from app.libs.auth import validate_permissions
from app.libs.auth.token import token_info
from app.libs.nestorlog import nlog

from app.schemas.base.response_schemas import (
    ResponseDetail,
    ResponseInfo,
)
from app.schemas.shortcut_response_schemas import ResponseTag

from app.services.base.utils import HeaderAlias
from app.services.tag_service import tag_service


router = APIRouter(
    tags=["Метки (JWT)"]
)


# ---------------------------------------------------------
# Сводный список меток
# ---------------------------------------------------------

@router.get(
    "/tags/",
    response_model=ResponseTag,
    response_model_exclude_none=True,
    summary="Получить список меток (тегов)",
)
@nlog
@validate_permissions("GET_SHORTCUTS")
async def get_tags(
    request: Request,
    project_id: Annotated[
        UUID,
        Header(alias=HeaderAlias.PROJECT_ID),
    ],
):
    token = token_info(request)
    account_id = token.account_id

    result = await tag_service.get_tags(
        request=request,
        project_id=project_id,
        account_id=account_id,
    )

    return ResponseTag(
        detail=ResponseDetail(
            code="OK",
            message="Метки получены",
        ),
        data=result,
        info=ResponseInfo(
            total=len(result),
            count=len(result),
        ),
    )
