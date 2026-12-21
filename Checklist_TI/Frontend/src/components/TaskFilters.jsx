import { useCallback, useState } from 'react'
import { FiFilter, FiSearch, FiX } from 'react-icons/fi'
import { PRIORITY_LABELS, SORT_OPTIONS } from '../constants/tasks'
import { MY_TASKS } from '../hooks/useTaskListParams'
import { useDebouncedText } from '../hooks/useDebouncedText'
import { Button } from './Button'
import { CheckboxField } from './CheckboxField'
import { FormField } from './FormField'
import { SelectField } from './SelectField'
import { TextField } from './TextField'
import '../styles/task-filters.css'

const PRIORITY_OPTIONS = [
  { value: '', label: 'Todas' },
  ...Object.entries(PRIORITY_LABELS).map(([value, label]) => ({ value, label })),
]

const SORT_SELECT_OPTIONS = SORT_OPTIONS.map((o) => ({ value: o.slug, label: o.label }))

// Search, sorting and filters of the task list. Every change goes to the address
// through `update` (see useTaskListParams). On phones the filters fold behind a button.
export function TaskFilters({ params, update, clearFilters, activeCount, people, canBeResponsible }) {
  const [open, setOpen] = useState(false)

  const commitSearch = useCallback((value) => update({ busca: value }), [update])
  const commitStore = useCallback((value) => update({ loja: value }), [update])
  const [search, setSearch, commitSearchNow] = useDebouncedText(params.search, commitSearch)
  const [store, setStore] = useDebouncedText(params.store, commitStore)

  const personOptions = [
    { value: '', label: 'Todas as pessoas' },
    ...(canBeResponsible ? [{ value: MY_TASKS, label: 'Minhas tarefas' }] : []),
    ...(people ?? []).map((p) => ({ value: p.id, label: p.nome })),
  ]
  // A person from an old link may be inactive now and out of the list: keep the filter visible.
  if (params.person && people && !personOptions.some((o) => o.value === params.person)) {
    personOptions.push({ value: params.person, label: 'Pessoa fora da lista' })
  }

  const rangeError =
    params.deadlineFrom && params.deadlineTo && params.deadlineFrom > params.deadlineTo
      ? 'A data final é anterior à data inicial.'
      : undefined

  return (
    <div className="task-filters">
      <div className="task-filters__toolbar">
        <form
          className="task-filters__search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            commitSearchNow()
          }}
        >
          <FormField id="task-search" label="Buscar">
            {(fieldProps) => (
              <div className="task-filters__search-box">
                <FiSearch aria-hidden="true" className="task-filters__search-icon" />
                <input
                  id="task-search"
                  type="search"
                  className="form-field__input task-filters__search-input"
                  placeholder="Título, descrição, loja ou número"
                  autoComplete="off"
                  enterKeyHint="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  {...fieldProps}
                />
              </div>
            )}
          </FormField>
        </form>

        <div className="task-filters__sort">
          <SelectField
            id="task-sort"
            label="Ordenar por"
            options={SORT_SELECT_OPTIONS}
            value={params.sort}
            onChange={(event) => update({ ordem: event.target.value })}
          />
        </div>

        <Button
          variant="secondary"
          className="task-filters__toggle"
          aria-expanded={open}
          aria-controls="task-filters-panel"
          onClick={() => setOpen((value) => !value)}
        >
          <FiFilter aria-hidden="true" />
          Filtros
          {activeCount > 0 && <span className="task-filters__badge">{activeCount}</span>}
        </Button>
      </div>

      <div
        id="task-filters-panel"
        className={open ? 'task-filters__panel task-filters__panel--open' : 'task-filters__panel'}
      >
        <SelectField
          id="filter-person"
          label="Pessoa"
          help="Responsável ou membro da equipe."
          options={personOptions}
          value={params.person}
          onChange={(event) => update({ pessoa: event.target.value })}
        />
        <SelectField
          id="filter-priority"
          label="Prioridade"
          options={PRIORITY_OPTIONS}
          value={params.priority}
          onChange={(event) => update({ prioridade: event.target.value })}
        />
        <TextField
          id="filter-store"
          label="Loja"
          autoComplete="off"
          value={store}
          onChange={(event) => setStore(event.target.value)}
        />
        <TextField
          id="filter-deadline-from"
          label="Prazo a partir de"
          type="date"
          value={params.deadlineFrom}
          onChange={(event) => update({ prazoDe: event.target.value })}
        />
        <TextField
          id="filter-deadline-to"
          label="Prazo até"
          type="date"
          error={rangeError}
          value={params.deadlineTo}
          onChange={(event) => update({ prazoAte: event.target.value })}
        />

        <div className="task-filters__footer">
          <CheckboxField
            id="filter-late"
            label="Só atrasadas"
            checked={params.lateOnly}
            onChange={(event) => update({ atrasadas: event.target.checked })}
          />
          {activeCount > 0 && (
            <Button variant="secondary" onClick={clearFilters}>
              <FiX aria-hidden="true" />
              Limpar filtros
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
