import { useCallback, useMemo, useState } from 'react'
import { THEME_STORAGE_KEY, THEMES, ThemeContext } from './theme-context'

function readStoredTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === THEMES.DARK ? THEMES.DARK : THEMES.LIGHT
  } catch {
    // localStorage unavailable (blocked by the browser): the system keeps working in light.
    return THEMES.LIGHT
  }
}

// Holds the user's chosen theme. It doesn't paint the page by itself: the layouts do,
// because login and password pages are always light (see hooks/useDocumentTheme.js).
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(readStoredTheme)

  const toggleTheme = useCallback(() => {
    const next = theme === THEMES.DARK ? THEMES.LIGHT : THEMES.DARK
    setTheme(next)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // Only a visual preference: if it can't be saved, it lasts until the page is reloaded.
    }
  }, [theme])

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
