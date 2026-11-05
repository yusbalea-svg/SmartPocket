import { useState } from 'react'
import { FileText } from 'lucide-react'
import CategoryIcon from './CategoryIcon.jsx'
import ExpiryBadge from './ExpiryBadge.jsx'
import { colorClasses } from '../lib/colors.js'
import { itemAlert } from '../lib/expiry.js'
import { topFields } from '../lib/format.js'

function Preview({ item, category }) {
  const [broken, setBroken] = useState(false)
  const tile = colorClasses(category?.color).tile

  if (item.file_url && item.file_type?.startsWith('image/') && !broken) {
    return (
      <img
        src={item.file_url}
        alt=""
        loading="lazy"
        onError={() => setBroken(true)}
        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
      />
    )
  }
  if (item.file_type === 'application/pdf') {
    if (item.thumbnail_url && !broken) {
      // First page of the PDF, anchored to the top so the heading of the document shows.
      return (
        <div className="relative h-full bg-white">
          <img
            src={item.thumbnail_url}
            alt=""
            loading="lazy"
            onError={() => setBroken(true)}
            className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
          />
          <PdfBadge />
        </div>
      )
    }
    return (
      <div className={`flex h-full flex-col items-center justify-center gap-1 ${tile}`}>
        <FileText className="size-10" aria-hidden="true" />
        <span className="text-xs font-semibold tracking-wider">PDF</span>
      </div>
    )
  }
  // No image: every item shows its category's default artwork, so a category looks the same throughout.
  return <CategoryPlaceholder category={category} />
}

export function PdfBadge() {
  return (
    <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-rose-600 px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-white shadow">
      <FileText className="size-3" aria-hidden="true" />
      PDF
    </span>
  )
}

export function CategoryPlaceholder({ category, size = 'size-12' }) {
  return (
    <div className={`grid h-full min-h-40 place-items-center ${colorClasses(category?.color).tile}`}>
      <span className="grid place-items-center rounded-full bg-white/70 p-5 shadow-sm ring-1 ring-black/5">
        <CategoryIcon name={category?.icon} className={size} />
      </span>
    </div>
  )
}

export default function ItemCard({ item, category, onOpen }) {
  const fields = topFields(item, category)
  const badge = colorClasses(category?.color).badge
  const alert = itemAlert(item, category)

  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      aria-label={`Open ${item.title}${alert ? ` (${alert.text})` : ''}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white text-left shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:outline-none"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <Preview item={item} category={category} />
        {alert && <ExpiryBadge alert={alert} className="absolute top-2 left-2" />}
      </div>

      <div className="flex w-full flex-1 flex-col gap-3 p-4">
        <div className="space-y-1.5">
          {category && (
            <span className={`inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${badge}`}>
              <CategoryIcon name={category.icon} className="size-3 shrink-0" />
              <span className="truncate">{category.name}</span>
            </span>
          )}
          <h3 className="line-clamp-2 font-semibold leading-snug" dir="auto">
            {item.title}
          </h3>
        </div>

        {fields.length > 0 && (
          <dl className="mt-auto space-y-1 text-sm">
            {fields.map((field) => (
              <div key={field.key} className="flex justify-between gap-3">
                <dt className="truncate text-slate-500">{field.label}</dt>
                <dd className="truncate text-right font-medium text-slate-800" dir="auto">
                  {field.display}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </button>
  )
}
