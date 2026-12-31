import { copyFile, mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { imageSize } from 'image-size'

export interface StoredImage {
  src: string
  width?: number
  height?: number
}

/** 글에 쓴 이미지를 복사해 두는 곳이에요. 사이트에서는 /media/… 주소가 돼요. (빌드 때마다 새로 만들어요) */
export const MEDIA_DIR = path.resolve('public/media')

const encodePath = (p: string) => p.split('/').map(encodeURIComponent).join('/')
const toPosix = (p: string) => p.split(path.sep).join('/')

/**
 * 이미지를 public/media로 복사하고 가로·세로 크기를 읽어요. 크기를 알면 이미지가 뜨는 동안 본문이 밀리지 않아요.
 * - content/assets/<slug>/1.jpg → /media/<slug>/1.jpg (폴더 구조 그대로)
 * - 그 밖의 위치 → /media/<글 slug>/<파일 이름>
 * 글에서 실제로 쓴 이미지만 복사돼서, 발행하지 않은 글의 이미지는 사이트에 올라가지 않아요.
 */
export async function storeImage(absPath: string, opts: { assetsDir: string; slug: string; mediaDir?: string }): Promise<StoredImage> {
  const fromAssets = path.relative(opts.assetsDir, absPath)
  const rel = fromAssets && !fromAssets.startsWith('..') && !path.isAbsolute(fromAssets) ? toPosix(fromAssets) : `${opts.slug}/${path.basename(absPath)}`
  const target = path.join(opts.mediaDir ?? MEDIA_DIR, rel)
  await mkdir(path.dirname(target), { recursive: true })
  await copyFile(absPath, target)

  let width: number | undefined
  let height: number | undefined
  try {
    const size = imageSize(await readFile(absPath))
    // 휴대폰 사진은 EXIF 방향값이 5~8이면 실제로는 가로·세로가 바뀌어 보여요.
    const rotated = size.orientation !== undefined && size.orientation >= 5
    width = rotated ? size.height : size.width
    height = rotated ? size.width : size.height
  } catch {
    /* 크기를 못 읽는 형식이면 크기 없이 넣어요. */
  }
  return { src: `/media/${encodePath(rel)}`, width, height }
}
