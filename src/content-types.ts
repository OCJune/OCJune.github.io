// 빌드 스크립트(scripts/)와 화면(src/)이 함께 쓰는 콘텐츠 타입이에요.

export type TagTone = 'magenta' | 'navy' | 'lime' | 'gray'

export interface Tag {
  name: string
  tone: TagTone
}

export interface TagCount extends Tag {
  count: number
}

export interface PostLink {
  slug: string
  title: string
}

export interface PostSummary {
  slug: string
  title: string
  description: string
  /** 발행일 (YYYY-MM-DD) */
  date: string
  /** 마지막 수정 시각 (ISO) */
  updated: string
  tags: Tag[]
}

export interface PostIndexEntry extends PostSummary {
  /** 검색용 본문 텍스트 (앞부분만) */
  searchText: string
}

export interface SiteInfo {
  /** 노션 Posts 데이터베이스의 설명. 푸터·공유 미리보기·RSS에 쓰여요. */
  description: string
}

export interface PostIndex {
  generatedAt: string
  /** none: 노션 키 없이 빌드해서 글이 비어 있는 상태 */
  source: 'notion' | 'none'
  site: SiteInfo
  posts: PostIndexEntry[]
  tags: TagCount[]
}

export interface PostDetail extends PostSummary {
  html: string
  prev: PostLink | null
  next: PostLink | null
}
