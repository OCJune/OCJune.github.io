import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

const listeners = new Set<() => void>()

const read = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

function apply(theme: Theme, persist: boolean) {
  document.documentElement.dataset.theme = theme
  if (persist) localStorage.setItem('theme', theme)
  listeners.forEach((l) => l())
}

// 사용자가 직접 고르지 않았다면 OS 설정을 따라가요.
if (typeof window !== 'undefined') {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!localStorage.getItem('theme')) apply(e.matches ? 'dark' : 'light', false)
  })
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, read, () => 'light' as Theme)
  const toggle = () => apply(theme === 'dark' ? 'light' : 'dark', true)
  return { theme, toggle }
}
