import { useId, useLayoutEffect, useRef } from 'react'
import { FiX } from 'react-icons/fi'
import '../styles/dialog.css'

// Modal window built on the native <dialog>: the browser keeps the keyboard inside it,
// closes it with Esc and gives the focus back to the button that opened it.
// Render it only while open ({open && <Dialog …/>}). While `busy`, it can't be closed.
// The field marked with data-autofocus gets the cursor when it opens (otherwise the
// browser puts it on the first button). onKeyDown hears keys anywhere in the window.
// dismissible={false}: no "x" and no Esc, only the window's own buttons close it.
export function Dialog({
  title,
  onClose,
  busy = false,
  dismissible = true,
  size = 'normal',
  onKeyDown,
  children,
}) {
  const ref = useRef(null)
  const titleId = useId()

  // Layout effect: on unmount it runs before React removes the <dialog> from the page,
  // so closing it still gives the focus back to the button that opened it.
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
    // Esc: closed by us (through onClose), so React stays in charge of it.
    event.preventDefault()
    if (!busy && dismissible) onClose()
  }

  function handleKeyDown(event) {
    // Chrome closes the window on a second Esc even if the first was refused (it doesn't
    // send "cancel" again), so while it can't be closed the key is stopped here.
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
