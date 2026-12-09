<script setup lang="ts">
import { DEFAULT_EXERCISES } from '#shared/exercises'
import { estimateDurationSeconds, exerciseName } from '#shared/workout/timeline'
import type { WorkoutItem, WorkoutPlan } from '#shared/workout/types'

// How a routine reads on a card: its name, tags, size, strip and numbered exercises. The actions belong to the card around it.
const props = withDefaults(defineProps<{ plan: WorkoutPlan, tagNames?: readonly string[] }>(), { tagNames: () => [] })

const { t } = useI18n()
const exerciseLabel = (item: WorkoutItem): string => exerciseName(item, key => t(`exercises.${key}.name`))

const meta = computed(() => {
  const { rounds, roundBreakSeconds, items } = props.plan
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
  <div class="flex flex-col gap-3">
    <div class="flex items-start justify-between gap-2">
      <h2 class="min-w-0 wrap-anywhere text-lg font-semibold text-highlighted">
        {{ plan.name }}
      </h2>
      <UBadge
        v-if="hasTimedSteps(plan)"
        color="neutral"
        variant="subtle"
        icon="i-lucide-clock"
        :label="formatDuration(estimateDurationSeconds(plan), t)"
        class="shrink-0"
      />
    </div>
    <ul
      v-if="tagNames.length > 0"
      class="flex flex-wrap gap-1"
    >
      <li
        v-for="name in tagNames"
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
    <WorkoutMiniStrip :items="plan.items" />
  </div>

  <ol class="flex flex-col gap-2 text-sm">
    <li
      v-for="(item, index) in plan.items"
      :key="index"
      class="flex items-baseline justify-between gap-4"
    >
      <span class="min-w-0 wrap-anywhere text-default">{{ index + 1 }}. {{ exerciseLabel(item) }}</span>
      <span class="shrink-0 text-muted tabular-nums">{{ itemDetail(item) }}</span>
    </li>
  </ol>
</template>
