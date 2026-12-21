import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

let lastId = 0

// Message for the Toast. A page can also receive one from the previous page
// (navigate(…, { state: { notice: 'Tarefa criada.' } })): it is shown once and then
// removed from the history entry, so it doesn't come back on reload or "Voltar".
export function useNotice() {
  const location = useLocation()
  const navigate = useNavigate()
  const [notice, setNotice] = useState(() => {
    const text = location.state?.notice
    return text ? { id: ++lastId, text, tone: 'success' } : null
  })

  useEffect(() => {
    if (location.state?.notice) {
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null })
    }
  }, [location, navigate])

  const show = useCallback((text, tone = 'success') => setNotice({ id: ++lastId, text, tone }), [])
  const dismiss = useCallback(() => setNotice(null), [])
  return { notice, show, dismiss }
}
