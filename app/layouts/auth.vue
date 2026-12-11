<template>
  <div class="flex min-h-svh flex-col gap-4 bg-default p-4 sm:p-6">
    <div class="flex items-center justify-end gap-2 pt-safe">
      <AppLocaleSwitcher />
      <AppThemePicker />
    </div>
    <div class="m-auto flex w-full max-w-sm flex-col gap-8">
      <div class="flex flex-col items-center gap-2 text-center">
        <UIcon
          name="i-lucide-timer-reset"
          class="size-10 text-primary"
        />
        <h1 class="text-2xl font-semibold text-highlighted">
          Gradus
        </h1>
        <p class="text-sm text-muted">
          {{ $t('auth.tagline') }}
        </p>
      </div>
      <slot />
    </div>
  </div>
</template>
