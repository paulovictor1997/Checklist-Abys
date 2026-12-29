import { useEffect, useEffectEvent, useState } from 'react'

export function useFileDrop(zoneRef, { disabled, onFiles }) {
  const [dragging, setDragging] = useState(false)

  const canDropAt = useEffectEvent((target) => !disabled && Boolean(zoneRef.current?.contains(target)))
  const deliver = useEffectEvent((files) => onFiles(files))

  useEffect(() => {
    let fromPage = false
    const hasFiles = (event) => Boolean(event.dataTransfer?.types.includes('Files'))

    function handleDragStart() {
      fromPage = true
    }

    function handleDragEnd() {
      fromPage = false
      setDragging(false)
    }

    function handleDragOver(event) {
      if (!hasFiles(event)) return
      event.preventDefault()
      const accepted = !fromPage && canDropAt(event.target)
      event.dataTransfer.dropEffect = accepted ? 'copy' : 'none'
      setDragging(accepted)
    }

    function handleDragLeave(event) {
      if (!event.relatedTarget) setDragging(false)
    }

    function handleDrop(event) {
      setDragging(false)
      if (!hasFiles(event)) return
      event.preventDefault()
      const files = [...event.dataTransfer.files]
      if (!fromPage && files.length > 0 && canDropAt(event.target)) deliver(files)
    }

    const listeners = {
      dragstart: handleDragStart,
      dragend: handleDragEnd,
      dragenter: handleDragOver,
      dragover: handleDragOver,
      dragleave: handleDragLeave,
      drop: handleDrop,
    }
    Object.entries(listeners).forEach(([name, listener]) => window.addEventListener(name, listener))
    return () => Object.entries(listeners).forEach(([name, listener]) => window.removeEventListener(name, listener))
  }, [])

  return dragging
}
