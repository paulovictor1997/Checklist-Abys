import { useEffect, useState } from 'react'

export function useDebouncedText(savedValue, onCommit, delay = 350) {
  const [draft, setDraft] = useState(savedValue)
  const [lastSaved, setLastSaved] = useState(savedValue)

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
