let loading: Promise<unknown> | undefined

/** KaTeX 스타일(수식 글에서만 필요)을 한 번만 불러와요. 실패하면 다음 수식 글에서 다시 시도해요. */
export const loadKatexStyles = () =>
  (loading ??= import('katex/dist/katex.min.css').catch((error: unknown) => {
    loading = undefined
    throw error
  }))
