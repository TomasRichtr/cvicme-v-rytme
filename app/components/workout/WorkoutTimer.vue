<script setup lang="ts">
import { COUNTDOWN_SECONDS } from '#shared/workout/timeline'

type Tone = 'exercise' | 'rest' | 'prepare'

const RADIUS = 88
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const TONE_CLASSES: Record<Tone, string> = { exercise: 'stroke-primary', rest: 'stroke-secondary', prepare: 'stroke-muted' }

const props = defineProps<{ title: string, subtitle: string, remainingSeconds: number, totalSeconds: number | null, repsTarget?: number, tone: Tone }>()

const progress = computed(() => {
  if (props.totalSeconds === null || props.totalSeconds <= 0) return 1
  return Math.min(1, Math.max(0, props.remainingSeconds / props.totalSeconds))
})
const isCountingDown = computed(() => props.totalSeconds !== null && props.remainingSeconds <= COUNTDOWN_SECONDS)
</script>

<template>
  <div class="relative h-72 w-72 sm:h-96 sm:w-96">
    <svg
      viewBox="0 0 200 200"
      class="h-full w-full -rotate-90"
    >
      <circle
        cx="100"
        cy="100"
        :r="RADIUS"
        fill="none"
        stroke-width="10"
        class="stroke-default opacity-25"
      />
      <circle
        cx="100"
        cy="100"
        :r="RADIUS"
        fill="none"
        stroke-width="10"
        stroke-linecap="round"
        :stroke-dasharray="CIRCUMFERENCE"
        :stroke-dashoffset="CIRCUMFERENCE * (1 - progress)"
        class="transition-all duration-200 ease-linear"
        :class="TONE_CLASSES[tone]"
      />
    </svg>

    <div class="absolute inset-0 flex flex-col items-center justify-center gap-1 p-6 text-center">
      <Transition
        name="fade"
        mode="out-in"
      >
        <h2
          :key="title"
          class="text-2xl font-bold text-balance text-highlighted sm:text-3xl"
        >
          {{ title }}
        </h2>
      </Transition>
      <Transition
        name="fade"
        mode="out-in"
      >
        <p
          v-if="repsTarget !== undefined"
          key="reps"
          class="text-7xl font-bold tabular-nums text-highlighted sm:text-8xl"
        >
          {{ repsTarget }}<span class="text-2xl text-muted"> {{ $t('player.repsUnit', repsTarget) }}</span>
        </p>
        <p
          v-else
          key="time"
          class="text-7xl font-bold tabular-nums text-highlighted sm:text-8xl"
        >
          <span
            :key="isCountingDown ? remainingSeconds : 'steady'"
            class="inline-block"
            :class="{ 'animate-bump': isCountingDown }"
          >{{ formatClock(remainingSeconds) }}</span>
        </p>
      </Transition>
      <p class="text-sm font-medium text-default sm:text-base">
        {{ subtitle }}
      </p>
    </div>
  </div>
</template>
