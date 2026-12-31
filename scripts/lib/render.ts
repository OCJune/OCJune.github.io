import type { Element, ElementContent, Root } from 'hast'
import { toString } from 'hast-util-to-string'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypeHighlight from 'rehype-highlight'
import rehypeKatex from 'rehype-katex'
import rehypeRaw from 'rehype-raw'
import rehypeSlug from 'rehype-slug'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'
import { type BlocksOptions, remarkBlocks } from './markdown-blocks.ts'

const h = (tagName: string, properties: Element['properties'], children: ElementContent[] = []): Element => ({
  type: 'element',
  tagName,
  properties,
  children,
})
const text = (value: string) => ({ type: 'text' as const, value })
const hasClass = (el: Element, name: string) => {
  const c = el.properties?.className
  return Array.isArray(c) && c.includes(name)
}

/** 본문에 # 제목(h1)이 있으면 한 단계씩 내려요. 페이지의 h1은 글 제목 하나뿐이에요. */
const rehypeShiftHeadings = () => (tree: Root) => {
  let hasH1 = false
  visit(tree, 'element', (el) => {
    if (el.tagName === 'h1') hasH1 = true
  })
  if (!hasH1) return
  visit(tree, 'element', (el) => {
    const m = /^h([1-5])$/.exec(el.tagName)
    if (m) el.tagName = `h${Number(m[1]) + 1}`
  })
}

const LANG_LABEL: Record<string, string> = {
  ts: 'TypeScript', typescript: 'TypeScript', tsx: 'TSX', js: 'JavaScript', javascript: 'JavaScript',
  jsx: 'JSX', json: 'JSON', bash: 'Shell', shell: 'Shell', sh: 'Shell', css: 'CSS', html: 'HTML',
  java: 'Java', kotlin: 'Kotlin', python: 'Python', py: 'Python', sql: 'SQL', yaml: 'YAML', yml: 'YAML',
  go: 'Go', rust: 'Rust', cpp: 'C++', c: 'C', csharp: 'C#', swift: 'Swift', markdown: 'Markdown',
  diff: 'Diff', text: 'Text', plaintext: 'Text',
}

/** 코드 블록에 언어 라벨과 복사 버튼을 붙여요. 복사 동작은 화면 쪽에서 이벤트 위임으로 처리해요. */
const rehypeCodeBlocks = () => (tree: Root) => {
  visit(tree, 'element', (el, index, parent) => {
    if (el.tagName !== 'pre' || !parent || index === undefined) return
    const code = el.children.find((c): c is Element => c.type === 'element' && c.tagName === 'code')
    if (!code) return
    const cls = (code.properties?.className as string[] | undefined) ?? []
    const lang = cls.find((c) => c.startsWith('language-'))?.slice('language-'.length) ?? 'text'
    const label = LANG_LABEL[lang] ?? lang.toUpperCase()
    const wrapper = h('div', { className: ['code-block'], dataLang: lang }, [
      h('div', { className: ['code-block__header'] }, [
        h('span', { className: ['code-block__lang'] }, [text(label)]),
        h('button', { type: 'button', className: ['code-block__copy'], dataCopy: '' }, [text('복사')]),
      ]),
      el,
    ])
    parent.children[index] = wrapper
    return 'skip'
  })
}

/** 캡션이 있는 그림에 [사진 n] / [그림 n] 번호를 붙여요. */
const rehypeFigureNumbers = () => (tree: Root) => {
  const counters = { photo: 0, figure: 0 }
  visit(tree, 'element', (el) => {
    if (el.tagName !== 'figure' || el.properties?.dataNumbered === undefined) return
    const kind = el.properties?.dataKind === 'figure' ? 'figure' : 'photo'
    const n = ++counters[kind]
    visit(el, 'element', (child) => {
      if (child.properties?.dataFigureLabel !== undefined) {
        child.children = [text(`[${kind === 'figure' ? '그림' : '사진'} ${n}]`)]
      }
    })
  })
}

/** [[toc]] 자리에 h2·h3 목록을 채워요. */
const rehypeToc = () => (tree: Root) => {
  const items: { depth: number; id: string; label: string }[] = []
  visit(tree, 'element', (el) => {
    if ((el.tagName === 'h2' || el.tagName === 'h3') && el.properties?.id) {
      const label = toString(el).replace(/#$/, '').trim()
      items.push({ depth: el.tagName === 'h2' ? 2 : 3, id: String(el.properties.id), label })
    }
  })
  visit(tree, 'element', (el) => {
    if (el.tagName !== 'nav' || el.properties?.dataToc === undefined) return
    el.properties = { className: ['toc'], ariaLabel: '목차' }
    el.children = [
      h('p', { className: ['toc__title'] }, [text('목차')]),
      h(
        'ol',
        {},
        items.map((it) =>
          h('li', { className: [`toc__item`, `toc__item--${it.depth}`] }, [h('a', { href: `#${it.id}` }, [text(it.label)])]),
        ),
      ),
    ]
  })
}

/** 외부 링크는 새 탭으로, 표는 가로 스크롤 래퍼로 감싸요. */
const rehypeTweaks = () => (tree: Root) => {
  visit(tree, 'element', (el, index, parent) => {
    if (el.tagName === 'a' && typeof el.properties?.href === 'string' && /^https?:\/\//.test(el.properties.href)) {
      if (!hasClass(el, 'heading-anchor')) {
        el.properties.target = '_blank'
        el.properties.rel = ['noopener', 'noreferrer']
      }
    }
    if (el.tagName === 'table' && parent && index !== undefined && !(parent.type === 'element' && hasClass(parent, 'table-wrap'))) {
      parent.children[index] = h('div', { className: ['table-wrap'] }, [el])
      return 'skip'
    }
  })
}

export interface RenderResult {
  html: string
  text: string
}

const createProcessor = (options: BlocksOptions) =>
  unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkBlocks, options)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeShiftHeadings)
  .use(rehypeSlug)
  .use(rehypeAutolinkHeadings, {
    behavior: 'append',
    properties: { className: ['heading-anchor'], ariaLabel: '이 제목으로 연결되는 링크' },
    content: text('#'),
  })
  .use(rehypeKatex)
  .use(rehypeHighlight, { detect: false, plainText: ['text', 'plaintext'] })
  .use(rehypeCodeBlocks)
  .use(rehypeFigureNumbers)
  .use(rehypeToc)
  .use(rehypeTweaks)

/** 마크다운을 HTML과 검색용 텍스트로 바꿔요. */
export async function renderMarkdown(markdown: string, options: BlocksOptions = {}): Promise<RenderResult> {
  const processor = createProcessor(options)
  const tree = (await processor.run(processor.parse(markdown))) as Root
  const plain = toString(tree).replace(/\s+/g, ' ').trim()
  const html = unified().use(rehypeStringify).stringify(tree)
  return { html, text: plain }
}
