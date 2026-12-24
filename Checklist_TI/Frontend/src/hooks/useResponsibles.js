import { useEffect, useState } from 'react'
import { api } from '../services/api'

export function useResponsibles() {
  const [people, setPeople] = useState(null)
  const [error, setError] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/tarefas/responsaveis', { signal: controller.signal })
      .then((answer) => {
        setPeople(answer.responsaveis)
        setError('')
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setError(err.status === 0 ? err.message : `Não foi possível carregar a lista de pessoas. ${err.message}`)
      })
    return () => controller.abort()
  }, [reloadCount])

  return { people, error, reload: () => setReloadCount((n) => n + 1) }
}
