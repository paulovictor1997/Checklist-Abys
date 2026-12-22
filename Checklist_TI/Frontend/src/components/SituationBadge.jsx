import { FiCheckCircle, FiClock, FiLock, FiSlash } from 'react-icons/fi'
import { SITUATION, SITUATION_LABELS } from '../constants/users'
import '../styles/badges.css'

const ICONS = {
  [SITUATION.ACTIVE]: FiCheckCircle,
  [SITUATION.BLOCKED]: FiLock,
  [SITUATION.TEMPORARY]: FiClock,
  [SITUATION.EXPIRED]: FiClock,
  [SITUATION.INACTIVE]: FiSlash,
}

export function SituationBadge({ situation }) {
  const Icon = ICONS[situation]
  return (
    <span className={`badge situation-badge--${situation}`}>
      <Icon aria-hidden="true" />
      {SITUATION_LABELS[situation]}
    </span>
  )
}
