import { Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import type { TagCount } from '../content-types'
import { throttle } from '../lib/timing'

/** 태그 칩을 한 줄로 두고 가로로 스크롤해요. 넘치는 쪽에만 흐림 효과를 보여줘요. */
export function TagFilter({ tags, total, active }: { tags: TagCount[]; total: number; active?: string }) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = useState({ start: false, end: false })

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const update = throttle(() => {
      setOverflow({
        start: el.scrollLeft > 4,
        end: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
      })
    }, 80)
    update()
    el.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => {
      update.cancel()
      el.removeEventListener('scroll', update)
      ro.disconnect()
    }
  }, [tags.length])

  // 선택된 칩이 보이도록 스크롤해요.
  useEffect(() => {
    scrollerRef.current
      ?.querySelector<HTMLElement>('[data-selected="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [active])

  return (
    <nav className="chips" aria-label="태그로 거르기" data-overflow-start={overflow.start} data-overflow-end={overflow.end}>
      <div className="chips__scroller" ref={scrollerRef}>
        <Link
          to="/"
          search={{ tag: undefined, page: undefined }}
          className="chip"
          data-selected={!active}
          activeOptions={{ explicitUndefined: true }}
          resetScroll={false}
        >
          전체 <span className="chip__count">{total}</span>
        </Link>
        {tags.map((t) => (
          <Link
            key={t.name}
            to="/"
            search={{ tag: t.name }}
            className="chip"
            data-selected={active === t.name}
            resetScroll={false}
          >
            {t.name} <span className="chip__count">{t.count}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}
