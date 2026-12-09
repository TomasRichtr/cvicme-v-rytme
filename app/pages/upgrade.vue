<script setup lang="ts">
import type { WorkoutItem } from '#shared/workout/types'

const { t } = useI18n()

useHead({ title: () => t('upgrade.title') })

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
  <div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
    <AppPageHeader :title="$t('upgrade.title')" />

    <p class="max-w-prose text-muted">
      {{ $t('upgrade.description') }}
    </p>

    <UCard :ui="{ header: 'py-4', body: 'flex flex-col gap-6' }">
      <template #header>
        <WorkoutMiniStrip
          :rounds="6"
          :round-break-seconds="15"
          :items="[TIMED, REPS]"
          class="h-2"
        />
      </template>

      <div class="flex flex-col gap-1">
        <div class="flex flex-wrap items-center gap-3">
          <span class="text-3xl font-semibold text-highlighted tabular-nums">{{ $t('upgrade.price') }}</span>
          <UBadge
            color="neutral"
            variant="subtle"
            :label="$t('upgrade.comingSoon')"
          />
        </div>
        <p class="text-sm text-muted">
          {{ $t('upgrade.priceNote') }}
        </p>
      </div>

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
    </UCard>

    <ULink
      to="/"
      class="inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-highlighted"
    >
      <UIcon
        name="i-lucide-arrow-left"
        class="size-4"
      />
      {{ $t('common.back') }}
    </ULink>
  </div>
</template>
