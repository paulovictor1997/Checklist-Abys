import { useState } from 'react'
import { FiCheckSquare } from 'react-icons/fi'
import { Button } from '../components/Button'
import { useAuth } from '../hooks/useAuth'
import '../styles/auth-card.css'
import '../styles/forms.css'

// Stage 7: working login, needed to test the protected routes.
// Stage 8 finishes this page ("Esqueci minha senha", final look).
export function LoginPage() {
  const { login, sessionExpired } = useAuth()
  const [loginName, setLoginName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      await login(loginName.trim(), password)
      // Success: GuestOnlyRoute sends the user on (or to "Criar nova senha").
    } catch (loginError) {
      setError(loginError.message)
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-card">
      <header className="auth-card__header">
        <FiCheckSquare aria-hidden="true" className="auth-card__logo" />
        <h1 className="auth-card__title">Checklist TI</h1>
        <p className="auth-card__subtitle">Entre com o seu usuário e senha.</p>
      </header>

      {sessionExpired && !error && (
        <p className="form-notice" role="status">
          A sua sessão expirou. Entre novamente para continuar.
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <form className="auth-card__form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="login" className="form-field__label">
            Usuário <span className="form-field__required" aria-hidden="true">*</span>
          </label>
          <input
            id="login"
            className="form-field__input"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck="false"
            required
            value={loginName}
            onChange={(event) => setLoginName(event.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="password" className="form-field__label">
            Senha <span className="form-field__required" aria-hidden="true">*</span>
          </label>
          <input
            id="password"
            type="password"
            className="form-field__input"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>

        <Button type="submit" loading={isSubmitting} className="auth-card__submit">
          {isSubmitting ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>
    </section>
  )
}
