<script setup lang="ts">
import type { AlertProps } from '@nuxt/ui'
import { FREE_MAX_WORKOUTS } from '#shared/workout/schema'
import type { Workout } from '#shared/workout/types'
import type { SavedRun } from '~/utils/workout-run-storage'

const { t } = useI18n()
const errorToast = useErrorToast()
// Not awaited on the client, so a navigation shows the skeleton instead of holding the previous page.
const { data, pending, error, refresh } = await useFetch('/api/workouts', { lazy: true })
const isPro = await useIsPro()

const list = computed(() => data.value ?? [])
const isWorkoutLimitReached = computed(() => !isPro.value && list.value.length >= FREE_MAX_WORKOUTS)

const savedRun = shallowRef<SavedRun | null>(null)
onMounted(() => {
  savedRun.value = readSavedRun()
})
const workoutInProgress = computed(() => list.value.find(({ id }) => id === savedRun.value?.workoutId) ?? null)

const { target: workoutToDelete, isOpen: isDeleteConfirmOpen, open: confirmDelete } = useConfirmDialog<Workout>()
const { target: workoutToDiscard, isOpen: isDiscardConfirmOpen, open: confirmDiscard } = useConfirmDialog<Workout>()

const progressActions = computed<NonNullable<AlertProps['actions']>>(() => {
  const workout = workoutInProgress.value
  return workout
    ? [
        { label: t('workouts.continue'), icon: 'i-lucide-play', size: 'md', color: 'primary', variant: 'outline', to: `/run/${workout.id}` },
        { label: t('workouts.discard'), size: 'md', color: 'neutral', variant: 'ghost', onClick: () => confirmDiscard(workout) }
      ]
    : []
})

const retryActions = computed<NonNullable<AlertProps['actions']>>(() => [{ label: t('common.retry'), icon: 'i-lucide-rotate-ccw', color: 'neutral', variant: 'outline', onClick: () => refresh() }])

const discardRun = (): void => {
  clearSavedRun()
  savedRun.value = null
  isDiscardConfirmOpen.value = false
}

const removeWorkout = async (): Promise<void> => {
  const workout = workoutToDelete.value
  if (!workout) return
  isDeleteConfirmOpen.value = false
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
          class="w-full md:w-auto"
          :disabled="isWorkoutLimitReached"
        />
      </template>
    </AppPageHeader>

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-exclamation-point"
      :title="$t('workouts.loadFailed')"
      :actions="retryActions"
    />

    <div
      v-else-if="pending"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
    >
      <USkeleton
        v-for="index in 3"
        :key="index"
        class="h-48 animate-none motion-safe:animate-pulse"
      />
    </div>

    <template v-else>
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
        :actions="progressActions"
      />

      <UEmpty
        v-if="list.length === 0"
        icon="i-lucide-dumbbell"
        :title="$t('workouts.emptyTitle')"
        :description="$t('workouts.emptyDescription')"
      />

      <div
        v-else
        class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <WorkoutCard
          v-for="workout in list"
          :key="workout.id"
          :workout="workout"
          @delete="confirmDelete($event)"
        />
      </div>
    </template>

    <AppConfirmDialog
      v-model:open="isDeleteConfirmOpen"
      :title="$t('workouts.deleteTitle')"
      :description="$t('workouts.deleteBody', { name: workoutToDelete?.name })"
      :confirm-label="$t('workouts.deleteConfirm')"
      @confirm="removeWorkout"
    />

    <AppConfirmDialog
      v-model:open="isDiscardConfirmOpen"
      :title="$t('workouts.discardTitle')"
      :description="$t('workouts.discardBody', { name: workoutToDiscard?.name })"
      :confirm-label="$t('workouts.discard')"
      @confirm="discardRun"
    />
  </div>
</template>
