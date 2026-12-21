import '../styles/forms.css'

// Checkbox with its label beside it. The whole line is clickable (44px tall).
export function CheckboxField({ id, label, ...inputProps }) {
  return (
    <label htmlFor={id} className="checkbox-field">
      <input id={id} type="checkbox" className="checkbox-field__input" {...inputProps} />
      <span>{label}</span>
    </label>
  )
}
