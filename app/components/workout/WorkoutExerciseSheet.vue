<script setup lang="ts">
import type { ExerciseOption } from '~/utils/workout-builder'

const props = defineProps<{
  open: boolean
  title: string
  placeholder: string
  items: ExerciseOption[][]
  selected?: string
}>()

const emit = defineEmits<{
  'update:open': [open: boolean]
  'select': [value: unknown]
}>()

const { t } = useI18n()
const labelPrefix = useId()
const isReducedMotion = usePreferredReducedMotion()
// Stands in for a field's input, so the form label and its error point at the trigger.
const { id: inputId, ariaAttrs } = useFormField()

const isHeading = (item: ExerciseOption): boolean => item.type === 'label'

const query = shallowRef('')
watch(() => props.open, (open) => {
  if (open) query.value = ''
})

const groups = computed(() => {
  const term = query.value.trim().toLowerCase()
  return props.items.flatMap((items) => {
    const options = items.filter(item => !isHeading(item) && (item.label ?? '').toLowerCase().includes(term))
    return options.length > 0 ? [{ label: items.find(isHeading)?.label, options }] : []
  })
})

const selectedItem = computed(() => props.items.flat().find(item => !isHeading(item) && item.value === props.selected))

const pick = (item: ExerciseOption): void => {
  emit('select', item.value)
  emit('update:open', false)
}
</script>

<template>
  <USlideover
    :open="open"
    side="bottom"
    :title="title"
    :transition="isReducedMotion !== 'reduce'"
    :ui="{ content: 'h-dvh border-t border-default', body: 'px-0 pt-0 pb-safe' }"
    @update:open="emit('update:open', $event)"
  >
    <UButton
      :id="inputId"
      v-bind="ariaAttrs"
      color="neutral"
      variant="outline"
      class="w-full justify-between"
    >
      <UIcon
        v-if="selectedItem?.icon"
        :name="selectedItem.icon"
        class="size-5 shrink-0 text-dimmed"
      />
      <span
        class="truncate"
        :class="{ 'text-dimmed': selectedItem === undefined }"
      >{{ selectedItem?.label ?? placeholder }}</span>
      <UIcon
        name="i-lucide-chevron-up"
        class="size-5 shrink-0 text-dimmed"
      />
    </UButton>

    <template #body>
      <!-- Never focused on open: the keyboard stays closed until the user asks for it. -->
      <div class="sticky top-0 z-10 border-b border-default bg-default p-3">
        <UInput
          v-model="query"
          icon="i-lucide-search"
          :placeholder="t('builder.searchExercise')"
          autocomplete="off"
          class="w-full"
        />
      </div>

      <p
        v-if="groups.length === 0"
        class="px-4 py-8 text-center text-sm text-muted"
      >
        {{ $t('builder.noExerciseFound') }}
      </p>

      <section
        v-for="(group, groupIndex) in groups"
        :key="groupIndex"
        role="group"
        :aria-labelledby="`${labelPrefix}-${groupIndex}`"
        class="pb-2"
      >
        <p
          :id="`${labelPrefix}-${groupIndex}`"
          class="px-4 pt-3 pb-1 text-xs font-semibold text-dimmed uppercase"
        >
          {{ group.label }}
        </p>
        <ul>
          <li
            v-for="item in group.options"
            :key="item.value"
          >
            <UButton
              color="neutral"
              variant="ghost"
              block
              class="justify-start px-4 py-2 text-start"
              :aria-current="item.value === selected ? 'true' : undefined"
              @click="pick(item)"
            >
              <UIcon
                v-if="item.icon"
                :name="item.icon"
                class="size-5 shrink-0 text-dimmed"
              />
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="wrap-anywhere whitespace-normal">{{ item.label }}</span>
                <span
                  v-if="item.description"
                  class="text-xs text-muted"
                >{{ item.description }}</span>
              </span>
              <UIcon
                v-if="item.value === selected"
                name="i-lucide-check"
                class="size-5 shrink-0 text-primary"
              />
            </UButton>
          </li>
        </ul>
      </section>
    </template>
  </USlideover>
</template>
