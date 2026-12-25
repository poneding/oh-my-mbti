import { create } from 'zustand'

type Theme = 'system' | 'light' | 'dark'
const key = 'oh-mbti-theme'

function readTheme(): Theme {
  try {
    const value = localStorage.getItem(key)
    if (value === 'light' || value === 'dark') return value
  } catch { /* Storage is optional for the theme. */ }
  return 'system'
}

export const usePreferences = create<{ theme: Theme; setTheme: (theme: Theme) => void }>((set) => ({
  theme: readTheme(),
  setTheme(theme) {
    try { localStorage.setItem(key, theme) } catch { /* Apply the setting in memory. */ }
    set({ theme })
  },
}))
