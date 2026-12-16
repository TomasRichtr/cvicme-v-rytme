<script setup lang="ts">
import type { CheckoutProduct } from '#shared/checkout'

defineProps<{
  product?: CheckoutProduct
  note: string
}>()
</script>

<template>
  <p class="text-sm text-muted">
    {{ note }}
    <ULink
      :to="product === 'coach' ? '/upgrade/coach' : '/upgrade'"
      class="font-medium text-primary"
    >{{ $t(product === 'coach' ? 'coachUpgrade.title' : 'upgrade.title') }}</ULink>
  </p>
</template>
