<script setup lang="ts">
import type { RadioGroupItem } from '@nuxt/ui'
import type { ExerciseMode } from '#shared/exercises'
import { MAX_REPS, MAX_SECONDS } from '#shared/workout/schema'
import type { CustomExercise } from '#shared/workout/types'
import type { DraftItem, ExerciseOption } from '~/utils/workout-builder'

const props = defineProps<{ item: DraftItem, name: string, saved: CustomExercise[], isSaving: boolean }>()
const emit = defineEmits<{ patch: [patch: Partial<DraftItem>], save: [] }>()

const { t } = useI18n()
const exerciseItems = computed<ExerciseOption[][]>(() => exerciseOptions(props.saved, t))
const modeItems = computed<RadioGroupItem[]>(() => modeOptions(t))

const isSheetOpen = shallowRef(false)
const isPhone = useMediaQuery('(max-width: 639px)')
const isMounted = useMounted()

// The server cannot know the viewport: the dropdown renders first and phones switch to the sheet once mounted.
const usesSheet = computed(() => isMounted.value && isPhone.value)

const isCustom = computed(() => props.item.exercise.type === 'custom')
const selectedKey = computed(() => selectedExerciseValue(props.item.exercise, props.saved))
const customName = computed(() => (props.item.exercise.type === 'custom' ? props.item.exercise.name : ''))
const canSave = computed(() => selectedKey.value === CUSTOM_EXERCISE_KEY && customName.value.trim() !== '')
</script>

<template>
  <div class="flex flex-col gap-4">
    <UFormField
      :name="`${name}.exercise`"
      :label="$t('builder.exerciseLabel')"
    >
      <WorkoutExerciseSheet
        v-if="usesSheet"
        v-model:open="isSheetOpen"
        :items="exerciseItems"
        :selected="selectedKey"
        :title="$t('builder.exerciseLabel')"
        :placeholder="$t('builder.exercisePlaceholder')"
        @select="emit('patch', exercisePatchFor($event, saved))"
      />
      <USelectMenu
        v-else
        :model-value="selectedKey"
        :items="exerciseItems"
        value-key="value"
        searchable
        :placeholder="$t('builder.exercisePlaceholder')"
        :leading-icon="savedExerciseIcon(selectedKey)"
        class="w-full"
        @update:model-value="emit('patch', exercisePatchFor($event, saved))"
      />
    </UFormField>

    <UFormField
      v-if="isCustom"
      :name="`${name}.exercise.name`"
      :label="$t('builder.customNameLabel')"
    >
      <div class="flex w-full items-center gap-2">
        <UInput
          :model-value="customName"
          :placeholder="$t('builder.customNamePlaceholder')"
          class="w-full"
          @update:model-value="emit('patch', { exercise: { type: 'custom', name: String($event) } })"
        />
        <UTooltip
          v-if="canSave"
          :text="$t('builder.saveExercise')"
        >
          <UButton
            icon="i-lucide-star"
            color="neutral"
            variant="ghost"
            :aria-label="$t('builder.saveExercise')"
            :loading="isSaving"
            @click="emit('save')"
          />
        </UTooltip>
      </div>
    </UFormField>

    <URadioGroup
      :model-value="item.mode"
      :items="modeItems"
      variant="card"
      indicator="hidden"
      orientation="horizontal"
      :ui="{
        fieldset: 'gap-2',
        item: 'min-h-11 flex-1 items-center justify-center border-0 py-2 text-sm ring ring-inset ring-default has-data-[state=checked]:ring-primary/50 has-focus-visible:ring-primary'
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
