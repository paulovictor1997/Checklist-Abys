import { useState } from 'react'
import { useDialogSubmit } from '../hooks/useDialogSubmit'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { FormError } from './FormError'
import { TextField } from './TextField'

// Permanent deletion (Administrador only). The user types the task
// number, as the backend asks, so nothing is deleted by a stray click.
// `onConfirm` returns an error message, or null when it worked.
export function DeleteDialog({ task, photoCount, onConfirm, onClose }) {
  const [typed, setTyped] = useState('')
  const { busy, error, submit } = useDialogSubmit(onConfirm)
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
