<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const { t } = useI18n()

const navItems = computed<NavigationMenuItem[]>(() => [
  { label: t('nav.workouts'), icon: 'i-lucide-dumbbell', to: '/', exact: true },
  { label: t('nav.history'), icon: 'i-lucide-rotate-ccw-clock', to: '/history' }
])
</script>

<template>
  <div class="flex min-h-svh flex-col">
    <header class="sticky top-0 z-10 border-b border-default bg-default/80 backdrop-blur pt-safe px-safe">
      <UContainer class="flex h-16 items-center justify-between gap-4">
        <NuxtLink
          to="/"
          :aria-label="t('nav.home')"
          class="flex items-center gap-2 font-bold text-highlighted"
        >
          <UIcon
            name="i-lucide-timer-reset"
            class="size-6 text-primary"
          />
          <span class="hidden sm:inline">Cvičme v rytmu</span>
        </NuxtLink>
        <div class="flex items-center gap-1 sm:gap-2">
          <UNavigationMenu
            :items="navItems"
            :ui="{ linkLabel: 'sr-only sm:not-sr-only' }"
          />
          <AppLocaleSwitcher />
          <AppThemePicker />
          <AppUserMenu />
        </div>
      </UContainer>
    </header>
    <main class="flex flex-1 flex-col px-safe">
      <UContainer class="py-6 sm:py-10">
        <slot />
      </UContainer>
    </main>
  </div>
</template>
