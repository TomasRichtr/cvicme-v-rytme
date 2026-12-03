<script setup lang="ts">
const { t } = useI18n()

useHead({ title: () => t('workouts.edit') })

const workout = await useWorkout()
</script>

<template>
  <WorkoutBuilder
    v-if="workout"
    :workout="workout"
  />
</template>
