<script setup lang="ts">
const props = defineProps<{ workoutName: string, completedRounds: number, totalRounds: number, durationSeconds: number, isSaved: boolean }>()

const isComplete = computed(() => props.completedRounds >= props.totalRounds)
</script>

<template>
  <div class="flex flex-col items-center gap-6 text-center">
    <div class="flex size-24 items-center justify-center rounded-full bg-primary/10">
      <UIcon
        :name="isComplete ? 'i-lucide-party-popper' : 'i-lucide-circle-check'"
        class="size-12 text-primary"
      />
    </div>
    <div class="flex flex-col gap-1">
      <h1 class="text-3xl font-bold text-highlighted sm:text-4xl">
        {{ isComplete ? 'Workout complete' : 'Workout stopped' }}
      </h1>
      <p class="text-muted">
        {{ workoutName }}
      </p>
    </div>

    <div class="flex gap-10">
      <div class="flex flex-col">
        <span class="text-3xl font-bold text-highlighted tabular-nums">{{ completedRounds }} / {{ totalRounds }}</span>
        <span class="text-xs tracking-wide text-dimmed uppercase">Rounds</span>
      </div>
      <div class="flex flex-col">
        <span class="text-3xl font-bold text-highlighted tabular-nums">{{ formatDuration(durationSeconds) }}</span>
        <span class="text-xs tracking-wide text-dimmed uppercase">Time</span>
      </div>
    </div>

    <UButton
      to="/"
      label="Back to workouts"
      size="lg"
      block
      class="w-full sm:w-auto"
    />
    <p
      v-if="!isSaved"
      class="text-sm text-muted"
    >
      This session could not be saved to your history.
    </p>
  </div>
</template>
