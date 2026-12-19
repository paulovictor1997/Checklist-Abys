import { useState } from 'react'
import { Button } from '../components/Button'
import { useAuth } from '../hooks/useAuth'
import '../styles/auth-card.css'
import '../styles/forms.css'

// "Criar nova senha" for whoever logged in with a temporary password.
// Stage 8 builds the form; for now "Sair" keeps the user from being stuck here.
export function CreatePasswordPage() {
  const { user, logout } = useAuth()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [error, setError] = useState('')

  async function handleLogout() {
    setError('')
    setIsLoggingOut(true)
    try {
      await logout()
    } catch (logoutError) {
      setError(logoutError.message)
      setIsLoggingOut(false)
    }
  }

  return (
    <section className="auth-card">
      <header className="auth-card__header">
        <h1 className="auth-card__title">Criar nova senha</h1>
        <p className="auth-card__subtitle">
          Olá, {user.nome}. Você entrou com uma senha temporária.
        </p>
      </header>
      <p className="auth-card__placeholder">O formulário desta tela chega na etapa 8.</p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <Button variant="secondary" loading={isLoggingOut} onClick={handleLogout}>
        Sair
      </Button>
    </section>
  )
}
