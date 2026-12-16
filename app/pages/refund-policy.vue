<script setup lang="ts">
definePageMeta({ layout: false })

const { t } = useI18n()
useHead({ title: () => t('refund.title') })
useSeoMeta({ description: () => t('refund.metaDescription') })
</script>

<template>
  <div class="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
    <header class="mb-8 flex items-center justify-between gap-2 pt-safe">
      <NuxtLinkLocale
        to="/"
        class="flex min-h-11 items-center gap-2 font-semibold text-highlighted"
      >
        <UIcon
          name="i-lucide-timer-reset"
          class="size-6 text-primary"
        />
        Gradus
      </NuxtLinkLocale>
      <AppLocaleSwitcher />
    </header>
    <main class="flex flex-col gap-6 leading-relaxed">
      <AppPageHeader :title="$t('refund.title')" />
      <section class="flex flex-col gap-2">
        <h2 class="text-lg font-semibold text-highlighted">
          {{ $t('refund.guarantee') }}
        </h2>
        <p>{{ $t('refund.intro') }}</p>
      </section>
      <section class="flex flex-col items-start gap-2">
        <h2 class="text-lg font-semibold text-highlighted">
          {{ $t('refund.how') }}
        </h2>
        <p>{{ $t('refund.instructions') }}</p>
        <UButton
          to="https://paddle.net/"
          target="_blank"
          trailing-icon="i-lucide-external-link"
          class="mt-2"
          :label="$t('refund.request')"
        />
      </section>
      <section class="flex flex-col gap-2">
        <h2 class="text-lg font-semibold text-highlighted">
          {{ $t('refund.access') }}
        </h2>
        <p>{{ $t('refund.changes') }}</p>
        <p>{{ $t('refund.partial') }}</p>
      </section>
      <div class="border-t border-default pt-4 text-sm text-muted">
        <p>{{ $t('refund.rights') }}</p>
        <ULink
          to="https://www.paddle.com/legal/refund-policy"
          target="_blank"
          class="inline-flex min-h-11 items-center text-primary hover:underline"
        >
          {{ $t('refund.paddle') }}
        </ULink>
      </div>
    </main>
  </div>
</template>
