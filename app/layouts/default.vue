<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const navItems: NavigationMenuItem[] = [
  { label: 'Workouts', icon: 'i-lucide-dumbbell', to: '/', exact: true },
  { label: 'History', icon: 'i-lucide-rotate-ccw-clock', to: '/history' }
]
</script>

<template>
  <div class="flex min-h-svh flex-col">
    <header class="sticky top-0 z-10 border-b border-default bg-default/80 backdrop-blur">
      <UContainer class="flex h-16 items-center justify-between gap-3">
        <NuxtLink
          to="/"
          aria-label="Cvičme v rytmu – workouts"
          class="flex items-center gap-2 font-bold text-highlighted"
        >
          <UIcon
            name="i-lucide-timer-reset"
            class="size-6 text-primary"
          />
          <span class="hidden sm:inline">Cvičme v rytmu</span>
        </NuxtLink>
        <div class="flex items-center gap-1 sm:gap-3">
          <UNavigationMenu
            :items="navItems"
            :ui="{ link: 'flex-col justify-center gap-1 px-3 py-1' }"
          />
          <AppUserMenu />
        </div>
      </UContainer>
    </header>
    <main class="flex flex-1 flex-col">
      <UContainer class="py-6 sm:py-10">
        <slot />
      </UContainer>
    </main>
  </div>
</template>
