import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'

// Figma "OG Post" / "OG Default" (1200×630) 디자인을 그대로 옮겼어요.
const W = 1200
const H = 630
const NAVY = '#1A3073'
const MAGENTA = '#D9078F'
const LIME = '#D5D96C'
const LIGHT = '#FBFAF8'
const MUTED = '#B9C3E6'

const FONT_CACHE = path.resolve('node_modules/.cache/og-fonts')
const FONT_CSS = (weight: number) => `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@${weight}`

/** Google Fonts에서 TTF를 받아 캐시해 둬요. (satori는 woff2를 못 읽어요) */
async function loadFont(weight: number): Promise<Buffer> {
  const file = path.join(FONT_CACHE, `noto-sans-kr-${weight}.ttf`)
  if (existsSync(file)) return readFile(file)
  // User-Agent 없이 요청하면 TTF 주소를 돌려줘요.
  const css = await (await fetch(FONT_CSS(weight))).text()
  const url = /src:\s*url\((https:[^)]+\.ttf)\)/.exec(css)?.[1]
  if (!url) throw new Error('Noto Sans KR TTF 주소를 찾지 못했어요.')
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer())
  await mkdir(FONT_CACHE, { recursive: true })
  await writeFile(file, buf)
  return buf
}

type Node = { type: string; props: Record<string, unknown> & { children?: unknown } }
const el = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
})

const svgUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
const img = (src: string, style: { width: number; height: number } & Record<string, unknown>): Node => ({
  type: 'img',
  props: { src, width: style.width, height: style.height, style },
})

// Figma "Logo Mark" Surface=Navy (네이비 배경용이라 궤도가 라임이에요)
const MARK_SVG = svgUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">` +
    `<ellipse cx="12" cy="13" rx="11" ry="3.6" transform="rotate(-20 12 13)" stroke="${LIME}" stroke-width="1.6"/>` +
    `<circle cx="12" cy="13" r="6.5" fill="${MAGENTA}"/>` +
    `<path d="M1 13A11 3.6 0 0 0 23 13" transform="rotate(-20 12 13)" stroke="${LIME}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<circle cx="19" cy="3.7" r="2.5" fill="${LIME}"/></svg>`,
)

// 오른쪽 위 행성 + 궤도 + 달. 궤도 뒤쪽은 흐리게 행성 뒤에, 앞쪽은 행성 위에 그려요.
const DECO_SVG = svgUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">` +
    `<ellipse cx="1160" cy="90" rx="452" ry="150" transform="rotate(-35 1160 90)" stroke="${LIME}" stroke-width="5" opacity="0.35"/>` +
    `<circle cx="1160" cy="90" r="260" fill="${MAGENTA}"/>` +
    `<path d="M708 90A452 150 0 0 0 1612 90" transform="rotate(-35 1160 90)" stroke="${LIME}" stroke-width="5" opacity="0.9"/>` +
    `<circle cx="930" cy="368" r="70" fill="${LIME}"/></svg>`,
)

const logo = (size: 'sm' | 'lg') => {
  const mark = size === 'lg' ? 72 : 48
  const fontSize = size === 'lg' ? 54 : 34
  return el('div', { display: 'flex', alignItems: 'center', gap: size === 'lg' ? 20 : 14 }, [
    img(MARK_SVG, { width: mark, height: mark }),
    el('div', { display: 'flex', fontSize, fontWeight: 700, color: LIGHT, letterSpacing: -0.5 }, 'Juniverse'),
  ])
}

const frame = (children: Node[]) =>
  el('div', { width: W, height: H, display: 'flex', position: 'relative', background: NAVY, fontFamily: 'Noto Sans KR', overflow: 'hidden' }, [
    img(DECO_SVG, { position: 'absolute', left: 0, top: 0, width: W, height: H }),
    el('div', { position: 'absolute', left: 80, top: 72, right: 80, bottom: 72, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', wordBreak: 'keep-all' }, children),
  ])

export interface OgPostInput {
  title: string
  date: string
  tags: string[]
}

let fontsPromise: Promise<{ name: string; data: Buffer; weight: 400 | 700; style: 'normal' }[]> | undefined
const fonts = () =>
  (fontsPromise ??= Promise.all([loadFont(400), loadFont(700)]).then(([regular, bold]) => [
    { name: 'Noto Sans KR', data: regular, weight: 400 as const, style: 'normal' as const },
    { name: 'Noto Sans KR', data: bold, weight: 700 as const, style: 'normal' as const },
  ]))

async function render(node: Node): Promise<Buffer> {
  const svg = await satori(node as never, { width: W, height: H, fonts: await fonts() })
  return Buffer.from(new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng())
}

export function renderPostOg({ title, date, tags }: OgPostInput) {
  const fontSize = title.length > 40 ? 48 : 56
  return render(
    frame([
      logo('sm'),
      el('div', { display: 'flex', flexDirection: 'column', maxWidth: 760 }, [
        el(
          'div',
          { display: 'flex', gap: 12 },
          tags.slice(0, 3).map((t) =>
            el('div', { display: 'flex', padding: '6px 18px', borderRadius: 999, background: LIME, color: NAVY, fontSize: 22, fontWeight: 700 }, t),
          ),
        ),
        el('div', { display: 'flex', marginTop: 28, fontSize, fontWeight: 700, lineHeight: 1.35, color: LIGHT, letterSpacing: -1.5 }, title),
      ]),
      el('div', { display: 'flex', fontSize: 22, color: MUTED }, date),
    ]),
  )
}

export function renderDefaultOg(description: string, tags: string[]) {
  return render(
    frame([
      logo('lg'),
      el('div', { display: 'flex', maxWidth: 680, fontSize: description.length > 40 ? 44 : 56, fontWeight: 700, lineHeight: 1.45, color: LIGHT, letterSpacing: -1.5 }, description),
      el('div', { display: 'flex', fontSize: 22, color: MUTED }, tags.slice(0, 4).join(' · ')),
    ]),
  )
}
