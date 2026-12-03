import { getUser } from '~~/server/utils/auth'

export default defineEventHandler(async event => ({ user: await getUser(event) }))
