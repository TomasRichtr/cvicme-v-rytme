<script setup lang="ts">
const { t } = useI18n()

useHead({ title: () => t('workouts.new') })
</script>

<template>
  <WorkoutBuilder />
</template>
