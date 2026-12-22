import { Link, useLocation } from 'react-router-dom'
import { LOG_TARGET_TASK, TASK_DELETED } from '../constants/action-log'
import { addDays, dayInBrasilia, formatDay, formatTime, todayInBrasilia } from '../utils/dates'
import { ActionBadge } from './ActionBadge'
import '../styles/action-log-list.css'

// The entries come from the newest to the oldest, so each day is one run of them.
function groupByDay(entries) {
  const groups = []
  for (const entry of entries) {
    const day = dayInBrasilia(entry.criadoEm)
    if (groups.at(-1)?.day !== day) groups.push({ day, entries: [] })
    groups.at(-1).entries.push(entry)
  }
  return groups
}

function DayTitle({ day, today }) {
  const name = day === today ? 'Hoje' : day === addDays(today, -1) ? 'Ontem' : null
  if (!name) return formatDay(day)
  return (
    <>
      {name} <span className="action-log__date">{formatDay(day)}</span>
    </>
  )
}

// Link to the task of the entry, or a note when the task doesn't exist anymore.
function TaskLink({ entry, logSearch }) {
  const { acao, alvo } = entry
  if (alvo?.tipo !== LOG_TARGET_TASK) return null
  if (alvo.existe) {
    return (
      // The task page uses logSearch to offer the way back to this same list.
      <Link to={`/tarefas/${alvo.numero}`} state={{ logSearch }} className="action-log__link">
        Abrir tarefa #{alvo.numero}
      </Link>
    )
  }
  // The deletion entry already says it.
  if (acao === TASK_DELETED) return null
  return <span className="action-log__deleted">Tarefa excluída</span>
}

// Entries of the action log, split by day.
export function ActionLogList({ entries }) {
  const { search } = useLocation()
  const today = todayInBrasilia()

  return (
    <div className="action-log">
      {groupByDay(entries).map(({ day, entries: dayEntries }) => (
        <section key={day} aria-labelledby={`log-day-${day}`}>
          <h2 id={`log-day-${day}`} className="action-log__day">
            <DayTitle day={day} today={today} />
          </h2>
          <ul className="action-log__list">
            {dayEntries.map((entry) => (
              <li key={entry.id} className="action-log__entry" data-action={entry.acao}>
                <time dateTime={entry.criadoEm} className="action-log__time">
                  {formatTime(entry.criadoEm)}
                </time>
                <div className="action-log__badge">
                  <ActionBadge action={entry.acao} name={entry.acaoNome} category={entry.categoria} />
                </div>
                <div className="action-log__content">
                  <p className="action-log__description">{entry.descricao}</p>
                  <TaskLink entry={entry} logSearch={search} />
                </div>
                <p className="action-log__person">
                  <span className="visually-hidden">Por </span>
                  {entry.usuario.nome}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
