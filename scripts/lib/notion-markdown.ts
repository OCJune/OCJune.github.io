import type { BlockObjectResponse, Client } from '@notionhq/client'
import { NotionToMarkdown } from 'notion-to-md'
import { figureHtml, parseCaption } from './figure.ts'
import { storeImage } from './images.ts'
import { escapeHtml, plainOf, richTextToHtml } from './rich-text.ts'
import { toneFromNotionColor } from './tags.ts'

const CODE_LANG: Record<string, string> = {
  'plain text': 'text', 'c++': 'cpp', 'c#': 'csharp', shell: 'bash', markup: 'html',
  'java/c/c++/c#': 'java', 'vb.net': 'vbnet', 'objective-c': 'objectivec',
}

const youtubeId = (url: string) =>
  /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(url)?.[1]

const bookmarkHtml = (url: string, captionHtml = '') => {
  let host = url
  try {
    host = new URL(url).hostname.replace(/^www\./, '')
  } catch {
    /* 그대로 둬요 */
  }
  // <div>로 감싸야 마크다운이 HTML 블록으로 다뤄서, 안쪽 주소를 다시 링크로 바꾸지 않아요.
  return `<div class="bookmark-block"><a class="bookmark" href="${escapeHtml(url)}"><span class="bookmark__title">${captionHtml || escapeHtml(host)}</span><span class="bookmark__url">${escapeHtml(url)}</span></a></div>`
}

/** 노션 블록 → 마크다운(+일부 HTML) 변환기. 디자인 가이드의 블록 규칙을 따라요. */
export function createConverter(notion: Client) {
  // notion-to-md는 자체 타입의 Client를 기대해서 형 변환해요 (런타임 API는 같아요).
  const n2m = new NotionToMarkdown({ notionClient: notion as never, config: { parseChildPages: false } })
  const asBlock = (b: unknown) => b as BlockObjectResponse

  const childrenMarkdown = async (blockId: string) => {
    const blocks = await n2m.pageToMarkdown(blockId)
    return n2m.toMarkdownString(blocks).parent ?? ''
  }

  n2m.setCustomTransformer('image', async (raw) => {
    const block = asBlock(raw)
    if (block.type !== 'image') return false
    const img = block.image
    const url = img.type === 'external' ? img.external.url : img.file.url
    const stored = await storeImage(url, block.id, block.last_edited_time)
    return figureHtml(stored, parseCaption(img.caption))
  })

  n2m.setCustomTransformer('callout', async (raw) => {
    const block = asBlock(raw)
    if (block.type !== 'callout') return false
    const tone = toneFromNotionColor(block.callout.color.replace(/_background$/, ''))
    const icon = block.callout.icon?.type === 'emoji' ? block.callout.icon.emoji : ''
    const body = richTextToHtml(block.callout.rich_text, { breaks: true })
    const children = block.has_children ? await childrenMarkdown(block.id) : ''
    return [
      `<aside class="callout" data-tone="${tone}">`,
      icon ? `<span class="callout__icon" aria-hidden="true">${icon}</span>` : '',
      `<div class="callout__body">`,
      '',
      body ? `<p>${body}</p>` : '',
      '',
      children,
      '',
      `</div>`,
      `</aside>`,
    ].join('\n')
  })

  n2m.setCustomTransformer('code', async (raw) => {
    const block = asBlock(raw)
    if (block.type !== 'code') return false
    const lang = CODE_LANG[block.code.language] ?? block.code.language
    const code = plainOf(block.code.rich_text)
    const longest = Math.max(2, ...(code.match(/`+/g) ?? []).map((m) => m.length))
    const fence = '`'.repeat(longest + 1)
    return `${fence}${lang}\n${code}\n${fence}`
  })

  n2m.setCustomTransformer('bookmark', async (raw) => {
    const block = asBlock(raw)
    if (block.type !== 'bookmark') return false
    return bookmarkHtml(block.bookmark.url, richTextToHtml(block.bookmark.caption))
  })

  n2m.setCustomTransformer('link_preview', async (raw) => {
    const block = asBlock(raw)
    if (block.type !== 'link_preview') return false
    return bookmarkHtml(block.link_preview.url)
  })

  const embedLike = async (url: string, caption: string) => {
    const id = youtubeId(url)
    if (id) {
      return `<div class="embed"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="YouTube 동영상" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`
    }
    return bookmarkHtml(url, caption)
  }

  n2m.setCustomTransformer('embed', async (raw) => {
    const block = asBlock(raw)
    if (block.type !== 'embed') return false
    return embedLike(block.embed.url, richTextToHtml(block.embed.caption))
  })

  n2m.setCustomTransformer('video', async (raw) => {
    const block = asBlock(raw)
    if (block.type !== 'video') return false
    if (block.video.type !== 'external') return '' // 노션에 직접 올린 영상은 주소가 만료돼서 넣지 않아요.
    return embedLike(block.video.external.url, richTextToHtml(block.video.caption))
  })

  n2m.setCustomTransformer('table_of_contents', async () => '<nav data-toc=""></nav>')
  // 변환할 수 없는 블록은 빼요.
  for (const type of ['child_database', 'file', 'pdf', 'audio', 'breadcrumb'] as const) {
    n2m.setCustomTransformer(type, async () => '')
  }

  return async function pageToMarkdown(pageId: string): Promise<string> {
    const blocks = await n2m.pageToMarkdown(pageId)
    const md = n2m.toMarkdownString(blocks).parent ?? ''
    // 토글 내용이 마크다운으로 읽히도록 <summary> 뒤와 </details> 앞에 빈 줄을 넣어요.
    return md.replace(/(<summary>[\s\S]*?<\/summary>)\n/g, '$1\n\n').replace(/\n<\/details>/g, '\n\n</details>')
  }
}
