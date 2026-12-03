<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

const { t } = useI18n()
const { data } = await useFetch('/api/me')
const user = computed(() => data.value?.user)

const initials = computed(() => {
  const parts = (user.value?.name || user.value?.email || '').split(/\s+/).filter(Boolean)
  return parts.slice(0, 2).map(part => part[0]?.toUpperCase()).join('')
})

const items = computed<DropdownMenuItem[][]>(() => [[{ label: t('nav.signOut'), icon: 'i-lucide-log-out', onSelect: signOut }]])
</script>

<template>
  <UDropdownMenu
    v-if="user"
    :items="items"
    :content="{ align: 'end' }"
  >
    <UButton
      color="neutral"
      variant="ghost"
      size="md"
      :aria-label="t('nav.accountMenu')"
    >
      <UAvatar
        :text="initials"
        size="2xs"
      />
      <span class="hidden max-w-32 truncate sm:inline">{{ user.name }}</span>
      <UIcon
        name="i-lucide-chevron-down"
        class="size-4 text-dimmed"
      />
    </UButton>
  </UDropdownMenu>
</template>
