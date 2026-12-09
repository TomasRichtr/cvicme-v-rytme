<script setup lang="ts">
import type { EmptyProps } from '@nuxt/ui'
import type { CoachPlan } from '#shared/coach/plan'
import { FREE_COACH_PROMPTS_PER_WEEK } from '#shared/coach/schema'
import type { CoachForm } from '#shared/coach/schema'

const { t } = useI18n()
const errorToast = useErrorToast()

useHead({ title: () => t('coach.title') })

// Asked in the browser: the form is usable at once, and the answer changes with every plan.
const { data: status, refresh: refreshStatus } = await useFetch('/api/coach/status', { server: false, lazy: true })

const isNotConfigured = computed(() => status.value?.enabled === false)
const remaining = computed(() => status.value?.remaining ?? null)
const isLimitReached = computed(() => remaining.value === 0)

const plan = shallowRef<CoachPlan | null>(null)
// The answers the shown plan was built from decide how it is left: a program through its tag, a single routine unfiltered.
const scope = shallowRef<CoachForm['scope']>('routine')
const isGenerating = shallowRef(false)

const notConfiguredActions = computed<NonNullable<EmptyProps['actions']>>(() => [{ label: t('workouts.new'), icon: 'i-lucide-plus', color: 'neutral', variant: 'outline', to: '/workouts/new' }])

// Read out to screen readers; everyone else sees the form change into the plan.
const announcement = computed(() => (isGenerating.value ? t('coach.creatingTitle') : plan.value ? t('coach.ready') : ''))

const restart = (): void => {
  plan.value = null
}

const generate = async (form: CoachForm): Promise<void> => {
  if (isGenerating.value) return
  isGenerating.value = true
  try {
    plan.value = await $fetch('/api/coach/plan', { method: 'POST', body: form })
    scope.value = form.scope
  } catch (error) {
    errorToast(t('coach.generateFailed'), error, t('errors.retry'))
    // Another tab may have used the last prompt of the week.
    await refreshStatus()
  } finally {
    isGenerating.value = false
  }
}
</script>

<template>
  <div
    class="mx-auto flex w-full flex-col gap-6"
    :class="plan && plan.routines.length > 1 ? 'max-w-6xl' : 'max-w-3xl'"
  >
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

    <AppPageHeader :title="$t('coach.title')" />

    <p
      role="status"
      class="sr-only"
    >
      {{ announcement }}
    </p>

    <UEmpty
      v-if="isNotConfigured"
      icon="i-lucide-bot"
      :title="$t('coach.notConfiguredTitle')"
      :description="$t('coach.notConfiguredDescription')"
      :actions="notConfiguredActions"
    />

    <template v-else>
      <!-- The form stays mounted behind a plan or a running generation, so its answers are kept. -->
      <div
        v-show="!isGenerating && !plan"
        class="flex flex-col gap-6"
      >
        <p class="max-w-prose text-muted">
          {{ $t('coach.intro') }}
        </p>

        <AppUpgradeNote
          v-if="remaining !== null"
          :note="remaining === 0 ? $t('coach.remainingNone', { count: FREE_COACH_PROMPTS_PER_WEEK }) : $t('coach.remaining', { count: remaining, total: FREE_COACH_PROMPTS_PER_WEEK }, remaining)"
        />

        <CoachForm
          :is-limit-reached="isLimitReached"
          @submit="generate"
        />
      </div>

      <!-- Generation takes 10 to 25 seconds: say so, and show the shape of what is coming. -->
      <div
        v-if="isGenerating"
        class="flex flex-col gap-4"
        aria-busy="true"
      >
        <div class="flex flex-col gap-1">
          <h2 class="text-lg font-semibold text-highlighted">
            {{ $t('coach.creatingTitle') }}
          </h2>
          <p class="text-sm text-muted">
            {{ $t('coach.creatingDescription') }}
          </p>
        </div>
        <!-- The status line above speaks for the wait; the skeleton's own "loading" call would only repeat it. -->
        <USkeleton
          class="h-48 w-full animate-none motion-safe:animate-pulse"
          aria-hidden="true"
        />
      </div>

      <CoachResult
        v-else-if="plan"
        :plan="plan"
        :scope="scope"
        @restart="restart"
      />

      <p class="text-sm text-muted">
        {{ $t('coach.disclaimer') }}
      </p>
    </template>
  </div>
</template>
