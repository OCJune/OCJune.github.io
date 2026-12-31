/**
 * vite build 다음에 실행돼요.
 * - dist/posts/<slug>.html: 글마다 제목·설명·OG 이미지를 넣은 HTML (공유 미리보기, 검색 노출, 새로고침 대응)
 * - dist/404.html: GitHub Pages에서 알 수 없는 주소도 앱이 열리도록 하는 대체 페이지
 * - dist/og/*.png, dist/rss.xml, dist/sitemap.xml, dist/robots.txt
 */
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { PostDetail, PostIndex } from '../src/content-types.ts'
import { renderDefaultOg, renderPostOg } from './lib/og.ts'
import { escapeHtml } from './lib/html.ts'

const DIST = path.resolve('dist')
const SITE_NAME = 'Juniverse'
const SITE_URL = (process.env.SITE_URL?.trim() || 'https://ocjune.github.io').replace(/\/$/, '')
const url = (p: string) => `${SITE_URL}${p}`

const index = JSON.parse(await readFile(path.join(DIST, 'data/index.json'), 'utf8')) as PostIndex
const template = await readFile(path.join(DIST, 'index.html'), 'utf8')
// content/site.yml의 소개 문구예요.
const SITE_DESC = index.site.description

// 수식이 있는 글의 미리 그린 HTML에 넣을 KaTeX 스타일 주소예요. (화면에서는 글을 열 때 따로 불러와요)
// manifest는 vite build가 만들고 여기서 지워요. postbuild만 다시 돌리면 없어서, 그때는 링크 없이 만들어요.
const manifestPath = path.join(DIST, '.vite/manifest.json')
const manifest = existsSync(manifestPath)
  ? (JSON.parse(await readFile(manifestPath, 'utf8')) as Record<string, { file: string }>)
  : {}
const katexCss = Object.entries(manifest).find(([key]) => key.endsWith('katex.min.css'))?.[1].file
if (!katexCss) console.warn('postbuild: KaTeX 스타일 주소를 찾지 못해서, 미리 그린 수식 글 HTML에는 스타일 링크를 넣지 않아요.')
await rm(path.join(DIST, '.vite'), { recursive: true, force: true })

interface PageMeta {
  title: string
  description: string
  path: string
  image: string
  type: 'website' | 'article'
  published?: string
  modified?: string
  tags?: string[]
}

function withMeta(html: string, meta: PageMeta, bodyHtml = '', headExtra = '') {
  const title = meta.path === '/' ? SITE_NAME : `${meta.title} | ${SITE_NAME}`
  const tags = [
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${url(meta.path)}" />`,
    `<meta property="og:image" content="${url(meta.image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:locale" content="ko_KR" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<link rel="canonical" href="${url(meta.path)}" />`,
    meta.published ? `<meta property="article:published_time" content="${meta.published}" />` : '',
    meta.modified ? `<meta property="article:modified_time" content="${meta.modified}" />` : '',
    ...(meta.tags ?? []).map((t) => `<meta property="article:tag" content="${escapeHtml(t)}" />`),
  ]
    .filter(Boolean)
    .join('\n    ')
  // 바꿔 넣는 값은 함수로 넘겨요. 글에 $&, $' 같은 코드가 있으면 문자열 치환이 그 자리를 다른 내용으로 바꿔 버려요.
  return html
    .replace(/<title>.*?<\/title>/, () => `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="description" content="[\s\S]*?" \/>/, () => `<meta name="description" content="${escapeHtml(meta.description)}" />`)
    .replace(/<!--meta:start-->[\s\S]*?<!--meta:end-->/, () => `<!--meta:start-->\n    ${tags}${headExtra ? `\n    ${headExtra}` : ''}\n    <!--meta:end-->`)
    .replace(/<div id="root">[\s\S]*?<\/div><!--root:end-->|<div id="root"><\/div>/, () => `<div id="root">${bodyHtml}</div><!--root:end-->`)
}

/** JS가 실행되기 전(또는 검색 로봇)에도 읽을 수 있는 최소한의 본문이에요. 앱이 뜨면 교체돼요. */
const staticArticle = (post: PostDetail) =>
  `<main class="container" style="padding:56px 24px"><article><h1>${escapeHtml(post.title)}</h1><p>${escapeHtml(post.description)}</p><div class="prose">${post.html}</div></article></main>`

async function writeOg(name: string, png: Promise<Buffer>) {
  try {
    await writeFile(path.join(DIST, 'og', name), await png)
    return true
  } catch (err) {
    console.warn(`  ! OG 이미지(${name})를 만들지 못했어요: ${(err as Error).message}`)
    return false
  }
}

await mkdir(path.join(DIST, 'og'), { recursive: true })
const hasDefaultOg = await writeOg('default.png', renderDefaultOg(SITE_DESC, index.tags.map((t) => t.name)))
const defaultImage = '/og/default.png'

// 홈
await writeFile(
  path.join(DIST, 'index.html'),
  withMeta(template, { title: SITE_NAME, description: SITE_DESC, path: '/', image: defaultImage, type: 'website' }),
)

// 글마다
for (const summary of index.posts) {
  const post = JSON.parse(await readFile(path.join(DIST, 'data/posts', `${summary.slug}.json`), 'utf8')) as PostDetail
  const ogName = `${post.slug}.png`
  const ok = await writeOg(ogName, renderPostOg({ title: post.title, date: post.date.replaceAll('-', '.'), tags: post.tags.map((t) => t.name) }))
  // posts/<slug>.html로 두면 GitHub Pages가 /posts/<slug>를 슬래시 리다이렉트 없이 바로 보여줘요.
  await mkdir(path.join(DIST, 'posts'), { recursive: true })
  await writeFile(
    path.join(DIST, 'posts', `${post.slug}.html`),
    withMeta(
      template,
      {
        title: post.title,
        description: post.description || SITE_DESC,
        path: `/posts/${post.slug}`,
        image: ok ? `/og/${ogName}` : defaultImage,
        type: 'article',
        published: post.date,
        modified: post.updated,
        tags: post.tags.map((t) => t.name),
      },
      staticArticle(post),
      post.hasMath && katexCss ? `<link rel="stylesheet" href="/${katexCss}" />` : '',
    ),
  )
}

// 404 대체 페이지: 앱이 주소를 읽어 알맞은 화면(또는 404 화면)을 보여줘요.
await writeFile(
  path.join(DIST, '404.html'),
  withMeta(template, { title: '페이지를 찾을 수 없어요', description: SITE_DESC, path: '/404', image: defaultImage, type: 'website' }).replace(
    '<link rel="canonical"',
    '<meta name="robots" content="noindex" />\n    <link rel="canonical"',
  ),
)

// RSS
const rssItems = index.posts
  .slice(0, 30)
  .map(
    (p) => `    <item>
      <title>${escapeHtml(p.title)}</title>
      <link>${url(`/posts/${p.slug}`)}</link>
      <guid isPermaLink="true">${url(`/posts/${p.slug}`)}</guid>
      <description>${escapeHtml(p.description)}</description>
      <pubDate>${new Date(`${p.date}T00:00:00+09:00`).toUTCString()}</pubDate>
${p.tags.map((t) => `      <category>${escapeHtml(t.name)}</category>`).join('\n')}
    </item>`,
  )
  .join('\n')
await writeFile(
  path.join(DIST, 'rss.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE_NAME}</title>
    <link>${url('/')}</link>
    <description>${escapeHtml(SITE_DESC)}</description>
    <language>ko</language>
    <atom:link href="${url('/rss.xml')}" rel="self" type="application/rss+xml" />
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${rssItems}
  </channel>
</rss>
`,
)

// 사이트맵 · robots
const sitemapUrls = [
  `  <url><loc>${url('/')}</loc></url>`,
  ...index.posts.map((p) => `  <url><loc>${url(`/posts/${p.slug}`)}</loc><lastmod>${p.updated.slice(0, 10)}</lastmod></url>`),
]
await writeFile(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.join('\n')}\n</urlset>\n`,
)
await writeFile(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${url('/sitemap.xml')}\n`)
// GitHub Pages가 Jekyll로 처리하지 않도록 해요.
await writeFile(path.join(DIST, '.nojekyll'), '')

console.log(
  `postbuild: 글 ${index.posts.length}개 페이지, 404.html, rss.xml, sitemap.xml${hasDefaultOg ? ', OG 이미지' : ''}를 만들었어요.${index.posts.length === 0 ? ' (글이 없어서 빈 상태 화면이 보여요)' : ''}`,
)
