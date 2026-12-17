<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

const props = defineProps<{
  // Phones keep language and theme in this menu instead of the top bar.
  preferences?: boolean
}>()

const { t, locale, locales, setLocale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const colorMode = useColorMode()
const isMounted = useMounted()
const { data } = await useCurrentAccount()
const user = computed(() => data.value?.user)

const initials = computed(() => {
  const parts = (user.value?.name || user.value?.email || '').split(/\s+/).filter(Boolean)
  return parts.slice(0, 2).map(part => part[0]?.toUpperCase()).join('')
})

const THEMES = [
  { value: 'system', label: 'common.theme.options.system' },
  { value: 'light', label: 'common.theme.options.light' },
  { value: 'dark', label: 'common.theme.options.dark' }
] as const

// A setting is one row: its label takes the free space, every option is a checkable cell.
const row = (label: string, cells: DropdownMenuItem[]): DropdownMenuItem[] => [{ type: 'label', label, class: 'w-auto min-w-0 flex-1 truncate font-normal text-muted' }, ...cells]
const cell = (label: string, checked: boolean, choose: () => void): DropdownMenuItem => ({ type: 'checkbox', label, checked, class: 'w-auto flex-none items-center justify-center px-3', onUpdateChecked: choose })

const localeCells = computed<DropdownMenuItem[]>(() => locales.value.map(({ code, name }) => cell(name ?? code, isMounted.value && locale.value === code, () => setLocale(code))))
const themeCells = computed<DropdownMenuItem[]>(() => THEMES.map(({ value, label }) => cell(t(label), isMounted.value && colorMode.preference === value, () => {
  colorMode.preference = value
})))

const preferenceGroups = computed<DropdownMenuItem[][]>(() => [
  row(t('common.language'), localeCells.value),
  row(t('common.theme.label'), themeCells.value)
])

const items = computed<DropdownMenuItem[][]>(() => [
  [{
    label: t(data.value?.isPro ? 'upgrade.proTitle' : 'upgrade.title'),
    icon: 'i-lucide-crown',
    // Keep the payment return query while Paddle confirms the purchase.
    to: route.path === localePath('/upgrade') && !data.value?.isPro ? route.fullPath : localePath('/upgrade')
  }],
  [{
    label: t(data.value?.hasCoach ? 'coachUpgrade.ownedTitle' : 'coachUpgrade.title'),
    icon: 'i-lucide-bot',
    to: route.path === localePath('/upgrade/coach') && !data.value?.hasCoach ? route.fullPath : localePath('/upgrade/coach')
  }],
  ...(props.preferences ? preferenceGroups.value : []),
  [{ label: t('nav.signOut'), icon: 'i-lucide-log-out', onSelect: signOut }]
])
</script>

<template>
  <UDropdownMenu
    v-if="user"
    :items="items"
    :content="{ align: 'end' }"
    :modal="false"
    :ui="{ content: preferences ? 'w-80' : '', group: 'flex items-center gap-1' }"
  >
    <UButton
      color="neutral"
      variant="ghost"
      size="md"
      :aria-label="t('nav.accountMenu')"
    >
      <UAvatar
        :text="initials"
        size="xs"
      />
      <span class="hidden max-w-32 truncate lg:inline">{{ user.name }}</span>
      <UIcon
        name="i-lucide-chevron-down"
        class="hidden size-4 text-dimmed lg:inline-block"
      />
    </UButton>
  </UDropdownMenu>
</template>
