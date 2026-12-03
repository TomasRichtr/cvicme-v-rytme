<script setup lang="ts">
import { DEFAULT_EXERCISES } from '#shared/exercises'
import { buildTimeline, COUNTDOWN_SECONDS, exerciseName } from '#shared/workout/timeline'
import type { TimelineStep } from '#shared/workout/timeline'
import type { Workout } from '#shared/workout/types'

type Phase = 'ready' | 'running' | 'paused' | 'finished'
type Tone = 'exercise' | 'rest' | 'prepare'
type RunSummary = Readonly<{ durationSeconds: number, completedRounds: number, isSaved: boolean }>

const TICK_INTERVAL_MS = 100
const ADVANCE_DEBOUNCE_MS = 300
const ANNOUNCEMENTS: Partial<Record<TimelineStep['kind'], string>> = { prepare: 'Get ready', exercise: 'Start' }
const TONE_CLASSES: Record<Tone, string> = { exercise: 'bg-primary/20', rest: 'bg-secondary/20', prepare: 'bg-elevated' }

const props = defineProps<{ workout: Workout }>()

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

const titleOf = (candidate?: TimelineStep): string => (candidate?.item ? exerciseName(candidate.item) : '')

const title = computed(() => {
  const kind = step.value?.kind
  if (kind === 'prepare') return 'Get ready'
  if (kind === 'roundBreak') return 'Round break'
  if (kind === 'rest') return 'Rest'
  return titleOf(step.value)
})

const subtitle = computed(() => {
  const kind = step.value?.kind
  const next = steps[stepIndex.value + 1]
  if (kind === 'prepare') return `First up: ${titleOf(steps[1])}`
  if (kind === 'rest' || kind === 'roundBreak') return `Up next: ${titleOf(next)}`
  if (!next) return 'Last exercise'
  const breakLabel = next.kind === 'roundBreak' ? 'round break' : 'rest'
  return `Then ${formatDuration(next.durationSeconds ?? 0)} ${breakLabel}`
})

const repsTarget = computed(() => step.value?.item?.targetReps ?? DEFAULT_EXERCISES.reps)

const roundLabel = computed(() => {
  if (phase.value === 'finished') return 'Finished'
  return `Round ${Math.max(1, step.value?.round ?? 0)} of ${props.workout.rounds}`
})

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
  audio.speak(isComplete ? 'Workout complete' : 'Workout stopped')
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
  if (announcement) audio.speak(announcement)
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

const togglePause = (): void => {
  if (phase.value === 'running' && endsAt.value !== null) {
    pausedRemainingMs.value = Math.max(0, endsAt.value - Date.now())
    clearTimers()
    phase.value = 'paused'
    return
  }
  if (phase.value !== 'paused' || !isTimed.value) return
  endsAt.value = Date.now() + pausedRemainingMs.value
  phase.value = 'running'
  scheduleStep()
}

const requestScreenLock = (): void => {
  if (!isWakeLockSupported.value) return
  void requestWakeLock('screen').catch(() => undefined)
}

const startFrom = (resumedAt: number | null): void => {
  void audio.unlock()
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
  <div class="relative isolate flex min-h-svh flex-col bg-default">
    <div
      class="absolute inset-x-0 top-0 -z-10 h-80 blur-3xl transition-colors duration-500"
      :class="TONE_CLASSES[tone]"
    />

    <header class="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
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
        label="Stop"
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
          class="flex flex-col items-center gap-2"
        >
          <UButton
            size="xl"
            icon="i-lucide-play"
            :label="isResuming ? 'Resume' : 'Start'"
            @click="start"
          />
          <UButton
            v-if="isResuming"
            variant="link"
            label="Start from the beginning"
            @click="restart"
          />
        </div>

        <div
          v-else-if="isActive && isTimed"
          class="flex w-full items-center gap-3 sm:w-auto"
        >
          <UButton
            size="xl"
            color="neutral"
            variant="outline"
            class="flex-1 sm:min-w-64"
            :icon="phase === 'paused' ? 'i-lucide-play' : 'i-lucide-pause'"
            :label="phase === 'paused' ? 'Resume' : 'Pause'"
            @click="togglePause"
          />
          <UButton
            size="xl"
            color="neutral"
            variant="ghost"
            icon="i-lucide-skip-forward"
            label="Skip"
            @click="advance"
          />
        </div>

        <UButton
          v-else-if="isActive"
          size="xl"
          icon="i-lucide-check"
          label="Done"
          class="w-full sm:w-auto sm:min-w-64"
          @click="advance"
        />
      </template>
    </main>

    <UModal
      v-model:open="isStopConfirmOpen"
      title="Stop this workout?"
    >
      <template #body>
        <p class="text-muted">
          Your progress so far will be saved to history.
        </p>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-3">
          <UButton
            color="neutral"
            variant="ghost"
            label="Keep going"
            @click="isStopConfirmOpen = false"
          />
          <UButton
            color="error"
            label="Stop workout"
            @click="stop"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
