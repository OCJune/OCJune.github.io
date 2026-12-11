import type { RichTextItemResponse } from '@notionhq/client'
import katex from 'katex'

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const plainOf = (items: RichTextItemResponse[]) => items.map((t) => t.plain_text).join('')

/** 노션 rich text를 HTML로 바꿔요. 링크와 굵게·기울임·코드·수식 서식을 유지해요. */
export function richTextToHtml(items: RichTextItemResponse[], { breaks = false } = {}): string {
  return items
    .map((item) => {
      if (item.type === 'equation') {
        return katex.renderToString(item.equation.expression, { throwOnError: false })
      }
      let html = escapeHtml(item.plain_text)
      if (breaks) html = html.replace(/\n/g, '<br>')
      const a = item.annotations
      if (a.code) html = `<code>${html}</code>`
      if (a.bold) html = `<strong>${html}</strong>`
      if (a.italic) html = `<em>${html}</em>`
      if (a.strikethrough) html = `<s>${html}</s>`
      if (a.underline) html = `<u>${html}</u>`
      if (item.href) html = `<a href="${escapeHtml(item.href)}">${html}</a>`
      return html
    })
    .join('')
}

/** rich text를 줄바꿈(\n) 기준으로 나눠요. 서식은 줄마다 유지돼요. */
export function splitLines(items: RichTextItemResponse[]): RichTextItemResponse[][] {
  const lines: RichTextItemResponse[][] = [[]]
  for (const item of items) {
    const parts = item.plain_text.split('\n')
    parts.forEach((part, i) => {
      if (i > 0) lines.push([])
      if (part) lines[lines.length - 1].push({ ...item, plain_text: part } as RichTextItemResponse)
    })
  }
  return lines.filter((line) => plainOf(line).trim().length > 0)
}

/** 줄 맨 앞의 접두어(예: "출처:")를 서식을 지키면서 잘라내요. */
export function stripPrefix(line: RichTextItemResponse[], pattern: RegExp): RichTextItemResponse[] {
  const match = plainOf(line).match(pattern)
  if (!match) return line
  let remaining = match[0].length
  const out: RichTextItemResponse[] = []
  for (const item of line) {
    if (remaining <= 0) {
      out.push(item)
      continue
    }
    const len = item.plain_text.length
    if (len <= remaining) {
      remaining -= len
      continue
    }
    out.push({ ...item, plain_text: item.plain_text.slice(remaining) } as RichTextItemResponse)
    remaining = 0
  }
  return out
}
