import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FiArrowLeft, FiMail } from 'react-icons/fi'
import { Button } from '../components/Button'
import { TextField } from '../components/TextField'
import { useFormFields } from '../hooks/useFormFields'
import { api } from '../services/api'
import '../styles/auth-card.css'

const FIELD_IDS = { email: 'email' }

// Just enough to catch a typo; the backend decides whether the email exists.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// "Esqueci minha senha": asks for the email and sends the recovery link.
// The answer is always the same, whether the email exists or not (documentation).
export function ForgotPasswordPage() {
  const { values, errors, setField, showErrors } = useFormFields({ email: '' }, FIELD_IDS)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [sentMessage, setSentMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const email = values.email.trim()
    const fieldErrors = {}
    if (!email) fieldErrors.email = 'Informe o seu e-mail.'
    else if (!EMAIL_PATTERN.test(email)) fieldErrors.email = 'Informe um e-mail válido.'
    if (showErrors(fieldErrors)) return

    setIsSubmitting(true)
    try {
      const data = await api.post('/auth/esqueci-senha', { email })
      setSentMessage(data.mensagem)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (sentMessage) {
    return (
      <section className="auth-card">
        <header className="auth-card__header">
          <FiMail aria-hidden="true" className="auth-card__status-icon" />
          <h1 className="auth-card__title">Confira o seu e-mail</h1>
        </header>
        <p className="auth-card__text" role="status">
          {sentMessage}
        </p>
        <p className="auth-card__text">
          O link vale 30 minutos e pode ser usado uma única vez. Se ele não chegar, confira a
          caixa de spam ou procure um administrador.
        </p>
        <div className="auth-card__actions">
          <Link to="/login" className="auth-card__button-link">
            Voltar para o login
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="auth-card">
      <header className="auth-card__header">
        <h1 className="auth-card__title">Esqueci minha senha</h1>
        <p className="auth-card__subtitle">
          Informe o e-mail do seu cadastro. Vamos enviar um link para você criar uma nova senha.
        </p>
      </header>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <form className="auth-card__form" onSubmit={handleSubmit} noValidate>
        <TextField
          id={FIELD_IDS.email}
          label="E-mail"
          type="email"
          inputMode="email"
          required
          autoFocus
          autoComplete="email"
          autoCapitalize="none"
          spellCheck="false"
          error={errors.email}
          value={values.email}
          onChange={(event) => setField('email', event.target.value)}
        />
        <Button type="submit" loading={isSubmitting} className="auth-card__submit">
          {isSubmitting ? 'Enviando…' : 'Enviar link'}
        </Button>
      </form>

      <footer className="auth-card__footer">
        <Link to="/login" className="auth-card__link">
          <FiArrowLeft aria-hidden="true" />
          Voltar para o login
        </Link>
      </footer>
    </section>
  )
}
