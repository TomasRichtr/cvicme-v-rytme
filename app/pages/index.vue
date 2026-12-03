<script setup lang="ts">
const { t } = useI18n()

useHead({ title: () => t('nav.workouts') })
</script>

<template>
  <WorkoutList />
</template>
