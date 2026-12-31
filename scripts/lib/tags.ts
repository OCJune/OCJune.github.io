import type { TagTone } from '../../src/content-types.ts'

export const TAG_TONES: readonly TagTone[] = ['magenta', 'navy', 'lime', 'gray']
const AUTO_TONES: readonly TagTone[] = ['magenta', 'navy', 'lime']

export const isTagTone = (value: unknown): value is TagTone => TAG_TONES.includes(value as TagTone)

/**
 * 태그 색을 정해요.
 * content/site.yml의 tagTones에 적은 색이 있으면 그 색을, 없으면 태그 이름으로 항상 같은 색을 골라요.
 */
export function toneForTag(name: string, overrides: Record<string, TagTone>): TagTone {
  const fixed = overrides[name]
  if (fixed) return fixed
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0
  return AUTO_TONES[hash % AUTO_TONES.length]
}
