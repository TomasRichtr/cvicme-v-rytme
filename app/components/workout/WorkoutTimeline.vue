<script setup lang="ts">
import type { TimelineStep } from '#shared/workout/timeline'

type SegmentState = 'done' | 'current' | 'upcoming'
type Segment = Readonly<{ key: number, isWork: boolean, weight: number, state: SegmentState }>

// Reps have no length to be proportional to, so they take a fixed share of the strip.
const UNTIMED_WEIGHT = 20
const STATE_CLASSES: Record<SegmentState, string> = { done: '', current: '', upcoming: 'opacity-35' }

const props = defineProps<{ steps: TimelineStep[], stepIndex: number, remainingMs: number, sweepMs: number, roundLabel: string, upNext: string }>()

const currentStep = computed(() => props.steps[props.stepIndex])
const round = computed(() => Math.max(1, currentStep.value?.round ?? 0))

const segments = computed<Segment[]>(() => props.steps.flatMap((step, index) => {
  if (step.round !== round.value || (step.kind !== 'exercise' && step.kind !== 'rest')) return []
  const state: SegmentState = index < props.stepIndex ? 'done' : index === props.stepIndex ? 'current' : 'upcoming'
  return [{ key: index, isWork: step.kind === 'exercise', weight: step.durationSeconds ?? UNTIMED_WEIGHT, state }]
}))

// While sweeping the target is the end of the step; otherwise it is where the run really is.
const playheadPercent = computed(() => {
  const stepSeconds = currentStep.value?.durationSeconds
  const elapsed = stepSeconds ? 1 - props.remainingMs / (stepSeconds * 1000) : 0
  const currentShare = props.sweepMs > 0 ? 1 : Math.min(1, Math.max(0, elapsed))
  const covered = segments.value.reduce((sum, { key, weight }) => sum + weight * (key < props.stepIndex ? 1 : key === props.stepIndex ? currentShare : 0), 0)
  const total = segments.value.reduce((sum, { weight }) => sum + weight, 0)
  return (covered / total) * 100
})

// The transition lasts exactly the remaining step length, so the playhead arrives as the step ends.
const playheadStyle = computed(() => ({ insetInlineStart: `${playheadPercent.value}%`, transitionDuration: `${props.sweepMs}ms` }))
</script>

<template>
  <div class="flex w-full flex-col gap-2">
    <div class="flex items-baseline justify-between gap-4 text-sm">
      <span class="shrink-0 font-medium text-default">{{ roundLabel }}</span>
      <span class="truncate text-muted">{{ upNext }}</span>
    </div>

    <div
      class="relative"
      aria-hidden="true"
    >
      <div class="flex h-2 w-full divide-x divide-default overflow-hidden rounded-full">
        <span
          v-for="{ key, isWork, weight, state } in segments"
          :key="key"
          class="h-full"
          :class="[isWork ? 'bg-phase-work' : 'bg-phase-rest', STATE_CLASSES[state]]"
          :style="{ flexGrow: weight }"
        />
      </div>
      <div
        class="absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-default transition-all ease-linear motion-reduce:transition-none"
        data-slot="playhead"
        :style="playheadStyle"
      />
    </div>
  </div>
</template>
