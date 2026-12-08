<script setup lang="ts">
const { t } = useI18n()

const navItems = computed(() => [
  { label: t('nav.workouts'), icon: 'i-lucide-dumbbell', to: '/', exact: true },
  { label: t('nav.history'), icon: 'i-lucide-rotate-ccw-clock', to: '/history' }
])
</script>

<template>
  <div class="flex min-h-svh flex-col">
    <!-- Phones carry only the brand and the account; from `md` the navigation sits centred between them. -->
    <header class="sticky top-0 z-10 border-b border-default bg-default px-safe pt-safe">
      <UContainer class="flex h-14 items-center gap-4 md:h-16">
        <NuxtLink
          to="/"
          :aria-label="t('nav.home')"
          class="flex items-center gap-2 font-semibold text-highlighted md:flex-1"
        >
          <UIcon
            name="i-lucide-timer-reset"
            class="size-6 text-primary"
          />
          <span>Cvičme<span class="hidden md:inline"> v rytmu</span></span>
        </NuxtLink>
        <UNavigationMenu
          :items="navItems"
          :ui="{ root: 'hidden md:flex', link: 'min-h-11' }"
        />
        <div class="flex flex-1 items-center justify-end md:flex-1">
          <AppUserMenu
            class="md:hidden"
            preferences
          />
          <div class="hidden items-center gap-2 md:flex">
            <AppLocaleSwitcher />
            <AppThemePicker />
            <AppUserMenu />
          </div>
        </div>
      </UContainer>
    </header>
    <main class="flex flex-1 flex-col px-safe">
      <UContainer class="py-6 sm:py-8">
        <slot />
      </UContainer>
    </main>
    <!-- Keeps the last row of a page clear of the fixed tab bar. -->
    <div
      class="h-12 pb-safe md:hidden"
      aria-hidden="true"
    />
    <AppTabBar :items="navItems" />
  </div>
</template>
