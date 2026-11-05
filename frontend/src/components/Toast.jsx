import { useEffect, useRef } from 'react'
import { AlertCircle, CircleCheck, X } from 'lucide-react'

const AUTO_DISMISS_MS = 7000

/**
 * Pop-up notification pinned to the top of the screen. toast: { id, title, message?, tone?: 'error' | 'success' }
 * It is shown as a popover, which puts it in the top layer above any dialog that was already open,
 * including one opened in the same render (its showModal() effect runs first when that dialog comes
 * earlier in the tree).
 */
export default function Toast({ toast, onDismiss }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(onDismiss, AUTO_DISMISS_MS)
    return () => clearTimeout(id)
  }, [toast, onDismiss])

  useEffect(() => {
    const el = ref.current
    if (el && !el.matches(':popover-open')) el.showPopover?.()
  }, [toast])

  if (!toast) return null
  const success = toast.tone === 'success'
  const Icon = success ? CircleCheck : AlertCircle

  return (
    <div
      ref={ref}
      popover="manual"
      role={success ? 'status' : 'alert'}
      // `key` restarts the entry animation when a new message replaces an old one.
      key={toast.id}
      className="fixed inset-x-0 top-4 bottom-auto z-50 mx-auto my-0 flex border-0 w-fit max-w-[calc(100%-2rem)] items-start gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-2xl transition duration-200 starting:-translate-y-3 starting:opacity-0"
    >
      <Icon className={`mt-0.5 size-5 shrink-0 ${success ? 'text-emerald-400' : 'text-rose-400'}`} aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold">{toast.title}</p>
        {toast.message && <p className="mt-0.5 text-slate-300">{toast.message}</p>}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="-mr-1 rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
        aria-label="Dismiss notification"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}
