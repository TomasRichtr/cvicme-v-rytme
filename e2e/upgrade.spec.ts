import { expect } from '@playwright/test'
import { expectAccessible } from './support/a11y'
import { test, visit } from './support/fixtures'

test('describes Pro', async ({ page }) => {
  await visit(page, '/upgrade')
  await expect(page.getByRole('heading', { level: 1, name: 'Upgrade to Pro' })).toBeVisible()
  await expect(page.getByText('Unlimited saved workouts')).toBeVisible()
  await expect(page.getByText('Coming soon')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Back to workouts' })).toHaveAttribute('href', '/')
  await expectAccessible(page)
})
