import { accountAccess, getUser } from '~~/server/utils/auth'
import { canCheckout, paddleConfig } from '~~/server/utils/checkout/paddle'

export default defineEventHandler(async (event) => {
  const user = await getUser(event)
  const paddle = paddleConfig()
  return {
    user,
    ...await accountAccess(user),
    checkoutEnabled: canCheckout(event, paddle, 'pro'),
    coachCheckoutEnabled: canCheckout(event, paddle, 'coach')
  }
})
