<script setup lang="ts">
const { data: sessions } = await useFetch('/api/sessions')

const rows = computed(() => (sessions.value ?? []).map((session) => {
  const finishedAt = session.finishedAt === null ? null : new Date(session.finishedAt).getTime()
  return { ...session, durationSeconds: finishedAt === null ? null : Math.max(0, Math.round((finishedAt - new Date(session.startedAt).getTime()) / 1000)) }
}))
</script>

<template>
  <div class="flex flex-col gap-6">
    <h1 class="text-2xl font-bold text-highlighted sm:text-3xl">
      History
    </h1>

    <UEmpty
      v-if="rows.length === 0"
      icon="i-lucide-rotate-ccw-clock"
      title="No sessions yet"
      description="Your finished and stopped workouts will show up here."
    />

    <ul
      v-else
      class="flex flex-col gap-3"
    >
      <li
        v-for="session in rows"
        :key="session.id"
        class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg bg-elevated px-4 py-3"
      >
        <div class="flex min-w-0 flex-1 flex-col">
          <span class="truncate font-medium text-highlighted">{{ session.workoutName }}</span>
          <span class="text-sm text-muted">{{ formatDateTime(session.startedAt) }}</span>
        </div>
        <div class="flex items-center gap-4 text-sm text-muted">
          <UBadge
            color="neutral"
            variant="subtle"
            :label="pluralize(session.completedRounds, 'round')"
          />
          <span
            v-if="session.durationSeconds !== null"
            class="tabular-nums"
          >{{ formatDuration(session.durationSeconds) }}</span>
        </div>
      </li>
    </ul>
  </div>
</template>
