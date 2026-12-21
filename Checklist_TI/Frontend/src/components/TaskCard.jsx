import { Link } from 'react-router-dom'
import { FiAlertTriangle, FiChevronsDown, FiChevronsUp, FiClock, FiMinus } from 'react-icons/fi'
import { OPEN_STATUSES, PRIORITY, PRIORITY_LABELS } from '../constants/tasks'
import { formatDate, formatDay } from '../utils/dates'
import '../styles/task-card.css'

const PRIORITY_ICONS = {
  [PRIORITY.HIGH]: FiChevronsUp,
  [PRIORITY.MEDIUM]: FiMinus,
  [PRIORITY.LOW]: FiChevronsDown,
}

function PriorityBadge({ priority }) {
  const Icon = PRIORITY_ICONS[priority]
  return (
    <span className={`task-card__priority task-card__priority--${priority.toLowerCase()}`}>
      <Icon aria-hidden="true" />
      <span>
        <span className="visually-hidden">Prioridade </span>
        {PRIORITY_LABELS[priority]}
      </span>
    </span>
  )
}

function Deadline({ task, today }) {
  const isOpen = OPEN_STATUSES.includes(task.status)
  const dueToday = isOpen && task.prazo === today
  return (
    <>
      <span className={task.atrasada ? 'task-card__deadline task-card__deadline--late' : 'task-card__deadline'}>
        {formatDay(task.prazo)}
      </span>
      {task.atrasada && (
        <span className="task-card__flag task-card__flag--late">
          <FiAlertTriangle aria-hidden="true" />
          Atrasada
        </span>
      )}
      {dueToday && (
        <span className="task-card__flag task-card__flag--today">
          <FiClock aria-hidden="true" />
          Vence hoje
        </span>
      )}
    </>
  )
}

function People({ responsible, team }) {
  return (
    <>
      {responsible.nome}
      {!responsible.ativo && <span className="task-card__muted"> (inativo)</span>}
      {team.length > 0 && (
        <span className="task-card__team">
          <span aria-hidden="true">+{team.length}</span>
          <span className="visually-hidden">
            e mais {team.length} {team.length === 1 ? 'pessoa' : 'pessoas'} na equipe
          </span>
        </span>
      )}
    </>
  )
}

function Progress({ done, total }) {
  if (total === 0) return <p className="task-card__progress-text task-card__muted">Sem etapas</p>
  const complete = done === total
  return (
    <div className="task-card__progress">
      <span
        className={complete ? 'task-card__bar task-card__bar--complete' : 'task-card__bar'}
        aria-hidden="true"
      >
        <span style={{ width: `${(done / total) * 100}%` }} />
      </span>
      <p className="task-card__progress-text">
        {done} de {total} {total === 1 ? 'etapa' : 'etapas'}
      </p>
    </div>
  )
}

// One task in the list. The whole card opens the task (the title link covers it).
export function TaskCard({ task, today }) {
  const isOpen = OPEN_STATUSES.includes(task.status)

  return (
    <li className={task.atrasada ? 'task-card task-card--late' : 'task-card'}>
      <div className="task-card__header">
        <h2 className="task-card__title">
          <Link to={`/tarefas/${task.numero}`} className="task-card__link">
            <span className="task-card__number">#{task.numero}</span> {task.titulo}
          </Link>
        </h2>
        <PriorityBadge priority={task.prioridade} />
      </div>

      <dl className="task-card__details">
        <div className="task-card__detail">
          <dt>Prazo</dt>
          <dd>
            <Deadline task={task} today={today} />
          </dd>
        </div>
        <div className="task-card__detail">
          <dt>Responsável</dt>
          <dd>
            <People responsible={task.responsavel} team={task.equipe} />
          </dd>
        </div>
        {task.loja && (
          <div className="task-card__detail">
            <dt>Loja</dt>
            <dd>{task.loja}</dd>
          </div>
        )}
        {!isOpen && (
          <div className="task-card__detail">
            <dt>Última atividade</dt>
            <dd>{formatDate(task.atualizadoEm)}</dd>
          </div>
        )}
      </dl>

      <Progress done={task.progresso.concluidas} total={task.progresso.total} />
    </li>
  )
}
