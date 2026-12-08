<script setup lang="ts">
import { DEFAULT_EXERCISES } from '#shared/exercises'
import { estimateDurationSeconds, exerciseName } from '#shared/workout/timeline'
import type { Workout, WorkoutItem } from '#shared/workout/types'

const props = defineProps<{ workout: Workout }>()
defineEmits<{ delete: [workout: Workout] }>()

const { t } = useI18n()
const exerciseLabel = (item: WorkoutItem): string => exerciseName(item, key => t(`exercises.${key}.name`))

const meta = computed(() => {
  const { rounds, roundBreakSeconds, items } = props.workout
  const parts = [t('workouts.rounds', rounds), t('workouts.exercises', items.length)]
  if (roundBreakSeconds > 0) parts.push(t('workouts.roundBreak', { duration: formatDuration(roundBreakSeconds, t) }))
  return parts.join(' · ')
})

const itemDetail = (item: WorkoutItem): string => {
  const effort = item.mode === 'time' ? formatDuration(item.durationSeconds ?? DEFAULT_EXERCISES.timeSeconds, t) : `× ${item.targetReps ?? DEFAULT_EXERCISES.reps}`
  return item.restSeconds > 0 ? `${effort} · ${t('workouts.rest', { duration: formatDuration(item.restSeconds, t) })}` : effort
}
</script>

<template>
  <UCard
    :ui="{ body: 'flex flex-1 flex-col gap-4' }"
    class="flex flex-col"
  >
    <div class="flex flex-col gap-3">
      <div class="flex items-start justify-between gap-2">
        <h2 class="truncate text-lg font-semibold text-highlighted">
          {{ workout.name }}
        </h2>
        <UBadge
          v-if="hasTimedSteps(workout)"
          color="neutral"
          variant="subtle"
          icon="i-lucide-clock"
          :label="formatDuration(estimateDurationSeconds(workout), t)"
        />
      </div>
      <ul
        v-if="workout.tags.length > 0"
        class="flex flex-wrap gap-1"
      >
        <li
          v-for="{ name } in workout.tags"
          :key="name"
        >
          <UBadge
            color="neutral"
            variant="subtle"
            :label="name"
          />
        </li>
      </ul>
      <p class="text-sm text-muted">
        {{ meta }}
      </p>
      <WorkoutMiniStrip :items="workout.items" />
    </div>

    <ol class="flex flex-col gap-2 text-sm">
      <li
        v-for="(item, index) in workout.items"
        :key="index"
        class="flex items-baseline justify-between gap-4"
      >
        <span class="truncate text-default">{{ index + 1 }}. {{ exerciseLabel(item) }}</span>
        <span class="shrink-0 text-muted tabular-nums">{{ itemDetail(item) }}</span>
      </li>
    </ol>

    <!-- "New workout" is the one solid action of this screen, so starting stays an outline. -->
    <div class="mt-auto flex items-center gap-2">
      <UButton
        :to="`/run/${workout.id}`"
        icon="i-lucide-play"
        color="primary"
        variant="outline"
        :label="$t('workouts.start')"
        class="flex-1"
      />
      <UTooltip :text="$t('workouts.edit')">
        <UButton
          :to="`/workouts/${workout.id}/edit`"
          icon="i-lucide-pencil"
          color="neutral"
          variant="outline"
          :aria-label="$t('workouts.edit')"
        />
      </UTooltip>
      <UTooltip :text="$t('workouts.deleteConfirm')">
        <UButton
          icon="i-lucide-trash"
          color="neutral"
          variant="outline"
          :aria-label="$t('workouts.deleteConfirm')"
          @click="$emit('delete', workout)"
        />
      </UTooltip>
    </div>
  </UCard>
</template>
