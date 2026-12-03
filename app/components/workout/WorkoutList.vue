<script setup lang="ts">
import type { Workout } from '#shared/workout/types'

const errorToast = useErrorToast()
const { data: workouts, refresh } = await useFetch('/api/workouts')

const list = computed(() => workouts.value ?? [])
const workoutInProgress = shallowRef<Workout | null>(null)
const workoutToDelete = shallowRef<Workout | null>(null)

const isDeleteConfirmOpen = computed({
  get: (): boolean => workoutToDelete.value !== null,
  set: (isOpen: boolean): void => {
    if (!isOpen) workoutToDelete.value = null
  }
})

onMounted(() => {
  const saved = readSavedRun()
  workoutInProgress.value = list.value.find(({ id }) => id === saved?.workoutId) ?? null
})

const discardRun = (): void => {
  clearSavedRun()
  workoutInProgress.value = null
}

const removeWorkout = async (): Promise<void> => {
  const workout = workoutToDelete.value
  if (!workout) return
  workoutToDelete.value = null
  try {
    await $fetch(`/api/workouts/${workout.id}`, { method: 'DELETE' })
    await refresh()
  } catch (error) {
    errorToast('Could not delete the workout', error, 'Please try again.')
  }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-2xl font-bold text-highlighted sm:text-3xl">
        Your workouts
      </h1>
      <UButton
        to="/workouts/new"
        icon="i-lucide-plus"
        label="New workout"
        size="lg"
      />
    </div>

    <UAlert
      v-if="workoutInProgress"
      icon="i-lucide-play"
      color="primary"
      variant="subtle"
      title="Workout in progress"
      :description="`${workoutInProgress.name} is paused where you left it.`"
      :actions="[{ label: 'Continue', icon: 'i-lucide-play', to: `/run/${workoutInProgress.id}` }, { label: 'Discard', color: 'neutral', variant: 'ghost', onClick: discardRun }]"
    />

    <UEmpty
      v-else-if="list.length === 0"
      icon="i-lucide-dumbbell"
      title="No workouts yet"
      description="Build your first exercise and rest routine."
      :actions="[{ label: 'Create a workout', icon: 'i-lucide-plus', to: '/workouts/new' }]"
    />

    <div
      v-else
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <WorkoutCard
        v-for="workout in list"
        :key="workout.id"
        :workout="workout"
        @delete="workoutToDelete = $event"
      />
    </div>

    <UModal
      v-model:open="isDeleteConfirmOpen"
      title="Delete this workout?"
    >
      <template #body>
        <p class="text-muted">
          “{{ workoutToDelete?.name }}” will be removed permanently.
        </p>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-3">
          <UButton
            color="neutral"
            variant="ghost"
            label="Cancel"
            @click="workoutToDelete = null"
          />
          <UButton
            color="error"
            icon="i-lucide-trash"
            label="Delete workout"
            @click="removeWorkout"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
