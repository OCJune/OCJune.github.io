import type { Blockquote, Emphasis, Image, Paragraph, PhrasingContent, Root, RootContent, Text } from 'mdast'
import { visit } from 'unist-util-visit'
import type { TagTone } from '../../src/content-types.ts'
import { escapeHtml } from './html.ts'
import type { StoredImage } from './images.ts'

/**
 * 마크다운을 블로그 블록(그림·콜아웃·북마크·유튜브·목차)으로 바꾸는 remark 플러그인이에요.
 * 글 쓰는 규칙은 README의 "글 쓰는 규칙"과 content/posts/_template.md에 정리해 두었어요.
 */
export interface BlocksOptions {
  /** 저장소 안 이미지(상대 경로, /로 시작하는 경로)를 복사하고 사이트 주소·크기를 돌려줘요. 없으면 주소를 그대로 둬요. */
  resolveImage?: (src: string) => Promise<StoredImage>
}

type Props = Record<string, string | string[] | number | undefined>

const SOURCE = /^\s*출처\s*[:：]\s*/
const FIGURE = /^\s*그림\s*[:：]\s*/
const CALLOUT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(?:\r?\n|$)/i

const CALLOUTS: Record<string, { tone: TagTone; icon: string }> = {
  NOTE: { tone: 'gray', icon: '📝' },
  TIP: { tone: 'lime', icon: '💡' },
  IMPORTANT: { tone: 'navy', icon: '📌' },
  WARNING: { tone: 'magenta', icon: '⚠️' },
  CAUTION: { tone: 'magenta', icon: '🚨' },
}

/** 마크다운 노드를 원하는 태그로 내보내요. (remark-rehype가 data.hName을 따라요) */
const span = (hName: string, hProperties: Props, children: PhrasingContent[]): Emphasis => ({
  type: 'emphasis',
  data: { hName, hProperties },
  children,
})

const plain = (nodes: PhrasingContent[]): string =>
  nodes
    .map((n) => {
      if (n.type === 'text' || n.type === 'inlineCode') return n.value
      if (n.type === 'image') return n.alt ?? ''
      if ('children' in n) return plain(n.children as PhrasingContent[])
      return ''
    })
    .join('')

/** http(s):, data:, //cdn… 같은 외부 주소가 아닌 저장소 안 경로 */
const isLocal = (url: string) => !/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(url)

const youtubeId = (url: string) =>
  /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(url)?.[1]

const bookmarkHtml = (url: string) => {
  let host = url
  try {
    host = new URL(url).hostname.replace(/^www\./, '')
  } catch {
    /* 그대로 둬요 */
  }
  return `<div class="bookmark-block"><a class="bookmark" href="${escapeHtml(url)}"><span class="bookmark__title">${escapeHtml(host)}</span><span class="bookmark__url">${escapeHtml(url)}</span></a></div>`
}

const embedHtml = (url: string) => {
  const id = youtubeId(url)
  if (!id) return bookmarkHtml(url)
  return `<div class="embed"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="YouTube 동영상" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`
}

/** 문단 안의 줄바꿈(\n, 강제 줄바꿈) 기준으로 인라인 노드를 나눠요. */
function splitLines(children: PhrasingContent[]): PhrasingContent[][] {
  const lines: PhrasingContent[][] = [[]]
  for (const node of children) {
    if (node.type === 'break') {
      lines.push([])
      continue
    }
    if (node.type === 'text' && node.value.includes('\n')) {
      node.value.split(/\r?\n/).forEach((part, i) => {
        if (i > 0) lines.push([])
        if (part) lines[lines.length - 1].push({ type: 'text', value: part })
      })
      continue
    }
    lines[lines.length - 1].push(node)
  }
  return lines.filter((line) => plain(line).trim() || line.some((n) => n.type === 'image'))
}

/** 줄 맨 앞의 접두어(예: "출처:")를 서식은 그대로 두고 잘라내요. */
function stripPrefix(line: PhrasingContent[], pattern: RegExp): PhrasingContent[] {
  const [first, ...rest] = line
  if (first?.type !== 'text') return line
  const value = first.value.replace(pattern, '')
  return value ? [{ type: 'text', value }, ...rest] : rest
}

/** 첫 줄이 이미지 하나뿐인 문단 → <figure>. 다음 줄은 설명, "출처:"로 시작하는 줄은 출처예요. */
function toFigure(paragraph: Paragraph): Paragraph | null {
  const lines = splitLines(paragraph.children)
  const [first, ...rest] = lines
  if (!first) return null
  const images = first.filter((n): n is Image => n.type === 'image')
  if (images.length !== 1 || first.some((n) => n.type !== 'image' && !(n.type === 'text' && !n.value.trim()))) return null
  const image = images[0]

  const sources: PhrasingContent[][] = []
  const description: PhrasingContent[][] = image.alt?.trim() ? [[{ type: 'text', value: image.alt.trim() }]] : []
  for (const line of rest) {
    if (line.some((n) => n.type === 'image')) return null
    if (SOURCE.test(plain(line))) sources.push(stripPrefix(line, SOURCE))
    else description.push(line)
  }

  let kind: 'photo' | 'figure' = 'photo'
  if (description[0] && FIGURE.test(plain(description[0]))) {
    kind = 'figure'
    description[0] = stripPrefix(description[0], FIGURE)
  }
  image.alt = description.map(plain).join(' ').trim()

  const caption: PhrasingContent[] = []
  if (description.length > 0) {
    const text: PhrasingContent[] = description.flatMap((line, i) => (i === 0 ? line : [{ type: 'break' as const }, ...line]))
    caption.push(
      span('span', { className: ['figure__row'] }, [
        span('span', { className: ['figure__label'], dataFigureLabel: '' }, []),
        span('span', { className: ['figure__text'] }, text),
      ]),
    )
  }
  for (const source of sources) {
    caption.push(span('span', { className: ['figure__source'] }, [{ type: 'text', value: '출처: ' }, ...source]))
  }

  return {
    type: 'paragraph',
    data: {
      hName: 'figure',
      hProperties: { className: ['figure'], dataKind: kind, dataNumbered: description.length > 0 ? '' : undefined },
    },
    children: [image, ...(caption.length > 0 ? [span('figcaption', { className: ['figure__caption'] }, caption)] : [])],
  }
}

/** GitHub 알림 문법(> [!TIP])의 인용문 → 콜아웃 */
function toCallout(quote: Blockquote): Blockquote | null {
  const firstPara = quote.children[0]
  if (firstPara?.type !== 'paragraph') return null
  const firstText = firstPara.children[0]
  if (firstText?.type !== 'text') return null
  const m = CALLOUT.exec(firstText.value)
  if (!m) return null
  const { tone, icon } = CALLOUTS[m[1].toUpperCase()]

  const rest = firstText.value.slice(m[0].length)
  const paraChildren = rest ? [{ ...firstText, value: rest } as Text, ...firstPara.children.slice(1)] : firstPara.children.slice(1)
  while (paraChildren[0]?.type === 'break') paraChildren.shift()
  const body = paraChildren.length > 0 ? [{ ...firstPara, children: paraChildren }, ...quote.children.slice(1)] : quote.children.slice(1)

  return {
    type: 'blockquote',
    data: { hName: 'aside', hProperties: { className: ['callout'], dataTone: tone } },
    children: [
      { type: 'paragraph', data: { hName: 'span', hProperties: { className: ['callout__icon'], ariaHidden: 'true' } }, children: [{ type: 'text', value: icon }] },
      { type: 'blockquote', data: { hName: 'div', hProperties: { className: ['callout__body'] } }, children: body },
    ],
  }
}

/** 문단 전체가 주소 하나뿐이면 북마크 카드(유튜브면 동영상)로 바꿔요. */
function toBookmark(paragraph: Paragraph): RootContent | null {
  const nodes = paragraph.children.filter((n) => !(n.type === 'text' && !n.value.trim()))
  if (nodes.length !== 1 || nodes[0].type !== 'link') return null
  const link = nodes[0]
  if (!/^https?:\/\//.test(link.url) || plain(link.children).trim() !== link.url) return null
  return { type: 'html', value: embedHtml(link.url) }
}

export function remarkBlocks(options: BlocksOptions = {}) {
  return async (tree: Root) => {
    // 1) 이미지: 저장소 안 이미지는 복사해서 사이트 주소로 바꾸고, 크기와 지연 로딩 속성을 붙여요.
    const images: Image[] = []
    visit(tree, 'image', (node) => {
      images.push(node)
    })
    for (const img of images) {
      let props: Props = {}
      if (options.resolveImage && img.url && isLocal(img.url)) {
        let src = img.url
        try {
          src = decodeURI(img.url)
        } catch {
          /* 이미 디코딩된 주소 */
        }
        const stored = await options.resolveImage(src)
        img.url = stored.src
        props = { width: stored.width, height: stored.height }
      }
      img.data = { ...img.data, hProperties: { ...props, loading: 'lazy', decoding: 'async', dataZoomable: '' } }
    }

    // 2) 최상위 문단: 목차 · 북마크/유튜브
    tree.children = tree.children.map((node) => {
      if (node.type !== 'paragraph') return node
      if (plain(node.children).trim() === '[[toc]]') return { type: 'html', value: '<nav data-toc=""></nav>' }
      return toBookmark(node) ?? node
    })

    // 3) 콜아웃 (안쪽 내용까지 처리하려고 그림보다 먼저 바꿔요)
    visit(tree, 'blockquote', (node, index, parent) => {
      const callout = toCallout(node)
      if (callout && parent && index !== undefined) parent.children[index] = callout
    })

    // 4) 그림
    visit(tree, 'paragraph', (node, index, parent) => {
      if (!parent || index === undefined || node.data?.hName) return
      const figure = toFigure(node)
      if (figure) {
        parent.children[index] = figure
        return 'skip'
      }
    })
  }
}
