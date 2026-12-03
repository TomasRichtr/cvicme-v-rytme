<script setup lang="ts">
import type { RadioGroupItem, SelectItem } from '@nuxt/ui'
import type { ExerciseMode } from '#shared/exercises'
import { MAX_REPS, MAX_SECONDS } from '#shared/workout/schema'
import type { DraftItem } from '~/utils/workout-builder'

const props = defineProps<{ item: DraftItem, name: string }>()
const emit = defineEmits<{ patch: [patch: Partial<DraftItem>] }>()

const { t } = useI18n()
const exerciseItems = computed<SelectItem[][]>(() => exerciseOptions(t))
const modeItems = computed<RadioGroupItem[]>(() => modeOptions(t))

const isCustom = computed(() => props.item.exercise.type === 'custom')
const selectedKey = computed(() => (props.item.exercise.type === 'custom' ? CUSTOM_EXERCISE_KEY : props.item.exercise.key))
const customName = computed(() => (props.item.exercise.type === 'custom' ? props.item.exercise.name : ''))
</script>

<template>
  <div class="flex flex-col gap-4">
    <UFormField
      :name="`${name}.exercise`"
      :label="$t('builder.exerciseLabel')"
    >
      <USelectMenu
        :model-value="selectedKey"
        :items="exerciseItems"
        value-key="value"
        searchable
        :placeholder="$t('builder.exercisePlaceholder')"
        class="w-full"
        @update:model-value="emit('patch', exercisePatchFor($event))"
      />
    </UFormField>

    <UFormField
      v-if="isCustom"
      :name="`${name}.exercise.name`"
      :label="$t('builder.customNameLabel')"
    >
      <UInput
        :model-value="customName"
        :placeholder="$t('builder.customNamePlaceholder')"
        class="w-full"
        @update:model-value="emit('patch', { exercise: { type: 'custom', name: String($event) } })"
      />
    </UFormField>

    <URadioGroup
      :model-value="item.mode"
      :items="modeItems"
      variant="card"
      indicator="hidden"
      orientation="horizontal"
      :ui="{
        fieldset: 'gap-2',
        item: 'flex-1 justify-center border-0 py-2 text-sm ring ring-inset ring-default has-data-[state=checked]:ring-primary/50'
      }"
      @update:model-value="emit('patch', { mode: $event as ExerciseMode })"
    />

    <div class="grid grid-cols-2 gap-4">
      <UFormField
        v-if="item.mode === 'time'"
        :name="`${name}.durationSeconds`"
        :label="$t('builder.durationLabel')"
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
        :label="$t('builder.repsLabel')"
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
        :label="$t('builder.restLabel')"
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
