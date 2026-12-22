import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { isValidDay } from '../utils/dates'

// For lists that keep their filters and page in the address (?busca=...&pagina=2).
// So the list comes back as it was when the user returns from another page,
// after a refresh, or from a link someone shared.
export function useAddressParams() {
  const [searchParams, setSearchParams] = useSearchParams()

  // `changes` uses the address keys. Empty values are removed from the address.
  // Any change other than the page itself goes back to page 1.
  // The history entry is replaced, so "Voltar" leaves the list instead of undoing filters.
  // It starts from the address as it is right now (not from the last render), so two
  // changes in a row (e.g. a field saved by the debounce and a select) don't undo each other.
  const update = useCallback(
    (changes) => {
      setSearchParams(
        () => {
          const next = new URLSearchParams(window.location.search)
          for (const [key, value] of Object.entries(changes)) {
            if (value === '' || value === null || value === undefined || value === false) next.delete(key)
            else next.set(key, value === true ? '1' : String(value))
          }
          if (!('pagina' in changes)) next.delete('pagina')
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  return { searchParams, update }
}

export function readDay(searchParams, key) {
  const value = searchParams.get(key) ?? ''
  return isValidDay(value) ? value : ''
}

export function readPage(searchParams) {
  const page = Number.parseInt(searchParams.get('pagina'), 10)
  return Number.isInteger(page) && page > 0 ? page : 1
}
