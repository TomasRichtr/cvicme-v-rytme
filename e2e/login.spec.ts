import { expect } from '@playwright/test'
import { expectAccessible } from './support/a11y'
import { expectCentered } from './support/centered'
import { test, visit } from './support/fixtures'

test.use({ storageState: { cookies: [], origins: [] } })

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
