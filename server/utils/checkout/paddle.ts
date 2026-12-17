import { createHmac, timingSafeEqual } from 'node:crypto'
import { createError, getRequestHeader, type H3Event } from 'h3'
import { z } from 'zod'
import { CHECKOUT_PRODUCTS, type CheckoutProduct } from '../../../shared/checkout'
import { isCoachAvailable } from '../coach/availability'

type PriceIds = Record<CheckoutProduct, string>

export type PaddleConfig = { apiKey: string, webhookSecret: string, clientToken: string, priceIds: PriceIds, sandbox: boolean }

export const paddleConfig = (): PaddleConfig => ({
  apiKey: process.env.PADDLE_API_KEY ?? '',
  webhookSecret: process.env.PADDLE_WEBHOOK_SECRET ?? '',
  clientToken: process.env.PADDLE_CLIENT_TOKEN ?? '',
  priceIds: { pro: process.env.PADDLE_PRO_PRICE_ID ?? '', coach: process.env.PADDLE_COACH_PRICE_ID ?? '' },
  sandbox: process.env.PADDLE_SANDBOX === 'true'
})

export type CompletedOrder = { product: CheckoutProduct, eventId: string, transactionId: string, userId: string | null, email: string | null, amount: number, currency: string }

// Paddle's SDKs allow five seconds; the wider window covers clock drift, and a replay changes nothing.
const SIGNATURE_MAX_AGE_MS = 5 * 60_000
const REQUEST_TIMEOUT_MS = 10_000
// Only the dev server reads this header, where it stands in for a configured Paddle account; a build compiles the branch away.
const MOCK_HEADER = 'x-checkout-mock'
export const MOCK_TRANSACTION_ID = 'txn_e2e_checkout_mock'

const envelopeSchema = z.object({ event_id: z.string().regex(/^evt_[a-z\d]+$/), event_type: z.string(), occurred_at: z.unknown().optional(), data: z.unknown() })
const refundSchema = z.object({
  id: z.string().regex(/^adj_[a-z\d]+$/),
  transaction_id: z.string().regex(/^txn_[a-z\d]+$/),
  status: z.enum(['pending_approval', 'approved', 'rejected']),
  type: z.enum(['full', 'partial']).nullable(),
  currency_code: z.string().length(3),
  totals: z.object({ total: z.string().regex(/^\d+$/).transform(Number) })
})
// A completed line item's price determines what to unlock.
const transactionSchema = z.object({
  id: z.string().regex(/^txn_[a-z\d]+$/),
  status: z.string(),
  custom_data: z.record(z.string(), z.unknown()).nullish(),
  details: z.object({
    line_items: z.array(z.object({ price_id: z.string().nullable(), quantity: z.number() })),
    totals: z.object({ grand_total: z.string().regex(/^\d+$/).transform(Number).catch(0), currency_code: z.string().catch('') }).nullish()
  })
})
const createdSchema = z.object({ data: z.object({ id: z.string() }) })
const failureSchema = z.object({ error: z.object({ code: z.string() }) })

const presentText = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null)

export const isCheckoutConfigured = (config: PaddleConfig, product: CheckoutProduct): boolean =>
  Boolean(config.apiKey && config.webhookSecret && config.clientToken.startsWith(config.sandbox ? 'test_' : 'live_')
    && config.priceIds[product].startsWith('pri_') && config.priceIds.pro !== config.priceIds.coach)

export const isMockRequested = (event: H3Event): boolean => import.meta.dev && getRequestHeader(event, MOCK_HEADER) === '1'

// A product can be bought when Paddle is configured for it or the dev server's mock stands in; Coach also needs a model.
export const canCheckout = (event: H3Event, config: PaddleConfig, product: CheckoutProduct): boolean =>
  (product !== 'coach' || isCoachAvailable(event)) && (isMockRequested(event) || isCheckoutConfigured(config, product))

// `ts=<unix time>;h1=<HMAC-SHA256 of "<ts>:<raw body>" as hex>`, over the body exactly as it arrived.
// https://developer.paddle.com/webhooks/about/signature-verification
export const hasValidPaddleSignature = (rawBody: string, header: string | undefined, secret: string, now = Date.now()): boolean => {
  const parts = new URLSearchParams((header ?? '').replaceAll(';', '&'))
  const ts = parts.get('ts') ?? ''
  const h1 = parts.get('h1') ?? ''
  if (!secret || !/^\d+$/.test(ts) || !/^[0-9a-f]{64}$/.test(h1) || Math.abs(now - Number(ts) * 1000) > SIGNATURE_MAX_AGE_MS) return false
  const digest = createHmac('sha256', secret).update(`${ts}:${rawBody}`).digest('hex')
  return timingSafeEqual(Buffer.from(digest), Buffer.from(h1))
}

const parseRefund = (data: unknown, eventId: string, occurredAt: unknown) => {
  if (z.object({ action: z.string() }).parse(data).action !== 'refund') return null
  const refund = refundSchema.parse(data)
  return {
    eventId,
    occurredAt: z.iso.datetime({ offset: true }).parse(occurredAt),
    adjustmentId: refund.id,
    transactionId: refund.transaction_id,
    status: refund.status,
    type: refund.type ?? 'partial',
    amount: refund.totals.total,
    currency: refund.currency_code
  }
}

export type RefundEvent = NonNullable<ReturnType<typeof parseRefund>>

// Ignore unrelated events. Throw on unreadable purchases or refunds so Paddle retries them.
export const toCheckoutEvent = (rawBody: string, priceIds: PriceIds): CompletedOrder | RefundEvent | null => {
  const { event_id, event_type, occurred_at, data } = envelopeSchema.parse(JSON.parse(rawBody))
  if (event_type === 'adjustment.created' || event_type === 'adjustment.updated') return parseRefund(data, event_id, occurred_at)
  if (event_type !== 'transaction.completed') return null
  const transaction = transactionSchema.parse(data)
  if (transaction.status !== 'completed') return null
  if (priceIds.pro === priceIds.coach) throw new Error('Missing or duplicate Paddle prices')
  // Each checkout buys one product. Never infer it from the redirect or custom data.
  const products = CHECKOUT_PRODUCTS.filter(product => priceIds[product] && transaction.details.line_items.some(item => item.price_id === priceIds[product] && item.quantity > 0))
  const [product] = products
  if (!product || products.length !== 1) return null
  const totals = transaction.details.totals
  return {
    product,
    eventId: event_id,
    transactionId: transaction.id,
    userId: presentText(transaction.custom_data?.userId),
    email: presentText(transaction.custom_data?.email)?.toLowerCase() ?? null,
    amount: totals?.grand_total ?? 0,
    currency: totals?.currency_code ?? ''
  }
}

// One code for every way the checkout cannot open: 503 when Paddle is not configured, 502 when it did not play along.
export const checkoutUnavailable = (statusCode: 502 | 503): never => {
  throw createError({ statusCode, statusMessage: statusCode === 503 ? 'Checkout not configured' : 'Checkout unavailable', data: { code: 'checkout_unavailable' } })
}

// One request to Paddle. A failure is named by its status and error code alone: the answer quotes the e-mail that was sent.
export const createTransaction = async (config: PaddleConfig, product: CheckoutProduct, buyer: { id: string, email: string }): Promise<string> => {
  const base = config.sandbox ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com'
  const response = await fetch(`${base}/transactions`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: [{ price_id: config.priceIds[product], quantity: 1 }], custom_data: { userId: buyer.id, email: buyer.email } }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  }).catch(() => null)
  const payload: unknown = response ? await response.json().catch(() => null) : null
  const created = response?.ok ? createdSchema.safeParse(payload) : null
  if (!created?.success) {
    const status = response ? `HTTP ${response.status}` : 'no answer'
    console.error(`[checkout] Paddle did not create the transaction: ${status} ${failureSchema.safeParse(payload).data?.error.code ?? ''}`.trim())
    return checkoutUnavailable(502)
  }
  return created.data.data.id
}
