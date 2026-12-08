<script setup lang="ts">
import type { CustomExercise } from '#shared/workout/types'

defineProps<{
  exercises: CustomExercise[]
  deletingId: string | null
}>()

const emit = defineEmits<{
  delete: [id: string]
}>()

const { t } = useI18n()
</script>

<template>
  <UCard :ui="{ body: 'flex flex-col gap-3' }">
    <h3 class="font-semibold text-highlighted">
      {{ $t('builder.myExercises') }}
    </h3>

    <p
      v-if="exercises.length === 0"
      class="text-sm text-muted"
    >
      {{ $t('builder.savedEmpty') }}
    </p>

    <template v-else>
      <ul class="flex flex-col gap-2">
        <li
          v-for="exercise in exercises"
          :key="exercise.id"
          class="flex items-center justify-between gap-3"
        >
          <span class="flex min-w-0 items-center gap-2">
            <UIcon
              name="i-lucide-user"
              class="size-4 shrink-0 text-dimmed"
            />
            <span class="truncate">{{ exercise.name }}</span>
          </span>
          <span class="flex shrink-0 items-center gap-2">
            <UBadge
              color="neutral"
              variant="subtle"
              :label="exerciseModeLabel(exercise.mode, t)"
            />
            <UTooltip :text="$t('builder.deleteSaved')">
              <UButton
                icon="i-lucide-trash"
                color="neutral"
                variant="ghost"
                size="md"
                :aria-label="$t('builder.deleteSaved')"
                :loading="deletingId === exercise.id"
                @click="emit('delete', exercise.id)"
              />
            </UTooltip>
          </span>
        </li>
      </ul>

      <p class="text-xs text-muted">
        {{ $t('builder.deleteHint') }}
      </p>
    </template>
  </UCard>
</template>
