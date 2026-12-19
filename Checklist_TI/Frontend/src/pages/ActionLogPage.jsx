import { PageHeader } from '../components/PageHeader'
import '../styles/page.css'

// Administrador only. Stage 8: list of actions with date, user and description.
export function ActionLogPage() {
  return (
    <section className="page">
      <PageHeader title="Registro de ações" />
      <p className="page__placeholder">O registro de ações chega na etapa 8.</p>
    </section>
  )
}
