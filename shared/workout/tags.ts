import type { WorkoutPlanInput } from './types'

export const sameTag = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

export const hasTag = (tags: readonly string[], name: string): boolean => tags.some(tag => sameTag(tag, name))

// The program tag: the first tag of the first routine that every routine repeats, whatever its case.
export const programTag = (routines: readonly WorkoutPlanInput[]): string | undefined => {
  const [first] = routines
  return first?.tags.find(tag => routines.every(({ tags }) => hasTag(tags, tag)))
}
