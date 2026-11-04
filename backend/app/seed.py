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
            {"key": "expiration_date", "label": "Expiration Date", "type": "date"},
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
            {"key": "warranty_expiration", "label": "Warranty Expiration", "type": "date"},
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
    existing = set(db.scalars(select(Category.name)))
    for data in DEFAULT_CATEGORIES:
        if data["name"] not in existing:
            db.add(Category(**data))
    db.commit()
