import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

// Wraps the routes that need login. `roles` limits them to some profiles.
// This only protects the screens: the backend checks the same rules on every call.
export function ProtectedRoute({ roles }) {
  const { user, mustChangePassword, loggedOut } = useAuth()
  const location = useLocation()

  if (!user) {
    // Remember where the user was going, to bring them back after the login
    // (a link opened before logging in, or an expired session). Not after "Sair".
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
