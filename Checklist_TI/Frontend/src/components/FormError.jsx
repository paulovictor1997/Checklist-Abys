import '../styles/forms.css'

// Red message box of a form or window; renders nothing without a message.
export function FormError({ message }) {
  if (!message) return null
  return (
    <div className="form-error" role="alert">
      {message}
    </div>
  )
}
