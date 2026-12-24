import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { isValidDay } from '../utils/dates'

export function useAddressParams() {
  const [searchParams, setSearchParams] = useSearchParams()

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
