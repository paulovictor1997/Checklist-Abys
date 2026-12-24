import { useId } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { FiCheckSquare, FiMenu, FiX } from 'react-icons/fi'
import { ROLES } from '../constants/roles'
import { useAuth } from '../hooks/useAuth'
import { useDropdown } from '../hooks/useDropdown'
import { ThemeToggle } from './ThemeToggle'
import { UserMenu } from './UserMenu'
import '../styles/navbar.css'

function linkClass(isActive) {
  return isActive ? 'navbar__link navbar__link--active' : 'navbar__link'
}

export function Navbar() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const { isOpen, toggle, containerRef, triggerRef } = useDropdown()
  const menuId = useId()
  const isAdmin = user.perfil === ROLES.ADMIN
  const isTasksArea = pathname === '/' || pathname.startsWith('/tarefas')

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <div className="navbar__start" ref={containerRef}>
          <button
            ref={triggerRef}
            type="button"
            className="navbar__toggle"
            aria-label={isOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={isOpen}
            aria-controls={menuId}
            onClick={toggle}
          >
            {isOpen ? <FiX aria-hidden="true" /> : <FiMenu aria-hidden="true" />}
          </button>

          <Link to="/" className="navbar__brand">
            <FiCheckSquare aria-hidden="true" className="navbar__brand-icon" />
            <span className="navbar__brand-text">Checklist TI</span>
          </Link>

          <nav
            id={menuId}
            className={isOpen ? 'navbar__menu navbar__menu--open' : 'navbar__menu'}
            aria-label="Menu principal"
          >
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
        </div>

        <div className="navbar__actions">
          <UserMenu />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
