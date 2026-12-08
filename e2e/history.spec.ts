import { expect } from '@playwright/test'
import { MIX_NAME } from './support/account'
import { expectAccessible } from './support/a11y'
import { test, visit } from './support/fixtures'

test('lists recorded sessions', async ({ page }) => {
  await visit(page, '/history')
  await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible()
  await expect(page.getByText(MIX_NAME).first()).toBeVisible()
  await expect(page.getByText('Today', { exact: true })).toBeVisible()
  await expectAccessible(page)
})

test('lays the sessions out as a table from desktop only', async ({ page }) => {
  await visit(page, '/history')
  const table = page.getByRole('table')
  const isDesktop = test.info().project.name.startsWith('desktop')
  await expect(table).toBeVisible({ visible: isDesktop })
  if (isDesktop) {
    for (const header of ['Workout', 'Started', 'Rounds', 'Duration']) await expect(table.getByRole('columnheader', { name: header, exact: true })).toBeVisible()
    await expect(table.getByRole('rowgroup')).not.toHaveCount(0)
  }
})

test('offers a retry instead of an empty state when the history cannot be loaded', async ({ page }) => {
  await visit(page, '/')
  await page.route('**/api/sessions', route => route.fulfill({ status: 500 }))
  await page.getByRole('link', { name: 'History', exact: true }).click()
  await expect(page.getByText('History could not be loaded')).toBeVisible()
  await expect(page.getByText('No sessions yet')).toHaveCount(0)
  await page.unroute('**/api/sessions')
  await page.getByRole('button', { name: 'Try again', exact: true }).click()
  await expect(page.getByText(MIX_NAME).first()).toBeVisible()
  await expectAccessible(page)
})
