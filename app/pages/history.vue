<script setup lang="ts">
const { t } = useI18n()

useHead({ title: () => t('nav.history') })
</script>

<template>
  <WorkoutSessionHistory />
</template>
