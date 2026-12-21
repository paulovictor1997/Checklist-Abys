import { useEffect, useRef } from 'react'
import { FiArrowDown, FiArrowUp, FiPlus, FiTrash2 } from 'react-icons/fi'
import { newStep, stepInputId } from '../utils/steps'
import { Button } from './Button'
import '../styles/steps-editor.css'

// List of steps typed one per line. Enter adds a line below, Backspace on an empty
// line removes it. Blank lines are ignored when saving.
// steps: [{ key, text }]; onChange receives the new array.
export function StepsEditor({ steps, onChange, maxSteps, maxLength }) {
  // The line to focus after the next render (a new line, or the one above a removed line).
  const focusKey = useRef(null)
  useEffect(() => {
    if (focusKey.current === null) return
    document.getElementById(stepInputId(focusKey.current))?.focus()
    focusKey.current = null
  })

  const full = steps.length >= maxSteps

  function setText(index, text) {
    onChange(steps.map((step, i) => (i === index ? { ...step, text } : step)))
  }

  function add(afterIndex = steps.length - 1) {
    if (full) return
    const step = newStep()
    focusKey.current = step.key
    onChange([...steps.slice(0, afterIndex + 1), step, ...steps.slice(afterIndex + 1)])
  }

  function remove(index) {
    const next = steps.filter((_, i) => i !== index)
    // Keep at least one (empty) line to type in.
    const result = next.length ? next : [newStep()]
    focusKey.current = result[Math.max(index - 1, 0)].key
    onChange(result)
  }

  function move(index, offset) {
    const target = index + offset
    const next = [...steps]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  function handleKeyDown(event, index) {
    if (event.key === 'Enter') {
      // Enter adds the next step instead of sending the form.
      event.preventDefault()
      add(index)
    } else if (event.key === 'Backspace' && steps[index].text === '' && steps.length > 1) {
      event.preventDefault()
      remove(index)
    }
  }

  return (
    <div className="steps-editor">
      <ol className="steps-editor__list">
        {steps.map((step, index) => {
          const number = index + 1
          return (
            <li key={step.key} className="steps-editor__item">
              <span className="steps-editor__number" aria-hidden="true">
                {number}.
              </span>
              <input
                id={stepInputId(step.key)}
                className="form-field__input steps-editor__input"
                aria-label={`Etapa ${number}`}
                placeholder={index === 0 ? 'Ex.: Fazer o backup da configuração' : ''}
                maxLength={maxLength}
                value={step.text}
                onChange={(event) => setText(index, event.target.value)}
                onKeyDown={(event) => handleKeyDown(event, index)}
              />
              <div className="steps-editor__tools">
                <button
                  type="button"
                  className="steps-editor__tool"
                  aria-label={`Subir a etapa ${number}`}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <FiArrowUp aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="steps-editor__tool"
                  aria-label={`Descer a etapa ${number}`}
                  disabled={index === steps.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <FiArrowDown aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="steps-editor__tool steps-editor__tool--remove"
                  aria-label={`Remover a etapa ${number}`}
                  disabled={steps.length === 1 && step.text === ''}
                  onClick={() => remove(index)}
                >
                  <FiTrash2 aria-hidden="true" />
                </button>
              </div>
            </li>
          )
        })}
      </ol>

      <div className="steps-editor__footer">
        <Button variant="secondary" disabled={full} onClick={() => add()}>
          <FiPlus aria-hidden="true" />
          Adicionar etapa
        </Button>
        <p className="form-field__help">
          {full
            ? `Limite de ${maxSteps} etapas na criação.`
            : 'Enter também adiciona a próxima etapa. Linhas em branco são ignoradas.'}
        </p>
      </div>
    </div>
  )
}
