<script setup lang="ts">
useHead({ title: 'Edit workout' })

const workout = await useWorkout()
</script>

<template>
  <WorkoutBuilder
    v-if="workout"
    :workout="workout"
  />
</template>
