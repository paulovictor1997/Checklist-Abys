import { useState } from 'react'

// Confirm button of a window (Dialog). `onConfirm` returns what to show when it failed
// (a text or an element), or null when it worked (then the page closes the window).
export function useDialogSubmit(onConfirm) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(...args) {
    setBusy(true)
    setError('')
    const failure = await onConfirm(...args)
    // On success the window goes away, so only a failure updates it.
    if (failure) {
      setError(failure)
      setBusy(false)
    }
  }
  return { busy, error, setError, submit }
}
