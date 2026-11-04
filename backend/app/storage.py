import logging
import re
import uuid
from pathlib import Path

import pypdfium2 as pdfium
from fastapi import HTTPException, UploadFile, status

from .config import ALLOWED_FILE_TYPES, MAX_UPLOAD_BYTES, UPLOAD_DIR

log = logging.getLogger(__name__)

_CHUNK = 1024 * 1024
THUMB_MAX_WIDTH = 480
THUMB_MAX_HEIGHT = 960
_UNSAFE_CHARS = re.compile(r"[^\w.\-]+", re.UNICODE)


def _safe_name(filename: str) -> str:
    # Drop any directory parts (both separators), then replace unsafe characters.
    name = Path(filename.replace("\\", "/")).name
    name = _UNSAFE_CHARS.sub("_", name).strip("._") or "file"
    return name[-150:]


async def save_upload(upload: UploadFile) -> tuple[str, str]:
    """Validate and store an upload. Returns (stored file name, MIME type)."""
    original = _safe_name(upload.filename or "file")
    ext = Path(original).suffix.lower()
    allowed_mimes = ALLOWED_FILE_TYPES.get(ext)
    if allowed_mimes is None:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            f"Unsupported file type '{ext or 'none'}'. Allowed: PNG, JPG, WEBP, PDF.",
        )
    mime = upload.content_type or ""
    if mime not in allowed_mimes:
        # Trust the extension's MIME if the browser sent a generic/missing one.
        if mime not in ("", "application/octet-stream"):
            raise HTTPException(
                status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                f"File content type '{mime}' does not match extension '{ext}'.",
            )
        mime = next(iter(allowed_mimes))

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4()}_{original}"
    target = UPLOAD_DIR / stored_name

    size = 0
    try:
        with target.open("wb") as out:
            while chunk := await upload.read(_CHUNK):
                size += len(chunk)
                if size > MAX_UPLOAD_BYTES:
                    raise HTTPException(
                        status.HTTP_413_CONTENT_TOO_LARGE,
                        "File exceeds the 15 MB limit.",
                    )
                out.write(chunk)
    except BaseException:
        target.unlink(missing_ok=True)
        raise

    return stored_name, mime


def make_pdf_thumbnail(stored_name: str) -> str | None:
    """Render page 1 of an uploaded PDF to a WEBP preview. Returns its stored name, or None if
    the PDF can't be read (damaged, password-protected, no pages). CPU-bound: call off the event loop."""
    source = UPLOAD_DIR / stored_name
    thumb_name = f"{Path(stored_name).stem}_thumb.webp"
    try:
        pdf = pdfium.PdfDocument(source)
        try:
            if len(pdf) == 0:
                return None
            page = pdf[0]
            try:
                width, height = page.get_size()
                scale = min(THUMB_MAX_WIDTH / width, THUMB_MAX_HEIGHT / height)
                image = page.render(scale=scale).to_pil()
            finally:
                page.close()
        finally:
            pdf.close()
        image.save(UPLOAD_DIR / thumb_name, "WEBP", quality=80)
    except Exception:  # noqa: BLE001 - a bad PDF must never fail the upload itself
        log.warning("Could not create a thumbnail for %s", stored_name, exc_info=True)
        (UPLOAD_DIR / thumb_name).unlink(missing_ok=True)
        return None
    return thumb_name


def delete_upload(stored_name: str | None) -> None:
    if not stored_name:
        return
    target = (UPLOAD_DIR / stored_name).resolve()
    # Never delete anything outside the uploads folder.
    if target.parent != UPLOAD_DIR.resolve():
        return
    target.unlink(missing_ok=True)
