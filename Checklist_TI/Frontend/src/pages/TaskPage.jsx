import { useParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import '../styles/page.css'

// Task page (/tarefas/:taskNumber). Stage 8: status, description, steps, history with photos, details.
export function TaskPage() {
  const { taskNumber } = useParams()

  return (
    <section className="page">
      <PageHeader title={`Tarefa #${taskNumber}`} />
      <p className="page__placeholder">A página da tarefa chega na etapa 8.</p>
    </section>
  )
}
