export const LOG_CATEGORY = {
  ACCESS: 'ACESSO',
  TASKS: 'TAREFAS',
  USERS: 'USUARIOS',
}

export const LOG_CATEGORY_LABELS = {
  [LOG_CATEGORY.ACCESS]: 'Acesso e senhas',
  [LOG_CATEGORY.TASKS]: 'Tarefas',
  [LOG_CATEGORY.USERS]: 'Usuários',
}

export const TASK_DELETED = 'TAREFA_EXCLUIDA'

export const CRITICAL_ACTIONS = [TASK_DELETED, 'USUARIO_BLOQUEADO']

export const LOG_TARGET_TASK = 'Tarefa'

export const LOG_ENTRIES_PER_PAGE = 50

export const LOG_SEARCH_MAX_LENGTH = 100
