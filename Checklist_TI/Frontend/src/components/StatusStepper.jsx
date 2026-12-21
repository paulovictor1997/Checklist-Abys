import { FiCheck } from 'react-icons/fi'
import { STATUS, STATUS_LABELS } from '../constants/tasks'
import { Spinner } from './Spinner'
import '../styles/status-stepper.css'

// The flow of the documentation: A fazer → Em andamento → Concluída. It can go back.
const FLOW = [STATUS.TODO, STATUS.IN_PROGRESS, STATUS.DONE]

// "Status em etapas" of the task page. Whoever can edit clicks a step to move the task
// there; for the Consulta profile it is only information.
// pendingStatus: the step being saved (shows the waiting indicator).
export function StatusStepper({ status, canChange, disabled, pendingStatus, onChange }) {
  const currentIndex = FLOW.indexOf(status)

  return (
    <ol className="status-stepper" aria-label="Status da tarefa">
      {FLOW.map((step, index) => {
        const isCurrent = step === status
        const reached = index <= currentIndex
        const className = [
          'status-stepper__step',
          reached && 'status-stepper__step--reached',
          isCurrent && 'status-stepper__step--current',
          `status-stepper__step--${step.toLowerCase()}`,
        ]
          .filter(Boolean)
          .join(' ')

        const marker = (
          <span className="status-stepper__marker" aria-hidden="true">
            {pendingStatus === step ? <Spinner /> : reached && index < currentIndex ? <FiCheck /> : index + 1}
          </span>
        )

        return (
          <li key={step} className={className} aria-current={isCurrent ? 'step' : undefined}>
            {canChange && !isCurrent ? (
              <button
                type="button"
                className="status-stepper__control"
                disabled={disabled}
                onClick={() => onChange(step)}
              >
                {marker}
                <span className="status-stepper__label">
                  <span className="visually-hidden">Mudar o status para </span>
                  {STATUS_LABELS[step]}
                </span>
              </button>
            ) : (
              <span className="status-stepper__control">
                {marker}
                <span className="status-stepper__label">
                  {STATUS_LABELS[step]}
                  {isCurrent && <span className="visually-hidden"> (status atual)</span>}
                </span>
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
