import { expect } from '@playwright/test'
import { MIX_NAME } from './support/account'
import { expectAccessible } from './support/a11y'
import { test, visit } from './support/fixtures'

test('lists recorded sessions', async ({ page }) => {
  await visit(page, '/history')
  await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible()
  await expect(page.getByText(MIX_NAME).first()).toBeVisible()
  await expectAccessible(page)
})
