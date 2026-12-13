import { memo, useCallback, useState } from 'react'
import Icon from './Icons.jsx'
import { TAG_BARS, TAG_STYLES, formatCurrency, formatDuration } from '../utils/helpers.js'

const MOVE_KEYS = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
}

function ActivityCard({ activity, currency, onOpen, onDelete, onMove }) {
  const [dragging, setDragging] = useState(false)

  const handleDragStart = useCallback(
    (event) => {
      event.dataTransfer.setData('text/plain', activity.id)
      event.dataTransfer.effectAllowed = 'move'
      setDragging(true)
    },
    [activity.id],
  )

  const handleDragEnd = useCallback(() => setDragging(false), [])

  const handleKeyDown = useCallback(
    (event) => {
      if (!event.altKey) return
      const direction = MOVE_KEYS[event.key]
      if (!direction) return
      event.preventDefault()
      onMove(activity.id, direction)
    },
    [activity.id, onMove],
  )

  const shownTags = activity.tags.slice(0, 3)
  const hiddenCount = activity.tags.length - shownTags.length

  return (
    <div
      role="presentation"
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className={`relative flex h-full cursor-grab overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition-opacity active:cursor-grabbing dark:border-slate-700 dark:bg-slate-800 ${dragging ? 'opacity-40' : 'opacity-100'}`}
    >
      <span
        aria-hidden="true"
        className={`w-1.5 shrink-0 ${TAG_BARS[activity.tags[0]] ?? 'bg-slate-400'}`}
      />
      <div className="flex min-w-0 flex-1 flex-col justify-between px-3 py-2">
        <div className="flex items-start gap-2">
          <button
            type="button"
            data-card-id={activity.id}
            onClick={() => onOpen(activity.id)}
            onKeyDown={handleKeyDown}
            aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown"
            className="min-w-0 flex-1 truncate rounded text-left text-sm font-semibold text-slate-900 hover:underline dark:text-slate-100"
          >
            {activity.title}
          </button>
          <button
            type="button"
            onClick={() => onDelete(activity.id)}
            aria-label={`Delete ${activity.title}`}
            className="-mr-1 rounded p-1 text-slate-600 hover:bg-rose-100 hover:text-rose-800 dark:text-slate-300 dark:hover:bg-rose-900/50 dark:hover:text-rose-100"
          >
            <Icon name="trash" />
          </button>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1">
            <Icon name="clock" className="h-3.5 w-3.5" />
            {formatDuration(activity.duration)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Icon name="cash" className="h-3.5 w-3.5" />
            {formatCurrency(activity.cost, currency)}
          </span>
        </div>
        <div className="flex items-center gap-1 overflow-hidden">
          {shownTags.map((tag) => (
            <span
              key={tag}
              className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${TAG_STYLES[tag] ?? 'bg-slate-200 text-slate-900'}`}
            >
              {tag}
            </span>
          ))}
          {hiddenCount > 0 && (
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
              +{hiddenCount}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default memo(ActivityCard)
