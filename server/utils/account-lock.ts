import { eq } from 'drizzle-orm'
import { user } from '../database/schema'
import type { db } from './db'

// Serialize quota checks per account. NO KEY UPDATE stays compatible with foreign-key checks.
export const lockAccount = async (tx: Pick<typeof db, 'select'>, userId: string): Promise<void> => {
  await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for('no key update')
}
