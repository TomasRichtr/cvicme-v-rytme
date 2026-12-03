<template>
  <div class="flex min-h-svh items-center justify-center bg-default p-4 sm:p-6">
    <div class="flex w-full max-w-sm flex-col gap-8">
      <div class="flex flex-col items-center gap-2 text-center">
        <UIcon
          name="i-lucide-timer-reset"
          class="size-10 text-primary"
        />
        <h1 class="text-2xl font-bold text-highlighted">
          Cvičme v rytmu
        </h1>
        <p class="text-sm text-muted">
          Interval workouts that keep the rhythm for you.
        </p>
      </div>
      <slot />
    </div>
  </div>
</template>
