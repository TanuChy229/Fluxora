import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'

const KEY = 'fluxora-theme'
const listeners = new Set<() => void>()

function read(): Theme {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* storage unavailable */
  }
  return 'dark'
}

let current: Theme = read()

function apply(theme: Theme) {
  document.documentElement.classList.toggle('light', theme === 'light')
}

apply(current)

export function setTheme(theme: Theme) {
  current = theme
  apply(theme)
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((fn) => fn())
}

export function useTheme(): [Theme, () => void] {
  const theme = useSyncExternalStore<Theme>(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    () => current,
    () => 'dark',
  )
  return [theme, () => setTheme(theme === 'dark' ? 'light' : 'dark')]
}
