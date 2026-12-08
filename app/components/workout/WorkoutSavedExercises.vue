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
  <div class="flex flex-col gap-2">
    <p
      v-if="exercises.length === 0"
      class="border border-default p-4 text-sm text-muted"
    >
      {{ $t('builder.savedEmpty') }}
    </p>

    <template v-else>
      <ul class="border border-default divide-y divide-default">
        <li
          v-for="exercise in exercises"
          :key="exercise.id"
          class="flex min-h-12 items-center gap-3 ps-3 pe-1"
        >
          <UIcon
            name="i-lucide-user"
            class="size-4 shrink-0 text-dimmed"
          />
          <span class="min-w-0 flex-1 truncate">{{ exercise.name }}</span>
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
        </li>
      </ul>

      <p class="text-xs text-muted">
        {{ $t('builder.deleteHint') }}
      </p>
    </template>
  </div>
</template>
