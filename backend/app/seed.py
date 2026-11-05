from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Category

# FR-01: default categories created on first start.
DEFAULT_CATEGORIES = [
    {
        "name": "Gift Cards",
        "icon": "gift",
        "color": "emerald",
        "dynamic_fields": [
            {"key": "store_name", "label": "Store Name", "type": "text"},
            {"key": "code", "label": "Voucher Code", "type": "text"},
            {"key": "amount", "label": "Amount (ILS)", "type": "number"},
            {"key": "expiration_date", "label": "Expiration Date", "type": "date", "expires": True},
        ],
    },
    {
        "name": "Invoices & Warranties",
        "icon": "receipt",
        "color": "amber",
        "dynamic_fields": [
            {"key": "store_name", "label": "Store Name", "type": "text"},
            {"key": "purchase_date", "label": "Purchase Date", "type": "date"},
            {"key": "price", "label": "Price (ILS)", "type": "number"},
            {"key": "warranty_expiration", "label": "Warranty Expiration", "type": "date", "expires": True},
        ],
    },
    {
        "name": "Recipes",
        "icon": "chef-hat",
        "color": "rose",
        "dynamic_fields": [
            {"key": "cuisine", "label": "Cuisine", "type": "text"},
            {"key": "prep_time_minutes", "label": "Prep Time (min)", "type": "number"},
            {"key": "servings", "label": "Servings", "type": "number"},
        ],
    },
    {
        "name": "Credentials & Notes",
        "icon": "key-round",
        "color": "sky",
        "dynamic_fields": [
            {"key": "website", "label": "Website / Service", "type": "text"},
            {"key": "username", "label": "Username", "type": "text"},
            {"key": "code", "label": "Code / PIN", "type": "text"},
        ],
    },
]


def seed_default_categories(db: Session) -> None:
    existing = {c.name: c for c in db.scalars(select(Category))}
    for data in DEFAULT_CATEGORIES:
        category = existing.get(data["name"])
        if category is None:
            db.add(Category(**data))
        else:
            _add_expiry_flags(category, data["dynamic_fields"])
    db.commit()


def _add_expiry_flags(category: Category, default_fields: list[dict]) -> None:
    """Databases created before FR-06 lack the `expires` flag on the default date fields."""
    flagged = {f["key"] for f in default_fields if f.get("expires")}
    fields = category.dynamic_fields or []
    if not any(f["key"] in flagged and "expires" not in f for f in fields):
        return
    # Assign a new list: SQLAlchemy doesn't notice in-place changes to a JSON column.
    category.dynamic_fields = [
        {**f, "expires": True} if f["key"] in flagged and "expires" not in f else f for f in fields
    ]
