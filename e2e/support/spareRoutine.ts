import { closeSync, mkdirSync, openSync, rmSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

// A save that holds the lock longer than this was abandoned by a killed worker.
const STALE_MS = 30_000
const LOCK = resolve(import.meta.dirname, '../../test-results/.spare-routine.lock')

const lockIsStale = (): boolean => {
  try {
    return Date.now() - statSync(LOCK).mtimeMs > STALE_MS
  } catch {
    return false
  }
}

const tryLock = (): boolean => {
  if (lockIsStale()) rmSync(LOCK, { force: true })
  try {
    closeSync(openSync(LOCK, 'wx'))
    return true
  } catch {
    return false
  }
}

// The free plan leaves one routine beside the two seeded ones, and parallel workers are separate processes.
export const withSpareRoutine = async <T>(save: () => Promise<T>): Promise<T> => {
  mkdirSync(dirname(LOCK), { recursive: true })
  const deadline = Date.now() + STALE_MS
  while (!tryLock()) {
    if (Date.now() > deadline) throw new Error('Timed out waiting for the spare routine')
    await sleep(100)
  }
  try {
    return await save()
  } finally {
    rmSync(LOCK, { force: true })
  }
}
