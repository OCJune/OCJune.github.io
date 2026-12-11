import type { ReactNode } from 'react'

/** Figma "State Illustration" 컴포넌트(Empty / Error)와 같은 그림이에요. 색은 토큰을 따라 모드별로 바뀌어요. */
export function StateIllustration({ type }: { type: 'empty' | 'error' }) {
  if (type === 'empty') {
    return (
      <svg className="state-illustration" width="120" height="120" viewBox="0 0 120 120" aria-hidden="true">
        <rect x="22.75" y="14.75" width="74.5" height="90.5" rx="13.25" fill="var(--bg-elevated)" stroke="var(--border-strong)" strokeWidth="1.5" />
        {[
          [36, 38, 44],
          [36, 52, 36],
          [36, 66, 40],
          [36, 80, 24],
        ].map(([x, y, w]) => (
          <rect key={y} x={x} y={y} width={w} height="6" rx="3" fill="var(--bg-hover)" />
        ))}
        <rect x="10" y="6" width="24" height="24" rx="7" fill="var(--brand-magenta)" />
        <circle cx="97" cy="99" r="15" fill="var(--brand-lime)" />
      </svg>
    )
  }
  return (
    <svg className="state-illustration" width="120" height="120" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="48" fill="var(--accent-magenta-subtle)" />
      <g
        transform="translate(38 38) scale(1.8333)"
        fill="none"
        stroke="var(--accent-magenta)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m2 2 20 20" />
        <path d="M5.78 5.78A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.31-.19" />
        <path d="M21.53 15.51A4.5 4.5 0 0 0 17.5 10h-1.79A7.01 7.01 0 0 0 10.24 5.1" />
      </g>
      <circle cx="99" cy="21" r="11" fill="var(--brand-lime)" />
    </svg>
  )
}

/** 빈 상태·오류 화면. 그림 + 제목 + 설명 + (선택) 버튼 */
export function StateView({
  type,
  title,
  description,
  actions,
  as: Heading = 'h1',
  compact = false,
}: {
  type: 'empty' | 'error'
  title: string
  description: ReactNode
  actions?: ReactNode
  as?: 'h1' | 'h2'
  compact?: boolean
}) {
  return (
    <div className="state-view" data-compact={compact} role={type === 'error' ? 'alert' : undefined}>
      <StateIllustration type={type} />
      <Heading className="state-view__title">{title}</Heading>
      <p className="state-view__desc">{description}</p>
      {actions && <div className="state-view__actions">{actions}</div>}
    </div>
  )
}
