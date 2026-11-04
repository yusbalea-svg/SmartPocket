import os
import tempfile
from pathlib import Path

import pytest

# Point the app at a throwaway DB and uploads folder before it is imported.
_TMP = Path(tempfile.mkdtemp(prefix="smartpocket-test-"))
os.environ["SMARTPOCKET_DATABASE_URL"] = f"sqlite:///{_TMP / 'test.db'}"
os.environ["SMARTPOCKET_UPLOAD_DIR"] = str(_TMP / "uploads")

from fastapi.testclient import TestClient  # noqa: E402

from app.config import UPLOAD_DIR  # noqa: E402
from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    for f in UPLOAD_DIR.glob("*"):
        f.unlink()
    with TestClient(app) as c:  # runs lifespan: create tables + seed
        yield c


@pytest.fixture()
def upload_dir() -> Path:
    return UPLOAD_DIR
