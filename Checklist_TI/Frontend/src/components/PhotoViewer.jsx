import { useState } from 'react'
import { FiChevronLeft, FiChevronRight, FiExternalLink } from 'react-icons/fi'
import { Dialog } from './Dialog'
import '../styles/photo-viewer.css'

// Photos of one history entry in a large window, with "Anterior / Próxima"
// (also the arrow keys). photos: [{ id, url }]. caption: who sent them and when.
export function PhotoViewer({ photos, startIndex, caption, onClose }) {
  const [index, setIndex] = useState(startIndex)
  const photo = photos[index]
  const many = photos.length > 1

  function go(offset) {
    setIndex((current) => (current + offset + photos.length) % photos.length)
  }

  // Arrow keys anywhere in the window change the photo.
  function handleKeyDown(event) {
    if (!many) return
    if (event.key === 'ArrowRight') go(1)
    else if (event.key === 'ArrowLeft') go(-1)
  }

  return (
    <Dialog
      title={many ? `Foto ${index + 1} de ${photos.length}` : 'Foto'}
      size="wide"
      onClose={onClose}
      onKeyDown={handleKeyDown}
    >
      <div className="photo-viewer">
        <div className="photo-viewer__frame">
          <img key={photo.id} src={photo.url} alt={`Foto ${index + 1} de ${photos.length}. ${caption}`} />
        </div>
        <p className="photo-viewer__caption">{caption}</p>
        <div className="photo-viewer__actions">
          {many && (
            <>
              <button type="button" className="button button--secondary" onClick={() => go(-1)}>
                <FiChevronLeft aria-hidden="true" />
                Anterior
              </button>
              <button type="button" className="button button--secondary" onClick={() => go(1)}>
                Próxima
                <FiChevronRight aria-hidden="true" />
              </button>
            </>
          )}
          <a href={photo.url} target="_blank" rel="noreferrer" className="button button--secondary photo-viewer__open">
            <FiExternalLink aria-hidden="true" />
            Abrir em outra aba
          </a>
        </div>
      </div>
    </Dialog>
  )
}
