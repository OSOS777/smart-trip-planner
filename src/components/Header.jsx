import InlineEditor from './InlineEditor.jsx'
import Icon from './Icons.jsx'
import { CURRENCIES, formatCurrency } from '../utils/helpers.js'
import { parseBudget } from '../utils/validators.js'

export default function Header({
  trip,
  totals,
  currency,
  onCurrencyChange,
  theme,
  onToggleTheme,
  onUpdateTrip,
  online,
  pending,
}) {
  const ratio = trip.budget > 0 ? totals.spend / trip.budget : 0
  const percent = Math.min(100, Math.round(ratio * 100))
  const over = totals.spend > trip.budget
  const warning = !over && ratio >= 0.85
  const barColor = over ? 'bg-rose-400' : warning ? 'bg-amber-400' : 'bg-emerald-400'

  const saveBudget = (value) => {
    const budget = parseBudget(value)
    if (budget !== null) onUpdateTrip({ budget })
  }

  return (
    <header className="bg-ink text-white dark:bg-[#08141d]">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 flex-1 space-y-3">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            <InlineEditor
              value={trip.name}
              label="trip name"
              onSave={(name) => onUpdateTrip({ name: name.trim().slice(0, 60) })}
              className="max-w-full truncate"
              inputClassName="text-lg"
            />
          </h1>

          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="text-lg font-semibold">
                {formatCurrency(totals.spend, currency)}
                <span className="ml-2 text-sm font-normal text-slate-200">
                  of{' '}
                  <InlineEditor
                    value={String(trip.budget)}
                    label="trip budget in L.E."
                    type="number"
                    display={formatCurrency(trip.budget, currency)}
                    onSave={saveBudget}
                    className="font-semibold text-white underline decoration-dotted underline-offset-4"
                    inputClassName="w-36 text-sm"
                  />{' '}
                  budget
                </span>
              </p>
              <p className="text-sm text-slate-200">
                {totals.count} scheduled {totals.count === 1 ? 'activity' : 'activities'}
              </p>
            </div>
            <div
              role="progressbar"
              aria-label="Trip spend compared with budget"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-valuetext={`${percent} percent of the budget is planned`}
              className="h-3 overflow-hidden rounded-full bg-white/20"
            >
              <div
                className={`h-full rounded-full transition-[width] duration-500 ${barColor}`}
                style={{ width: `${percent}%` }}
              />
            </div>
            {over && (
              <p
                role="alert"
                className="flex items-center gap-2 text-sm font-semibold text-rose-200"
              >
                <Icon name="warning" />
                Over budget by {formatCurrency(totals.spend - trip.budget, currency)}
              </p>
            )}
            {warning && (
              <p
                role="status"
                className="flex items-center gap-2 text-sm font-semibold text-amber-200"
              >
                <Icon name="warning" />
                {percent}% of the budget is planned
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${online ? 'bg-emerald-900 text-emerald-100' : 'bg-amber-200 text-amber-950'}`}
          >
            <Icon name={online ? 'wifi' : 'warning'} className="h-3.5 w-3.5" />
            {online ? 'Online' : 'Offline'}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <Icon name="database" className="h-3.5 w-3.5" />
            {pending === 0 ? 'All changes synced' : `${pending} pending sync`}
          </span>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-slate-200">Currency</span>
            <select
              value={currency}
              onChange={(event) => onCurrencyChange(event.target.value)}
              className="rounded-lg border border-white/40 bg-slate-900 px-2 py-1.5 text-sm font-semibold text-white"
            >
              {Object.entries(CURRENCIES).map(([code, config]) => (
                <option key={code} value={code}>
                  {config.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            className="rounded-lg border border-white/40 p-2 hover:bg-white/15"
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  )
}
