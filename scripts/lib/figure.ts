import type { RichTextItemResponse } from '@notionhq/client'
import type { StoredImage } from './images.ts'
import { escapeHtml, plainOf, richTextToHtml, splitLines, stripPrefix } from './rich-text.ts'

const SOURCE = /^\s*출처\s*[:：]\s*/
const FIGURE = /^\s*그림\s*[:：]\s*/

export interface ParsedCaption {
  kind: 'photo' | 'figure'
  descriptionHtml: string
  descriptionText: string
  sourcesHtml: string[]
}

/**
 * 노션 이미지 캡션 규칙
 * - 첫 줄: 사진 설명 → [사진 n]
 * - 첫 줄이 "그림:"으로 시작하면 → [그림 n]
 * - "출처:"로 시작하는 줄 → 출처 줄
 */
export function parseCaption(caption: RichTextItemResponse[]): ParsedCaption {
  let kind: ParsedCaption['kind'] = 'photo'
  const description: RichTextItemResponse[][] = []
  const sources: RichTextItemResponse[][] = []
  splitLines(caption).forEach((line, index) => {
    if (SOURCE.test(plainOf(line))) {
      sources.push(stripPrefix(line, SOURCE))
      return
    }
    if (index === 0 && FIGURE.test(plainOf(line))) {
      kind = 'figure'
      line = stripPrefix(line, FIGURE)
    }
    description.push(line)
  })
  return {
    kind,
    descriptionHtml: description.map((l) => richTextToHtml(l)).join('<br>'),
    descriptionText: description.map(plainOf).join(' '),
    sourcesHtml: sources.map((l) => richTextToHtml(l)),
  }
}

/** 디자인의 Figure + Figure Caption 구조로 HTML을 만들어요. 번호는 rehype 단계에서 붙여요. */
export function figureHtml(image: StoredImage, caption: ParsedCaption): string {
  const hasCaption = caption.descriptionHtml || caption.sourcesHtml.length > 0
  const attrs = [
    `src="${escapeHtml(image.src)}"`,
    image.srcSet ? `srcset="${escapeHtml(image.srcSet)}" sizes="(max-width: 768px) 100vw, 720px"` : '',
    image.width ? `width="${image.width}"` : '',
    image.height ? `height="${image.height}"` : '',
    `alt="${escapeHtml(caption.descriptionText)}"`,
    'loading="lazy"',
    'decoding="async"',
    'data-zoomable=""',
  ]
    .filter(Boolean)
    .join(' ')
  const captionHtml = hasCaption
    ? `<figcaption class="figure__caption">` +
      (caption.descriptionHtml
        ? `<span class="figure__row"><span class="figure__label" data-figure-label=""></span><span class="figure__text">${caption.descriptionHtml}</span></span>`
        : '') +
      caption.sourcesHtml.map((s) => `<span class="figure__source">출처: ${s}</span>`).join('') +
      `</figcaption>`
    : ''
  return `<figure class="figure" data-kind="${caption.kind}"${hasCaption && caption.descriptionHtml ? ' data-numbered=""' : ''}><img ${attrs}>${captionHtml}</figure>`
}
