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
  /** 글 위에 수정일을 보여줄지. 처음 올린 뒤에 다시 고친 글만 true예요. */
  edited: boolean
  tags: Tag[]
  draft: boolean
  body: string
}

const rel = (p: string) => path.relative(process.cwd(), p).split(path.sep).join('/')

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** 블로그 설정을 읽어요. 소개 문구는 여기 한 곳에만 적고, 화면·메타 태그·RSS가 모두 이 값을 써요. */
export async function loadSiteConfig(): Promise<SiteConfig> {
  if (!existsSync(SITE_FILE)) throw new Error(`${rel(SITE_FILE)} 파일이 필요해요.`)
  const data: unknown = parseYaml(await readFile(SITE_FILE, 'utf8')) ?? {}
  if (!isRecord(data)) throw new Error(`${rel(SITE_FILE)}: 최상위는 "이름: 값" 형식이어야 해요.`)
  // 여러 줄로 적어도 한 줄로 합쳐요. (<meta> 태그 안에 줄바꿈이 들어가지 않게)
  const description = typeof data.description === 'string' ? data.description.replace(/\s+/g, ' ').trim() : ''
  if (!description) throw new Error(`${rel(SITE_FILE)}: description(소개 문구)이 필요해요.`)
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

function git(args: string[]): string {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return '' // git이 없는 환경
  }
}

/** 파일을 처음 커밋한 시각과 마지막으로 커밋한 시각. 커밋 전이면 빈 문자열이에요. */
function commitTimes(target: string): { first: string; last: string } {
  const last = git(['log', '-1', '--format=%cI', '--', target])
  // 이름을 바꾼 파일도 처음 추가한 커밋까지 따라가요. (최신순이라 마지막 줄이 가장 오래된 커밋)
  const first = git(['log', '--follow', '--diff-filter=A', '--format=%cI', '--', target]).split('\n').filter(Boolean).at(-1) ?? ''
  return { first, last }
}

/** ISO 시각 → 한국 날짜 (YYYY-MM-DD) */
const kstDate = (iso: string) => new Date(Date.parse(iso) + 9 * 60 * 60_000).toISOString().slice(0, 10)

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
    const explicit = typeof data.updated === 'string' && !Number.isNaN(Date.parse(data.updated)) ? new Date(data.updated).toISOString() : ''
    const commits = explicit ? { first: '', last: '' } : commitTimes(f.file)
    // 머리말 updated → 마지막 커밋 → (커밋 전이면) 파일 수정 시각
    const updated = explicit || (commits.last ? new Date(commits.last).toISOString() : (await stat(f.file)).mtime.toISOString())
    // 수정일은 발행일보다 뒤일 때만 보여줘요. 커밋 기록으로 정할 때는 처음 커밋한 날보다도 뒤여야 해요.
    // (옛 글을 옮겨 오거나 자정 넘어 처음 올린 글에 "수정"이 붙지 않게)
    const edited = kstDate(updated) > date && (explicit !== '' || (commits.first !== '' && kstDate(updated) > kstDate(commits.first)))
    posts.push({
      file: rel(f.file),
      path: f.file,
      slug,
      title,
      description: typeof data.description === 'string' ? data.description.trim() : '',
      date,
      updated,
      edited,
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
