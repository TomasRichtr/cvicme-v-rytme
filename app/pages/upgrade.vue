<script setup lang="ts">
const { t } = useI18n()

useHead({ title: () => t('upgrade.title') })

const benefits = computed(() => [
  { icon: 'i-lucide-list-checks', label: t('upgrade.benefits.workouts') },
  { icon: 'i-lucide-dumbbell', label: t('upgrade.benefits.exercises') },
  { icon: 'i-lucide-repeat', label: t('upgrade.benefits.rounds') }
])
</script>

<template>
  <div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
    <AppPageHeader :title="$t('upgrade.title')" />

    <p class="text-sm text-muted">
      {{ $t('upgrade.description') }}
    </p>

    <UCard>
      <ul class="flex flex-col gap-4">
        <li
          v-for="{ icon, label } in benefits"
          :key="icon"
          class="flex items-center gap-3"
        >
          <UIcon
            :name="icon"
            class="size-5 text-primary"
          />
          <span class="font-medium text-highlighted">{{ label }}</span>
        </li>
      </ul>
    </UCard>

    <UCard :ui="{ body: 'flex flex-col gap-3' }">
      <div class="flex items-center gap-3">
        <span class="text-3xl font-bold text-highlighted">{{ $t('upgrade.price') }}</span>
        <UBadge
          color="warning"
          variant="subtle"
          :label="$t('upgrade.comingSoon')"
        />
      </div>
      <p class="text-sm text-muted">
        {{ $t('upgrade.priceNote') }}
      </p>
    </UCard>

    <ULink
      to="/"
      class="inline-flex items-center gap-2 text-sm text-muted hover:text-highlighted"
    >
      <UIcon
        name="i-lucide-arrow-left"
        class="size-4"
      />
      {{ $t('common.back') }}
    </ULink>
  </div>
</template>
