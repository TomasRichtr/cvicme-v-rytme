<script setup lang="ts">
import { programTag } from '#shared/workout/tags'
import type { CoachPlan } from '#shared/coach/plan'
import type { CoachScope } from '#shared/coach/schema'

const props = defineProps<{
  plan: CoachPlan
  // A program is left through its shared tag, so the list opens on its routines.
  scope: CoachScope
}>()

const emit = defineEmits<{ restart: [] }>()

const { t } = useI18n()
const localePath = useLocalePath()
const toast = useToast()
const errorToast = useErrorToast()

const savedIndexes = shallowRef<readonly number[]>([])
const savingIndex = shallowRef<number | null>(null)

const isSaved = (index: number): boolean => savedIndexes.value.includes(index)
const isAllSaved = computed(() => props.plan.routines.every((_, index) => isSaved(index)))
const isProgram = computed(() => props.plan.routines.length > 1)

const leave = async (): Promise<void> => {
  const tag = props.scope === 'plan' ? programTag(props.plan.routines) : undefined
  toast.add({ title: t('coach.savedToast', savedIndexes.value.length), color: 'success', icon: 'i-lucide-circle-check' })
  await navigateTo({ path: localePath('/'), query: tag ? { tag } : {} })
}

// One request at a time. A refused routine (no slot left on the free plan, a tag limit) is reported by its toast and
// answers false, which also stops "Save all": the page stays and shows what was saved.
const save = async (index: number): Promise<boolean> => {
  const routine = props.plan.routines[index]
  if (!routine || isSaved(index) || savingIndex.value !== null) return false
  savingIndex.value = index
  try {
    await $fetch('/api/workouts', { method: 'POST', body: routine })
    savedIndexes.value = [...savedIndexes.value, index]
    if (isAllSaved.value) await leave()
    return true
  } catch (error) {
    errorToast(t('errors.saveWorkout'), error, t('errors.retry'))
    return false
  } finally {
    savingIndex.value = null
  }
}

const saveAll = async (): Promise<void> => {
  for (const index of props.plan.routines.keys()) {
    if (!isSaved(index) && !(await save(index))) return
  }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <p
      v-if="plan.note"
      class="max-w-prose text-default"
    >
      {{ plan.note }}
    </p>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <CoachRoutineCard
        v-for="(routine, index) in plan.routines"
        :key="index"
        :routine="routine"
        :is-saved="isSaved(index)"
        :is-saving="savingIndex === index"
        :is-only="!isProgram"
        @save="save(index)"
      />
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <!-- "Save all" is the one solid button of a program; a single routine carries it on its card. -->
      <UButton
        v-if="isProgram"
        icon="i-lucide-check"
        :label="$t('coach.saveAll')"
        :loading="savingIndex !== null"
        :disabled="isAllSaved"
        @click="saveAll"
      />
      <UButton
        color="neutral"
        variant="ghost"
        icon="i-lucide-rotate-ccw"
        :label="$t('coach.newPlan')"
        @click="emit('restart')"
      />
    </div>
  </div>
</template>
