import { useEffect, useState } from 'react'

// Text field that saves its value somewhere else (the address, for the task list)
// only after the user stops typing for `delay` ms, so the list isn't reloaded on every key.
//
// Returns [draft, setDraft, commitNow]. When `savedValue` changes from outside
// (back button, "Limpar filtros"), the draft follows it.
// `onCommit` must be stable (useCallback).
export function useDebouncedText(savedValue, onCommit, delay = 350) {
  const [draft, setDraft] = useState(savedValue)
  const [lastSaved, setLastSaved] = useState(savedValue)

  // Adjusting state while rendering (instead of in an effect) is how React
  // recommends following a value that comes from outside.
  if (savedValue !== lastSaved) {
    setLastSaved(savedValue)
    setDraft(savedValue)
  }

  useEffect(() => {
    if (draft === savedValue) return undefined
    const timer = setTimeout(() => onCommit(draft), delay)
    return () => clearTimeout(timer)
  }, [draft, savedValue, onCommit, delay])

  const commitNow = () => {
    if (draft !== savedValue) onCommit(draft)
  }

  return [draft, setDraft, commitNow]
}
