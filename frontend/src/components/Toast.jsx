import { useEffect } from 'react'
import { AlertCircle, X } from 'lucide-react'

const AUTO_DISMISS_MS = 7000

/**
 * Pop-up notification pinned to the top of the screen.
 * Render it inside an open <dialog> when one is showing; otherwise the dialog's backdrop would cover it.
 */
export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(onDismiss, AUTO_DISMISS_MS)
    return () => clearTimeout(id)
  }, [toast, onDismiss])

  if (!toast) return null

  return (
    <div
      role="alert"
      // `key` restarts the entry animation when a new message replaces an old one.
      key={toast.id}
      className="fixed inset-x-0 top-4 z-50 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-start gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-2xl transition duration-200 starting:-translate-y-3 starting:opacity-0"
    >
      <AlertCircle className="mt-0.5 size-5 shrink-0 text-rose-400" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold">{toast.title}</p>
        <p className="mt-0.5 text-slate-300">{toast.message}</p>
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
