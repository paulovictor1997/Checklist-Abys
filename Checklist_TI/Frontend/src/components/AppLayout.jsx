import { Outlet } from 'react-router-dom'
import { useDocumentTheme } from '../hooks/useDocumentTheme'
import { useTheme } from '../hooks/useTheme'
import { Navbar } from './Navbar'
import '../styles/app-layout.css'

export function AppLayout() {
  const { theme } = useTheme()
  useDocumentTheme(theme)

  return (
    <>
      <Navbar />
      <main className="app-layout__main">
        <Outlet />
      </main>
    </>
  )
}
