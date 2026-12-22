import { useCallback, useMemo } from 'react'
import { PRIORITY_LABELS, SORT_OPTIONS, STATUS_TABS, defaultSortFor } from '../constants/tasks'
import { readDay, readPage, useAddressParams } from './useAddressParams'

// The task list keeps its tab, search, filters, sorting and page in the address
// (see useAddressParams).
//
// Address keys (in Portuguese, since the user sees them):
//   aba, busca, pessoa ("eu" = my tasks, or a user id), prioridade, loja,
//   prazoDe, prazoAte, atrasadas=1, ordem, pagina

// Filters that "Limpar filtros" removes (the tab and the sorting stay).
const FILTER_KEYS = ['busca', 'pessoa', 'prioridade', 'loja', 'prazoDe', 'prazoAte', 'atrasadas']

export const MY_TASKS = 'eu'

function readParams(searchParams) {
  const tab = STATUS_TABS.find((t) => t.slug === searchParams.get('aba')) ?? STATUS_TABS[0]
  const priority = searchParams.get('prioridade') ?? ''
  const sortSlug = searchParams.get('ordem')
  const sort = SORT_OPTIONS.find((o) => o.slug === sortSlug)?.slug ?? defaultSortFor(tab.status)

  return {
    status: tab.status,
    search: searchParams.get('busca') ?? '',
    person: searchParams.get('pessoa') ?? '',
    priority: PRIORITY_LABELS[priority] ? priority : '',
    store: searchParams.get('loja') ?? '',
    deadlineFrom: readDay(searchParams, 'prazoDe'),
    deadlineTo: readDay(searchParams, 'prazoAte'),
    lateOnly: searchParams.get('atrasadas') === '1',
    sort,
    page: readPage(searchParams),
  }
}

// How many filters are in use (for the "Filtros" button on phones and "Limpar filtros").
export function countActiveFilters(params) {
  return [
    params.search.trim(),
    params.person,
    params.priority,
    params.store.trim(),
    params.deadlineFrom,
    params.deadlineTo,
    params.lateOnly,
  ].filter(Boolean).length
}

// Query string of GET /api/tarefas for these params.
export function buildTaskQuery(params, { userId, perPage }) {
  const query = new URLSearchParams()
  query.set('status', params.status)
  if (params.search.trim()) query.set('busca', params.search.trim())
  if (params.person) query.set('pessoaId', params.person === MY_TASKS ? userId : params.person)
  if (params.priority) query.set('prioridade', params.priority)
  if (params.store.trim()) query.set('loja', params.store.trim())
  if (params.deadlineFrom) query.set('prazoDe', params.deadlineFrom)
  if (params.deadlineTo) query.set('prazoAte', params.deadlineTo)
  if (params.lateOnly) query.set('atrasadas', 'true')
  const sort = SORT_OPTIONS.find((o) => o.slug === params.sort)
  query.set('ordenar', sort.sort)
  query.set('direcao', sort.direction)
  query.set('pagina', String(params.page))
  query.set('porPagina', String(perPage))
  return query.toString()
}

export function useTaskListParams() {
  const { searchParams, update } = useAddressParams()
  const params = useMemo(() => readParams(searchParams), [searchParams])

  const clearFilters = useCallback(
    () => update(Object.fromEntries(FILTER_KEYS.map((key) => [key, '']))),
    [update],
  )

  return { params, update, clearFilters }
}
