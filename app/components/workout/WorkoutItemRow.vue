<script setup lang="ts">
import type { ExerciseMode } from '#shared/exercises'
import { MAX_REPS, MAX_SECONDS } from '#shared/workout/schema'
import type { DraftItem } from '~/utils/workout-builder'

const props = defineProps<{ item: DraftItem, name: string }>()
const emit = defineEmits<{ patch: [patch: Partial<DraftItem>] }>()

const isCustom = computed(() => props.item.exercise.type === 'custom')
const selectedKey = computed(() => (props.item.exercise.type === 'custom' ? CUSTOM_EXERCISE_KEY : props.item.exercise.key))
const customName = computed(() => (props.item.exercise.type === 'custom' ? props.item.exercise.name : ''))
</script>

<template>
  <div class="flex flex-col gap-4">
    <UFormField
      :name="`${name}.exercise`"
      label="Exercise"
    >
      <USelectMenu
        :model-value="selectedKey"
        :items="EXERCISE_OPTIONS"
        value-key="value"
        searchable
        placeholder="Choose an exercise"
        class="w-full"
        @update:model-value="emit('patch', exercisePatchFor($event))"
      />
    </UFormField>

    <UFormField
      v-if="isCustom"
      :name="`${name}.exercise.name`"
      label="Exercise name"
    >
      <UInput
        :model-value="customName"
        placeholder="e.g. Wall sit"
        class="w-full"
        @update:model-value="emit('patch', { exercise: { type: 'custom', name: String($event) } })"
      />
    </UFormField>

    <URadioGroup
      :model-value="item.mode"
      :items="MODE_OPTIONS"
      variant="card"
      indicator="hidden"
      :ui="{ item: 'flex-1 justify-center py-2.5' }"
      @update:model-value="emit('patch', { mode: $event as ExerciseMode })"
    />

    <div class="grid grid-cols-2 gap-3">
      <UFormField
        v-if="item.mode === 'time'"
        :name="`${name}.durationSeconds`"
        label="Duration (s)"
      >
        <UInputNumber
          :model-value="item.durationSeconds"
          :min="1"
          :max="MAX_SECONDS"
          :step="5"
          :step-snapping="false"
          class="w-full"
          @update:model-value="emit('patch', { durationSeconds: $event })"
        />
      </UFormField>
      <UFormField
        v-else
        :name="`${name}.targetReps`"
        label="Reps"
      >
        <UInputNumber
          :model-value="item.targetReps"
          :min="1"
          :max="MAX_REPS"
          class="w-full"
          @update:model-value="emit('patch', { targetReps: $event })"
        />
      </UFormField>
      <UFormField
        :name="`${name}.restSeconds`"
        label="Rest after (s)"
      >
        <UInputNumber
          :model-value="item.restSeconds"
          :min="0"
          :max="MAX_SECONDS"
          :step="5"
          :step-snapping="false"
          class="w-full"
          @update:model-value="emit('patch', { restSeconds: $event })"
        />
      </UFormField>
    </div>
  </div>
</template>
