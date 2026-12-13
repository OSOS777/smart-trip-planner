import { useId } from 'react'
import ModalShell from './ModalShell.jsx'
import {
  diffFields,
  formatCurrency,
  formatDateTime,
  formatDuration,
} from '../utils/helpers.js'

const ACTIVITY_FIELDS = ['title', 'notes', 'duration', 'cost', 'tags', 'dayId']
const DAY_FIELDS = ['title', 'archived']

const LABELS = {
  title: 'Title',
  notes: 'Notes',
  duration: 'Duration',
  cost: 'Cost',
  tags: 'Tags',
  dayId: 'Day',
  archived: 'Archived',
}

export default function ConflictModal({
  conflict,
  days,
  onKeepMine,
  onUseServer,
  onClose,
}) {
  const headingId = useId()
  const descriptionId = useId()
  const { entry, server } = conflict
  const local = entry.entity
  const fields = entry.kind === 'day' ? DAY_FIELDS : ACTIVITY_FIELDS
  const differing = diffFields(local, server, fields)

  const show = (key, entity) => {
    if (key === 'duration') return formatDuration(entity.duration)
    if (key === 'cost') return formatCurrency(entity.cost, 'EGP')
    if (key === 'tags') return entity.tags.length > 0 ? entity.tags.join(', ') : 'None'
    if (key === 'dayId')
      return days.find((d) => d.id === entity.dayId)?.title ?? 'Unknown day'
    if (key === 'archived') return entity.archived ? 'Yes' : 'No'
    return entity[key] || 'Empty'
  }

  return (
    <ModalShell labelledBy={headingId} describedBy={descriptionId} onClose={onClose} wide>
      <h2 id={headingId} className="text-xl font-bold">
        Version conflict
      </h2>
      <p id={descriptionId} className="mt-2 text-sm text-slate-700 dark:text-slate-200">
        This {entry.kind === 'day' ? 'day' : 'activity'} was changed on the server while
        you were editing it. Fields that differ are marked. Choose which version to keep.
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[460px] border-collapse text-left text-sm">
          <caption className="sr-only">
            Comparison of your version and the server version
          </caption>
          <thead>
            <tr className="border-b border-slate-300 dark:border-slate-600">
              <th scope="col" className="py-2 pr-3">
                Field
              </th>
              <th scope="col" className="py-2 pr-3">
                Your version
              </th>
              <th scope="col" className="py-2">
                Server version
              </th>
            </tr>
          </thead>
          <tbody>
            {fields.map((key) => {
              const differs = differing.includes(key)
              return (
                <tr
                  key={key}
                  className={`border-b border-slate-200 align-top dark:border-slate-700 ${differs ? 'bg-amber-100 dark:bg-amber-900/40' : ''}`}
                >
                  <th scope="row" className="py-2 pr-3 font-semibold">
                    {LABELS[key]}
                    {differs && (
                      <span className="ml-2 rounded bg-amber-300 px-1.5 py-0.5 text-xs font-bold text-amber-950">
                        Differs
                      </span>
                    )}
                  </th>
                  <td className="py-2 pr-3">{show(key, local)}</td>
                  <td className="py-2">{show(key, server)}</td>
                </tr>
              )
            })}
            <tr>
              <th scope="row" className="py-2 pr-3 font-semibold">
                Version
              </th>
              <td className="py-2 pr-3">
                v{local.version}, {formatDateTime(local.lastModifiedAt)}
              </td>
              <td className="py-2">
                v{server.version}, {formatDateTime(server.lastModifiedAt)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
        >
          Decide later
        </button>
        <button
          type="button"
          onClick={onUseServer}
          className="rounded-lg border border-lagoon px-4 py-2 text-sm font-semibold text-lagoon hover:bg-teal-50 dark:border-teal-300 dark:text-teal-200 dark:hover:bg-slate-800"
        >
          Use Server Version
        </button>
        <button
          type="button"
          onClick={onKeepMine}
          className="rounded-lg bg-lagoon px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Keep My Version
        </button>
      </div>
    </ModalShell>
  )
}
