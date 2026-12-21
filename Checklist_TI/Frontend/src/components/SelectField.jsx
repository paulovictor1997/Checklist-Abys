import { FormField } from './FormField'

// Select with label, help and error, like TextField.
// options: [{ value, label }]. Other props (value, onChange, disabled...) go to the <select>.
export function SelectField({ id, label, required, help, error, options, ...selectProps }) {
  return (
    <FormField id={id} label={label} required={required} help={help} error={error}>
      {(fieldProps) => (
        <select
          id={id}
          className="form-field__input form-field__select"
          required={required}
          {...fieldProps}
          {...selectProps}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FormField>
  )
}
