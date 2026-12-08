<template>
  <div class="relative flex min-h-svh items-center justify-center bg-default p-4 sm:p-6">
    <div class="absolute top-4 right-4 pt-safe flex items-center gap-2 sm:top-6 sm:right-6">
      <AppLocaleSwitcher />
      <AppThemePicker />
    </div>
    <div class="flex w-full max-w-sm flex-col gap-8">
      <div class="flex flex-col items-center gap-2 text-center">
        <UIcon
          name="i-lucide-timer-reset"
          class="size-10 text-primary"
        />
        <h1 class="text-2xl font-semibold text-highlighted">
          Cvičme v rytmu
        </h1>
        <p class="text-sm text-muted">
          {{ $t('auth.tagline') }}
        </p>
      </div>
      <slot />
    </div>
  </div>
</template>
