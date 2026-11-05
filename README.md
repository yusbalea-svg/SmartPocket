# Smart Pocket — Personal Digital Vault

Local-first organizer for gift cards, warranties, recipes and notes. Spec: Confluence page
"PRD / HLD Personal Digital Vault ("Smart Pocket")" (space SD).

## Roadmap

- [x] Phase 1: Backend foundation (FastAPI, SQLite, models, seed data, file upload)
- [x] Phase 2: Frontend layout (dashboard, category tabs, search bar, card grid)
- [x] Phase 3: Dynamic category builder & "Add Item" modal
- [x] Phase 4: Expiration badges, quick-copy buttons & polish (plus edit / delete, FR-08)

## Quick start

Two terminals:

```powershell
# 1. Backend (http://localhost:8000)
cd backend
.venv\Scripts\uvicorn app.main:app --reload --port 8000

# 2. Frontend (http://localhost:5173)
cd frontend
npm run dev
```

Open http://localhost:5173. Optional sample data: `cd backend; .venv\Scripts\python -m app.demo`.

## Frontend

React 19 + Vite + Tailwind CSS 4 + Lucide icons, in `frontend/`. First-time setup: `npm install`.
The dev server proxies `/api` and `/uploads` to the backend on port 8000.

- `src/App.jsx` — page state: selected category, debounced search, item fetching, which dialog is open
- `src/components/` — `Header` (search), `CategoryTabs` (+ "New category"), `ItemGrid`, `ItemCard`,
  `ItemDetail` (copy buttons, edit / delete), `ItemFormModal` (add and edit), `NewCategoryModal`
  (name, icon, color, fields), `ExpiryBadge`, `Toast`
- `src/lib/expiry.js` — expiry alerts: date fields marked `expires` show a badge from 30 days before
  the date (amber), in the last 7 days (orange) and once passed (red)
- `src/lib/icons.js` — icons a category may use; `src/lib/colors.js` — badge color palette

## Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

- API docs: http://localhost:8000/docs
- Data: `backend/smartpocket.db` (created on first start, default categories seeded)
- Files: `backend/uploads/` (served at `/uploads/<name>`)

Run tests: `.venv\Scripts\python -m pytest -q`

### API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/categories` | All categories with `dynamic_fields` |
| POST | `/api/categories` | JSON body; 409 if the name exists |
| GET | `/api/items` | `?category_id=` and `?search=` (title, notes, custom fields) |
| GET | `/api/items/{id}` | Single item |
| POST | `/api/items` | multipart: `category_id`, `title`, `notes?`, `custom_data?` (JSON string), `file?` |
| PUT | `/api/items/{id}` | multipart, all fields optional; `remove_file=true` drops the file |
| DELETE | `/api/items/{id}` | Deletes the record and its file |

A field definition is `{key, label, type, expires}`; `type` is `text`, `number` or `date`, and
`expires: true` (date fields only) turns on expiry alerts. The default Gift Cards and Invoices &
Warranties expiration fields have it set; on startup, older databases get the flag added.

`custom_data` is checked against the category's fields: unknown keys are rejected, numbers
must be numeric, dates must be `YYYY-MM-DD`. Uploads: PNG, JPG, WEBP, PDF up to 15 MB, stored
as `{uuid4}_{original_filename}`.

PDFs get a first-page preview (`{stored_name}_thumb.webp`, exposed as `thumbnail_url`) rendered on
upload with pypdfium2. Unreadable PDFs still upload, just without a preview. On startup the server
adds any missing DB columns and creates previews for PDFs that don't have one yet.
