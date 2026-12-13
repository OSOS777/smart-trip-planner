import DayColumn from './DayColumn.jsx'
import Icon from './Icons.jsx'

const EMPTY_LIST = []
const EMPTY_TOTALS = { duration: 0, cost: 0, count: 0 }

function BoardSkeleton() {
  return (
    <div aria-busy="true" className="flex gap-4 overflow-hidden">
      <p className="sr-only" role="status">
        Loading your itinerary
      </p>
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="w-[86vw] max-w-sm shrink-0 animate-pulse space-y-3 rounded-2xl bg-slate-200/70 p-3 sm:w-80 dark:bg-slate-800/70"
        >
          <div className="h-6 w-2/3 rounded bg-slate-300 dark:bg-slate-700" />
          <div className="h-4 w-1/2 rounded bg-slate-300 dark:bg-slate-700" />
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-[88px] rounded-lg bg-slate-300 dark:bg-slate-700"
            />
          ))}
        </div>
      ))}
    </div>
  )
}

export default function ItineraryBoard({
  loading,
  days,
  grouped,
  dayTotals,
  filtering,
  noResults,
  currency,
  archivedDays,
  onAddDay,
  onRestoreDay,
  onClearFilters,
  onRename,
  onArchive,
  onAdd,
  onOpen,
  onDelete,
  onMove,
  onDropCard,
}) {
  if (loading) return <BoardSkeleton />

  if (days.length === 0) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border-2 border-dashed border-slate-300 p-10 text-center dark:border-slate-600">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
          No days yet
        </h2>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">
          Start your trip by adding the first day. You can rename it afterwards.
        </p>
        <button
          type="button"
          onClick={onAddDay}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-lagoon px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Icon name="plus" />
          Add a day
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {noResults && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-100 px-4 py-3 text-sm font-medium text-amber-900 dark:bg-amber-900/50 dark:text-amber-100"
        >
          <span>No activities match your search and tag filters.</span>
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-lg bg-white px-3 py-1.5 font-semibold text-slate-900 hover:bg-slate-100"
          >
            Clear filters
          </button>
        </div>
      )}

      <div className="flex snap-x items-start gap-4 overflow-x-auto pb-4">
        {days.map((day) => (
          <DayColumn
            key={day.id}
            day={day}
            activities={grouped[day.id] ?? EMPTY_LIST}
            totals={dayTotals[day.id] ?? EMPTY_TOTALS}
            filtering={filtering}
            currency={currency}
            onRename={onRename}
            onArchive={onArchive}
            onAdd={onAdd}
            onOpen={onOpen}
            onDelete={onDelete}
            onMove={onMove}
            onDropCard={onDropCard}
          />
        ))}
        <button
          type="button"
          onClick={onAddDay}
          className="flex h-24 w-[60vw] max-w-xs shrink-0 snap-start items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-400 text-sm font-semibold text-slate-800 hover:bg-white sm:w-56 dark:border-slate-500 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <Icon name="plus" />
          Add day
        </button>
      </div>

      {archivedDays.length > 0 && (
        <section
          aria-label="Archived days"
          className="rounded-xl bg-slate-200/70 p-4 dark:bg-slate-800/70"
        >
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
            Archived days ({archivedDays.length})
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {archivedDays.map((day) => (
              <li key={day.id} className="list-none">
                <button
                  type="button"
                  onClick={() => onRestoreDay(day.id)}
                  aria-label={`Restore ${day.title}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-400 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 hover:bg-slate-100 dark:border-slate-500 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  <Icon name="restore" />
                  {day.title}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
