import type { APIRequestContext, APIResponse } from '@playwright/test'
import type { CoachPlan } from '../../shared/coach/plan'

export const COACH_NAME = 'E2E coach routine'
export const COACH_TAG = 'E2E coach'
// Only the dev server reads this header, where it swaps the model for a deterministic fake; a build compiles that away.
export const COACH_MOCK = { 'x-coach-mock': '1' } as const

export const coachStatus = (enabled: boolean, remaining: number | null): { enabled: boolean, remaining: number | null } => ({ enabled, remaining })

// What the Coach answers in the specs: one routine of a program, so saving lands on the list filtered by its tag.
export const coachPlan = (): CoachPlan => ({
  routines: [{
    name: COACH_NAME,
    rounds: 3,
    roundBreakSeconds: 30,
    tags: [COACH_TAG],
    items: [
      { exercise: { type: 'catalog', key: 'jumping-jack' }, mode: 'time', durationSeconds: 30, restSeconds: 15 },
      { exercise: { type: 'catalog', key: 'squat' }, mode: 'reps', targetReps: 12, restSeconds: 20 }
    ]
  }],
  note: 'Start gently and add a round in the third week.'
})

export const coachApi = (api: APIRequestContext, method: 'get' | 'post', path: string, data?: unknown): Promise<APIResponse> => {
  return api[method](path, { headers: COACH_MOCK, ...(data === undefined ? {} : { data }) })
}
