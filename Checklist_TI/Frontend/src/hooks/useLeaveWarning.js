import { useEffect } from 'react'

// While `active`, the browser asks before closing the tab or reloading the page
// (used by forms with text not saved yet). Links inside the app are not blocked.
export function useLeaveWarning(active) {
  useEffect(() => {
    if (!active) return undefined
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [active])
}
