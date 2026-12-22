import { FiAlertTriangle, FiCheckSquare, FiFileText, FiKey, FiUsers } from 'react-icons/fi'
import { CRITICAL_ACTIONS, LOG_CATEGORY } from '../constants/action-log'
import '../styles/badges.css'

const ICONS = {
  [LOG_CATEGORY.ACCESS]: FiKey,
  [LOG_CATEGORY.TASKS]: FiCheckSquare,
  [LOG_CATEGORY.USERS]: FiUsers,
}

// Kind of action, in the color of its category (deleting and blocking in the error color).
export function ActionBadge({ action, name, category }) {
  const isCritical = CRITICAL_ACTIONS.includes(action)
  const Icon = isCritical ? FiAlertTriangle : (ICONS[category] ?? FiFileText)
  const tone = isCritical ? 'critical' : (category ?? 'other').toLowerCase()
  return (
    <span className={`badge action-badge--${tone}`}>
      <Icon aria-hidden="true" />
      {name}
    </span>
  )
}
