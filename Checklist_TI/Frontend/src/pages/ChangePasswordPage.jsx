import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { NewPasswordFields } from '../components/NewPasswordFields'
import { PageHeader } from '../components/PageHeader'
import { PasswordField } from '../components/PasswordField'
import { validateNewPassword } from '../constants/password-rules'
import { useAuth } from '../hooks/useAuth'
import { useFormFields } from '../hooks/useFormFields'
import { api } from '../services/api'
import '../styles/form-card.css'
import '../styles/page.css'

const FIELD_IDS = {
  currentPassword: 'current-password',
  newPassword: 'new-password',
  confirmation: 'confirm-password',
}

const EMPTY_FORM = { currentPassword: '', newPassword: '', confirmation: '' }

// "Alterar minha senha", for every logged user (opened from the user menu).
export function ChangePasswordPage() {
  const { user } = useAuth()
  const { values, errors, setField, showErrors, reset } = useFormFields(EMPTY_FORM, FIELD_IDS)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDone, setIsDone] = useState(false)

  function handleChange(name, value) {
    setIsDone(false)
    setField(name, value)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsDone(false)

    const fieldErrors = validateNewPassword({ ...values, login: user.login })
    if (!values.currentPassword) {
      fieldErrors.currentPassword = 'Informe a sua senha atual.'
    } else if (values.newPassword && values.newPassword === values.currentPassword) {
      fieldErrors.newPassword ??= 'A nova senha precisa ser diferente da atual.'
    }
    if (showErrors(fieldErrors)) return

    setIsSubmitting(true)
    try {
      await api.post('/auth/alterar-senha', {
        senhaAtual: values.currentPassword,
        novaSenha: values.newPassword,
        confirmacao: values.confirmation,
      })
      // The fields are cleared: sending the same form again would fail,
      // because the "current password" typed is no longer the current one.
      reset()
      setIsDone(true)
    } catch (requestError) {
      if (requestError.code === 'SENHA_ATUAL_INCORRETA') {
        showErrors({ currentPassword: requestError.message })
      } else {
        setError(requestError.message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const hasMessages = Boolean(error || isDone)

  return (
    <section className="page page--narrow">
      <PageHeader
        title="Alterar minha senha"
        description="Troque a senha que você usa para entrar no Checklist TI."
      />

      <form className="form-card" onSubmit={handleSubmit} noValidate>
        {hasMessages && (
          <div className="form-card__messages">
            {isDone && (
              <p className="form-success" role="status">
                Senha alterada. Se você estava conectado em outro computador, aquela sessão foi
                encerrada.
              </p>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </div>
        )}

        {/* Lets the browser's password manager update the password of the right user. */}
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={user.login}
          readOnly
          hidden
        />

        <div className="form-card__section">
          <PasswordField
            id={FIELD_IDS.currentPassword}
            label="Senha atual"
            required
            autoComplete="current-password"
            error={errors.currentPassword}
            value={values.currentPassword}
            onChange={(event) => handleChange('currentPassword', event.target.value)}
          />
        </div>

        <div className="form-card__section">
          <NewPasswordFields values={values} errors={errors} onChange={handleChange} />
        </div>

        <div className="form-card__actions">
          <Link to="/" className="button button--secondary">
            Voltar para as tarefas
          </Link>
          <Button type="submit" loading={isSubmitting}>
            {isSubmitting ? 'Salvando…' : 'Alterar senha'}
          </Button>
        </div>
      </form>
    </section>
  )
}
