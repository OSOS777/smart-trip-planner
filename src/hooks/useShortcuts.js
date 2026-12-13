import { useEffect } from 'react'
import { isTypingTarget } from '../utils/helpers.js'

export function useShortcuts({ onUndo, onRedo, onNew }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (isTypingTarget(event.target)) return
      const key = event.key.toLowerCase()
      const modifier = event.ctrlKey || event.metaKey
      if (modifier && key === 'z' && !event.shiftKey) {
        event.preventDefault()
        onUndo()
      } else if (modifier && (key === 'y' || (key === 'z' && event.shiftKey))) {
        event.preventDefault()
        onRedo()
      } else if ((modifier || event.altKey) && key === 'n') {
        event.preventDefault()
        onNew()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onUndo, onRedo, onNew])
}
