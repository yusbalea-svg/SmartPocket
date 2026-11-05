import { AlarmClock, CircleAlert } from 'lucide-react'

const TONES = {
  expired: 'bg-rose-600 text-white',
  urgent: 'bg-orange-500 text-white',
  soon: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300',
}

/** alert: { text, tone } from lib/expiry.js */
export default function ExpiryBadge({ alert, className = '' }) {
  const Icon = alert.tone === 'expired' ? CircleAlert : AlarmClock
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap shadow-sm ${TONES[alert.tone]} ${className}`}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {alert.text}
    </span>
  )
}
