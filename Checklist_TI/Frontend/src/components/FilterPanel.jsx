import { useState } from 'react'
import { FiFilter, FiX } from 'react-icons/fi'
import { Button } from './Button'
import { SearchField } from './SearchField'
import '../styles/filter-panel.css'

// Card with the search and the filters of a list. On phones the filters fold behind a button.
//   search:      props of the SearchField
//   onSearch:    Enter in the search field
//   sort:        optional field beside the search
//   children:    the filter fields
//   footer:      optional extra content beside "Limpar filtros"
//   activeCount: how many filters are in use
export function FilterPanel({ id, search, onSearch, sort, children, footer, activeCount, onClear }) {
  const [open, setOpen] = useState(false)
  const fieldsId = `${id}-panel`

  return (
    <div className="filter-panel">
      <div className="filter-panel__toolbar">
        <form
          className="filter-panel__search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            onSearch()
          }}
        >
          <SearchField label="Buscar" {...search} />
        </form>

        {sort && <div className="filter-panel__sort">{sort}</div>}

        <Button
          variant="secondary"
          className="filter-panel__toggle"
          aria-expanded={open}
          aria-controls={fieldsId}
          onClick={() => setOpen((value) => !value)}
        >
          <FiFilter aria-hidden="true" />
          Filtros
          {activeCount > 0 && <span className="filter-panel__badge">{activeCount}</span>}
        </Button>
      </div>

      <div
        id={fieldsId}
        className={open ? 'filter-panel__fields filter-panel__fields--open' : 'filter-panel__fields'}
      >
        {children}
        {(footer || activeCount > 0) && (
          <div className="filter-panel__footer">
            {footer}
            {activeCount > 0 && (
              <Button variant="secondary" onClick={onClear}>
                <FiX aria-hidden="true" />
                Limpar filtros
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
