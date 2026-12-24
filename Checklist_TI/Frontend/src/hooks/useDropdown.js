import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

export function useDropdown() {
  const { key } = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  const [openedAt, setOpenedAt] = useState(key)
  const containerRef = useRef(null)
  const triggerRef = useRef(null)

  if (openedAt !== key) {
    setOpenedAt(key)
    setIsOpen(false)
  }

  useEffect(() => {
    if (!isOpen) return undefined
    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false)
    }
    function handleKeyDown(event) {
      if (event.key !== 'Escape') return
      setIsOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const toggle = () => setIsOpen((open) => !open)
  return { isOpen, toggle, containerRef, triggerRef }
}
