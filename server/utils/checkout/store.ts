import { and, eq, sql } from 'drizzle-orm'
import { checkoutOrder, checkoutRefund, user } from '../../database/schema'
import { lockAccount } from '../account-lock'
import type { db } from '../db'
import { completeOrder, type OrderStore } from './order'
import type { CompletedOrder, RefundEvent } from './paddle'

type Queries = Pick<typeof db, 'insert' | 'select' | 'update' | 'execute'>

// Count each approval once, including separate partial refunds that together return the entire payment.
const fullyRefunded = async (tx: Queries, order: Pick<CompletedOrder, 'transactionId' | 'currency' | 'amount'>): Promise<boolean> => {
  const approvals = await tx.select({ type: checkoutRefund.type, amount: checkoutRefund.amount, currency: checkoutRefund.currency })
    .from(checkoutRefund).where(and(eq(checkoutRefund.transactionId, order.transactionId), eq(checkoutRefund.status, 'approved')))
  let total = 0
  for (const refund of approvals) {
    if (order.currency && refund.currency !== order.currency) continue
    if (refund.type === 'full') return true
    total += refund.amount
  }
  return order.amount > 0 && total >= order.amount
}

const orderStore = (tx: Queries): OrderStore => ({
  record: async ({ accountId, ...order }) => {
    const status = await fullyRefunded(tx, order) ? 'refunded' : 'completed'
    const recorded = await tx.insert(checkoutOrder).values({ ...order, status, userId: accountId }).onConflictDoNothing().returning({ id: checkoutOrder.id })
    return recorded.length ? status : 'replay'
  },
  accountId: async userId => (await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).limit(1))[0]?.id ?? null,
  // Addresses are compared without case: `user.email` is unique, but not necessarily stored in lower case.
  accountIdWithEmail: async email => (await tx.select({ id: user.id }).from(user).where(eq(sql`lower(${user.email})`, email)).limit(1))[0]?.id ?? null,
  grant: async (accountId, product): Promise<void> => {
    await tx.update(user).set(product === 'coach' ? { hasCoach: true } : { plan: 'pro' }).where(eq(user.id, accountId))
  }
})

const recordRefund = async (tx: Queries, refund: RefundEvent) => {
  const recorded = await tx.insert(checkoutRefund).values({ ...refund, occurredAt: new Date(refund.occurredAt) })
    .onConflictDoNothing().returning({ eventId: checkoutRefund.eventId })
  if (!recorded.length) return 'replay'
  if (refund.status !== 'approved') return refund.status

  const [order] = await tx.select().from(checkoutOrder).where(eq(checkoutOrder.transactionId, refund.transactionId))
  if (!order) return 'awaiting_order'
  if (order.status === 'refunded') return 'refunded'
  if (!await fullyRefunded(tx, order)) return 'partial'

  await tx.update(checkoutOrder).set({ status: 'refunded' }).where(eq(checkoutOrder.id, order.id))
  if (order.userId) {
    // A refund for an older payment must never undo a repurchase.
    await lockAccount(tx, order.userId)
    const [other] = await tx.select({ id: checkoutOrder.id }).from(checkoutOrder).where(and(
      eq(checkoutOrder.userId, order.userId), eq(checkoutOrder.product, order.product), eq(checkoutOrder.status, 'completed')
    )).limit(1)
    if (!other) await tx.update(user).set(order.product === 'coach' ? { hasCoach: false } : { plan: 'free' }).where(eq(user.id, order.userId))
  }
  return 'refunded'
}

export const applyCheckoutEvent = async (tx: Queries, event: CompletedOrder | RefundEvent) => {
  // Serialize deliveries for this transaction even when the order row doesn't exist yet.
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${event.transactionId}, 0))`)
  return 'adjustmentId' in event ? recordRefund(tx, event) : completeOrder(event, orderStore(tx))
}
