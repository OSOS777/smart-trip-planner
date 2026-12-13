const TRIP_KEY = 'smart-trip-planner:trip:v1'
const PREFS_KEY = 'smart-trip-planner:prefs:v1'

function read(key) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function loadTrip() {
  return read(TRIP_KEY)
}

export function saveTrip(data) {
  return write(TRIP_KEY, data)
}

export function clearTrip() {
  try {
    window.localStorage.removeItem(TRIP_KEY)
  } catch {
    return false
  }
  return true
}

export function loadPrefs() {
  return read(PREFS_KEY) ?? {}
}

export function savePrefs(prefs) {
  return write(PREFS_KEY, prefs)
}
