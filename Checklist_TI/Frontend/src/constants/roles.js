// Profile values exactly as the backend sends them in usuario.perfil.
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

// Who may open each restricted area (the backend checks the same rules).
export const CAN_EDIT_TASKS = [ROLES.ADMIN, ROLES.TECHNICIAN]
export const ADMIN_ONLY = [ROLES.ADMIN]
