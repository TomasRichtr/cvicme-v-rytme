// The document head shared by `app.vue` and `error.vue`, which Nuxt renders without `app.vue`.
export const useAppHead = (): void => {
  const { locale, t, baseUrl } = useI18n()
  const colorMode = useColorMode()
  const localeHead = useLocaleHead({ lang: false })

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
    meta: computed(() => [...metas.value, ...(localeHead.value.meta ?? [])]),
    link: computed(() => [
      { rel: 'icon', type: 'image/png', sizes: '192x192', href: '/favicon-round.png' },
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg?v=2' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ...(localeHead.value.link ?? [])
    ])
  })

  // The preview of every shared link; search engines read the description from the page itself.
  useSeoMeta({
    ogSiteName: 'Gradus',
    ogType: 'website',
    ogImage: `${baseUrl.value}/og-image.png`,
    ogImageAlt: () => t('common.ogImageAlt'),
    ogImageWidth: 1200,
    ogImageHeight: 630,
    twitterCard: 'summary_large_image'
  })
}
