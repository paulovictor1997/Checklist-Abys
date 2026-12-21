import { FiAlertCircle } from 'react-icons/fi'
import '../styles/forms.css'

// A group of choices (radios or checkboxes) under one label, with the same look as
// FormField: label on top, asterisk on required, help and error below.
// The <legend> names the group for screen readers; help and error are tied to it.
export function FieldsetField({ id, label, required = false, help, error, children }) {
  const helpId = help ? `${id}-help` : null
  const errorId = error ? `${id}-error` : null
  const describedBy = [helpId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <fieldset id={id} className="form-field form-fieldset" aria-describedby={describedBy}>
      <legend className="form-field__label form-fieldset__legend">
        {label}
        {required && (
          <span className="form-field__required" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </legend>

      {children}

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
    </fieldset>
  )
}
