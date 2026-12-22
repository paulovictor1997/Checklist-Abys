import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

// Open/closed state of a menu that drops from a button. It closes when a link is
// followed, with a click outside or with Esc (the focus then goes back to the button).
// containerRef goes on the element that holds both the button and the menu.
export function useDropdown() {
  const { key } = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  const [openedAt, setOpenedAt] = useState(key)
  const containerRef = useRef(null)
  const triggerRef = useRef(null)

  // Every navigation has its own key, even to the page already open
  // (adjusting state during render, no effect needed).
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
