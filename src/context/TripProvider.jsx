import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import { v4 as uuid } from 'uuid'
import { initialState, tripReducer } from './tripReducer.js'
import { loadTrip, saveTrip } from '../services/storage.js'
import { sendMutation } from '../services/api.js'
import { bump } from '../utils/helpers.js'
import { createStarterTrip } from '../utils/seed.js'
import { useLatest } from '../hooks/useLatest.js'

const TripContext = createContext(null)

const SYNC_INTERVAL_MS = 30000

export function TripProvider({ children, notify }) {
  const [state, dispatch] = useReducer(tripReducer, initialState)
  const [online, setOnline] = useState(() => navigator.onLine)
  const stateRef = useLatest(state)
  const inFlight = useRef(new Set())
  const flushing = useRef(false)
  const bootFlushed = useRef(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      const stored = loadTrip()
      if (stored && stored.present) {
        dispatch({ type: 'HYDRATE', present: stored.present, queue: stored.queue ?? [] })
      } else {
        dispatch({ type: 'HYDRATE', present: createStarterTrip(), queue: [] })
      }
    }, 450)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!state.hydrated) return undefined
    const timer = setTimeout(() => {
      saveTrip({ present: state.present, queue: state.queue })
    }, 150)
    return () => clearTimeout(timer)
  }, [state.hydrated, state.present, state.queue])

  const deliver = useCallback(
    async (entry, before) => {
      if (inFlight.current.has(entry.id)) return 'busy'
      if (!navigator.onLine) return 'offline'
      inFlight.current.add(entry.id)
      try {
        const result = await sendMutation(entry)
        if (result.status === 409) {
          dispatch({
            type: 'SET_CONFLICT',
            conflict: { entry, server: result.data.server },
          })
          notify('Version conflict. Choose which version to keep.', 'error')
          return 'conflict'
        }
        if (result.ok) {
          dispatch({ type: 'DEQUEUE', id: entry.id })
          return 'ok'
        }
        if (before) {
          dispatch({ type: 'ROLLBACK', snapshot: before, entryId: entry.id })
          notify('The server rejected that change. Your edit was reverted.', 'error')
        } else {
          notify('Sync failed. We will retry shortly.', 'error')
        }
        return 'failed'
      } catch {
        return 'offline'
      } finally {
        inFlight.current.delete(entry.id)
      }
    },
    [notify],
  )

  const commit = useCallback(
    (action, operation) => {
      const before = stateRef.current.present
      const entry = { id: uuid(), at: Date.now(), ...operation }
      dispatch(action)
      dispatch({ type: 'ENQUEUE', entry })
      if (!navigator.onLine) {
        notify('You are offline. Changes are saved and will sync later.', 'info')
        return Promise.resolve('offline')
      }
      return deliver(entry, before)
    },
    [deliver, notify, stateRef],
  )

  const flush = useCallback(async () => {
    if (flushing.current || !navigator.onLine) return
    flushing.current = true
    try {
      const pending = [...stateRef.current.queue]
      for (const entry of pending) {
        if (stateRef.current.conflict) break
        const result = await deliver(entry, null)
        if (result === 'failed' || result === 'conflict' || result === 'offline') break
      }
    } finally {
      flushing.current = false
    }
  }, [deliver, stateRef])

  useEffect(() => {
    const onOnline = () => {
      setOnline(true)
      notify('Back online. Syncing pending changes.', 'info')
      flush()
    }
    const onOffline = () => {
      setOnline(false)
      notify('You are offline. Changes will be queued.', 'info')
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [flush, notify])

  useEffect(() => {
    const id = setInterval(flush, SYNC_INTERVAL_MS)
    return () => clearInterval(id)
  }, [flush])

  useEffect(() => {
    if (!state.hydrated || bootFlushed.current) return
    bootFlushed.current = true
    if (stateRef.current.queue.length > 0) flush()
  }, [state.hydrated, flush, stateRef])

  const actions = useMemo(() => {
    const present = () => stateRef.current.present
    const findDay = (id) => present().days.find((d) => d.id === id)
    const findActivity = (id) => present().activities.find((a) => a.id === id)

    return {
      addDay(title) {
        const day = {
          id: uuid(),
          title,
          archived: false,
          version: 1,
          lastModifiedAt: Date.now(),
        }
        commit(
          { type: 'ADD_DAY', day },
          { kind: 'day', action: 'create', entityId: day.id, entity: day },
        )
        return day
      },
      updateDay(id, changes) {
        const existing = findDay(id)
        if (!existing) return
        const next = bump(existing, changes, Date.now())
        commit(
          { type: 'UPDATE_DAY', day: next },
          {
            kind: 'day',
            action: 'update',
            entityId: id,
            entity: next,
            baseVersion: existing.version,
          },
        )
      },
      addActivity(data) {
        const activity = { id: uuid(), ...data, version: 1, lastModifiedAt: Date.now() }
        commit(
          { type: 'ADD_ACTIVITY', activity },
          { kind: 'activity', action: 'create', entityId: activity.id, entity: activity },
        )
        return activity
      },
      updateActivity(id, changes) {
        const existing = findActivity(id)
        if (!existing) return
        const next = bump(existing, changes, Date.now())
        const moved = changes.dayId && changes.dayId !== existing.dayId
        const action = moved
          ? { type: 'MOVE_ACTIVITY', activity: next, beforeId: null }
          : { type: 'UPDATE_ACTIVITY', activity: next }
        commit(action, {
          kind: 'activity',
          action: 'update',
          entityId: id,
          entity: next,
          baseVersion: existing.version,
        })
      },
      moveActivity(id, toDayId, beforeId) {
        const existing = findActivity(id)
        if (!existing) return
        const next = bump(existing, { dayId: toDayId }, Date.now())
        commit(
          { type: 'MOVE_ACTIVITY', activity: next, beforeId },
          {
            kind: 'activity',
            action: 'update',
            entityId: id,
            entity: next,
            baseVersion: existing.version,
          },
        )
      },
      deleteActivity(id) {
        const existing = findActivity(id)
        if (!existing) return
        commit(
          { type: 'DELETE_ACTIVITY', id },
          {
            kind: 'activity',
            action: 'delete',
            entityId: id,
            entity: null,
            baseVersion: existing.version,
          },
        )
      },
      updateTrip(trip) {
        dispatch({ type: 'SET_TRIP', trip })
      },
      undo() {
        dispatch({ type: 'UNDO' })
      },
      redo() {
        dispatch({ type: 'REDO' })
      },
      seed(data) {
        dispatch({ type: 'SEED', data })
      },
      async resolveConflict(choice) {
        const conflict = stateRef.current.conflict
        if (!conflict) return
        const { entry, server } = conflict
        if (choice === 'server') {
          dispatch({
            type: 'RESOLVE_CONFLICT',
            kind: entry.kind,
            entity: server,
            entryId: entry.id,
          })
          notify('Server version applied.', 'success')
          return
        }
        const entity = {
          ...entry.entity,
          version: server.version + 1,
          lastModifiedAt: Date.now(),
        }
        try {
          const result = await sendMutation({ ...entry, entity }, true)
          if (result.ok) {
            dispatch({
              type: 'RESOLVE_CONFLICT',
              kind: entry.kind,
              entity,
              entryId: entry.id,
            })
            notify('Your version was saved.', 'success')
          } else {
            notify('Could not save your version. Try again.', 'error')
          }
        } catch {
          notify('You are offline. Try again when you reconnect.', 'error')
        }
      },
      flush,
    }
  }, [commit, flush, notify, stateRef])

  const value = useMemo(
    () => ({
      hydrated: state.hydrated,
      trip: state.present.trip,
      days: state.present.days,
      activities: state.present.activities,
      queue: state.queue,
      conflict: state.conflict,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      online,
      actions,
    }),
    [state, online, actions],
  )

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>
}

export function useTrip() {
  const context = useContext(TripContext)
  if (!context) throw new Error('useTrip must be used inside TripProvider')
  return context
}