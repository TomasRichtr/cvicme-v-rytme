// Requires the dev server, database and configured Coach provider. Calls the real model.
import { randomUUID } from 'node:crypto'
import type { CoachPlan } from '../shared/coach/plan'
import { call, SESSION_COOKIE } from './support/smoke-api.ts'

type Failure = { data?: { code?: string }, message?: string }

const main = async (): Promise<void> => {
  const signedUp = await call('/api/auth/sign-up/email', { method: 'POST', body: { name: 'Smoke', email: `smoke-coach-${randomUUID()}@example.invalid`, password: randomUUID() } })
  const account = signedUp.cookies.find(value => value.startsWith(`${SESSION_COOKIE}=`))?.split(';')[0]
  if (!account) throw new Error(`A throwaway account could not be signed up (HTTP ${signedUp.status})`)
  const before = (await call('/api/coach/status', { account })).body as { enabled: boolean, remaining: number | null }
  console.log(`Coach ${before.enabled ? 'is enabled' : 'is NOT enabled'}; prompts left this week on the throwaway account: ${before.remaining}`)
  if (!before.enabled) throw new Error('The Coach is not configured on this server')

  const started = Date.now()
  const reply = await call('/api/coach/plan', { method: 'POST', account, body: { goal: 'lose-fat', level: 'beginner', daysPerWeek: 3, sessionMinutes: 20, equipment: 'none', limitations: ['knee'], scope: 'plan' } })
  const seconds = `${((Date.now() - started) / 1000).toFixed(1)} s`
  if (reply.status !== 200) throw new Error(`The plan was refused after ${seconds} (HTTP ${reply.status}: ${JSON.stringify((reply.body as Failure)?.data ?? (reply.body as Failure)?.message)})`)
  const plan = reply.body as CoachPlan
  console.log(`A plan arrived in ${seconds}: ${plan.routines.length} routine(s), ${plan.routines.map(({ items }) => items.length).join(' / ')} exercises, tags ${plan.routines.map(({ tags }) => tags.join('+')).join(' / ')}`)
  console.log(`Note: ${plan.note}`)
  const after = (await call('/api/coach/status', { account })).body as { remaining: number | null }
  console.log(`Prompts left this week afterwards: ${after.remaining}`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
