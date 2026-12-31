import { queryOptions } from '@tanstack/react-query'
import type { PostDetail, PostIndex, SearchEntry } from '../content-types'

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url} 요청 실패 (${res.status})`)
  return res.json() as Promise<T>
}

// 데이터는 빌드 때 만들어진 정적 JSON이라 한 번 받으면 오래 써도 돼요.
export const postIndexQuery = queryOptions({
  queryKey: ['posts', 'index'],
  queryFn: () => getJson<PostIndex>('/data/index.json'),
  staleTime: 5 * 60_000,
})

// 검색용 본문은 목록과 따로 두고, 검색창을 열 때만 받아요.
export const searchIndexQuery = queryOptions({
  queryKey: ['posts', 'search'],
  queryFn: async () => {
    const entries = await getJson<SearchEntry[]>('/data/search.json')
    return new Map(entries.map((e) => [e.slug, e.text.toLowerCase().normalize('NFC')]))
  },
  staleTime: 5 * 60_000,
})

export const postQuery = (slug: string) =>
  queryOptions({
    queryKey: ['posts', 'detail', slug],
    queryFn: () => getJson<PostDetail>(`/data/posts/${encodeURIComponent(slug)}.json`),
    staleTime: 5 * 60_000,
  })
