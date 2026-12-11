import { useSyncExternalStore } from 'react'

// 헤더 버튼, 단축키, 빈 화면 등 여러 곳에서 검색창을 열 수 있어서 작은 전역 상태로 둬요.
let open = false
const listeners = new Set<() => void>()

export function setSearchOpen(next: boolean) {
  if (open === next) return
  open = next
  listeners.forEach((l) => l())
}

export function useSearchOpen() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => open,
    () => false,
  )
}
