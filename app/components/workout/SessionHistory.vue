<script setup lang="ts">
const { locale } = useI18n()
const { data: sessions } = await useFetch('/api/sessions')

const rows = computed(() => (sessions.value ?? []).map((session) => {
  const finishedAt = session.finishedAt === null ? null : new Date(session.finishedAt).getTime()
  return { ...session, durationSeconds: finishedAt === null ? null : Math.max(0, Math.round((finishedAt - new Date(session.startedAt).getTime()) / 1000)) }
}))
</script>

<template>
  <div class="flex flex-col gap-6">
    <AppPageHeader :title="$t('nav.history')" />

    <UEmpty
      v-if="rows.length === 0"
      icon="i-lucide-rotate-ccw-clock"
      :title="$t('history.emptyTitle')"
      :description="$t('history.emptyDescription')"
    />

    <ul
      v-else
      class="flex flex-col gap-4"
    >
      <li
        v-for="session in rows"
        :key="session.id"
      >
        <UCard :ui="{ body: 'flex flex-wrap items-center justify-between gap-x-4 gap-y-1 p-4 sm:p-4' }">
          <div class="flex min-w-0 flex-1 flex-col">
            <span class="truncate font-medium text-highlighted">{{ session.workoutName }}</span>
            <span class="text-sm text-muted">{{ formatDateTime(session.startedAt, locale) }}</span>
          </div>
          <div class="flex items-center gap-4 text-sm text-muted">
            <UBadge
              color="neutral"
              variant="subtle"
              :label="$t('workouts.rounds', session.completedRounds)"
            />
            <span
              v-if="session.durationSeconds !== null"
              class="tabular-nums"
            >{{ formatDuration(session.durationSeconds, $t) }}</span>
          </div>
        </UCard>
      </li>
    </ul>
  </div>
</template>
