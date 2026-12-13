import { useEffect, useId, useRef, useState } from 'react'
import ModalShell from './ModalShell.jsx'
import Icon from './Icons.jsx'
import {
  TAGS,
  TAG_STYLES,
  formatCurrency,
  formatDateTime,
  formatDuration,
} from '../utils/helpers.js'
import { validateActivity } from '../utils/validators.js'

function toForm(activity, defaultDayId) {
  if (!activity) {
    return {
      title: '',
      notes: '',
      duration: '60',
      cost: '0',
      tags: [],
      dayId: defaultDayId,
    }
  }
  return {
    title: activity.title,
    notes: activity.notes,
    duration: String(activity.duration),
    cost: String(activity.cost),
    tags: activity.tags,
    dayId: activity.dayId,
  }
}

const field =
  'w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100'

const buttonSecondary =
  'rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800'

const buttonPrimary =
  'rounded-lg bg-lagoon px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800'

export default function ActivityDetailModal({
  activity,
  days,
  defaultDayId,
  currency,
  onSave,
  onDelete,
  onClose,
}) {
  const isNew = !activity
  const [mode, setMode] = useState(isNew ? 'edit' : 'view')
  const [form, setForm] = useState(() => toForm(activity, defaultDayId))
  const [errors, setErrors] = useState({})
  const baseId = useId()
  const titleInput = useRef(null)
  const editButton = useRef(null)

  useEffect(() => {
    if (mode === 'edit' && titleInput.current) titleInput.current.focus()
    if (mode === 'view' && editButton.current) editButton.current.focus()
  }, [mode])

  const dayTitle = (id) => days.find((d) => d.id === id)?.title ?? 'Unknown day'

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const toggleTag = (tag) =>
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag],
    }))

  const handleSubmit = (event) => {
    event.preventDefault()
    const found = validateActivity(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    onSave({
      title: form.title.trim(),
      notes: form.notes.trim(),
      duration: Number(form.duration),
      cost: Math.round(Number(form.cost) * 100) / 100,
      tags: form.tags,
      dayId: form.dayId,
    })
  }

  const cancelEdit = () => {
    if (isNew) {
      onClose()
      return
    }
    setForm(toForm(activity, defaultDayId))
    setErrors({})
    setMode('view')
  }

  const heading = isNew
    ? 'New activity'
    : mode === 'edit'
      ? 'Edit activity'
      : activity.title
  const headingId = `${baseId}-heading`

  const errorProps = (key) => ({
    'aria-invalid': errors[key] ? 'true' : undefined,
    'aria-describedby': errors[key] ? `${baseId}-${key}-error` : undefined,
  })

  const errorText = (key) =>
    errors[key] ? (
      <p
        id={`${baseId}-${key}-error`}
        role="alert"
        className="mt-1 text-sm font-medium text-rose-700 dark:text-rose-300"
      >
        {errors[key]}
      </p>
    ) : null

  if (mode === 'view' && activity) {
    return (
      <ModalShell labelledBy={headingId} onClose={onClose}>
        <div className="flex items-start justify-between gap-3">
          <h2 id={headingId} className="text-xl font-bold">
            {heading}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Icon name="x" />
          </button>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="font-semibold text-slate-600 dark:text-slate-300">Day</dt>
            <dd>{dayTitle(activity.dayId)}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600 dark:text-slate-300">Duration</dt>
            <dd>{formatDuration(activity.duration)}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600 dark:text-slate-300">
              Estimated cost
            </dt>
            <dd>{formatCurrency(activity.cost, currency)}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600 dark:text-slate-300">Tags</dt>
            <dd className="mt-1 flex flex-wrap gap-1">
              {activity.tags.length === 0 && <span>None</span>}
              {activity.tags.map((tag) => (
                <span
                  key={tag}
                  className={`rounded px-2 py-0.5 text-xs font-medium ${TAG_STYLES[tag] ?? ''}`}
                >
                  {tag}
                </span>
              ))}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="font-semibold text-slate-600 dark:text-slate-300">Notes</dt>
            <dd className="whitespace-pre-wrap">{activity.notes || 'No notes yet.'}</dd>
          </div>
        </dl>

        <p className="mt-4 text-xs text-slate-600 dark:text-slate-300">
          Version {activity.version}. Last changed{' '}
          {formatDateTime(activity.lastModifiedAt)}.
        </p>

        <div className="mt-6 flex flex-wrap justify-between gap-3">
          <button
            type="button"
            onClick={() => onDelete(activity.id)}
            className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-50 dark:border-rose-700 dark:text-rose-200 dark:hover:bg-rose-950"
          >
            Delete
          </button>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className={buttonSecondary}>
              Close
            </button>
            <button
              ref={editButton}
              type="button"
              onClick={() => setMode('edit')}
              className={buttonPrimary}
            >
              Edit
            </button>
          </div>
        </div>
      </ModalShell>
    )
  }

  return (
    <ModalShell labelledBy={headingId} onClose={onClose}>
      <h2 id={headingId} className="text-xl font-bold">
        {heading}
      </h2>
      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div>
          <label htmlFor={`${baseId}-title`} className="mb-1 block text-sm font-semibold">
            Title
          </label>
          <input
            ref={titleInput}
            id={`${baseId}-title`}
            type="text"
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
            className={field}
            {...errorProps('title')}
          />
          {errorText('title')}
        </div>

        <div>
          <label htmlFor={`${baseId}-notes`} className="mb-1 block text-sm font-semibold">
            Notes
          </label>
          <textarea
            id={`${baseId}-notes`}
            rows={3}
            value={form.notes}
            onChange={(event) => update('notes', event.target.value)}
            className={field}
            {...errorProps('notes')}
          />
          {errorText('notes')}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={`${baseId}-duration`}
              className="mb-1 block text-sm font-semibold"
            >
              Duration (minutes)
            </label>
            <input
              id={`${baseId}-duration`}
              type="number"
              inputMode="numeric"
              min="1"
              value={form.duration}
              onChange={(event) => update('duration', event.target.value)}
              className={field}
              {...errorProps('duration')}
            />
            {errorText('duration')}
          </div>
          <div>
            <label
              htmlFor={`${baseId}-cost`}
              className="mb-1 block text-sm font-semibold"
            >
              Estimated cost (L.E.)
            </label>
            <input
              id={`${baseId}-cost`}
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={form.cost}
              onChange={(event) => update('cost', event.target.value)}
              className={field}
              {...errorProps('cost')}
            />
            {errorText('cost')}
          </div>
        </div>

        <div>
          <label htmlFor={`${baseId}-day`} className="mb-1 block text-sm font-semibold">
            Day
          </label>
          <select
            id={`${baseId}-day`}
            value={form.dayId}
            onChange={(event) => update('dayId', event.target.value)}
            className={field}
            {...errorProps('dayId')}
          >
            {days.map((day) => (
              <option key={day.id} value={day.id}>
                {day.title}
              </option>
            ))}
          </select>
          {errorText('dayId')}
        </div>

        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Category tags</legend>
          <div className="flex flex-wrap gap-2">
            {TAGS.map((tag) => {
              const active = form.tags.includes(tag)
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTag(tag)}
                  className={`rounded-full border px-3 py-1 text-sm font-medium ${active ? 'border-lagoon bg-lagoon text-white' : 'border-slate-400 hover:bg-slate-100 dark:border-slate-500 dark:hover:bg-slate-800'}`}
                >
                  {tag}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={cancelEdit} className={buttonSecondary}>
            Cancel
          </button>
          <button type="submit" className={buttonPrimary}>
            {isNew ? 'Add activity' : 'Save changes'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}
