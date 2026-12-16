<script setup lang="ts">
const { t } = useI18n()
const { data } = await useCurrentAccount()
const isGuest = computed(() => !data.value?.user)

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
        <NuxtLinkLocale
          to="/"
          :aria-label="t('nav.home')"
          class="flex items-center gap-2 font-semibold text-highlighted md:flex-1"
        >
          <UIcon
            name="i-lucide-timer-reset"
            class="size-6 text-primary"
          />
          <span>Gradus</span>
        </NuxtLinkLocale>
        <!-- A signed-out visitor sees the landing page, which brings its own navigation. -->
        <template v-if="isGuest">
          <div class="flex flex-1 items-center justify-end gap-2 md:flex-1">
            <div class="hidden items-center gap-2 md:flex">
              <AppLocaleSwitcher />
              <AppThemePicker />
            </div>
            <UButton
              to="/login"
              color="neutral"
              variant="ghost"
              :label="t('auth.login.submit')"
            />
            <UButton
              to="/register"
              color="primary"
              variant="outline"
              class="hidden md:inline-flex"
              :label="t('auth.register.submit')"
            />
          </div>
        </template>
        <template v-else>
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
        </template>
      </UContainer>
    </header>
    <!-- The tab bar is fixed, so its height stays reserved at the end of every page. -->
    <main
      class="flex flex-1 flex-col px-safe"
      :class="{ 'pb-tab-bar': !isGuest }"
    >
      <UContainer class="py-6 sm:py-8">
        <slot />
      </UContainer>
    </main>
    <AppTabBar
      v-if="!isGuest"
      :items="navItems"
    />
  </div>
</template>
