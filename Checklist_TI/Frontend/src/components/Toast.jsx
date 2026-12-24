import { useEffect } from 'react'
import { FiAlertCircle, FiCheckCircle, FiX } from 'react-icons/fi'
import '../styles/toast.css'

const DURATION_MS = 6000

export function Toast({ notice, onDismiss }) {
  useEffect(() => {
    if (!notice || notice.tone === 'error') return undefined
    const timer = setTimeout(onDismiss, DURATION_MS)
    return () => clearTimeout(timer)
  }, [notice, onDismiss])

  const isError = notice?.tone === 'error'
  const Icon = isError ? FiAlertCircle : FiCheckCircle

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {notice && (
        <div key={notice.id} className={isError ? 'toast toast--error' : 'toast'}>
          <Icon aria-hidden="true" className="toast__icon" />
          <p className="toast__text">{notice.text}</p>
          <button type="button" className="toast__close" aria-label="Fechar aviso" onClick={onDismiss}>
            <FiX aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
