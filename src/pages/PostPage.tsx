import { useSuspenseQuery } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { ArrowLeftIcon, ArrowRightIcon } from '../components/Icons'
import { PostBody } from '../components/PostBody'
import { TagList } from '../components/Tag'
import { useThrottledScroll } from '../hooks/useThrottledScroll'
import { formatDate, setDocumentTitle, toKstDate } from '../lib/format'
import { postQuery } from '../lib/queries'

function ReadingProgress({ target }: { target: RefObject<HTMLElement | null> }) {
  const [progress, setProgress] = useState(0)
  // 읽은 정도는 스크롤 이벤트를 50ms 간격으로 줄여서 계산해요.
  useThrottledScroll(() => {
    const el = target.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const total = rect.height - window.innerHeight * 0.6
    const read = Math.min(Math.max(-rect.top + window.innerHeight * 0.2, 0), Math.max(total, 1))
    setProgress(total > 0 ? read / total : 1)
  }, 50)
  return <div className="reading-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
}

const postRouteApi = getRouteApi('/posts/$slug')

/** 글 페이지는 처음 열 때 따로 불러와요. (router.tsx의 lazyRouteComponent) */
export function PostRoute() {
  const { slug } = postRouteApi.useParams()
  return <PostPage slug={slug} />
}

export function PostPage({ slug }: { slug: string }) {
  const { data: post } = useSuspenseQuery(postQuery(slug))
  const articleRef = useRef<HTMLElement>(null)

  useEffect(() => {
    setDocumentTitle(post.title)
  }, [post.title])

  return (
    <>
      <ReadingProgress target={articleRef} />
      <article className="container" ref={articleRef}>
        <header className="post-header">
          {post.tags.length > 0 && <TagList tags={post.tags} linked />}
          <h1 className="post-header__title">{post.title}</h1>
          {post.description && <p className="post-header__desc">{post.description}</p>}
          <p className="post-header__meta">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            {post.edited && (
              <>
                <span aria-hidden="true"> · </span>
                수정 <time dateTime={post.updated}>{formatDate(toKstDate(post.updated))}</time>
              </>
            )}
          </p>
        </header>

        <PostBody key={post.slug} html={post.html} />

        {(post.prev || post.next) && (
          <nav className="post-nav" aria-label="다른 글">
            {post.prev && (
              <Link to="/posts/$slug" params={{ slug: post.prev.slug }} className="post-nav__item" data-dir="prev">
                <span className="post-nav__label">
                  <ArrowLeftIcon size={14} /> 이전 글
                </span>
                <span className="post-nav__title">{post.prev.title}</span>
              </Link>
            )}
            {post.next && (
              <Link to="/posts/$slug" params={{ slug: post.next.slug }} className="post-nav__item" data-dir="next">
                <span className="post-nav__label">
                  다음 글 <ArrowRightIcon size={14} />
                </span>
                <span className="post-nav__title">{post.next.title}</span>
              </Link>
            )}
          </nav>
        )}
      </article>
    </>
  )
}
