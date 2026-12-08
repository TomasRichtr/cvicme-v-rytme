<script setup lang="ts">
const props = defineProps<{ workoutName: string, completedRounds: number, totalRounds: number, durationSeconds: number, isSaved: boolean }>()
const emit = defineEmits<{
  retry: []
}>()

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
      <h1 class="text-3xl font-semibold text-highlighted sm:text-4xl">
        {{ isComplete ? $t('summary.complete') : $t('summary.stopped') }}
      </h1>
      <p class="text-muted">
        {{ workoutName }}
      </p>
    </div>

    <div class="flex gap-8">
      <div class="flex flex-col">
        <span class="text-3xl font-semibold text-highlighted tabular-nums">{{ completedRounds }} / {{ totalRounds }}</span>
        <span class="text-xs tracking-wide text-dimmed uppercase">{{ $t('summary.rounds') }}</span>
      </div>
      <div class="flex flex-col">
        <span class="text-3xl font-semibold text-highlighted tabular-nums">{{ formatDuration(durationSeconds, $t) }}</span>
        <span class="text-xs tracking-wide text-dimmed uppercase">{{ $t('summary.time') }}</span>
      </div>
    </div>

    <UButton
      to="/"
      block
      :label="$t('common.back')"
      class="min-h-12"
    />
    <div
      v-if="!isSaved"
      class="flex flex-col items-center gap-2"
    >
      <p class="text-sm text-muted">
        {{ $t('summary.notSaved') }}
      </p>
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-rotate-ccw"
        :label="$t('common.retry')"
        @click="emit('retry')"
      />
    </div>
  </div>
</template>
