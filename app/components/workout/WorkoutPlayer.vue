<script setup lang="ts">
import type { ButtonProps } from '@nuxt/ui'
import { DEFAULT_EXERCISES } from '#shared/exercises'
import { buildTimeline, COUNTDOWN_SECONDS, exerciseName } from '#shared/workout/timeline'
import type { TimelineStep } from '#shared/workout/timeline'
import type { Workout, WorkoutItem } from '#shared/workout/types'
import type { VoiceCue } from '~/utils/workout-audio'

type Phase = 'ready' | 'running' | 'paused' | 'finished'
type Tone = 'exercise' | 'rest' | 'prepare'
type RunSummary = Readonly<{ durationSeconds: number, completedRounds: number, finishedAt: Date, isSaved: boolean }>
type MainControl = Pick<StepControl, 'icon' | 'label' | 'run'> & Pick<ButtonProps, 'color' | 'variant'>
type StepControl = Readonly<{ icon: string, label: string, run: () => void, disabled?: boolean }>

const TICK_INTERVAL_MS = 100
const ADVANCE_DEBOUNCE_MS = 300
const TONE_CLASSES: Record<Tone, string> = { exercise: 'from-phase-work', rest: 'from-phase-rest', prepare: 'from-phase-prepare' }
const ANNOUNCEMENTS: Partial<Record<TimelineStep['kind'], VoiceCue>> = { prepare: 'prepare', exercise: 'start' }
// Tighter than default so three Czech labels fit one phone row.
const STEP_CONTROL_UI = { base: 'gap-1.5 px-2', leadingIcon: 'size-4' }

const props = defineProps<{ workout: Workout }>()

const { t, locale } = useI18n()
const steps = buildTimeline(props.workout)
const stored = readSavedRun()
const resumeFrom = stored?.workoutId === props.workout.id && stored.stepIndex < steps.length ? stored : null
const audio = createWorkoutAudio()
const { isSupported: isWakeLockSupported, request: requestWakeLock, release: releaseWakeLock } = useWakeLock()

const phase = shallowRef<Phase>('ready')
const stepIndex = shallowRef(resumeFrom?.stepIndex ?? 0)
const startedAt = shallowRef(resumeFrom?.startedAt ?? Date.now())
const now = shallowRef(Date.now())
const endsAt = shallowRef<number | null>(null)
const pausedRemainingMs = shallowRef(0)
const isStopConfirmOpen = shallowRef(false)
const summary = shallowRef<RunSummary | null>(null)
let timers: ReturnType<typeof setTimeout>[] = []
let lastAdvanceAt = 0
let lastJumpAt = 0

const step = computed(() => steps[stepIndex.value])
const stepSeconds = computed(() => step.value?.durationSeconds ?? 0)
const isTimed = computed(() => stepSeconds.value > 0)
const isActive = computed(() => phase.value === 'running' || phase.value === 'paused')
const isResuming = resumeFrom !== null

const remainingMs = computed(() => {
  if (phase.value === 'running' && endsAt.value !== null) return Math.max(0, endsAt.value - now.value)
  if (phase.value === 'paused') return pausedRemainingMs.value
  return stepSeconds.value * 1000
})
const remainingSeconds = computed(() => Math.ceil(remainingMs.value / 1000))

const isReducedMotion = usePreferredReducedMotion()

// Reduced motion steps once a second instead of following every tick.
const clockMs = computed(() => (isReducedMotion.value === 'reduce' ? remainingSeconds.value * 1000 : remainingMs.value))

const tone = computed<Tone>(() => {
  if (step.value?.kind === 'exercise') return 'exercise'
  if (step.value?.kind === 'prepare') return 'prepare'
  return 'rest'
})

const exerciseLabel = (item: WorkoutItem): string => exerciseName(item, key => t(`exercises.${key}.name`))
const titleOf = (candidate?: TimelineStep): string => (candidate?.item ? exerciseLabel(candidate.item) : '')

const title = computed(() => {
  const kind = step.value?.kind
  if (kind === 'prepare') return t('player.cues.prepare')
  if (kind === 'roundBreak') return t('player.roundBreak')
  if (kind === 'rest') return t('player.rest')
  return titleOf(step.value)
})

const subtitle = computed(() => {
  const kind = step.value?.kind
  const next = steps[stepIndex.value + 1]
  if (kind === 'prepare') return t('player.firstUp', { name: titleOf(steps[1]) })
  if (kind === 'rest' || kind === 'roundBreak') return t('player.upNext', { name: titleOf(next) })
  if (!next) return t('player.lastExercise')
  const duration = formatDuration(next.durationSeconds ?? 0, t)
  return next.kind === 'roundBreak' ? t('player.thenRoundBreak', { duration }) : t('player.thenRest', { duration })
})

const repsTarget = computed(() => step.value?.item?.targetReps ?? DEFAULT_EXERCISES.reps)

// Rep steps say their unit next to what comes next; the ring holds numerals only.
const upNext = computed(() => [isTimed.value ? null : t('player.repsUnit', repsTarget.value), subtitle.value].filter(Boolean).join(' · '))

const roundLabel = computed(() => (phase.value === 'finished' ? t('player.finished') : t('player.round', { current: Math.max(1, step.value?.round ?? 0), total: props.workout.rounds })))

const clearTimers = (): void => {
  timers.forEach(timer => clearTimeout(timer))
  timers = []
}

const roundsCompletedThrough = (): number => {
  if (step.value?.kind === 'roundBreak') return step.value.round
  return Math.max(0, (step.value?.round ?? 1) - 1)
}

const saveSession = async ({ completedRounds, finishedAt }: { completedRounds: number, finishedAt: Date }): Promise<boolean> => {
  const session = { workoutId: props.workout.id, workoutName: props.workout.name, startedAt: new Date(startedAt.value).toISOString(), finishedAt: finishedAt.toISOString(), completedRounds }
  try {
    await $fetch('/api/sessions', { method: 'POST', body: session })
    return true
  } catch {
    return false
  }
}

const finish = async (isComplete: boolean): Promise<void> => {
  const finishedAt = new Date()
  const completedRounds = isComplete ? props.workout.rounds : roundsCompletedThrough()
  phase.value = 'finished'
  clearTimers()
  clearSavedRun()
  audio.workoutDone()
  audio.speak(isComplete ? 'complete' : 'stopped', locale.value)
  void releaseWakeLock()
  const durationSeconds = Math.max(0, Math.round((finishedAt.getTime() - startedAt.value) / 1000))
  summary.value = { durationSeconds, completedRounds, finishedAt, isSaved: await saveSession({ completedRounds, finishedAt }) }
}

// The summary keeps what was not saved, so the user can try again from there.
const retrySave = async (): Promise<void> => {
  const current = summary.value
  if (!current || current.isSaved) return
  summary.value = { ...current, isSaved: await saveSession({ completedRounds: current.completedRounds, finishedAt: current.finishedAt }) }
}

const onElapsed = (): void => {
  now.value = Date.now()
  if (phase.value === 'running' && endsAt.value !== null && now.value >= endsAt.value) advance()
}

const scheduleStep = (): void => {
  const end = endsAt.value
  if (end === null) return
  now.value = Date.now()
  for (let second = Math.min(COUNTDOWN_SECONDS, Math.ceil((end - now.value) / 1000)); second >= 1; second -= 1) {
    const delay = end - second * 1000 - Date.now()
    if (delay > 0) timers.push(setTimeout(audio.tick, delay))
  }
  timers.push(setTimeout(onElapsed, Math.max(0, end - Date.now())))
}

const beginStep = (): void => {
  clearTimers()
  const started = Date.now()
  endsAt.value = isTimed.value ? started + stepSeconds.value * 1000 : null
  phase.value = 'running'
  const announcement = step.value ? ANNOUNCEMENTS[step.value.kind] : undefined
  if (announcement) audio.speak(announcement, locale.value)
  scheduleStep()
  writeSavedRun({ workoutId: props.workout.id, stepIndex: stepIndex.value, startedAt: startedAt.value })
}

const advance = (): void => {
  const at = Date.now()
  if (!isActive.value || at - lastAdvanceAt < ADVANCE_DEBOUNCE_MS) return
  lastAdvanceAt = at
  clearTimers()
  if (step.value?.kind === 'exercise') audio.exerciseEnd()
  if (stepIndex.value >= steps.length - 1) {
    void finish(true)
    return
  }
  stepIndex.value += 1
  beginStep()
}

const pause = (): void => {
  if (phase.value !== 'running' || endsAt.value === null) return
  pausedRemainingMs.value = Math.max(0, endsAt.value - Date.now())
  clearTimers()
  phase.value = 'paused'
}

const togglePause = (): void => {
  if (phase.value === 'running') return pause()
  if (phase.value !== 'paused' || !isTimed.value) return
  endsAt.value = Date.now() + pausedRemainingMs.value
  phase.value = 'running'
  scheduleStep()
}

// Separate guard from advance(): a jump right after an automatic step change must not be swallowed.
const jumpTo = (index: number): void => {
  const at = Date.now()
  if (!isActive.value || at - lastJumpAt < ADVANCE_DEBOUNCE_MS) return
  lastJumpAt = at
  const wasPaused = phase.value === 'paused'
  stepIndex.value = index
  beginStep()
  if (wasPaused) pause()
}

// Sampled after `beginStep` or a resume refreshed `now`: the step length the playhead has left to sweep.
const sweepMs = shallowRef(0)
watch([stepIndex, phase, isReducedMotion], () => {
  const isSweeping = phase.value === 'running' && isTimed.value && isReducedMotion.value !== 'reduce'
  sweepMs.value = isSweeping ? Math.max(0, (endsAt.value ?? 0) - now.value) : 0
})

// One element from Start to Done, so a keyboard or a screen reader never loses the main control's focus.
const mainControl = computed<MainControl>(() => {
  if (phase.value === 'ready') return { icon: 'i-lucide-play', label: isResuming ? t('player.resume') : t('player.start'), run: start, color: 'primary', variant: 'solid' }
  if (!isTimed.value) return { icon: 'i-lucide-check', label: t('player.done'), run: advance, color: 'primary', variant: 'solid' }
  const paused = phase.value === 'paused'
  return { icon: paused ? 'i-lucide-play' : 'i-lucide-pause', label: paused ? t('player.resume') : t('player.pause'), run: togglePause, color: 'neutral', variant: 'outline' }
})

const stepControls = computed<StepControl[]>(() => [
  { icon: 'i-lucide-skip-back', label: t('player.previous'), run: () => jumpTo(Math.max(0, stepIndex.value - 1)), disabled: stepIndex.value === 0 },
  { icon: 'i-lucide-rotate-ccw', label: t('player.restartStep'), run: () => jumpTo(stepIndex.value) },
  { icon: 'i-lucide-skip-forward', label: t('player.skip'), run: advance }
])

const requestScreenLock = (): void => {
  if (!isWakeLockSupported.value) return
  void requestWakeLock('screen').catch(() => undefined)
}

const startFrom = (resumedAt: number | null): void => {
  void audio.unlock(locale.value)
  requestScreenLock()
  startedAt.value = resumedAt ?? Date.now()
  beginStep()
}

const start = (): void => startFrom(resumeFrom?.startedAt ?? null)

const restart = (): void => {
  stepIndex.value = 0
  startFrom(null)
}

const stop = (): void => {
  isStopConfirmOpen.value = false
  void finish(false)
}

const onVisibilityChange = (): void => {
  if (document.visibilityState !== 'visible') return
  onElapsed()
  if (phase.value === 'running') requestScreenLock()
}

useIntervalFn(onElapsed, TICK_INTERVAL_MS)
useEventListener(document, 'visibilitychange', onVisibilityChange)
onBeforeUnmount(() => {
  clearTimers()
  void releaseWakeLock()
  audio.dispose()
})
</script>

<template>
  <div class="relative isolate flex h-dvh flex-col overflow-hidden overscroll-none bg-default pt-safe px-safe">
    <!-- A gradient tinted by the phase; only its opacity ever changes. -->
    <div
      aria-hidden="true"
      class="absolute inset-x-0 top-0 -z-10 h-80 bg-linear-to-b to-transparent transition-opacity duration-300 ease-linear motion-reduce:transition-none"
      :class="[TONE_CLASSES[tone], phase === 'paused' ? 'opacity-5' : 'opacity-15']"
    />

    <header class="flex h-16 shrink-0 items-center justify-between gap-4 px-4 sm:px-6">
      <p class="truncate text-sm text-muted">
        {{ workout.name }}
      </p>
      <UButton
        v-if="phase === 'ready'"
        to="/"
        color="neutral"
        variant="ghost"
        icon="i-lucide-arrow-left"
        :label="$t('common.back')"
        class="shrink-0 min-h-11"
      />
      <UButton
        v-else-if="isActive"
        color="neutral"
        variant="ghost"
        icon="i-lucide-x"
        :label="$t('player.stop')"
        class="shrink-0 min-h-11"
        @click="isStopConfirmOpen = true"
      />
    </header>

    <main
      class="flex min-h-0 flex-1 flex-col items-center px-4"
      :class="summary ? 'overflow-y-auto' : 'landscape:flex-row landscape:justify-center landscape:gap-12'"
    >
      <WorkoutSummary
        v-if="summary"
        class="my-auto w-full max-w-sm shrink-0 pb-safe"
        :workout-name="workout.name"
        :completed-rounds="summary.completedRounds"
        :total-rounds="workout.rounds"
        :duration-seconds="summary.durationSeconds"
        :is-saved="summary.isSaved"
        @retry="retrySave"
      />

      <template v-else>
        <WorkoutTimer
          class="my-auto landscape:my-0"
          :title="title"
          :remaining-ms="clockMs"
          :total-seconds="isTimed ? stepSeconds : null"
          :reps-target="isTimed ? undefined : repsTarget"
          :tone="tone"
        >
          <WorkoutTimeline
            :steps="steps"
            :step-index="stepIndex"
            :remaining-ms="clockMs"
            :sweep-ms="sweepMs"
            :round-label="roundLabel"
            :up-next="upNext"
          />
        </WorkoutTimer>

        <div class="mt-auto w-full max-w-sm pb-safe landscape:my-auto landscape:w-auto landscape:min-w-64 landscape:max-w-none landscape:shrink-0 landscape:pb-0">
          <div class="flex flex-col gap-2 pb-6 landscape:pb-0">
            <UButton
              size="xl"
              block
              class="min-h-12"
              :icon="mainControl.icon"
              :label="mainControl.label"
              :color="mainControl.color"
              :variant="mainControl.variant"
              @click="mainControl.run"
            />
            <UButton
              v-if="phase === 'ready' && isResuming"
              color="neutral"
              variant="link"
              :label="$t('player.startOver')"
              class="min-h-11"
              @click="restart"
            />

            <div
              v-if="isActive"
              class="flex w-full gap-2"
            >
              <UButton
                v-for="{ icon, label, run, disabled } in stepControls"
                :key="icon"
                color="neutral"
                variant="ghost"
                :icon="icon"
                :label="label"
                :disabled="disabled"
                :ui="STEP_CONTROL_UI"
                class="min-h-11 min-w-0 flex-1 justify-center landscape:flex-none"
                @click="run"
              />
            </div>
          </div>
        </div>
      </template>
    </main>

    <AppConfirmDialog
      v-model:open="isStopConfirmOpen"
      :title="$t('player.stopTitle')"
      :description="$t('player.stopBody')"
      :confirm-label="$t('player.stopConfirm')"
      :cancel-label="$t('player.keepGoing')"
      @confirm="stop"
    />
  </div>
</template>
