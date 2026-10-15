from fastapi import FastAPI, HTTPException
from fastapi.responses import RedirectResponse
from starlette import status

from app.exceptions.main_exceptions import NotFoundException
from fast_track.services.redirect_service import redirect_service


app = FastAPI(
    title="Shortcut Fast Track",
    version="0.1.0",
)


@app.get(
    "/s/{shortcut_code}",
    summary="Редирект по короткому коду",
    tags=["Fast Track"]
)
async def redirect_shortcut(
    shortcut_code: str,
):
    try:
        target = await redirect_service.resolve_target(
            shortcut_code
        )
    except NotFoundException:
        raise HTTPException(
            status_code=404,
            detail="Short link not found",
            headers={"Cache-Control": "no-store"},
        )

    return RedirectResponse(
        url=target,
        status_code=status.HTTP_302_FOUND,
        headers={"Cache-Control": "no-store"},
    )
