import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, setSessionListener } from '../services/api'
import { AuthContext } from './auth-context'

const LOGGED_OUT = { user: null, mustChangePassword: false }

async function checkSession() {
  try {
    return { data: await api.get('/auth/me') }
  } catch (error) {
    if (error.code === 'NAO_AUTENTICADO') return { data: null }
    return { failed: true }
  }
}

export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading')
  const [session, setSession] = useState(LOGGED_OUT)
  const [sessionExpired, setSessionExpired] = useState(false)
  const [loggedOut, setLoggedOut] = useState(false)
  const userRef = useRef(null)

  const updateSession = useCallback((data) => {
    setSession(data ? { user: data.usuario, mustChangePassword: data.trocarSenha } : LOGGED_OUT)
  }, [])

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

  useEffect(() => {
    setSessionListener({
      onSessionExpired: () => {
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
