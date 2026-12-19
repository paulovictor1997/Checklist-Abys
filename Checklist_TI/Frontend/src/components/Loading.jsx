import { Spinner } from './Spinner'
import '../styles/loading.css'

// Waiting state for a whole page or area, with a text that screen readers announce.
export function Loading({ label = 'Carregando…', fullScreen = false }) {
  return (
    <div className={fullScreen ? 'loading loading--full-screen' : 'loading'} role="status">
      <Spinner size="large" />
      <span className="loading__label">{label}</span>
    </div>
  )
}
