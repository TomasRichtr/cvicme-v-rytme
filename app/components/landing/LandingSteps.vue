<script setup lang="ts">
const { t } = useI18n()

const STEP_ICONS = { build: 'i-lucide-list-plus', run: 'i-lucide-play', history: 'i-lucide-rotate-ccw-clock' }
</script>

<template>
  <section class="flex flex-col gap-6 border-t border-default pt-8">
    <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
      {{ t('landing.steps.title') }}
    </h2>
    <ol class="grid gap-4 md:grid-cols-3">
      <li
        v-for="(icon, step) in STEP_ICONS"
        :key="step"
        class="flex"
      >
        <UCard :ui="{ body: 'flex flex-1 flex-col gap-3' }">
          <UIcon
            :name="icon"
            class="size-6 text-primary"
          />
          <h3 class="text-lg font-semibold text-highlighted">
            {{ t(`landing.steps.items.${step}.title`) }}
          </h3>
          <p class="text-sm text-muted">
            {{ t(`landing.steps.items.${step}.text`) }}
          </p>
        </UCard>
      </li>
    </ol>
  </section>
</template>
