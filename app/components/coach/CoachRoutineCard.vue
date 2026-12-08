<script setup lang="ts">
import type { WorkoutPlanInput } from '#shared/workout/types'

defineProps<{
  routine: WorkoutPlanInput
  isSaved: boolean
  isSaving: boolean
  // A plan of one routine carries the one solid button of the screen; beside "Save all" it stays an outline.
  isOnly: boolean
}>()

defineEmits<{ save: [] }>()
</script>

<template>
  <UCard
    :ui="{ body: 'flex flex-1 flex-col gap-4' }"
    class="flex flex-col"
  >
    <WorkoutRoutineDetails
      :plan="routine"
      :tag-names="routine.tags"
    />

    <UButton
      :icon="isSaved ? 'i-lucide-check' : undefined"
      :variant="isOnly ? 'solid' : 'outline'"
      :label="isSaved ? $t('coach.saved') : isSaving ? $t('builder.saving') : $t('coach.saveRoutine')"
      :loading="isSaving"
      :disabled="isSaved"
      block
      class="mt-auto"
      @click="$emit('save')"
    />
  </UCard>
</template>
