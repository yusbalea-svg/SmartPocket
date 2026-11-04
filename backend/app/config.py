import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

DATABASE_URL = os.getenv("SMARTPOCKET_DATABASE_URL", f"sqlite:///{BASE_DIR / 'smartpocket.db'}")
UPLOAD_DIR = Path(os.getenv("SMARTPOCKET_UPLOAD_DIR", BASE_DIR / "uploads"))

MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # NFR: 15 MB per file

# Extension -> accepted MIME types (NFR: PNG, JPG, WEBP, PDF)
ALLOWED_FILE_TYPES = {
    ".png": {"image/png"},
    ".jpg": {"image/jpeg"},
    ".jpeg": {"image/jpeg"},
    ".webp": {"image/webp"},
    ".pdf": {"application/pdf"},
}

CORS_ORIGINS = os.getenv(
    "SMARTPOCKET_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
).split(",")
