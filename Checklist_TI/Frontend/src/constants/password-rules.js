// Rules of the definitive password, the same ones the backend applies
// (Backend/src/utils/senhas.js, validarNovaSenha). Checking them here only saves
// a round trip: the backend checks again on every call.
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

export const NEW_PASSWORD_HELP = `Mínimo de ${PASSWORD_MIN_LENGTH} caracteres, diferente do seu usuário.`

// Returns { newPassword?, confirmation? } with the message of each field that has a problem.
// `login` is optional: the recovery link page doesn't know who the user is.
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
