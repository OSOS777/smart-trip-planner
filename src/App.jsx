import {
  Suspense,
  lazy,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { v4 as uuid } from 'uuid'
import { TripProvider, useTrip } from './context/TripProvider.jsx'
import { useUrlFilters } from './hooks/useUrlFilters.js'
import { useShortcuts } from './hooks/useShortcuts.js'
import { useStableMap } from './hooks/useStableMap.js'
import { loadPrefs, savePrefs } from './services/storage.js'
import { buildSeed, createStarterTrip } from './utils/seed.js'
import { cleanTitle } from './utils/validators.js'
import {
  filterActivities,
  groupByDay,
  sameList,
  sameTotals,
  totalsByDay,
  tripTotals,
} from './utils/helpers.js'
import Header from './components/Header.jsx'
import Toolbar from './components/Toolbar.jsx'
import ItineraryBoard from './components/ItineraryBoard.jsx'
import ConfirmDialog from './components/ConfirmDialog.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import Toast from './components/Toast.jsx'

const ActivityDetailModal = lazy(() => import('./components/ActivityDetailModal.jsx'))
const ConflictModal = lazy(() => import('./components/ConflictModal.jsx'))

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

function Workspace({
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

  const live = useRef({ grouped, activeDays, activities })

  useEffect(() => {
    live.current = { grouped, activeDays, activities }
  })

  useEffect(() => {
    if (!hydrated || !filtering) return
    announce(
      `${shown} ${shown === 1 ? 'activity matches' : 'activities match'} your filters`,
    )
  }, [hydrated, filtering, shown, announce])

  const openActivity = useCallback((id) => setDetail({ id }), [])

  const newActivity = useCallback(
    (dayId) => {
      const first = live.current.activeDays[0]
      const target = typeof dayId === 'string' ? dayId : first?.id
      if (!target) {
        notify('Add a day before adding activities.', 'info')
        return
      }
      setDetail({ dayId: target })
    },
    [notify],
  )

  const addDay = useCallback(() => {
    const day = actions.addDay(`Day ${live.current.activeDays.length + 1}`)
    announce(`Added ${day.title}`)
  }, [actions, announce])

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

  const requestDelete = useCallback((id) => setConfirm({ type: 'activity', id }), [])
  const requestArchive = useCallback((id) => setConfirm({ type: 'day', id }), [])

  const moveByKeyboard = useCallback(
    (id, direction) => {
      const { grouped: byDay, activeDays: columns, activities: all } = live.current
      const activity = all.find((a) => a.id === id)
      if (!activity) return
      const list = byDay[activity.dayId] ?? []
      const index = list.findIndex((a) => a.id === id)
      let toDay = activity.dayId
      let before = null
      let message = ''

      if (direction === 'up') {
        if (index <= 0) return
        before = list[index - 1].id
        message = `Moved ${activity.title} up to position ${index} of ${list.length}`
      } else if (direction === 'down') {
        if (index < 0 || index >= list.length - 1) return
        before = list[index + 2]?.id ?? null
        message = `Moved ${activity.title} down to position ${index + 2} of ${list.length}`
      } else {
        const dayIndex = columns.findIndex((d) => d.id === activity.dayId)
        const next = columns[dayIndex + (direction === 'left' ? -1 : 1)]
        if (!next) return
        toDay = next.id
        message = `Moved ${activity.title} to ${next.title}`
      }

      actions.moveActivity(id, toDay, before)
      announce(message)
      window.setTimeout(() => {
        document.querySelector(`[data-card-id="${id}"]`)?.focus()
      }, 0)
    },
    [actions, announce],
  )

  const dropCard = useCallback(
    (id, dayId, beforeId) => {
      const { grouped: byDay, activeDays: columns, activities: all } = live.current
      const activity = all.find((a) => a.id === id)
      if (!activity) return
      if (activity.dayId === dayId) {
        const list = byDay[dayId] ?? []
        const index = list.findIndex((a) => a.id === id)
        if (beforeId === id || (index >= 0 && (list[index + 1]?.id ?? null) === beforeId))
          return
      }
      actions.moveActivity(id, dayId, beforeId)
      const target = columns.find((d) => d.id === dayId)
      announce(`Moved ${activity.title} to ${target?.title ?? 'another day'}`)
    },
    [actions, announce],
  )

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
    } else if (confirm.type === 'reset') {
      actions.seed(createStarterTrip())
      notify('Trip reset to the starter itinerary.', 'success')
    }
    setConfirm(null)
  }

  const confirmCopy = useMemo(() => {
    if (!confirm) return null
    if (confirm.type === 'activity') {
      const target = activities.find((a) => a.id === confirm.id)
      return {
        title: 'Delete this activity?',
        message: `"${target?.title ?? 'This activity'}" will be removed from your itinerary. You can undo it right after.`,
        label: 'Delete activity',
      }
    }
    if (confirm.type === 'day') {
      const target = days.find((d) => d.id === confirm.id)
      return {
        title: 'Archive this day?',
        message: `"${target?.title ?? 'This day'}" will be hidden with all of its activities. You can restore it from the archived list.`,
        label: 'Archive day',
      }
    }
    if (confirm.type === 'seed') {
      return {
        title: 'Replace your trip with demo data?',
        message: 'This loads 500+ sample activities and replaces the current itinerary.',
        label: 'Load demo data',
      }
    }
    return {
      title: 'Reset the trip?',
      message: 'This replaces the current itinerary with the small starter trip.',
      label: 'Reset trip',
    }
  }, [confirm, activities, days])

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
        className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6"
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

      {confirm && confirmCopy && (
        <ConfirmDialog
          title={confirmCopy.title}
          message={confirmCopy.message}
          confirmLabel={confirmCopy.label}
          danger={confirm.type === 'activity' || confirm.type === 'day'}
          onConfirm={runConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </>
  )
}

function readInitialTheme() {
  const saved = loadPrefs().theme
  if (saved === 'dark' || saved === 'light') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readInitialCurrency() {
  const saved = loadPrefs().currency
  return saved === 'USD' || saved === 'EUR' || saved === 'EGP' ? saved : 'EGP'
}

export default function App() {
  const [theme, setTheme] = useState(readInitialTheme)
  const [currency, setCurrency] = useState(readInitialCurrency)
  const [toasts, setToasts] = useState([])
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    return () => document.documentElement.classList.remove('dark')
  }, [theme])

  useEffect(() => {
    savePrefs({ theme, currency })
  }, [theme, currency])

  const notify = useCallback((message, type = 'info') => {
    setToasts((list) => [...list.slice(-3), { id: uuid(), message, type }])
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((list) => list.filter((toast) => toast.id !== id))
  }, [])

  const announce = useCallback((message) => setAnnouncement(message), [])

  const toggleTheme = useCallback(
    () => setTheme((current) => (current === 'dark' ? 'light' : 'dark')),
    [],
  )

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-100 font-sans text-slate-900 dark:bg-[#0b1620] dark:text-slate-100">
        <a
          href="#itinerary"
          className="sr-only rounded-lg bg-white px-4 py-2 font-semibold text-slate-900 focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50"
        >
          Skip to itinerary
        </a>
        <TripProvider notify={notify}>
          <Workspace
            theme={theme}
            onToggleTheme={toggleTheme}
            currency={currency}
            onCurrencyChange={setCurrency}
            notify={notify}
            announce={announce}
          />
        </TripProvider>
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </div>
        <Toast toasts={toasts} onDismiss={dismissToast} />
      </div>
    </ErrorBoundary>
  )
}
