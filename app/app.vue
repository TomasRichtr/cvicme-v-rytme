<script setup lang="ts">
const { locale } = useI18n()
const colorMode = useColorMode()

// Mirrors `--ui-bg` in `main.css`: a meta cannot read a CSS variable.
const THEME_COLORS = { light: '#FFFFFF', dark: '#0B0F13' } as const

// Browsers pick the meta whose `media` matches the system; a manual choice in the app wins over it.
const themeColor = (systemScheme: keyof typeof THEME_COLORS): string => {
  const { preference } = colorMode
  return THEME_COLORS[preference === 'dark' || preference === 'light' ? preference : systemScheme]
}

// A ref, not getters: `useHead` only follows changes made through refs.
const metas = computed(() => [
  { name: 'apple-mobile-web-app-title', content: 'Gradus' },
  { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content' },
  { name: 'theme-color', media: '(prefers-color-scheme: light)', content: themeColor('light') },
  { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: themeColor('dark') }
])

useHead({
  titleTemplate: title => (title ? `${title} · Gradus` : 'Gradus'),
  htmlAttrs: { lang: () => locale.value },
  meta: metas,
  link: [
    { rel: 'icon', type: 'image/png', sizes: '192x192', href: '/favicon-round.png' },
    { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg?v=2' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }
  ]
})
</script>

<template>
  <UApp>
    <NuxtPwaManifest />
    <NuxtLoadingIndicator />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
