import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import '../styles/page.css'

export function NotFoundPage() {
  return (
    <section className="page">
      <PageHeader title="Página não encontrada" description="O endereço acessado não existe." />
      <Link to="/" className="page__back-link">
        Voltar para as tarefas
      </Link>
    </section>
  )
}
