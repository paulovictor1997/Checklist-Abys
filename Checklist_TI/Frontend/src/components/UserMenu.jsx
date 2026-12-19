import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { FiChevronDown, FiKey, FiLogOut, FiUser } from 'react-icons/fi'
import { ROLE_LABELS } from '../constants/roles'
import { useAuth } from '../hooks/useAuth'
import { Spinner } from './Spinner'
import '../styles/user-menu.css'

// Name of the logged user; opens "Alterar minha senha" and "Sair".
export function UserMenu() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [error, setError] = useState('')
  const [openedAt, setOpenedAt] = useState(pathname)
  const containerRef = useRef(null)
  const menuId = useId()

  // Close when the page changes (adjusting state during render, no effect needed).
  if (openedAt !== pathname) {
    setOpenedAt(pathname)
    setIsOpen(false)
  }

  // Close with a click outside or the Esc key.
  useEffect(() => {
    if (!isOpen) return
    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false)
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  async function handleLogout() {
    setError('')
    setIsLoggingOut(true)
    try {
      await logout()
      // Logged out: ProtectedRoute takes the user to the login page.
    } catch (logoutError) {
      setError(logoutError.message)
      setIsLoggingOut(false)
    }
  }

  const firstName = user.nome.split(' ')[0]

  return (
    <div className="user-menu" ref={containerRef}>
      <button
        type="button"
        className="user-menu__trigger"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen((open) => !open)}
      >
        <FiUser aria-hidden="true" />
        <span className="user-menu__name">{firstName}</span>
        <FiChevronDown aria-hidden="true" className="user-menu__chevron" />
      </button>

      <div id={menuId} className="user-menu__panel" hidden={!isOpen}>
        <div className="user-menu__header">
          <strong className="user-menu__full-name">{user.nome}</strong>
          <span className="user-menu__role">{ROLE_LABELS[user.perfil]}</span>
        </div>
        <Link to="/alterar-senha" className="user-menu__item">
          <FiKey aria-hidden="true" />
          Alterar minha senha
        </Link>
        <button
          type="button"
          className="user-menu__item"
          onClick={handleLogout}
          disabled={isLoggingOut}
        >
          {isLoggingOut ? <Spinner /> : <FiLogOut aria-hidden="true" />}
          {isLoggingOut ? 'Saindo…' : 'Sair'}
        </button>
        {error && (
          <p className="user-menu__error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
