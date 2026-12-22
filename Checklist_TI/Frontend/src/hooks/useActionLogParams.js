import { useCallback, useMemo } from 'react'
import { LOG_CATEGORY_LABELS, LOG_ENTRIES_PER_PAGE, LOG_SEARCH_MAX_LENGTH } from '../constants/action-log'
import { readDay, readPage, useAddressParams } from './useAddressParams'

// The action log keeps its filters and page in the address (see useAddressParams).
// Address keys: busca, pessoa (user id), categoria, acao, de, ate, pagina
const FILTER_KEYS = ['busca', 'pessoa', 'categoria', 'acao', 'de', 'ate']

function readParams(searchParams) {
  const category = searchParams.get('categoria') ?? ''
  return {
    search: (searchParams.get('busca') ?? '').slice(0, LOG_SEARCH_MAX_LENGTH),
    person: searchParams.get('pessoa') ?? '',
    category: LOG_CATEGORY_LABELS[category] ? category : '',
    action: searchParams.get('acao') ?? '',
    from: readDay(searchParams, 'de'),
    to: readDay(searchParams, 'ate'),
    page: readPage(searchParams),
  }
}

export function countActiveLogFilters(params) {
  return [params.search.trim(), params.person, params.category, params.action, params.from, params.to].filter(
    Boolean,
  ).length
}

export function isRangeInverted(params) {
  return Boolean(params.from && params.to && params.from > params.to)
}

// Query string of GET /api/registro for these params.
export function buildLogQuery(params) {
  const query = new URLSearchParams()
  if (params.search.trim()) query.set('busca', params.search.trim())
  if (params.person) query.set('usuarioId', params.person)
  if (params.category) query.set('categoria', params.category)
  if (params.action) query.set('acao', params.action)
  if (params.from) query.set('de', params.from)
  if (params.to) query.set('ate', params.to)
  query.set('pagina', String(params.page))
  query.set('porPagina', String(LOG_ENTRIES_PER_PAGE))
  return query.toString()
}

export function useActionLogParams() {
  const { searchParams, update } = useAddressParams()
  const params = useMemo(() => readParams(searchParams), [searchParams])

  const clearFilters = useCallback(
    () => update(Object.fromEntries(FILTER_KEYS.map((key) => [key, '']))),
    [update],
  )

  return { params, update, clearFilters }
}
