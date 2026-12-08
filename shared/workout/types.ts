import type { ExerciseMode } from '../exercises'

export type ExerciseRef = Readonly<{ type: 'catalog', key: string }> | Readonly<{ type: 'custom', name: string }>

export type CustomExercise = Readonly<{ id: string, name: string, mode: ExerciseMode }>

export type WorkoutItem = Readonly<{
  exercise: ExerciseRef
  mode: ExerciseMode
  durationSeconds?: number
  targetReps?: number
  restSeconds: number
}>

export type WorkoutPlan = Readonly<{
  name: string
  rounds: number
  roundBreakSeconds: number
  items: readonly WorkoutItem[]
}>

export type Workout = WorkoutPlan & Readonly<{
  id: string
  createdAt: string
  updatedAt: string
}>
