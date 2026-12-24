import { ROLES } from '../constants/roles'
import { SITUATION } from '../constants/users'

export function getSituation(user) {
  if (!user.ativo) return SITUATION.INACTIVE
  if (user.bloqueado) return SITUATION.BLOCKED
  if (user.senhaTemporaria) {
    const valid = user.senhaExpiraEm && new Date(user.senhaExpiraEm) > new Date()
    return valid ? SITUATION.TEMPORARY : SITUATION.EXPIRED
  }
  return SITUATION.ACTIVE
}

export function getUserPermissions(actor, user) {
  const isSelf = actor.id === user.id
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

function normalize(text) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

export function matchesSearch(user, search) {
  const target = normalize(`${user.nome} ${user.login} ${user.email}`)
  return normalize(search)
    .split(/\s+/)
    .every((word) => target.includes(word))
}
