import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { parse as parseYaml } from 'yaml'
import type { Tag, TagTone } from '../../src/content-types.ts'
import { isTagTone, TAG_TONES, toneForTag } from './tags.ts'

export const CONTENT_DIR = path.resolve('content')
export const POSTS_DIR = path.join(CONTENT_DIR, 'posts')
/** 글마다 content/assets/<slug>/ 폴더에 이미지를 모아 둬요. */
export const ASSETS_DIR = path.join(CONTENT_DIR, 'assets')
const SITE_FILE = path.join(CONTENT_DIR, 'site.yml')
/** content/site.yml에 소개 문구가 없을 때 쓰는 기본 문구예요. */
export const DEFAULT_DESCRIPTION = '개발하면서 배운 것들을 기록합니다.'

export interface SiteConfig {
  description: string
  tagTones: Record<string, TagTone>
}

export interface SourcePost {
  /** 저장소 기준 경로 (오류 메시지용) */
  file: string
  /** md 파일 절대 경로. 이미지 상대 경로의 기준이에요. */
  path: string
  slug: string
  title: string
  description: string
  date: string
  updated: string
  tags: Tag[]
  draft: boolean
  body: string
}

const rel = (p: string) => path.relative(process.cwd(), p).split(path.sep).join('/')

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export async function loadSiteConfig(): Promise<SiteConfig> {
  if (!existsSync(SITE_FILE)) return { description: DEFAULT_DESCRIPTION, tagTones: {} }
  const data: unknown = parseYaml(await readFile(SITE_FILE, 'utf8')) ?? {}
  if (!isRecord(data)) throw new Error(`${rel(SITE_FILE)}: 최상위는 "이름: 값" 형식이어야 해요.`)
  const description = typeof data.description === 'string' && data.description.trim() ? data.description.trim() : DEFAULT_DESCRIPTION
  const tagTones: Record<string, TagTone> = {}
  if (data.tagTones != null) {
    if (!isRecord(data.tagTones)) throw new Error(`${rel(SITE_FILE)}: tagTones는 "태그: 색" 목록이어야 해요.`)
    for (const [tag, tone] of Object.entries(data.tagTones)) {
      if (!isTagTone(tone)) throw new Error(`${rel(SITE_FILE)}: "${tag}" 태그 색 "${String(tone)}"은 쓸 수 없어요. (${TAG_TONES.join(', ')})`)
      tagTones[tag] = tone
    }
  }
  return { description, tagTones }
}

export const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/
const DATE = /^\d{4}-\d{2}-\d{2}$/

/** 마지막으로 커밋된 시각. 커밋 전이거나 git이 없으면 파일 수정 시각을 써요. */
async function lastUpdated(target: string): Promise<string> {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', target], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    if (out) return new Date(out).toISOString()
  } catch {
    /* git이 없는 환경 */
  }
  return (await stat(target)).mtime.toISOString()
}

function parsePost(raw: string, file: string): { data: Record<string, unknown>; body: string } {
  const m = FRONTMATTER.exec(raw.replace(/^\uFEFF/, ''))
  if (!m) throw new Error(`${rel(file)}: 맨 위에 --- 로 감싼 머리말(title, date 등)이 필요해요.`)
  let data: unknown
  try {
    data = parseYaml(m[1]) ?? {}
  } catch (err) {
    throw new Error(`${rel(file)}: 머리말을 읽지 못했어요. ${(err as Error).message}`, { cause: err })
  }
  if (!isRecord(data)) throw new Error(`${rel(file)}: 머리말은 "이름: 값" 형식이어야 해요.`)
  return { data, body: raw.slice(m[0].length + (raw.startsWith('\uFEFF') ? 1 : 0)) }
}

function toTags(value: unknown, file: string, tones: Record<string, TagTone>): Tag[] {
  if (value == null) return []
  const list = Array.isArray(value) ? value : [value]
  const names = list.map((v) => {
    if (typeof v !== 'string' && typeof v !== 'number') throw new Error(`${rel(file)}: tags에는 글자만 넣을 수 있어요.`)
    return String(v).trim()
  })
  return [...new Set(names.filter(Boolean))].map((name) => ({ name, tone: toneForTag(name, tones) }))
}

/**
 * content/posts/<이름>.md 글을 읽어요.
 * 이름이 _ 나 . 으로 시작하면 건너뛰어요. (예: _template.md)
 */
export async function loadPosts(site: SiteConfig): Promise<SourcePost[]> {
  if (!existsSync(POSTS_DIR)) return []
  const entries = await readdir(POSTS_DIR, { withFileTypes: true })
  const files = entries
    .filter((e) => e.isFile() && e.name.endsWith('.md') && !e.name.startsWith('_') && !e.name.startsWith('.'))
    .map((e) => ({ file: path.join(POSTS_DIR, e.name), name: e.name.slice(0, -3) }))

  const posts: SourcePost[] = []
  for (const f of files) {
    const { data, body } = parsePost(await readFile(f.file, 'utf8'), f.file)
    const title = typeof data.title === 'string' ? data.title.trim() : ''
    if (!title) throw new Error(`${rel(f.file)}: title(제목)이 필요해요.`)
    const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date ?? '').trim()
    if (!DATE.test(date) || Number.isNaN(Date.parse(date))) {
      throw new Error(`${rel(f.file)}: date는 2026-12-31 형식이어야 해요. (지금: "${date}")`)
    }
    if (data.draft != null && typeof data.draft !== 'boolean') throw new Error(`${rel(f.file)}: draft는 true 또는 false여야 해요.`)
    if (data.description != null && typeof data.description !== 'string') throw new Error(`${rel(f.file)}: description은 글자여야 해요.`)
    const slug = slugify(typeof data.slug === 'string' && data.slug.trim() ? data.slug : f.name)
    if (!slug) throw new Error(`${rel(f.file)}: 주소(slug)를 만들 수 없어요. 파일 이름이나 slug를 영문 소문자로 적어 주세요.`)
    const updated =
      typeof data.updated === 'string' && !Number.isNaN(Date.parse(data.updated))
        ? new Date(data.updated).toISOString()
        : await lastUpdated(f.file)
    posts.push({
      file: rel(f.file),
      path: f.file,
      slug,
      title,
      description: typeof data.description === 'string' ? data.description.trim() : '',
      date,
      updated,
      tags: toTags(data.tags, f.file, site.tagTones),
      draft: data.draft === true,
      body,
    })
  }

  const seen = new Map<string, string>()
  for (const p of posts) {
    const other = seen.get(p.slug)
    if (other) throw new Error(`${p.file}와 ${other}의 주소(slug)가 "${p.slug}"로 같아요. 하나를 바꿔 주세요.`)
    seen.set(p.slug, p.file)
  }
  return posts
}
