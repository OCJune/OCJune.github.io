/** 2026-09-12 → 2026.09.12 */
export const formatDate = (iso: string) => iso.slice(0, 10).replaceAll('-', '.')

/** ISO 시각 → 한국 시간 기준 날짜 (YYYY-MM-DD) */
export const toKstDate = (iso: string) => new Date(new Date(iso).getTime() + 9 * 60 * 60_000).toISOString().slice(0, 10)

export const SITE = {
  name: 'Juniverse',
  /** content/site.yml의 소개 문구 (빌드할 때 들어가요) */
  description: __SITE_DESCRIPTION__,
  github: 'https://github.com/OCJune',
} as const

export function setDocumentTitle(title?: string) {
  document.title = title ? `${title} | ${SITE.name}` : SITE.name
}
