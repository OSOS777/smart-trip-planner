import { useState } from 'react'
import Icon from './Icons.jsx'
import { setMockMode, mockConfig } from '../mocks/config.js'
import { TAGS } from '../utils/helpers.js'

const secondary =
  'inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'

const primary =
  'inline-flex items-center gap-2 rounded-lg bg-lagoon px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800'

export default function Toolbar({
  filters,
  onQuery,
  onToggleTag,
  onClearFilters,
  shown,
  total,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onAddDay,
  onAddActivity,
  onSeed,
  onReset,
  conflictPending,
  onOpenConflict,
}) {
  const [mode, setMode] = useState(mockConfig.mode)
  const hasFilters = filters.q !== '' || filters.tags.length > 0

  const changeMode = (event) => {
    setMode(event.target.value)
    setMockMode(event.target.value)
  }

  return (
    <section
      aria-label="Search, filters and actions"
      className="border-b border-slate-300 bg-white/80 backdrop-blur dark:border-slate-700 dark:bg-slate-900/80"
    >
      <div className="mx-auto max-w-[1600px] space-y-3 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
            <label htmlFor="activity-search" className="sr-only">
              Search activities
            </label>
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-600 dark:text-slate-300">
              <Icon name="search" />
            </span>
            <input
              id="activity-search"
              type="search"
              value={filters.q}
              onChange={(event) => onQuery(event.target.value)}
              placeholder="Search title or notes"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-300"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onAddActivity} className={primary}>
              <Icon name="plus" />
              Add activity
            </button>
            <button type="button" onClick={onAddDay} className={secondary}>
              <Icon name="plus" />
              Add day
            </button>
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-keyshortcuts="Control+Z Meta+Z"
              className={secondary}
            >
              <Icon name="undo" />
              Undo
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-keyshortcuts="Control+Y Meta+Y"
              className={secondary}
            >
              <Icon name="redo" />
              Redo
            </button>
            {conflictPending && (
              <button
                type="button"
                onClick={onOpenConflict}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-300 px-3 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-200"
              >
                <Icon name="warning" />
                Resolve conflict
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            id="tag-filter-label"
            className="text-sm font-semibold text-slate-800 dark:text-slate-100"
          >
            Tags
          </span>
          <div
            role="group"
            aria-labelledby="tag-filter-label"
            className="flex flex-wrap gap-2"
          >
            {TAGS.map((tag) => {
              const active = filters.tags.includes(tag)
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleTag(tag)}
                  className={`rounded-full border px-3 py-1 text-sm font-medium ${active ? 'border-lagoon bg-lagoon text-white' : 'border-slate-400 bg-white text-slate-900 hover:bg-slate-100 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'}`}
                >
                  {tag}
                </button>
              )
            })}
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="rounded-full px-3 py-1 text-sm font-semibold text-lagoon underline underline-offset-4 dark:text-teal-300"
            >
              Clear filters
            </button>
          )}
          <p className="ml-auto text-sm text-slate-700 dark:text-slate-200">
            Showing {shown} of {total} activities
          </p>
        </div>

        <details className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800/60">
          <summary className="cursor-pointer font-semibold text-slate-900 dark:text-slate-100">
            Sync simulator and demo data
          </summary>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-slate-800 dark:text-slate-100">
              Server response
              <select
                value={mode}
                onChange={changeMode}
                className="rounded-lg border border-slate-400 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-500 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="ok">Normal (success)</option>
                <option value="500">Fail with HTTP 500</option>
                <option value="409">Conflict with HTTP 409</option>
              </select>
            </label>
            <button type="button" onClick={onSeed} className={secondary}>
              Load 500+ activities
            </button>
            <button type="button" onClick={onReset} className={secondary}>
              Reset to starter trip
            </button>
          </div>
        </details>
      </div>
    </section>
  )
}
