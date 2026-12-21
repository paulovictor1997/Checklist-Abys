import { useCallback, useState } from 'react'

// State of a small form: the values, the error of each field and helpers.
// `fieldIds` maps each field name to the id of its <input>, in screen order,
// so showErrors can put the cursor on the first field with a problem.
export function useFormFields(initialValues, fieldIds) {
  const [initial] = useState(initialValues)
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})

  // Editing a field clears its error: the message was about the old value.
  const setField = useCallback((name, value) => {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => {
      if (!current[name]) return current
      const rest = { ...current }
      delete rest[name]
      return rest
    })
  }, [])

  // Returns true when there were errors to show.
  const showErrors = useCallback(
    (newErrors) => {
      setErrors(newErrors)
      const firstInvalid = Object.keys(fieldIds).find((name) => newErrors[name])
      if (firstInvalid) document.getElementById(fieldIds[firstInvalid])?.focus()
      return Boolean(firstInvalid)
    },
    [fieldIds],
  )

  const reset = useCallback(() => {
    setValues(initial)
    setErrors({})
  }, [initial])

  return { values, errors, setField, showErrors, reset }
}
