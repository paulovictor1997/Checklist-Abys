import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, setSessionListener } from '../services/api'
import { AuthContext } from './auth-context'

const LOGGED_OUT = { user: null, mustChangePassword: false }

// Asks the backend who is logged in. "Not logged in" is a normal answer, not a failure.
async function checkSession() {
  try {
    return { data: await api.get('/auth/me') }
  } catch (error) {
    if (error.code === 'NAO_AUTENTICADO') return { data: null }
    return { failed: true }
  }
}

// Keeps who is logged in. The session itself is the backend cookie;
// on startup GET /api/auth/me tells whether it is still valid.
export function AuthProvider({ children }) {
  // loading: checking the session | ready: we know who is (or isn't) logged in | error: server unreachable
  const [status, setStatus] = useState('loading')
  const [session, setSession] = useState(LOGGED_OUT)
  const [sessionExpired, setSessionExpired] = useState(false)
  // True after "Sair": the next login starts on the tasks page instead of going
  // back to the page the user left (who logs in next may be someone else).
  const [loggedOut, setLoggedOut] = useState(false)
  const userRef = useRef(null)

  // `data` is the backend answer: { usuario, trocarSenha }.
  const updateSession = useCallback((data) => {
    setSession(data ? { user: data.usuario, mustChangePassword: data.trocarSenha } : LOGGED_OUT)
  }, [])

  // Result of the startup check: the session data (null = logged out) or an error.
  const applySessionCheck = useCallback(
    ({ data, failed }) => {
      if (failed) {
        setStatus('error')
        return
      }
      updateSession(data)
      setStatus('ready')
    },
    [updateSession],
  )

  useEffect(() => {
    let ignore = false
    checkSession().then((result) => {
      if (!ignore) applySessionCheck(result)
    })
    return () => {
      ignore = true
    }
  }, [applySessionCheck])

  useEffect(() => {
    userRef.current = session.user
  }, [session.user])

  // Any API call can find the session gone (8 hours without use, user deactivated...).
  useEffect(() => {
    setSessionListener({
      onSessionExpired: () => {
        // Only a session that existed can "expire"; the first visit isn't an expiry.
        if (userRef.current) setSessionExpired(true)
        updateSession(null)
      },
      onPasswordChangeRequired: () => {
        setSession((current) => ({ ...current, mustChangePassword: true }))
      },
    })
    return () => setSessionListener(null)
  }, [updateSession])

  const retry = useCallback(() => {
    setStatus('loading')
    checkSession().then(applySessionCheck)
  }, [applySessionCheck])

  // Re-reads the session without the full-screen loading (which would unmount the page).
  // Used after a password reset by email, which closes every session of that user:
  // if this browser was logged in as them, it is logged out now, and that's not an "expiry".
  const refreshSession = useCallback(async () => {
    const result = await checkSession()
    if (result.failed) return
    setSessionExpired(false)
    updateSession(result.data)
  }, [updateSession])

  const login = useCallback(
    async (loginName, password) => {
      const data = await api.post('/auth/login', { login: loginName, senha: password })
      setSessionExpired(false)
      setLoggedOut(false)
      updateSession(data)
      return data
    },
    [updateSession],
  )

  // If the backend can't be reached the user stays logged in and sees the error,
  // instead of believing they left while the cookie is still valid.
  const logout = useCallback(async () => {
    await api.post('/auth/logout')
    setSessionExpired(false)
    setLoggedOut(true)
    updateSession(null)
  }, [updateSession])

  const value = useMemo(
    () => ({
      status,
      user: session.user,
      mustChangePassword: session.mustChangePassword,
      sessionExpired,
      loggedOut,
      login,
      logout,
      updateSession,
      refreshSession,
      retry,
    }),
    [status, session, sessionExpired, loggedOut, login, logout, updateSession, refreshSession, retry],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
