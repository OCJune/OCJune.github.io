// 노션 토큰 없이 변환기를 점검하는 스크립트예요: npx tsx scripts/__checks__/notion-convert.check.ts
import { createConverter } from '../lib/notion-markdown.ts'
import { renderMarkdown } from '../lib/render.ts'

const rt = (text: string, extra: Record<string, unknown> = {}) => ({
  type: 'text',
  text: { content: text, link: null },
  plain_text: text,
  href: null,
  annotations: { bold: false, italic: false, strikethrough: false, underline: false, code: false, color: 'default' },
  ...extra,
})
const block = (id: string, type: string, body: Record<string, unknown>, has_children = false) => ({
  object: 'block', id, type, has_children, last_edited_time: '2026-12-12T00:00:00.000Z', [type]: body,
})

const tree: Record<string, unknown[]> = {
  page: [
    block('b1', 'heading_1', { rich_text: [rt('첫 제목')], is_toggleable: false, color: 'default' }),
    block('b2', 'paragraph', { rich_text: [rt('본문과 '), { ...rt('굵게'), annotations: { ...rt('').annotations, bold: true } }], color: 'default' }),
    block('b3', 'image', {
      type: 'external',
      external: { url: 'https://example.com/a.png' },
      caption: [rt('그림: 구조도\n'), rt('출처: '), rt('논문', { href: 'https://arxiv.org/abs/1' })],
    }),
    block('b3b', 'image', { type: 'external', external: { url: 'https://example.com/b.png' }, caption: [rt('두 번째 사진')] }),
    block('b4', 'callout', { rich_text: [rt('주의하세요')], icon: { type: 'emoji', emoji: '💡' }, color: 'blue_background' }),
    block('b5', 'code', { rich_text: [rt('const a = 1')], language: 'typescript', caption: [] }),
    block('b6', 'toggle', { rich_text: [rt('더 보기')], color: 'default' }, true),
    block('b7', 'bookmark', { url: 'https://github.com/OCJune', caption: [] }),
    block('b8', 'equation', { expression: 'E=mc^2' }),
  ],
  b6: [block('b6a', 'paragraph', { rich_text: [rt('숨은 내용')], color: 'default' })],
}

const fake = {
  blocks: {
    children: {
      list: async ({ block_id }: { block_id: string }) => ({ results: tree[block_id] ?? [], has_more: false, next_cursor: null }),
    },
  },
}

const toMd = createConverter(fake as never)
const md = await toMd('page')
const { html } = await renderMarkdown(md)
console.log(html)
const checks: [string, boolean][] = [
  ['h1 → h2', html.includes('<h2 id="첫-제목">')],
  ['굵게', html.includes('<strong>굵게</strong>')],
  ['그림 번호', html.includes('[그림 1]') && html.includes('구조도')],
  ['사진 번호', html.includes('[사진 1]') && html.includes('두 번째 사진')],
  ['출처 링크', html.includes('출처: <a href="https://arxiv.org/abs/1"')],
  ['콜아웃 톤', html.includes('data-tone="navy"') && html.includes('주의하세요')],
  ['코드 언어', html.includes('language-typescript')],
  ['토글 내용', html.includes('<summary>더 보기</summary>') && html.includes('<p>숨은 내용</p>')],
  ['북마크', html.includes('<div class="bookmark-block"><a class="bookmark"') && html.includes('<span class="bookmark__url">https://github.com/OCJune</span>')],
  ['수식', html.includes('katex')],
]
for (const [name, ok] of checks) console.log(`${ok ? '✓' : '✗'} ${name}`)
if (checks.some(([, ok]) => !ok)) process.exit(1)
