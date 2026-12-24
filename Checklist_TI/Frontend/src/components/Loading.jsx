import { Spinner } from './Spinner'
import '../styles/loading.css'

export function Loading({ label = 'Carregando…', fullScreen = false }) {
  return (
    <div className={fullScreen ? 'loading loading--full-screen' : 'loading'} role="status">
      <Spinner size="large" />
      <span className="loading__label">{label}</span>
    </div>
  )
}
