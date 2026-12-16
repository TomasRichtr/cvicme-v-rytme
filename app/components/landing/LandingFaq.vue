<script setup lang="ts">
const { t } = useI18n()
const { coachEnabled } = useRuntimeConfig().public

const QUESTIONS = ['free', 'appstore', 'offline', 'difference', 'account', 'subscription'].filter(
  question => coachEnabled || question !== 'difference'
)
</script>

<template>
  <section class="flex flex-col gap-6 border-t border-default pt-8">
    <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
      {{ t('landing.faq.title') }}
    </h2>
    <div class="flex flex-col divide-y divide-default border-y border-default">
      <details
        v-for="question in QUESTIONS"
        :key="question"
        class="group py-2"
      >
        <summary class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-highlighted">
          <span>{{ t(`landing.faq.items.${question}.question`) }}</span>
          <UIcon
            name="i-lucide-chevron-down"
            class="size-4 shrink-0 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
          />
        </summary>
        <p class="pb-2 text-muted">
          {{ t(`landing.faq.items.${question}.answer`) }}
        </p>
      </details>
    </div>
  </section>
</template>
