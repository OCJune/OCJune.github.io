import { config } from 'dotenv'

// 로컬에서는 .env.local, CI에서는 GitHub Actions Secrets가 환경 변수로 들어와요.
config({ path: ['.env.local', '.env'], quiet: true })

const read = (key: string) => {
  const value = process.env[key]?.trim()
  return value ? value : undefined
}

export const env = {
  notionToken: read('NOTION_TOKEN'),
  notionDataSourceId: read('NOTION_DATA_SOURCE_ID'),
  cloudinaryCloudName: read('CLOUDINARY_CLOUD_NAME'),
  cloudinaryApiKey: read('CLOUDINARY_API_KEY'),
  cloudinaryApiSecret: read('CLOUDINARY_API_SECRET'),
  siteUrl: (read('SITE_URL') ?? 'https://ocjune.github.io').replace(/\/$/, ''),
}

export const hasNotion = Boolean(env.notionToken && env.notionDataSourceId)
export const hasCloudinary = Boolean(
  env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret,
)
