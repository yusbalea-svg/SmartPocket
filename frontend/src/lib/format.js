// The UI is in English; pin the locale so dates don't switch language with the OS (e.g. "14 Mar 2025").
const LOCALE = 'en-GB'
const dateFormat = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
const numberFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 })

export function formatFieldValue(value, type) {
  if (value == null || value === '') return null
  if (type === 'date') {
    // Dates are stored as YYYY-MM-DD; parse as local midnight so the day doesn't shift.
    const [y, m, d] = String(value).split('-').map(Number)
    const parsed = new Date(y, m - 1, d)
    return Number.isNaN(parsed.getTime()) ? String(value) : dateFormat.format(parsed)
  }
  if (type === 'number') {
    const n = Number(value)
    return Number.isNaN(n) ? String(value) : numberFormat.format(n)
  }
  return String(value)
}

const timestampFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' })

export function formatTimestamp(iso) {
  const parsed = new Date(iso)
  return Number.isNaN(parsed.getTime()) ? '' : timestampFormat.format(parsed)
}

/** The first `limit` fields of the category that have a value on this item. */
export function topFields(item, category, limit = 3) {
  if (!category) return []
  return category.dynamic_fields
    .map((field) => ({ ...field, display: formatFieldValue(item.custom_data?.[field.key], field.type) }))
    .filter((field) => field.display != null)
    .slice(0, limit)
}
