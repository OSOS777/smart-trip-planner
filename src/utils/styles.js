const base =
  'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50'

export const button = {
  primary: `${base} bg-lagoon text-white hover:bg-teal-800`,
  secondary: `${base} border border-slate-300 bg-white text-slate-900 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700`,
  danger: `${base} bg-rose-700 text-white hover:bg-rose-800`,
  outlineDanger: `${base} border border-rose-300 text-rose-800 hover:bg-rose-50 dark:border-rose-700 dark:text-rose-200 dark:hover:bg-rose-950`,
}

export const input =
  'w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100'

export function chip(active) {
  return `rounded-full border px-3 py-1 text-sm font-medium ${
    active
      ? 'border-lagoon bg-lagoon text-white'
      : 'border-slate-400 bg-white text-slate-900 hover:bg-slate-100 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
  }`
}