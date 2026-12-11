/** 2026-09-12 → 2026.09.12 */
export const formatDate = (iso: string) => iso.slice(0, 10).replaceAll('-', '.')

export const SITE = {
  name: 'mylog tech',
  description: '개발하면서 배운 것들을 기록합니다.',
  github: 'https://github.com/OCJune',
} as const

export function setDocumentTitle(title?: string) {
  document.title = title ? `${title} | ${SITE.name}` : SITE.name
}
