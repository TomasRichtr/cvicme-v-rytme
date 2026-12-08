import { getUser, isProUser } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const user = await getUser(event)
  return { user, isPro: await isProUser(user) }
})
