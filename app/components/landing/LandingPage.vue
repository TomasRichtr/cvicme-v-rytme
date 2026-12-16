<script setup lang="ts">
const { t, locale, locales, baseUrl } = useI18n()
const route = useRoute()

const FOOTER_LINK = 'inline-flex min-h-11 items-center hover:text-highlighted'

useSeoMeta({
  description: () => t('landing.description'),
  ogTitle: () => t('landing.title'),
  ogDescription: () => t('landing.description')
})

// Structured data for search engines; it describes this page, so the address and language follow the route.
useHead({
  script: computed(() => [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      'name': 'Gradus',
      'url': new URL(route.path, baseUrl.value).href,
      'description': t('landing.description'),
      'applicationCategory': 'HealthApplication',
      'operatingSystem': 'Web',
      'inLanguage': locale.value,
      'isAccessibleForFree': true
    })
  }])
})
</script>

<template>
  <div class="flex flex-col gap-8">
    <LandingHero />
    <LandingSteps />
    <LandingFeatures />
    <LandingPricing />
    <LandingFaq />
    <footer class="flex flex-col gap-2 border-t border-default pt-6 text-sm text-muted">
      <nav :aria-label="t('nav.footer')">
        <ul class="flex flex-wrap gap-x-6">
          <li
            v-for="item in locales"
            :key="item.code"
          >
            <SwitchLocalePathLink
              :locale="item.code"
              :class="FOOTER_LINK"
              :aria-current="item.code === locale ? 'true' : undefined"
            >
              {{ item.name }}
            </SwitchLocalePathLink>
          </li>
          <li>
            <NuxtLinkLocale
              to="login"
              :class="FOOTER_LINK"
            >
              {{ t('auth.login.submit') }}
            </NuxtLinkLocale>
          </li>
          <li>
            <NuxtLinkLocale
              to="register"
              :class="FOOTER_LINK"
            >
              {{ t('auth.register.submit') }}
            </NuxtLinkLocale>
          </li>
          <li>
            <NuxtLinkLocale
              to="refund-policy"
              :class="FOOTER_LINK"
            >
              {{ t('refund.title') }}
            </NuxtLinkLocale>
          </li>
        </ul>
      </nav>
    </footer>
  </div>
</template>
