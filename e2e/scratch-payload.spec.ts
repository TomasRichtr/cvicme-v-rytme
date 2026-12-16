import { expect } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { test } from './support/fixtures'

// Throwaway: not part of the suite.
test.skip('dumps the upgrade page html', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop-light', 'one project')
  const response = await page.goto('/upgrade')
  expect(response).not.toBeNull()
  if (response) writeFileSync('/private/var/folders/x_/vsqcfrf909x93kqy503cvxyw0000gn/T/opencode/checkout/upgrade.html', await response.text())
  const urls: string[] = []
  page.on('request', request => urls.push(request.url()))
  await page.waitForTimeout(3000)
  writeFileSync('/private/var/folders/x_/vsqcfrf909x93kqy503cvxyw0000gn/T/opencode/checkout/urls.txt', urls.join('\n'))
})
