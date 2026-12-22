import { useRef, useState } from 'react'
import { FiCheck, FiCopy } from 'react-icons/fi'
import { useLeaveWarning } from '../hooks/useLeaveWarning'
import { copyText } from '../utils/clipboard'
import { formatDateTime } from '../utils/dates'
import { Button } from './Button'
import { Dialog } from './Dialog'
import '../styles/temporary-password.css'

// Shows a temporary password, the only time anyone sees it: the window closes only by
// its own button, and the browser asks before reloading the page.
export function TemporaryPasswordDialog({ user, password, onClose }) {
  const passwordRef = useRef(null)
  const [copyResult, setCopyResult] = useState('') // '' | copied | failed
  useLeaveWarning(true)

  async function handleCopy() {
    setCopyResult((await copyText(password, passwordRef.current)) ? 'copied' : 'failed')
  }

  return (
    <Dialog title="Senha temporária" dismissible={false} onClose={onClose}>
      <p className="dialog__text">
        Passe estes dados para <strong>{user.nome}</strong> por um canal seguro.
      </p>
      <dl className="temporary-password">
        <div>
          <dt>Login</dt>
          <dd>{user.login}</dd>
        </div>
        <div>
          <dt>Senha temporária</dt>
          <dd ref={passwordRef} className="temporary-password__value">{password}</dd>
        </div>
      </dl>
      <Button variant="secondary" data-autofocus onClick={handleCopy}>
        {copyResult === 'copied' ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
        {copyResult === 'copied' ? 'Senha copiada' : 'Copiar senha'}
      </Button>
      <p className="visually-hidden" role="status">
        {copyResult === 'copied' ? 'Senha copiada.' : ''}
      </p>
      {copyResult === 'failed' && (
        <p className="form-error" role="alert">
          Não foi possível copiar. Selecione a senha e use Ctrl+C, ou anote-a.
        </p>
      )}
      <p className="form-notice">
        <strong>Esta senha não será mostrada de novo.</strong> Ela vale até{' '}
        {formatDateTime(user.senhaExpiraEm)} e para um único acesso: ao entrar, a pessoa cria a senha
        definitiva.
      </p>
      <div className="dialog__actions">
        <Button onClick={onClose}>Já anotei a senha</Button>
      </div>
    </Dialog>
  )
}
