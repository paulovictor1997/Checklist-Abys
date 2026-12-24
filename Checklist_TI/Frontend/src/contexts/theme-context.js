import { createContext } from 'react'

export const THEME_STORAGE_KEY = 'portal-tema'
export const THEMES = { LIGHT: 'light', DARK: 'dark' }

export const ThemeContext = createContext(null)
