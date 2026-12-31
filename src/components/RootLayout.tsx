import { Outlet } from '@tanstack/react-router'
import { lazy, Suspense, useEffect } from 'react'
import { Footer } from './Footer'
import { Header } from './Header'
import { setSearchOpen, useSearchOpen } from './search-store'

// 검색창 코드는 첫 화면 묶음에서 빼고 따로 받아요.
// 받아 둔 뒤에는 Suspense 없이 바로 그려요. Suspense를 거치면 React가 약 300ms 뒤에 보여줘서, 열자마자 친 글자가 사라져요.
let LoadedSearchDialog: typeof import('./SearchDialog').SearchDialog | undefined
const loadSearchDialog = () =>
  import('./SearchDialog').then((m) => {
    LoadedSearchDialog = m.SearchDialog
    return { default: m.SearchDialog }
  })
const LazySearchDialog = lazy(loadSearchDialog)

export function RootLayout() {
  const searchOpen = useSearchOpen()

  // 첫 화면을 그린 뒤 한가할 때 검색창 코드를 미리 받아 둬요.
  useEffect(() => {
    const prefetch = () => void loadSearchDialog().catch(() => undefined)
    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(prefetch, { timeout: 3000 })
      return () => cancelIdleCallback(id)
    }
    const id = setTimeout(prefetch, 1500)
    return () => clearTimeout(id)
  }, [])

  // ⌘K / Ctrl+K, 또는 입력 중이 아닐 때 "/"로 검색창을 열어요.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest('input, textarea, [contenteditable="true"]')
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      } else if (e.key === '/' && !typing) {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <a className="skip-link" href="#main">
        본문으로 건너뛰기
      </a>
      <Header />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
      {searchOpen &&
        (LoadedSearchDialog ? (
          <LoadedSearchDialog />
        ) : (
          <Suspense fallback={null}>
            <LazySearchDialog />
          </Suspense>
        ))}
    </>
  )
}
