import { useEffect } from 'react'

export function useLeaveWarning(active) {
  useEffect(() => {
    if (!active) return undefined
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [active])
}
