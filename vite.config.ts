import { spawn } from 'node:child_process'
import path from 'node:path'
import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** npm run dev 중에 content/의 글·이미지를 고치면 글 데이터를 다시 만들고 화면을 새로고침해요. */
function contentWatcher(): Plugin {
  const dir = path.resolve('content')
  let timer: ReturnType<typeof setTimeout> | undefined
  let running = false
  let pending = false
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
          if (code === 0) server.ws.send({ type: 'full-reload' })
          if (pending) {
            pending = false
            rebuild()
          }
        })
      }
      server.watcher.on('all', (_event, file) => {
        if (!path.resolve(file).startsWith(dir)) return
        clearTimeout(timer)
        timer = setTimeout(rebuild, 150)
      })
    },
  }
}

// OCJune.github.io 저장소는 사용자 페이지라 루트(/)에 배포돼요.
export default defineConfig({
  base: '/',
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), contentWatcher()],
})
