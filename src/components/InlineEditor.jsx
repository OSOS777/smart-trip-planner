import { useEffect, useRef, useState } from 'react'

export default function InlineEditor({
  value,
  onSave,
  label,
  display,
  type = 'text',
  className = '',
  inputClassName = '',
  maxLength = 60,
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const inputRef = useRef(null)
  const buttonRef = useRef(null)
  const finished = useRef(false)
  const restoreFocus = useRef(false)

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
    if (!editing && restoreFocus.current && buttonRef.current) {
      buttonRef.current.focus()
      restoreFocus.current = false
    }
  }, [editing])

  const start = () => {
    finished.current = false
    setDraft(String(value))
    setEditing(true)
  }

  const finish = (save, fromKeyboard) => {
    if (finished.current) return
    finished.current = true
    restoreFocus.current = fromKeyboard
    setEditing(false)
    if (save && draft.trim() !== '' && draft.trim() !== String(value)) onSave(draft)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      finish(true, true)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      finish(false, true)
    }
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        type={type}
        value={draft}
        maxLength={type === 'text' ? maxLength : undefined}
        min={type === 'number' ? 0 : undefined}
        step={type === 'number' ? 'any' : undefined}
        aria-label={`Edit ${label}`}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => finish(true, false)}
        className={`w-full rounded-md border border-lagoon bg-white px-2 py-1 text-slate-900 dark:bg-slate-800 dark:text-slate-100 ${inputClassName}`}
      />
    )
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={start}
      aria-label={`Edit ${label}: ${value}`}
      title="Click to edit"
      className={`rounded-md px-1 text-left hover:bg-slate-500/10 ${className}`}
    >
      {display ?? value}
    </button>
  )
}
