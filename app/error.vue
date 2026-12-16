<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

// Nuxt shows this page in place of `app.vue`, so it has to bring its own document head.
useAppHead()

const { t } = useI18n()
const is404 = computed(() => props.error.statusCode === 404)

useHead({ title: () => (is404.value ? t('errors.notFoundTitle') : t('errors.errorTitle')) })
</script>

<template>
  <div class="flex min-h-svh flex-col items-center justify-center gap-6 bg-default p-4 text-center">
    <UIcon
      name="i-lucide-timer-reset"
      class="size-10 text-primary"
    />
    <div class="flex flex-col gap-2">
      <h1 class="text-2xl font-semibold text-highlighted">
        {{ is404 ? t('errors.notFoundTitle') : t('errors.errorTitle') }}
      </h1>
      <p class="text-muted">
        {{ is404 ? t('errors.notFound') : t('errors.error') }}
      </p>
    </div>
    <UButton
      to="/"
      color="neutral"
      variant="outline"
      icon="i-lucide-arrow-left"
      :label="t('errors.backHome')"
    />
  </div>
</template>
