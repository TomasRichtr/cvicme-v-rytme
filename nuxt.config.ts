export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@vite-pwa/nuxt',
    '@vueuse/nuxt',
    '@nuxtjs/i18n'
  ],

  devtools: {
    enabled: true
  },

  app: { pageTransition: { name: 'page', mode: 'out-in' } },

  css: ['~/assets/css/main.css'],

  ui: {
    eslint: {
      rules: {
        'no-unknown-classes': 'error',
        'no-conflicting-classes': 'error',
        'no-palette-colors': 'error'
      }
    }
  },

  runtimeConfig: {
    // The Coach talks to any OpenAI-compatible endpoint: switching provider is configuration only.
    coach: { apiKey: process.env.COACH_API_KEY ?? '', baseUrl: process.env.COACH_BASE_URL ?? 'https://api.openai.com/v1', model: process.env.COACH_MODEL ?? '', reasoningEffort: process.env.COACH_REASONING_EFFORT ?? '' },
    public: { isGoogleAuthEnabled: Boolean(process.env.GOOGLE_CLIENT_ID) && Boolean(process.env.GOOGLE_CLIENT_SECRET), coachEnabled: Boolean(process.env.COACH_API_KEY && process.env.COACH_MODEL) }
  },

  routeRules: {
    '/**': {
      headers: {
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'x-frame-options': 'DENY',
        'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
        'cross-origin-opener-policy': 'same-origin',
        'cross-origin-resource-policy': 'same-origin',
        'x-dns-prefetch-control': 'off'
      }
    },
    // The player shell is the same for every routine, so search engines get nothing to index from it.
    '/run/**': { ssr: false, headers: { 'x-robots-tag': 'noindex' } }
  },

  compatibilityDate: '2026-12-03',

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },

  i18n: {
    // Each language keeps its own URL so search engines can index both; override with NUXT_PUBLIC_I18N_BASE_URL.
    baseUrl: 'https://cvicme-v-rytme.vercel.app',
    locales: [
      { code: 'en', language: 'en-US', file: 'en.json', name: 'English' },
      { code: 'cs', language: 'cs-CZ', file: 'cs.json', name: 'Čeština' }
    ],
    defaultLocale: 'en',
    strategy: 'prefix_except_default',
    detectBrowserLanguage: { useCookie: true, cookieKey: 'i18n_locale', redirectOn: 'no prefix' },
    langDir: 'locales'
  },

  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'Gradus',
      short_name: 'Gradus',
      description: 'Interval workout timer: build exercise and rest rounds, then let rhythm guide you.',
      lang: 'en',
      theme_color: '#116B66',
      background_color: '#FFFFFF',
      display: 'standalone',
      orientation: 'portrait',
      id: '/',
      start_url: '/',
      icons: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
      ]
    }
  }
})
