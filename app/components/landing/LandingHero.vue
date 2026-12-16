<script setup lang="ts">
import type { WorkoutPlan } from '#shared/workout/types'

const { t } = useI18n()

// A routine that fits the free plan, so the card shows exactly what a new account can build.
const example = computed<WorkoutPlan>(() => ({
  name: t('landing.hero.exampleName'),
  rounds: 3,
  roundBreakSeconds: 30,
  items: ['jumping-jack', 'squat-jump', 'plank-jack'].map(key => ({
    exercise: { type: 'catalog' as const, key },
    mode: 'time' as const,
    durationSeconds: 30,
    restSeconds: 15
  }))
}))
</script>

<template>
  <section class="flex flex-col gap-8 md:flex-row md:items-center">
    <div class="flex flex-1 flex-col items-start gap-4">
      <p class="text-xs font-semibold uppercase tracking-wide text-muted">
        {{ t('landing.hero.kicker') }}
      </p>
      <h1 class="text-3xl font-semibold text-highlighted sm:text-4xl">
        {{ t('landing.hero.title') }}
      </h1>
      <p class="max-w-prose text-muted">
        {{ t('landing.hero.subtitle') }}
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <UButton
          to="/register"
          :label="t('auth.register.submit')"
        />
        <UButton
          to="/login"
          color="neutral"
          variant="outline"
          :label="t('auth.login.submit')"
        />
      </div>
      <p class="text-sm text-dimmed">
        {{ t('landing.hero.freeNote') }}
      </p>
    </div>
    <UCard
      class="md:flex-1"
      :ui="{ body: 'flex flex-col gap-4' }"
    >
      <WorkoutRoutineDetails :plan="example" />
    </UCard>
  </section>
</template>
