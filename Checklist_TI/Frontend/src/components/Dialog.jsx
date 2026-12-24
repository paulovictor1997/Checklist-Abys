import { useId, useLayoutEffect, useRef } from 'react'
import { FiX } from 'react-icons/fi'
import '../styles/dialog.css'

export function Dialog({ title, onClose, busy = false, dismissible = true, size = 'normal', onKeyDown, children }) {
  const ref = useRef(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement
    dialog.showModal()
    dialog.querySelector('[data-autofocus]')?.focus()
    return () => {
      dialog.close()
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  function handleCancel(event) {
    event.preventDefault()
    if (!busy && dismissible) onClose()
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape' && (busy || !dismissible)) event.preventDefault()
    onKeyDown?.(event)
  }

  return (
    <dialog
      ref={ref}
      className={`dialog dialog--${size}`}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onKeyDown={handleKeyDown}
    >
      <div className="dialog__header">
        <h2 id={titleId} className="dialog__title">
          {title}
        </h2>
        {dismissible && (
          <button type="button" className="dialog__close" aria-label="Fechar" disabled={busy} onClick={onClose}>
            <FiX aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="dialog__body">{children}</div>
    </dialog>
  )
}
