import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

// "Criar nova senha": only for whoever logged in with a temporary password.
// Until the new password is created, ProtectedRoute keeps sending them back here.
export function PasswordChangeRoute() {
  const { user, mustChangePassword } = useAuth()

  if (!user) return <Navigate to="/login" replace />
  if (!mustChangePassword) return <Navigate to="/" replace />
  return <Outlet />
}
