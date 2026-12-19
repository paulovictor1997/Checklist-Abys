import { PageHeader } from '../components/PageHeader'
import '../styles/page.css'

// "Alterar minha senha", for every logged user (POST /api/auth/alterar-senha). Form in stage 8.
export function ChangePasswordPage() {
  return (
    <section className="page">
      <PageHeader title="Alterar minha senha" />
      <p className="page__placeholder">O formulário de troca de senha chega na etapa 8.</p>
    </section>
  )
}
