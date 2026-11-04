import json

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import DATABASE_URL


def _json_dumps(value) -> str:
    # Keep non-ASCII (e.g. Hebrew) readable in the DB so text search matches it.
    return json.dumps(value, ensure_ascii=False)


engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    json_serializer=_json_dumps,
)


@event.listens_for(engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, _record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def add_missing_columns() -> None:
    """create_all() never alters existing tables; add columns introduced after a DB was created."""
    with engine.begin() as conn:
        columns = {row[1] for row in conn.exec_driver_sql("PRAGMA table_info(items)")}
        if columns and "thumbnail_path" not in columns:
            conn.exec_driver_sql("ALTER TABLE items ADD COLUMN thumbnail_path VARCHAR(500)")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
