<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { MAX_ITEMS, MAX_ROUNDS, MAX_SECONDS } from '#shared/workout/schema'
import { estimateDurationSeconds } from '#shared/workout/timeline'
import type { Workout } from '#shared/workout/types'
import type { DraftPlan } from '~/utils/workout-builder'

const props = defineProps<{ workout?: Workout }>()

const errorToast = useErrorToast()
const isSaving = shallowRef(false)
const form = reactive<DraftPlan>({
  name: props.workout?.name ?? '',
  rounds: props.workout?.rounds ?? DEFAULT_ROUNDS,
  roundBreakSeconds: props.workout?.roundBreakSeconds ?? 0,
  items: props.workout?.items.map(createDraftItem) ?? [createDraftItem()]
})

const estimatedSeconds = computed(() => estimateDurationSeconds(toWorkoutPlan(form)))

const swapItems = (from: number, to: number): void => {
  if (to < 0 || to >= form.items.length) return
  const [item] = form.items.splice(from, 1)
  if (item) form.items.splice(to, 0, item)
}

const onSubmit = async ({ data }: FormSubmitEvent<DraftPlan>): Promise<void> => {
  isSaving.value = true
  try {
    const url = props.workout ? `/api/workouts/${props.workout.id}` : '/api/workouts'
    await $fetch(url, { method: props.workout ? 'PUT' : 'POST', body: toWorkoutPlan(data) })
    await navigateTo('/')
  } catch (error) {
    errorToast('Could not save the workout', error, 'Please try again.')
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-2xl font-bold text-highlighted sm:text-3xl">
        {{ workout ? 'Edit workout' : 'New workout' }}
      </h1>
      <ULink
        to="/"
        class="text-sm text-muted hover:text-highlighted"
      >Back to workouts</ULink>
    </div>

    <UForm
      :schema="draftPlanSchema"
      :state="form"
      class="flex flex-col gap-6"
      @submit="onSubmit"
    >
      <UFormField
        name="name"
        label="Name"
      >
        <UInput
          v-model="form.name"
          placeholder="Morning routine"
          size="xl"
          class="w-full"
        />
      </UFormField>

      <div class="grid grid-cols-2 gap-4 sm:max-w-md">
        <UFormField
          name="rounds"
          label="Rounds"
        >
          <UInputNumber
            v-model="form.rounds"
            :min="1"
            :max="MAX_ROUNDS"
            class="w-full"
          />
        </UFormField>
        <UFormField
          name="roundBreakSeconds"
          label="Break between rounds (s)"
        >
          <UInputNumber
            v-model="form.roundBreakSeconds"
            :min="0"
            :max="MAX_SECONDS"
            :step="5"
            :step-snapping="false"
            class="w-full"
          />
        </UFormField>
      </div>

      <section class="flex flex-col gap-4">
        <div class="flex items-center gap-3">
          <h2 class="text-lg font-semibold text-highlighted">
            Exercises
          </h2>
          <UBadge
            color="neutral"
            variant="subtle"
            :label="`Repeats × ${form.rounds}`"
          />
        </div>

        <UCard
          v-for="(item, index) in form.items"
          :key="item.id"
        >
          <template #header>
            <div class="flex items-center justify-between gap-2">
              <h3 class="font-semibold text-highlighted">
                Exercise {{ index + 1 }}
              </h3>
              <div class="flex items-center gap-1">
                <UButton
                  icon="i-lucide-arrow-up"
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  aria-label="Move up"
                  :disabled="index === 0"
                  @click="swapItems(index, index - 1)"
                />
                <UButton
                  icon="i-lucide-arrow-down"
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  aria-label="Move down"
                  :disabled="index === form.items.length - 1"
                  @click="swapItems(index, index + 1)"
                />
                <UButton
                  icon="i-lucide-trash"
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  aria-label="Remove exercise"
                  :disabled="form.items.length === 1"
                  @click="form.items.splice(index, 1)"
                />
              </div>
            </div>
          </template>

          <WorkoutItemRow
            :item="item"
            :name="`items.${index}`"
            @patch="patch => Object.assign(item, patch)"
          />
        </UCard>

        <UButton
          variant="outline"
          icon="i-lucide-plus"
          label="Add exercise"
          block
          :disabled="form.items.length >= MAX_ITEMS"
          @click="form.items.push(createDraftItem())"
        />
      </section>

      <div class="sticky bottom-0 flex items-center justify-between gap-3 border-t border-default bg-default py-4">
        <div class="flex flex-col">
          <span class="text-xs tracking-wide text-dimmed uppercase">Timed total</span>
          <span class="text-lg font-semibold text-highlighted tabular-nums">{{ formatDuration(estimatedSeconds) }}</span>
        </div>
        <UButton
          type="submit"
          size="xl"
          icon="i-lucide-check"
          label="Save workout"
          :loading="isSaving"
        />
      </div>
    </UForm>
  </div>
</template>
