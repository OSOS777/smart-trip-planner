import { useCallback } from 'react'

export function useBoardHandlers(latest, actions, announce) {
  const moveByKeyboard = useCallback(
    (id, direction) => {
      const { grouped, activeDays, activities } = latest.current
      const activity = activities.find((a) => a.id === id)
      if (!activity) return
      const list = grouped[activity.dayId] ?? []
      const index = list.findIndex((a) => a.id === id)
      let targetDay = activity.dayId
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
        const dayIndex = activeDays.findIndex((d) => d.id === activity.dayId)
        const next = activeDays[dayIndex + (direction === 'left' ? -1 : 1)]
        if (!next) return
        targetDay = next.id
        message = `Moved ${activity.title} to ${next.title}`
      }

      actions.moveActivity(id, targetDay, before)
      announce(message)
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('card:reveal', { detail: { id } }))
        window.setTimeout(() => {
          document.querySelector(`[data-card-id="${id}"]`)?.focus()
        }, 0)
      }, 0)
    },
    [latest, actions, announce],
  )

  const dropCard = useCallback(
    (id, dayId, beforeId) => {
      const { grouped, activeDays, activities } = latest.current
      const activity = activities.find((a) => a.id === id)
      if (!activity) return
      if (activity.dayId === dayId) {
        const list = grouped[dayId] ?? []
        const index = list.findIndex((a) => a.id === id)
        const unchanged =
          beforeId === id || (index >= 0 && (list[index + 1]?.id ?? null) === beforeId)
        if (unchanged) return
      }
      actions.moveActivity(id, dayId, beforeId)
      const target = activeDays.find((d) => d.id === dayId)
      announce(`Moved ${activity.title} to ${target?.title ?? 'another day'}`)
    },
    [latest, actions, announce],
  )

  return { moveByKeyboard, dropCard }
}