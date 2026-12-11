import type { TagTone } from '../../src/content-types.ts'

/** 노션 multi-select 색을 블로그 태그 톤 4가지로 바꿔요. */
export function toneFromNotionColor(color: string | undefined): TagTone {
  switch (color) {
    case 'pink':
    case 'red':
    case 'orange':
      return 'magenta'
    case 'blue':
    case 'purple':
      return 'navy'
    case 'yellow':
    case 'green':
    case 'brown':
      return 'lime'
    default:
      return 'gray'
  }
}
