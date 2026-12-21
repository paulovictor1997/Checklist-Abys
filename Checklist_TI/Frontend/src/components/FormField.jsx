import { FiAlertCircle } from 'react-icons/fi'
import '../styles/forms.css'

// Frame of one form field, following the documentation: label above, asterisk on
// required fields, help text below. The error replaces nothing: it shows under the help.
// `children` receives the attributes the input needs to be tied to its texts
// (aria-describedby and aria-invalid), so screen readers announce them.
export function FormField({ id, label, required = false, help, error, children }) {
  const helpId = help ? `${id}-help` : null
  const errorId = error ? `${id}-error` : null
  const describedBy = [helpId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="form-field">
      <label htmlFor={id} className="form-field__label">
        {label}
        {required && (
          <span className="form-field__required" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>

      {children({ 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}

      {help && (
        <p id={helpId} className="form-field__help">
          {help}
        </p>
      )}
      {error && (
        <p id={errorId} className="form-field__error">
          <FiAlertCircle aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  )
}
