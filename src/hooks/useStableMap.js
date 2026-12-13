import { useMemo, useRef } from 'react'
import { reuseStable } from '../utils/helpers.js'

export function useStableMap(next, isEqual) {
  const previous = useRef({})
  return useMemo(() => {
    const stable = reuseStable(previous.current, next, isEqual)
    previous.current = stable
    return stable
  }, [next, isEqual])
}
