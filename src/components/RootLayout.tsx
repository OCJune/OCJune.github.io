import { Outlet } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Footer } from './Footer'
import { Header } from './Header'
import { SearchDialog } from './SearchDialog'
import { setSearchOpen, useSearchOpen } from './search-store'

export function RootLayout() {
  const searchOpen = useSearchOpen()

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
      {searchOpen && <SearchDialog />}
    </>
  )
}
