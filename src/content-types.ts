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

export interface PostIndex {
  generatedAt: string
  source: 'notion' | 'sample'
  posts: PostIndexEntry[]
  tags: TagCount[]
}

export interface PostDetail extends PostSummary {
  html: string
  prev: PostLink | null
  next: PostLink | null
}
