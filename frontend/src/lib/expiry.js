// FR-06: date fields flagged `expires` get an alert badge once the date is this close.
export const ALERT_WINDOW_DAYS = 30
const URGENT_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000

/** Whole days from today until a stored YYYY-MM-DD date (negative once it has passed). */
export function daysUntil(isoDate, today = new Date()) {
  const [y, m, d] = String(isoDate).split('-').map(Number)
  const target = new Date(y, m - 1, d)
  if (Number.isNaN(target.getTime())) return null
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  // Round: daylight-saving changes make some days 23 or 25 hours long.
  return Math.round((target - start) / DAY_MS)
}

function describe(days) {
  if (days < -ALERT_WINDOW_DAYS) return 'Expired'
  if (days < -1) return `Expired ${-days} days ago`
  if (days === -1) return 'Expired yesterday'
  if (days === 0) return 'Expires today'
  if (days === 1) return 'Expires tomorrow'
  return `Expires in ${days} days`
}

/** Alert for one field value, or null if it isn't due within the window. tone: expired | urgent | soon */
export function dateAlert(value) {
  if (!value) return null
  const days = daysUntil(value)
  if (days == null || days > ALERT_WINDOW_DAYS) return null
  return { days, text: describe(days), tone: days < 0 ? 'expired' : days <= URGENT_DAYS ? 'urgent' : 'soon' }
}

/** The most pressing alert across the item's expiry fields, with the field it came from. */
export function itemAlert(item, category) {
  let best = null
  for (const field of category?.dynamic_fields ?? []) {
    if (field.type !== 'date' || !field.expires) continue
    const alert = dateAlert(item.custom_data?.[field.key])
    if (alert && (!best || alert.days < best.days)) best = { ...alert, field }
  }
  return best
}
