import { createFileRoute } from '@tanstack/react-router'
import { convexBetterAuthReactStart } from '@convex-dev/better-auth/react-start'

const serverAuth = convexBetterAuthReactStart({
  convexUrl: process.env.VITE_CONVEX_URL ?? '',
  convexSiteUrl:
    process.env.CONVEX_SITE_URL ?? process.env.VITE_CONVEX_SITE_URL ?? '',
  jwtCache: {
    enabled: true,
    isAuthError: () => false,
  },
})

export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: ({ request }) => serverAuth.handler(request),
      POST: ({ request }) => serverAuth.handler(request),
    },
  },
})
