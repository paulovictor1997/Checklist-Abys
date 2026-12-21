// Task values exactly as the backend sends them, with the labels the user sees.

export const STATUS = {
  TODO: 'A_FAZER',
  IN_PROGRESS: 'EM_ANDAMENTO',
  DONE: 'CONCLUIDA',
  DISCARDED: 'DESCARTADA',
}

export const STATUS_LABELS = {
  [STATUS.TODO]: 'A fazer',
  [STATUS.IN_PROGRESS]: 'Em andamento',
  [STATUS.DONE]: 'Concluída',
  [STATUS.DISCARDED]: 'Descartada',
}

// Tabs of the task list, in the order of the documentation. `slug` is what goes
// in the address (?aba=em-andamento), so a filtered list can be shared or reopened.
export const STATUS_TABS = [
  { status: STATUS.TODO, slug: 'a-fazer', label: 'A fazer', empty: 'Nenhuma tarefa a fazer.' },
  { status: STATUS.IN_PROGRESS, slug: 'em-andamento', label: 'Em andamento', empty: 'Nenhuma tarefa em andamento.' },
  { status: STATUS.DONE, slug: 'concluidas', label: 'Concluídas', empty: 'Nenhuma tarefa concluída.' },
  { status: STATUS.DISCARDED, slug: 'descartadas', label: 'Descartadas', empty: 'Nenhuma tarefa descartada.' },
]

// Open tasks are the ones that can be late (documentation, "Tarefa atrasada").
export const OPEN_STATUSES = [STATUS.TODO, STATUS.IN_PROGRESS]

export const PRIORITY = { HIGH: 'ALTA', MEDIUM: 'MEDIA', LOW: 'BAIXA' }

export const PRIORITY_LABELS = {
  [PRIORITY.HIGH]: 'Alta',
  [PRIORITY.MEDIUM]: 'Média',
  [PRIORITY.LOW]: 'Baixa',
}

// Sorting options of the list. `slug` goes in the address, `sort` and `direction`
// go to the API (ordenar/direcao). The backend orders priority Alta → Baixa on "asc".
export const SORT_OPTIONS = [
  { slug: 'prazo', label: 'Prazo mais próximo', sort: 'prazo', direction: 'asc' },
  { slug: 'prazo-distante', label: 'Prazo mais distante', sort: 'prazo', direction: 'desc' },
  { slug: 'prioridade', label: 'Prioridade mais alta', sort: 'prioridade', direction: 'asc' },
  { slug: 'atividade', label: 'Atividade mais recente', sort: 'atualizadoEm', direction: 'desc' },
  { slug: 'recentes', label: 'Criadas por último', sort: 'criadoEm', direction: 'desc' },
]

// Open tabs start with the nearest deadline; finished ones with the latest activity.
export function defaultSortFor(status) {
  return OPEN_STATUSES.includes(status) ? 'prazo' : 'atividade'
}

export const TASKS_PER_PAGE = 20

// Same limits as the backend (services/tarefas.js, LIMITES).
export const TASK_LIMITS = {
  title: 150,
  description: 5000,
  store: 100,
  step: 300,
  stepsOnCreate: 50,
  team: 30,
}

// Photos of an update (backend, LIMITES_FOTOS and TIPOS_ACEITOS).
export const PHOTO_LIMITS = {
  perUpdate: 10,
  maxMegabytes: 10,
  types: ['image/jpeg', 'image/png', 'image/webp'],
}

// Most characters of an update text and of a discard reason (backend, LIMITES).
export const NOTE_MAX_LENGTH = 5000
export const DISCARD_REASON_MAX_LENGTH = 1000
