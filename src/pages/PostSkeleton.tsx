/** 글을 불러오는 동안 보여주는 자리표시. 글 페이지 코드와 따로 둬서 첫 화면 번들에 들어가요. */
export function PostSkeleton() {
  return (
    <div className="container" aria-busy="true" aria-label="글을 불러오는 중">
      <div className="post-header">
        <div className="skeleton" style={{ width: 120, height: 22 }} />
        <div className="skeleton" style={{ marginTop: 20, width: '80%', height: 44 }} />
        <div className="skeleton" style={{ marginTop: 12, width: '55%', height: 44 }} />
        <div className="skeleton" style={{ marginTop: 24, width: '90%', height: 20 }} />
      </div>
      <div style={{ marginTop: 48, display: 'grid', gap: 12 }}>
        {[100, 96, 88, 100, 70].map((w, i) => (
          <div key={i} className="skeleton" style={{ width: `${w}%`, height: 18 }} />
        ))}
      </div>
    </div>
  )
}
