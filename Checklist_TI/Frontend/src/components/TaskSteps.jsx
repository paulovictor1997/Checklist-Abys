import { useState } from 'react'
import { FiAlertCircle, FiCheck, FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi'
import { TASK_LIMITS } from '../constants/tasks'
import { Button } from './Button'
import { Spinner } from './Spinner'
import '../styles/task-steps.css'

// Most steps a task can have (backend, MAXIMO_ETAPAS).
const MAX_STEPS = 100

function StepRow({ step, canEdit, disabled, pending, onToggle, onRename, onRemove }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(step.texto)
  const [error, setError] = useState('')
  const inputId = `step-${step.id}`

  function startEditing() {
    setText(step.texto)
    setError('')
    setEditing(true)
  }

  async function save(event) {
    event.preventDefault()
    const value = text.trim()
    if (!value) return setError('Informe o texto da etapa.')
    if (value === step.texto) return setEditing(false)
    const ok = await onRename(step, value)
    if (ok) setEditing(false)
  }

  if (editing) {
    return (
      <li className="task-steps__item task-steps__item--editing">
        <form className="task-steps__edit" onSubmit={save} noValidate>
          <input
            id={inputId}
            className="form-field__input"
            aria-label="Texto da etapa"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            maxLength={TASK_LIMITS.step}
            // The user just asked to edit this line: the cursor goes there.
            autoFocus
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setError('')
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                setEditing(false)
              }
            }}
          />
          <div className="task-steps__edit-actions">
            <Button variant="secondary" onClick={() => setEditing(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending} disabled={disabled && !pending}>
              Salvar
            </Button>
          </div>
          {error && (
            <p id={`${inputId}-error`} className="form-field__error">
              <FiAlertCircle aria-hidden="true" />
              {error}
            </p>
          )}
        </form>
      </li>
    )
  }

  return (
    <li className={step.concluida ? 'task-steps__item task-steps__item--done' : 'task-steps__item'}>
      {canEdit ? (
        <label className="task-steps__check" htmlFor={inputId}>
          {pending ? (
            <span className="task-steps__spinner">
              <Spinner />
            </span>
          ) : (
            <input
              id={inputId}
              type="checkbox"
              className="checkbox-field__input"
              checked={step.concluida}
              disabled={disabled}
              onChange={() => onToggle(step)}
            />
          )}
          <span className="task-steps__text">{step.texto}</span>
        </label>
      ) : (
        <p className="task-steps__check">
          <span className="task-steps__icon" aria-hidden="true">
            {step.concluida ? <FiCheck /> : null}
          </span>
          <span className="task-steps__text">
            {step.texto}
            <span className="visually-hidden">{step.concluida ? ' (concluída)' : ' (não concluída)'}</span>
          </span>
        </p>
      )}
      {canEdit && (
        <div className="task-steps__tools">
          <button
            type="button"
            className="task-steps__tool"
            aria-label={`Editar a etapa "${step.texto}"`}
            disabled={disabled}
            onClick={startEditing}
          >
            <FiEdit2 aria-hidden="true" />
          </button>
          <button
            type="button"
            className="task-steps__tool task-steps__tool--remove"
            aria-label={`Remover a etapa "${step.texto}"`}
            disabled={disabled}
            onClick={() => onRemove(step)}
          >
            <FiTrash2 aria-hidden="true" />
          </button>
        </div>
      )}
    </li>
  )
}

// Steps of the task with the progress. Editors check them off, rename, remove and add.
// pendingId: the step being saved ('new' while adding one).
// onToggle / onRename / onAdd return true when the change was saved.
export function TaskSteps({ steps, progress, canEdit, disabled, pendingId, onToggle, onRename, onRemove, onAdd }) {
  const [newText, setNewText] = useState('')
  const [addError, setAddError] = useState('')
  const full = steps.length >= MAX_STEPS
  const percent = progress.total ? Math.round((progress.concluidas / progress.total) * 100) : 0

  async function add(event) {
    event.preventDefault()
    const value = newText.trim()
    if (!value) return setAddError('Escreva a etapa antes de adicionar.')
    const ok = await onAdd(value)
    // The field stays focused, to type the next step right away.
    if (ok) setNewText('')
  }

  return (
    <section className="task-section" aria-labelledby="task-steps-title">
      <div className="task-section__header">
        <h2 id="task-steps-title" className="task-section__title">
          Etapas
        </h2>
        {progress.total > 0 && (
          <p className="task-steps__summary">
            {progress.concluidas} de {progress.total} {progress.total === 1 ? 'etapa' : 'etapas'}
          </p>
        )}
      </div>

      {progress.total > 0 && (
        <div
          className={percent === 100 ? 'task-steps__bar task-steps__bar--complete' : 'task-steps__bar'}
          role="progressbar"
          aria-label="Progresso das etapas"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
      )}

      {steps.length === 0 ? (
        <p className="task-section__empty">Esta tarefa não tem etapas.</p>
      ) : (
        <ul className="task-steps__list">
          {steps.map((step) => (
            <StepRow
              key={step.id}
              step={step}
              canEdit={canEdit}
              disabled={disabled}
              pending={pendingId === step.id}
              onToggle={onToggle}
              onRename={onRename}
              onRemove={onRemove}
            />
          ))}
        </ul>
      )}

      {canEdit && (
        <form className="task-steps__add" onSubmit={add} noValidate>
          <label htmlFor="new-step" className="visually-hidden">
            Nova etapa
          </label>
          <input
            id="new-step"
            className="form-field__input"
            placeholder={full ? `Limite de ${MAX_STEPS} etapas.` : 'Nova etapa'}
            autoComplete="off"
            maxLength={TASK_LIMITS.step}
            disabled={full}
            aria-invalid={addError ? true : undefined}
            aria-describedby={addError ? 'new-step-error' : undefined}
            value={newText}
            onChange={(event) => {
              setNewText(event.target.value)
              setAddError('')
            }}
          />
          <Button type="submit" variant="secondary" loading={pendingId === 'new'} disabled={full || (disabled && pendingId !== 'new')}>
            {pendingId !== 'new' && <FiPlus aria-hidden="true" />}
            Adicionar
          </Button>
          {addError && (
            <p id="new-step-error" className="form-field__error task-steps__add-error">
              <FiAlertCircle aria-hidden="true" />
              {addError}
            </p>
          )}
        </form>
      )}
    </section>
  )
}
