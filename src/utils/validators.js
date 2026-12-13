export function validateActivity(values) {
  const errors = {}
  const title = values.title.trim()
  if (!title) errors.title = 'Give the activity a title.'
  else if (title.length > 80) errors.title = 'Keep the title under 80 characters.'

  if (values.notes.length > 500) errors.notes = 'Notes can be up to 500 characters.'

  const duration = Number(values.duration)
  if (values.duration === '' || Number.isNaN(duration)) {
    errors.duration = 'Enter the duration in minutes.'
  } else if (!Number.isInteger(duration) || duration < 1 || duration > 1440) {
    errors.duration = 'Use a whole number between 1 and 1440.'
  }

  const cost = Number(values.cost)
  if (values.cost === '' || Number.isNaN(cost)) {
    errors.cost = 'Enter the estimated cost (0 if free).'
  } else if (cost < 0 || cost > 10000000) {
    errors.cost = 'Cost must be between 0 and 10,000,000.'
  }

  if (!values.dayId) errors.dayId = 'Choose a day.'
  return errors
}

export function parseBudget(value) {
  const number = Number(value)
  if (value === '' || Number.isNaN(number) || number < 0) return null
  return Math.round(number * 100) / 100
}

export function cleanTitle(value, max = 60) {
  return value.trim().replace(/\s+/g, ' ').slice(0, max)
}
