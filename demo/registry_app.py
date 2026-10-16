"""
Локальная заглушка внешнего реестра (Registry) для запуска без доступов.

Повторяет REST-контракт, который использует app/services/base/registry/*:
    POST   /{name}/           -> создать объект (dict) или массив (bulk)
    GET    /{name}/{id}/      -> получить объект по id
    PUT    /{name}/{id}/      -> обновить объект
    PATCH  /{name}/{id}/      -> частично обновить (merge data/meta)
    DELETE /{name}/{id}/      -> скрыть объект (мягкое удаление)
    GET    /{plural}/?params  -> список с фильтрами/пагинацией/сортировкой

Контракт один в один с образом shortcode-demo-registry; добавлено только
хранение в JSON-файл на volume (по умолчанию /data/registry.json), чтобы
демо-данные переживали перезапуск контейнеров. Внешних зависимостей нет.
"""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

DATA_FILE = Path(os.environ.get("REGISTRY_DATA_FILE", "/data/registry.json"))

app = FastAPI(title="Local Registry Stub")


def _load() -> dict[str, dict]:
    try:
        with DATA_FILE.open(encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, dict):
            return data
    except Exception:
        pass
    return {}


def _save() -> None:
    try:
        DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
        tmp = DATA_FILE.with_suffix(".tmp")
        with tmp.open("w", encoding="utf-8") as f:
            json.dump(STORE, f, ensure_ascii=False, indent=1)
        os.replace(tmp, DATA_FILE)
    except Exception:
        pass


STORE: dict[str, dict] = _load()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _norm(value: Any) -> str | None:
    return str(value) if value is not None else None


def _parse_dt(value: str) -> datetime:
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except Exception:
        return datetime.fromtimestamp(0, tz=timezone.utc)


def _get_dt(obj: dict, field: str) -> datetime | None:
    raw = obj.get(field)
    if not raw:
        return None
    return _parse_dt(str(raw))


def _sort_key(obj: dict, field: str):
    if field.startswith("data__"):
        nested = field[len("data__"):]
        return obj.get("data", {}).get(nested) or ""
    if field.startswith("meta__"):
        nested = field[len("meta__"):]
        return obj.get("meta", {}).get(nested) or ""
    if field in ("created_date", "modified_date"):
        dt = _get_dt(obj, field)
        return dt or datetime.fromtimestamp(0, tz=timezone.utc)
    return obj.get(field) or ""


def _apply_filters(items: list[dict], qp) -> list[dict]:
    # Внешний реестр по умолчанию отдаёт только активные записи.
    # В статусах реестра "inactive" == скрытый/удалённый объект.
    result = [o for o in items if o.get("meta", {}).get("status") != "inactive"]

    for key in ("project_id", "object_type", "object_code", "object_item", "user_id"):
        if qp.get(key):
            result = [o for o in result if _norm(o.get(key)) == qp[key]]

    if qp.get("account_id"):
        wanted = {v for v in qp["account_id"].split(",") if v}
        result = [o for o in result if _norm(o.get("account_id")) in wanted]

    if qp.get("id"):
        wanted = set(qp["id"].split(","))
        result = [o for o in result if o["id"] in wanted]

    for key, value in qp.items():
        if key.startswith("data__"):
            field = key[len("data__"):]
            result = [o for o in result if str(o.get("data", {}).get(field)) == value]
        elif key.startswith("meta__"):
            field = key[len("meta__"):]
            result = [o for o in result if str(o.get("meta", {}).get(field)) == value]
        elif key.endswith("__gt"):
            field = key[:-4]
            result = [o for o in result if (_get_dt(o, field) and _get_dt(o, field) > _parse_dt(value))]
        elif key.endswith("__lt"):
            field = key[:-4]
            result = [o for o in result if (_get_dt(o, field) and _get_dt(o, field) < _parse_dt(value))]

    ordering = qp.get("ordering")
    if ordering:
        desc = ordering.startswith("-")
        field = ordering[1:] if desc else ordering
        result.sort(key=lambda o: _sort_key(o, field), reverse=desc)

    return result


def _new_object(payload: dict) -> dict:
    obj = {
        "id": str(payload.get("id") or uuid4()),
        "object_type": payload.get("object_type"),
        "object_code": payload.get("object_code"),
        "object_item": payload.get("object_item"),
        "user_id": payload.get("user_id"),
        "data": payload.get("data") or {},
        "meta": payload.get("meta") or {},
        "created_date": _now(),
        "modified_date": _now(),
    }
    if payload.get("project_id") is not None:
        obj["project_id"] = payload.get("project_id")
    if payload.get("account_id") is not None:
        obj["account_id"] = payload.get("account_id")
    return obj


@app.post("/__reset/")
async def reset():
    STORE.clear()
    _save()
    return {"status": "reset", "objects": 0}


@app.post("/{name}/")
async def create(name: str, request: Request):
    payload = await request.json()
    if isinstance(payload, list):
        created = []
        for item in payload:
            obj = _new_object(item)
            STORE[obj["id"]] = obj
            created.append(obj)
        _save()
        return created
    obj = _new_object(payload)
    STORE[obj["id"]] = obj
    _save()
    return obj


@app.get("/{name}/")
async def list_items(name: str, request: Request):
    qp = dict(request.query_params)
    items = _apply_filters(list(STORE.values()), qp)

    total = len(items)
    offset = int(qp.get("offset", 0) or 0)
    limit = qp.get("limit")
    page = items[offset:]
    if limit is not None:
        page = page[: int(limit)]

    return {
        "count": len(page),
        "total": total,
        "next": None,
        "previous": None,
        "results": page,
    }


@app.get("/{name}/{obj_id}/")
async def get_item(name: str, obj_id: str):
    obj = STORE.get(obj_id)
    if obj is None:
        return JSONResponse({"detail": "not found"}, status_code=404)
    return obj


@app.put("/{name}/{obj_id}/")
async def update_item(name: str, obj_id: str, request: Request):
    obj = STORE.get(obj_id)
    if obj is None:
        return JSONResponse({"detail": "not found"}, status_code=404)
    body = await request.json()
    if isinstance(body, dict):
        if isinstance(body.get("data"), dict):
            obj["data"] = body["data"]
        if isinstance(body.get("meta"), dict):
            obj["meta"] = body["meta"]
        for key in ("object_type", "object_code", "object_item", "project_id", "account_id", "user_id"):
            if key in body:
                obj[key] = _norm(body[key])
    obj["modified_date"] = _now()
    _save()
    return obj


@app.patch("/{name}/{obj_id}/")
async def patch_item(name: str, obj_id: str, request: Request):
    obj = STORE.get(obj_id)
    if obj is None:
        return JSONResponse({"detail": "not found"}, status_code=404)
    body = await request.json()
    if isinstance(body, dict):
        if isinstance(body.get("data"), dict):
            obj.setdefault("data", {}).update(body["data"])
        if isinstance(body.get("meta"), dict):
            obj.setdefault("meta", {}).update(body["meta"])
        for key in ("object_type", "object_code", "object_item", "project_id", "account_id", "user_id"):
            if key in body:
                obj[key] = _norm(body[key])
    obj["modified_date"] = _now()
    _save()
    return obj


@app.delete("/{name}/{obj_id}/")
async def delete_item(name: str, obj_id: str):
    obj = STORE.get(obj_id)
    if obj is None:
        return JSONResponse({"detail": "not found"}, status_code=404)
    obj.setdefault("meta", {})["status"] = "inactive"
    obj["modified_date"] = _now()
    _save()
    return obj


@app.get("/")
async def root():
    return {"status": "ok", "objects": len(STORE)}
