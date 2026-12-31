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

/** 검색용 본문 텍스트(앞부분만). 검색창을 열 때만 받아요. (data/search.json) */
export interface SearchEntry {
  slug: string
  text: string
}

export interface SiteInfo {
  /** content/site.yml의 소개 문구. 푸터·공유 미리보기·RSS에 쓰여요. */
  description: string
}

export interface PostIndex {
  generatedAt: string
  site: SiteInfo
  posts: PostSummary[]
  tags: TagCount[]
}

export interface PostDetail extends PostSummary {
  html: string
  /** 처음 올린 뒤에 다시 고친 글이면 글 위에 수정일을 보여줘요. */
  edited: boolean
  /** 본문에 수식이 있으면 KaTeX 스타일을 불러와요. */
  hasMath: boolean
  prev: PostLink | null
  next: PostLink | null
}
