import { PASSWORD_MIN_LENGTH } from '#shared/auth'
import { z } from 'zod'

type Credentials = { email: string, password: string }

export const emailFieldSchema = z.email('Enter a valid email address')
export const passwordFieldSchema = z.string().min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)

export const readRedirectTarget = (value: unknown): string => (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/')

export const signInWithEmail = (credentials: Credentials): Promise<unknown> => $fetch('/api/auth/sign-in/email', { method: 'POST', body: credentials })

export const signUpWithEmail = (credentials: Credentials & { name: string }): Promise<unknown> => $fetch('/api/auth/sign-up/email', { method: 'POST', body: credentials })

export const signInWithGoogle = async (): Promise<void> => {
  const { url } = await $fetch<{ url: string }>('/api/auth/sign-in/social', { method: 'POST', body: { provider: 'google', callbackURL: '/' } })
  await navigateTo(url, { external: true })
}

export const signOut = async (): Promise<void> => {
  await $fetch('/api/auth/sign-out', { method: 'POST' })
  await navigateTo('/login', { external: true })
}
