import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

/**
 * Modal shell on top of native <dialog>: Esc-to-close, focus trap and inert background come for free.
 * `onClose` is called for Esc, the ✕ button and backdrop clicks.
 */
export default function Modal({ header, onClose, labelledBy, width = 'sm:w-[min(64rem,calc(100%-2rem))]', children }) {
  const dialogRef = useRef(null)

  // No dialog.close() on cleanup: it would fire onClose again (StrictMode runs effects twice).
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        // Let the parent decide (e.g. confirm discarding unsaved changes).
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === dialogRef.current && onClose()}
      aria-labelledby={labelledBy}
      className={`m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-slate-900/60 backdrop:backdrop-blur-sm sm:m-auto sm:h-auto sm:max-h-[90vh] ${width}`}
    >
      <div className="flex h-full flex-col overflow-hidden bg-white sm:max-h-[90vh] sm:rounded-2xl sm:shadow-2xl">
        <div className="flex items-start gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0 flex-1">{header}</div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 outline-none hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-slate-300"
            aria-label="Close"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
