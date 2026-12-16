import type { CompletedOrder } from './paddle'

export type RecordedOrder = CompletedOrder & { accountId: string | null }

// The queries of one database transaction, so that an order is never recorded without the access it grants, nor the reverse.
export type OrderStore = {
  record: (order: RecordedOrder) => Promise<'completed' | 'refunded' | 'replay'>
  accountId: (userId: string) => Promise<string | null>
  accountIdWithEmail: (email: string) => Promise<string | null>
  grant: (accountId: string, product: CompletedOrder['product']) => Promise<void>
}

export type OrderOutcome = 'granted' | 'unmatched' | 'replay' | 'refunded'

// The purchase is for the account named in the transaction, else for the account with that e-mail. Recording alone
// decides whether anything happens, so Paddle may send the same event again.
export const completeOrder = async (order: CompletedOrder, store: OrderStore): Promise<OrderOutcome> => {
  const accountId = (order.userId ? await store.accountId(order.userId) : null) ?? (order.email ? await store.accountIdWithEmail(order.email) : null)
  const status = await store.record({ ...order, accountId })
  if (status !== 'completed') return status
  if (!accountId) return 'unmatched'
  await store.grant(accountId, order.product)
  return 'granted'
}
