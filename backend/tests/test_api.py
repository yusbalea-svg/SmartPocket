import json

PNG_BYTES = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


def _category_id(client, name: str) -> int:
    return next(c["id"] for c in client.get("/api/categories").json() if c["name"] == name)


def _create_item(client, **overrides):
    data = {
        "category_id": str(_category_id(client, "Gift Cards")),
        "title": "Zara Gift Card",
        "custom_data": json.dumps({"code": "ZARA-1234", "amount": "200", "expiration_date": "2026-12-31"}),
    }
    data.update(overrides.pop("data", {}))
    return client.post("/api/items", data=data, **overrides)


def test_seeded_categories(client):
    names = [c["name"] for c in client.get("/api/categories").json()]
    assert names == ["Gift Cards", "Invoices & Warranties", "Recipes", "Credentials & Notes"]


def test_create_category_and_reject_duplicate(client):
    body = {
        "name": "Travel Docs",
        "icon": "plane",
        "color": "blue",
        "dynamic_fields": [{"key": "passport_expiry", "label": "Passport Expiry", "type": "date"}],
    }
    res = client.post("/api/categories", json=body)
    assert res.status_code == 201
    assert res.json()["dynamic_fields"][0]["key"] == "passport_expiry"

    assert client.post("/api/categories", json={**body, "name": "travel docs"}).status_code == 409


def test_create_category_rejects_bad_fields(client):
    body = {"name": "X", "icon": "x", "color": "x", "dynamic_fields": [{"key": "Bad Key", "label": "L", "type": "text"}]}
    assert client.post("/api/categories", json=body).status_code == 422


def test_create_item_with_file(client, upload_dir):
    res = _create_item(client, files={"file": ("card.png", PNG_BYTES, "image/png")})
    assert res.status_code == 201, res.text
    item = res.json()
    assert item["custom_data"] == {"code": "ZARA-1234", "amount": 200, "expiration_date": "2026-12-31"}
    assert item["file_type"] == "image/png"
    assert item["file_path"].endswith("_card.png")
    assert (upload_dir / item["file_path"]).exists()
    assert client.get(item["file_url"]).content == PNG_BYTES


def test_create_item_text_only(client):
    res = client.post(
        "/api/items",
        data={"category_id": str(_category_id(client, "Recipes")), "title": "Shakshuka", "notes": "Eggs, tomatoes"},
    )
    assert res.status_code == 201
    assert res.json()["file_path"] is None


def test_create_item_validation(client):
    assert _create_item(client, data={"custom_data": json.dumps({"nope": "x"})}).status_code == 422
    assert _create_item(client, data={"custom_data": json.dumps({"amount": "abc"})}).status_code == 422
    assert _create_item(client, data={"custom_data": json.dumps({"expiration_date": "31/12/2026"})}).status_code == 422
    assert _create_item(client, data={"category_id": "999"}).status_code == 404
    assert _create_item(client, data={"title": "   "}).status_code == 422


def test_rejects_bad_files(client, upload_dir):
    assert _create_item(client, files={"file": ("evil.exe", b"MZ", "application/octet-stream")}).status_code == 415
    assert _create_item(client, files={"file": ("a.png", b"x", "application/pdf")}).status_code == 415
    big = b"0" * (15 * 1024 * 1024 + 1)
    assert _create_item(client, files={"file": ("big.pdf", big, "application/pdf")}).status_code == 413
    assert list(upload_dir.glob("*")) == []


def test_path_traversal_filename_is_sanitised(client, upload_dir):
    res = _create_item(client, files={"file": ("../../etc/passwd.png", PNG_BYTES, "image/png")})
    assert res.status_code == 201
    stored = res.json()["file_path"]
    assert "/" not in stored and "\\" not in stored and ".." not in stored
    assert (upload_dir / stored).exists()


def test_list_filter_and_search(client):
    _create_item(client)
    client.post(
        "/api/items",
        data={"category_id": str(_category_id(client, "Recipes")), "title": "Shakshuka", "notes": "spicy tomato"},
    )
    client.post(
        "/api/items",
        data={
            "category_id": str(_category_id(client, "Credentials & Notes")),
            "title": "Wifi",
            "custom_data": json.dumps({"code": "סיסמה123"}),
        },
    )

    assert len(client.get("/api/items").json()) == 3
    recipes = client.get("/api/items", params={"category_id": _category_id(client, "Recipes")}).json()
    assert [i["title"] for i in recipes] == ["Shakshuka"]

    def titles(term):
        return {i["title"] for i in client.get("/api/items", params={"search": term}).json()}

    assert titles("zara") == {"Zara Gift Card"}  # title, case-insensitive
    assert titles("TOMATO") == {"Shakshuka"}  # notes
    assert titles("zara-1234") == {"Zara Gift Card"}  # custom_data
    assert titles("סיסמה") == {"Wifi"}  # non-ASCII in custom_data
    assert titles("%") == set()  # LIKE wildcards are escaped


def test_update_item_replaces_file(client, upload_dir):
    item = _create_item(client, files={"file": ("a.png", PNG_BYTES, "image/png")}).json()
    old = item["file_path"]

    res = client.put(
        f"/api/items/{item['id']}",
        data={"title": "Zara Card (updated)", "custom_data": json.dumps({"code": "NEW"})},
        files={"file": ("b.pdf", b"%PDF-1.4", "application/pdf")},
    )
    assert res.status_code == 200, res.text
    updated = res.json()
    assert updated["title"] == "Zara Card (updated)"
    assert updated["custom_data"] == {"code": "NEW"}
    assert updated["file_type"] == "application/pdf"
    assert not (upload_dir / old).exists()
    assert (upload_dir / updated["file_path"]).exists()

    res = client.put(f"/api/items/{item['id']}", data={"remove_file": "true"})
    assert res.json()["file_path"] is None
    assert list(upload_dir.glob("*")) == []


def test_update_item_keeps_omitted_fields(client):
    item = _create_item(client).json()
    res = client.put(f"/api/items/{item['id']}", data={"notes": "bought in Azrieli"})
    assert res.json()["title"] == "Zara Gift Card"
    assert res.json()["custom_data"] == item["custom_data"]


def test_delete_item_removes_file(client, upload_dir):
    item = _create_item(client, files={"file": ("a.png", PNG_BYTES, "image/png")}).json()
    assert client.delete(f"/api/items/{item['id']}").status_code == 204
    assert not (upload_dir / item["file_path"]).exists()
    assert client.get(f"/api/items/{item['id']}").status_code == 404
    assert client.delete(f"/api/items/{item['id']}").status_code == 404


def _pdf_bytes() -> bytes:
    import io

    import pypdfium2 as pdfium

    doc = pdfium.PdfDocument.new()
    doc.new_page(595, 842)  # A4 in points
    buf = io.BytesIO()
    doc.save(buf)
    doc.close()
    return buf.getvalue()


def test_pdf_upload_gets_first_page_thumbnail(client, upload_dir):
    res = _create_item(client, files={"file": ("receipt.pdf", _pdf_bytes(), "application/pdf")})
    assert res.status_code == 201, res.text
    item = res.json()
    assert item["thumbnail_url"] and item["thumbnail_url"].endswith("_thumb.webp")
    assert "thumbnail_path" not in item  # internal; clients use thumbnail_url

    thumb = client.get(item["thumbnail_url"])
    assert thumb.status_code == 200
    assert thumb.content[:4] == b"RIFF" and thumb.content[8:12] == b"WEBP"

    # Replacing the PDF with an image drops the old preview.
    res = client.put(f"/api/items/{item['id']}", files={"file": ("a.png", PNG_BYTES, "image/png")})
    assert res.json()["thumbnail_url"] is None
    assert len(list(upload_dir.glob("*_thumb.webp"))) == 0


def test_delete_removes_pdf_thumbnail(client, upload_dir):
    item = _create_item(client, files={"file": ("r.pdf", _pdf_bytes(), "application/pdf")}).json()
    assert len(list(upload_dir.glob("*"))) == 2  # PDF + thumbnail
    client.delete(f"/api/items/{item['id']}")
    assert list(upload_dir.glob("*")) == []


def test_unreadable_pdf_still_uploads_without_thumbnail(client):
    res = _create_item(client, files={"file": ("broken.pdf", b"%PDF-1.4 garbage", "application/pdf")})
    assert res.status_code == 201
    assert res.json()["file_type"] == "application/pdf"
    assert res.json()["thumbnail_url"] is None


def test_startup_backfills_missing_pdf_thumbnail_without_touching_updated_at(client, upload_dir):
    from app.database import SessionLocal
    from app.main import backfill_pdf_thumbnails
    from app.models import Item

    item = _create_item(client, files={"file": ("r.pdf", _pdf_bytes(), "application/pdf")}).json()
    for thumb in upload_dir.glob("*_thumb.webp"):
        thumb.unlink()  # simulate a PDF uploaded before thumbnails existed

    with SessionLocal() as db:
        before = db.get(Item, item["id"]).updated_at
        backfill_pdf_thumbnails(db)
    with SessionLocal() as db:
        row = db.get(Item, item["id"])
        assert row.thumbnail_path and (upload_dir / row.thumbnail_path).exists()
        assert row.updated_at == before


def test_images_have_no_separate_thumbnail(client):
    item = _create_item(client, files={"file": ("a.png", PNG_BYTES, "image/png")}).json()
    assert item["thumbnail_url"] is None


def test_timestamps_are_utc(client):
    item = _create_item(client).json()
    assert item["created_at"].endswith("Z") or item["created_at"].endswith("+00:00")


def test_default_date_fields_have_expiry_alerts(client):
    cats = {c["name"]: c for c in client.get("/api/categories").json()}
    expiring = lambda name: [f["key"] for f in cats[name]["dynamic_fields"] if f["expires"]]
    assert expiring("Gift Cards") == ["expiration_date"]
    assert expiring("Invoices & Warranties") == ["warranty_expiration"]  # not purchase_date
    assert expiring("Recipes") == []


def test_seed_adds_expiry_flag_to_existing_default_categories(client):
    from app.database import SessionLocal
    from app.models import Category
    from app.seed import seed_default_categories

    with SessionLocal() as db:
        gift = db.query(Category).filter_by(name="Gift Cards").one()
        gift.dynamic_fields = [{k: v for k, v in f.items() if k != "expires"} for f in gift.dynamic_fields]
        db.commit()
        seed_default_categories(db)
        db.refresh(gift)
        assert [f["key"] for f in gift.dynamic_fields if f.get("expires")] == ["expiration_date"]


def test_create_category_expiry_only_on_date_fields(client):
    body = {"name": "Pets", "icon": "paw-print", "color": "teal"}
    bad = [{"key": "vet", "label": "Vet", "type": "text", "expires": True}]
    assert client.post("/api/categories", json={**body, "dynamic_fields": bad}).status_code == 422
    good = [{"key": "vaccine_due", "label": "Vaccine due", "type": "date", "expires": True}]
    res = client.post("/api/categories", json={**body, "dynamic_fields": good})
    assert res.status_code == 201
    assert res.json()["dynamic_fields"][0]["expires"] is True
