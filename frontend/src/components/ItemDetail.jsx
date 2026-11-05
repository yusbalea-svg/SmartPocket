import { useState } from 'react'
import { ExternalLink, FileText, Loader2, Pencil, Trash2 } from 'lucide-react'
import CategoryIcon from './CategoryIcon.jsx'
import CopyButton from './CopyButton.jsx'
import ExpiryBadge from './ExpiryBadge.jsx'
import { CategoryPlaceholder, PdfBadge } from './ItemCard.jsx'
import Modal from './Modal.jsx'
import { colorClasses } from '../lib/colors.js'
import { dateAlert } from '../lib/expiry.js'
import { formatFieldValue, formatTimestamp } from '../lib/format.js'

function Media({ item, category }) {
  const [broken, setBroken] = useState(false)
  const tile = colorClasses(category?.color).tile

  if (item.file_url && item.file_type?.startsWith('image/') && !broken) {
    return (
      <a href={item.file_url} target="_blank" rel="noreferrer" title="Open full size" className="block bg-slate-900">
        <img
          src={item.file_url}
          alt={item.title}
          onError={() => setBroken(true)}
          className="mx-auto max-h-[45vh] w-full object-contain md:max-h-[70vh]"
        />
      </a>
    )
  }
  if (item.file_type === 'application/pdf') {
    return (
      <div className="flex flex-col bg-slate-100 md:h-full">
        <iframe src={item.file_url} title={`${item.title} (PDF)`} className="hidden min-h-[60vh] w-full flex-1 md:block" />
        {/* Phones can't show PDFs inline reliably: show the first-page preview, tap to open the file. */}
        {item.thumbnail_url && !broken ? (
          <a href={item.file_url} target="_blank" rel="noreferrer" title="Open PDF" className="relative block bg-white md:hidden">
            <img
              src={item.thumbnail_url}
              alt={`First page of ${item.title}`}
              onError={() => setBroken(true)}
              className="mx-auto max-h-[45vh] w-full object-contain"
            />
            <PdfBadge />
          </a>
        ) : (
          <div className={`flex flex-col items-center gap-2 p-6 md:hidden ${tile}`}>
            <FileText className="size-12" aria-hidden="true" />
            <span className="text-sm font-semibold">PDF document</span>
          </div>
        )}
      </div>
    )
  }
  return <CategoryPlaceholder category={category} size="size-16" />
}

/** `onDelete` returns a promise; while it runs the dialog stays open, and a rejection is shown inline. */
function Actions({ onEdit, onDelete }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState(null)

  async function handleDelete() {
    setDeleting(true)
    setError(null)
    try {
      await onDelete()
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  if (confirming) {
    return (
      <div role="alertdialog" aria-labelledby="delete-confirm-text" className="flex flex-wrap items-center gap-3 border-t border-rose-200 bg-rose-50 px-5 py-3">
        <p id="delete-confirm-text" className="min-w-0 flex-1 text-sm text-rose-900">
          {error ?? "Delete this item? Its attached file is removed from disk too. This can't be undone."}
        </p>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={deleting}
          className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-white disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          autoFocus
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60"
        >
          {deleting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {deleting ? 'Deleting…' : 'Delete item'}
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3 border-t border-slate-200 px-5 py-3">
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
      >
        <Trash2 className="size-4" aria-hidden="true" />
        Delete
      </button>
      <span className="flex-1" />
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
      >
        <Pencil className="size-4" aria-hidden="true" />
        Edit
      </button>
    </div>
  )
}

export default function ItemDetail({ item, category, onClose, onEdit, onDelete }) {
  const badge = colorClasses(category?.color).badge
  const fields = category?.dynamic_fields ?? []

  const header = (
    <div className="space-y-1.5">
      {category && (
        <span className={`inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${badge}`}>
          <CategoryIcon name={category.icon} className="size-3 shrink-0" />
          <span className="truncate">{category.name}</span>
        </span>
      )}
      <h2 id="item-detail-title" className="text-xl font-semibold leading-snug break-words" dir="auto">
        {item.title}
      </h2>
    </div>
  )

  return (
    <Modal header={header} onClose={onClose} labelledBy="item-detail-title">
      <div className="grid flex-1 content-start overflow-y-auto md:content-stretch md:grid-cols-[3fr_2fr]">
        <div className="border-b border-slate-200 md:border-r md:border-b-0">
          <Media item={item} category={category} />
          {item.file_url && (
            <a
              href={item.file_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-1.5 border-t border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              Open file in a new tab
            </a>
          )}
        </div>

        <div className="space-y-6 p-5">
          {fields.length > 0 && (
            <section>
              <h3 className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">Details</h3>
              <dl className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
                {fields.map((field) => {
                  const raw = item.custom_data?.[field.key]
                  const display = formatFieldValue(raw, field.type)
                  const alert = field.type === 'date' && field.expires ? dateAlert(raw) : null
                  return (
                    <div key={field.key} className="flex items-center gap-3 px-3 py-2.5">
                      <dt className="w-2/5 shrink-0 text-sm text-slate-500">{field.label}</dt>
                      <dd className="flex min-w-0 flex-1 items-center justify-end gap-2 text-right">
                        {display == null ? (
                          <span className="text-sm text-slate-300">—</span>
                        ) : (
                          <>
                            <span className="flex min-w-0 flex-col items-end gap-1">
                              <span className="text-sm font-medium break-words text-slate-900" dir="auto">
                                {display}
                              </span>
                              {alert && <ExpiryBadge alert={alert} />}
                            </span>
                            {field.type === 'text' && <CopyButton value={raw} label={`Copy ${field.label}`} />}
                          </>
                        )}
                      </dd>
                    </div>
                  )
                })}
              </dl>
            </section>
          )}

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Notes</h3>
              {item.notes && <CopyButton value={item.notes} label="Copy notes" />}
            </div>
            {item.notes ? (
              <p className="rounded-xl bg-slate-50 p-3 text-sm leading-relaxed whitespace-pre-wrap break-words text-slate-800" dir="auto">
                {item.notes}
              </p>
            ) : (
              <p className="text-sm text-slate-400">No notes.</p>
            )}
          </section>

          <p className="text-xs text-slate-400">
            Added {formatTimestamp(item.created_at)}
            {/* created_at and updated_at differ by microseconds on insert; only show real edits. */}
            {new Date(item.updated_at) - new Date(item.created_at) > 60_000 && (
              <> · Updated {formatTimestamp(item.updated_at)}</>
            )}
          </p>
        </div>
      </div>
      <Actions onEdit={onEdit} onDelete={onDelete} />
    </Modal>
  )
}
