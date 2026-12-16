<script setup lang="ts">
const { t } = useI18n()
const benefits = computed(() => [
  { icon: 'i-lucide-infinity', label: t('coachUpgrade.benefits.unlimited') },
  { icon: 'i-lucide-sliders-horizontal', label: t('coachUpgrade.benefits.personal') },
  { icon: 'i-lucide-calendar-days', label: t('coachUpgrade.benefits.program') }
])
</script>

<template>
  <AppPurchaseCard product="coach">
    <template #header>
      <div class="flex items-center gap-3 font-semibold text-highlighted">
        <UIcon
          name="i-lucide-bot"
          class="size-6 text-primary"
        />
        {{ $t('coachUpgrade.name') }}
      </div>
    </template>

    <ul class="flex flex-col gap-4">
      <li
        v-for="{ label, icon } in benefits"
        :key="icon"
        class="flex items-center gap-4"
      >
        <UIcon
          :name="icon"
          class="size-5 shrink-0 text-primary"
        />
        <span class="font-medium text-highlighted">{{ label }}</span>
      </li>
    </ul>
    <p class="text-sm text-muted">
      {{ $t('coachUpgrade.limits') }}
    </p>
  </AppPurchaseCard>
</template>
