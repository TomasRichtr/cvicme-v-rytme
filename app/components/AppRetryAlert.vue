<script setup lang="ts">
defineProps<{ title: string, retry: () => Promise<void> }>()
</script>

<template>
  <UAlert
    color="error"
    variant="subtle"
    icon="i-lucide-circle-exclamation-point"
    :title="title"
    :actions="[{ label: $t('common.retry'), icon: 'i-lucide-rotate-ccw', color: 'neutral', variant: 'outline', onClick: retry }]"
  />
</template>
