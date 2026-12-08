<script setup lang="ts">
const props = defineProps<{
  open: boolean
  title: string
  description?: string
  confirmLabel: string
  cancelLabel?: string
}>()

const emit = defineEmits<{
  'confirm': []
  'update:open': [open: boolean]
}>()

const { t } = useI18n()

const isOpen = computed({
  get: (): boolean => props.open,
  set: (open: boolean): void => emit('update:open', open)
})
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :title="title"
    :description="description"
    :close="false"
  >
    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton
          color="neutral"
          variant="outline"
          :label="cancelLabel ?? t('common.cancel')"
          @click="isOpen = false"
        />
        <UButton
          color="error"
          :label="confirmLabel"
          @click="emit('confirm')"
        />
      </div>
    </template>
  </UModal>
</template>
