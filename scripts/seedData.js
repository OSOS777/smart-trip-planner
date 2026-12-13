import { writeFileSync } from 'node:fs'
import { buildSeed } from '../src/utils/seed.js'

const data = buildSeed(540)
writeFileSync('docs/seed-data.json', JSON.stringify(data, null, 2))
process.stdout.write(
  `Wrote ${data.activities.length} activities across ${data.days.length} days\n`,
)
