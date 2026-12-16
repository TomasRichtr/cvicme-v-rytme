import { accountAccess, getUser } from '~~/server/utils/auth'
import { isCheckoutConfigured, isMockRequested, paddleConfig } from '~~/server/utils/checkout/paddle'
import { isCoachAvailable } from '~~/server/utils/coach/availability'

export default defineEventHandler(async (event) => {
  const user = await getUser(event)
  const paddle = paddleConfig()
  const mocked = isMockRequested(event)
  return {
    user,
    ...await accountAccess(user),
    checkoutEnabled: mocked || isCheckoutConfigured(paddle, 'pro'),
    coachCheckoutEnabled: isCoachAvailable(event) && (mocked || isCheckoutConfigured(paddle, 'coach'))
  }
})
