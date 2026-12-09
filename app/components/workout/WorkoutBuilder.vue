<script setup lang="ts">
import type { FormErrorEvent, FormSubmitEvent } from '@nuxt/ui'
import type { ShallowRef } from 'vue'
import { FREE_MAX_TAGS, getPlanLimits, MAX_SECONDS, MAX_TAG_LENGTH, MAX_TAGS_PER_WORKOUT } from '#shared/workout/schema'
import { estimateDurationSeconds } from '#shared/workout/timeline'
import type { CustomExercise, Workout, WorkoutTag } from '#shared/workout/types'
import type { DraftItem, DraftPlan } from '~/utils/workout-builder'

const props = defineProps<{ workout?: Workout }>()

const errorToast = useErrorToast()
const toast = useToast()
const { t } = useI18n()
const schema = translateSchema(draftPlanSchema, useTranslate())
const isSaving = shallowRef(false)
const isPro = await useIsPro()
const { data: savedData, refresh: refreshSaved } = await useFetch<CustomExercise[]>('/api/custom-exercises')
const { data: tagData } = await useFetch<WorkoutTag[]>('/api/tags')
const limits = computed(() => getPlanLimits(isPro.value, props.workout))
const savedExercises = computed(() => savedData.value ?? [])
const knownTags = computed(() => (tagData.value ?? []).map(({ name }) => name))
const isSavedOpen = shallowRef(false)
const savingItemId = shallowRef<string | null>(null)
const deletingExerciseId = shallowRef<string | null>(null)
const form = reactive<DraftPlan>({
  name: props.workout?.name ?? '',
  rounds: props.workout?.rounds ?? DEFAULT_ROUNDS,
  roundBreakSeconds: props.workout?.roundBreakSeconds ?? 0,
  items: props.workout?.items.map(createDraftItem) ?? [createDraftItem()],
  tags: props.workout?.tags.map(({ name }) => name) ?? []
})

const plan = computed(() => toWorkoutPlan(form))
const estimatedSeconds = computed(() => estimateDurationSeconds(plan.value))
const totalLabel = computed(() => (hasTimedSteps(plan.value) ? formatDuration(estimatedSeconds.value, t) : t('builder.untimed')))
const saveLabel = computed(() => (isSaving.value ? t('builder.saving') : t('builder.save')))
const isRoundsLocked = computed(() => !isPro.value && (form.rounds ?? 0) >= limits.value.maxRounds)
const isItemsLocked = computed(() => !isPro.value && form.items.length >= limits.value.maxItems)

const tagsError = shallowRef<string>()
const isTagsFull = computed(() => form.tags.length >= MAX_TAGS_PER_WORKOUT)
// The account's tags this routine does not use yet: one tap adds one.
const tagSuggestions = computed(() => (isTagsFull.value ? [] : knownTags.value.filter(name => !hasTag(form.tags, name))))
const isTagLimitReached = computed(() => !isPro.value && knownTags.value.length >= FREE_MAX_TAGS)

// The field refuses a sixth or a repeated tag but keeps its text: the message under it says why.
const setTags = (tags: string[]): void => {
  tagsError.value = undefined
  form.tags = tags.filter(Boolean)
}

const addTag = (name: string): void => setTags([...form.tags, name])

const convertTag = (name: string): string => toTag(name, knownTags.value)

const onInvalidTag = (): void => {
  tagsError.value = t(isTagsFull.value ? 'errors.maxTagsPerWorkout' : 'errors.tagDuplicate')
}

const swapItems = (from: number, to: number): void => {
  if (to < 0 || to >= form.items.length) return
  const [item] = form.items.splice(from, 1)
  if (item) form.items.splice(to, 0, item)
}

// Everything the routine is compared with what was last saved or loaded. A function, not a computed: `savedPlan` is a plain variable.
let savedPlan = JSON.stringify(plan.value)
const isDirty = (): boolean => JSON.stringify(plan.value) !== savedPlan

const isLeaveConfirmOpen = shallowRef(false)
let settleLeave: ((leave: boolean) => void) | null = null

const confirmLeave = async (): Promise<boolean> => {
  if (!isDirty()) return true
  isLeaveConfirmOpen.value = true
  return new Promise((resolve) => {
    settleLeave = resolve
  })
}

const closeLeaveConfirm = (leave: boolean): void => {
  isLeaveConfirmOpen.value = false
  settleLeave?.(leave)
  settleLeave = null
}

onBeforeRouteLeave(confirmLeave)

const warnBeforeUnload = (event: BeforeUnloadEvent): void => {
  if (!isDirty()) return
  event.preventDefault()
  // Chrome's legacy switch: any value, as long as it is assigned.
  event.returnValue = ''
}
onMounted(() => window.addEventListener('beforeunload', warnBeforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnBeforeUnload))

const onSubmit = async ({ data }: FormSubmitEvent<DraftPlan>): Promise<void> => {
  if (isSaving.value) return
  isSaving.value = true
  try {
    const url = props.workout ? `/api/workouts/${props.workout.id}` : '/api/workouts'
    await $fetch(url, { method: props.workout ? 'PUT' : 'POST', body: toWorkoutPlan(data) })
    savedPlan = JSON.stringify(plan.value)
    await navigateTo('/')
  } catch (error) {
    errorToast(t('errors.saveWorkout'), error, t('errors.retry'))
  } finally {
    isSaving.value = false
  }
}

// The form only reports its failed fields; the first one on screen gets the focus.
const onError = ({ errors }: FormErrorEvent): void => {
  const target = errors.flatMap(({ id }) => {
    const element = id ? document.getElementById(id) : null
    return element ? [element] : []
  })[0]
  target?.focus()
}

const updateSaved = async (pending: ShallowRef<string | null>, id: string, failTitle: string, request: () => Promise<unknown>): Promise<void> => {
  pending.value = id
  try {
    await request()
    await refreshSaved()
  } catch (error) {
    errorToast(failTitle, error, t('errors.retry'))
  } finally {
    pending.value = null
  }
}

const saveCustomExercise = async (item: DraftItem): Promise<void> => {
  const { id, exercise, mode } = item
  if (exercise.type !== 'custom') return
  await updateSaved(savingItemId, id, t('errors.saveExercise'), async () => {
    await $fetch('/api/custom-exercises', { method: 'POST', body: { name: exercise.name, mode } })
    toast.add({ title: t('builder.exerciseSaved'), description: exercise.name.trim(), color: 'success', icon: 'i-lucide-circle-check' })
  })
}

const deleteCustomExercise = (id: string): Promise<void> => updateSaved(deletingExerciseId, id, t('errors.deleteExercise'), () => $fetch(`/api/custom-exercises/${id}`, { method: 'DELETE' }))
</script>

<template>
  <div class="mx-auto flex w-full max-w-3xl flex-col gap-6 lg:max-w-6xl">
    <ULink
      to="/"
      class="inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-highlighted"
    >
      <UIcon
        name="i-lucide-arrow-left"
        class="size-4"
      />
      {{ $t('common.back') }}
    </ULink>

    <AppPageHeader :title="workout ? $t('workouts.edit') : $t('workouts.new')" />

    <!-- Inputs stay enabled during a submit: the form disables them otherwise, before the first invalid one can take the focus. -->
    <UForm
      :schema="schema"
      :state="form"
      :loading-auto="false"
      class="grid gap-6 lg:grid-cols-3"
      @submit="onSubmit"
      @error="onError"
    >
      <!-- `min-w-0`: the tag chips scroll instead of widening the editor column on phones. -->
      <div class="flex min-w-0 flex-col gap-6 lg:col-span-2">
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
              :max="limits.maxRounds"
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

        <AppUpgradeNote
          v-if="isRoundsLocked"
          :note="$t('limits.rounds', { count: limits.maxRounds })"
        />

        <UFormField
          name="tags"
          :label="$t('builder.tagsLabel')"
          :error="tagsError"
        >
          <UInputTags
            :model-value="form.tags"
            :convert-value="convertTag"
            :max="MAX_TAGS_PER_WORKOUT"
            :max-length="MAX_TAG_LENGTH"
            :placeholder="$t('builder.tagsPlaceholder')"
            class="w-full"
            @update:model-value="setTags"
            @invalid="onInvalidTag"
            @blur="tagsError = undefined"
          />
        </UFormField>

        <!-- The account's other tags: one tap adds one. -->
        <div
          v-if="tagSuggestions.length > 0"
          class="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
          role="group"
          :aria-label="$t('builder.tagsExisting')"
        >
          <UButton
            v-for="name in tagSuggestions"
            :key="name"
            color="neutral"
            variant="outline"
            icon="i-lucide-plus"
            :label="name"
            :aria-label="$t('builder.addTag', { name })"
            class="shrink-0"
            @click="addTag(name)"
          />
        </div>

        <AppUpgradeNote
          v-if="isTagLimitReached"
          :note="$t('limits.tags', { count: FREE_MAX_TAGS })"
        />

        <section class="flex flex-col gap-4">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-lg font-semibold text-highlighted">
              {{ $t('builder.exercisesTitle') }}
            </h2>
            <UBadge
              color="neutral"
              variant="subtle"
              :label="$t('builder.repeats', { count: form.rounds })"
            />
            <UButton
              class="ml-auto lg:hidden"
              color="neutral"
              variant="ghost"
              size="md"
              :icon="isSavedOpen ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
              :label="$t('builder.myExercises')"
              :aria-expanded="isSavedOpen"
              @click="isSavedOpen = !isSavedOpen"
            />
          </div>

          <WorkoutSavedExercises
            v-if="isSavedOpen"
            class="lg:hidden"
            :exercises="savedExercises"
            :deleting-id="deletingExerciseId"
            @delete="deleteCustomExercise"
          />

          <section
            v-for="(item, index) in form.items"
            :key="item.id"
            class="flex flex-col gap-4 border-t border-default pt-4"
          >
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

            <WorkoutItemRow
              :item="item"
              :name="`items.${index}`"
              :saved="savedExercises"
              :is-saving="savingItemId === item.id"
              @patch="patch => Object.assign(item, patch)"
              @save="saveCustomExercise(item)"
            />
          </section>

          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-plus"
            :label="$t('builder.add')"
            block
            :disabled="form.items.length >= limits.maxItems"
            @click="form.items.push(createDraftItem())"
          />

          <AppUpgradeNote
            v-if="isItemsLocked"
            :note="$t('limits.items', { count: limits.maxItems })"
          />
        </section>
      </div>

      <!-- Phones and tablets keep the summary in a bar above the tab bar. -->
      <div class="sticky bottom-tab-bar z-10 -mx-4 border-t border-default bg-default px-4 py-3 sm:-mx-6 sm:px-6 md:pb-safe lg:hidden">
        <div class="flex items-center gap-4">
          <div class="flex min-w-0 flex-1 flex-col gap-2">
            <WorkoutMiniStrip
              :rounds="form.rounds ?? 0"
              :items="plan.items"
              :round-break-seconds="form.roundBreakSeconds ?? 0"
            />
            <div class="flex flex-col">
              <span class="text-xs text-muted">{{ $t('builder.total') }}</span>
              <span class="text-sm font-semibold text-highlighted tabular-nums">{{ totalLabel }}</span>
            </div>
          </div>
          <UButton
            type="submit"
            icon="i-lucide-check"
            :label="saveLabel"
            :loading="isSaving"
          />
        </div>
      </div>

      <!-- From `lg` the same summary, "My exercises" and Save sit beside the editor. -->
      <aside class="hidden flex-col gap-6 lg:flex">
        <UCard
          class="lg:sticky lg:top-20 lg:self-start"
          :ui="{ body: 'flex flex-col gap-4' }"
        >
          <WorkoutMiniStrip
            :rounds="form.rounds ?? 0"
            :items="plan.items"
            :round-break-seconds="form.roundBreakSeconds ?? 0"
          />
          <div class="flex flex-col">
            <span class="text-sm text-muted">{{ $t('builder.total') }}</span>
            <span class="text-2xl font-semibold text-highlighted tabular-nums">{{ totalLabel }}</span>
          </div>
          <UButton
            type="submit"
            icon="i-lucide-check"
            block
            :label="saveLabel"
            :loading="isSaving"
          />
        </UCard>

        <section class="flex flex-col gap-3">
          <UButton
            class="self-start"
            color="neutral"
            variant="ghost"
            size="md"
            :icon="isSavedOpen ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            :label="$t('builder.myExercises')"
            :aria-expanded="isSavedOpen"
            @click="isSavedOpen = !isSavedOpen"
          />
          <WorkoutSavedExercises
            v-if="isSavedOpen"
            :exercises="savedExercises"
            :deleting-id="deletingExerciseId"
            @delete="deleteCustomExercise"
          />
        </section>
      </aside>
    </UForm>

    <AppConfirmDialog
      :open="isLeaveConfirmOpen"
      :title="$t('builder.unsavedTitle')"
      :description="$t('builder.unsavedBody')"
      :confirm-label="$t('builder.unsavedConfirm')"
      @confirm="closeLeaveConfirm(true)"
      @update:open="!$event && closeLeaveConfirm(false)"
    />
  </div>
</template>
