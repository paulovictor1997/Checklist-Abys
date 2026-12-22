import { useCallback } from 'react'
import { LOG_CATEGORY_LABELS, LOG_SEARCH_MAX_LENGTH } from '../constants/action-log'
import { isRangeInverted } from '../hooks/useActionLogParams'
import { useDebouncedText } from '../hooks/useDebouncedText'
import { FilterPanel } from './FilterPanel'
import { SelectField } from './SelectField'
import { TextField } from './TextField'

const CATEGORY_OPTIONS = [
  { value: '', label: 'Todas' },
  ...Object.entries(LOG_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
]

// Keeps a value that came in the address visible when it isn't among the options.
function withCurrent(options, value, label) {
  return !value || options.some((option) => option.value === value) ? options : [...options, { value, label }]
}

// Search and filters of the action log. Every change goes to the address through
// `update` (see useActionLogParams).
//   people:  every user, inactive ones too (null while loading)
//   actions: categories with their actions, from GET /registro/acoes (null while loading)
export function ActionLogFilters({ params, update, clearFilters, activeCount, people, actions }) {
  const commitSearch = useCallback((value) => update({ busca: value }), [update])
  const [search, setSearch, commitSearchNow] = useDebouncedText(params.search, commitSearch)

  const personOptions = withCurrent(
    [
      { value: '', label: 'Todas as pessoas' },
      ...(people ?? []).map((p) => ({ value: p.id, label: p.ativo ? p.nome : `${p.nome} (desativado)` })),
    ],
    params.person,
    people ? 'Pessoa fora da lista' : 'Carregando…',
  )

  const actionOptions = withCurrent(
    [
      { value: '', label: 'Todas' },
      ...(actions ?? [])
        .filter((category) => !params.category || category.codigo === params.category)
        .flatMap((category) => category.acoes.map((a) => ({ value: a.codigo, label: a.nome }))),
    ],
    params.action,
    actions ? 'Ação fora da lista' : 'Carregando…',
  )

  function changeCategory(category) {
    const actionsInCategory = (actions ?? []).find((c) => c.codigo === category)?.acoes ?? []
    const keepsAction = !category || actionsInCategory.some((a) => a.codigo === params.action)
    // An action of another category would always give an empty list.
    update(keepsAction ? { categoria: category } : { categoria: category, acao: '' })
  }

  return (
    <FilterPanel
      id="log-filters"
      search={{
        id: 'log-search',
        placeholder: 'Trecho da descrição, título ou número da tarefa, login',
        maxLength: LOG_SEARCH_MAX_LENGTH,
        value: search,
        onChange: (event) => setSearch(event.target.value),
      }}
      onSearch={commitSearchNow}
      activeCount={activeCount}
      onClear={clearFilters}
    >
      <SelectField
        id="log-person"
        label="Quem fez"
        options={personOptions}
        value={params.person}
        onChange={(event) => update({ pessoa: event.target.value })}
      />
      <SelectField
        id="log-category"
        label="Categoria"
        options={CATEGORY_OPTIONS}
        value={params.category}
        onChange={(event) => changeCategory(event.target.value)}
      />
      <SelectField
        id="log-action"
        label="Ação"
        options={actionOptions}
        value={params.action}
        onChange={(event) => update({ acao: event.target.value })}
      />
      <TextField
        id="log-from"
        label="De"
        type="date"
        value={params.from}
        onChange={(event) => update({ de: event.target.value })}
      />
      <TextField
        id="log-to"
        label="Até"
        type="date"
        error={isRangeInverted(params) ? 'A data final é anterior à data inicial.' : undefined}
        value={params.to}
        onChange={(event) => update({ ate: event.target.value })}
      />
    </FilterPanel>
  )
}
