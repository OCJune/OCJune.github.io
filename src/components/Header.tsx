import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useTheme } from '../hooks/useTheme'
import { useThrottledScroll } from '../hooks/useThrottledScroll'
import { LogoMark, MoonIcon, SearchIcon, SunIcon } from './Icons'
import { setSearchOpen } from './search-store'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="mylog tech 홈">
      <LogoMark />
      <span>
        mylog <span className="logo__tech">tech</span>
      </span>
    </Link>
  )
}

export function Header() {
  const { theme, toggle } = useTheme()
  const [scrolled, setScrolled] = useState(false)
  // 스크롤할 때마다가 아니라 100ms에 한 번만 그림자 여부를 계산해요.
  useThrottledScroll(() => setScrolled(window.scrollY > 8), 100)

  return (
    <header className="site-header" data-scrolled={scrolled}>
      <div className="container site-header__inner">
        <Logo />
        <div className="header-actions">
          <button type="button" className="search-trigger" onClick={() => setSearchOpen(true)} aria-label="글 검색">
            <SearchIcon />
            <span className="search-trigger__label">검색</span>
            <kbd className="kbd">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
          </button>
          <button
            type="button"
            className="icon-button"
            data-variant="filled"
            onClick={toggle}
            aria-label={theme === 'dark' ? '라이트 모드로 바꾸기' : '다크 모드로 바꾸기'}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </div>
    </header>
  )
}
