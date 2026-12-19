import { createContext } from 'react'

// Key and values defined in the documentation (also read by the script in index.html).
export const THEME_STORAGE_KEY = 'portal-tema'
export const THEMES = { LIGHT: 'light', DARK: 'dark' }

// Filled by ThemeProvider; read it with the useTheme hook.
export const ThemeContext = createContext(null)
