import { PageHeader } from '../components/PageHeader'
import '../styles/page.css'

// Administrador and Técnico only. Stage 8: form in sections (Identificação, Planejamento, Etapas).
export function NewTaskPage() {
  return (
    <section className="page">
      <PageHeader title="Nova tarefa" />
      <p className="page__placeholder">O formulário de nova tarefa chega na etapa 8.</p>
    </section>
  )
}
