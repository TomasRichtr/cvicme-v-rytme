<script setup lang="ts">
import { DEFAULT_EXERCISES } from '#shared/exercises'
import type { WorkoutItem } from '#shared/workout/types'

type Segment = Readonly<{ isWork: boolean, weight: number }>

// Reps have no length to be proportional to, so they take a fixed share of the strip, as in the player.
const UNTIMED_WEIGHT = 20

const props = withDefaults(defineProps<{ rounds?: number, items: readonly WorkoutItem[], roundBreakSeconds?: number }>(), { rounds: 1, roundBreakSeconds: 0 })

const itemSegments = ({ mode, durationSeconds, restSeconds }: WorkoutItem): Segment[] => [
  { isWork: true, weight: mode === 'time' ? (durationSeconds ?? DEFAULT_EXERCISES.timeSeconds) : UNTIMED_WEIGHT },
  ...(restSeconds > 0 ? [{ isWork: false, weight: restSeconds }] : [])
]

const segments = computed<Segment[]>(() => Array.from({ length: Math.max(1, props.rounds) }, (_, round) => [
  ...(round > 0 && props.roundBreakSeconds > 0 ? [{ isWork: false, weight: props.roundBreakSeconds }] : []),
  ...props.items.flatMap(itemSegments)
]).flat())
</script>

<template>
  <div
    class="flex h-1.5 w-full gap-px overflow-hidden rounded-full"
    aria-hidden="true"
  >
    <span
      v-for="({ isWork, weight }, index) in segments"
      :key="index"
      class="h-full"
      :class="isWork ? 'bg-phase-work' : 'bg-phase-rest'"
      :style="{ flexGrow: weight }"
    />
  </div>
</template>
