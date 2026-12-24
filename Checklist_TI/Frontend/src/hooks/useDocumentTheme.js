import { useLayoutEffect } from 'react'

export function useDocumentTheme(theme) {
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])
}
