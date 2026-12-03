export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@vite-pwa/nuxt',
    '@vueuse/nuxt'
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
    public: { isGoogleAuthEnabled: Boolean(process.env.GOOGLE_CLIENT_ID) && Boolean(process.env.GOOGLE_CLIENT_SECRET) }
  },

  routeRules: {
    '/login': { prerender: true },
    '/register': { prerender: true },
    '/run/**': { ssr: false }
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

  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'Cvičme v rytmu',
      short_name: 'Cvičme',
      description: 'Interval workout timer: build exercise and rest rounds, then let rhythm guide you.',
      lang: 'en',
      theme_color: '#f97316',
      background_color: '#09090b',
      display: 'standalone',
      orientation: 'portrait',
      start_url: '/',
      icons: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
      ]
    }
  }
})
