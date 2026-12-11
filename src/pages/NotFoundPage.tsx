import { Link, type ErrorComponentProps } from '@tanstack/react-router'
import { useEffect } from 'react'
import { setSearchOpen } from '../components/search-store'
import { setDocumentTitle } from '../lib/format'

export function NotFoundPage() {
  useEffect(() => {
    setDocumentTitle('페이지를 찾을 수 없어요')
  }, [])

  return (
    <div className="container not-found">
      <p className="not-found__code" aria-hidden="true">
        404
      </p>
      <h1>페이지를 찾을 수 없어요</h1>
      <p>주소가 바뀌었거나 글이 내려갔을 수 있어요.</p>
      <div className="not-found__actions">
        <Link to="/" className="button" data-variant="primary">
          홈으로 가기
        </Link>
        <button type="button" className="button" data-variant="secondary" onClick={() => setSearchOpen(true)}>
          글 검색하기
        </button>
      </div>
    </div>
  )
}

export function ErrorPage({ error, reset }: ErrorComponentProps) {
  return (
    <div className="container not-found">
      <h1>문제가 생겼어요</h1>
      <p>{(error instanceof Error && error.message) || '잠시 후 다시 시도해 주세요.'}</p>
      <div className="not-found__actions">
        <button type="button" className="button" data-variant="primary" onClick={reset}>
          다시 시도
        </button>
        <Link to="/" className="button" data-variant="secondary">
          홈으로 가기
        </Link>
      </div>
    </div>
  )
}
