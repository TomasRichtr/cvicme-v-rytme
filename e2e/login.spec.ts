import { expect } from '@playwright/test'
import { expectAccessible } from './support/a11y'
import { test, visit } from './support/fixtures'

test.use({ storageState: { cookies: [], origins: [] } })

test('renders the sign-in form', async ({ page }) => {
  await visit(page, '/login')
  await expect(page.getByText('Welcome back', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Email')).toBeVisible()
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
  await expectAccessible(page)
})
