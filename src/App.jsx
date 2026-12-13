import { useCallback, useEffect, useState } from 'react'
import { v4 as uuid } from 'uuid'
import { TripProvider } from './context/TripProvider.jsx'
import { loadPrefs, savePrefs } from './services/storage.js'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import Toast from './components/Toast.jsx'
import Workspace from './components/Workspace.jsx'

function readInitialTheme() {
  const saved = loadPrefs().theme
  if (saved === 'dark' || saved === 'light') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readInitialCurrency() {
  const saved = loadPrefs().currency
  return saved === 'USD' || saved === 'EUR' || saved === 'EGP' ? saved : 'EGP'
}

export default function App() {
  const [theme, setTheme] = useState(readInitialTheme)
  const [currency, setCurrency] = useState(readInitialCurrency)
  const [toasts, setToasts] = useState([])
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    return () => document.documentElement.classList.remove('dark')
  }, [theme])

  useEffect(() => {
    savePrefs({ theme, currency })
  }, [theme, currency])

  const notify = useCallback((message, type = 'info') => {
    setToasts((list) => [...list.slice(-3), { id: uuid(), message, type }])
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((list) => list.filter((toast) => toast.id !== id))
  }, [])

  const toggleTheme = useCallback(
    () => setTheme((current) => (current === 'dark' ? 'light' : 'dark')),
    [],
  )

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-100 font-sans text-slate-900 dark:bg-[#0b1620] dark:text-slate-100">
        <a
          href="#itinerary"
          className="sr-only rounded-lg bg-white px-4 py-2 font-semibold text-slate-900 focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50"
        >
          Skip to itinerary
        </a>
        <TripProvider notify={notify}>
          <Workspace
            theme={theme}
            onToggleTheme={toggleTheme}
            currency={currency}
            onCurrencyChange={setCurrency}
            notify={notify}
            announce={setAnnouncement}
          />
        </TripProvider>
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </div>
        <Toast toasts={toasts} onDismiss={dismissToast} />
      </div>
    </ErrorBoundary>
  )
}