import { FiChevronsDown, FiChevronsUp, FiMinus } from 'react-icons/fi'
import { PRIORITY, PRIORITY_LABELS, TASK_LIMITS } from '../constants/tasks'
import { isValidDay, todayInBrasilia } from '../utils/dates'
import { TASK_FIELD_IDS } from '../utils/task-form'
import { CheckboxField } from './CheckboxField'
import { FieldsetField } from './FieldsetField'
import { SelectField } from './SelectField'
import { TextAreaField } from './TextAreaField'
import { TextField } from './TextField'
import '../styles/task-form.css'

const PRIORITY_ICONS = {
  [PRIORITY.HIGH]: FiChevronsUp,
  [PRIORITY.MEDIUM]: FiMinus,
  [PRIORITY.LOW]: FiChevronsDown,
}

const withInactive = (person) => (person.ativo === false ? `${person.nome} (inativo)` : person.nome)

// The "Identificação" and "Planejamento" sections of the task form, used by
// "Nova tarefa" and by "Editar detalhes" on the task page.
//
// people: who can be chosen (null while loading). keepPeople: people the task already
// has who may be out of that list now (deactivated): they stay visible, so editing
// other fields doesn't drop them by accident.
export function TaskFormSections({ values, errors, setField, people, peopleError, keepPeople = [] }) {
  const available = people ?? []
  const extra = keepPeople.filter((p) => !available.some((a) => a.id === p.id))
  const everyone = [...available, ...extra]

  function changeResponsible(id) {
    setField('responsibleId', id)
    // The responsible is never repeated in the team.
    if (values.team.includes(id)) setField('team', values.team.filter((p) => p !== id))
  }

  function toggleTeam(id, checked) {
    setField('team', checked ? [...values.team, id] : values.team.filter((p) => p !== id))
  }

  const responsibleOptions = people
    ? [
        { value: '', label: 'Escolha…' },
        ...available.map((p) => ({ value: p.id, label: p.nome })),
        // Someone deactivated stays as the current choice, but can't be picked again.
        ...extra.filter((p) => p.id === values.responsibleId).map((p) => ({ value: p.id, label: withInactive(p) })),
      ]
    : [{ value: values.responsibleId, label: peopleError ? 'Lista indisponível' : 'Carregando…' }]

  // Team: everyone except the responsible; someone out of the list only while still checked.
  const teamCandidates = everyone.filter(
    (p) => p.id !== values.responsibleId && (available.includes(p) || values.team.includes(p.id)),
  )
  const teamFull = values.team.length >= TASK_LIMITS.team

  const deadlineHelp =
    values.deadline && isValidDay(values.deadline) && values.deadline < todayInBrasilia()
      ? 'Esse prazo já passou: a tarefa vai aparecer como atrasada.'
      : undefined

  return (
    <>
      <div className="form-card__section">
        <h2 className="form-card__section-title">Identificação</h2>
        <TextField
          id={TASK_FIELD_IDS.title}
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
          id={TASK_FIELD_IDS.description}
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
          id={TASK_FIELD_IDS.store}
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
          id={TASK_FIELD_IDS.responsibleId}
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
          id={TASK_FIELD_IDS.team}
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
            <div className="task-form__team">
              {teamCandidates.map((person) => {
                const checked = values.team.includes(person.id)
                return (
                  <CheckboxField
                    key={person.id}
                    id={`task-team-${person.id}`}
                    label={withInactive(person)}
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
          id={TASK_FIELD_IDS.deadline}
          label="Prazo"
          type="date"
          required
          help={deadlineHelp}
          error={errors.deadline}
          value={values.deadline}
          onChange={(event) => setField('deadline', event.target.value)}
        />
      </div>
    </>
  )
}
