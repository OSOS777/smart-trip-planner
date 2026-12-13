import { useId } from 'react'
import ModalShell from './ModalShell.jsx'
import { button } from '../utils/styles.js'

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
        <button type="button" onClick={onCancel} className={button.secondary}>
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={danger ? button.danger : button.primary}
        >
          {confirmLabel}
        </button>
      </div>
    </ModalShell>
  )
}