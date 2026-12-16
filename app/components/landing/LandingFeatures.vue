<script setup lang="ts">
const { t } = useI18n()
const { coachEnabled } = useRuntimeConfig().public

const FEATURES = [
  { icon: 'i-lucide-timer', key: 'timer' },
  { icon: 'i-lucide-repeat', key: 'rounds' },
  { icon: 'i-lucide-volume-2', key: 'voice' },
  { icon: 'i-lucide-smartphone', key: 'offline' },
  { icon: 'i-lucide-dumbbell', key: 'library' },
  { icon: 'i-lucide-sparkles', key: 'coach', needsCoach: true },
  { icon: 'i-lucide-languages', key: 'languages' }
].filter(feature => feature.needsCoach !== true || coachEnabled)
</script>

<template>
  <section class="flex flex-col gap-6 border-t border-default pt-8">
    <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
      {{ t('landing.features.title') }}
    </h2>
    <ul class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <li
        v-for="feature in FEATURES"
        :key="feature.key"
        class="flex flex-col items-start gap-2"
      >
        <UIcon
          :name="feature.icon"
          class="size-6 text-primary"
        />
        <h3 class="text-lg font-semibold text-highlighted">
          {{ t(`landing.features.items.${feature.key}.title`) }}
        </h3>
        <p class="text-sm text-muted">
          {{ t(`landing.features.items.${feature.key}.text`) }}
        </p>
      </li>
    </ul>
  </section>
</template>
