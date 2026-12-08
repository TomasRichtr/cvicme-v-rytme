<script setup lang="ts">
import { FREE_MAX_WORKOUTS } from '#shared/workout/schema'
import type { Workout } from '#shared/workout/types'

const { t } = useI18n()
const errorToast = useErrorToast()
const { data: workouts, refresh } = await useFetch('/api/workouts')
const isPro = await useIsPro()

const list = computed(() => workouts.value ?? [])
const isWorkoutLimitReached = computed(() => !isPro.value && list.value.length >= FREE_MAX_WORKOUTS)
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
    errorToast(t('errors.deleteWorkout'), error, t('errors.retry'))
  }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <AppPageHeader :title="$t('workouts.title')">
      <template #actions>
        <UButton
          to="/workouts/new"
          icon="i-lucide-plus"
          :label="$t('workouts.new')"
          :disabled="isWorkoutLimitReached"
        />
      </template>
    </AppPageHeader>

    <AppUpgradeNote
      v-if="isWorkoutLimitReached"
      :note="$t('limits.workouts', { count: FREE_MAX_WORKOUTS })"
    />

    <UAlert
      v-if="workoutInProgress"
      icon="i-lucide-play"
      color="primary"
      variant="subtle"
      :title="$t('workouts.inProgressTitle')"
      :description="$t('workouts.inProgressDescription', { name: workoutInProgress.name })"
      :actions="[{ label: $t('workouts.continue'), icon: 'i-lucide-play', size: 'md', to: `/run/${workoutInProgress.id}` }, { label: $t('workouts.discard'), size: 'md', color: 'neutral', variant: 'ghost', onClick: discardRun }]"
    />

    <UEmpty
      v-if="list.length === 0"
      icon="i-lucide-dumbbell"
      :title="$t('workouts.emptyTitle')"
      :description="$t('workouts.emptyDescription')"
      :actions="[{ label: $t('workouts.create'), icon: 'i-lucide-plus', to: '/workouts/new' }]"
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
      :title="$t('workouts.deleteTitle')"
    >
      <template #body>
        <p class="text-muted">
          {{ $t('workouts.deleteBody', { name: workoutToDelete?.name }) }}
        </p>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            :label="$t('common.cancel')"
            @click="workoutToDelete = null"
          />
          <UButton
            color="error"
            icon="i-lucide-trash"
            :label="$t('workouts.deleteConfirm')"
            @click="removeWorkout"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
