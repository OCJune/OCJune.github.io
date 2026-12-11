import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { useEffect } from 'react'
import { setSearchOpen } from '../components/search-store'
import { StateView } from '../components/StateView'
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

/** 글 데이터를 불러오지 못했을 때 (네트워크 오류, 배포 중 파일 교체 등) */
export function ErrorPage({ error }: ErrorComponentProps) {
  const router = useRouter()
  const queryErrorBoundary = useQueryErrorResetBoundary()

  useEffect(() => {
    setDocumentTitle('글을 불러오지 못했어요')
    // 오류 화면이 뜨면 Query의 오류 상태를 풀어 두어야 다시 시도할 때 새로 요청해요.
    queryErrorBoundary.reset()
  }, [queryErrorBoundary])

  if (import.meta.env.DEV) console.error(error)

  return (
    <div className="container">
      <StateView
        type="error"
        title="글을 불러오지 못했어요"
        description={'일시적인 문제일 수 있어요.\n잠시 후 다시 시도해 주세요.'}
        actions={
          <>
            <button type="button" className="button" data-variant="primary" onClick={() => void router.invalidate()}>
              다시 시도
            </button>
            <Link to="/" className="button" data-variant="secondary">
              홈으로
            </Link>
          </>
        }
      />
    </div>
  )
}
