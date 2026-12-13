import { useId } from 'react'
import ModalShell from './ModalShell.jsx'

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Delete',
  danger = true,
  onConfirm,
  onCancel,
}) {
  const titleId = useId()
  const messageId = useId()
  return (
    <ModalShell labelledBy={titleId} describedBy={messageId} onClose={onCancel}>
      <h2 id={titleId} className="text-lg font-bold">
        {title}
      </h2>
      <p id={messageId} className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        {message}
      </p>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${danger ? 'bg-rose-700 hover:bg-rose-800' : 'bg-lagoon hover:bg-teal-800'}`}
        >
          {confirmLabel}
        </button>
      </div>
    </ModalShell>
  )
}
