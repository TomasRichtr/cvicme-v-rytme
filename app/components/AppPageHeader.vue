<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<template>
  <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
    <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
      {{ title }}
    </h1>
    <!-- Phones stack the actions as full-width rows; from `md` they sit in a row beside the title. -->
    <div
      v-if="$slots.actions"
      class="flex flex-col gap-2 md:flex-row md:items-center"
    >
      <slot name="actions" />
    </div>
  </div>
</template>
