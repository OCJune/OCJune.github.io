import { Client, isFullPage, iteratePaginatedAPI } from '@notionhq/client'
import type { PageObjectResponse } from '@notionhq/client'
import type { Tag } from '../../src/content-types.ts'
import { env } from './env.ts'
import { toneFromNotionColor } from './tags.ts'

export const PUBLISHED_STATUS = '발행'

export interface NotionPostMeta {
  id: string
  slug: string
  title: string
  description: string
  date: string
  updated: string
  tags: Tag[]
}

export function createNotionClient() {
  return new Client({ auth: env.notionToken })
}

type Property = PageObjectResponse['properties'][string]

const plain = (prop: Property | undefined): string => {
  if (!prop) return ''
  if (prop.type === 'title') return prop.title.map((t) => t.plain_text).join('')
  if (prop.type === 'rich_text') return prop.rich_text.map((t) => t.plain_text).join('')
  return ''
}

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

function toMeta(page: PageObjectResponse): NotionPostMeta {
  const p = page.properties
  const dateProp = p.Date
  const tagsProp = p.Tags
  const date =
    dateProp?.type === 'date' && dateProp.date?.start
      ? dateProp.date.start.slice(0, 10)
      : page.created_time.slice(0, 10)
  const tags: Tag[] =
    tagsProp?.type === 'multi_select'
      ? tagsProp.multi_select.map((o) => ({ name: o.name, tone: toneFromNotionColor(o.color) }))
      : []
  const slug = slugify(plain(p.Slug)) || page.id.replaceAll('-', '')
  return {
    id: page.id,
    slug,
    title: plain(p.Title) || '제목 없음',
    description: plain(p.Description),
    date,
    updated: page.last_edited_time,
    tags,
  }
}

/** Posts 데이터베이스 설명을 블로그 소개 문구로 써요. 비어 있으면 undefined를 돌려줘요. */
export async function fetchSiteDescription(notion: Client): Promise<string | undefined> {
  const ds = await notion.dataSources.retrieve({ data_source_id: env.notionDataSourceId! })
  const text = 'description' in ds ? ds.description.map((t) => t.plain_text).join('').trim() : ''
  return text || undefined
}

/** Status가 '발행'인 글을 최신순으로 가져와요. */
export async function fetchPublishedPosts(notion: Client): Promise<NotionPostMeta[]> {
  const pages: PageObjectResponse[] = []
  for await (const row of iteratePaginatedAPI(notion.dataSources.query, {
    data_source_id: env.notionDataSourceId!,
    filter: { property: 'Status', status: { equals: PUBLISHED_STATUS } },
  })) {
    if (isFullPage(row as PageObjectResponse)) pages.push(row as PageObjectResponse)
  }
  const metas = pages.map(toMeta)
  const seen = new Set<string>()
  for (const m of metas) {
    if (seen.has(m.slug)) m.slug = `${m.slug}-${m.id.slice(0, 6)}`
    seen.add(m.slug)
  }
  return metas.sort((a, b) => (a.date === b.date ? b.updated.localeCompare(a.updated) : b.date.localeCompare(a.date)))
}
