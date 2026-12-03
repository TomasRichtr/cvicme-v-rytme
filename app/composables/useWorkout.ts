import type { Ref } from 'vue'
import type { Workout } from '#shared/workout/types'

export const useWorkout = async (): Promise<Ref<Workout | undefined>> => {
  const route = useRoute()
  const workoutId = computed(() => String(route.params.id))
  const { data: workout, error } = await useFetch(() => `/api/workouts/${workoutId.value}`)
  if (error.value) throw createError({ statusCode: 404, statusMessage: 'Workout not found', fatal: true })
  return workout
}
