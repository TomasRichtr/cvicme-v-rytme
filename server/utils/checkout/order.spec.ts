import { describe, expect, it } from 'vitest'
import { completeOrder, type OrderOutcome, type OrderStore, type RecordedOrder } from './order'
import type { CompletedOrder } from './paddle'

const address = ['buyer', 'example.invalid'].join('@')

const order = (patch: Partial<RecordedOrder> = {}): CompletedOrder => ({ product: 'pro', eventId: 'evt_01hv8x2axb33yr5y238zfwcn5p', transactionId: 'txn_01hv8wptq8987qeep44cyrewp9', userId: 'user_1', email: null, amount: 299, currency: 'USD', ...patch })

// A stand-in for the database transaction: the accounts, what is on record, and who was given Pro.
const memoryStore = (accounts: Record<string, { email: string }>): { store: OrderStore, recorded: RecordedOrder[], pro: string[], coach: string[] } => {
  const recorded: RecordedOrder[] = []
  const pro: string[] = []
  const coach: string[] = []
  return {
    recorded,
    pro,
    coach,
    store: {
      // Like the table: an event is on record by its id, a transaction by its own.
      record: async (entry) => {
        if (recorded.some(({ eventId, transactionId }) => eventId === entry.eventId || transactionId === entry.transactionId)) return 'replay'
        recorded.push(entry)
        return 'completed'
      },
      accountId: async userId => (Object.hasOwn(accounts, userId) ? userId : null),
      accountIdWithEmail: async email => Object.entries(accounts).find(([, account]) => account.email === email)?.[0] ?? null,
      grant: async (accountId, product) => {
        if (product === 'coach') coach.push(accountId)
        else pro.push(accountId)
      }
    }
  }
}

describe('completeOrder', () => {
  it('gives Pro to the account the transaction names and records the order against it', async () => {
    const { store, recorded, pro } = memoryStore({ user_1: { email: address } })
    const outcome: OrderOutcome = await completeOrder(order(), store)
    expect(outcome).toBe('granted')
    expect(pro).toEqual(['user_1'])
    expect(recorded).toEqual([order({ accountId: 'user_1' })])
  })

  it('grants Coach independently and only once', async () => {
    const { store, coach, pro, recorded } = memoryStore({ user_1: { email: address } })
    const purchase = order({ product: 'coach', amount: 499 })
    expect(await completeOrder(purchase, store)).toBe('granted')
    expect(await completeOrder(purchase, store)).toBe('replay')
    expect(coach).toEqual(['user_1'])
    expect(pro).toEqual([])
    expect(recorded[0]?.product).toBe('coach')
  })

  it('falls back to the account with the e-mail when the id is unknown', async () => {
    const { store, pro, recorded } = memoryStore({ user_2: { email: address } })
    // `toCheckoutEvent` hands the address over in lower case.
    expect(await completeOrder(order({ userId: 'deleted_account', email: address }), store)).toBe('granted')
    expect(pro).toEqual(['user_2'])
    expect(recorded[0]?.accountId).toBe('user_2')
  })

  it('records a purchase that matches no account without giving anyone Pro', async () => {
    const { store, pro, recorded } = memoryStore({})
    expect(await completeOrder(order({ userId: 'nobody', email: address }), store)).toBe('unmatched')
    expect(pro).toEqual([])
    expect(recorded).toEqual([order({ userId: 'nobody', email: address, accountId: null })])
  })

  it('records an event once: a replay changes nothing', async () => {
    const { store, pro, recorded } = memoryStore({ user_1: { email: address } })
    expect(await completeOrder(order(), store)).toBe('granted')
    expect(await completeOrder(order(), store)).toBe('replay')
    expect(await completeOrder(order({ eventId: 'evt_01hv8x2axb33yr5y238zfwcn5q' }), store)).toBe('replay')
    expect(pro).toEqual(['user_1'])
    expect(recorded).toHaveLength(1)
  })
})
