import { useRef } from 'react'
import { FiInbox, FiX } from 'react-icons/fi'
import { ActionLogFilters } from '../components/ActionLogFilters'
import { ActionLogList } from '../components/ActionLogList'
import { Button } from '../components/Button'
import { Loading } from '../components/Loading'
import { PageHeader } from '../components/PageHeader'
import { Pagination } from '../components/Pagination'
import {
  buildLogQuery,
  countActiveLogFilters,
  isRangeInverted,
  useActionLogParams,
} from '../hooks/useActionLogParams'
import { useApiList } from '../hooks/useApiList'
import '../styles/action-log-page.css'

// Administrador only: who did what and when, from the newest to the oldest. Read only.
export function ActionLogPage() {
  const { params, update, clearFilters } = useActionLogParams()
  const activeFilters = countActiveLogFilters(params)
  const rangeInverted = isRangeInverted(params)
  const resultsRef = useRef(null)

  // With an inverted period there is nothing to ask: the message is under the field.
  const { data, error, loading, reload } = useApiList(rangeInverted ? null : `/registro?${buildLogQuery(params)}`)

  // Filter options. If one fails, that filter just offers "Todas".
  const people = useApiList('/usuarios')
  const actions = useApiList('/registro/acoes')

  function changePage(page) {
    update({ pagina: page > 1 ? page : '' })
    resultsRef.current?.scrollIntoView({ block: 'start' })
  }

  function renderResults() {
    if (rangeInverted) {
      return (
        <div className="action-log-page__empty">
          <p>Corrija o período para ver as ações.</p>
        </div>
      )
    }
    if (error) {
      return (
        <div className="form-error action-log-page__error" role="alert">
          <p>{error.status === 0 ? error.message : `Não foi possível carregar o registro. ${error.message}`}</p>
          <Button variant="secondary" onClick={reload}>
            Tentar novamente
          </Button>
        </div>
      )
    }
    if (!data) return <Loading label="Carregando registro…" />

    const { registros, paginacao } = data
    if (registros.length === 0) {
      const pageIsGone = params.page > 1
      return (
        <div className="action-log-page__empty">
          <FiInbox aria-hidden="true" className="action-log-page__empty-icon" />
          <p>
            {pageIsGone
              ? 'Esta página não existe mais.'
              : activeFilters > 0
                ? 'Nenhuma ação encontrada com esses filtros.'
                : 'Nenhuma ação registrada ainda.'}
          </p>
          {pageIsGone ? (
            <Button variant="secondary" onClick={() => changePage(1)}>
              Ir para a primeira página
            </Button>
          ) : (
            activeFilters > 0 && (
              <Button variant="secondary" onClick={clearFilters}>
                <FiX aria-hidden="true" />
                Limpar filtros
              </Button>
            )
          )}
        </div>
      )
    }

    return (
      <>
        <ActionLogList entries={registros} />
        <Pagination
          page={paginacao.pagina}
          totalPages={paginacao.totalPaginas}
          onChange={changePage}
          label="Páginas do registro de ações"
        />
      </>
    )
  }

  function summary() {
    if (rangeInverted || error || !data) return ''
    if (loading) return 'Atualizando…'
    const { total } = data.paginacao
    const noun = total === 1 ? 'ação' : 'ações'
    if (activeFilters === 0) return `${total} ${noun}`
    return `${total} ${noun} ${total === 1 ? 'encontrada' : 'encontradas'}`
  }

  return (
    <section className="page action-log-page">
      <PageHeader title="Registro de ações" />

      <ActionLogFilters
        params={params}
        update={update}
        clearFilters={clearFilters}
        activeCount={activeFilters}
        people={people.data?.usuarios ?? (people.error ? [] : null)}
        actions={actions.data?.categorias ?? (actions.error ? [] : null)}
      />

      <div
        ref={resultsRef}
        className={
          loading && data ? 'action-log-page__results action-log-page__results--loading' : 'action-log-page__results'
        }
        aria-busy={loading}
      >
        <p className="action-log-page__summary" aria-live="polite">
          {summary()}
        </p>
        {renderResults()}
      </div>
    </section>
  )
}
