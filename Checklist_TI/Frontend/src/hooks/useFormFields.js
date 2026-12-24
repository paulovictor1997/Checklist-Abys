import { useCallback, useState } from 'react'

export function useFormFields(initialValues, fieldIds) {
  const [initial] = useState(initialValues)
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})

  const setField = useCallback((name, value) => {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => {
      if (!current[name]) return current
      const rest = { ...current }
      delete rest[name]
      return rest
    })
  }, [])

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
