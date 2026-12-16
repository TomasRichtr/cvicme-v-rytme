<script setup lang="ts">
import { FREE_MAX_ITEMS, FREE_MAX_ROUNDS, FREE_MAX_WORKOUTS } from '#shared/workout/schema'

const { t } = useI18n()
const { coachEnabled } = useRuntimeConfig().public
const { data } = useCurrentAccount()

// The purchase buttons live behind the same flags, so a plan is announced only once it can be bought.
const plans = computed(() => [
  {
    name: t('landing.pricing.free'),
    price: '$0',
    note: t('landing.pricing.freeNote'),
    benefits: [t('limits.workouts', FREE_MAX_WORKOUTS), t('limits.items', FREE_MAX_ITEMS), t('limits.rounds', FREE_MAX_ROUNDS)],
    available: true
  },
  {
    name: t('landing.pricing.pro'),
    price: t('upgrade.price'),
    note: t('upgrade.priceNote'),
    benefits: [t('upgrade.benefits.workouts'), t('upgrade.benefits.exercises'), t('upgrade.benefits.rounds')],
    available: Boolean(data.value?.checkoutEnabled)
  },
  ...(coachEnabled
    ? [{
        name: t('coachUpgrade.name'),
        price: t('coachUpgrade.price'),
        note: t('coachUpgrade.priceNote'),
        benefits: [t('coachUpgrade.benefits.unlimited'), t('coachUpgrade.benefits.personal'), t('coachUpgrade.benefits.program')],
        available: Boolean(data.value?.coachCheckoutEnabled)
      }]
    : [])
])
</script>

<template>
  <section class="flex flex-col gap-6 border-t border-default pt-8">
    <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
      {{ t('landing.pricing.title') }}
    </h2>
    <ul class="grid gap-4 md:grid-cols-3">
      <li
        v-for="plan in plans"
        :key="plan.name"
        class="flex"
      >
        <UCard :ui="{ body: 'flex flex-1 flex-col gap-4' }">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-lg font-semibold text-highlighted">
              {{ plan.name }}
            </h3>
            <UBadge
              v-if="!plan.available"
              color="neutral"
              variant="subtle"
              :label="$t('upgrade.comingSoon')"
            />
          </div>
          <p class="text-3xl font-semibold text-highlighted tabular-nums">
            {{ plan.price }}
          </p>
          <ul class="flex flex-col gap-2 text-sm text-default">
            <li
              v-for="benefit in plan.benefits"
              :key="benefit"
              class="flex items-start gap-2"
            >
              <UIcon
                name="i-lucide-check"
                class="mt-0.5 size-4 shrink-0 text-primary"
              />
              <span>{{ benefit }}</span>
            </li>
          </ul>
          <p class="mt-auto text-sm text-muted">
            {{ plan.note }}
          </p>
        </UCard>
      </li>
    </ul>
    <div class="flex flex-col items-start gap-4">
      <div class="flex flex-col gap-1 text-sm text-muted">
        <p>{{ t('landing.pricing.note') }}</p>
        <p>{{ t('refund.guarantee') }}</p>
      </div>
      <UButton
        to="/register"
        color="primary"
        variant="outline"
        :label="t('auth.register.submit')"
      />
    </div>
  </section>
</template>
