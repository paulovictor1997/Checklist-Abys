export const ROLES = {
  ADMIN: 'ADMIN',
  TECHNICIAN: 'TECNICO',
  VIEWER: 'CONSULTA',
}

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Administrador',
  [ROLES.TECHNICIAN]: 'Técnico',
  [ROLES.VIEWER]: 'Consulta',
}

export const CAN_EDIT_TASKS = [ROLES.ADMIN, ROLES.TECHNICIAN]
export const ADMIN_ONLY = [ROLES.ADMIN]
