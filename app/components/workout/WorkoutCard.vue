<script setup lang="ts">
import { DEFAULT_EXERCISES } from '#shared/exercises'
import { estimateDurationSeconds, exerciseName } from '#shared/workout/timeline'
import type { Workout, WorkoutItem } from '#shared/workout/types'

const props = defineProps<{ workout: Workout }>()
defineEmits<{ delete: [workout: Workout] }>()

const meta = computed(() => {
  const { rounds, roundBreakSeconds, items } = props.workout
  const parts = [pluralize(rounds, 'round'), pluralize(items.length, 'exercise')]
  if (roundBreakSeconds > 0) parts.push(`${formatDuration(roundBreakSeconds)} round break`)
  return parts.join(' · ')
})

const itemDetail = (item: WorkoutItem): string => {
  const effort = item.mode === 'time' ? `${item.durationSeconds ?? DEFAULT_EXERCISES.timeSeconds} s` : `× ${item.targetReps ?? DEFAULT_EXERCISES.reps}`
  return item.restSeconds > 0 ? `${effort} · rest ${item.restSeconds} s` : effort
}
</script>

<template>
  <UCard
    :ui="{ body: 'flex flex-1 flex-col gap-4' }"
    class="flex flex-col"
  >
    <div class="flex flex-col gap-1">
      <div class="flex items-start justify-between gap-2">
        <h2 class="truncate text-lg font-semibold text-highlighted">
          {{ workout.name }}
        </h2>
        <UBadge
          color="neutral"
          variant="subtle"
          icon="i-lucide-clock"
          :label="formatDuration(estimateDurationSeconds(workout))"
        />
      </div>
      <p class="text-sm text-muted">
        {{ meta }}
      </p>
    </div>

    <ol class="flex flex-col gap-1.5 text-sm">
      <li
        v-for="(item, index) in workout.items"
        :key="index"
        class="flex items-baseline justify-between gap-3"
      >
        <span class="truncate text-default">{{ index + 1 }}. {{ exerciseName(item) }}</span>
        <span class="shrink-0 text-muted tabular-nums">{{ itemDetail(item) }}</span>
      </li>
    </ol>

    <div class="mt-auto flex items-center gap-2">
      <UButton
        :to="`/run/${workout.id}`"
        icon="i-lucide-play"
        label="Start"
        size="lg"
        class="flex-1"
      />
      <UTooltip text="Edit">
        <UButton
          :to="`/workouts/${workout.id}/edit`"
          icon="i-lucide-pencil"
          color="neutral"
          variant="outline"
          size="lg"
          aria-label="Edit workout"
        />
      </UTooltip>
      <UTooltip text="Delete">
        <UButton
          icon="i-lucide-trash"
          color="neutral"
          variant="outline"
          size="lg"
          aria-label="Delete workout"
          @click="$emit('delete', workout)"
        />
      </UTooltip>
    </div>
  </UCard>
</template>
