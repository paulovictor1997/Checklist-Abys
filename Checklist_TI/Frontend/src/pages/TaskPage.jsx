import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { FiAlertCircle, FiArrowLeft, FiEdit2, FiRotateCcw, FiSearch, FiSlash, FiTrash2 } from 'react-icons/fi'
import { Button } from '../components/Button'
import { Loading } from '../components/Loading'
import { StatusStepper } from '../components/StatusStepper'
import { LateBadge, PriorityBadge, StatusBadge } from '../components/TaskBadges'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { DeleteDialog, DiscardDialog, ReopenDialog } from '../components/TaskDialogs'
import { TaskEditForm } from '../components/TaskEditForm'
import { TaskHistory } from '../components/TaskHistory'
import { TaskSteps } from '../components/TaskSteps'
import { TaskUpdateForm } from '../components/TaskUpdateForm'
import { Toast } from '../components/Toast'
import { CAN_EDIT_TASKS, ROLES } from '../constants/roles'
import { OPEN_STATUSES, STATUS, STATUS_LABELS } from '../constants/tasks'
import { useAuth } from '../hooks/useAuth'
import { useNotice } from '../hooks/useNotice'
import { api } from '../services/api'
import { formatDate, formatDateTime, formatDay, todayInBrasilia } from '../utils/dates'
import { listAddress } from '../utils/list-address'
import '../styles/page.css'
import '../styles/task-page.css'

function Details({ task }) {
  const isOpen = OPEN_STATUSES.includes(task.status)
  const dueToday = isOpen && task.prazo === todayInBrasilia()
  return (
    <dl className="task-details">
      <div className="task-details__item">
        <dt>Responsável</dt>
        <dd>
          {task.responsavel.nome}
          {!task.responsavel.ativo && <span className="task-details__muted"> (inativo)</span>}
        </dd>
      </div>
      <div className="task-details__item">
        <dt>Equipe</dt>
        <dd>
          {task.equipe.length === 0 ? (
            <span className="task-details__muted">Só o responsável.</span>
          ) : (
            <ul className="task-details__people">
              {task.equipe.map((person) => (
                <li key={person.id}>
                  {person.nome}
                  {!person.ativo && <span className="task-details__muted"> (inativo)</span>}
                </li>
              ))}
            </ul>
          )}
        </dd>
      </div>
      <div className="task-details__item">
        <dt>Prioridade</dt>
        <dd>
          <PriorityBadge priority={task.prioridade} />
        </dd>
      </div>
      <div className="task-details__item">
        <dt>Prazo</dt>
        <dd className="task-details__inline">
          <span className={task.atrasada ? 'task-details__late' : undefined}>{formatDay(task.prazo)}</span>
          {task.atrasada && <LateBadge />}
          {dueToday && <span className="task-details__today">Vence hoje</span>}
        </dd>
      </div>
      <div className="task-details__item">
        <dt>Loja</dt>
        <dd>{task.loja ?? <span className="task-details__muted">Não informada.</span>}</dd>
      </div>
      <div className="task-details__item">
        <dt>Criada por</dt>
        <dd>
          {task.criadoPor.nome} em {formatDate(task.criadoEm)}
        </dd>
      </div>
      <div className="task-details__item">
        <dt>Última atividade</dt>
        <dd>{formatDateTime(task.atualizadoEm)}</dd>
      </div>
    </dl>
  )
}

// Task page (/tarefas/:taskNumber): status in steps, description, steps, history with
// photos and details; editing, discarding, reopening and deleting.
// Everyone sees it; Administrador and Técnico change it; only the Administrador deletes.
// The key starts the page fresh when another task is opened (no edit form or window left open).
export function TaskPage() {
  const { taskNumber } = useParams()
  return <TaskPageContent key={taskNumber} taskNumber={taskNumber} />
}

function TaskPageContent({ taskNumber }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const logSearch = useLocation().state?.logSearch
  const fromLog = typeof logSearch === 'string'
  const canEdit = CAN_EDIT_TASKS.includes(user.perfil)
  const isAdmin = user.perfil === ROLES.ADMIN
  const { notice, show: showNotice, dismiss: dismissNotice } = useNotice()
  const path = `/tarefas/${encodeURIComponent(taskNumber)}`

  // ── Loading the task ─────────────────────────────────────────────────────────
  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${taskNumber}#${reloadCount}`
  const [load, setLoad] = useState({ key: null, task: null, error: null })

  useEffect(() => {
    const controller = new AbortController()
    api
      .get(path, { signal: controller.signal })
      .then((data) => setLoad({ key: requestKey, task: data.tarefa, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setLoad({ key: requestKey, task: null, error })
      })
    return () => controller.abort()
  }, [path, requestKey])

  // Another task (or a retry) shows the spinner; a reload after a conflict keeps the page.
  const sameTask = load.task && String(load.task.numero) === taskNumber
  const loading = load.key !== requestKey && !sameTask
  const task = sameTask ? load.task : null
  const reload = () => setReloadCount((n) => n + 1)
  const setTask = (newTask) => setLoad((current) => ({ ...current, task: newTask }))

  // ── Actions ──────────────────────────────────────────────────────────────────
  const [busy, setBusy] = useState(null) // which change is being saved
  const [dialog, setDialog] = useState(null) // { type, ... }
  const [editing, setEditing] = useState(false)

  // Runs one change. Every route answers with the whole task, which replaces the one
  // on screen. Returns the error (or null), for each place to show it its own way.
  async function perform(request, { busyKey = 'action', success } = {}) {
    setBusy(busyKey)
    try {
      const data = await request()
      if (data?.tarefa) setTask(data.tarefa)
      if (success) showNotice(success)
      return null
    } catch (error) {
      if (error.status === 404) {
        // Deleted by someone else meanwhile.
        setLoad((current) => ({ ...current, task: null, error }))
      } else if (error.status === 409) {
        // Discarded or changed by someone else meanwhile: show the current state.
        reload()
      }
      return error
    } finally {
      setBusy(null)
    }
  }

  async function quick(request, options) {
    const error = await perform(request, options)
    if (error && error.status !== 404) showNotice(error.message, 'error')
    return !error
  }

  function changeStatus(status) {
    const pending = task.progresso.total - task.progresso.concluidas
    if (status === STATUS.DONE && pending > 0) {
      setDialog({ type: 'confirm-done', pending })
      return
    }
    quick(() => api.post(`${path}/status`, { status }), {
      busyKey: `status:${status}`,
      success: `Status alterado para "${STATUS_LABELS[status]}".`,
    })
  }

  const stepActions = {
    onToggle: (step) => quick(() => api.patch(`${path}/etapas/${step.id}`, { concluida: !step.concluida }), { busyKey: step.id }),
    onRename: (step, texto) =>
      quick(() => api.patch(`${path}/etapas/${step.id}`, { texto }), { busyKey: step.id, success: 'Etapa renomeada.' }),
    onRemove: (step) => setDialog({ type: 'remove-step', step }),
    onAdd: (texto) => quick(() => api.post(`${path}/etapas`, { texto }), { busyKey: 'new' }),
  }

  async function registerUpdate(text, files) {
    let body
    if (files.length) {
      body = new FormData()
      if (text) body.append('texto', text)
      files.forEach((file) => body.append('fotos', file))
    } else {
      body = { texto: text }
    }
    const error = await perform(() => api.post(`${path}/atualizacoes`, body), {
      busyKey: 'update',
      success: files.length ? 'Atualização e fotos registradas.' : 'Atualização registrada.',
    })
    return error?.message ?? null
  }

  // Dialog helpers: an error stays in the window; success closes it.
  async function confirmIn(request, success) {
    const error = await perform(request, { success })
    if (!error) setDialog(null)
    return error?.message ?? null
  }

  async function deleteTask() {
    const error = await perform(() => api.delete(path, { confirmacao: task.numero }))
    if (error) return error.message
    navigate(listAddress(), { replace: true, state: { notice: `Tarefa #${task.numero} excluída.` } })
    return null
  }

  async function saveEdit(payload) {
    const error = await perform(() => api.patch(path, payload), { success: 'Alterações salvas.' })
    if (!error) setEditing(false)
    return error
  }

  // ── Screens ──────────────────────────────────────────────────────────────────
  // Opened from the action log: the link goes back there, with the same filters.
  const backLink = (
    <Link to={fromLog ? `/registro${logSearch}` : listAddress()} className="task-page__back">
      <FiArrowLeft aria-hidden="true" />
      {fromLog ? 'Registro de ações' : 'Tarefas'}
    </Link>
  )

  if (loading) {
    return (
      <section className="page task-page">
        {backLink}
        <Loading label="Carregando a tarefa…" />
      </section>
    )
  }

  if (!task) {
    const notFound = load.error?.status === 404
    return (
      <section className="page task-page">
        {backLink}
        <div className="task-page__problem">
          {notFound ? (
            <FiSearch aria-hidden="true" className="task-page__problem-icon" />
          ) : (
            <FiAlertCircle aria-hidden="true" className="task-page__problem-icon" />
          )}
          <h1 className="task-page__problem-title">
            {notFound ? 'Tarefa não encontrada' : 'Não foi possível abrir a tarefa'}
          </h1>
          <p>{notFound ? 'Confira o número. Ela também pode ter sido excluída.' : load.error?.message}</p>
          {notFound ? (
            <Link to={listAddress()} className="button button--secondary">
              Voltar para as tarefas
            </Link>
          ) : (
            <Button variant="secondary" onClick={reload}>
              Tentar novamente
            </Button>
          )}
        </div>
        <Toast notice={notice} onDismiss={dismissNotice} />
      </section>
    )
  }

  const discarded = task.status === STATUS.DISCARDED
  const editable = canEdit && !discarded
  const photoCount = task.historico.reduce((sum, entry) => sum + entry.fotos.length, 0)
  const responsibleProblem = OPEN_STATUSES.includes(task.status) && !task.responsavel.ativo

  return (
    <section className="page task-page">
      {backLink}

      <header className="task-page__header">
        <div className="task-page__heading">
          <p className="task-page__number">Tarefa #{task.numero}</p>
          <h1 className="task-page__title">{task.titulo}</h1>
          <div className="task-page__badges">
            <StatusBadge status={task.status} />
            {task.atrasada && <LateBadge />}
          </div>
        </div>
        {editable && !editing && (
          <div className="task-page__actions">
            <Button variant="secondary" onClick={() => setEditing(true)} disabled={Boolean(busy)}>
              <FiEdit2 aria-hidden="true" />
              Editar detalhes
            </Button>
            <Button variant="danger" onClick={() => setDialog({ type: 'discard' })} disabled={Boolean(busy)}>
              <FiSlash aria-hidden="true" />
              Descartar
            </Button>
          </div>
        )}
      </header>

      {editing ? (
        <TaskEditForm
          task={task}
          onSave={saveEdit}
          onCancel={(message) => {
            setEditing(false)
            if (message) showNotice(message)
          }}
        />
      ) : (
        <div className="task-page__layout">
          <div className="task-page__status">
            {discarded ? (
              <div className="task-page__discarded" role="note">
                <div>
                  <p className="task-page__discarded-title">
                    <FiSlash aria-hidden="true" />
                    Tarefa descartada
                  </p>
                  <p className="task-page__discarded-reason">
                    <strong>Motivo:</strong> {task.motivoDescarte}
                  </p>
                </div>
                {(canEdit || isAdmin) && (
                  <div className="task-page__discarded-actions">
                    {canEdit && (
                      <Button variant="secondary" onClick={() => setDialog({ type: 'reopen' })}>
                        <FiRotateCcw aria-hidden="true" />
                        Reabrir
                      </Button>
                    )}
                    {isAdmin && (
                      <Button variant="danger" onClick={() => setDialog({ type: 'delete' })}>
                        <FiTrash2 aria-hidden="true" />
                        Excluir
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <section className="task-section" aria-label="Status">
                <StatusStepper
                  status={task.status}
                  canChange={editable}
                  disabled={Boolean(busy)}
                  pendingStatus={busy?.startsWith('status:') ? busy.slice('status:'.length) : null}
                  onChange={changeStatus}
                />
              </section>
            )}
          </div>

          <section className="task-section task-page__description" aria-labelledby="task-description-title">
            <h2 id="task-description-title" className="task-section__title">
              Descrição
            </h2>
            <p className="task-page__description-text">{task.descricao}</p>
          </section>

          <aside className="task-section task-page__details" aria-labelledby="task-details-title">
            <h2 id="task-details-title" className="task-section__title">
              Detalhes
            </h2>
            {responsibleProblem && (
              <p className="form-notice">
                O responsável foi desativado.
                {editable ? ' Use "Editar detalhes" para escolher outro.' : ''}
              </p>
            )}
            <Details task={task} />
          </aside>

          <div className="task-page__steps">
            <TaskSteps
              steps={task.etapas}
              progress={task.progresso}
              canEdit={editable}
              disabled={Boolean(busy)}
              pendingId={busy}
              {...stepActions}
            />
          </div>

          <div className="task-page__history">
            <TaskHistory entries={task.historico}>
              {editable && <TaskUpdateForm disabled={Boolean(busy) && busy !== 'update'} onSubmit={registerUpdate} />}
            </TaskHistory>
          </div>
        </div>
      )}

      {dialog?.type === 'confirm-done' && (
        <ConfirmDialog
          title="Concluir a tarefa?"
          message={`Ainda ${dialog.pending === 1 ? 'há 1 etapa não concluída' : `há ${dialog.pending} etapas não concluídas`}. Concluir a tarefa mesmo assim?`}
          confirmLabel="Concluir"
          onClose={() => setDialog(null)}
          onConfirm={() =>
            confirmIn(() => api.post(`${path}/status`, { status: STATUS.DONE }), 'Status alterado para "Concluída".')
          }
        />
      )}
      {dialog?.type === 'remove-step' && (
        <ConfirmDialog
          title="Remover a etapa?"
          message={`A etapa "${dialog.step.texto}" sai da lista. A remoção fica registrada no histórico.`}
          confirmLabel="Remover"
          danger
          onClose={() => setDialog(null)}
          onConfirm={() => confirmIn(() => api.delete(`${path}/etapas/${dialog.step.id}`), 'Etapa removida.')}
        />
      )}
      {dialog?.type === 'discard' && (
        <DiscardDialog
          task={task}
          onClose={() => setDialog(null)}
          onConfirm={(motivo) => confirmIn(() => api.post(`${path}/descartar`, { motivo }), 'Tarefa descartada.')}
        />
      )}
      {dialog?.type === 'reopen' && (
        <ReopenDialog
          task={task}
          onClose={() => setDialog(null)}
          onConfirm={({ status, responsibleId }) =>
            confirmIn(
              () => api.post(`${path}/reabrir`, { status, responsavelId: responsibleId }),
              `Tarefa reaberta em "${STATUS_LABELS[status]}".`,
            )
          }
        />
      )}
      {dialog?.type === 'delete' && (
        <DeleteDialog task={task} photoCount={photoCount} onClose={() => setDialog(null)} onConfirm={deleteTask} />
      )}

      <Toast notice={notice} onDismiss={dismissNotice} />
    </section>
  )
}
