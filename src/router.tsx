import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  lazyRouteComponent,
  notFound,
} from '@tanstack/react-router'
import { RootLayout } from './components/RootLayout'
import { loadKatexStyles } from './lib/katex'
import { postIndexQuery, postQuery } from './lib/queries'
import { HomePage, HomeSkeleton } from './pages/HomePage'
import { ErrorPage, NotFoundPage } from './pages/NotFoundPage'
import { PostSkeleton } from './pages/PostSkeleton'

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
})

interface HomeSearch {
  tag?: string
  page?: number
}

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: (search: Record<string, unknown>): HomeSearch => {
    const page = Number(search.page)
    return {
      tag: typeof search.tag === 'string' && search.tag ? search.tag : undefined,
      page: Number.isInteger(page) && page > 1 ? page : undefined,
    }
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(postIndexQuery),
  pendingComponent: HomeSkeleton,
  component: function HomeRoute() {
    const { tag, page } = indexRoute.useSearch()
    return <HomePage tag={tag} page={page} />
  },
})

const postRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/posts/$slug',
  loader: async ({ context, params }) => {
    const index = await context.queryClient.ensureQueryData(postIndexQuery)
    if (!index.posts.some((p) => p.slug === params.slug)) throw notFound()
    const post = await context.queryClient.ensureQueryData(postQuery(params.slug))
    // 수식이 있는 글만 KaTeX 스타일을 받아요. 화면에 그리기 전에 받아 둬서 수식이 깨져 보이지 않아요.
    // 스타일을 못 받아도 글은 읽을 수 있게 넘어가요.
    // 배포 직후 브라우저에 남은 예전 JSON에는 hasMath가 없어서, false로 적힌 글만 건너뛰어요.
    if (post.hasMath !== false) await loadKatexStyles().catch(() => undefined)
  },
  pendingComponent: PostSkeleton,
  component: lazyRouteComponent(() => import('./pages/PostPage'), 'PostRoute'),
})

const routeTree = rootRoute.addChildren([indexRoute, postRoute])

export function createAppRouter(queryClient: QueryClient) {
  return createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: 'intent',
    // 데이터 신선도는 TanStack Query가 관리해요.
    defaultPreloadStaleTime: 0,
    defaultPendingMs: 300,
    defaultErrorComponent: ErrorPage,
    defaultNotFoundComponent: NotFoundPage,
    scrollRestoration: true,
    trailingSlash: 'never',
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
