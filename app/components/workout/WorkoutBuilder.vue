<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { MAX_ITEMS, MAX_ROUNDS, MAX_SECONDS } from '#shared/workout/schema'
import { estimateDurationSeconds } from '#shared/workout/timeline'
import type { Workout } from '#shared/workout/types'
import type { DraftPlan } from '~/utils/workout-builder'

const props = defineProps<{ workout?: Workout }>()

const errorToast = useErrorToast()
const { t } = useI18n()
const schema = translateSchema(draftPlanSchema, useTranslate())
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
    errorToast(t('errors.saveWorkout'), error, t('errors.retry'))
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
    <ULink
      to="/"
      class="inline-flex items-center gap-2 text-sm text-muted hover:text-highlighted"
    >
      <UIcon
        name="i-lucide-arrow-left"
        class="size-4"
      />
      {{ $t('common.back') }}
    </ULink>

    <AppPageHeader :title="workout ? $t('workouts.edit') : $t('workouts.new')" />

    <UForm
      :schema="schema"
      :state="form"
      class="flex flex-col gap-6"
      @submit="onSubmit"
    >
      <UFormField
        name="name"
        :label="$t('builder.nameLabel')"
      >
        <UInput
          v-model="form.name"
          :placeholder="$t('builder.namePlaceholder')"
          class="w-full"
        />
      </UFormField>

      <div class="grid grid-cols-2 gap-4 sm:max-w-md">
        <UFormField
          name="rounds"
          :label="$t('builder.roundsLabel')"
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
          :label="$t('builder.roundBreakLabel')"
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
        <div class="flex items-center gap-2">
          <h2 class="text-lg font-semibold text-highlighted">
            {{ $t('builder.exercisesTitle') }}
          </h2>
          <UBadge
            color="neutral"
            variant="subtle"
            :label="$t('builder.repeats', { count: form.rounds })"
          />
        </div>

        <UCard
          v-for="(item, index) in form.items"
          :key="item.id"
        >
          <template #header>
            <div class="flex items-center justify-between gap-2">
              <h3 class="font-semibold text-highlighted">
                {{ $t('builder.exerciseHeading', { index: index + 1 }) }}
              </h3>
              <div class="flex items-center gap-2">
                <UButton
                  icon="i-lucide-arrow-up"
                  color="neutral"
                  variant="ghost"
                  size="md"
                  :aria-label="$t('builder.moveUp')"
                  :disabled="index === 0"
                  @click="swapItems(index, index - 1)"
                />
                <UButton
                  icon="i-lucide-arrow-down"
                  color="neutral"
                  variant="ghost"
                  size="md"
                  :aria-label="$t('builder.moveDown')"
                  :disabled="index === form.items.length - 1"
                  @click="swapItems(index, index + 1)"
                />
                <UButton
                  icon="i-lucide-trash"
                  color="neutral"
                  variant="ghost"
                  size="md"
                  :aria-label="$t('builder.remove')"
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
          color="neutral"
          variant="outline"
          icon="i-lucide-plus"
          :label="$t('builder.add')"
          block
          :disabled="form.items.length >= MAX_ITEMS"
          @click="form.items.push(createDraftItem())"
        />
      </section>

      <div class="sticky bottom-0 border-t border-default bg-default pb-safe">
        <div class="flex items-center justify-between gap-4 py-4">
          <div class="flex flex-col">
            <span class="text-xs tracking-wide text-dimmed uppercase">{{ $t('builder.total') }}</span>
            <span class="text-lg font-semibold text-highlighted tabular-nums">{{ formatDuration(estimatedSeconds, t) }}</span>
          </div>
          <UButton
            type="submit"
            icon="i-lucide-check"
            :label="$t('builder.save')"
            :loading="isSaving"
          />
        </div>
      </div>
    </UForm>
  </div>
</template>
