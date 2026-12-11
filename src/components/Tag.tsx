import { Link } from '@tanstack/react-router'
import type { Tag as TagType } from '../content-types'

export function Tag({ tag, linked = false }: { tag: TagType; linked?: boolean }) {
  if (!linked) {
    return (
      <span className="tag" data-tone={tag.tone}>
        {tag.name}
      </span>
    )
  }
  return (
    <Link to="/" search={{ tag: tag.name }} hash="articles" className="tag" data-tone={tag.tone}>
      {tag.name}
    </Link>
  )
}

export function TagList({ tags, linked }: { tags: TagType[]; linked?: boolean }) {
  return (
    <div className="tag-list">
      {tags.map((t) => (
        <Tag key={t.name} tag={t} linked={linked} />
      ))}
    </div>
  )
}
