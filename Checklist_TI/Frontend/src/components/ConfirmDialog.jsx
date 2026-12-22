import { useDialogSubmit } from '../hooks/useDialogSubmit'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { FormError } from './FormError'

// Simple "are you sure?" (e.g. removing a step, deactivating a user).
export function ConfirmDialog({ title, message, confirmLabel, danger = false, onConfirm, onClose }) {
  const { busy, error, submit } = useDialogSubmit(onConfirm)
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
