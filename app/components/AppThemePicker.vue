<script setup lang="ts">
const colorMode = useColorMode()
const { t } = useI18n()
const isMounted = useMounted()

const isAuto = computed(() => isMounted.value && colorMode.preference === 'system')
const isDark = computed(() => isMounted.value && colorMode.value === 'dark')
const isManual = computed(() => isMounted.value && !isAuto.value)
const systemThemeLabel = computed(() => t('common.theme.followSystem'))
const nextThemeLabel = computed(() => (isDark.value ? t('common.theme.light') : t('common.theme.dark')))

const useSystemTheme = (): void => {
  colorMode.preference = 'system'
}

const toggleTheme = (): void => {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
}
</script>

<template>
  <div class="flex items-center">
    <UTooltip :text="systemThemeLabel">
      <UButton
        icon="i-lucide-sun-moon"
        size="md"
        :color="isAuto ? 'primary' : 'neutral'"
        :variant="isAuto ? 'solid' : 'ghost'"
        class="rounded-r-none"
        :aria-label="systemThemeLabel"
        :aria-pressed="isAuto"
        :aria-hidden="!isMounted"
        :disabled="!isMounted"
        @click="useSystemTheme"
      />
    </UTooltip>
    <UTooltip :text="nextThemeLabel">
      <UButton
        :icon="isDark ? 'i-lucide-sun' : 'i-lucide-moon'"
        size="md"
        :color="isManual ? 'primary' : 'neutral'"
        :variant="isManual ? 'solid' : 'ghost'"
        class="-ml-px rounded-l-none"
        :aria-label="nextThemeLabel"
        :aria-hidden="!isMounted"
        :disabled="!isMounted"
        @click="toggleTheme"
      />
    </UTooltip>
  </div>
</template>
