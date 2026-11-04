"""Load sample items for trying out the dashboard: `python -m app.demo`.

Skips loading if any items already exist, so it is safe to run more than once.
Demo items have no files attached, so their cards show the category's default artwork.
"""

from datetime import date, timedelta

from sqlalchemy import select

from .database import Base, SessionLocal, engine
from .models import Category, Item
from .seed import seed_default_categories


def main() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_default_categories(db)
        if db.scalar(select(Item.id).limit(1)) is not None:
            print("Items already exist; demo data not loaded.")
            return

        cats = {c.name: c.id for c in db.scalars(select(Category))}
        today = date.today()
        samples = [
            Item(
                category_id=cats["Gift Cards"],
                title="Zara Gift Card",
                custom_data={
                    "store_name": "Zara",
                    "code": "ZARA-4821-7765",
                    "amount": 250,
                    "expiration_date": (today + timedelta(days=12)).isoformat(),
                },
            ),
            Item(
                category_id=cats["Gift Cards"],
                title="תו קנייה - שופרסל",
                custom_data={"store_name": "Shufersal", "code": "SH-99812", "amount": 100,
                             "expiration_date": (today + timedelta(days=200)).isoformat()},
            ),
            Item(
                category_id=cats["Invoices & Warranties"],
                title="Dishwasher warranty",
                notes="Bosch Serie 4. Service: *2266",
                custom_data={"store_name": "KSP", "purchase_date": "2025-03-14", "price": 2490,
                             "warranty_expiration": "2027-03-14"},
            ),
            Item(
                category_id=cats["Recipes"],
                title="Shakshuka",
                notes="2 tbsp olive oil\n1 onion, 1 red pepper\n4 tomatoes, 2 cloves garlic\nPaprika, cumin, salt\n4 eggs",
                custom_data={"cuisine": "Middle Eastern", "prep_time_minutes": 30, "servings": 2},
            ),
            Item(
                category_id=cats["Credentials & Notes"],
                title="Home Wi-Fi",
                notes="Router is in the hallway closet.",
                custom_data={"website": "Router admin", "username": "admin", "code": "BlueSky-2024"},
            ),
        ]
        db.add_all(samples)
        db.commit()
        print(f"Loaded {len(samples)} demo items.")


if __name__ == "__main__":
    main()
