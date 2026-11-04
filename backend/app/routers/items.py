import json
from typing import Annotated, Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Category, Item
from ..schemas import ItemOut, validate_custom_data
from ..storage import delete_upload, make_pdf_thumbnail, save_upload

router = APIRouter(prefix="/api/items", tags=["items"])


async def _store_file(upload: UploadFile) -> tuple[str, str, str | None]:
    """Save an upload and, for PDFs, its first-page preview. Returns (file, MIME type, thumbnail)."""
    stored, mime = await save_upload(upload)
    thumb = await run_in_threadpool(make_pdf_thumbnail, stored) if mime == "application/pdf" else None
    return stored, mime, thumb


def _get_category(db: Session, category_id: int) -> Category:
    category = db.get(Category, category_id)
    if category is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Category {category_id} not found.")
    return category


def _get_item(db: Session, item_id: int) -> Item:
    item = db.get(Item, item_id)
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Item {item_id} not found.")
    return item


def _parse_custom_data(raw: str | None) -> dict[str, Any]:
    if raw is None or not raw.strip():
        return {}
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "custom_data must be a JSON object.") from None
    if not isinstance(data, dict):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "custom_data must be a JSON object.")
    return data


def _validated(data: dict[str, Any], category: Category) -> dict[str, Any]:
    try:
        return validate_custom_data(data, category.dynamic_fields)
    except ValueError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, str(exc)) from None


def _clean_title(title: str) -> str:
    title = title.strip()
    if not title or len(title) > 255:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "title must be 1-255 characters.")
    return title


@router.get("", response_model=list[ItemOut])
def list_items(
    category_id: int | None = None,
    search: Annotated[str | None, Query(max_length=200)] = None,
    db: Session = Depends(get_db),
):
    stmt = select(Item)
    if category_id is not None:
        stmt = stmt.where(Item.category_id == category_id)
    if search and search.strip():
        term = search.strip().lower()
        escaped = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        pattern = f"%{escaped}%"
        stmt = stmt.where(
            or_(
                func.lower(Item.title).like(pattern, escape="\\"),
                func.lower(Item.notes).like(pattern, escape="\\"),
                func.lower(cast(Item.custom_data, String)).like(pattern, escape="\\"),
            )
        )
    stmt = stmt.order_by(Item.created_at.desc(), Item.id.desc())
    return db.scalars(stmt).all()


@router.get("/{item_id}", response_model=ItemOut)
def get_item(item_id: int, db: Session = Depends(get_db)):
    return _get_item(db, item_id)


@router.post("", response_model=ItemOut, status_code=status.HTTP_201_CREATED)
async def create_item(
    category_id: Annotated[int, Form()],
    title: Annotated[str, Form()],
    notes: Annotated[str | None, Form()] = None,
    custom_data: Annotated[str | None, Form()] = None,
    file: Annotated[UploadFile | None, File()] = None,
    db: Session = Depends(get_db),
):
    category = _get_category(db, category_id)
    item = Item(
        category_id=category.id,
        title=_clean_title(title),
        notes=notes or None,
        custom_data=_validated(_parse_custom_data(custom_data), category),
    )

    if file is not None and file.filename:
        item.file_path, item.file_type, item.thumbnail_path = await _store_file(file)

    try:
        db.add(item)
        db.commit()
    except Exception:
        db.rollback()
        delete_upload(item.file_path)
        delete_upload(item.thumbnail_path)
        raise
    db.refresh(item)
    return item


@router.put("/{item_id}", response_model=ItemOut)
async def update_item(
    item_id: int,
    category_id: Annotated[int | None, Form()] = None,
    title: Annotated[str | None, Form()] = None,
    notes: Annotated[str | None, Form()] = None,
    custom_data: Annotated[str | None, Form()] = None,
    remove_file: Annotated[bool, Form()] = False,
    file: Annotated[UploadFile | None, File()] = None,
    db: Session = Depends(get_db),
):
    """Partial update (FR-08). Omitted fields keep their current value."""
    item = _get_item(db, item_id)
    category = _get_category(db, category_id) if category_id is not None else item.category

    if title is not None:
        item.title = _clean_title(title)
    if notes is not None:
        item.notes = notes or None
    data = _parse_custom_data(custom_data) if custom_data is not None else dict(item.custom_data or {})
    item.custom_data = _validated(data, category)
    item.category_id = category.id

    old_file, old_thumb = item.file_path, item.thumbnail_path
    new_file = new_thumb = None
    if file is not None and file.filename:
        new_file, item.file_type, new_thumb = await _store_file(file)
        item.file_path, item.thumbnail_path = new_file, new_thumb
    elif remove_file:
        item.file_path = item.file_type = item.thumbnail_path = None

    try:
        db.commit()
    except Exception:
        db.rollback()
        delete_upload(new_file)
        delete_upload(new_thumb)
        raise

    if old_file and old_file != item.file_path:
        delete_upload(old_file)
    if old_thumb and old_thumb != item.thumbnail_path:
        delete_upload(old_thumb)
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(item_id: int, db: Session = Depends(get_db)):
    item = _get_item(db, item_id)
    stored_file, stored_thumb = item.file_path, item.thumbnail_path
    db.delete(item)
    db.commit()
    delete_upload(stored_file)
    delete_upload(stored_thumb)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
