import { Link } from 'react-router-dom'
import { FiPlus } from 'react-icons/fi'
import { PageHeader } from '../components/PageHeader'
import { CAN_EDIT_TASKS } from '../constants/roles'
import { useAuth } from '../hooks/useAuth'
import '../styles/page.css'

// Home page. Stage 8: status tabs, search, filters, sorting and the task list.
export function TasksPage() {
  const { user } = useAuth()
  const canCreate = CAN_EDIT_TASKS.includes(user.perfil)

  return (
    <section className="page">
      <PageHeader
        title="Tarefas"
        actions={
          canCreate && (
            <Link to="/tarefas/nova" className="page__action-link">
              <FiPlus aria-hidden="true" />
              Criar tarefa
            </Link>
          )
        }
      />
      <p className="page__placeholder">A lista de tarefas chega na etapa 8.</p>
    </section>
  )
}
