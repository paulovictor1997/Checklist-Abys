import {
  ROLE_DESCRIPTIONS,
  ROLE_OPTIONS,
  USER_EMAIL_MAX_LENGTH,
  USER_EMAIL_PATTERN,
  USER_LOGIN_MAX_LENGTH,
  USER_LOGIN_PATTERN,
  USER_NAME_MAX_LENGTH,
} from '../constants/users'
import { useDialogSubmit } from '../hooks/useDialogSubmit'
import { useFormFields } from '../hooks/useFormFields'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { FormError } from './FormError'
import { SelectField } from './SelectField'
import { TextField } from './TextField'

const FIELD_IDS = { nome: 'user-name', login: 'user-login', email: 'user-email', perfil: 'user-role' }

function validate({ nome, login, email, perfil }, isNew) {
  const errors = {}
  if (!nome) errors.nome = 'Informe o nome.'
  if (isNew) {
    if (!login) errors.login = 'Informe o login.'
    else if (!USER_LOGIN_PATTERN.test(login)) {
      errors.login = 'Use de 3 a 30 caracteres: letras sem acento, números, ponto, hífen ou sublinhado.'
    }
  }
  if (!email) errors.email = 'Informe o e-mail.'
  else if (!USER_EMAIL_PATTERN.test(email)) errors.email = 'Informe um e-mail válido.'
  if (!perfil) errors.perfil = 'Escolha o perfil.'
  return errors
}

// New user (no `user`) or editing name, email and role. The login never changes.
// onSave(data) returns null when it worked, or { field?, message } when it didn't.
export function UserFormDialog({ user, canChangeRole = true, onSave, onClose }) {
  const isNew = !user
  const { values, errors, setField, showErrors } = useFormFields(
    { nome: user?.nome ?? '', login: user?.login ?? '', email: user?.email ?? '', perfil: user?.perfil ?? '' },
    FIELD_IDS,
  )

  const { busy, error, submit } = useDialogSubmit(async (data) => {
    const failure = await onSave(data)
    if (!failure) return null
    if (failure.field) showErrors({ [failure.field]: failure.message })
    // A field error already shows under the field; the box only says where to look.
    return failure.field ? 'Confira o campo destacado.' : failure.message
  })

  function handleSubmit(event) {
    event.preventDefault()
    const data = {
      nome: values.nome.trim(),
      login: values.login.trim().toLowerCase(),
      email: values.email.trim(),
      perfil: values.perfil,
    }
    if (showErrors(validate(data, isNew))) return
    const { login, perfil, ...common } = data
    submit({ ...common, ...(isNew ? { login } : {}), ...(canChangeRole ? { perfil } : {}) })
  }

  const text = (name) => ({
    id: FIELD_IDS[name],
    value: values[name],
    error: errors[name],
    onChange: (event) => setField(name, event.target.value),
  })

  return (
    <Dialog title={isNew ? 'Novo usuário' : `Editar ${user.nome}`} busy={busy} onClose={onClose}>
      <form className="dialog__body-form" onSubmit={handleSubmit} noValidate>
        <TextField
          {...text('nome')}
          label="Nome"
          required
          autoComplete="off"
          maxLength={USER_NAME_MAX_LENGTH}
          data-autofocus
        />
        <TextField
          {...text('login')}
          label="Login"
          required={isNew}
          disabled={!isNew}
          help={
            isNew
              ? 'É o nome usado para entrar, por exemplo: maria.silva. Não pode ser mudado depois.'
              : 'O login não pode ser mudado.'
          }
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck="false"
          maxLength={USER_LOGIN_MAX_LENGTH}
        />
        <TextField
          {...text('email')}
          label="E-mail"
          required
          type="email"
          autoComplete="off"
          help="Recebe o link de “Esqueci minha senha”."
          maxLength={USER_EMAIL_MAX_LENGTH}
        />
        <SelectField
          {...text('perfil')}
          label="Perfil"
          required={canChangeRole}
          disabled={!canChangeRole}
          help={
            !canChangeRole
              ? user.principal
                ? 'O administrador principal continua sempre com este perfil.'
                : 'Você não pode mudar o seu próprio perfil.'
              : (ROLE_DESCRIPTIONS[values.perfil] ?? 'Define o que a pessoa pode fazer no sistema.')
          }
          options={isNew ? [{ value: '', label: 'Escolha…' }, ...ROLE_OPTIONS] : ROLE_OPTIONS}
        />

        <FormError message={error} />
        <div className="dialog__actions">
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={busy}>
            {isNew ? 'Cadastrar' : 'Salvar'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
