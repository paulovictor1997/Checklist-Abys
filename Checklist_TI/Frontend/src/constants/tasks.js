export const STATUS = {
  TODO: 'A_FAZER',
  IN_PROGRESS: 'EM_ANDAMENTO',
  DONE: 'CONCLUIDA',
}

export const STATUS_LABELS = {
  [STATUS.TODO]: 'A fazer',
  [STATUS.IN_PROGRESS]: 'Em andamento',
  [STATUS.DONE]: 'Concluída',
}

export const STATUS_TABS = [
  { status: STATUS.TODO, slug: 'a-fazer', label: 'A fazer', empty: 'Nenhuma tarefa a fazer.' },
  { status: STATUS.IN_PROGRESS, slug: 'em-andamento', label: 'Em andamento', empty: 'Nenhuma tarefa em andamento.' },
  { status: STATUS.DONE, slug: 'concluidas', label: 'Concluídas', empty: 'Nenhuma tarefa concluída.' },
]

export const OPEN_STATUSES = [STATUS.TODO, STATUS.IN_PROGRESS]

export const PRIORITY = { HIGH: 'ALTA', MEDIUM: 'MEDIA', LOW: 'BAIXA' }

export const PRIORITY_LABELS = {
  [PRIORITY.HIGH]: 'Alta',
  [PRIORITY.MEDIUM]: 'Média',
  [PRIORITY.LOW]: 'Baixa',
}

export const SORT_OPTIONS = [
  { slug: 'prazo', label: 'Prazo mais próximo', sort: 'prazo', direction: 'asc' },
  { slug: 'prazo-distante', label: 'Prazo mais distante', sort: 'prazo', direction: 'desc' },
  { slug: 'prioridade', label: 'Prioridade mais alta', sort: 'prioridade', direction: 'asc' },
  { slug: 'atividade', label: 'Atividade mais recente', sort: 'atualizadoEm', direction: 'desc' },
  { slug: 'recentes', label: 'Criadas por último', sort: 'criadoEm', direction: 'desc' },
]

export function defaultSortFor(status) {
  return OPEN_STATUSES.includes(status) ? 'prazo' : 'atividade'
}

export const TASKS_PER_PAGE = 20

export const TASK_LIMITS = {
  title: 150,
  description: 5000,
  store: 100,
  step: 300,
  stepsOnCreate: 50,
  team: 30,
}

export const PHOTO_LIMITS = {
  perUpdate: 10,
  maxMegabytes: 10,
  types: ['image/jpeg', 'image/png', 'image/webp'],
}

export const NOTE_MAX_LENGTH = 5000
