// One real Coach request through the running app, on a throwaway free account: `npm run smoke:coach` (needs the dev server,
// its database and a working `COACH_API_KEY` / `COACH_BASE_URL` / `COACH_MODEL`). It costs one model call, which is why the
// end-to-end suite fakes the model instead. Nothing of the account is kept; nothing secret is printed.
import { randomUUID } from 'node:crypto'

// The dev server of `npm run dev`, as in `playwright.config.ts`.
const DEV = { host: 'localhost', port: 3000 }
const origin = process.env.E2E_BASE_URL ?? `http://${DEV.host}:${DEV.port}`
const SESSION_COOKIE = 'better-auth.session_token'

type Reply = { status: number, body: unknown, cookies: string[] }
type Failure = { data?: { code?: string }, message?: string }
type Plan = { routines: { name: string, rounds: number, items: unknown[], tags: string[] }[], note: string }

const call = async (path: string, init: { method?: string, body?: unknown, account?: string } = {}): Promise<Reply> => {
  const { method = 'GET', body, account } = init
  const response = await fetch(`${origin}${path}`, {
    method,
    headers: { origin, ...(account ? { cookie: account } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null, cookies: response.headers.getSetCookie() }
}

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
  const plan = reply.body as Plan
  console.log(`A plan arrived in ${seconds}: ${plan.routines.length} routine(s), ${plan.routines.map(({ items }) => items.length).join(' / ')} exercises, tags ${plan.routines.map(({ tags }) => tags.join('+')).join(' / ')}`)
  console.log(`Note: ${plan.note}`)
  const after = (await call('/api/coach/status', { account })).body as { remaining: number | null }
  console.log(`Prompts left this week afterwards: ${after.remaining}`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
