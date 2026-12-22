import { ROLES } from '../constants/roles'
import { SITUATION } from '../constants/users'

// The situation that matters most to the Administrador, when more than one applies.
// The backend also makes a temporary password expire on its first (and only) login.
export function getSituation(user) {
  if (!user.ativo) return SITUATION.INACTIVE
  if (user.bloqueado) return SITUATION.BLOCKED
  if (user.senhaTemporaria) {
    const valid = user.senhaExpiraEm && new Date(user.senhaExpiraEm) > new Date()
    return valid ? SITUATION.TEMPORARY : SITUATION.EXPIRED
  }
  return SITUATION.ACTIVE
}

// What the logged-in Administrador (`actor`) may do with `user`. Same rules as the
// backend, which checks them again: here they only decide which buttons to show.
export function getUserPermissions(actor, user) {
  const isSelf = actor.id === user.id
  // Only the main Administrador changes another Administrador.
  const canManage = isSelf || user.perfil !== ROLES.ADMIN || actor.principal
  return {
    canEdit: canManage,
    canChangeRole: canManage && !isSelf && !user.principal,
    canResetPassword: canManage && !isSelf && user.ativo,
    canUnblock: canManage && user.ativo && user.bloqueado,
    canDeactivate: canManage && !isSelf && !user.principal && user.ativo,
    canReactivate: canManage && !user.ativo,
  }
}

// Lower case and without accents, so "joao" finds "João".
function normalize(text) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

// Every word typed has to appear in the name, login or email.
export function matchesSearch(user, search) {
  const target = normalize(`${user.nome} ${user.login} ${user.email}`)
  return normalize(search)
    .split(/\s+/)
    .every((word) => target.includes(word))
}
