<script setup lang="ts">
const LOCALES = ['en', 'cs'] as const

const { locale, setLocale } = useI18n()
const isMounted = useMounted()
const isActive = (code: string): boolean => isMounted.value && locale.value === code
</script>

<template>
  <div class="flex items-center">
    <UButton
      v-for="(code, index) in LOCALES"
      :key="code"
      :label="code.toUpperCase()"
      size="md"
      :color="isActive(code) ? 'primary' : 'neutral'"
      :variant="isActive(code) ? 'solid' : 'ghost'"
      :class="index === 0 ? 'min-h-11 min-w-11 rounded-r-none' : '-ml-px min-h-11 min-w-11 rounded-l-none'"
      :aria-label="$t(`common.locales.${code}.switchTo`)"
      :aria-pressed="isActive(code)"
      :aria-hidden="!isMounted"
      :disabled="!isMounted"
      @click="setLocale(code)"
    />
  </div>
</template>
