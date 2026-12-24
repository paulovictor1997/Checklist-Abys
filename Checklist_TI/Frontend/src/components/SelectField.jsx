import { FormField } from './FormField'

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
