import { FormField } from './FormField'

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
