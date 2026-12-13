import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ActivityCard from './ActivityCard.jsx'
import InlineEditor from './InlineEditor.jsx'
import Icon from './Icons.jsx'
import { OVERPACKED_MINUTES, formatCurrency, formatDuration } from '../utils/helpers.js'

const ROW_HEIGHT = 96
const CARD_HEIGHT = 88
const VIEW_HEIGHT = 520
const OVERSCAN = 4
const VIRTUAL_THRESHOLD = 30

function DropMarker() {
  return (
    <li
      aria-hidden="true"
      className="-my-1 h-1 list-none rounded-full bg-lagoon dark:bg-teal-300"
    />
  )
}

function DayColumn({
  day,
  activities,
  totals,
  filtering,
  currency,
  onRename,
  onArchive,
  onAdd,
  onOpen,
  onDelete,
  onMove,
  onDropCard,
}) {
  const [dragOver, setDragOver] = useState(false)
  const [dropIndex, setDropIndex] = useState(null)
  const [scrollTop, setScrollTop] = useState(0)
  const scrollRef = useRef(null)

  const virtual = activities.length > VIRTUAL_THRESHOLD
  const overpacked = totals.duration > OVERPACKED_MINUTES
  const durationText = useMemo(() => formatDuration(totals.duration), [totals.duration])
  const costText = useMemo(
    () => formatCurrency(totals.cost, currency),
    [totals.cost, currency],
  )

  const findDropIndex = useCallback(
    (event) => {
      const container = scrollRef.current
      if (!container) return activities.length
      const nodes = container.querySelectorAll('[data-index]')
      let lastIndex = -1
      for (const node of nodes) {
        const rect = node.getBoundingClientRect()
        const index = Number(node.dataset.index)
        if (event.clientY < rect.top + rect.height / 2) return index
        lastIndex = index
      }
      return lastIndex < 0 ? activities.length : lastIndex + 1
    },
    [activities.length],
  )

  const handleDragOver = useCallback(
    (event) => {
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
      setDragOver(true)
      setDropIndex(findDropIndex(event))
    },
    [findDropIndex],
  )

  const handleDragLeave = useCallback((event) => {
    if (event.currentTarget.contains(event.relatedTarget)) return
    setDragOver(false)
    setDropIndex(null)
  }, [])

  const handleDrop = useCallback(
    (event) => {
      event.preventDefault()
      const id = event.dataTransfer.getData('text/plain')
      const index = findDropIndex(event)
      setDragOver(false)
      setDropIndex(null)
      if (!id) return
      const before = activities[index]?.id ?? null
      onDropCard(id, day.id, before)
    },
    [activities, day.id, findDropIndex, onDropCard],
  )

  useEffect(() => {
    const onReveal = (event) => {
      const index = activities.findIndex((a) => a.id === event.detail.id)
      if (index < 0 || !scrollRef.current) return
      const top = Math.max(0, index * ROW_HEIGHT - VIEW_HEIGHT / 2)
      scrollRef.current.scrollTop = top
      setScrollTop(top)
    }
    window.addEventListener('card:reveal', onReveal)
    return () => window.removeEventListener('card:reveal', onReveal)
  }, [activities])

  const handleScroll = useCallback(
    (event) => setScrollTop(event.currentTarget.scrollTop),
    [],
  )

  const start = virtual ? Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN) : 0
  const end = virtual
    ? Math.min(
        activities.length,
        Math.ceil((scrollTop + VIEW_HEIGHT) / ROW_HEIGHT) + OVERSCAN,
      )
    : activities.length
  const windowed = virtual ? activities.slice(start, end) : activities

  const headingId = `day-heading-${day.id}`
  const countText = filtering
    ? `${activities.length} of ${totals.count} shown`
    : `${totals.count} ${totals.count === 1 ? 'activity' : 'activities'}`

  return (
    <section aria-labelledby={headingId} className="shrink-0 snap-start">
      <div
        role="presentation"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex w-[86vw] max-w-sm flex-col rounded-2xl border-t-4 bg-slate-100/80 shadow-sm ring-2 transition-shadow sm:w-80 dark:bg-slate-900/80 ${overpacked ? 'border-amber-500' : 'border-lagoon dark:border-teal-400'} ${dragOver ? 'ring-lagoon dark:ring-teal-300' : 'ring-transparent'}`}
      >
        <header className="space-y-2 p-3 pb-2">
          <div className="flex items-start justify-between gap-2">
            <h2
              id={headingId}
              className="min-w-0 flex-1 text-base font-bold text-slate-900 dark:text-slate-50"
            >
              <InlineEditor
                value={day.title}
                label="day name"
                onSave={(title) => onRename(day.id, title)}
                className="w-full truncate"
              />
            </h2>
            <button
              type="button"
              onClick={() => onArchive(day.id)}
              aria-label={`Archive ${day.title}`}
              className="rounded p-1.5 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <Icon name="archive" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-700 dark:text-slate-200">
            <span>{countText}</span>
            <span className="inline-flex items-center gap-1">
              <Icon name="clock" className="h-3.5 w-3.5" />
              {durationText}
            </span>
            <span className="inline-flex items-center gap-1">
              <Icon name="cash" className="h-3.5 w-3.5" />
              {costText}
            </span>
          </div>
          {overpacked && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-100">
              <Icon name="warning" className="h-3.5 w-3.5" />
              Overpacked Day
              <span className="sr-only">
                : more than 12 hours of activities are scheduled
              </span>
            </p>
          )}
        </header>

        {activities.length === 0 ? (
          <div className="mx-3 mb-3 rounded-xl border-2 border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-700 dark:border-slate-600 dark:text-slate-200">
            {filtering && totals.count > 0
              ? 'No activities here match your filters.'
              : 'Nothing planned yet. Add an activity or drop one here.'}
          </div>
        ) : (
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            style={virtual ? { height: VIEW_HEIGHT } : undefined}
            className={`overflow-y-auto px-3 pb-3 ${virtual ? '' : 'max-h-[520px]'}`}
          >
            {virtual ? (
              <ul className="relative" style={{ height: activities.length * ROW_HEIGHT }}>
                {windowed.map((activity, offset) => {
                  const index = start + offset
                  return (
                    <li
                      key={activity.id}
                      data-index={index}
                      className="absolute inset-x-0 list-none"
                      style={{ top: index * ROW_HEIGHT, height: CARD_HEIGHT }}
                    >
                      <ActivityCard
                        activity={activity}
                        currency={currency}
                        onOpen={onOpen}
                        onDelete={onDelete}
                        onMove={onMove}
                      />
                    </li>
                  )
                })}
                {dropIndex !== null && (
                  <li
                    aria-hidden="true"
                    className="absolute inset-x-0 h-1 list-none rounded-full bg-lagoon dark:bg-teal-300"
                    style={{ top: dropIndex * ROW_HEIGHT - 6 }}
                  />
                )}
              </ul>
            ) : (
              <ul className="space-y-2">
                {windowed.map((activity, index) => (
                  <li
                    key={activity.id}
                    data-index={index}
                    className="list-none"
                    style={{ height: CARD_HEIGHT }}
                  >
                    {dropIndex === index && <DropMarker />}
                    <ActivityCard
                      activity={activity}
                      currency={currency}
                      onOpen={onOpen}
                      onDelete={onDelete}
                      onMove={onMove}
                    />
                  </li>
                ))}
                {dropIndex === windowed.length && <DropMarker />}
              </ul>
            )}
          </div>
        )}

        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={() => onAdd(day.id)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-400 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-white dark:border-slate-500 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Icon name="plus" />
            Add activity
          </button>
        </div>
      </div>
    </section>
  )
}

export default memo(DayColumn)