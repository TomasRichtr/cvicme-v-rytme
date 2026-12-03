<script setup lang="ts">
definePageMeta({ layout: false })

const workout = await useWorkout()
</script>

<template>
  <WorkoutPlayer
    v-if="workout"
    :workout="workout"
  />
</template>
