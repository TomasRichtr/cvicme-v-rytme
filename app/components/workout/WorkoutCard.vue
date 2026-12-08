<script setup lang="ts">
import type { Workout } from '#shared/workout/types'

defineProps<{ workout: Workout }>()
defineEmits<{ delete: [workout: Workout] }>()
</script>

<template>
  <UCard
    :ui="{ body: 'flex flex-1 flex-col gap-4' }"
    class="flex flex-col"
  >
    <WorkoutRoutineDetails
      :plan="workout"
      :tag-names="workout.tags.map(({ name }) => name)"
    />

    <!-- "New workout" is the one solid action of this screen, so starting stays an outline. -->
    <div class="mt-auto flex items-center gap-2">
      <UButton
        :to="`/run/${workout.id}`"
        icon="i-lucide-play"
        color="primary"
        variant="outline"
        :label="$t('workouts.start')"
        class="flex-1"
      />
      <UTooltip :text="$t('workouts.edit')">
        <UButton
          :to="`/workouts/${workout.id}/edit`"
          icon="i-lucide-pencil"
          color="neutral"
          variant="outline"
          :aria-label="$t('workouts.edit')"
        />
      </UTooltip>
      <UTooltip :text="$t('workouts.deleteConfirm')">
        <UButton
          icon="i-lucide-trash"
          color="neutral"
          variant="outline"
          :aria-label="$t('workouts.deleteConfirm')"
          @click="$emit('delete', workout)"
        />
      </UTooltip>
    </div>
  </UCard>
</template>
