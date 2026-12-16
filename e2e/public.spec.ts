import { expect } from '@playwright/test'
import { expectAccessible } from './support/a11y'
import { test, visit } from './support/fixtures'
import { expectNoHorizontalOverflow } from './support/phone'

// Signed out and without a language cookie: what a visitor and a search engine get.
test.use({ storageState: { cookies: [], origins: [] } })

const SITE = 'https://cvicme-v-rytme.vercel.app'

test('serves the public pages to search engines', async ({ request }) => {
  test.skip(test.info().project.name !== 'desktop-light', 'project-independent')
  const page = async (path: string): Promise<string> => {
    const response = await request.get(path)
    expect(response.status(), path).toBe(200)
    expect(response.headers()['content-type']).toContain('text/html')
    return response.text()
  }

  const home = await page('/')
  expect(home).toContain(`<link id="i18n-can" rel="canonical" href="${SITE}">`)
  expect(home).toContain(`href="${SITE}/cs" hreflang="cs"`)
  expect(home).toContain('name="description"')
  expect(home).toContain('"@type":"WebApplication"')

  // Everything else leads a signed-out visitor to the sign-in page.
  const guarded = await request.get('/history', { maxRedirects: 0 })
  expect(guarded.status()).toBe(302)
  expect(guarded.headers().location).toContain('/login?redirect=/history')

  const czech = await page('/cs')
  expect(czech).toMatch(/<html\s+lang="cs">/)
  expect(czech).toContain(`rel="canonical" href="${SITE}/cs"`)
  // Opening a Czech page remembers the language: an unprefixed address now leads to its Czech version.
  expect((await request.get('/history', { maxRedirects: 0 })).headers().location).toBe('/cs/history')

  expect(await (await request.get('/robots.txt')).text()).toBe(`User-agent: *\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`)
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).toContain(`<loc>${SITE}/login</loc>`)
  expect(sitemap).toContain(`<loc>${SITE}/cs/refund-policy</loc>`)

  const missing = await request.get('/nonexistent-page')
  expect(missing.status()).toBe(404)
  expect(await missing.text()).toContain('Page not found')

  const player = await request.get('/run/abc123')
  expect(player.headers()['x-robots-tag']).toContain('noindex')
})

test('switches to the other language and remembers the choice', async ({ page }) => {
  await visit(page, '/login')
  await page.getByRole('link', { name: 'Switch to Czech' }).click()
  await expect(page).toHaveURL(/\/cs\/login$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'cs')
  await expect(page.getByRole('link', { name: 'Přepnout do angličtiny' })).toHaveAttribute('href', '/login')
  // The cookie now leads unprefixed addresses to the chosen language.
  await page.goto('/login')
  await expect(page).toHaveURL(/\/cs\/login$/)
})

test('renders the landing page and the not-found page', async ({ page }) => {
  for (const path of ['/', '/cs', '/nonexistent-page']) {
    await visit(page, path)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expectNoHorizontalOverflow(page)
    await expectAccessible(page)
  }
})
