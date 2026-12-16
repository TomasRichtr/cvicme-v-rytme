<script setup lang="ts">
import type { WorkoutItem } from '#shared/workout/types'

const { t } = useI18n()

// Decorative, in the player's phase colours: what "unlimited" looks like on a timeline.
const TIMED: WorkoutItem = { exercise: { type: 'catalog', key: 'push-up' }, mode: 'time', durationSeconds: 20, restSeconds: 10 }
const REPS: WorkoutItem = { exercise: { type: 'catalog', key: 'squat' }, mode: 'reps', targetReps: 10, restSeconds: 20 }

const benefits = computed(() => [
  { label: t('upgrade.benefits.workouts'), strip: { rounds: 4, roundBreakSeconds: 15, items: [TIMED] } },
  { label: t('upgrade.benefits.exercises'), strip: { rounds: 1, roundBreakSeconds: 0, items: [TIMED, REPS, TIMED, REPS, TIMED] } },
  { label: t('upgrade.benefits.rounds'), strip: { rounds: 8, roundBreakSeconds: 15, items: [REPS] } }
])
</script>

<template>
  <AppPurchaseCard product="pro">
    <template #header>
      <WorkoutMiniStrip
        :rounds="6"
        :round-break-seconds="15"
        :items="[TIMED, REPS]"
        class="h-2"
      />
    </template>

    <ul class="flex flex-col gap-4">
      <li
        v-for="{ label, strip } in benefits"
        :key="label"
        class="flex items-center gap-4"
      >
        <div class="w-16 shrink-0">
          <WorkoutMiniStrip v-bind="strip" />
        </div>
        <span class="font-medium text-highlighted">{{ label }}</span>
      </li>
    </ul>
  </AppPurchaseCard>
</template>
