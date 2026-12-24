export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

export const NEW_PASSWORD_HELP = `Mínimo de ${PASSWORD_MIN_LENGTH} caracteres, diferente do seu usuário.`

export function validateNewPassword({ newPassword, confirmation, login }) {
  const errors = {}

  if (!newPassword) {
    errors.newPassword = 'Informe a nova senha.'
  } else if (newPassword.length < PASSWORD_MIN_LENGTH) {
    errors.newPassword = `A nova senha precisa ter no mínimo ${PASSWORD_MIN_LENGTH} caracteres.`
  } else if (newPassword.length > PASSWORD_MAX_LENGTH) {
    errors.newPassword = `A nova senha pode ter no máximo ${PASSWORD_MAX_LENGTH} caracteres.`
  } else if (login && newPassword.toLowerCase() === login.toLowerCase()) {
    errors.newPassword = 'A nova senha não pode ser igual ao seu usuário.'
  }

  if (!confirmation) {
    errors.confirmation = 'Digite a nova senha mais uma vez.'
  } else if (newPassword && confirmation !== newPassword) {
    errors.confirmation = 'A confirmação não é igual à nova senha.'
  }

  return errors
}
