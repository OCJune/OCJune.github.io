// 폰트는 사이트에서 직접 내려줘요. 한글은 글자 범위별로 잘게 나뉘어 있어서 화면에 쓰인 조각만 받아요.
import '@fontsource-variable/noto-sans-kr'
import '@fontsource/jetbrains-mono/400.css'
import './styles/global.css'
import './styles/components.css'
import './styles/prose.css'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createAppRouter } from './router'

// 새로 배포되면 예전 화면 조각(js) 파일이 사라져요. 열려 있던 탭에서 조각을 못 받으면 한 번 새로고침해요.
const RELOAD_KEY = 'juniverse:chunk-reload'
window.addEventListener('vite:preloadError', () => {
  if (!navigator.onLine) return // 인터넷이 끊긴 거라면 새로고침해도 소용없어요.
  const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0)
  if (Date.now() - last < 10_000) return // 방금 새로고침했는데도 실패하면 반복하지 않아요.
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  location.reload()
})

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 1 },
  },
})

const router = createAppRouter(queryClient)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
