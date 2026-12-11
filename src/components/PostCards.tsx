import { Link } from '@tanstack/react-router'
import type { PostSummary } from '../content-types'
import { formatDate } from '../lib/format'
import { ArrowRightIcon } from './Icons'
import { TagList } from './Tag'

export function FeaturedCard({ post }: { post: PostSummary }) {
  return (
    <Link to="/posts/$slug" params={{ slug: post.slug }} className="featured">
      <div className="tag-list">
        <span className="badge-latest">최신 글</span>
        <TagList tags={post.tags} />
      </div>
      <h2 className="featured__title">{post.title}</h2>
      {post.description && <p className="featured__desc">{post.description}</p>}
      <div className="featured__meta">
        <time dateTime={post.date}>{formatDate(post.date)}</time>
        <span className="featured__cta">
          읽으러 가기 <ArrowRightIcon size={16} />
        </span>
      </div>
    </Link>
  )
}

export function ArticleRow({ post, headingLevel = 3 }: { post: PostSummary; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <li className="article-row">
      <Link to="/posts/$slug" params={{ slug: post.slug }} className="article-row__link">
        <div className="article-row__meta">
          <TagList tags={post.tags} />
          <time dateTime={post.date}>{formatDate(post.date)}</time>
        </div>
        <Heading className="article-row__title">{post.title}</Heading>
        {post.description && <p className="article-row__desc">{post.description}</p>}
      </Link>
    </li>
  )
}
