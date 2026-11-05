import re
from datetime import date, datetime, timezone
from typing import Annotated, Any, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, computed_field, field_validator

FieldType = Literal["text", "number", "date"]
_KEY_RE = re.compile(r"^[a-z][a-z0-9_]{0,49}$")

# SQLite drops tzinfo; values are stored in UTC, so mark them as such on the way out.
UtcDatetime = Annotated[datetime, AfterValidator(lambda d: d if d.tzinfo else d.replace(tzinfo=timezone.utc))]


class DynamicField(BaseModel):
    key: str
    label: str = Field(min_length=1, max_length=100)
    type: FieldType
    # FR-06: date fields with this flag get an alert badge as the date approaches.
    expires: bool = False

    @field_validator("key")
    @classmethod
    def _valid_key(cls, v: str) -> str:
        if not _KEY_RE.match(v):
            raise ValueError("key must be snake_case: lowercase letters, digits and underscores")
        return v


class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    icon: str = Field(min_length=1, max_length=50)
    color: str = Field(min_length=1, max_length=20)
    dynamic_fields: list[DynamicField] = Field(default_factory=list, max_length=20)

    @field_validator("name")
    @classmethod
    def _strip_name(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("name must not be blank")
        return v

    @field_validator("dynamic_fields")
    @classmethod
    def _unique_keys(cls, v: list[DynamicField]) -> list[DynamicField]:
        keys = [f.key for f in v]
        if len(keys) != len(set(keys)):
            raise ValueError("dynamic field keys must be unique")
        if any(f.expires and f.type != "date" for f in v):
            raise ValueError("only date fields can have expiry alerts")
        return v


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    icon: str
    color: str
    dynamic_fields: list[DynamicField]
    created_at: UtcDatetime


class ItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category_id: int
    title: str
    notes: str | None
    file_path: str | None
    file_type: str | None
    thumbnail_path: str | None = Field(default=None, exclude=True)
    custom_data: dict[str, Any]
    created_at: UtcDatetime
    updated_at: UtcDatetime

    @computed_field
    @property
    def file_url(self) -> str | None:
        return f"/uploads/{self.file_path}" if self.file_path else None

    @computed_field
    @property
    def thumbnail_url(self) -> str | None:
        return f"/uploads/{self.thumbnail_path}" if self.thumbnail_path else None


def validate_custom_data(raw: dict[str, Any], fields: list[dict]) -> dict[str, Any]:
    """Check custom_data against a category's dynamic_fields and normalise values.

    Unknown keys are rejected; empty values are dropped; numbers become floats/ints
    and dates are normalised to ISO `YYYY-MM-DD`.
    """
    schema = {f["key"]: f["type"] for f in fields}
    unknown = set(raw) - set(schema)
    if unknown:
        raise ValueError(f"unknown custom_data keys: {', '.join(sorted(unknown))}")

    clean: dict[str, Any] = {}
    for key, value in raw.items():
        if value is None or (isinstance(value, str) and not value.strip()):
            continue
        ftype = schema[key]
        if ftype == "number":
            if isinstance(value, bool):
                raise ValueError(f"'{key}' must be a number")
            try:
                num = float(value)
            except (TypeError, ValueError):
                raise ValueError(f"'{key}' must be a number") from None
            clean[key] = int(num) if num.is_integer() else num
        elif ftype == "date":
            try:
                clean[key] = date.fromisoformat(str(value)[:10]).isoformat()
            except ValueError:
                raise ValueError(f"'{key}' must be a date in YYYY-MM-DD format") from None
        else:
            clean[key] = str(value).strip()
    return clean
