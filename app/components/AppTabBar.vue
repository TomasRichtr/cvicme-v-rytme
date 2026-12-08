<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

defineProps<{
  items: NavigationMenuItem[]
}>()

const { t } = useI18n()
</script>

<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-10 h-tab-bar border-t border-default bg-default pb-safe md:hidden"
    :aria-label="t('nav.primary')"
  >
    <ul class="flex">
      <li
        v-for="item in items"
        :key="item.label"
        class="flex flex-1"
      >
        <!-- `exact` keeps "Workouts" current only on its own page and sets `aria-current`. -->
        <ULink
          :to="item.to"
          exact
          class="flex min-h-12 w-full flex-col items-center justify-center gap-1 py-1 text-xs font-medium"
        >
          <UIcon
            :name="item.icon"
            class="size-5"
          />
          <span>{{ item.label }}</span>
        </ULink>
      </li>
    </ul>
  </nav>
</template>
