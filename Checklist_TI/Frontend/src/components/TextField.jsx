import { FormField } from './FormField'

// Text field with label, help and error. Other props (type, value, onChange,
// autoComplete, ref...) go straight to the <input>.
export function TextField({ id, label, required, help, error, ...inputProps }) {
  return (
    <FormField id={id} label={label} required={required} help={help} error={error}>
      {(fieldProps) => (
        <input
          id={id}
          className="form-field__input"
          required={required}
          {...fieldProps}
          {...inputProps}
        />
      )}
    </FormField>
  )
}
