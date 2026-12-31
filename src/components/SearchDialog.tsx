import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { PostSummary } from '../content-types'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { postIndexQuery, searchIndexQuery } from '../lib/queries'
import { CloseIcon, SearchIcon } from './Icons'
import { setSearchOpen } from './search-store'
import { TagList } from './Tag'

const normalize = (s: string) => s.toLowerCase().normalize('NFC')

/** body는 검색용 본문이에요. 아직 받는 중이면 빈 문자열이라 제목·태그·설명으로만 찾아요. */
function score(post: PostSummary, body: string, terms: string[]): number {
  const title = normalize(post.title)
  const desc = normalize(post.description)
  const tags = post.tags.map((t) => normalize(t.name)).join(' ')
  let total = 0
  for (const term of terms) {
    const s =
      (title.includes(term) ? 8 : 0) + (tags.includes(term) ? 5 : 0) + (desc.includes(term) ? 3 : 0) + (body.includes(term) ? 1 : 0)
    if (s === 0) return 0 // 모든 단어가 어딘가에 있어야 해요.
    total += s
  }
  return total
}

function highlight(text: string, terms: string[]): ReactNode {
  if (terms.length === 0) return text
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const parts = text.split(new RegExp(`(${escaped.join('|')})`, 'gi'))
  return parts.map((part, i) => (i % 2 === 1 ? <mark key={i}>{part}</mark> : part))
}

export function SearchDialog() {
  const { data } = useQuery(postIndexQuery)
  // 본문(search.json)은 검색창을 처음 열 때 받아요. 받는 동안에는 제목·태그·설명으로만 찾아요.
  const { data: bodies, isPending: bodiesPending, isError: bodiesError } = useQuery(searchIndexQuery)
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  // 글자를 칠 때마다가 아니라 입력이 150ms 멈췄을 때 검색해요.
  const debouncedQuery = useDebouncedValue(query.trim(), 150)
  const terms = normalize(debouncedQuery).split(/\s+/).filter(Boolean)
  const posts = data?.posts ?? []
  const results =
    terms.length === 0
      ? posts.slice(0, 5)
      : posts
          .map((p) => ({ p, s: score(p, bodies?.get(p.slug) ?? '', terms) }))
          .filter((r) => r.s > 0)
          .sort((a, b) => b.s - a.s)
          .map((r) => r.p)
  const activeIndex = Math.min(active, Math.max(results.length - 1, 0))

  useEffect(() => {
    inputRef.current?.focus()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const close = () => setSearchOpen(false)

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((activeIndex + 1) % Math.max(results.length, 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((activeIndex - 1 + results.length) % Math.max(results.length, 1))
    } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      const target = results[activeIndex]
      if (target) {
        e.preventDefault()
        close()
        void navigate({ to: '/posts/$slug', params: { slug: target.slug } })
      }
    }
  }

  const isPending = query.trim() !== debouncedQuery

  return (
    <div className="search-dialog" role="dialog" aria-modal="true" aria-label="글 검색" onKeyDown={onKeyDown}>
      <div className="search-dialog__scrim" onClick={close} />
      <div className="search-dialog__panel">
        <div className="search-dialog__field">
          <SearchIcon size={20} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            placeholder="제목, 태그, 내용으로 검색"
            aria-label="검색어"
            aria-controls="search-results"
            aria-activedescendant={results[activeIndex] ? `search-result-${activeIndex}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" className="icon-button" onClick={close} aria-label="검색 닫기">
            <CloseIcon />
          </button>
        </div>

        <div className="search-dialog__body" ref={listRef}>
          {results.length > 0 ? (
            <>
              <p className="search-dialog__hint">
                {terms.length === 0
                  ? '최근 글'
                  : `검색 결과 ${results.length}개${bodiesPending ? ' · 본문 불러오는 중' : bodiesError ? ' · 본문 제외' : ''}`}
              </p>
              <div id="search-results" role="listbox" aria-label="검색 결과" aria-busy={isPending}>
                {results.map((post, i) => (
                  <Link
                    key={post.slug}
                    id={`search-result-${i}`}
                    role="option"
                    aria-selected={i === activeIndex}
                    className="search-result"
                    to="/posts/$slug"
                    params={{ slug: post.slug }}
                    onClick={close}
                    onMouseMove={() => setActive(i)}
                  >
                    <p className="search-result__title">{highlight(post.title, terms)}</p>
                    {post.description && <p className="search-result__desc">{highlight(post.description, terms)}</p>}
                    {post.tags.length > 0 && <TagList tags={post.tags} />}
                  </Link>
                ))}
              </div>
            </>
          ) : (
            !isPending &&
            (posts.length === 0 ? (
              // 발행된 글이 없으면 검색어와 상관없이 같은 안내를 보여줘요. (목록을 아직 못 불러온 경우 포함)
              <div className="search-dialog__empty">
                <strong>{data ? '아직 발행된 글이 없어요' : '글 목록을 불러오지 못했어요'}</strong>
                {data ? '첫 글이 올라오면 여기서 찾을 수 있어요.' : '잠시 후 다시 열어 보세요.'}
              </div>
            ) : bodiesPending ? (
              <div className="search-dialog__empty">
                <strong>본문에서 찾는 중이에요</strong>
                잠시만 기다려 주세요.
              </div>
            ) : (
              <div className="search-dialog__empty">
                <strong>‘{debouncedQuery}’에 맞는 글이 없어요</strong>
                {bodiesError
                  ? '본문을 불러오지 못해서 제목·태그·설명에서만 찾았어요.'
                  : '다른 단어로 검색하거나 태그 이름으로 찾아보세요.'}
              </div>
            ))
          )}
        </div>

        <div className="search-dialog__footer" aria-hidden="true">
          <span>
            <kbd className="kbd">↑</kbd>
            <kbd className="kbd">↓</kbd> 이동
          </span>
          <span>
            <kbd className="kbd">Enter</kbd> 열기
          </span>
          <span>
            <kbd className="kbd">Esc</kbd> 닫기
          </span>
        </div>
      </div>
    </div>
  )
}
