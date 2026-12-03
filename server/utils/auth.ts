import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { createError, type H3Event } from 'h3'
import { PASSWORD_MIN_LENGTH } from '../../shared/auth'
import * as schema from '../database/schema'
import { db } from './db'

const googleClientId = process.env.GOOGLE_CLIENT_ID
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET
const socialProviders = googleClientId && googleClientSecret
  ? { google: { clientId: googleClientId, clientSecret: googleClientSecret } }
  : {}
const emailAndPassword = { enabled: true, minPasswordLength: PASSWORD_MIN_LENGTH }

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  emailAndPassword,
  socialProviders,
  trustedOrigins: ['https://cvicme-v-rytme-*-tomasrichtrs-projects.vercel.app'],
  session: { cookieCache: { enabled: true, maxAge: 300 } },
  rateLimit: {
    storage: 'database',
    customRules: {
      '/get-session': false,
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 600, max: 5 }
    }
  },
  advanced: { ipAddress: { ipAddressHeaders: ['x-vercel-forwarded-for', 'x-forwarded-for'] } }
})

export type AuthUser = typeof auth.$Infer.Session.user

export const getUser = async (event: H3Event): Promise<AuthUser | null> => (await auth.api.getSession({ headers: event.headers }))?.user ?? null

export const requireUser = async (event: H3Event): Promise<AuthUser> => {
  const user = await getUser(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  return user
}
