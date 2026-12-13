import { useEffect } from 'react'
import Icon from './Icons.jsx'

const TONES = {
  error: 'bg-rose-700 text-white',
  success: 'bg-emerald-800 text-white',
  info: 'bg-slate-800 text-white dark:bg-slate-700',
}

function ToastItem({ toast, onDismiss }) {
  useEffect(() => {
    const delay = toast.type === 'error' ? 7000 : 4500
    const timer = setTimeout(() => onDismiss(toast.id), delay)
    return () => clearTimeout(timer)
  }, [toast, onDismiss])

  return (
    <div
      className={`flex items-start gap-3 rounded-lg px-4 py-3 text-sm shadow-lg ${TONES[toast.type] ?? TONES.info}`}
    >
      <p className="flex-1 leading-snug">{toast.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="rounded p-0.5 hover:bg-white/20"
      >
        <Icon name="x" />
      </button>
    </div>
  )
}

export default function Toast({ toasts, onDismiss }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-96"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastItem toast={toast} onDismiss={onDismiss} />
        </div>
      ))}
    </div>
  )
}
