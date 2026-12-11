import { expect } from '@playwright/test'
import { expectAccessible } from './support/a11y'
import { expectCentered } from './support/centered'
import { test, visit } from './support/fixtures'

test.use({ storageState: { cookies: [], origins: [] } })

test('keeps preferences above the form on short phones', async ({ page }) => {
  test.skip(test.info().project.name !== 'mobile-light', 'checks a specific phone viewport')
  await page.setViewportSize({ width: 320, height: 568 })
  for (const path of ['/login', '/register']) {
    await visit(page, path)
    const preference = page.getByRole('button', { name: /follow system theme/i })
    const brand = page.getByRole('heading', { name: 'Gradus' }).locator('..')
    const [control, logo] = await Promise.all([preference.boundingBox(), brand.boundingBox()])
    expect(control && logo && control.y + control.height <= logo.y).toBe(true)
  }
})

test('renders the sign-in form', async ({ page }) => {
  await visit(page, '/login')
  await expect(page.getByText('Welcome back', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Email')).toBeVisible()
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
  // The password toggle centres its icon, the theme pickers theirs.
  await expectCentered(page.getByRole('button', { name: /^(Sign in|Show password|.*theme)$/ }))
  await expectAccessible(page)
})
