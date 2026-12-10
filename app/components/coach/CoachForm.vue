<script setup lang="ts">
import type { CheckboxGroupItem, RadioGroupItem } from '@nuxt/ui'
import { COACH_EQUIPMENT, COACH_GOALS, COACH_LEVELS, COACH_LIMITATION_OPTIONS, COACH_SCOPES, COACH_SESSION_MINUTES, DEFAULT_COACH_FORM } from '#shared/coach/schema'
import type { CoachForm } from '#shared/coach/schema'

defineProps<{
  // The free plan's weekly prompts are used up: the button waits, the note above explains why.
  isLimitReached: boolean
}>()

const emit = defineEmits<{ submit: [form: CoachForm] }>()

const { t } = useI18n()
// The answers stay while the page shows a plan, so "New plan" starts from them again.
const form = reactive<CoachForm>({ ...DEFAULT_COACH_FORM, limitations: [...DEFAULT_COACH_FORM.limitations] })
const isPro = await useIsPro()

const choices = <T extends string>(values: readonly T[], group: string): { label: string, value: T }[] => values.map(value => ({ label: t(`coach.form.${group}.${value}`), value }))

const goals = computed<RadioGroupItem[]>(() => choices(COACH_GOALS, 'goals'))
const levels = computed<RadioGroupItem[]>(() => choices(COACH_LEVELS, 'levels'))
const equipment = computed<RadioGroupItem[]>(() => choices(COACH_EQUIPMENT, 'equipment'))
// Pro may train every day of the week, so its program promises more routines than the free plan's three.
const scopes = computed<RadioGroupItem[]>(() => choices(COACH_SCOPES, 'scopes').map(item => (item.value === 'plan' && isPro.value ? { ...item, label: t('coach.form.scopes.planPro') } : item)))
const limitations = computed<CheckboxGroupItem[]>(() => choices(COACH_LIMITATION_OPTIONS, 'limitations'))
const days = Array.from({ length: 7 }, (_, index) => ({ label: String(index + 1), value: index + 1 }))
const minutes = computed<RadioGroupItem[]>(() => COACH_SESSION_MINUTES.map(value => ({ label: formatDuration(value * 60, t), value })))

// "None" stands alone: a ticked category replaces it, and the last unticked category brings it back.
const setLimitations = (values: readonly unknown[]): void => {
  const categories = COACH_LIMITATION_OPTIONS.filter(option => option !== 'none' && values.includes(option))
  form.limitations = categories.length > 0 ? categories : ['none']
}

const submit = (): void => {
  emit('submit', { ...form, limitations: [...form.limitations] })
}

const radioProps = { variant: 'card', indicator: 'hidden', orientation: 'horizontal' } as const
const CELL = 'min-h-11 min-w-11 flex-1 items-center justify-center border-0 px-2 py-2 text-sm ring ring-inset ring-default has-data-[state=checked]:ring-primary/50 has-focus-visible:ring-primary'
const CHOICE = { fieldset: 'gap-2', item: `${CELL} basis-1/4` } as const
const MINUTES = { fieldset: 'gap-2', item: `${CELL} basis-1/6` } as const
const DAYS = { ...CHOICE, fieldset: 'grid grid-cols-4 gap-2' } as const
const CHECK = { item: 'min-h-11 flex-1 items-center justify-center border-0 px-3 py-2 text-sm ring ring-inset ring-default data-[state=checked]:ring-primary/50 focus-visible:ring-primary' } as const
</script>

<template>
  <form
    class="flex flex-col gap-6"
    @submit.prevent="submit"
  >
    <UFormField :label="$t('coach.form.goalLabel')">
      <URadioGroup
        v-model="form.goal"
        :items="goals"
        v-bind="radioProps"
        :ui="CHOICE"
      />
    </UFormField>

    <UFormField :label="$t('coach.form.levelLabel')">
      <URadioGroup
        v-model="form.level"
        :items="levels"
        v-bind="radioProps"
        :ui="CHOICE"
      />
    </UFormField>

    <div class="grid gap-6 sm:grid-cols-2">
      <UFormField :label="$t('coach.form.daysLabel')">
        <URadioGroup
          v-model="form.daysPerWeek"
          :items="days"
          v-bind="radioProps"
          :ui="DAYS"
        />
      </UFormField>

      <UFormField :label="$t('coach.form.minutesLabel')">
        <URadioGroup
          v-model="form.sessionMinutes"
          :items="minutes"
          v-bind="radioProps"
          :ui="MINUTES"
        />
      </UFormField>
    </div>

    <UFormField :label="$t('coach.form.equipmentLabel')">
      <URadioGroup
        v-model="form.equipment"
        :items="equipment"
        v-bind="radioProps"
        :ui="CHOICE"
      />
    </UFormField>

    <UFormField
      :label="$t('coach.form.limitationsLabel')"
      :hint="$t('coach.form.limitationsHint')"
    >
      <UCheckboxGroup
        :model-value="form.limitations"
        :items="limitations"
        variant="card"
        orientation="horizontal"
        :ui="CHECK"
        @update:model-value="setLimitations"
      />
    </UFormField>

    <UFormField :label="$t('coach.form.scopeLabel')">
      <URadioGroup
        v-model="form.scope"
        :items="scopes"
        v-bind="radioProps"
        :ui="CHOICE"
      />
    </UFormField>

    <UButton
      type="submit"
      icon="i-lucide-sparkles"
      :label="$t('coach.create')"
      :disabled="isLimitReached"
      class="sm:self-start"
    />
  </form>
</template>
