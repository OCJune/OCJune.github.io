// 마크다운 → HTML 변환 규칙을 점검해요: npm run check
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { storeImage } from '../lib/images.ts'
import { renderMarkdown } from '../lib/render.ts'

// 가로 40 · 세로 20짜리 PNG 머리 부분 (크기 읽기에는 이것만 있으면 돼요)
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]),
  Buffer.from('IHDR'),
  Buffer.from([0, 0, 0, 40, 0, 0, 0, 20, 8, 6, 0, 0, 0, 0, 0, 0, 0]),
])

const root = await mkdtemp(path.join(tmpdir(), 'juniverse-check-'))
const assetsDir = path.join(root, 'assets')
const mediaDir = path.join(root, 'media')
await mkdir(path.join(assetsDir, 'hello'), { recursive: true })
await mkdir(path.join(root, 'posts'), { recursive: true })
await writeFile(path.join(assetsDir, 'hello', '사진 1.png'), png)
await writeFile(path.join(assetsDir, 'hello', 'diagram.png'), png)
const postPath = path.join(root, 'posts', 'hello.md')

const markdown = `[[toc]]

## 첫 제목

본문과 **굵게**

![그림: 구조도](../assets/hello/diagram.png)
출처: [논문](https://arxiv.org/abs/1)

![두 번째 사진](<../assets/hello/사진 1.png>)

![](https://example.com/remote.png)

> [!TIP]
> 주의하세요

> 그냥 인용문

\`\`\`typescript
const a = 1
\`\`\`

<details>
<summary>더 보기</summary>

숨은 내용

</details>

https://github.com/OCJune

https://youtu.be/dQw4w9WgXcQ

$$
E=mc^2
$$
`

const { html, text } = await renderMarkdown(markdown, {
  resolveImage: (src) => storeImage(path.resolve(path.dirname(postPath), src), { assetsDir, slug: 'hello', mediaDir }),
})
const { html: h1Html } = await renderMarkdown('# 큰 제목\n\n## 작은 제목')
console.log(html)

const checks: [string, boolean][] = [
  ['## 제목은 그대로 h2', html.includes('<h2 id="첫-제목">')],
  ['# 제목이 있으면 한 단계씩 내림', h1Html.includes('<h2 id="큰-제목">') && h1Html.includes('<h3 id="작은-제목">')],
  ['목차', html.includes('<nav class="toc"') && html.includes('href="#첫-제목"')],
  ['굵게', html.includes('<strong>굵게</strong>')],
  ['그림 번호', html.includes('data-kind="figure"') && html.includes('[그림 1]') && html.includes('구조도</span>')],
  ['사진 번호', html.includes('[사진 1]') && html.includes('두 번째 사진')],
  ['출처 링크', /출처: <a href="https:\/\/arxiv\.org\/abs\/1"[^>]*target="_blank"/.test(html)],
  ['이미지 복사', existsSync(path.join(mediaDir, 'hello', 'diagram.png')) && existsSync(path.join(mediaDir, 'hello', '사진 1.png'))],
  ['이미지 주소·크기', html.includes('src="/media/hello/diagram.png"') && html.includes('width="40"') && html.includes('height="20"')],
  ['한글·공백 파일 이름', html.includes('src="/media/hello/%EC%82%AC%EC%A7%84%201.png"')],
  ['외부 이미지는 그대로', html.includes('src="https://example.com/remote.png"')],
  ['이미지 확대·지연 로딩', html.includes('data-zoomable') && html.includes('loading="lazy"')],
  ['콜아웃', html.includes('<aside class="callout" data-tone="lime">') && html.includes('<div class="callout__body">') && html.includes('주의하세요') && !html.includes('[!TIP]')],
  ['일반 인용문', html.includes('<blockquote>') && html.includes('그냥 인용문')],
  ['코드 언어', html.includes('language-typescript') && html.includes('code-block__lang">TypeScript')],
  ['토글 내용', html.includes('<summary>더 보기</summary>') && html.includes('<p>숨은 내용</p>')],
  ['북마크', html.includes('<div class="bookmark-block"><a class="bookmark"') && html.includes('<span class="bookmark__url">https://github.com/OCJune</span>')],
  ['유튜브', html.includes('youtube-nocookie.com/embed/dQw4w9WgXcQ')],
  ['수식', html.includes('katex')],
  ['검색 텍스트', text.includes('본문과 굵게')],
]
await rm(root, { recursive: true, force: true })
for (const [name, ok] of checks) console.log(`${ok ? '✓' : '✗'} ${name}`)
if (checks.some(([, ok]) => !ok)) process.exit(1)
