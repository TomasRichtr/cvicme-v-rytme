<script setup lang="ts">
import type { CheckoutProduct } from '#shared/checkout'

const props = defineProps<{
  product: CheckoutProduct
}>()

const { t } = useI18n()
const errorToast = useErrorToast()
const route = useRoute()
const { data, refresh } = await useCurrentAccount()

const isCoach = props.product === 'coach'
const owned = computed(() => isCoach ? data.value?.hasCoach : data.value?.isPro)
const enabled = computed(() => isCoach ? data.value?.coachCheckoutEnabled : data.value?.checkoutEnabled)
const price = computed(() => t(isCoach ? 'coachUpgrade.price' : 'upgrade.price'))
const activeLabel = computed(() => {
  if (isCoach) return t(isCheckoutReturn.value ? 'coachUpgrade.thanks' : 'coachUpgrade.active')
  return t(isCheckoutReturn.value ? 'upgrade.thanks' : 'upgrade.alreadyPro')
})

// Paddle may return the buyer before the webhook has granted access.
const isCheckoutReturn = computed(() => route.query.checkout === 'success')
const isAwaitingPayment = computed(() => isCheckoutReturn.value && !owned.value)
const showOffer = computed(() => !owned.value && !isCheckoutReturn.value)

const title = computed(() => {
  if (isCoach && isAwaitingPayment.value) return t('coachUpgrade.name')
  if (isCoach) return t(owned.value ? 'coachUpgrade.ownedTitle' : 'coachUpgrade.title')
  if (owned.value) return t('upgrade.proTitle')
  return isAwaitingPayment.value ? 'Gradus Pro' : t('upgrade.title')
})
useHead({ title })

const isStarting = shallowRef(false)
const isChecking = shallowRef(false)

const buy = async (): Promise<void> => {
  if (isStarting.value) return
  isStarting.value = true
  try {
    const checkout = await $fetch('/api/checkout', { method: 'POST', body: { product: props.product } })
    await openPaddleCheckout(checkout, { email: data.value?.user?.email, successUrl: `${window.location.origin}${route.path}?checkout=success` })
  } catch (error) {
    errorToast(t('upgrade.checkoutFailed'), error, t('errors.retry'))
  } finally {
    isStarting.value = false
  }
}

const checkAgain = async (): Promise<void> => {
  isChecking.value = true
  try {
    await refresh()
  } finally {
    isChecking.value = false
  }
}

// Give the webhook a minute to arrive, keeping manual refresh available afterwards.
let attempts = 0
const { pause, resume } = useIntervalFn(async () => {
  if (isChecking.value) return
  await checkAgain()
  if (!isAwaitingPayment.value || ++attempts >= 20) pause()
}, 3000, { immediate: false })

onMounted(() => {
  if (isAwaitingPayment.value) resume()
})
</script>

<template>
  <div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
    <AppPageHeader :title="title" />

    <p
      v-if="showOffer"
      class="max-w-prose text-muted"
    >
      {{ $t(isCoach ? 'coachUpgrade.description' : 'upgrade.description') }}
    </p>

    <UCard :ui="{ header: 'py-4', body: 'flex flex-col gap-6', footer: 'py-2 sm:py-2' }">
      <template #header>
        <slot name="header" />
      </template>

      <UAlert
        v-if="owned"
        role="status"
        color="success"
        variant="subtle"
        icon="i-lucide-circle-check"
        :title="activeLabel"
      />
      <UAlert
        v-else-if="isAwaitingPayment"
        role="status"
        color="info"
        variant="subtle"
        icon="i-lucide-loader-circle"
        :title="$t('upgrade.processing')"
        :actions="[{ label: $t('upgrade.checkAgain'), icon: 'i-lucide-rotate-ccw', color: 'neutral', variant: 'outline', loading: isChecking, onClick: checkAgain }]"
      />
      <div
        v-else
        class="flex flex-col gap-1"
      >
        <div class="flex flex-wrap items-center gap-3">
          <span class="text-3xl font-semibold text-highlighted tabular-nums">{{ price }}</span>
          <UBadge
            v-if="!enabled"
            color="neutral"
            variant="subtle"
            :label="$t('upgrade.comingSoon')"
          />
        </div>
        <p class="text-sm text-muted">
          {{ $t(isCoach ? 'coachUpgrade.priceNote' : 'upgrade.priceNote') }}
        </p>
      </div>

      <slot />

      <UButton
        v-if="showOffer && enabled"
        block
        :label="$t(isCoach ? 'coachUpgrade.buy' : 'upgrade.buy', { price })"
        :loading="isStarting"
        @click="buy"
      />
      <UButton
        v-if="isCoach && owned"
        block
        to="/coach"
        :label="$t('coachUpgrade.open')"
      />

      <template #footer>
        <div class="flex flex-wrap items-center justify-between gap-x-4 text-sm">
          <ULink
            to="/refund-policy"
            class="inline-flex min-h-11 items-center gap-2 text-muted hover:text-highlighted"
          >
            <UIcon
              name="i-lucide-shield-check"
              class="size-4 shrink-0"
            />
            {{ $t(owned ? 'refund.title' : 'refund.guarantee') }}
          </ULink>
          <ULink
            v-if="owned"
            to="https://paddle.net/"
            target="_blank"
            class="inline-flex min-h-11 items-center gap-2 text-primary hover:underline"
          >
            {{ $t('refund.request') }}
            <UIcon
              name="i-lucide-external-link"
              class="size-4"
            />
          </ULink>
        </div>
      </template>
    </UCard>

    <AppBackLink />
  </div>
</template>
