import { NEW_PASSWORD_HELP } from '../constants/password-rules'
import { PasswordField } from './PasswordField'

// "Nova senha" + "Confirme a nova senha", used by the three password forms
// (criar senha, redefinir pelo e-mail and alterar minha senha).
// `values` and `errors` have the keys newPassword and confirmation.
export function NewPasswordFields({ values, errors, onChange, disabled, autoFocus = false }) {
  return (
    <>
      <PasswordField
        id="new-password"
        label="Nova senha"
        required
        autoFocus={autoFocus}
        autoComplete="new-password"
        help={NEW_PASSWORD_HELP}
        error={errors.newPassword}
        disabled={disabled}
        value={values.newPassword}
        onChange={(event) => onChange('newPassword', event.target.value)}
      />
      <PasswordField
        id="confirm-password"
        label="Confirme a nova senha"
        required
        autoComplete="new-password"
        error={errors.confirmation}
        disabled={disabled}
        value={values.confirmation}
        onChange={(event) => onChange('confirmation', event.target.value)}
      />
    </>
  )
}
