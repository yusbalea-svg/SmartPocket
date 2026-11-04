import { useEffect, useMemo, useRef, useState } from 'react'
import { FileText, Upload, X } from 'lucide-react'
import { ACCEPT_ATTR, SUPPORTED_LABEL, checkFile, formatBytes } from '../lib/files.js'

/** `onReject({ title, message })` is called when a file can't be used, so the parent can notify the user. */
export default function FileDropZone({ file, onChange, onReject }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState(null)

  const previewUrl = useMemo(() => (file?.type.startsWith('image/') ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl])

  function pick(files) {
    const candidate = files?.[0]
    if (!candidate) return
    const problem = checkFile(candidate)
    setError(problem)
    if (problem) {
      onReject?.(problem)
      return
    }
    if (files.length > 1) {
      onReject?.({
        title: 'Only one file can be attached',
        message: `Attached "${candidate.name}"; the other ${files.length - 1} were ignored.`,
      })
    }
    onChange(candidate)
  }

  if (file) {
    return (
      <div className="flex items-center gap-3 rounded-xl p-2 ring-1 ring-slate-200">
        {previewUrl ? (
          <img src={previewUrl} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
        ) : (
          <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
            <FileText className="size-7" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium" dir="auto">
            {file.name}
          </p>
          <p className="text-xs text-slate-500">{formatBytes(file.size)}</p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          aria-label="Remove file"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    )
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          pick(e.dataTransfer.files)
        }}
        aria-describedby="file-drop-help"
        className={`flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
          error
            ? 'border-rose-300 bg-rose-50/50'
            : dragging
              ? 'border-slate-900 bg-slate-100'
              : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'
        }`}
      >
        <Upload className="size-6 text-slate-400" aria-hidden="true" />
        <span className="text-sm font-medium text-slate-700">Drop a file here or click to choose</span>
        <span id="file-drop-help" className="text-xs text-slate-500">
          Supported: {SUPPORTED_LABEL} · up to 15 MB
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files)
          e.target.value = '' // allow re-picking the same file after removing it
        }}
      />
      {error && (
        <p className="mt-1.5 text-sm text-rose-600">
          {error.title}. {error.message}
        </p>
      )}
    </div>
  )
}
