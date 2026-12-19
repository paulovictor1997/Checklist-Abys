import { useLayoutEffect } from 'react'

// Paints the page with a theme (the data-theme attribute switches the CSS variables).
// Layout effect: runs before the browser draws, so the wrong theme never shows up.
export function useDocumentTheme(theme) {
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])
}
