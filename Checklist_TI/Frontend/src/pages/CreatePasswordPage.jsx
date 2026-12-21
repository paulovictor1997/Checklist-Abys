import { useState } from 'react'
import { FiLock } from 'react-icons/fi'
import { Button } from '../components/Button'
import { NewPasswordFields } from '../components/NewPasswordFields'
import { validateNewPassword } from '../constants/password-rules'
import { useAuth } from '../hooks/useAuth'
import { useFormFields } from '../hooks/useFormFields'
import { api } from '../services/api'
import '../styles/auth-card.css'

const FIELD_IDS = { newPassword: 'new-password', confirmation: 'confirm-password' }

// "Criar nova senha" for whoever logged in with a temporary password.
// The temporary password has already been used up by the login, so leaving
// without creating the new one means asking an administrator for another.
export function CreatePasswordPage() {
  const { user, updateSession, logout } = useAuth()
  const { values, errors, setField, showErrors } = useFormFields(
    { newPassword: '', confirmation: '' },
    FIELD_IDS,
  )
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (showErrors(validateNewPassword({ ...values, login: user.login }))) return

    setIsSubmitting(true)
    try {
      const data = await api.post('/auth/nova-senha', {
        novaSenha: values.newPassword,
        confirmacao: values.confirmation,
      })
      // trocarSenha is now false: PasswordChangeRoute takes the user to the tasks.
      updateSession(data)
    } catch (requestError) {
      setError(requestError.message)
      setIsSubmitting(false)
    }
  }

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

  const isBusy = isSubmitting || isLoggingOut

  return (
    <section className="auth-card">
      <header className="auth-card__header">
        <FiLock aria-hidden="true" className="auth-card__logo" />
        <h1 className="auth-card__title">Criar nova senha</h1>
        <p className="auth-card__subtitle">
          Olá, {user.nome}. Você entrou com uma senha temporária: crie agora a sua senha
          definitiva para continuar.
        </p>
      </header>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <form className="auth-card__form" onSubmit={handleSubmit} noValidate>
        {/* Lets the browser's password manager save the new password under the right user. */}
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={user.login}
          readOnly
          hidden
        />
        <NewPasswordFields
          values={values}
          errors={errors}
          onChange={setField}
          disabled={isLoggingOut}
          autoFocus
        />
        <Button
          type="submit"
          loading={isSubmitting}
          disabled={isLoggingOut}
          className="auth-card__submit"
        >
          {isSubmitting ? 'Salvando…' : 'Salvar e entrar'}
        </Button>
      </form>

      <footer className="auth-card__footer">
        <p className="auth-card__text">
          A senha temporária não vale mais. Se sair agora, peça uma nova a um administrador.
        </p>
        <Button
          variant="secondary"
          loading={isLoggingOut}
          disabled={isBusy && !isLoggingOut}
          onClick={handleLogout}
          className="auth-card__submit"
        >
          {isLoggingOut ? 'Saindo…' : 'Sair'}
        </Button>
      </footer>
    </section>
  )
}
