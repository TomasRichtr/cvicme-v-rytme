import { isProUser, requireUser } from '~~/server/utils/auth'
import { isCoachAvailable } from '~~/server/utils/coach/generate'
import { countWeeklyPrompts } from '~~/server/utils/coach/prompts'
import { FREE_COACH_PROMPTS_PER_WEEK } from '#shared/coach/schema'

// Whether the Coach can run for this visitor, and on the free plan how many prompts the week has left (`null` on Pro).
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  if (!isCoachAvailable(event)) return { enabled: false, remaining: null }
  const isPro = await isProUser(user)
  const remaining = isPro ? null : Math.max(0, FREE_COACH_PROMPTS_PER_WEEK - (await countWeeklyPrompts(user.id)))
  return { enabled: true, remaining }
})
