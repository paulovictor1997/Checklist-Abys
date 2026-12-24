import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function ProtectedRoute({ roles }) {
  const { user, mustChangePassword, loggedOut } = useAuth()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" replace state={loggedOut ? undefined : { from: location }} />
  }
  if (mustChangePassword) {
    return <Navigate to="/criar-senha" replace />
  }
  if (roles && !roles.includes(user.perfil)) {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}
