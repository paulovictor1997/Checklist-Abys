// Rules shared by the "Nova tarefa" form and the "Editar detalhes" form.
import { PRIORITY } from '../constants/tasks'
import { isValidDay } from './dates'

// Field ids in screen order (the first one with an error gets the cursor).
export const TASK_FIELD_IDS = {
  title: 'task-title',
  description: 'task-description',
  store: 'task-store',
  responsibleId: 'task-responsible',
  team: 'task-team',
  priority: `task-priority-${PRIORITY.HIGH}`,
  deadline: 'task-deadline',
}

export function validateTaskFields(values) {
  const errors = {}
  if (!values.title.trim()) errors.title = 'Informe o título.'
  if (!values.description.trim()) errors.description = 'Informe a descrição.'
  if (!values.responsibleId) errors.responsibleId = 'Escolha o responsável.'
  if (!values.priority) errors.priority = 'Escolha a prioridade.'
  if (!values.deadline) errors.deadline = 'Informe o prazo.'
  else if (!isValidDay(values.deadline)) errors.deadline = 'Informe uma data válida.'
  return errors
}

// Backend messages that belong to one field go under it instead of the top of the form.
export function fieldOfMessage(message) {
  if (message.startsWith('O responsável')) return 'responsibleId'
  if (message.startsWith('Na equipe') || message.startsWith('A equipe')) return 'team'
  if (message.includes('prazo')) return 'deadline'
  return null
}

// Form values -> body of POST /api/tarefas and PATCH /api/tarefas/:numero.
export function taskFieldsPayload(values) {
  return {
    titulo: values.title.trim(),
    descricao: values.description.trim(),
    loja: values.store.trim() || null,
    responsavelId: values.responsibleId,
    equipeIds: values.team,
    prioridade: values.priority,
    prazo: values.deadline,
  }
}
