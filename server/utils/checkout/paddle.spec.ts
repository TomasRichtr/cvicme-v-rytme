import { createHmac } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTransaction, hasValidPaddleSignature, isCheckoutConfigured, toCheckoutEvent } from './paddle'

const priceIds = { pro: 'pri_pro', coach: 'pri_coach' }
const SIGNING_KEY = 'paddle_ntfset_01gkpjp8bkm3tm53kdgkx6sms7'
const NOW = 1_700_000_000_000
const BODY = JSON.stringify({ event_id: 'evt_01hv8x2axb33yr5y238zfwcn5p', note: 'Příliš žluťoučký kůň' })

// What Paddle sends: the HMAC-SHA256 of "<timestamp>:<body>" as hex. https://developer.paddle.com/webhooks/about/signature-verification
const signatureOf = (rawBody: string, key = SIGNING_KEY, seconds = NOW / 1000): string => `ts=${seconds};h1=${createHmac('sha256', key).update(`${seconds}:${rawBody}`).digest('hex')}`

describe('hasValidPaddleSignature', () => {
  it('accepts the header computed over the body exactly as it arrived', () => {
    expect(hasValidPaddleSignature(BODY, signatureOf(BODY), SIGNING_KEY, NOW)).toBe(true)
  })

  it('refuses another key, a changed body and a changed header', () => {
    expect(hasValidPaddleSignature(BODY, signatureOf(BODY, 'another-key'), SIGNING_KEY, NOW)).toBe(false)
    expect(hasValidPaddleSignature(`${BODY} `, signatureOf(BODY), SIGNING_KEY, NOW)).toBe(false)
    expect(hasValidPaddleSignature(BODY, signatureOf(BODY).replace('h1=', 'h2='), SIGNING_KEY, NOW)).toBe(false)
  })

  it('refuses a missing, malformed or empty header and an empty key', () => {
    for (const header of [undefined, '', 'ts=1700000000', 'h1=eb4d0dc8', 'ts=x;h1=eb4d0dc8', `ts=1700000000;h1=${'z'.repeat(64)}`]) {
      expect(hasValidPaddleSignature(BODY, header, SIGNING_KEY, NOW), String(header)).toBe(false)
    }
    expect(hasValidPaddleSignature(BODY, signatureOf(BODY), '', NOW)).toBe(false)
  })

  it('refuses a timestamp outside the window, past or future', () => {
    expect(hasValidPaddleSignature(BODY, signatureOf(BODY, SIGNING_KEY, NOW / 1000 - 299), SIGNING_KEY, NOW)).toBe(true)
    expect(hasValidPaddleSignature(BODY, signatureOf(BODY, SIGNING_KEY, NOW / 1000 - 301), SIGNING_KEY, NOW)).toBe(false)
    expect(hasValidPaddleSignature(BODY, signatureOf(BODY, SIGNING_KEY, NOW / 1000 + 301), SIGNING_KEY, NOW)).toBe(false)
  })
})

describe('toCompletedOrder', () => {
  const toCompletedOrder = (raw: string) => toCheckoutEvent(raw, priceIds)
  const line_items = [{ price_id: 'pri_pro', quantity: 1 }]
  const address = ['Buyer', 'example.invalid'].join('@')
  const completed = (data: unknown): string => JSON.stringify({ event_id: 'evt_01hv8x2axb33yr5y238zfwcn5p', event_type: 'transaction.completed', occurred_at: '2024-04-12T10:18:50Z', data })

  it('reads the order of a completed transaction', () => {
    const data = {
      id: 'txn_01hv8wptq8987qeep44cyrewp9',
      status: 'completed',
      custom_data: { userId: 'user_1', email: address, note: 'ignored' },
      details: { totals: { grand_total: '299', currency_code: 'USD', tax: '23' }, line_items }
    }
    expect(toCompletedOrder(completed(data))).toEqual({ product: 'pro', eventId: 'evt_01hv8x2axb33yr5y238zfwcn5p', transactionId: 'txn_01hv8wptq8987qeep44cyrewp9', userId: 'user_1', email: address.toLowerCase(), amount: 299, currency: 'USD' })
  })

  it('ignores other products and incomplete transactions', () => {
    const data = { id: 'txn_123', status: 'completed', details: { line_items } }
    expect(toCheckoutEvent(completed(data), { ...priceIds, pro: 'pri_other' })).toBeNull()
    expect(toCompletedOrder(completed({ ...data, status: 'paid' }))).toBeNull()
    expect(() => toCheckoutEvent(completed(data), { pro: '', coach: '' })).toThrow()
  })

  it('grants only the purchased product, ignoring custom product claims and empty quantities', () => {
    const item = { price_id: priceIds.coach, quantity: 1 }
    const data = { id: 'txn_123', status: 'completed', custom_data: { product: 'pro' }, details: { line_items: [item] } }
    expect(toCompletedOrder(completed(data))).toMatchObject({ product: 'coach' })
    expect(toCompletedOrder(completed({ ...data, details: { line_items: [{ ...item, quantity: 0 }] } }))).toBeNull()
    expect(toCompletedOrder(completed({ ...data, details: { line_items: [...line_items, item] } }))).toBeNull()
    expect(() => toCheckoutEvent(completed(data), { pro: 'pri_coach', coach: 'pri_coach' })).toThrow()
  })

  it('ignores every other event', () => {
    for (const event_type of ['transaction.paid', 'transaction.created', 'customer.created', 'payout.paid']) {
      expect(toCompletedOrder(JSON.stringify({ event_id: 'evt_01hv8x2axb33yr5y238zfwcn5p', event_type, data: { id: 'ctm_01grnn4zta5a1mf02jjze7y2ys' } })), event_type).toBeNull()
    }
  })

  it('reads a purchase without custom data or totals, as one made outside this app', () => {
    expect(toCompletedOrder(completed({ id: 'txn_01hv8wptq8987qeep44cyrewp9', status: 'completed', details: { line_items }, custom_data: null }))).toEqual({
      product: 'pro', eventId: 'evt_01hv8x2axb33yr5y238zfwcn5p', transactionId: 'txn_01hv8wptq8987qeep44cyrewp9', userId: null, email: null, amount: 0, currency: ''
    })
    expect(toCompletedOrder(completed({ id: 'txn_01hv8wptq8987qeep44cyrewp9', status: 'completed', custom_data: { userId: 42, email: ' ' }, details: { line_items, totals: { grand_total: 'n/a' } } }))).toMatchObject({ userId: null, email: null, amount: 0 })
  })

  it('throws when a payload cannot be read, so that the caller does not acknowledge it', () => {
    for (const raw of ['{', '[]', '{}', completed({}), completed({ id: 'not-a-transaction' })]) {
      expect(() => toCompletedOrder(raw)).toThrow()
    }
  })
})

describe('Paddle checkout', () => {
  const config = { apiKey: 'sandbox-key', webhookSecret: SIGNING_KEY, sandbox: true, clientToken: 'test_token', priceIds }
  const buyer = { id: 'user_1', email: 'buyer@example.invalid' }

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('keeps checkout disabled when fulfillment is unavailable or the token environment differs', () => {
    expect(isCheckoutConfigured(config, 'pro')).toBe(true)
    expect(isCheckoutConfigured({ ...config, webhookSecret: '' }, 'pro')).toBe(false)
    expect(isCheckoutConfigured({ ...config, sandbox: false }, 'pro')).toBe(false)
  })

  it('enables each price separately and refuses duplicate configuration', () => {
    const proOnly = { ...config, priceIds: { pro: priceIds.pro, coach: '' } }
    expect(isCheckoutConfigured(proOnly, 'pro')).toBe(true)
    expect(isCheckoutConfigured(proOnly, 'coach')).toBe(false)
    expect(isCheckoutConfigured({ ...config, priceIds: { pro: '', coach: priceIds.coach } }, 'coach')).toBe(true)
    expect(isCheckoutConfigured({ ...config, priceIds: { pro: priceIds.pro, coach: priceIds.pro } }, 'coach')).toBe(false)
  })

  it.each(['pro', 'coach'] as const)('creates one %s item for the signed-in buyer in sandbox', async (product) => {
    const request = vi.fn().mockResolvedValue(Response.json({ data: { id: 'txn_123' } }))
    vi.stubGlobal('fetch', request)
    expect(await createTransaction(config, product, buyer)).toBe('txn_123')
    expect(request).toHaveBeenCalledWith('https://sandbox-api.paddle.com/transactions', expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({ Authorization: 'Bearer sandbox-key' }),
      body: JSON.stringify({ items: [{ price_id: priceIds[product], quantity: 1 }], custom_data: { userId: buyer.id, email: buyer.email } })
    }))
  })

  it('reports a provider failure without exposing the buyer', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: { code: 'invalid_field', detail: buyer.email } }, { status: 400 })))
    await expect(createTransaction(config, 'pro', buyer)).rejects.toMatchObject({ statusCode: 502 })
    expect(log).toHaveBeenCalledWith('[checkout] Paddle did not create the transaction: HTTP 400 invalid_field')
  })
})

describe('Paddle refunds', () => {
  const refund = { id: 'adj_123', transaction_id: 'txn_123', action: 'refund', status: 'approved', type: 'full', totals: { total: '499' }, currency_code: 'USD' }
  const parse = (data: object, event_type = 'adjustment.created') => toCheckoutEvent(JSON.stringify({
    event_id: 'evt_123', event_type, occurred_at: '2026-01-01T00:00:00.123456Z', data
  }), priceIds)

  it.each(['adjustment.created', 'adjustment.updated'])('reads approvals on %s using the original transaction', (eventType) => {
    expect(parse({ ...refund, custom_data: { product: 'pro', userId: 'other' } }, eventType)).toEqual({
      eventId: 'evt_123', occurredAt: '2026-01-01T00:00:00.123456Z', adjustmentId: 'adj_123', transactionId: 'txn_123',
      status: 'approved', type: 'full', amount: 499, currency: 'USD'
    })
  })

  it('ignores credits and disputes and rejects malformed refunds', () => {
    for (const action of ['credit', 'chargeback', 'chargeback_warning']) expect(parse({ action })).toBeNull()
    expect(() => parse({ ...refund, transaction_id: null })).toThrow()
    expect(() => parse({ ...refund, totals: { total: '-1' } })).toThrow()
    expect(() => parse({ ...refund, status: 'completed' })).toThrow()
  })

  it('never infers a full refund from a missing classification', () => {
    expect(parse({ ...refund, type: null, totals: { total: '50' } })).toMatchObject({ type: 'partial', amount: 50 })
  })
})
