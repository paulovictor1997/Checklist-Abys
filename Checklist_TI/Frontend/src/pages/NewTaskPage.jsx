import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { PageHeader } from '../components/PageHeader'
import { StepsEditor } from '../components/StepsEditor'
import { TaskFormSections } from '../components/TaskFormSections'
import { PRIORITY, TASK_LIMITS } from '../constants/tasks'
import { useAuth } from '../hooks/useAuth'
import { useFormFields } from '../hooks/useFormFields'
import { useLeaveWarning } from '../hooks/useLeaveWarning'
import { useResponsibles } from '../hooks/useResponsibles'
import { api } from '../services/api'
import { newStep } from '../utils/steps'
import { TASK_FIELD_IDS, fieldOfMessage, taskFieldsPayload, validateTaskFields } from '../utils/task-form'
import '../styles/form-card.css'
import '../styles/page.css'
import '../styles/task-form.css'

export function NewTaskPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { values, errors, setField, showErrors } = useFormFields(
    {
      title: '',
      description: '',
      store: '',
      responsibleId: user.id,
      team: [],
      priority: PRIORITY.MEDIUM,
      deadline: '',
    },
    TASK_FIELD_IDS,
  )
  const [steps, setSteps] = useState(() => [newStep()])
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const messageRef = useRef(null)
  const { people, error: peopleError, reload: reloadPeople } = useResponsibles()

  const isDirty =
    Boolean(values.title.trim() || values.description.trim() || values.store.trim() || values.deadline) ||
    values.team.length > 0 ||
    steps.some((s) => s.text.trim())
  useLeaveWarning(isDirty && !isSubmitting)

  function showFormError(message) {
    setError(message)
    requestAnimationFrame(() => messageRef.current?.focus())
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (showErrors(validateTaskFields(values))) return

    setIsSubmitting(true)
    try {
      const { tarefa } = await api.post('/tarefas', {
        ...taskFieldsPayload(values),
        etapas: steps.map((s) => s.text.trim()).filter(Boolean),
      })
      navigate(`/tarefas/${tarefa.numero}`, { replace: true, state: { notice: 'Tarefa criada.' } })
    } catch (requestError) {
      setIsSubmitting(false)
      const field = requestError.status === 400 ? fieldOfMessage(requestError.message) : null
      if (field) showErrors({ [field]: requestError.message })
      else showFormError(requestError.message)
    }
  }

  return (
    <section className="page page--narrow">
      <PageHeader title="Nova tarefa" description="Os campos com * são obrigatórios." />

      <form className="form-card" onSubmit={handleSubmit} noValidate>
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
        />

        <div className="form-card__section">
          <h2 className="form-card__section-title">Etapas</h2>
          <p className="form-card__section-description">
            Opcional. Os passos para concluir a tarefa: na página da tarefa, cada um pode ser marcado como feito. Também
            dá para incluir etapas depois.
          </p>
          <StepsEditor
            steps={steps}
            onChange={setSteps}
            maxSteps={TASK_LIMITS.stepsOnCreate}
            maxLength={TASK_LIMITS.step}
          />
        </div>

        <div className="form-card__actions">
          <Link to="/" className="button button--secondary">
            Cancelar
          </Link>
          <Button type="submit" loading={isSubmitting} disabled={!people}>
            {isSubmitting ? 'Salvando…' : 'Criar tarefa'}
          </Button>
        </div>
      </form>
    </section>
  )
}
