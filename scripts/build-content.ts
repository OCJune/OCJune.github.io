/**
 * 노션 Posts 데이터베이스 → public/data/*.json
 * - NOTION_TOKEN, NOTION_DATA_SOURCE_ID가 없으면 글 없이 빌드해요. (화면에는 빈 상태가 보여요)
 * - 노션 요청이 실패하면 빌드를 멈춰요. 배포가 중단되니 이미 올라간 사이트는 그대로 남아요.
 * - 결과 JSON은 화면(TanStack Query)과 postbuild(사전 렌더링·RSS·OG 이미지)가 함께 써요.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { PostDetail, PostIndex, PostIndexEntry, SiteInfo, TagCount } from '../src/content-types.ts'
import { hasCloudinary, hasNotion } from './lib/env.ts'
import { createConverter } from './lib/notion-markdown.ts'
import { createNotionClient, fetchPublishedPosts, fetchSiteDescription } from './lib/notion.ts'
import { renderMarkdown } from './lib/render.ts'

const OUT = path.resolve('public/data')
const SEARCH_TEXT_LIMIT = 4000
/** 노션 데이터베이스 설명이 비어 있을 때 쓰는 기본 문구예요. */
const DEFAULT_DESCRIPTION = '개발하면서 배운 것들을 기록합니다.'

interface Built {
  entry: PostIndexEntry
  html: string
}

async function fromNotion(): Promise<{ site: SiteInfo; built: Built[] }> {
  const notion = createNotionClient()
  const toMarkdown = createConverter(notion)
  const description = await fetchSiteDescription(notion)
  if (!description) console.warn('Posts 데이터베이스 설명이 비어 있어서 기본 소개 문구를 써요.')
  const metas = await fetchPublishedPosts(notion)
  console.log(`노션에서 발행된 글 ${metas.length}개를 찾았어요. (이미지 저장: ${hasCloudinary ? 'Cloudinary' : '사이트 내부'})`)
  const built: Built[] = []
  // 노션 API 요청 한도(평균 초당 3회)를 넘지 않도록 글은 하나씩 처리해요.
  for (const meta of metas) {
    try {
      const markdown = await toMarkdown(meta.id)
      const { html, text } = await renderMarkdown(markdown)
      const { id: _id, ...summary } = meta
      built.push({ entry: { ...summary, searchText: text.slice(0, SEARCH_TEXT_LIMIT) }, html })
      console.log(`  ✓ ${meta.title}`)
    } catch (err) {
      throw new Error(`"${meta.title}" 글을 변환하지 못했어요: ${(err as Error).message}`, { cause: err })
    }
  }
  return { site: { description: description ?? DEFAULT_DESCRIPTION }, built }
}

function countTags(entries: PostIndexEntry[]): TagCount[] {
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
  let site: SiteInfo = { description: DEFAULT_DESCRIPTION }
  let built: Built[] = []
  if (hasNotion) {
    ;({ site, built } = await fromNotion())
  } else {
    console.warn('NOTION_TOKEN 또는 NOTION_DATA_SOURCE_ID가 없어서 글 없이 빌드해요. (빈 상태 화면이 보여요)')
  }
  built.sort((a, b) => b.entry.date.localeCompare(a.entry.date))

  await rm(OUT, { recursive: true, force: true })
  await mkdir(path.join(OUT, 'posts'), { recursive: true })

  const index: PostIndex = {
    generatedAt: new Date().toISOString(),
    source: hasNotion ? 'notion' : 'none',
    site,
    posts: built.map((b) => b.entry),
    tags: countTags(built.map((b) => b.entry)),
  }
  await writeFile(path.join(OUT, 'index.json'), JSON.stringify(index))

  // 목록은 최신순이라 "이전 글"은 더 오래된 글(다음 인덱스), "다음 글"은 더 최근 글이에요.
  await Promise.all(
    built.map(({ entry, html }, i) => {
      const older = built[i + 1]?.entry
      const newer = built[i - 1]?.entry
      const { searchText: _s, ...summary } = entry
      const detail: PostDetail = {
        ...summary,
        html,
        prev: older ? { slug: older.slug, title: older.title } : null,
        next: newer ? { slug: newer.slug, title: newer.title } : null,
      }
      return writeFile(path.join(OUT, 'posts', `${entry.slug}.json`), JSON.stringify(detail))
    }),
  )
  console.log(`public/data에 글 ${built.length}개를 썼어요. 소개 문구: "${site.description}"`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
