import { useRef, useState } from 'react'
import { useFormFields } from '../hooks/useFormFields'
import { useLeaveWarning } from '../hooks/useLeaveWarning'
import { useResponsibles } from '../hooks/useResponsibles'
import { TASK_FIELD_IDS, fieldOfMessage, taskFieldsPayload, validateTaskFields } from '../utils/task-form'
import { Button } from './Button'
import { TaskFormSections } from './TaskFormSections'
import '../styles/form-card.css'
import '../styles/task-form.css'

function valuesOf(task) {
  return {
    title: task.titulo,
    description: task.descricao,
    store: task.loja ?? '',
    responsibleId: task.responsavel.id,
    team: task.equipe.map((p) => p.id),
    priority: task.prioridade,
    deadline: task.prazo,
  }
}

const sameTeam = (a, b) => a.length === b.length && a.every((id) => b.includes(id))

// "Editar detalhes" on the task page: the same sections as "Nova tarefa", filled in.
// onSave(payload) returns the request error, or null when it was saved.
// onCancel(message?) leaves the form (with a message when there was nothing to save).
export function TaskEditForm({ task, onSave, onCancel }) {
  const { values, errors, setField, showErrors } = useFormFields(valuesOf(task), TASK_FIELD_IDS)
  const { people, error: peopleError, reload: reloadPeople } = useResponsibles()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const messageRef = useRef(null)

  const original = valuesOf(task)
  const changed = Object.keys(original).some((key) =>
    key === 'team' ? !sameTeam(original.team, values.team) : original[key] !== values[key],
  )
  useLeaveWarning(changed && !saving)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (showErrors(validateTaskFields(values))) return
    if (!changed) {
      onCancel('Nada foi alterado.')
      return
    }

    setSaving(true)
    const failure = await onSave(taskFieldsPayload(values))
    if (!failure) return
    setSaving(false)
    const field = failure.status === 400 ? fieldOfMessage(failure.message) : null
    if (field) {
      showErrors({ [field]: failure.message })
    } else {
      setError(failure.message)
      requestAnimationFrame(() => messageRef.current?.focus())
    }
  }

  return (
    <form className="form-card task-edit-form" onSubmit={handleSubmit} noValidate aria-label="Editar detalhes">
      {(error || peopleError) && (
        <div className="form-card__messages">
          {error && (
            <p ref={messageRef} tabIndex={-1} className="form-error" role="alert">
              {error}
            </p>
          )}
          {peopleError && (
            <div className="form-error task-form__people-error" role="alert">
              <p>{peopleError}</p>
              <Button variant="secondary" onClick={reloadPeople}>
                Tentar novamente
              </Button>
            </div>
          )}
        </div>
      )}

      <TaskFormSections
        values={values}
        errors={errors}
        setField={setField}
        people={people}
        peopleError={peopleError}
        keepPeople={[task.responsavel, ...task.equipe]}
      />

      <div className="form-card__actions">
        <Button variant="secondary" disabled={saving} onClick={() => onCancel()}>
          Cancelar
        </Button>
        <Button type="submit" loading={saving} disabled={!people}>
          {saving ? 'Salvando…' : 'Salvar alterações'}
        </Button>
      </div>
    </form>
  )
}
