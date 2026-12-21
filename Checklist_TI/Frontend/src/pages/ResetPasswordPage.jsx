import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FiAlertTriangle, FiArrowLeft, FiCheckCircle, FiLock } from 'react-icons/fi'
import { Button } from '../components/Button'
import { Loading } from '../components/Loading'
import { NewPasswordFields } from '../components/NewPasswordFields'
import { validateNewPassword } from '../constants/password-rules'
import { useAuth } from '../hooks/useAuth'
import { useFormFields } from '../hooks/useFormFields'
import { api } from '../services/api'
import '../styles/auth-card.css'

const FIELD_IDS = { newPassword: 'new-password', confirmation: 'confirm-password' }

// Same check as the backend (64 hex characters): a broken link isn't even sent.
const TOKEN_PATTERN = /^[0-9a-f]{64}$/

// Page of the recovery email link: /redefinir-senha?token=...
// First it asks the backend whether the link is still valid, so nobody types a new
// password only to find out the link had expired.
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const hasValidFormat = TOKEN_PATTERN.test(token)

  // Answer of the link check, with the token it refers to: { token, status, message? }.
  const [checkResult, setCheckResult] = useState(null)
  const [checkAttempt, setCheckAttempt] = useState(0)
  const [doneMessage, setDoneMessage] = useState('')
  const [linkUsedUp, setLinkUsedUp] = useState(false)

  useEffect(() => {
    if (!hasValidFormat) return
    const controller = new AbortController()
    api
      .get(`/auth/redefinir-senha/validar?token=${token}`, { signal: controller.signal })
      .then(() => setCheckResult({ token, status: 'form' }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        if (error.code === 'LINK_INVALIDO') setCheckResult({ token, status: 'invalid' })
        else setCheckResult({ token, status: 'failed', message: error.message })
      })
    return () => controller.abort()
  }, [token, hasValidFormat, checkAttempt])

  // checking | form | invalid | failed (server unreachable) | done
  let status
  if (doneMessage) status = 'done'
  else if (!hasValidFormat || linkUsedUp) status = 'invalid'
  else if (checkResult?.token !== token) status = 'checking'
  else status = checkResult.status

  function retryCheck() {
    setCheckResult(null)
    setCheckAttempt((attempt) => attempt + 1)
  }

  if (status === 'checking') {
    return (
      <section className="auth-card">
        <Loading label="Conferindo o link…" />
      </section>
    )
  }

  if (status === 'invalid') {
    return (
      <section className="auth-card">
        <header className="auth-card__header">
          <FiAlertTriangle
            aria-hidden="true"
            className="auth-card__status-icon auth-card__status-icon--error"
          />
          <h1 className="auth-card__title">Link inválido</h1>
        </header>
        <p className="auth-card__text" role="alert">
          Este link é inválido, expirou ou já foi usado. Cada link vale 30 minutos e pode ser
          usado uma única vez. Peça um novo link.
        </p>
        <div className="auth-card__actions">
          <Link to="/esqueci-senha" className="auth-card__button-link">
            Pedir um novo link
          </Link>
        </div>
        <footer className="auth-card__footer">
          <BackToLoginLink />
        </footer>
      </section>
    )
  }

  if (status === 'failed') {
    return (
      <section className="auth-card">
        <header className="auth-card__header">
          <FiAlertTriangle
            aria-hidden="true"
            className="auth-card__status-icon auth-card__status-icon--error"
          />
          <h1 className="auth-card__title">Não foi possível conferir o link</h1>
        </header>
        <p className="auth-card__text" role="alert">
          {checkResult.message}
        </p>
        <div className="auth-card__actions">
          <Button onClick={retryCheck}>Tentar novamente</Button>
        </div>
        <footer className="auth-card__footer">
          <BackToLoginLink />
        </footer>
      </section>
    )
  }

  if (status === 'done') {
    return (
      <section className="auth-card">
        <header className="auth-card__header">
          <FiCheckCircle aria-hidden="true" className="auth-card__status-icon" />
          <h1 className="auth-card__title">Senha criada</h1>
        </header>
        <p className="auth-card__text" role="status">
          {doneMessage}
        </p>
        <div className="auth-card__actions">
          <Link to="/login" className="auth-card__button-link">
            Ir para o login
          </Link>
        </div>
      </section>
    )
  }

  return (
    <ResetPasswordForm
      token={token}
      onDone={setDoneMessage}
      onLinkInvalid={() => setLinkUsedUp(true)}
    />
  )
}

function ResetPasswordForm({ token, onDone, onLinkInvalid }) {
  const { refreshSession } = useAuth()
  const { values, errors, setField, showErrors } = useFormFields(
    { newPassword: '', confirmation: '' },
    FIELD_IDS,
  )
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (showErrors(validateNewPassword(values))) return

    setIsSubmitting(true)
    try {
      const data = await api.post('/auth/redefinir-senha', {
        token,
        novaSenha: values.newPassword,
        confirmacao: values.confirmation,
      })
      // The backend closed every session of this user. If this browser was one of
      // them, it has to know before the user clicks "Ir para o login".
      await refreshSession()
      onDone(data.mensagem)
    } catch (requestError) {
      setIsSubmitting(false)
      if (requestError.code === 'LINK_INVALIDO') onLinkInvalid()
      else setError(requestError.message)
    }
  }

  return (
    <section className="auth-card">
      <header className="auth-card__header">
        <FiLock aria-hidden="true" className="auth-card__logo" />
        <h1 className="auth-card__title">Criar nova senha</h1>
        <p className="auth-card__subtitle">Escolha a nova senha do seu usuário.</p>
      </header>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <form className="auth-card__form" onSubmit={handleSubmit} noValidate>
        <NewPasswordFields values={values} errors={errors} onChange={setField} autoFocus />
        <Button type="submit" loading={isSubmitting} className="auth-card__submit">
          {isSubmitting ? 'Salvando…' : 'Salvar nova senha'}
        </Button>
      </form>

      <footer className="auth-card__footer">
        <BackToLoginLink />
      </footer>
    </section>
  )
}

function BackToLoginLink() {
  return (
    <Link to="/login" className="auth-card__link">
      <FiArrowLeft aria-hidden="true" />
      Voltar para o login
    </Link>
  )
}
