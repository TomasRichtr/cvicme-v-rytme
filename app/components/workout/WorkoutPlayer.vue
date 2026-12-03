<script setup lang="ts">
import { DEFAULT_EXERCISES } from '#shared/exercises'
import { buildTimeline, COUNTDOWN_SECONDS, exerciseName } from '#shared/workout/timeline'
import type { TimelineStep } from '#shared/workout/timeline'
import type { Workout, WorkoutItem } from '#shared/workout/types'
import type { VoiceCue } from '~/utils/workout-audio'

type Phase = 'ready' | 'running' | 'paused' | 'finished'
type Tone = 'exercise' | 'rest' | 'prepare'
type RunSummary = Readonly<{ durationSeconds: number, completedRounds: number, isSaved: boolean }>
type StepControl = Readonly<{ icon: string, label: string, run: () => void, disabled?: boolean }>

const TICK_INTERVAL_MS = 100
const ADVANCE_DEBOUNCE_MS = 300
const TONE_CLASSES: Record<Tone, string> = { exercise: 'bg-primary/20', rest: 'bg-secondary/20', prepare: 'bg-elevated' }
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
  summary.value = { durationSeconds, completedRounds, isSaved: await saveSession({ completedRounds, finishedAt }) }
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
  <div class="relative isolate flex min-h-svh flex-col bg-default pt-safe px-safe pb-safe">
    <div
      class="absolute inset-x-0 top-0 -z-10 h-80 blur-3xl transition-colors duration-500"
      :class="TONE_CLASSES[tone]"
    />

    <header class="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
      <div class="min-w-0">
        <p class="truncate text-sm text-muted">
          {{ workout.name }}
        </p>
        <p class="font-medium text-highlighted">
          {{ roundLabel }}
        </p>
      </div>
      <UButton
        v-if="phase !== 'finished'"
        color="neutral"
        variant="ghost"
        icon="i-lucide-x"
        :label="$t('player.stop')"
        :disabled="!isActive"
        @click="isStopConfirmOpen = true"
      />
    </header>

    <main class="flex flex-1 flex-col items-center justify-center gap-8 px-4 pb-8">
      <WorkoutSummary
        v-if="summary"
        :workout-name="workout.name"
        :completed-rounds="summary.completedRounds"
        :total-rounds="workout.rounds"
        :duration-seconds="summary.durationSeconds"
        :is-saved="summary.isSaved"
      />

      <template v-else>
        <WorkoutTimer
          :title="title"
          :subtitle="subtitle"
          :remaining-seconds="remainingSeconds"
          :total-seconds="isTimed ? stepSeconds : null"
          :reps-target="isTimed ? undefined : repsTarget"
          :tone="tone"
        />

        <div
          v-if="phase === 'ready'"
          class="flex w-full flex-col items-center gap-2 sm:w-auto"
        >
          <UButton
            size="xl"
            icon="i-lucide-play"
            :label="isResuming ? $t('player.resume') : $t('player.start')"
            class="w-full sm:w-auto sm:min-w-64"
            @click="start"
          />
          <UButton
            v-if="isResuming"
            color="neutral"
            variant="link"
            :label="$t('player.startOver')"
            @click="restart"
          />
        </div>

        <div
          v-else-if="isActive"
          class="flex w-full flex-col gap-2 sm:w-auto"
        >
          <UButton
            v-if="isTimed"
            size="xl"
            color="neutral"
            variant="outline"
            class="w-full sm:w-auto sm:min-w-64"
            :icon="phase === 'paused' ? 'i-lucide-play' : 'i-lucide-pause'"
            :label="phase === 'paused' ? $t('player.resume') : $t('player.pause')"
            @click="togglePause"
          />
          <UButton
            v-else
            size="xl"
            icon="i-lucide-check"
            :label="$t('player.done')"
            class="w-full sm:w-auto sm:min-w-64"
            @click="advance"
          />

          <div class="flex w-full gap-2">
            <UButton
              v-for="{ icon, label, run, disabled } in stepControls"
              :key="icon"
              block
              color="neutral"
              variant="ghost"
              :icon="icon"
              :label="label"
              :disabled="disabled"
              :ui="STEP_CONTROL_UI"
              class="min-w-0 flex-1 sm:min-w-28"
              @click="run"
            />
          </div>
        </div>
      </template>
    </main>

    <UModal
      v-model:open="isStopConfirmOpen"
      :title="$t('player.stopTitle')"
    >
      <template #body>
        <p class="text-muted">
          {{ $t('player.stopBody') }}
        </p>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            :label="$t('player.keepGoing')"
            @click="isStopConfirmOpen = false"
          />
          <UButton
            color="error"
            :label="$t('player.stopConfirm')"
            @click="stop"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
