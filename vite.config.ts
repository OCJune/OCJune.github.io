import { spawn } from 'node:child_process'
import path from 'node:path'
import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { loadSiteConfig } from './scripts/lib/content.ts'

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** index.html의 __SITE_DESCRIPTION__ 자리에 content/site.yml의 소개 문구를 넣어요. */
function siteMeta(description: string): Plugin {
  return {
    name: 'juniverse-site-meta',
    transformIndexHtml: {
      order: 'pre',
      // 문구에 $&, $' 같은 글자가 있어도 그대로 들어가도록 함수로 바꿔 넣어요.
      handler: (html) => html.replaceAll('__SITE_DESCRIPTION__', () => escapeAttr(description)),
    },
  }
}

/**
 * npm run dev 중에 content/의 글·이미지를 고치면 글 데이터를 다시 만들고 화면을 새로고침해요.
 * site.yml을 고치면 글 데이터(태그 색·소개 문구)를 다시 만든 뒤, 소개 문구를 다시 읽도록 개발 서버를 재시작해요.
 */
function contentWatcher(): Plugin {
  const dir = path.resolve('content')
  const siteFile = path.join(dir, 'site.yml')
  let timer: ReturnType<typeof setTimeout> | undefined
  let running = false
  let pending = false
  let restartAfter = false
  return {
    name: 'juniverse-content',
    apply: 'serve',
    configureServer(server) {
      server.watcher.add(dir)
      const rebuild = () => {
        if (running) {
          pending = true
          return
        }
        running = true
        const child = spawn(process.execPath, ['--import', 'tsx', 'scripts/build-content.ts', '--drafts'], { stdio: 'inherit' })
        child.on('exit', (code) => {
          running = false
          if (pending) {
            pending = false
            rebuild()
            return
          }
          if (code !== 0) return // 오류를 고쳐 저장하면 다시 만들어요.
          if (restartAfter) {
            restartAfter = false
            void server.restart() // 재시작하면 화면도 새로고침돼요.
          } else {
            server.ws.send({ type: 'full-reload' })
          }
        })
      }
      server.watcher.on('all', (_event, file) => {
        const full = path.resolve(file)
        if (!full.startsWith(dir)) return
        if (full === siteFile) restartAfter = true
        clearTimeout(timer)
        timer = setTimeout(rebuild, 150)
      })
    },
  }
}

// OCJune.github.io 저장소는 사용자 페이지라 루트(/)에 배포돼요.
export default defineConfig(async () => {
  const site = await loadSiteConfig()
  return {
    base: '/',
    plugins: [react(), babel({ presets: [reactCompilerPreset()] }), siteMeta(site.description), contentWatcher()],
    define: {
      __SITE_DESCRIPTION__: JSON.stringify(site.description),
    },
    build: {
      // postbuild가 수식 글의 미리 그린 HTML에 KaTeX 스타일 주소를 넣을 때 써요.
      manifest: true,
    },
  }
})
