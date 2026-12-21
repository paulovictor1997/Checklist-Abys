import { FormField } from './FormField'

// Multi-line text field with label, help and error, like TextField.
// Other props (rows, maxLength, value, onChange...) go to the <textarea>.
export function TextAreaField({ id, label, required, help, error, ...textareaProps }) {
  return (
    <FormField id={id} label={label} required={required} help={help} error={error}>
      {(fieldProps) => (
        <textarea
          id={id}
          className="form-field__input form-field__textarea"
          required={required}
          {...fieldProps}
          {...textareaProps}
        />
      )}
    </FormField>
  )
}
