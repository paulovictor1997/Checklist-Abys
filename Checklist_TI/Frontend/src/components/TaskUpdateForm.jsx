import { useEffect, useRef, useState } from 'react'
import { FiAlertCircle, FiCamera, FiX } from 'react-icons/fi'
import { NOTE_MAX_LENGTH, PHOTO_LIMITS } from '../constants/tasks'
import { useFileDrop } from '../hooks/useFileDrop'
import { useLeaveWarning } from '../hooks/useLeaveWarning'
import { Button } from './Button'
import '../styles/task-update-form.css'

let lastPhotoKey = 0

export function TaskUpdateForm({ disabled, onSubmit }) {
  const [text, setText] = useState('')
  const [photos, setPhotos] = useState([])
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const fileInput = useRef(null)
  const formRef = useRef(null)

  const photosRef = useRef(photos)
  useEffect(() => {
    photosRef.current = photos
  }, [photos])
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), [])

  useLeaveWarning(Boolean(text.trim() || photos.length) && !sending)

  function addFiles(fileList) {
    const problems = []
    const added = []
    for (const file of fileList) {
      if (!PHOTO_LIMITS.types.includes(file.type)) {
        problems.push(`"${file.name}" não é uma imagem JPEG, PNG ou WebP.`)
      } else if (file.size > PHOTO_LIMITS.maxMegabytes * 1024 * 1024) {
        problems.push(`"${file.name}" passa de ${PHOTO_LIMITS.maxMegabytes} MB.`)
      } else if (photos.length + added.length >= PHOTO_LIMITS.perUpdate) {
        problems.push(`Cada atualização aceita no máximo ${PHOTO_LIMITS.perUpdate} fotos.`)
        break
      } else {
        lastPhotoKey += 1
        added.push({ key: lastPhotoKey, file, url: URL.createObjectURL(file) })
      }
    }
    setPhotos([...photos, ...added])
    setError(problems.join(' '))
  }

  const dragging = useFileDrop(formRef, { disabled: disabled || sending, onFiles: addFiles })

  function removePhoto(key) {
    const photo = photos.find((p) => p.key === key)
    URL.revokeObjectURL(photo.url)
    setPhotos(photos.filter((p) => p.key !== key))
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!text.trim() && photos.length === 0) {
      setError('Escreva o andamento ou adicione uma foto.')
      document.getElementById('update-text')?.focus()
      return
    }
    setSending(true)
    setError('')
    const failure = await onSubmit(
      text.trim(),
      photos.map((p) => p.file),
    )
    setSending(false)
    if (failure) {
      setError(failure)
      return
    }
    photos.forEach((p) => URL.revokeObjectURL(p.url))
    setPhotos([])
    setText('')
  }

  const full = photos.length >= PHOTO_LIMITS.perUpdate

  return (
    <form ref={formRef} className="task-update-form" onSubmit={handleSubmit} noValidate>
      <label htmlFor="update-text" className="form-field__label">
        Registrar andamento
      </label>
      <textarea
        id="update-text"
        className="form-field__input form-field__textarea task-update-form__text"
        rows={3}
        maxLength={NOTE_MAX_LENGTH}
        placeholder="O que foi feito, o que falta, algum problema encontrado…"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'update-error' : 'update-help'}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setError('')
        }}
      />

      {photos.length > 0 && (
        <ul className="task-update-form__photos" aria-label="Fotos escolhidas">
          {photos.map((photo, index) => (
            <li key={photo.key} className="task-update-form__photo">
              <img src={photo.url} alt={`Foto escolhida ${index + 1}`} />
              <button
                type="button"
                className="task-update-form__remove"
                aria-label={`Tirar a foto ${index + 1}`}
                disabled={sending}
                onClick={() => removePhoto(photo.key)}
              >
                <FiX aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {error ? (
        <p id="update-error" className="form-field__error" role="alert">
          <FiAlertCircle aria-hidden="true" />
          {error}
        </p>
      ) : (
        <p id="update-help" className="form-field__help">
          Até {PHOTO_LIMITS.perUpdate} fotos (JPEG, PNG ou WebP, até {PHOTO_LIMITS.maxMegabytes} MB cada). Com foto, o
          texto é opcional.
          <span className="task-update-form__drop-hint"> Você também pode arrastar as fotos para cá.</span>
        </p>
      )}

      <div className="task-update-form__actions">
        <input
          ref={fileInput}
          id="update-photos"
          type="file"
          accept={PHOTO_LIMITS.types.join(',')}
          multiple
          className="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            addFiles([...event.target.files])
            event.target.value = ''
          }}
        />
        <Button variant="secondary" disabled={disabled || sending || full} onClick={() => fileInput.current.click()}>
          <FiCamera aria-hidden="true" />
          {photos.length ? `Fotos (${photos.length})` : 'Adicionar fotos'}
        </Button>
        <Button type="submit" loading={sending} disabled={disabled && !sending}>
          {sending ? (photos.length ? 'Enviando fotos…' : 'Registrando…') : 'Registrar'}
        </Button>
      </div>

      {dragging && (
        <div className="task-update-form__drop" aria-hidden="true">
          <FiCamera />
          Solte as fotos aqui
        </div>
      )}
    </form>
  )
}
