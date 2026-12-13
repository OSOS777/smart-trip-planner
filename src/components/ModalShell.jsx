import { useRef } from 'react'
import { useFocusTrap } from '../hooks/useFocusTrap.js'

export default function ModalShell({
  labelledBy,
  describedBy,
  onClose,
  children,
  wide = false,
}) {
  const dialogRef = useRef(null)
  useFocusTrap(dialogRef, onClose)

  const handleMouseDown = (event) => {
    if (event.target === event.currentTarget) onClose()
  }

  return (
    <div
      role="presentation"
      onMouseDown={handleMouseDown}
      className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/60 sm:items-center sm:p-4"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-2xl sm:p-6 dark:bg-slate-900 dark:text-slate-100 dark:ring-1 dark:ring-slate-700 ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}
      >
        {children}
      </div>
    </div>
  )
}
