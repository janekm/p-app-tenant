// @ts-nocheck
import { createClient } from '@convex-dev/better-auth'
import { convex } from '@convex-dev/better-auth/plugins'
import { betterAuth } from 'better-auth'
import { magicLink } from 'better-auth/plugins'
import { internalAction } from './_generated/server'
import { components } from './_generated/api'
import authConfig from './auth.config'
import type { GenericCtx } from '@convex-dev/better-auth'

export const authComponent = createClient(components.betterAuth)
export const { getAuthUser } = authComponent.clientApi()

const localOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
]

async function sendSms(to: string, body: string) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID
  const authToken = process.env.TWILIO_AUTH_TOKEN
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID
  const fromNumber = process.env.TWILIO_FROM_NUMBER

  if (!accountSid || !authToken || (!messagingServiceSid && !fromNumber)) {
    console.info(`[sms fallback] ${to}: ${body}`)
    return
  }

  const credentials = btoa(`${accountSid}:${authToken}`)
  const params = new URLSearchParams({
    To: to,
    Body: body,
  })

  if (messagingServiceSid) {
    params.set('MessagingServiceSid', messagingServiceSid)
  } else if (fromNumber) {
    params.set('From', fromNumber)
  }

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    },
  )

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(
      `Twilio SMS failed with status ${response.status}: ${errorText}`,
    )
  }
}

function getAuth(ctx: GenericCtx) {
  return createAuth(ctx)
}

export const getLatestJwks = internalAction({
  args: {},
  handler: async (ctx) => {
    const auth = getAuth(ctx)
    return await auth.api.getLatestJwks()
  },
})

export const rotateKeys = internalAction({
  args: {},
  handler: async (ctx) => {
    const auth = getAuth(ctx)
    return await auth.api.rotateKeys()
  },
})

export const generateJwk = internalAction({
  args: {},
  handler: async (ctx) => {
    const auth = getAuth(ctx)
    return await auth.api.rotateKeys()
  },
})

export const createAuth = (ctx: GenericCtx) =>
  betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    basePath: '/api/auth',
    baseURL: process.env.SITE_URL ?? 'http://localhost:3001',
    database: authComponent.adapter(ctx),
    trustedOrigins: [process.env.SITE_URL, ...localOrigins].filter(
      Boolean,
    ) as Array<string>,
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
    },
    user: {
      changeEmail: {
        enabled: false,
      },
    },
    plugins: [
      magicLink({
        disableSignUp: true,
        sendMagicLink: async ({ email, url }) => {
          await sendMagicLinkBySms(ctx, email, url)
        },
      }),
      convex({
        authConfig,
        jwks: process.env.JWKS,
      }),
    ],
  })

async function sendMagicLinkBySms(ctx: GenericCtx, email: string, url: string) {
  const profile = await ctx.db
    .query('appUsers')
    .withIndex('by_email', (q) => q.eq('email', email.toLowerCase()))
    .unique()

  if (!profile?.phoneNumber) {
    console.info(`[magic-link fallback] ${email}: ${url}`)
    return
  }

  await sendSms(
    profile.phoneNumber,
    `Tenant app sign-in link for ${profile.firstName}. This link expires in 5 minutes: ${url}`,
  )
}
