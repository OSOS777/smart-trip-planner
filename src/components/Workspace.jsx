import { Suspense, lazy, useCallback, useDeferredValue, useMemo, useState } from 'react'
import { useTrip } from '../context/TripProvider.jsx'
import { useBoardHandlers } from '../hooks/useBoardHandlers.js'
import { useLatest } from '../hooks/useLatest.js'
import { useShortcuts } from '../hooks/useShortcuts.js'
import { useStableMap } from '../hooks/useStableMap.js'
import { useUrlFilters } from '../hooks/useUrlFilters.js'
import {
  filterActivities,
  groupByDay,
  sameList,
  sameTotals,
  totalsByDay,
  tripTotals,
} from '../utils/helpers.js'
import { buildSeed, createStarterTrip } from '../utils/seed.js'
import { cleanTitle } from '../utils/validators.js'
import ConfirmDialog from './ConfirmDialog.jsx'
import Header from './Header.jsx'
import ItineraryBoard from './ItineraryBoard.jsx'
import Toolbar from './Toolbar.jsx'

const ActivityDetailModal = lazy(() => import('./ActivityDetailModal.jsx'))
const ConflictModal = lazy(() => import('./ConflictModal.jsx'))

function ModalFallback() {
  return (
    <div
      role="status"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50"
    >
      <p className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-xl dark:bg-slate-800 dark:text-slate-100">
        Loading the details panel...
      </p>
    </div>
  )
}

function describeConfirm(confirm, activities, days) {
  if (confirm.type === 'activity') {
    const target = activities.find((a) => a.id === confirm.id)
    return {
      title: 'Delete this activity?',
      message: `"${target?.title ?? 'This activity'}" will be removed from your itinerary. You can undo it right after.`,
      label: 'Delete activity',
      danger: true,
    }
  }
  if (confirm.type === 'day') {
    const target = days.find((d) => d.id === confirm.id)
    return {
      title: 'Archive this day?',
      message: `"${target?.title ?? 'This day'}" will be hidden with all of its activities. You can restore it from the archived list.`,
      label: 'Archive day',
      danger: true,
    }
  }
  if (confirm.type === 'seed') {
    return {
      title: 'Replace your trip with demo data?',
      message: 'This loads 500+ sample activities and replaces the current itinerary.',
      label: 'Load demo data',
      danger: false,
    }
  }
  return {
    title: 'Reset the trip?',
    message: 'This replaces the current itinerary with the small starter trip.',
    label: 'Reset trip',
    danger: false,
  }
}

export default function Workspace({
  theme,
  onToggleTheme,
  currency,
  onCurrencyChange,
  notify,
  announce,
}) {
  const {
    hydrated,
    trip,
    days,
    activities,
    queue,
    conflict,
    canUndo,
    canRedo,
    online,
    actions,
  } = useTrip()
  const { filters, setQuery, toggleTag, clearFilters } = useUrlFilters()
  const deferredQuery = useDeferredValue(filters.q)
  const [detail, setDetail] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [dismissedConflict, setDismissedConflict] = useState(null)

  const activeDays = useMemo(() => days.filter((d) => !d.archived), [days])
  const archivedDays = useMemo(() => days.filter((d) => d.archived), [days])
  const filtering = deferredQuery.trim() !== '' || filters.tags.length > 0

  const filtered = useMemo(
    () => filterActivities(activities, deferredQuery, filters.tags),
    [activities, deferredQuery, filters.tags],
  )
  const groupedRaw = useMemo(() => groupByDay(filtered), [filtered])
  const grouped = useStableMap(groupedRaw, sameList)
  const totalsRaw = useMemo(() => totalsByDay(activities), [activities])
  const dayTotals = useStableMap(totalsRaw, sameTotals)
  const totals = useMemo(() => tripTotals(days, activities), [days, activities])
  const shown = useMemo(
    () => activeDays.reduce((sum, day) => sum + (grouped[day.id]?.length ?? 0), 0),
    [activeDays, grouped],
  )

  const latest = useLatest({ grouped, activeDays, activities })
  const { moveByKeyboard, dropCard } = useBoardHandlers(latest, actions, announce)

  const openActivity = useCallback((id) => setDetail({ id }), [])
  const requestDelete = useCallback((id) => setConfirm({ type: 'activity', id }), [])
  const requestArchive = useCallback((id) => setConfirm({ type: 'day', id }), [])

  const newActivity = useCallback(
    (dayId) => {
      const target = typeof dayId === 'string' ? dayId : latest.current.activeDays[0]?.id
      if (!target) {
        notify('Add a day before adding activities.', 'info')
        return
      }
      setDetail({ dayId: target })
    },
    [latest, notify],
  )

  const addDay = useCallback(() => {
    const day = actions.addDay(`Day ${latest.current.activeDays.length + 1}`)
    announce(`Added ${day.title}`)
  }, [actions, announce, latest])

  const renameDay = useCallback(
    (id, title) => {
      const clean = cleanTitle(title)
      if (clean) actions.updateDay(id, { title: clean })
    },
    [actions],
  )

  const restoreDay = useCallback(
    (id) => {
      actions.updateDay(id, { archived: false })
      announce('Day restored')
    },
    [actions, announce],
  )

  const undo = useCallback(() => {
    actions.undo()
    announce('Undid the last change')
  }, [actions, announce])

  const redo = useCallback(() => {
    actions.redo()
    announce('Redid the change')
  }, [actions, announce])

  useShortcuts({ onUndo: undo, onRedo: redo, onNew: newActivity })

  const saveActivity = useCallback(
    (data) => {
      if (detail?.id) {
        actions.updateActivity(detail.id, data)
        announce(`Saved ${data.title}`)
      } else {
        actions.addActivity(data)
        announce(`Added ${data.title}`)
      }
      setDetail(null)
    },
    [actions, announce, detail],
  )

  const runConfirm = () => {
    if (!confirm) return
    if (confirm.type === 'activity') {
      actions.deleteActivity(confirm.id)
      setDetail(null)
      notify('Activity deleted. Press Ctrl+Z to bring it back.', 'success')
    } else if (confirm.type === 'day') {
      actions.updateDay(confirm.id, { archived: true })
      announce('Day archived')
    } else if (confirm.type === 'seed') {
      actions.seed(buildSeed())
      notify('Loaded 500+ demo activities.', 'success')
    } else {
      actions.seed(createStarterTrip())
      notify('Trip reset to the starter itinerary.', 'success')
    }
    setConfirm(null)
  }

  const confirmCopy = confirm ? describeConfirm(confirm, activities, days) : null
  const detailActivity = detail?.id ? activities.find((a) => a.id === detail.id) : null
  const conflictOpen = conflict && dismissedConflict !== conflict.entry.id

  return (
    <>
      <Header
        trip={trip}
        totals={totals}
        currency={currency}
        onCurrencyChange={onCurrencyChange}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onUpdateTrip={actions.updateTrip}
        online={online}
        pending={queue.length}
      />
      <Toolbar
        filters={filters}
        onQuery={setQuery}
        onToggleTag={toggleTag}
        onClearFilters={clearFilters}
        shown={shown}
        total={activities.length}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        onAddDay={addDay}
        onAddActivity={() => newActivity()}
        onSeed={() => setConfirm({ type: 'seed' })}
        onReset={() => setConfirm({ type: 'reset' })}
        conflictPending={Boolean(conflict)}
        onOpenConflict={() => setDismissedConflict(null)}
      />
      <main
        id="itinerary"
        tabIndex={-1}
        className="board-surface mx-auto min-h-[60vh] max-w-[1600px] px-4 py-6 sm:px-6"
      >
        <ItineraryBoard
          loading={!hydrated}
          days={activeDays}
          grouped={grouped}
          dayTotals={dayTotals}
          filtering={filtering}
          noResults={filtering && shown === 0 && activities.length > 0}
          currency={currency}
          archivedDays={archivedDays}
          onAddDay={addDay}
          onRestoreDay={restoreDay}
          onClearFilters={clearFilters}
          onRename={renameDay}
          onArchive={requestArchive}
          onAdd={newActivity}
          onOpen={openActivity}
          onDelete={requestDelete}
          onMove={moveByKeyboard}
          onDropCard={dropCard}
        />
      </main>

      {detail && (detail.dayId || detailActivity) && (
        <Suspense fallback={<ModalFallback />}>
          <ActivityDetailModal
            activity={detailActivity}
            days={activeDays}
            defaultDayId={detail.dayId ?? detailActivity?.dayId}
            currency={currency}
            onSave={saveActivity}
            onDelete={requestDelete}
            onClose={() => setDetail(null)}
          />
        </Suspense>
      )}

      {conflictOpen && (
        <Suspense fallback={<ModalFallback />}>
          <ConflictModal
            conflict={conflict}
            days={days}
            onKeepMine={() => actions.resolveConflict('mine')}
            onUseServer={() => actions.resolveConflict('server')}
            onClose={() => setDismissedConflict(conflict.entry.id)}
          />
        </Suspense>
      )}

      {confirmCopy && (
        <ConfirmDialog
          title={confirmCopy.title}
          message={confirmCopy.message}
          confirmLabel={confirmCopy.label}
          danger={confirmCopy.danger}
          onConfirm={runConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </>
  )
}