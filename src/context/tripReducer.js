const HISTORY_LIMIT = 100

export const initialState = {
  hydrated: false,
  present: {
    trip: { name: 'My Trip', budget: 15000 },
    days: [],
    activities: [],
  },
  past: [],
  future: [],
  queue: [],
  conflict: null,
}

function record(state, present) {
  return {
    ...state,
    past: [...state.past.slice(-(HISTORY_LIMIT - 1)), state.present],
    present,
    future: [],
  }
}

function insertActivity(list, activity, beforeId) {
  const rest = list.filter((a) => a.id !== activity.id)
  let index = beforeId ? rest.findIndex((a) => a.id === beforeId) : -1
  if (index < 0) {
    let last = -1
    rest.forEach((a, i) => {
      if (a.dayId === activity.dayId) last = i
    })
    index = last < 0 ? rest.length : last + 1
  }
  return [...rest.slice(0, index), activity, ...rest.slice(index)]
}

function replaceEntity(present, kind, entity) {
  if (kind === 'day') {
    return {
      ...present,
      days: present.days.map((d) => (d.id === entity.id ? entity : d)),
    }
  }
  return {
    ...present,
    activities: present.activities.map((a) => (a.id === entity.id ? entity : a)),
  }
}

export function tripReducer(state, action) {
  const present = state.present
  switch (action.type) {
    case 'HYDRATE':
      return {
        ...state,
        hydrated: true,
        present: action.present ?? state.present,
        queue: action.queue ?? [],
      }
    case 'ADD_DAY':
      return record(state, { ...present, days: [...present.days, action.day] })
    case 'UPDATE_DAY':
      return record(state, replaceEntity(present, 'day', action.day))
    case 'ADD_ACTIVITY':
      return record(state, {
        ...present,
        activities: insertActivity(present.activities, action.activity, null),
      })
    case 'UPDATE_ACTIVITY':
      return record(state, replaceEntity(present, 'activity', action.activity))
    case 'MOVE_ACTIVITY':
      return record(state, {
        ...present,
        activities: insertActivity(present.activities, action.activity, action.beforeId),
      })
    case 'DELETE_ACTIVITY':
      return record(state, {
        ...present,
        activities: present.activities.filter((a) => a.id !== action.id),
      })
    case 'SET_TRIP':
      return record(state, { ...present, trip: { ...present.trip, ...action.trip } })
    case 'SEED':
      return {
        ...record(state, {
          trip: action.data.trip,
          days: action.data.days,
          activities: action.data.activities,
        }),
        queue: [],
        conflict: null,
      }
    case 'UNDO': {
      if (state.past.length === 0) return state
      const previous = state.past[state.past.length - 1]
      return {
        ...state,
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future],
      }
    }
    case 'REDO': {
      if (state.future.length === 0) return state
      const [next, ...rest] = state.future
      return {
        ...state,
        past: [...state.past, state.present],
        present: next,
        future: rest,
      }
    }
    case 'ROLLBACK':
      return {
        ...state,
        present: action.snapshot,
        past: state.past.filter((snapshot) => snapshot !== action.snapshot),
        future: [],
        queue: state.queue.filter((entry) => entry.id !== action.entryId),
      }
    case 'ENQUEUE':
      return { ...state, queue: [...state.queue, action.entry] }
    case 'DEQUEUE':
      return { ...state, queue: state.queue.filter((entry) => entry.id !== action.id) }
    case 'SET_CONFLICT':
      return { ...state, conflict: action.conflict }
    case 'RESOLVE_CONFLICT':
      return {
        ...state,
        present: replaceEntity(state.present, action.kind, action.entity),
        queue: state.queue.filter((entry) => entry.id !== action.entryId),
        conflict: null,
      }
    default:
      return state
  }
}
