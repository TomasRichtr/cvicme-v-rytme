import { test as base, type Page } from '@playwright/test'

export const test = base.extend({
  // Nuxt and Vite devtools sit over the bottom of every dev page: keep them out of axe and screenshots.
  context: async ({ context }, use) => {
    await context.addInitScript(() => {
      const devWindow = window as Window & { __NUXT_DEVTOOLS_DISABLE__?: boolean }
      devWindow.__NUXT_DEVTOOLS_DISABLE__ = true
    })
    await context.route(/\/__(?:devtools\/|nuxt_dev__\/)/, route => route.abort())
    await use(context)
  }
})

// Server-rendered markup is clickable before Vue attached its listeners; interacting then silently does nothing.
export const visit = async (page: Page, path: string): Promise<void> => {
  await page.goto(path)
  await page.waitForFunction(() => {
    const nuxt = (window as Window & { useNuxtApp?: () => { isHydrating: boolean } }).useNuxtApp
    return nuxt !== undefined && !nuxt().isHydrating
  })
}
