import { useState } from 'react'
import {
  FiCheckSquare,
  FiEdit2,
  FiMessageSquare,
  FiPlusCircle,
  FiRefreshCw,
  FiRotateCcw,
  FiSlash,
} from 'react-icons/fi'
import { formatDateTime } from '../utils/dates'
import { PhotoViewer } from './PhotoViewer'
import '../styles/task-history.css'

// One icon and one name for each kind of entry (backend, enum TipoAtualizacao).
const KINDS = {
  CRIADA: { icon: FiPlusCircle, label: 'Criação' },
  NOTA: { icon: FiMessageSquare, label: 'Atualização' },
  STATUS: { icon: FiRefreshCw, label: 'Status' },
  ETAPA: { icon: FiCheckSquare, label: 'Etapas' },
  EDICAO: { icon: FiEdit2, label: 'Edição' },
  DESCARTE: { icon: FiSlash, label: 'Descarte' },
  REABERTURA: { icon: FiRotateCcw, label: 'Reabertura' },
}

// History of the task, newest first: who did what and when, with the photos.
// The backend never edits or deletes it while the task exists.
// `children` (the "Registrar andamento" form) goes above the list.
export function TaskHistory({ entries, children }) {
  const [viewer, setViewer] = useState(null) // { entry, index }

  return (
    <section className="task-section" aria-labelledby="task-history-title">
      <div className="task-section__header">
        <h2 id="task-history-title" className="task-section__title">
          Histórico
        </h2>
      </div>

      {children}

      {entries.length === 0 && <p className="task-section__empty">Nada registrado ainda.</p>}

      <ol className="task-history">
        {entries.map((entry) => {
          const kind = KINDS[entry.tipo] ?? KINDS.NOTA
          const Icon = kind.icon
          const when = formatDateTime(entry.criadoEm)
          return (
            <li key={entry.id} className={`task-history__entry task-history__entry--${entry.tipo.toLowerCase()}`}>
              <span className="task-history__icon" aria-hidden="true">
                <Icon />
              </span>
              <div className="task-history__content">
                <p className="task-history__meta">
                  <span className="task-history__author">{entry.autor.nome}</span>
                  <span className="task-history__kind">{kind.label}</span>
                  <time dateTime={entry.criadoEm}>{when}</time>
                </p>
                <p className="task-history__text">{entry.texto}</p>
                {entry.fotos.length > 0 && (
                  <ul className="task-history__photos" aria-label={`Fotos da atualização de ${when}`}>
                    {entry.fotos.map((photo, index) => (
                      <li key={photo.id}>
                        <button
                          type="button"
                          className="task-history__photo"
                          aria-label={`Ver a foto ${index + 1} de ${entry.fotos.length}`}
                          onClick={() => setViewer({ entry, index })}
                        >
                          <img src={photo.url} alt="" loading="lazy" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          )
        })}
      </ol>

      {viewer && (
        <PhotoViewer
          photos={viewer.entry.fotos}
          startIndex={viewer.index}
          caption={`Enviada por ${viewer.entry.autor.nome} em ${formatDateTime(viewer.entry.criadoEm)}.`}
          onClose={() => setViewer(null)}
        />
      )}
    </section>
  )
}
