<script setup lang="ts">
// Real links: a crawler reaches every language version of a public page through them.
const { locale, locales } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const isMounted = useMounted()
const isActive = (code: string): boolean => isMounted.value && locale.value === code
</script>

<template>
  <div class="flex items-center">
    <UButton
      v-for="({ code }, index) in locales"
      :key="code"
      :to="switchLocalePath(code)"
      :locale="false"
      :label="code.toUpperCase()"
      size="md"
      :color="isActive(code) ? 'primary' : 'neutral'"
      :variant="isActive(code) ? 'solid' : 'ghost'"
      :class="index === 0 ? 'min-h-11 min-w-11 rounded-r-none' : '-ml-px min-h-11 min-w-11 rounded-l-none'"
      :aria-label="$t(`common.locales.${code}.switchTo`)"
      :aria-current="isActive(code) ? 'true' : undefined"
    />
  </div>
</template>
