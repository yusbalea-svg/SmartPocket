import { useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import CategoryIcon from './CategoryIcon.jsx'
import Modal from './Modal.jsx'
import { createCategory } from '../api.js'
import { COLOR_NAMES, colorClasses } from '../lib/colors.js'
import { CATEGORY_ICONS } from '../lib/icons.js'

// Width is left to each use: field rows put the name and the type side by side.
const INPUT_BASE =
  'rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-200'
const INPUT = `w-full ${INPUT_BASE}`

const MAX_FIELDS = 20
const FIELD_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
]

let nextRowId = 1
const newRow = () => ({ id: nextRowId++, label: '', type: 'text', expires: false })

/**
 * The API wants snake_case keys (`^[a-z][a-z0-9_]{0,49}$`). Labels in other scripts (e.g. Hebrew)
 * have no usable letters, so those fall back to `field_N`.
 */
function toKeys(labels) {
  const used = new Set()
  return labels.map((label, i) => {
    let base = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^[^a-z]+|_+$/g, '')
      .slice(0, 40)
    if (!base) base = `field_${i + 1}`
    let key = base
    for (let n = 2; used.has(key); n++) key = `${base}_${n}`
    used.add(key)
    return key
  })
}

export default function NewCategoryModal({ categories, onClose, onCreated }) {
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('folder')
  const [color, setColor] = useState('indigo')
  const [rows, setRows] = useState(() => [newRow()])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const filledRows = rows.filter((r) => r.label.trim())
  const dirty = Boolean(name.trim() || filledRows.length)

  function updateRow(id, patch) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  function requestClose() {
    if (saving) return
    if (dirty && !window.confirm('Discard this category? What you entered will be lost.')) return
    onClose()
  }

  function validate() {
    const trimmed = name.trim()
    if (!trimmed) return 'Please give the category a name.'
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      return `A category called "${trimmed}" already exists.`
    }
    const labels = filledRows.map((r) => r.label.trim().toLowerCase())
    const repeated = labels.find((l, i) => labels.indexOf(l) !== i)
    if (repeated) return `Two fields are both called "${repeated}". Give each field its own name.`
    return null
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const problem = validate()
    if (problem) {
      setError(problem)
      return
    }
    // Rows left without a label are treated as unused and dropped.
    const keys = toKeys(filledRows.map((r) => r.label.trim()))
    const dynamicFields = filledRows.map((r, i) => ({
      key: keys[i],
      label: r.label.trim(),
      type: r.type,
      expires: r.type === 'date' && r.expires,
    }))
    setSaving(true)
    setError(null)
    try {
      onCreated(await createCategory({ name: name.trim(), icon, color, dynamic_fields: dynamicFields }))
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  const header = (
    <h2 id="new-category-title" className="text-xl font-semibold">
      New category
    </h2>
  )

  return (
    <Modal header={header} onClose={requestClose} labelledBy="new-category-title" width="sm:w-[min(40rem,calc(100%-2rem))]">
      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col" noValidate>
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          <div className="space-y-1.5">
            <label htmlFor="category-name" className="block text-sm font-medium text-slate-700">
              Name
              <span className="ml-0.5 text-rose-600" aria-hidden="true">
                *
              </span>
              <span className="sr-only"> (required)</span>
            </label>
            <input
              id="category-name"
              className={INPUT}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              placeholder="e.g. Travel Docs"
              dir="auto"
              autoFocus
              required
              aria-required="true"
            />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">Icon</legend>
            <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-9">
              {Object.keys(CATEGORY_ICONS).map((key) => {
                const active = key === icon
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    aria-label={key.replace(/-/g, ' ')}
                    title={key.replace(/-/g, ' ')}
                    onClick={() => setIcon(key)}
                    className={`grid aspect-square place-items-center rounded-xl transition ${
                      active ? colorClasses(color).active : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <CategoryIcon name={key} className="size-5" />
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">Color</legend>
            <div className="flex flex-wrap gap-2">
              {COLOR_NAMES.map((c) => {
                const active = c === color
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={active}
                    aria-label={c}
                    title={c}
                    onClick={() => setColor(c)}
                    className={`size-8 rounded-full transition ${colorClasses(c).active} ${
                      active ? 'ring-2 ring-slate-900 ring-offset-2' : 'hover:scale-110'
                    }`}
                  />
                )
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium text-slate-700">
              Fields <span className="font-normal text-slate-400">(optional)</span>
            </legend>
            <p className="mt-0.5 mb-3 text-xs text-slate-500">
              The details you fill in for each item in this category. Every item also gets a title, notes and a file.
            </p>
            <ul className="space-y-2">
              {rows.map((row, i) => (
                <li key={row.id} className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
                  <div className="flex items-center gap-2">
                    <input
                      className={`${INPUT_BASE} min-w-0 flex-1`}
                      value={row.label}
                      onChange={(e) => updateRow(row.id, { label: e.target.value })}
                      maxLength={100}
                      placeholder={i === 0 ? 'e.g. Passport number' : 'Field name'}
                      aria-label={`Field ${i + 1} name`}
                      dir="auto"
                    />
                    <select
                      className={`${INPUT_BASE} w-28 shrink-0`}
                      value={row.type}
                      onChange={(e) => updateRow(row.id, { type: e.target.value })}
                      aria-label={`Field ${i + 1} type`}
                    >
                      {FIELD_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setRows((rs) => rs.filter((r) => r.id !== row.id))}
                      className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-white hover:text-rose-600"
                      aria-label={`Remove field ${i + 1}`}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  {row.type === 'date' && (
                    <label className="mt-2 flex items-center gap-2 px-1 text-sm text-slate-600">
                      <input
                        type="checkbox"
                        checked={row.expires}
                        onChange={(e) => updateRow(row.id, { expires: e.target.checked })}
                        className="size-4 accent-slate-900"
                      />
                      Expiry date: show an alert in the last 30 days
                    </label>
                  )}
                </li>
              ))}
            </ul>
            {rows.length < MAX_FIELDS && (
              <button
                type="button"
                onClick={() => setRows((rs) => [...rs, newRow()])}
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add field
              </button>
            )}
          </fieldset>

          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Preview</p>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium ${colorClasses(color).active}`}
            >
              <CategoryIcon name={icon} className="size-4" />
              <span dir="auto">{name.trim() || 'New category'}</span>
            </span>
          </div>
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
            {saving ? 'Creating…' : 'Create category'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
