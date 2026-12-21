import { useState } from 'react'
import { DISCARD_REASON_MAX_LENGTH, STATUS, STATUS_LABELS } from '../constants/tasks'
import { useResponsibles } from '../hooks/useResponsibles'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { FieldsetField } from './FieldsetField'
import { SelectField } from './SelectField'
import { TextAreaField } from './TextAreaField'
import { TextField } from './TextField'

// Windows of the task page. Each `onConfirm` returns an error message, or null when
// it worked (then the page closes the window). While waiting, the window can't be closed.

function useSubmit(onConfirm) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(...args) {
    setBusy(true)
    setError('')
    const failure = await onConfirm(...args)
    // On success the window goes away, so only a failure updates it.
    if (failure) {
      setError(failure)
      setBusy(false)
    }
  }
  return { busy, error, setError, submit }
}

function FormError({ message }) {
  if (!message) return null
  return (
    <p className="form-error" role="alert">
      {message}
    </p>
  )
}

// Simple "are you sure?" (e.g. removing a step).
export function ConfirmDialog({ title, message, confirmLabel, danger = false, onConfirm, onClose }) {
  const { busy, error, submit } = useSubmit(onConfirm)
  return (
    <Dialog title={title} busy={busy} onClose={onClose}>
      <p className="dialog__text">{message}</p>
      <FormError message={error} />
      <div className="dialog__actions">
        <Button variant="secondary" disabled={busy} onClick={onClose}>
          Cancelar
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} loading={busy} onClick={() => submit()}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  )
}

// Discarding needs a reason (documentation, "Descarte").
export function DiscardDialog({ task, onConfirm, onClose }) {
  const [reason, setReason] = useState('')
  const [fieldError, setFieldError] = useState('')
  const { busy, error, submit } = useSubmit(onConfirm)

  function handleSubmit(event) {
    event.preventDefault()
    if (!reason.trim()) {
      setFieldError('Informe o motivo do descarte.')
      document.getElementById('discard-reason')?.focus()
      return
    }
    submit(reason.trim())
  }

  return (
    <Dialog title={`Descartar a tarefa #${task.numero}`} busy={busy} onClose={onClose}>
      <form className="dialog__body-form" onSubmit={handleSubmit} noValidate>
        <p className="dialog__text">
          A tarefa vai para <strong>Descartadas</strong> e não pode ser alterada até ser reaberta. O
          histórico continua guardado.
        </p>
        <TextAreaField
          id="discard-reason"
          label="Motivo"
          required
          rows={3}
          maxLength={DISCARD_REASON_MAX_LENGTH}
          // The window opens to write the reason: the cursor starts there.
          data-autofocus
          help="Fica registrado no histórico da tarefa."
          error={fieldError}
          value={reason}
          onChange={(event) => {
            setReason(event.target.value)
            setFieldError('')
          }}
        />
        <FormError message={error} />
        <div className="dialog__actions">
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="danger" loading={busy}>
            Descartar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

// Reopening: back to A fazer (default), Em andamento or Concluída. If the responsible
// can't take open tasks anymore (deactivated or now Consulta), another one is chosen here.
export function ReopenDialog({ task, onConfirm, onClose }) {
  const [status, setStatus] = useState(STATUS.TODO)
  const [responsibleId, setResponsibleId] = useState('')
  const [fieldError, setFieldError] = useState('')
  const { people, error: peopleError } = useResponsibles()
  const { busy, error, submit } = useSubmit(onConfirm)

  const needsResponsible =
    status !== STATUS.DONE && people !== null && !people.some((p) => p.id === task.responsavel.id)

  function handleSubmit(event) {
    event.preventDefault()
    if (needsResponsible && !responsibleId) {
      setFieldError('Escolha o novo responsável.')
      document.getElementById('reopen-responsible')?.focus()
      return
    }
    submit({ status, responsibleId: needsResponsible ? responsibleId : undefined })
  }

  return (
    <Dialog title={`Reabrir a tarefa #${task.numero}`} busy={busy} onClose={onClose}>
      <form className="dialog__body-form" onSubmit={handleSubmit} noValidate>
        <FieldsetField id="reopen-status" label="Voltar para" required>
          <div className="choice-group">
            {[STATUS.TODO, STATUS.IN_PROGRESS, STATUS.DONE].map((value) => (
              <label key={value} className="choice-group__option" htmlFor={`reopen-status-${value}`}>
                <input
                  id={`reopen-status-${value}`}
                  type="radio"
                  name="reopen-status"
                  className="choice-group__input"
                  value={value}
                  checked={status === value}
                  onChange={() => setStatus(value)}
                />
                <span className="choice-group__label">{STATUS_LABELS[value]}</span>
              </label>
            ))}
          </div>
        </FieldsetField>

        {needsResponsible && (
          <SelectField
            id="reopen-responsible"
            label="Novo responsável"
            required
            help={`${task.responsavel.nome} não pode mais ser responsável por tarefas em aberto.`}
            error={fieldError}
            options={[{ value: '', label: 'Escolha…' }, ...people.map((p) => ({ value: p.id, label: p.nome }))]}
            value={responsibleId}
            onChange={(event) => {
              setResponsibleId(event.target.value)
              setFieldError('')
            }}
          />
        )}

        <FormError message={error || peopleError} />
        <div className="dialog__actions">
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={busy} disabled={people === null && !peopleError}>
            Reabrir
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

// Permanent deletion (Administrador, discarded task only). The user types the task
// number, as the backend asks, so nothing is deleted by a stray click.
export function DeleteDialog({ task, photoCount, onConfirm, onClose }) {
  const [typed, setTyped] = useState('')
  const { busy, error, submit } = useSubmit(onConfirm)
  const matches = typed.trim().replace(/^#/, '') === String(task.numero)

  function handleSubmit(event) {
    event.preventDefault()
    if (matches) submit()
  }

  const photos = photoCount === 1 ? '1 foto' : `${photoCount} fotos`
  return (
    <Dialog title={`Excluir a tarefa #${task.numero}`} busy={busy} onClose={onClose}>
      <form className="dialog__body-form" onSubmit={handleSubmit} noValidate>
        <p className="dialog__text">
          A tarefa <strong>“{task.titulo}”</strong> será apagada de vez, com o histórico
          {photoCount > 0 ? ` e ${photos}` : ''}. <strong>Não dá para desfazer.</strong> O registro de ações
          guarda quem excluiu e quando.
        </p>
        <TextField
          id="delete-confirmation"
          label={`Para confirmar, digite o número da tarefa (${task.numero})`}
          inputMode="numeric"
          autoComplete="off"
          data-autofocus
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
        <FormError message={error} />
        <div className="dialog__actions">
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="danger" loading={busy} disabled={!matches}>
            Excluir definitivamente
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
