import { createError, getRequestHeader, readRawBody } from 'h3'
import { completeOrder } from '~~/server/utils/checkout/order'
import { hasValidPaddleSignature, paddleConfig, toCompletedOrder } from '~~/server/utils/checkout/paddle'
import { orderStore } from '~~/server/utils/checkout/store'
import { db } from '~~/server/utils/db'

// Paddle reports a finished purchase here. The signature is the only proof that a request is Paddle's, so nothing else
// is read before it holds; every other answer than 200 makes Paddle send the event again.
export default defineEventHandler(async (event) => {
  // The text is what Paddle signed; parsing it before verifying would change it.
  const paddle = paddleConfig()
  const rawBody = (await readRawBody(event)) ?? ''
  if (!hasValidPaddleSignature(rawBody, getRequestHeader(event, 'paddle-signature'), paddle.webhookSecret)) {
    console.error('[checkout] webhook refused: the signature does not verify')
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }
  const order = toCompletedOrder(rawBody, paddle.priceIds)
  if (!order) return { ignored: true }
  const outcome = await db.transaction(tx => completeOrder(order, orderStore(tx)))
  console.log(`[checkout] ${order.transactionId} ${outcome}`)
  return { outcome }
})
