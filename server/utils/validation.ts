import { createError, readBody, type H3Event } from 'h3'
import { z } from 'zod'

export const validateBody = async <T>(event: H3Event, schema: z.ZodType<T>): Promise<T> => {
  const parsed = schema.safeParse(await readBody(event))
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: 'Bad Request', data: { ...z.treeifyError(parsed.error), message: parsed.error.issues[0]?.message } })
  return parsed.data
}
