import { useCallback, useEffect, useState } from 'react'

function readFilters() {
  const params = new URLSearchParams(window.location.search)
  return { q: params.get('q') ?? '', tags: params.getAll('tag') }
}

export function useUrlFilters() {
  const [filters, setFilters] = useState(readFilters)

  useEffect(() => {
    const params = new URLSearchParams()
    if (filters.q) params.set('q', filters.q)
    filters.tags.forEach((tag) => params.append('tag', tag))
    const query = params.toString()
    const target = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (target !== current) window.history.replaceState(null, '', target)
  }, [filters])

  useEffect(() => {
    const onPopState = () => setFilters(readFilters())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const setQuery = useCallback((q) => setFilters((prev) => ({ ...prev, q })), [])

  const toggleTag = useCallback(
    (tag) =>
      setFilters((prev) => ({
        ...prev,
        tags: prev.tags.includes(tag)
          ? prev.tags.filter((t) => t !== tag)
          : [...prev.tags, tag],
      })),
    [],
  )

  const clearFilters = useCallback(() => setFilters({ q: '', tags: [] }), [])

  return { filters, setQuery, toggleTag, clearFilters }
}
