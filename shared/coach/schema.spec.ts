import { describe, expect, it } from 'vitest'
import { COACH_LIMITATIONS, coachFormSchema, DEFAULT_COACH_FORM } from './schema'

const valid = { ...DEFAULT_COACH_FORM }

describe('coachFormSchema', () => {
  it('accepts the defaults and every category', () => {
    expect(coachFormSchema.parse(valid)).toEqual(valid)
    expect(coachFormSchema.parse({ ...valid, limitations: COACH_LIMITATIONS, scope: 'plan', sessionMinutes: 60, daysPerWeek: 7 })).toMatchObject({ limitations: COACH_LIMITATIONS, scope: 'plan' })
  })

  it('refuses anything but its own fields: no free text leaves for the model', () => {
    const { success } = coachFormSchema.safeParse({ ...valid, notes: 'my left knee hurts when I squat' })
    expect(success).toBe(false)
  })

  it('keeps "none" alone and lets an empty list mean no limitation', () => {
    expect(coachFormSchema.safeParse({ ...valid, limitations: [] }).success).toBe(true)
    expect(coachFormSchema.safeParse({ ...valid, limitations: ['none', 'knee'] }).success).toBe(false)
    expect(coachFormSchema.safeParse({ ...valid, limitations: ['back'] }).success).toBe(false)
  })

  it('offers only the listed goals, levels, sessions, equipment and scopes', () => {
    for (const patch of [{ goal: 'toning' }, { level: 'expert' }, { sessionMinutes: 25 }, { equipment: 'kettlebell' }, { scope: 'week' }]) {
      expect(coachFormSchema.safeParse({ ...valid, ...patch }).success, JSON.stringify(patch)).toBe(false)
    }
    for (const daysPerWeek of [1, 7]) expect(coachFormSchema.safeParse({ ...valid, daysPerWeek }).success).toBe(true)
    for (const daysPerWeek of [0, 8, 2.5]) expect(coachFormSchema.safeParse({ ...valid, daysPerWeek }).success).toBe(false)
  })
})
