import { requireUser } from '~~/server/utils/auth'
import { listCustomExercises } from '~~/server/utils/custom-exercises'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  return listCustomExercises(user.id)
})
