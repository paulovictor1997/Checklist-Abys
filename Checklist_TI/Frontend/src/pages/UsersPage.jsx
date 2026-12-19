import { PageHeader } from '../components/PageHeader'
import '../styles/page.css'

// Administrador only. Stage 8: user list, actions and new user form.
export function UsersPage() {
  return (
    <section className="page">
      <PageHeader title="Usuários" />
      <p className="page__placeholder">A gestão de usuários chega na etapa 8.</p>
    </section>
  )
}
