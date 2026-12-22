import { FiSearch } from 'react-icons/fi'
import { FormField } from './FormField'
import '../styles/search-field.css'

// Search field with the magnifier inside it. Other props go to the <input>.
export function SearchField({ id, label, ...inputProps }) {
  return (
    <FormField id={id} label={label}>
      {(fieldProps) => (
        <div className="search-field">
          <FiSearch aria-hidden="true" className="search-field__icon" />
          <input
            id={id}
            type="search"
            className="form-field__input search-field__input"
            autoComplete="off"
            enterKeyHint="search"
            {...fieldProps}
            {...inputProps}
          />
        </div>
      )}
    </FormField>
  )
}
