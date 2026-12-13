import { http, HttpResponse, delay } from 'msw'
import { mockConfig } from './config.js'

function buildServerVersion(entry) {
  const entity = entry.entity
  const base = {
    ...entity,
    title: `${entity.title} (server)`,
    version: entity.version + 1,
    lastModifiedAt: Date.now(),
  }
  if (entry.kind === 'day') return base
  return {
    ...base,
    cost: Number(entity.cost) + 50,
    duration: Number(entity.duration) + 30,
  }
}

export const handlers = [
  http.post('/api/mutations', async ({ request }) => {
    const entry = await request.json()
    await delay(mockConfig.latency)

    if (mockConfig.mode === '500') {
      return HttpResponse.json({ message: 'Internal server error' }, { status: 500 })
    }

    if (mockConfig.mode === '409' && entry.action === 'update' && !entry.force) {
      return HttpResponse.json(
        { message: 'Version conflict', server: buildServerVersion(entry) },
        { status: 409 },
      )
    }

    return HttpResponse.json({ ok: true, savedAt: Date.now() })
  }),
]
