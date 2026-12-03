<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-4">
    <h1 class="text-2xl font-bold text-highlighted sm:text-3xl">
      {{ title }}
    </h1>
    <div class="flex items-center gap-2">
      <slot name="actions" />
    </div>
  </div>
</template>
