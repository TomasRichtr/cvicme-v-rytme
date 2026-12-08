import { requireUser } from '~~/server/utils/auth'
import { listUserWorkouts } from '~~/server/utils/workouts'

export default defineEventHandler(async event => listUserWorkouts((await requireUser(event)).id))
