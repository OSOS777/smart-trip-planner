export const TAGS = ['Transit', 'Food', 'Sightseeing', 'Hotel', 'Shopping', 'Culture']

export const TAG_STYLES = {
  Transit: 'bg-sky-100 text-sky-900 dark:bg-sky-900/60 dark:text-sky-100',
  Food: 'bg-orange-100 text-orange-900 dark:bg-orange-900/60 dark:text-orange-100',
  Sightseeing:
    'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-100',
  Hotel: 'bg-violet-100 text-violet-900 dark:bg-violet-900/60 dark:text-violet-100',
  Shopping: 'bg-pink-100 text-pink-900 dark:bg-pink-900/60 dark:text-pink-100',
  Culture: 'bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-100',
}

export const TAG_BARS = {
  Transit: 'bg-sky-500',
  Food: 'bg-orange-500',
  Sightseeing: 'bg-emerald-500',
  Hotel: 'bg-violet-500',
  Shopping: 'bg-pink-500',
  Culture: 'bg-amber-500',
}

export const CURRENCIES = {
  EGP: { label: 'L.E.', rate: 1 },
  USD: { label: 'USD', rate: 1 / 50 },
  EUR: { label: 'EUR', rate: 1 / 54 },
}

export const OVERPACKED_MINUTES = 720

export function formatDuration(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

export function formatCurrency(amountEgp, currency = 'EGP') {
  const config = CURRENCIES[currency] ?? CURRENCIES.EGP
  const value = (Number(amountEgp) || 0) * config.rate
  const text = value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  if (currency === 'USD') return `$${text}`
  if (currency === 'EUR') return `€${text}`
  return `${text} L.E.`
}

export function formatDateTime(timestamp) {
  if (!timestamp) return 'never'
  return new Date(timestamp).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function bump(entity, changes, at) {
  return {
    ...entity,
    ...changes,
    version: (entity.version ?? 0) + 1,
    lastModifiedAt: at,
  }
}

export function matchesFilters(activity, query, tags) {
  const q = query.trim().toLowerCase()
  if (q) {
    const haystack = `${activity.title} ${activity.notes}`.toLowerCase()
    if (!haystack.includes(q)) return false
  }
  if (tags.length > 0) return activity.tags.some((tag) => tags.includes(tag))
  return true
}

export function filterActivities(activities, query, tags) {
  if (!query.trim() && tags.length === 0) return activities
  return activities.filter((a) => matchesFilters(a, query, tags))
}

export function groupByDay(activities) {
  const groups = {}
  for (const activity of activities) {
    if (!groups[activity.dayId]) groups[activity.dayId] = []
    groups[activity.dayId].push(activity)
  }
  return groups
}

export function totalsByDay(activities) {
  const totals = {}
  for (const activity of activities) {
    const current = totals[activity.dayId] ?? { duration: 0, cost: 0, count: 0 }
    current.duration += Number(activity.duration) || 0
    current.cost += Number(activity.cost) || 0
    current.count += 1
    totals[activity.dayId] = current
  }
  return totals
}

export function tripTotals(days, activities) {
  const activeIds = new Set(days.filter((d) => !d.archived).map((d) => d.id))
  let spend = 0
  let count = 0
  let duration = 0
  for (const activity of activities) {
    if (!activeIds.has(activity.dayId)) continue
    spend += Number(activity.cost) || 0
    duration += Number(activity.duration) || 0
    count += 1
  }
  return { spend, count, duration }
}

export function sameTotals(a, b) {
  return a.duration === b.duration && a.cost === b.cost && a.count === b.count
}

export function sameList(a, b) {
  if (a === b) return true
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false
  }
  return true
}

export function reuseStable(prev, next, isEqual) {
  const result = {}
  for (const key of Object.keys(next)) {
    result[key] = prev[key] && isEqual(prev[key], next[key]) ? prev[key] : next[key]
  }
  return result
}

export function diffFields(local, server, fields) {
  return fields.filter((field) => {
    const a = local?.[field]
    const b = server?.[field]
    return JSON.stringify(a) !== JSON.stringify(b)
  })
}

export function isTypingTarget(element) {
  if (!element) return false
  const tag = element.tagName
  return (
    tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || element.isContentEditable
  )
}
