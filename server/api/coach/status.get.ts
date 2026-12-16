import { accountAccess, requireUser } from '~~/server/utils/auth'
import { isCoachAvailable } from '~~/server/utils/coach/availability'
import { countWeeklyPrompts } from '~~/server/utils/coach/prompts'
import { FREE_COACH_PROMPTS_PER_WEEK } from '#shared/coach/schema'

// Whether the Coach can run for this visitor, and how many prompts remain this week (`null` for unlimited access).
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  if (!isCoachAvailable(event)) return { enabled: false, remaining: null }
  const { hasCoach } = await accountAccess(user)
  const remaining = hasCoach ? null : Math.max(0, FREE_COACH_PROMPTS_PER_WEEK - (await countWeeklyPrompts(user.id)))
  return { enabled: true, remaining }
})
