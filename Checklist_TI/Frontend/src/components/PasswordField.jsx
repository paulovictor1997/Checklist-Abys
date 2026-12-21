import { useState } from 'react'
import { FiEye, FiEyeOff } from 'react-icons/fi'
import { FormField } from './FormField'

// Password field with a button that shows what was typed (useful on phones,
// where a typo is easy and invisible). Other props go straight to the <input>.
export function PasswordField({ id, label, required, help, error, ...inputProps }) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <FormField id={id} label={label} required={required} help={help} error={error}>
      {(fieldProps) => (
        <div className="form-field__password">
          <input
            id={id}
            type={isVisible ? 'text' : 'password'}
            className="form-field__input"
            required={required}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck="false"
            {...fieldProps}
            {...inputProps}
          />
          <button
            type="button"
            className="form-field__reveal"
            aria-label={isVisible ? 'Ocultar senha' : 'Mostrar senha'}
            aria-pressed={isVisible}
            aria-controls={id}
            onClick={() => setIsVisible((visible) => !visible)}
          >
            {isVisible ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
          </button>
        </div>
      )}
    </FormField>
  )
}
