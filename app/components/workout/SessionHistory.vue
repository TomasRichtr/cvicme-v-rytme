<script setup lang="ts">
import type { AlertProps } from "@nuxt/ui";

const { t, locale } = useI18n();
const { data, pending, error, refresh } = await useFetch("/api/sessions", {
  lazy: true,
});
const isMounted = useMounted();
const isWide = useMediaQuery("(min-width: 1280px)");

type SessionRow = {
  id: string;
  workoutName: string;
  startedAt: string;
  completedRounds: number;
  durationSeconds: number | null;
};
type DayGroup = { key: number; label: string; sessions: SessionRow[] };

const startOfDay = (date: Date): number =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const rows = computed<SessionRow[]>(() =>
  (data.value ?? []).map((session) => {
    const finishedAt =
      session.finishedAt === null
        ? null
        : new Date(session.finishedAt).getTime();
    return {
      ...session,
      durationSeconds:
        finishedAt === null
          ? null
          : Math.max(
              0,
              Math.round(
                (finishedAt - new Date(session.startedAt).getTime()) / 1000,
              ),
            ),
    };
  }),
);

// Days belong to the reader's clock, which the server cannot know: nothing is grouped before mounting.
const groups = computed<DayGroup[]>(() => {
  if (!isMounted.value) return [];
  const today = new Date();
  const yesterday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - 1,
  );
  const labelOf = (date: Date): string => {
    const day = startOfDay(date);
    if (day === startOfDay(today)) return t("history.today");
    if (day === startOfDay(yesterday)) return t("history.yesterday");
    return formatDay(date.toISOString(), locale.value);
  };
  return rows.value.reduce<DayGroup[]>((days, session) => {
    const date = new Date(session.startedAt);
    const key = startOfDay(date);
    const last = days[days.length - 1];
    if (last?.key === key) last.sessions.push(session);
    else days.push({ key, label: labelOf(date), sessions: [session] });
    return days;
  }, []);
});

const isTable = computed(() => isMounted.value && isWide.value);
const retry = computed<NonNullable<AlertProps["actions"]>>(() => [
  {
    label: t("common.retry"),
    icon: "i-lucide-rotate-ccw",
    color: "neutral",
    variant: "outline",
    onClick: () => refresh(),
  },
]);
</script>

<template>
  <div class="flex flex-col gap-6">
    <AppPageHeader :title="$t('nav.history')" />

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-exclamation-point"
      :title="$t('history.loadFailed')"
      :actions="retry"
    />

    <div
      v-else-if="pending || !isMounted"
      class="flex max-w-3xl flex-col gap-3"
      aria-busy="true"
    >
      <USkeleton
        v-for="index in 3"
        :key="index"
        class="h-20 animate-none motion-safe:animate-pulse"
      />
    </div>

    <UEmpty
      v-else-if="rows.length === 0"
      icon="i-lucide-rotate-ccw-clock"
      :title="$t('history.emptyTitle')"
      :description="$t('history.emptyDescription')"
    />

    <!-- Phones and tablet: one bordered list per day. -->
    <div v-else-if="!isTable" class="flex max-w-3xl flex-col gap-6">
      <section
        v-for="group in groups"
        :key="group.key"
        class="flex flex-col gap-2"
      >
        <h2 class="text-sm font-semibold text-highlighted">
          {{ group.label }}
        </h2>
        <ul class="border border-default divide-y divide-default">
          <li
            v-for="session in group.sessions"
            :key="session.id"
            class="flex min-h-12 items-center justify-between gap-4 px-3 py-2"
          >
            <div class="flex min-w-0 flex-col">
              <span class="wrap-anywhere font-medium text-highlighted">
                {{ session.workoutName }}
              </span>
              <span class="text-xs text-muted tabular-nums">
                {{ formatTime(session.startedAt, locale) }}
              </span>
            </div>
            <div class="flex shrink-0 items-center gap-3 text-sm text-muted">
              <UBadge
                color="neutral"
                variant="subtle"
                :label="$t('workouts.rounds', session.completedRounds)"
              />
              <span
                v-if="session.durationSeconds !== null"
                class="tabular-nums"
                >{{ formatDuration(session.durationSeconds, $t) }}</span
              >
            </div>
          </li>
        </ul>
      </section>
    </div>

    <!-- From `xl`: one table with a row group per day. -->
    <table v-else class="w-full max-w-5xl border border-default text-sm">
      <caption class="sr-only">
        {{
          $t("nav.history")
        }}
      </caption>
      <thead>
        <tr class="border-b border-default">
          <th
            scope="col"
            class="px-4 py-2 text-start font-semibold text-highlighted"
          >
            {{ $t("history.workout") }}
          </th>
          <th
            scope="col"
            class="px-4 py-2 text-start font-semibold text-highlighted"
          >
            {{ $t("history.started") }}
          </th>
          <th
            scope="col"
            class="px-4 py-2 text-end font-semibold text-highlighted"
          >
            {{ $t("summary.rounds") }}
          </th>
          <th
            scope="col"
            class="px-4 py-2 text-end font-semibold text-highlighted"
          >
            {{ $t("history.duration") }}
          </th>
        </tr>
      </thead>
      <tbody
        v-for="group in groups"
        :key="group.key"
        class="border-b border-default last:border-b-0"
      >
        <tr>
          <th
            colspan="4"
            scope="rowgroup"
            class="bg-muted px-4 py-2 text-start text-xs font-semibold text-dimmed uppercase"
          >
            {{ group.label }}
          </th>
        </tr>
        <tr
          v-for="session in group.sessions"
          :key="session.id"
          class="border-t border-default"
        >
          <th
            scope="row"
            class="px-4 py-2 text-start font-medium text-highlighted"
          >
            {{ session.workoutName }}
          </th>
          <td class="px-4 py-2 text-muted tabular-nums">
            {{ formatTime(session.startedAt, locale) }}
          </td>
          <td class="px-4 py-2 text-end text-muted tabular-nums">
            {{ session.completedRounds }}
          </td>
          <td class="px-4 py-2 text-end text-muted tabular-nums">
            {{
              session.durationSeconds === null
                ? "—"
                : formatDuration(session.durationSeconds, $t)
            }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
