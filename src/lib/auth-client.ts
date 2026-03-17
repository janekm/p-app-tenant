import { convexClient } from '@convex-dev/better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'
import { magicLinkClient } from 'better-auth/client/plugins'

const siteUrl = import.meta.env.SSR
  ? (process.env.SITE_URL ?? 'http://localhost:3000')
  : window.location.origin

export const authClient = createAuthClient({
  baseURL: new URL('/api/auth', siteUrl).toString(),
  plugins: [convexClient(), magicLinkClient()],
})
