import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { FeaturedCard, ArticleRow } from '../components/PostCards'
import { Pagination } from '../components/Pagination'
import { StateView } from '../components/StateView'
import { TagFilter } from '../components/TagFilter'
import { setDocumentTitle } from '../lib/format'
import { postIndexQuery } from '../lib/queries'

export const PAGE_SIZE = 10

/** 글 목록을 처음 불러오는 동안 보여주는 자리표시 */
export function HomeSkeleton() {
  return (
    <div className="container" aria-busy="true" aria-label="글 목록을 불러오는 중">
      <div className="skeleton" style={{ marginTop: 48, height: 220, borderRadius: 20 }} />
      <div className="skeleton" style={{ marginTop: 64, width: 140, height: 28 }} />
      <div style={{ marginTop: 32, display: 'grid', gap: 28 }}>
        {[88, 72, 80].map((w) => (
          <div key={w} style={{ display: 'grid', gap: 10 }}>
            <div className="skeleton" style={{ width: `${w}%`, height: 24 }} />
            <div className="skeleton" style={{ width: '95%', height: 18 }} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function HomePage({ tag, page = 1 }: { tag?: string; page?: number }) {
  const { data } = useSuspenseQuery(postIndexQuery)
  const filtered = tag ? data.posts.filter((p) => p.tags.some((t) => t.name === tag)) : data.posts
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(Math.max(1, page), totalPages)
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const latest = data.posts[0]
  const showFeatured = !tag && current === 1 && latest

  useEffect(() => {
    setDocumentTitle(tag ? `#${tag}` : undefined)
  }, [tag])

  // 발행된 글이 하나도 없으면 목록 대신 빈 상태 화면을 보여줘요.
  if (data.posts.length === 0) {
    return (
      <div className="container">
        <StateView type="empty" title="아직 발행된 글이 없어요" description={'첫 글을 준비하고 있어요.\n조금만 기다려 주세요.'} />
      </div>
    )
  }

  return (
    <div className="container">
      <h1 className="visually-hidden">mylog tech</h1>
      {showFeatured && <FeaturedCard post={latest} />}

      <section className="section" id="articles" aria-labelledby="articles-title">
        <h2 className="section__title" id="articles-title">
          {tag ? `#${tag}` : '전체 아티클'}
        </h2>
        <TagFilter tags={data.tags} total={data.posts.length} active={tag} />
        {visible.length > 0 ? (
          <ul className="article-list">
            {visible.map((post) => (
              <ArticleRow key={post.slug} post={post} />
            ))}
          </ul>
        ) : (
          // 주소의 태그에 해당하는 글이 없을 때 (태그 이름이 바뀌었거나 글이 내려간 경우)
          <StateView
            type="empty"
            as="h2"
            compact
            title={`‘${tag}’ 태그의 글이 없어요`}
            description="태그 이름이 바뀌었거나 글이 내려갔을 수 있어요."
            actions={
              <Link to="/" search={{}} className="button" data-variant="secondary">
                전체 글 보기
              </Link>
            }
          />
        )}
        <Pagination page={current} totalPages={totalPages} tag={tag} />
      </section>
    </div>
  )
}
