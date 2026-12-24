import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function GuestOnlyRoute() {
  const { user, mustChangePassword } = useAuth()
  const location = useLocation()

  if (user) {
    if (mustChangePassword) return <Navigate to="/criar-senha" replace />
    return <Navigate to={location.state?.from ?? '/'} replace />
  }
  return <Outlet />
}
