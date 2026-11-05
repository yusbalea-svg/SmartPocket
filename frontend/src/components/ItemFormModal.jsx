import { useCallback, useState } from 'react'
import { FileText, Loader2, X } from 'lucide-react'
import CategoryIcon from './CategoryIcon.jsx'
import FileDropZone from './FileDropZone.jsx'
import Modal from './Modal.jsx'
import Toast from './Toast.jsx'
import { createItem, updateItem } from '../api.js'
import { colorClasses } from '../lib/colors.js'

const INPUT =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-200'

const INPUT_PROPS = {
  text: { type: 'text' },
  number: { type: 'number', step: 'any', inputMode: 'decimal' },
  date: { type: 'date' },
}

// Title placeholder per default category; custom categories fall back to a generic example.
const TITLE_EXAMPLES = {
  'Gift Cards': 'Zara Gift Card',
  'Invoices & Warranties': 'Dishwasher warranty',
  Recipes: "Grandma's shakshuka",
  'Credentials & Notes': 'Home Wi-Fi',
}

function titlePlaceholder(category) {
  if (!category) return ''
  const example = TITLE_EXAMPLES[category.name]
  return example ? `e.g. ${example}` : `Name this ${category.name} item`
}

// Stored files are named `{uuid4}_{original name}`; show the original.
const displayName = (path) => path.replace(/^[0-9a-f-]{36}_/i, '')

/** The file already attached to an item being edited. */
function CurrentFile({ item, onRemove }) {
  const preview = item.file_type?.startsWith('image/') ? item.file_url : item.thumbnail_url
  return (
    <div className="flex items-center gap-3 rounded-xl p-2 ring-1 ring-slate-200">
      {preview ? (
        <img src={preview} alt="" className="size-16 shrink-0 rounded-lg bg-white object-cover object-top" />
      ) : (
        <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
          <FileText className="size-7" aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" dir="auto">
          {displayName(item.file_path)}
        </p>
        <p className="text-xs text-slate-500">Current file · remove it to attach a different one</p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        aria-label="Remove current file"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}

function Field({ label, htmlFor, children, hint, required = false }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700">
        {label}
        {required && (
          <>
            <span className="ml-0.5 text-rose-600" aria-hidden="true">
              *
            </span>
            <span className="sr-only"> (required)</span>
          </>
        )}
        {hint && <span className="ml-1 font-normal text-slate-400">{hint}</span>}
      </label>
      {children}
    </div>
  )
}

/**
 * Add a new item, or edit `item` when given (FR-02, FR-08).
 * `onSaved(item)` receives the item as the server returned it.
 */
export default function ItemFormModal({ categories, item, defaultCategoryId, onClose, onSaved }) {
  const editing = Boolean(item)
  // Snapshot of the values when the form opened, used to detect unsaved changes.
  const [initial] = useState(() => ({
    categoryId: item?.category_id ?? defaultCategoryId ?? categories[0]?.id,
    title: item?.title ?? '',
    notes: item?.notes ?? '',
    customData: Object.fromEntries(Object.entries(item?.custom_data ?? {}).map(([k, v]) => [k, String(v)])),
  }))
  const [categoryId, setCategoryId] = useState(initial.categoryId)
  const [title, setTitle] = useState(initial.title)
  const [notes, setNotes] = useState(initial.notes)
  const [customData, setCustomData] = useState(initial.customData)
  const [file, setFile] = useState(null)
  const [keepFile, setKeepFile] = useState(Boolean(item?.file_path))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const showToast = useCallback((t) => setToast({ ...t, id: Date.now() }), [])
  const dismissToast = useCallback(() => setToast(null), [])

  const category = categories.find((c) => c.id === categoryId)
  const fields = category?.dynamic_fields ?? []
  const dirty =
    categoryId !== initial.categoryId ||
    title !== initial.title ||
    notes !== initial.notes ||
    Boolean(file) ||
    keepFile !== Boolean(item?.file_path) ||
    fields.some((f) => (customData[f.key] ?? '') !== (initial.customData[f.key] ?? ''))

  function requestClose() {
    if (saving) return
    const question = editing ? 'Discard your changes?' : 'Discard this item? What you entered will be lost.'
    if (dirty && !window.confirm(question)) return
    onClose()
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!title.trim()) {
      setError('Please give the item a title.')
      return
    }
    // Values typed under a previously selected category are kept in state; send only this category's.
    const payload = Object.fromEntries(
      fields.map((f) => [f.key, customData[f.key]]).filter(([, v]) => v != null && String(v).trim() !== ''),
    )
    setSaving(true)
    setError(null)
    const fieldsToSend = { categoryId, title: title.trim(), notes: notes.trim(), customData: payload, file }
    try {
      const saved = editing
        ? await updateItem(item.id, { ...fieldsToSend, removeFile: Boolean(item.file_path) && !keepFile && !file })
        : await createItem(fieldsToSend)
      onSaved(saved)
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  const header = (
    <h2 id="item-form-title" className="text-xl font-semibold">
      {editing ? 'Edit item' : 'Add item'}
    </h2>
  )

  return (
    <Modal header={header} onClose={requestClose} labelledBy="item-form-title" width="sm:w-[min(40rem,calc(100%-2rem))]">
      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col" noValidate>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">Category</legend>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const active = c.id === categoryId
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategoryId(c.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                      active
                        ? colorClasses(c.color).active
                        : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <CategoryIcon name={c.icon} className="size-4" />
                    {c.name}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <Field label="Title" htmlFor="item-title" required>
            <input
              id="item-title"
              className={INPUT}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={255}
              placeholder={titlePlaceholder(category)}
              dir="auto"
              autoFocus
              required
              aria-required="true"
            />
          </Field>

          {fields.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((f) => (
                <Field key={`${categoryId}-${f.key}`} label={f.label} htmlFor={`field-${f.key}`} hint="(optional)">
                  <input
                    id={`field-${f.key}`}
                    className={INPUT}
                    {...INPUT_PROPS[f.type]}
                    value={customData[f.key] ?? ''}
                    onChange={(e) => setCustomData((d) => ({ ...d, [f.key]: e.target.value }))}
                    dir={f.type === 'text' ? 'auto' : undefined}
                  />
                </Field>
              ))}
            </div>
          )}

          <Field label="File" hint="(optional)">
            {keepFile ? (
              <CurrentFile item={item} onRemove={() => setKeepFile(false)} />
            ) : (
              <FileDropZone file={file} onChange={setFile} onReject={showToast} />
            )}
          </Field>

          <Field label="Notes" htmlFor="item-notes" hint="(optional)">
            <textarea
              id="item-notes"
              className={`${INPUT} min-h-28 resize-y`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anything worth remembering: recipe steps, where it's kept, conditions…"
              dir="auto"
            />
          </Field>
        </div>

        <div className="flex items-center gap-3 border-t border-slate-200 px-5 py-3">
          {error ? (
            <p role="alert" className="min-w-0 flex-1 text-sm text-rose-600">
              {error}
            </p>
          ) : (
            <span className="flex-1" />
          )}
          <button
            type="button"
            onClick={requestClose}
            disabled={saving}
            className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {saving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Save item'}
          </button>
        </div>
      </form>
      <Toast toast={toast} onDismiss={dismissToast} />
    </Modal>
  )
}
