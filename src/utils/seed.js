import { v4 as uuid } from 'uuid'

const PLACES = [
  'Khan el-Khalili',
  'Egyptian Museum',
  'Nile Corniche',
  'Al-Azhar Park',
  'Citadel of Saladin',
  'Giza Plateau',
  'Coptic Cairo',
  'Cairo Tower',
  'Al-Muizz Street',
  'Saqqara',
  'Dahshur',
  'Fayoum Oasis',
  'Alexandria Library',
  'Qaitbay Citadel',
  'Luxor Temple',
  'Karnak',
  'Aswan Souk',
  'Philae Temple',
]

const PATTERNS = {
  Transit: {
    titles: [
      'Metro ride to',
      'Taxi transfer to',
      'Train to',
      'Ferry across to',
      'Walk to',
    ],
    duration: [15, 20, 30, 45, 60, 90],
    cost: [5, 20, 60, 120, 250],
  },
  Food: {
    titles: [
      'Lunch near',
      'Street food at',
      'Coffee break by',
      'Dinner close to',
      'Breakfast at',
    ],
    duration: [30, 45, 60, 90],
    cost: [40, 90, 150, 280, 450],
  },
  Sightseeing: {
    titles: ['Explore', 'Guided tour of', 'Photo walk around', 'Visit', 'Sunset at'],
    duration: [60, 90, 120, 150, 180],
    cost: [0, 100, 200, 350, 600],
  },
  Hotel: {
    titles: [
      'Check in near',
      'Rest at the hotel by',
      'Check out from',
      'Luggage drop at',
    ],
    duration: [20, 30, 60, 120],
    cost: [0, 500, 900, 1400],
  },
  Shopping: {
    titles: ['Souvenirs at', 'Spice shopping in', 'Browse the market at', 'Gifts from'],
    duration: [30, 45, 60, 90],
    cost: [100, 250, 500, 800],
  },
  Culture: {
    titles: ['Evening show at', 'Museum hour at', 'Local music near', 'Workshop at'],
    duration: [60, 90, 120],
    cost: [50, 150, 300, 500],
  },
}

function makeRandom(seed) {
  let value = seed
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296
    return value / 4294967296
  }
}

function pick(random, list) {
  return list[Math.floor(random() * list.length)]
}

export function createStarterTrip() {
  const at = Date.now()
  const ideas = {
    id: uuid(),
    title: 'Unscheduled Ideas',
    archived: false,
    version: 1,
    lastModifiedAt: at,
  }
  const arrival = {
    id: uuid(),
    title: 'Day 1: Arrival',
    archived: false,
    version: 1,
    lastModifiedAt: at,
  }
  const make = (dayId, title, notes, duration, cost, tags) => ({
    id: uuid(),
    dayId,
    title,
    notes,
    duration,
    cost,
    tags,
    version: 1,
    lastModifiedAt: at,
  })
  return {
    trip: { name: 'Cairo Getaway', budget: 15000 },
    days: [ideas, arrival],
    activities: [
      make(
        ideas.id,
        'Felucca ride at sunset',
        'Ask the hotel for a fair price.',
        60,
        300,
        ['Sightseeing'],
      ),
      make(arrival.id, 'Airport pickup', 'Driver waits at gate 3.', 60, 450, ['Transit']),
      make(arrival.id, 'Check in at the hotel', 'Early check-in requested.', 30, 0, [
        'Hotel',
      ]),
      make(arrival.id, 'Dinner by the Nile', 'Book a table for two.', 90, 650, ['Food']),
    ],
  }
}

export function buildSeed(total = 540) {
  const random = makeRandom(20260101)
  const at = Date.now()
  const titles = [
    'Unscheduled Ideas',
    'Day 1: Arrival',
    'Day 2: Old Cairo',
    'Day 3: Giza and Saqqara',
    'Day 4: Alexandria',
    'Day 5: Luxor',
  ]
  const weights = [0.34, 0.12, 0.14, 0.14, 0.13, 0.13]
  const days = titles.map((title) => ({
    id: uuid(),
    title,
    archived: false,
    version: 1,
    lastModifiedAt: at,
  }))
  const tagNames = Object.keys(PATTERNS)
  const activities = []
  days.forEach((day, index) => {
    const count = Math.round(total * weights[index])
    for (let i = 0; i < count; i += 1) {
      const tag = pick(random, tagNames)
      const pattern = PATTERNS[tag]
      const place = pick(random, PLACES)
      const extra = random() > 0.8 ? pick(random, tagNames) : null
      activities.push({
        id: uuid(),
        dayId: day.id,
        title: `${pick(random, pattern.titles)} ${place}`,
        notes: `Planned stop ${i + 1} on ${day.title}.`,
        duration: pick(random, pattern.duration),
        cost: pick(random, pattern.cost),
        tags: extra && extra !== tag ? [tag, extra] : [tag],
        version: 1,
        lastModifiedAt: at,
      })
    }
  })
  return { trip: { name: 'Egypt Grand Tour', budget: 250000 }, days, activities }
}
