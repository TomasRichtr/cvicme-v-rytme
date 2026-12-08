<script setup lang="ts">
defineProps<{
  note: string
}>()
</script>

<template>
  <p class="text-sm text-muted">
    {{ note }}
    <ULink
      to="/upgrade"
      class="font-medium text-primary"
    >{{ $t('upgrade.title') }}</ULink>
  </p>
</template>
