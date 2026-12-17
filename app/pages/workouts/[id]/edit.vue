<script setup lang="ts">
const workout = await useWorkout()
</script>

<template>
  <WorkoutBuilder
    v-if="workout"
    :workout="workout"
  />
</template>
