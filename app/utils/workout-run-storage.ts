import { z } from 'zod'

const STORAGE_KEY = 'cvicme-v-rytme:run'

const savedRunSchema = z.object({ workoutId: z.string(), stepIndex: z.number().int().min(0), startedAt: z.number() })

export type SavedRun = z.output<typeof savedRunSchema>

export const readSavedRun = (): SavedRun | null => {
  try {
    const parsed = savedRunSchema.safeParse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export const writeSavedRun = (run: SavedRun): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(run))
  } catch {
    // storage is best-effort: resume is simply unavailable
  }
}

export const clearSavedRun = (): void => localStorage.removeItem(STORAGE_KEY)
