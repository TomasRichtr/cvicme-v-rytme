<script setup lang="ts">
const { locale } = useI18n()

useHead({
  titleTemplate: title => (title ? `${title} · Cvičme v rytmu` : 'Cvičme v rytmu'),
  htmlAttrs: { lang: () => locale.value },
  meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }],
  link: [
    { rel: 'icon', type: 'image/png', href: '/pwa-192x192.png' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }
  ]
})
</script>

<template>
  <UApp>
    <NuxtLoadingIndicator />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
