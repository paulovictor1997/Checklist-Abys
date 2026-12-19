import { Outlet } from 'react-router-dom'
import { THEMES } from '../contexts/theme-context'
import { useDocumentTheme } from '../hooks/useDocumentTheme'
import '../styles/public-layout.css'

// Login and password pages: no navbar, no theme button, always light.
export function PublicLayout() {
  useDocumentTheme(THEMES.LIGHT)

  return (
    <main className="public-layout">
      <Outlet />
    </main>
  )
}
