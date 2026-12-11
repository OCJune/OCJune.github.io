import { Link } from '@tanstack/react-router'
import { ChevronLeftIcon, ChevronRightIcon } from './Icons'

/** 현재 페이지 주변 5개를 보여줘요. */
function pageWindow(current: number, total: number, size = 5) {
  const start = Math.max(1, Math.min(current - Math.floor(size / 2), total - size + 1))
  return Array.from({ length: Math.min(size, total) }, (_, i) => start + i)
}

export function Pagination({ page, totalPages, tag }: { page: number; totalPages: number; tag?: string }) {
  if (totalPages <= 1) return null
  const search = (p: number) => ({ tag, page: p > 1 ? p : undefined })

  return (
    <nav className="pagination" aria-label="페이지">
      {page > 1 ? (
        <Link to="/" search={search(page - 1)} hash="articles" className="pagination__step" aria-label="이전 페이지">
          <ChevronLeftIcon size={16} />
        </Link>
      ) : (
        <span className="pagination__step" aria-disabled="true">
          <ChevronLeftIcon size={16} />
        </span>
      )}
      {pageWindow(page, totalPages).map((p) => (
        <Link
          key={p}
          to="/"
          search={search(p)}
          hash="articles"
          data-selected={p === page}
          activeOptions={{ explicitUndefined: true }}
        >
          {p}
        </Link>
      ))}
      {page < totalPages ? (
        <Link to="/" search={search(page + 1)} hash="articles" className="pagination__step" aria-label="다음 페이지">
          <ChevronRightIcon size={16} />
        </Link>
      ) : (
        <span className="pagination__step" aria-disabled="true">
          <ChevronRightIcon size={16} />
        </span>
      )}
    </nav>
  )
}
