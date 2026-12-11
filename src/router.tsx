import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  notFound,
} from '@tanstack/react-router'
import { RootLayout } from './components/RootLayout'
import { postIndexQuery, postQuery } from './lib/queries'
import { HomePage, HomeSkeleton } from './pages/HomePage'
import { ErrorPage, NotFoundPage } from './pages/NotFoundPage'
import { PostPage, PostSkeleton } from './pages/PostPage'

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
    await context.queryClient.ensureQueryData(postQuery(params.slug))
  },
  pendingComponent: PostSkeleton,
  component: function PostRoute() {
    const { slug } = postRoute.useParams()
    return <PostPage slug={slug} />
  },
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
