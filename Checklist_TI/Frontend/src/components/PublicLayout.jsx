import { Outlet } from 'react-router-dom'
import { THEMES } from '../contexts/theme-context'
import { useDocumentTheme } from '../hooks/useDocumentTheme'
import { Footer } from './Footer'
import '../styles/public-layout.css'

export function PublicLayout() {
  useDocumentTheme(THEMES.LIGHT)

  return (
    <div className="public-layout">
      <main className="public-layout__main">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
