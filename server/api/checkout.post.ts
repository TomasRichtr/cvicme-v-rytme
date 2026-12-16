import { createError } from 'h3'
import { z } from 'zod'
import { CHECKOUT_PRODUCTS } from '#shared/checkout'
import { accountAccess, requireUser } from '~~/server/utils/auth'
import { checkoutUnavailable, createTransaction, isCheckoutConfigured, isMockRequested, MOCK_TRANSACTION_ID, paddleConfig } from '~~/server/utils/checkout/paddle'
import { isCoachAvailable } from '~~/server/utils/coach/availability'
import { validateBody } from '~~/server/utils/validation'

// Older Pro clients send an empty request. A supplied product must always be recognised.
const checkoutSchema = z.strictObject({ product: z.enum(CHECKOUT_PRODUCTS) }).default({ product: 'pro' })

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const { product } = await validateBody(event, checkoutSchema)
  const paddle = paddleConfig()
  const mocked = isMockRequested(event)
  if (!isCheckoutConfigured(paddle, product) && !mocked) checkoutUnavailable(503)
  if (product === 'coach' && !isCoachAvailable(event)) checkoutUnavailable(503)
  const { isPro, hasCoach } = await accountAccess(user)
  if (product === 'pro' ? isPro : hasCoach) throw createError({ statusCode: 409, statusMessage: 'Already purchased', data: { code: `already_${product}` } })
  const transactionId = mocked ? MOCK_TRANSACTION_ID : await createTransaction(paddle, product, user)
  return { transactionId, clientToken: paddle.clientToken, sandbox: paddle.sandbox }
})
