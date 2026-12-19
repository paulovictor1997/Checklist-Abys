import { FiMoon, FiSun } from 'react-icons/fi'
import { THEMES } from '../contexts/theme-context'
import { useTheme } from '../hooks/useTheme'
import '../styles/theme-toggle.css'

// The label names the theme the button switches TO, as the documentation asks.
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
