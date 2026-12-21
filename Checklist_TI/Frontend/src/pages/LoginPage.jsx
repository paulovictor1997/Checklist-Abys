import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FiCheckSquare } from 'react-icons/fi'
import { Button } from '../components/Button'
import { PasswordField } from '../components/PasswordField'
import { TextField } from '../components/TextField'
import { useAuth } from '../hooks/useAuth'
import { useFormFields } from '../hooks/useFormFields'
import '../styles/auth-card.css'

const FIELD_IDS = { loginName: 'login', password: 'password' }

// Errors after which the password is cleared, so the next attempt starts from scratch.
const CLEAR_PASSWORD_ON = ['LOGIN_INVALIDO', 'SENHA_TEMPORARIA_EXPIRADA']

export function LoginPage() {
  const { login, sessionExpired } = useAuth()
  const { values, errors, setField, showErrors } = useFormFields(
    { loginName: '', password: '' },
    FIELD_IDS,
  )
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const loginName = values.loginName.trim()
    const fieldErrors = {}
    if (!loginName) fieldErrors.loginName = 'Informe o seu usuário.'
    if (!values.password) fieldErrors.password = 'Informe a sua senha.'
    if (showErrors(fieldErrors)) return

    setIsSubmitting(true)
    try {
      await login(loginName, values.password)
      // Success: GuestOnlyRoute sends the user on (or to "Criar nova senha").
    } catch (loginError) {
      setError(loginError.message)
      setIsSubmitting(false)
      if (CLEAR_PASSWORD_ON.includes(loginError.code)) {
        setField('password', '')
        document.getElementById(FIELD_IDS.password)?.focus()
      }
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
        <TextField
          id={FIELD_IDS.loginName}
          label="Usuário"
          required
          autoFocus
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck="false"
          error={errors.loginName}
          value={values.loginName}
          onChange={(event) => setField('loginName', event.target.value)}
        />
        <PasswordField
          id={FIELD_IDS.password}
          label="Senha"
          required
          autoComplete="current-password"
          error={errors.password}
          value={values.password}
          onChange={(event) => setField('password', event.target.value)}
        />

        <Button type="submit" loading={isSubmitting} className="auth-card__submit">
          {isSubmitting ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>

      <footer className="auth-card__footer">
        <Link to="/esqueci-senha" className="auth-card__link">
          Esqueci minha senha
        </Link>
      </footer>
    </section>
  )
}
