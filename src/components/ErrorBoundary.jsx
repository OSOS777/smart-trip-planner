import { Component } from 'react'
import { clearTrip } from '../services/storage.js'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack)
  }

  handleRetry = () => {
    this.setState({ error: null })
  }

  handleReset = () => {
    clearTrip()
    window.location.reload()
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6 dark:bg-slate-950">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl bg-white p-6 text-slate-900 shadow-xl dark:bg-slate-900 dark:text-slate-100"
        >
          <h1 className="text-xl font-bold">Something went wrong</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            The planner hit an unexpected error. Your saved trip is still on this device.
            Try again, or reset the saved data if the problem keeps coming back.
          </p>
          <p className="mt-3 rounded bg-slate-100 p-2 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {String(this.state.error?.message ?? this.state.error)}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={this.handleRetry}
              className="rounded-lg bg-lagoon px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={this.handleReset}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
            >
              Reset saved data
            </button>
          </div>
        </div>
      </div>
    )
  }
}
