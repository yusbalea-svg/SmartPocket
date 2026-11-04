from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .config import CORS_ORIGINS, UPLOAD_DIR
from .database import Base, SessionLocal, add_missing_columns, engine
from .models import Item
from .routers import categories, items
from .seed import seed_default_categories
from .storage import make_pdf_thumbnail


def backfill_pdf_thumbnails(db: Session) -> None:
    """Create previews for PDFs uploaded before thumbnails existed (or whose preview went missing)."""
    pdfs = db.scalars(select(Item).where(Item.file_type == "application/pdf")).all()
    for item in pdfs:
        if item.thumbnail_path and (UPLOAD_DIR / item.thumbnail_path).exists():
            continue
        if (UPLOAD_DIR / item.file_path).exists():
            # Explicit updated_at keeps the column's onupdate from marking the item as user-edited.
            db.execute(
                update(Item)
                .where(Item.id == item.id)
                .values(thumbnail_path=make_pdf_thumbnail(item.file_path), updated_at=Item.updated_at)
            )
    db.commit()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    add_missing_columns()
    with SessionLocal() as db:
        seed_default_categories(db)
        backfill_pdf_thumbnails(db)
    yield


app = FastAPI(title="Smart Pocket API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(categories.router)
app.include_router(items.router)

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok"}
