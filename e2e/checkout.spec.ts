import { expect, type APIRequestContext, type Locator, type Page, type Route } from '@playwright/test'
import { createHmac, randomUUID } from 'node:crypto'
import { DEFAULT_COACH_FORM, FREE_COACH_PROMPTS_PER_WEEK } from '../shared/coach/schema'
import { COACH_MOCK } from './support/coach'
import { freshAccount } from './support/account'
import { expectAccessible, expectMinTarget } from './support/a11y'
import { CHECKOUT_MOCK, PADDLE_STUB } from './support/checkout'
import { test, visit } from './support/fixtures'

// Paddle is never called: the dev server takes the mock header for a configured account and answers with a fixed
// transaction, and the spec itself answers the one request for Paddle's script.

type Checkout = { transactionId: string, clientToken: string, sandbox: boolean }
type PaddleCall = { environment?: string, initialize?: { token: string }, open?: { transactionId: string, customer?: { email: string }, settings?: { successUrl?: string } } }
type PaddleWindow = Window & { paddleCalls?: PaddleCall[] }

const paddleCalls = (page: Page): Promise<PaddleCall[]> => page.evaluate(() => (window as PaddleWindow).paddleCalls ?? [])

const buyButton = (page: Page): Locator => page.getByRole('button', { name: 'Buy Pro — $2.99' })

// `/api/me` with Pro switched on or off; everything else in the answer stays the server's.
const answerWithPro = async (route: Route, isPro: () => boolean): Promise<void> => {
  const me = (await route.fetch().then(response => response.json())) as object
  await route.fulfill({ json: { ...me, isPro: isPro() } })
}

test('sells Pro once checkout is enabled and opens Paddle with the transaction the server created', async ({ page }) => {
  await page.route('https://cdn.paddle.com/**', route => route.fulfill({ contentType: 'application/javascript', body: PADDLE_STUB }))
  await page.setExtraHTTPHeaders(CHECKOUT_MOCK)
  await visit(page, '/upgrade')
  await expect(buyButton(page)).toBeVisible()
  await expect(page.getByText('Coming soon')).toHaveCount(0)
  await expectMinTarget(buyButton(page), 44)
  await expectAccessible(page)

  const created = page.waitForResponse('**/api/checkout')
  await buyButton(page).click()
  const response = await created
  const checkout = (await response.json()) as Checkout
  expect(response.status(), await response.text()).toBe(200)
  const me = (await (await page.request.get('/api/me')).json()) as { user: { email: string } }
  await expect.poll(() => paddleCalls(page)).toEqual([
    ...(checkout.sandbox ? [{ environment: 'sandbox' }] : []),
    { initialize: { token: checkout.clientToken } },
    { open: { transactionId: checkout.transactionId, customer: { email: me.user.email }, settings: { successUrl: `${await page.evaluate(() => window.location.origin)}/upgrade?checkout=success` } } }
  ])
})

test('opens the separate one-time AI Coach checkout from the account menu', async ({ page }) => {
  await page.route('https://cdn.paddle.com/**', route => route.fulfill({ contentType: 'application/javascript', body: PADDLE_STUB }))
  await page.setExtraHTTPHeaders({ ...CHECKOUT_MOCK, ...COACH_MOCK })
  await visit(page, '/')
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Unlock AI Coach' }).click()
  await expect(page).toHaveURL(/\/upgrade\/coach$/)
  const buy = page.getByRole('button', { name: 'Buy AI Coach — $4.99' })
  await expectMinTarget(buy, 44)
  await expect(page.getByText('One-time payment. No subscription.')).toBeVisible()
  await expect(buyButton(page)).toHaveCount(0)
  await expectAccessible(page)
  const created = page.waitForResponse('**/api/checkout')
  await buy.click()
  const response = await created
  expect(response.status()).toBe(200)
  expect(response.request().postDataJSON()).toEqual({ product: 'coach' })
  const { transactionId } = await response.json()
  const successUrl = page.url() + '?checkout=success'
  await expect.poll(async () => (await paddleCalls(page)).at(-1)?.open).toMatchObject({ transactionId, settings: { successUrl } })
  await visit(page, '/upgrade/coach?checkout=success')
  await expect(page.getByRole('status')).toContainText('Payment is being processed')
  await expect(buy).toHaveCount(0)
  await expect(page.getByText('$4.99')).toHaveCount(0)
})

test('rejects unknown products and client-supplied prices', async ({ request }) => {
  for (const data of [{ product: 'other' }, { product: 'coach', price_id: 'pri_pro' }]) {
    expect((await request.post('/api/checkout', { data, headers: CHECKOUT_MOCK })).status()).toBe(400)
  }
})

test('asks again who is Pro once the buyer returns, and sells nothing meanwhile', async ({ page }) => {
  let isPro = false
  await page.route('**/api/me', route => answerWithPro(route, () => isPro))
  await page.setExtraHTTPHeaders(CHECKOUT_MOCK)

  await visit(page, '/upgrade?checkout=success')
  const status = page.getByRole('status')
  // One status, neither none nor a duplicate left by a failed hydration.
  await expect(status).toHaveCount(1)
  await expect(status).toContainText('Payment is being processed')
  const checkAgain = page.getByRole('button', { name: 'Check again' })
  await expectMinTarget(checkAgain, 44)
  // A second purchase would pay again for the same Pro.
  await expect(buyButton(page)).toHaveCount(0)
  await expect(page.getByText('$2.99')).toHaveCount(0)
  await expectAccessible(page)

  isPro = true
  await checkAgain.click()
  await expect(page.getByText('Thanks, you\'re Pro.')).toBeVisible()
  await expect(checkAgain).toHaveCount(0)
  await expect(page.getByText('$2.99')).toHaveCount(0)
  await expectAccessible(page)

  await page.getByRole('link', { name: 'Back to workouts' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Your Pro plan' }).click()
  await expect(page).toHaveURL(/\/upgrade$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Your Pro plan' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Pro is active on your account.')
  await expect(page.getByText('$2.99')).toHaveCount(0)
  await expect(buyButton(page)).toHaveCount(0)
})

test('lets only Paddle report a purchase, and only an account start one', async ({ playwright, baseURL }) => {
  // A context of this fixture inherits the project's signed-in state unless it is told to start empty.
  const anonymous = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } })
  expect((await anonymous.post('/api/checkout')).status()).toBe(401)
  await anonymous.dispose()

  const completed = { event_id: 'evt_01hv8x2axb33yr5y238zfwcn5p', event_type: 'transaction.completed', data: { id: 'txn_01hv8wptq8987qeep44cyrewp9', status: 'completed' } }
  const report = (headers: Record<string, string>): Promise<number> => playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } })
    .then(api => api.post('/api/webhooks/paddle', { data: completed, headers }).then(response => response.status()).finally(() => api.dispose()))
  expect(await report({})).toBe(401)
  expect(await report({ 'Paddle-Signature': `ts=${Math.floor(Date.now() / 1000)};h1=${'a'.repeat(64)}` })).toBe(401)
})

const requireLocalWebhook = (baseURL?: string) => {
  test.skip(test.info().project.name !== 'desktop-light' || process.env.PADDLE_WEBHOOK_SECRET !== 'local_integration_test' || !['http://localhost:3000', 'http://localhost:3010'].includes(baseURL ?? ''), 'Local test destination only')
}

const sendWebhook = async (sender: APIRequestContext, data: string) => {
  const ts = Math.floor(Date.now() / 1000)
  const digest = createHmac('sha256', 'local_integration_test').update(`${ts}:${data}`).digest('hex')
  const response = await sender.post('/api/webhooks/paddle', { data, headers: { 'Content-Type': 'application/json', 'Paddle-Signature': `ts=${ts};h1=${digest}` } })
  expect(response.status(), await response.text()).toBe(200)
  return response.json()
}

for (const product of ['pro', 'coach'] as const) {
  test(`unlocks only ${product} once through a signed webhook and refreshes the return page`, async ({ playwright, page, baseURL }) => {
    requireLocalWebhook(baseURL)
    const state = await freshAccount(baseURL)
    await page.context().clearCookies()
    await page.context().addCookies(state.cookies)
    const coach = product === 'coach'
    const headers = { ...CHECKOUT_MOCK, ...COACH_MOCK }
    await page.setExtraHTTPHeaders(headers)
    await visit(page, coach ? '/upgrade/coach?checkout=success' : '/upgrade?checkout=success')
    await expect(page.getByText('Payment is being processed', { exact: false })).toBeVisible()
    const { user } = await (await page.request.get('/api/me')).json()
    const sender = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } })
    const id = randomUUID().replaceAll('-', '')
    const report = async (priceId: string) => {
      const data = JSON.stringify({
        event_id: `evt_${id}`, event_type: 'transaction.completed',
        data: {
          id: `txn_${id}`, status: 'completed', custom_data: { userId: user.id, email: user.email },
          details: { line_items: [{ price_id: priceId, quantity: 1 }], totals: { grand_total: coach ? '499' : '299', currency_code: 'USD' } }
        }
      })
      return sendWebhook(sender, data)
    }
    try {
      expect(await report('pri_other')).toEqual({ ignored: true })
      const priceId = coach ? 'pri_coachtest' : 'pri_gradustest'
      expect(await report(priceId)).toEqual({ outcome: 'granted' })
      expect(await report(priceId)).toEqual({ outcome: 'replay' })
      await expect(page.getByText(coach ? 'Thanks! AI Coach is now active.' : 'Thanks, you\'re Pro.')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Request a refund' })).toHaveAttribute('href', 'https://paddle.net/')
      expect(await (await page.request.get('/api/me')).json()).toMatchObject({ isPro: !coach, hasCoach: coach })
      expect((await page.request.post('/api/checkout', { headers, data: coach ? { product } : undefined })).status()).toBe(409)
      expect((await page.request.post('/api/checkout', { headers, data: { product: coach ? 'pro' : 'coach' } })).status()).toBe(200)
      expect(await (await page.request.get('/api/coach/status', { headers })).json()).toEqual({ enabled: true, remaining: coach ? null : FREE_COACH_PROMPTS_PER_WEEK })
      for (let i = 0; i <= FREE_COACH_PROMPTS_PER_WEEK; i++) {
        const plan = await page.request.post('/api/coach/plan', { headers, data: DEFAULT_COACH_FORM })
        expect(plan.status()).toBe(coach || i < FREE_COACH_PROMPTS_PER_WEEK ? 200 : 403)
      }
      if (coach) {
        await page.getByRole('link', { name: 'Open Coach' }).click()
        await expect(page).toHaveURL(/\/coach$/)
        await page.getByRole('button', { name: 'Account menu' }).click()
        await page.getByRole('menuitem', { name: 'Your AI Coach' }).click()
        await expect(page.getByRole('status')).toHaveText('AI Coach is active on your account.')
        await expect(page.getByText('$4.99')).toHaveCount(0)
      }
    } finally {
      await sender.dispose()
    }
  })
}

test('shows the guarantee for both purchases and lets guests read the policy in English and Czech', async ({ page }) => {
  for (const path of ['/upgrade', '/upgrade/coach']) {
    await visit(page, path)
    await expect(page.getByRole('link', { name: '14-day money-back guarantee' })).toHaveAttribute('href', '/refund-policy')
    await expect(page.getByRole('link', { name: 'Request a refund' })).toHaveCount(0)
  }
  await page.context().clearCookies()
  await visit(page, '/refund-policy')
  await expect(page.getByRole('heading', { level: 1, name: 'Refund policy' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Request a refund' })).toHaveAttribute('href', 'https://paddle.net/')
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Switch to Czech' }).click()
  await expect(page).toHaveURL(/\/cs\/refund-policy$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Podmínky vrácení peněz' })).toBeVisible()
})

test('applies signed refunds to just the original purchase and preserves saved workouts', async ({ playwright, baseURL, request }) => {
  requireLocalWebhook(baseURL)
  const headers = { ...CHECKOUT_MOCK, ...COACH_MOCK }
  const account = await playwright.request.newContext({ baseURL, storageState: await freshAccount(baseURL), extraHTTPHeaders: headers })
  const me = async () => (await account.get('/api/me')).json()
  const { user } = await me()
  const id = () => randomUUID().replaceAll('-', '')
  const report = (event_type: string, data: object) => sendWebhook(request, JSON.stringify({
    event_id: `evt_${id()}`, occurred_at: new Date().toISOString(), event_type, data
  }))
  const buy = (transaction: string, product: 'pro' | 'coach') => report('transaction.completed', {
    id: transaction, status: 'completed', custom_data: { userId: user.id },
    details: {
      line_items: [{ price_id: product === 'pro' ? 'pri_gradustest' : 'pri_coachtest', quantity: 1 }],
      totals: { grand_total: product === 'pro' ? '299' : '499', currency_code: 'USD' }
    }
  })
  const pro = `txn_${id()}`
  const coach = `txn_${id()}`
  const refund = (transaction_id: string, total: string, type = 'full') => ({
    id: `adj_${id()}`, transaction_id, action: 'refund', status: 'approved', type, totals: { total }, currency_code: 'USD'
  })
  try {
    await buy(pro, 'pro')
    await buy(coach, 'coach')
    const workout = {
      name: 'Pro workout', rounds: 5, roundBreakSeconds: 30,
      items: [{ exercise: { type: 'catalog', key: 'squat' }, mode: 'time', durationSeconds: 20, restSeconds: 10 }]
    }
    expect((await account.post('/api/workouts', { data: workout })).ok()).toBe(true)
    const declined = refund(pro, '299')
    await report('adjustment.created', { ...declined, status: 'pending_approval' })
    await report('adjustment.updated', { ...declined, status: 'rejected' })
    const pending = refund(pro, '299')
    await report('adjustment.created', { ...pending, status: 'pending_approval' })
    expect(await me()).toMatchObject({ isPro: true, hasCoach: true })
    expect(await report('adjustment.updated', pending)).toEqual({ outcome: 'refunded' })
    expect(await me()).toMatchObject({ isPro: false, hasCoach: true })
    expect(await (await account.get('/api/workouts')).json()).toMatchObject([workout])
    expect((await account.post('/api/workouts', { data: workout })).ok()).toBe(false)
    expect((await account.post('/api/checkout', { data: { product: 'pro' } })).status()).toBe(200)
    await buy(`txn_${id()}`, 'pro')
    expect(await report('adjustment.updated', pending)).toEqual({ outcome: 'replay' })
    const partial = refund(coach, '300', 'partial')
    await report('adjustment.created', partial)
    await report('adjustment.updated', partial)
    expect(await me()).toMatchObject({ isPro: true, hasCoach: true })
    await report('adjustment.created', refund(coach, '199', 'partial'))
    expect(await me()).toMatchObject({ isPro: true, hasCoach: false })
    expect(await (await account.get('/api/coach/status')).json()).toMatchObject({ remaining: FREE_COACH_PROMPTS_PER_WEEK })
    const early = `txn_${id()}`
    await report('adjustment.updated', refund(early, '499'))
    expect(await buy(early, 'coach')).toEqual({ outcome: 'refunded' })
    expect(await buy(coach, 'coach')).toEqual({ outcome: 'replay' })
    expect(await me()).toMatchObject({ isPro: true, hasCoach: false })
    const older = `txn_${id()}`
    await buy(older, 'coach')
    await buy(`txn_${id()}`, 'coach')
    await report('adjustment.created', refund(older, '499'))
    expect(await me()).toMatchObject({ isPro: true, hasCoach: true })
  } finally {
    await account.dispose()
  }
})
