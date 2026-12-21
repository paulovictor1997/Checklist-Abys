import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiChevronsDown, FiChevronsUp, FiMinus } from 'react-icons/fi'
import { Button } from '../components/Button'
import { CheckboxField } from '../components/CheckboxField'
import { FieldsetField } from '../components/FieldsetField'
import { PageHeader } from '../components/PageHeader'
import { SelectField } from '../components/SelectField'
import { StepsEditor } from '../components/StepsEditor'
import { TextAreaField } from '../components/TextAreaField'
import { TextField } from '../components/TextField'
import { PRIORITY, PRIORITY_LABELS, TASK_LIMITS } from '../constants/tasks'
import { useAuth } from '../hooks/useAuth'
import { useFormFields } from '../hooks/useFormFields'
import { api } from '../services/api'
import { isValidDay, todayInBrasilia } from '../utils/dates'
import { newStep } from '../utils/steps'
import '../styles/form-card.css'
import '../styles/new-task-page.css'
import '../styles/page.css'

// Field ids in screen order (the first one with an error gets the cursor).
const FIELD_IDS = {
  title: 'task-title',
  description: 'task-description',
  store: 'task-store',
  responsibleId: 'task-responsible',
  team: 'task-team',
  priority: `task-priority-${PRIORITY.HIGH}`,
  deadline: 'task-deadline',
}

const PRIORITY_ICONS = {
  [PRIORITY.HIGH]: FiChevronsUp,
  [PRIORITY.MEDIUM]: FiMinus,
  [PRIORITY.LOW]: FiChevronsDown,
}

function validate(values) {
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
function fieldOfMessage(message) {
  if (message.startsWith('O responsável')) return 'responsibleId'
  if (message.startsWith('Na equipe') || message.startsWith('A equipe')) return 'team'
  if (message.includes('prazo')) return 'deadline'
  return null
}

// "Nova tarefa" (Administrador and Técnico): form in three sections, as in the
// documentation (Identificação, Planejamento, Etapas). Saving opens the task page.
export function NewTaskPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { values, errors, setField, showErrors } = useFormFields(
    {
      title: '',
      description: '',
      store: '',
      // The person creating the task is the most common responsible.
      responsibleId: user.id,
      team: [],
      // Same default as the backend; the user can change it.
      priority: PRIORITY.MEDIUM,
      deadline: '',
    },
    FIELD_IDS,
  )
  const [steps, setSteps] = useState(() => [newStep()])
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const messageRef = useRef(null)

  // ── People who can be responsible or join the team ─────────────────────────
  const [people, setPeople] = useState(null)
  const [peopleError, setPeopleError] = useState('')
  const [peopleReload, setPeopleReload] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/tarefas/responsaveis', { signal: controller.signal })
      .then((answer) => {
        setPeople(answer.responsaveis)
        setPeopleError('')
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setPeopleError(
          err.status === 0 ? err.message : `Não foi possível carregar a lista de pessoas. ${err.message}`,
        )
      })
    return () => controller.abort()
  }, [peopleReload])

  // ── Leaving with unsaved text: the browser asks before closing or reloading ──
  const isDirty =
    Boolean(values.title.trim() || values.description.trim() || values.store.trim() || values.deadline) ||
    values.team.length > 0 ||
    steps.some((s) => s.text.trim())
  useEffect(() => {
    if (!isDirty || isSubmitting) return undefined
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty, isSubmitting])

  function changeResponsible(id) {
    setField('responsibleId', id)
    // The responsible is never repeated in the team.
    if (values.team.includes(id)) setField('team', values.team.filter((p) => p !== id))
  }

  function toggleTeam(id, checked) {
    setField('team', checked ? [...values.team, id] : values.team.filter((p) => p !== id))
  }

  function showFormError(message) {
    setError(message)
    // Bring the message into view: the button that sent the form is at the bottom.
    requestAnimationFrame(() => messageRef.current?.focus())
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (showErrors(validate(values))) return

    setIsSubmitting(true)
    try {
      const { tarefa } = await api.post('/tarefas', {
        titulo: values.title.trim(),
        descricao: values.description.trim(),
        loja: values.store.trim() || null,
        responsavelId: values.responsibleId,
        equipeIds: values.team,
        prioridade: values.priority,
        prazo: values.deadline,
        etapas: steps.map((s) => s.text.trim()).filter(Boolean),
      })
      // Replace: "Voltar" on the task page goes to the list, not back to an empty form.
      navigate(`/tarefas/${tarefa.numero}`, { replace: true, state: { created: true } })
    } catch (requestError) {
      setIsSubmitting(false)
      const field = requestError.status === 400 ? fieldOfMessage(requestError.message) : null
      if (field) showErrors({ [field]: requestError.message })
      else showFormError(requestError.message)
    }
  }

  const today = todayInBrasilia()
  const deadlineHelp =
    values.deadline && isValidDay(values.deadline) && values.deadline < today
      ? 'Esse prazo já passou: a tarefa vai aparecer como atrasada.'
      : undefined

  const responsibleOptions = people
    ? [{ value: '', label: 'Escolha…' }, ...people.map((p) => ({ value: p.id, label: p.nome }))]
    : [{ value: values.responsibleId, label: peopleError ? 'Lista indisponível' : 'Carregando…' }]
  const teamCandidates = (people ?? []).filter((p) => p.id !== values.responsibleId)
  const teamFull = values.team.length >= TASK_LIMITS.team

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
              <div className="form-error new-task__people-error" role="alert">
                <p>{peopleError}</p>
                <Button variant="secondary" onClick={() => setPeopleReload((n) => n + 1)}>
                  Tentar novamente
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="form-card__section">
          <h2 className="form-card__section-title">Identificação</h2>
          <TextField
            id={FIELD_IDS.title}
            label="Título"
            required
            autoComplete="off"
            maxLength={TASK_LIMITS.title}
            help="Um resumo curto, que aparece na lista. Ex.: Trocar o switch da Loja 13."
            error={errors.title}
            value={values.title}
            onChange={(event) => setField('title', event.target.value)}
          />
          <TextAreaField
            id={FIELD_IDS.description}
            label="Descrição"
            required
            rows={5}
            maxLength={TASK_LIMITS.description}
            help="O que precisa ser feito e qualquer detalhe que ajude quem vai executar."
            error={errors.description}
            value={values.description}
            onChange={(event) => setField('description', event.target.value)}
          />
          <TextField
            id={FIELD_IDS.store}
            label="Loja"
            autoComplete="off"
            maxLength={TASK_LIMITS.store}
            help="Opcional. Ex.: Loja 13 ou CPD."
            value={values.store}
            onChange={(event) => setField('store', event.target.value)}
          />
        </div>

        <div className="form-card__section">
          <h2 className="form-card__section-title">Planejamento</h2>
          <SelectField
            id={FIELD_IDS.responsibleId}
            label="Responsável"
            required
            disabled={!people}
            options={responsibleOptions}
            help="Somente usuários ativos com perfil Administrador ou Técnico."
            error={errors.responsibleId}
            value={values.responsibleId}
            onChange={(event) => changeResponsible(event.target.value)}
          />

          <FieldsetField
            id={FIELD_IDS.team}
            label="Equipe"
            help={
              teamFull
                ? `Limite de ${TASK_LIMITS.team} pessoas na equipe.`
                : 'Opcional. Outras pessoas que também trabalham na tarefa.'
            }
            error={errors.team}
          >
            {!people ? (
              <p className="form-field__help">{peopleError ? 'Lista indisponível.' : 'Carregando…'}</p>
            ) : teamCandidates.length === 0 ? (
              <p className="form-field__help">Não há outras pessoas para a equipe.</p>
            ) : (
              <div className="new-task__team">
                {teamCandidates.map((person) => {
                  const checked = values.team.includes(person.id)
                  return (
                    <CheckboxField
                      key={person.id}
                      id={`task-team-${person.id}`}
                      label={person.nome}
                      checked={checked}
                      disabled={!checked && teamFull}
                      onChange={(event) => toggleTeam(person.id, event.target.checked)}
                    />
                  )
                })}
              </div>
            )}
          </FieldsetField>

          <FieldsetField id="task-priority" label="Prioridade" required error={errors.priority}>
            <div className="choice-group">
              {Object.entries(PRIORITY_LABELS).map(([value, label]) => {
                const Icon = PRIORITY_ICONS[value]
                return (
                  <label key={value} className="choice-group__option" htmlFor={`task-priority-${value}`}>
                    <input
                      id={`task-priority-${value}`}
                      type="radio"
                      name="priority"
                      className="choice-group__input"
                      value={value}
                      checked={values.priority === value}
                      onChange={() => setField('priority', value)}
                    />
                    <span className="choice-group__label">
                      <Icon aria-hidden="true" />
                      {label}
                    </span>
                  </label>
                )
              })}
            </div>
          </FieldsetField>

          <TextField
            id={FIELD_IDS.deadline}
            label="Prazo"
            type="date"
            required
            help={deadlineHelp}
            error={errors.deadline}
            value={values.deadline}
            onChange={(event) => setField('deadline', event.target.value)}
          />
        </div>

        <div className="form-card__section">
          <h2 className="form-card__section-title">Etapas</h2>
          <p className="form-card__section-description">
            Opcional. Os passos para concluir a tarefa: na página da tarefa, cada um pode ser
            marcado como feito. Também dá para incluir etapas depois.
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
