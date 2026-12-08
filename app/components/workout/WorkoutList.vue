<script setup lang="ts">
import type { AlertProps, EmptyProps } from '@nuxt/ui'
import { FREE_MAX_WORKOUTS } from '#shared/workout/schema'
import type { Workout } from '#shared/workout/types'
import type { SavedRun } from '~/utils/workout-run-storage'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const errorToast = useErrorToast()
// Not awaited on the client, so a navigation shows the skeleton instead of holding the previous page.
const { data, pending, error, refresh } = await useFetch('/api/workouts', { lazy: true })
const isPro = await useIsPro()

const list = computed(() => data.value ?? [])
const isWorkoutLimitReached = computed(() => !isPro.value && list.value.length >= FREE_MAX_WORKOUTS)

// One tag narrows the list. It lives in the URL, so a reload or a bookmark keeps it.
const selectedTag = computed(() => (typeof route.query.tag === 'string' ? route.query.tag : ''))
const tagCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const workout of list.value) for (const { name } of workout.tags) counts.set(name, (counts.get(name) ?? 0) + 1)
  return [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([name, count]) => ({ name, count }))
})
// "" is "All".
const filters = computed(() => [{ name: '', count: list.value.length }, ...tagCounts.value])
const activeTag = computed(() => tagCounts.value.find(({ name }) => sameTag(name, selectedTag.value))?.name ?? '')
const filtered = computed(() => (selectedTag.value === '' ? list.value : list.value.filter(workout => hasTag(workout.tags.map(({ name }) => name), selectedTag.value))))

const selectTag = async (name: string): Promise<void> => {
  await router.replace({ query: name === '' ? {} : { tag: name } })
}

const showAllActions = computed<NonNullable<EmptyProps['actions']>>(() => [{ label: t('workouts.filter.showAll'), color: 'neutral', variant: 'outline', onClick: () => selectTag('') }])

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
        <!-- "New workout" stays the one solid action of the screen; the Coach is the prominent outline beside it. -->
        <UButton
          to="/coach"
          icon="i-lucide-sparkles"
          color="primary"
          variant="outline"
          :label="$t('coach.title')"
          class="w-full md:w-auto"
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

      <!-- One tag narrows the list; on phones the row scrolls instead of wrapping. -->
      <div
        v-if="filters.length > 1"
        class="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
        role="group"
        :aria-label="$t('workouts.filter.label')"
      >
        <UButton
          v-for="{ name, count } in filters"
          :key="name"
          color="neutral"
          variant="outline"
          :active="name === activeTag"
          active-color="primary"
          active-variant="outline"
          :icon="name === activeTag ? 'i-lucide-check' : undefined"
          :aria-pressed="name === activeTag"
          class="shrink-0"
          @click="selectTag(name)"
        >
          <span class="tabular-nums">
            {{ name === '' ? $t('workouts.filter.all') : name }}
            <span class="text-muted">
              {{ count }}
            </span>
          </span>
        </UButton>
      </div>

      <UEmpty
        v-if="list.length === 0"
        icon="i-lucide-dumbbell"
        :title="$t('workouts.emptyTitle')"
        :description="$t('workouts.emptyDescription')"
      />

      <!-- A tag the URL names that no routine uses any more. -->
      <UEmpty
        v-else-if="filtered.length === 0"
        icon="i-lucide-tag"
        :title="$t('workouts.filter.emptyTitle')"
        :actions="showAllActions"
      />

      <div
        v-else
        class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <WorkoutCard
          v-for="workout in filtered"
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
