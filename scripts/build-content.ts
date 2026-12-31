/**
 * content/posts/*.md → public/data/*.json, content/assets → public/media
 * - 머리말에 draft: true인 글은 빼요. `--drafts`를 붙이면(npm run dev) 초안도 넣어서 미리 볼 수 있어요.
 * - 머리말이 잘못됐거나 이미지 파일이 없으면 빌드를 멈춰요. 배포가 중단되니 이미 올라간 사이트는 그대로 남아요.
 * - 결과 JSON은 화면(TanStack Query)과 postbuild(사전 렌더링·RSS·OG 이미지)가 함께 써요.
 */
import { existsSync } from 'node:fs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { PostDetail, PostIndex, PostSummary, SearchEntry, TagCount } from '../src/content-types.ts'
import { ASSETS_DIR, CONTENT_DIR, loadPosts, loadSiteConfig, type SourcePost } from './lib/content.ts'
import { MEDIA_DIR, storeImage } from './lib/images.ts'
import { renderMarkdown } from './lib/render.ts'

const OUT = path.resolve('public/data')
const PUBLIC_DIR = path.resolve('public')
const SEARCH_TEXT_LIMIT = 4000
const includeDrafts = process.argv.includes('--drafts')

interface Built {
  entry: PostSummary
  edited: boolean
  html: string
  text: string
}

/** 글에 적은 이미지 경로를 실제 파일로 찾아요. 상대 경로는 md 파일 기준, /로 시작하면 content/ 기준이에요. */
function locateImage(src: string, post: SourcePost): string | null {
  const clean = src.split(/[?#]/)[0]
  if (clean.startsWith('/')) {
    const inContent = path.join(CONTENT_DIR, clean)
    if (existsSync(inContent)) return inContent
    // public/ 안의 파일(예: /favicon.svg)은 주소를 그대로 둬요.
    if (existsSync(path.join(PUBLIC_DIR, clean))) return null
    throw new Error(`이미지 "${src}"를 content${clean}에서 찾지 못했어요.`)
  }
  const file = path.resolve(path.dirname(post.path), clean)
  if (!existsSync(file)) {
    throw new Error(`이미지 "${src}"를 찾지 못했어요. (${path.relative(process.cwd(), file).split(path.sep).join('/')})`)
  }
  return file
}

async function build(post: SourcePost): Promise<Built> {
  const { html, text } = await renderMarkdown(post.body, {
    resolveImage: async (src) => {
      const file = locateImage(src, post)
      return file ? storeImage(file, { assetsDir: ASSETS_DIR, slug: post.slug }) : { src }
    },
  })
  const { file: _f, path: _p, body: _b, draft: _d, edited, ...summary } = post
  return { entry: summary, edited, html, text }
}

function countTags(entries: PostSummary[]): TagCount[] {
  const map = new Map<string, TagCount>()
  for (const e of entries) {
    for (const t of e.tags) {
      const cur = map.get(t.name)
      if (cur) cur.count += 1
      else map.set(t.name, { ...t, count: 1 })
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ko'))
}

async function main() {
  const site = await loadSiteConfig()
  const all = await loadPosts(site)
  const posts = all.filter((p) => includeDrafts || !p.draft)
  const drafts = all.length - posts.length
  console.log(`content/posts에서 글 ${posts.length}개를 찾았어요.${drafts ? ` (초안 ${drafts}개 제외)` : ''}${includeDrafts ? ' (초안 포함)' : ''}`)

  await rm(MEDIA_DIR, { recursive: true, force: true })
  const built: Built[] = []
  for (const post of posts) {
    try {
      built.push(await build(post))
      console.log(`  ✓ ${post.title}${post.draft ? ' (초안)' : ''}`)
    } catch (err) {
      throw new Error(`"${post.file}" 글을 변환하지 못했어요: ${(err as Error).message}`, { cause: err })
    }
  }
  // 최신순. 같은 날짜면 최근에 고친 글이 앞이에요.
  built.sort((a, b) => b.entry.date.localeCompare(a.entry.date) || b.entry.updated.localeCompare(a.entry.updated))

  // 모든 글을 변환한 뒤에 기존 데이터를 지워요. 변환에 실패하면 이전 데이터가 남아요.
  await rm(OUT, { recursive: true, force: true })
  await mkdir(path.join(OUT, 'posts'), { recursive: true })

  const index: PostIndex = {
    generatedAt: new Date().toISOString(),
    site: { description: site.description },
    posts: built.map((b) => b.entry),
    tags: countTags(built.map((b) => b.entry)),
  }
  await writeFile(path.join(OUT, 'index.json'), JSON.stringify(index))
  const search: SearchEntry[] = built.map((b) => ({ slug: b.entry.slug, text: b.text.slice(0, SEARCH_TEXT_LIMIT) }))
  await writeFile(path.join(OUT, 'search.json'), JSON.stringify(search))

  // 목록은 최신순이라 "이전 글"은 더 오래된 글(다음 인덱스), "다음 글"은 더 최근 글이에요.
  await Promise.all(
    built.map(({ entry, edited, html }, i) => {
      const older = built[i + 1]?.entry
      const newer = built[i - 1]?.entry
      const detail: PostDetail = {
        ...entry,
        html,
        edited,
        hasMath: html.includes('class="katex'),
        prev: older ? { slug: older.slug, title: older.title } : null,
        next: newer ? { slug: newer.slug, title: newer.title } : null,
      }
      return writeFile(path.join(OUT, 'posts', `${entry.slug}.json`), JSON.stringify(detail))
    }),
  )
  console.log(`public/data에 글 ${built.length}개를 썼어요. 소개 문구: "${site.description}"`)
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
