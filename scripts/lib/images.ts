import { createHash } from 'node:crypto'
import { mkdir, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { v2 as cloudinary } from 'cloudinary'
import { env, hasCloudinary } from './env.ts'

export interface StoredImage {
  src: string
  srcSet?: string
  width?: number
  height?: number
}

const LOCAL_DIR = path.resolve('public/notion-images')
const WIDTHS = [720, 1440] as const
// Cloudinary 미디어 라이브러리에서 이미지가 들어갈 폴더예요.
// public ID 앞에도 같은 이름을 붙여서, 폴더 방식이 Fixed인 예전 계정에서도 같은 폴더에 들어가요.
const CLOUDINARY_FOLDER = 'juniverse'

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
    secure: true,
  })
}

const isNotionHosted = (url: string) =>
  /amazonaws\.com|notion-static\.com|notionusercontent\.com|notion\.so\/image/.test(url)

const deliveryUrl = (publicId: string, width: number) =>
  cloudinary.url(publicId, {
    secure: true,
    transformation: [{ width, crop: 'limit', fetch_format: 'auto', quality: 'auto' }],
  })

async function storeInCloudinary(url: string, publicId: string): Promise<StoredImage> {
  let width: number | undefined
  let height: number | undefined
  try {
    // 이미 올린 이미지는 다시 올리지 않아요 (무료 크레딧 절약).
    const existing = await cloudinary.api.resource(publicId)
    width = existing.width
    height = existing.height
  } catch {
    const uploaded = await cloudinary.uploader.upload(url, {
      public_id: publicId,
      asset_folder: CLOUDINARY_FOLDER,
      overwrite: false,
      unique_filename: false,
      resource_type: 'image',
    })
    width = uploaded.width
    height = uploaded.height
  }
  return {
    src: deliveryUrl(publicId, 1440),
    srcSet: WIDTHS.map((w) => `${deliveryUrl(publicId, w)} ${w}w`).join(', '),
    width,
    height,
  }
}

async function storeLocally(url: string, key: string): Promise<StoredImage> {
  // 같은 이미지(같은 블록·수정 시각)는 다시 받지 않아요.
  const cached = (await readdir(LOCAL_DIR).catch(() => [] as string[])).find((f) => f.startsWith(`${key}.`))
  if (cached) return { src: `/notion-images/${cached}` }
  const res = await fetch(url)
  if (!res.ok) throw new Error(`이미지 다운로드 실패 (${res.status}): ${url}`)
  const type = res.headers.get('content-type') ?? ''
  const ext = type.includes('png') ? 'png' : type.includes('gif') ? 'gif' : type.includes('webp') ? 'webp' : type.includes('svg') ? 'svg' : 'jpg'
  await mkdir(LOCAL_DIR, { recursive: true })
  const file = `${key}.${ext}`
  await writeFile(path.join(LOCAL_DIR, file), Buffer.from(await res.arrayBuffer()))
  return { src: `/notion-images/${file}` }
}

/**
 * 노션 이미지 URL은 1시간 뒤 만료돼서 빌드할 때 옮겨 둬야 해요.
 * Cloudinary 키가 있으면 Cloudinary에, 없으면 사이트 안(public/notion-images)에 저장해요.
 * @param version 블록 수정 시각. 이미지가 바뀌면 새 ID로 올라가요.
 */
export async function storeImage(url: string, blockId: string, version: string): Promise<StoredImage> {
  const key = `${blockId.replaceAll('-', '')}-${createHash('sha1').update(version).digest('hex').slice(0, 8)}`
  if (hasCloudinary) return storeInCloudinary(url, `${CLOUDINARY_FOLDER}/${key}`)
  if (isNotionHosted(url)) return storeLocally(url, key)
  return { src: url }
}
