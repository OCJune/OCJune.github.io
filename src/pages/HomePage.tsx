import { useSuspenseQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { FeaturedCard, ArticleRow } from '../components/PostCards'
import { Pagination } from '../components/Pagination'
import { TagFilter } from '../components/TagFilter'
import { setDocumentTitle } from '../lib/format'
import { postIndexQuery } from '../lib/queries'

export const PAGE_SIZE = 10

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
          <div className="empty">
            <p className="empty__title">아직 글이 없어요</p>
            <p>{tag ? '다른 태그를 골라 보세요.' : '노션에서 글을 발행하면 여기에 보여요.'}</p>
          </div>
        )}
        <Pagination page={current} totalPages={totalPages} tag={tag} />
      </section>
    </div>
  )
}
