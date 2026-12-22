import { useCallback, useEffect, useState } from 'react'
import { api } from '../services/api'

// Loads `path` again whenever it changes, or when `reload` is called.
// While a new request runs, `data` is still the previous answer, so the old list can
// stay on screen (faded) instead of the page jumping to a spinner.
// With `path` null nothing is requested.
export function useApiList(path) {
  const [reloadCount, setReloadCount] = useState(0)
  const reload = useCallback(() => setReloadCount((n) => n + 1), [])

  // `key` says which request the data belongs to.
  const requestKey = path === null ? null : `${path}#${reloadCount}`
  const [result, setResult] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    if (path === null) return undefined
    const controller = new AbortController()
    api
      .get(path, { signal: controller.signal })
      .then((data) => setResult({ key: requestKey, data, error: null }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setResult((previous) => ({ key: requestKey, data: previous.data, error }))
      })
    return () => controller.abort()
  }, [path, requestKey])

  const loading = requestKey !== null && result.key !== requestKey
  return { data: result.data, error: loading ? null : result.error, loading, reload }
}
