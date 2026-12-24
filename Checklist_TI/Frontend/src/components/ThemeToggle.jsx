import { FiMoon, FiSun } from 'react-icons/fi'
import { THEMES } from '../contexts/theme-context'
import { useTheme } from '../hooks/useTheme'
import '../styles/theme-toggle.css'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const goesDark = theme === THEMES.LIGHT
  const Icon = goesDark ? FiMoon : FiSun

  return (
    <button type="button" className="theme-toggle" onClick={toggleTheme}>
      <Icon aria-hidden="true" className="theme-toggle__icon" />
      <span>{goesDark ? 'Modo escuro' : 'Modo claro'}</span>
    </button>
  )
}
