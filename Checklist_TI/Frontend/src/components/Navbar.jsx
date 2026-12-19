import { Link, NavLink, useLocation } from 'react-router-dom'
import { FiCheckSquare } from 'react-icons/fi'
import { ROLES } from '../constants/roles'
import { useAuth } from '../hooks/useAuth'
import { ThemeToggle } from './ThemeToggle'
import { UserMenu } from './UserMenu'
import '../styles/navbar.css'

function linkClass(isActive) {
  return isActive ? 'navbar__link navbar__link--active' : 'navbar__link'
}

// Fixed top bar: menu on the left, user menu and theme button on the right.
export function Navbar() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const isAdmin = user.perfil === ROLES.ADMIN
  // "Tarefas" stays active inside a task too (/tarefas/12, /tarefas/nova).
  const isTasksArea = pathname === '/' || pathname.startsWith('/tarefas')

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to="/" className="navbar__brand">
          <FiCheckSquare aria-hidden="true" className="navbar__brand-icon" />
          <span className="navbar__brand-text">Checklist TI</span>
        </Link>

        <nav className="navbar__menu" aria-label="Menu principal">
          <Link to="/" className={linkClass(isTasksArea)} aria-current={isTasksArea ? 'page' : undefined}>
            Tarefas
          </Link>
          {isAdmin && (
            <>
              <NavLink to="/usuarios" className={({ isActive }) => linkClass(isActive)}>
                Usuários
              </NavLink>
              <NavLink to="/registro" className={({ isActive }) => linkClass(isActive)}>
                Registro de ações
              </NavLink>
            </>
          )}
        </nav>

        <div className="navbar__actions">
          <UserMenu />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
