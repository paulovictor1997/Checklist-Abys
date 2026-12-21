import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { FiAlertCircle, FiInbox, FiPlus, FiX } from 'react-icons/fi'
import { Button } from '../components/Button'
import { Loading } from '../components/Loading'
import { PageHeader } from '../components/PageHeader'
import { Pagination } from '../components/Pagination'
import { TaskCard } from '../components/TaskCard'
import { TaskFilters } from '../components/TaskFilters'
import { Tabs } from '../components/Tabs'
import { Toast } from '../components/Toast'
import { CAN_EDIT_TASKS } from '../constants/roles'
import { STATUS, STATUS_TABS, TASKS_PER_PAGE } from '../constants/tasks'
import { useAuth } from '../hooks/useAuth'
import { useNotice } from '../hooks/useNotice'
import { buildTaskQuery, countActiveFilters, useTaskListParams } from '../hooks/useTaskListParams'
import { api } from '../services/api'
import { todayInBrasilia } from '../utils/dates'
import { saveListSearch } from '../utils/list-address'
import '../styles/page.css'
import '../styles/tasks-page.css'

const TABS_ID = 'task-status'

function plural(count, one, many) {
  return `${count} ${count === 1 ? one : many}`
}

// Home page: tasks split by status in tabs, with search, filters, sorting and pages.
export function TasksPage() {
  const { user } = useAuth()
  const canEdit = CAN_EDIT_TASKS.includes(user.perfil)
  const { params, update, clearFilters } = useTaskListParams()
  const activeFilters = countActiveFilters(params)
  const currentTab = STATUS_TABS.find((t) => t.status === params.status)
  const panelRef = useRef(null)
  const location = useLocation()
  // e.g. "Tarefa #12 excluída." after deleting a task.
  const { notice, dismiss: dismissNotice } = useNotice()

  // The task page's "Tarefas" link comes back to the list as it is now.
  useEffect(() => saveListSearch(location.search), [location.search])

  // ── The list (reloaded whenever the address changes) ─────────────────────────
  const query = buildTaskQuery(params, { userId: user.id, perPage: TASKS_PER_PAGE })
  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${query}#${reloadCount}`
  // `key` says which request the data belongs to: while a new one runs, the old
  // list stays on screen (faded) instead of the page jumping to a spinner.
  const [result, setResult] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    const controller = new AbortController()
    api
      .get(`/tarefas?${query}`, { signal: controller.signal })
      .then((data) => setResult({ key: requestKey, data, error: null }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setResult((previous) => ({ key: requestKey, data: previous.data, error }))
      })
    return () => controller.abort()
  }, [query, requestKey])

  const loading = result.key !== requestKey
  const { data, error } = result

  // ── People for the "Pessoa" filter (loaded once) ───────────────────────────
  const [people, setPeople] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/tarefas/responsaveis', { signal: controller.signal })
      .then((answer) => setPeople(answer.responsaveis))
      .catch((err) => {
        // Without the list, the filter still offers "Todas" and "Minhas tarefas".
        if (err.name !== 'AbortError') setPeople([])
      })
    return () => controller.abort()
  }, [])

  const tabs = useMemo(
    () =>
      STATUS_TABS.map((t) => ({
        value: t.status,
        label: t.label,
        count: data?.contagemPorStatus?.[t.status],
      })),
    [data],
  )

  function changeTab(status) {
    const tab = STATUS_TABS.find((t) => t.status === status)
    // The first tab is the default one: it stays out of the address.
    update({ aba: tab === STATUS_TABS[0] ? '' : tab.slug })
  }

  function changePage(page) {
    update({ pagina: page > 1 ? page : '' })
    // Back to the top of the list, with the tabs in view (not under the fixed navbar).
    panelRef.current?.previousElementSibling?.scrollIntoView({ block: 'start' })
  }

  const today = todayInBrasilia()

  function renderList() {
    if (!data) {
      if (error) return null
      return <Loading label="Carregando tarefas…" />
    }

    const { tarefas, paginacao } = data
    if (tarefas.length === 0) {
      if (params.page > 1) {
        return (
          <div className="tasks-page__empty">
            <FiInbox aria-hidden="true" className="tasks-page__empty-icon" />
            <p>Esta página não existe mais.</p>
            <Button variant="secondary" onClick={() => changePage(1)}>
              Ir para a primeira página
            </Button>
          </div>
        )
      }
      return (
        <div className="tasks-page__empty">
          <FiInbox aria-hidden="true" className="tasks-page__empty-icon" />
          {activeFilters > 0 ? (
            <>
              <p>Nenhuma tarefa encontrada com esses filtros.</p>
              <Button variant="secondary" onClick={clearFilters}>
                <FiX aria-hidden="true" />
                Limpar filtros
              </Button>
            </>
          ) : (
            <>
              <p>{currentTab.empty}</p>
              {canEdit && params.status === STATUS.TODO && (
                <Link to="/tarefas/nova" className="button button--secondary">
                  <FiPlus aria-hidden="true" />
                  Criar tarefa
                </Link>
              )}
            </>
          )}
        </div>
      )
    }

    return (
      <>
        <ul className="tasks-page__list">
          {tarefas.map((task) => (
            <TaskCard key={task.id} task={task} today={today} />
          ))}
        </ul>
        <Pagination
          page={paginacao.pagina}
          totalPages={paginacao.totalPaginas}
          onChange={changePage}
          label="Páginas da lista de tarefas"
        />
      </>
    )
  }

  const total = data?.paginacao.total ?? 0
  const summary = data
    ? activeFilters > 0
      ? plural(total, 'tarefa encontrada', 'tarefas encontradas')
      : plural(total, 'tarefa', 'tarefas')
    : ''

  return (
    <section className="page tasks-page">
      <PageHeader
        title="Tarefas"
        actions={
          canEdit && (
            <Link to="/tarefas/nova" className="button button--primary">
              <FiPlus aria-hidden="true" />
              Criar tarefa
            </Link>
          )
        }
      />

      <TaskFilters
        params={params}
        update={update}
        clearFilters={clearFilters}
        activeCount={activeFilters}
        people={people}
        canBeResponsible={canEdit}
      />

      <Tabs
        label="Tarefas por status"
        idPrefix={TABS_ID}
        tabs={tabs}
        value={params.status}
        onChange={changeTab}
        panelRef={panelRef}
        panelBusy={loading}
        panelClassName={loading && data ? 'tasks-page__panel tasks-page__panel--loading' : 'tasks-page__panel'}
      >
        <p className="tasks-page__summary" aria-live="polite">
          {loading && data ? 'Atualizando…' : summary}
        </p>

        {error && !loading && (
          <div className="form-error tasks-page__error" role="alert">
            <p>
              <FiAlertCircle aria-hidden="true" />
              {error.status === 0 ? error.message : `Não foi possível carregar as tarefas. ${error.message}`}
            </p>
            <Button variant="secondary" onClick={() => setReloadCount((n) => n + 1)}>
              Tentar novamente
            </Button>
          </div>
        )}

        {!(error && !loading) && renderList()}
      </Tabs>

      <Toast notice={notice} onDismiss={dismissNotice} />
    </section>
  )
}
