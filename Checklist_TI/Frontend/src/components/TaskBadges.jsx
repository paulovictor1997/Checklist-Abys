import {
  FiAlertTriangle,
  FiCheckCircle,
  FiChevronsDown,
  FiChevronsUp,
  FiCircle,
  FiMinus,
  FiPlayCircle,
} from 'react-icons/fi'
import { PRIORITY, PRIORITY_LABELS, STATUS, STATUS_LABELS } from '../constants/tasks'
import '../styles/badges.css'

const PRIORITY_ICONS = {
  [PRIORITY.HIGH]: FiChevronsUp,
  [PRIORITY.MEDIUM]: FiMinus,
  [PRIORITY.LOW]: FiChevronsDown,
}

const STATUS_ICONS = {
  [STATUS.TODO]: FiCircle,
  [STATUS.IN_PROGRESS]: FiPlayCircle,
  [STATUS.DONE]: FiCheckCircle,
}

export function PriorityBadge({ priority }) {
  const Icon = PRIORITY_ICONS[priority]
  return (
    <span className={`badge priority-badge priority-badge--${priority.toLowerCase()}`}>
      <Icon aria-hidden="true" />
      <span>
        <span className="visually-hidden">Prioridade </span>
        {PRIORITY_LABELS[priority]}
      </span>
    </span>
  )
}

export function StatusBadge({ status }) {
  const Icon = STATUS_ICONS[status]
  return (
    <span className={`badge status-badge status-badge--${status.toLowerCase()}`}>
      <Icon aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  )
}

export function LateBadge() {
  return (
    <span className="badge late-badge">
      <FiAlertTriangle aria-hidden="true" />
      Atrasada
    </span>
  )
}
