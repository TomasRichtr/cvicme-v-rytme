<script setup lang="ts">
type Tone = 'exercise' | 'rest' | 'prepare'

const RADIUS = 88
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const RING_CLASSES: Record<Tone, string> = { exercise: 'stroke-phase-work', rest: 'stroke-phase-rest', prepare: 'stroke-phase-prepare' }

const props = defineProps<{ title: string, remainingMs: number, totalSeconds: number | null, repsTarget?: number, tone: Tone }>()

// Follows `remainingMs`, so the ring moves with every tick instead of once a second.
const progress = computed(() => {
  if (props.totalSeconds === null || props.totalSeconds <= 0) return 1
  return Math.min(1, Math.max(0, props.remainingMs / (props.totalSeconds * 1000)))
})

const valueText = computed(() => (props.repsTarget === undefined ? formatClock(Math.ceil(props.remainingMs / 1000)) : String(props.repsTarget)))
</script>

<template>
  <div class="flex w-full max-w-md flex-col items-center gap-4 short:gap-2">
    <!-- Two lines are reserved so the ring never moves between a short and a long name. -->
    <h2 class="flex min-h-16 items-center justify-center sm:min-h-18 short:min-h-14">
      <span class="line-clamp-2 text-center text-2xl font-semibold text-balance text-highlighted sm:text-3xl short:text-xl">{{ title }}</span>
    </h2>

    <div
      class="relative aspect-square w-timer max-w-full @container"
      data-slot="ring"
    >
      <svg
        viewBox="0 0 200 200"
        class="h-full w-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="100"
          cy="100"
          :r="RADIUS"
          fill="none"
          stroke-width="10"
          class="stroke-default"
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
          class="transition-all duration-120 ease-linear motion-reduce:transition-none"
          :class="RING_CLASSES[tone]"
        />
      </svg>

      <p
        class="absolute inset-0 flex items-center justify-center font-semibold tabular-nums text-highlighted"
        :class="valueText.length > 4 ? 'text-clock-long' : 'text-clock'"
        data-slot="value"
        :role="repsTarget === undefined ? 'timer' : undefined"
      >
        {{ valueText }}
      </p>
    </div>

    <slot />
  </div>
</template>
