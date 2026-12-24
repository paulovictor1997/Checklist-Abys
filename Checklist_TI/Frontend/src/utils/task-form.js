import { PRIORITY } from '../constants/tasks'
import { isValidDay } from './dates'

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

export function fieldOfMessage(message) {
  if (message.startsWith('O responsável')) return 'responsibleId'
  if (message.startsWith('Na equipe') || message.startsWith('A equipe')) return 'team'
  if (message.includes('prazo')) return 'deadline'
  return null
}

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
