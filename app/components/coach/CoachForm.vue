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
const days = computed<RadioGroupItem[]>(() => Array.from({ length: 7 }, (_, index) => ({ label: String(index + 1), value: index + 1 })))
const minutes = computed<RadioGroupItem[]>(() => COACH_SESSION_MINUTES.map(value => ({ label: formatDuration(value * 60, t), value })))

// "None" stands alone: a ticked category replaces it, and the last unticked category brings it back.
const setLimitations = (values: readonly unknown[]): void => {
  const categories = COACH_LIMITATION_OPTIONS.filter(option => option !== 'none' && values.includes(option))
  form.limitations = categories.length > 0 ? categories : ['none']
}

const submit = (): void => {
  emit('submit', { ...form, limitations: [...form.limitations] })
}

// The look of the builder's Timed/Reps cells: a 44 px cell with an inset ring and no visible dot. A cell starts at a share
// of its row, so three sit side by side on every phone and a long label wraps inside its cell instead of squeezing its
// neighbours under 44 px. The theme's 14 px side padding would wrap "15 min", hence 8 px.
const CELL = 'min-h-11 min-w-11 flex-1 items-center justify-center border-0 px-2 py-2 text-sm ring ring-inset ring-default has-data-[state=checked]:ring-primary/50 has-focus-visible:ring-primary'
const CHOICE = { fieldset: 'gap-2', item: `${CELL} basis-1/4` } as const
// Five session lengths share one row.
const MINUTES = { fieldset: 'gap-2', item: `${CELL} basis-1/6` } as const
// Seven days stay four to a row.
const DAYS = { ...CHOICE, fieldset: 'grid grid-cols-4 gap-2' } as const
// A checkbox keeps its square, so the cell only needs the height; the ring shows what is ticked.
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
        variant="card"
        indicator="hidden"
        orientation="horizontal"
        :ui="CHOICE"
      />
    </UFormField>

    <UFormField :label="$t('coach.form.levelLabel')">
      <URadioGroup
        v-model="form.level"
        :items="levels"
        variant="card"
        indicator="hidden"
        orientation="horizontal"
        :ui="CHOICE"
      />
    </UFormField>

    <div class="grid gap-6 sm:grid-cols-2">
      <UFormField :label="$t('coach.form.daysLabel')">
        <URadioGroup
          v-model="form.daysPerWeek"
          :items="days"
          variant="card"
          indicator="hidden"
          orientation="horizontal"
          :ui="DAYS"
        />
      </UFormField>

      <UFormField :label="$t('coach.form.minutesLabel')">
        <URadioGroup
          v-model="form.sessionMinutes"
          :items="minutes"
          variant="card"
          indicator="hidden"
          orientation="horizontal"
          :ui="MINUTES"
        />
      </UFormField>
    </div>

    <UFormField :label="$t('coach.form.equipmentLabel')">
      <URadioGroup
        v-model="form.equipment"
        :items="equipment"
        variant="card"
        indicator="hidden"
        orientation="horizontal"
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
        variant="card"
        indicator="hidden"
        orientation="horizontal"
        :ui="CHOICE"
      />
    </UFormField>

    <!-- Stretched across a phone; its own width from `sm`, still the one solid button of the screen. -->
    <UButton
      type="submit"
      icon="i-lucide-sparkles"
      :label="$t('coach.create')"
      :disabled="isLimitReached"
      class="sm:self-start"
    />
  </form>
</template>
