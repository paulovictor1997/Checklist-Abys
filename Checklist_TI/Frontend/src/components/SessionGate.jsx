import { FiWifiOff } from 'react-icons/fi'
import { useAuth } from '../hooks/useAuth'
import { Button } from './Button'
import { Loading } from './Loading'
import '../styles/session-gate.css'

// Holds the screens until we know whether there is a session,
// so a logged user never sees the login page blink on startup.
export function SessionGate({ children }) {
  const { status, retry } = useAuth()

  if (status === 'loading') {
    return <Loading fullScreen label="Carregando o Checklist TI…" />
  }

  if (status === 'error') {
    return (
      <main className="session-gate">
        <div className="session-gate__card" role="alert">
          <FiWifiOff aria-hidden="true" className="session-gate__icon" />
          <h1 className="session-gate__title">Servidor indisponível</h1>
          <p className="session-gate__text">
            Não foi possível falar com o servidor do Checklist TI. Verifique a conexão com a rede
            interna e tente novamente.
          </p>
          <Button onClick={retry}>Tentar novamente</Button>
        </div>
      </main>
    )
  }

  return children
}
