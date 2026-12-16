import { expect } from '@playwright/test'
import { expectAccessible } from './support/a11y'
import { test, visit } from './support/fixtures'

test('offers Pro from the account menu before reaching a free limit', async ({ page }) => {
  await visit(page, '/')
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Upgrade to Pro' }).click()
  await expect(page).toHaveURL(/\/upgrade$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Upgrade to Pro' })).toBeVisible()
  await expect(page.getByText('You’re on the free plan.', { exact: false })).toBeVisible()
  await expect(page.getByText('Unlimited saved workouts')).toBeVisible()
  const { checkoutEnabled } = await (await page.request.get('/api/me')).json()
  if (checkoutEnabled) await expect(page.getByRole('button', { name: 'Buy Pro — $2.99' })).toBeVisible()
  else await expect(page.getByText('Coming soon')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Back to workouts' })).toHaveAttribute('href', '/')
  await expectAccessible(page)
})
