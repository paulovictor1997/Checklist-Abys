import { ROLES, ROLE_LABELS } from './roles'

// Situation of a user, worked out from the backend fields (see utils/users.js).
export const SITUATION = {
  ACTIVE: 'active',
  BLOCKED: 'blocked',
  TEMPORARY: 'temporary',
  EXPIRED: 'expired',
  INACTIVE: 'inactive',
}

export const SITUATION_LABELS = {
  [SITUATION.ACTIVE]: 'Ativo',
  [SITUATION.BLOCKED]: 'Bloqueado',
  [SITUATION.TEMPORARY]: 'Senha temporária',
  [SITUATION.EXPIRED]: 'Senha temporária vencida',
  [SITUATION.INACTIVE]: 'Desativado',
}

// Options of the "Situação" filter: each one covers one or more situations.
export const SITUATION_FILTERS = [
  { value: '', label: 'Todas', situations: null },
  { value: 'ativos', label: 'Ativos', situations: [SITUATION.ACTIVE] },
  { value: 'bloqueados', label: 'Bloqueados', situations: [SITUATION.BLOCKED] },
  {
    value: 'senha-temporaria',
    label: 'Com senha temporária',
    situations: [SITUATION.TEMPORARY, SITUATION.EXPIRED],
  },
  { value: 'desativados', label: 'Desativados', situations: [SITUATION.INACTIVE] },
]

export const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }))

export const ROLE_DESCRIPTIONS = {
  [ROLES.ADMIN]: 'Faz tudo no sistema, inclusive cuidar dos usuários e ver o registro de ações.',
  [ROLES.TECHNICIAN]: 'Cria, edita e atualiza tarefas.',
  [ROLES.VIEWER]: 'Só consulta as tarefas, sem alterar nada.',
}

// Same limits and patterns as the backend (Backend/src/routes/usuarios.js).
export const USER_NAME_MAX_LENGTH = 100
export const USER_LOGIN_MAX_LENGTH = 30
export const USER_EMAIL_MAX_LENGTH = 254
export const USER_LOGIN_PATTERN = /^[a-z0-9._-]{3,30}$/
export const USER_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
