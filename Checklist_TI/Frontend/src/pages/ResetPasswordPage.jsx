import { Link } from 'react-router-dom'
import '../styles/auth-card.css'

// Page of the recovery email link (/redefinir-senha?token=...). Open to anyone with the link.
// Stage 8 builds the form.
export function ResetPasswordPage() {
  return (
    <section className="auth-card">
      <header className="auth-card__header">
        <h1 className="auth-card__title">Criar nova senha</h1>
      </header>
      <p className="auth-card__placeholder">O formulário desta tela chega na etapa 8.</p>
      <Link to="/login" className="auth-card__link">
        Voltar para o login
      </Link>
    </section>
  )
}
