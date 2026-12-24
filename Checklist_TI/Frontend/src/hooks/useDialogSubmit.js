import { useState } from 'react'

export function useDialogSubmit(onConfirm) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(...args) {
    setBusy(true)
    setError('')
    const failure = await onConfirm(...args)
    if (failure) {
      setError(failure)
      setBusy(false)
    }
  }
  return { busy, error, setError, submit }
}
