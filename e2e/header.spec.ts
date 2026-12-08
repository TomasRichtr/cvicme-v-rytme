import { expect, type Locator, type Page } from '@playwright/test'
import { expectAccessible, expectMinTarget } from './support/a11y'
import { expectCentered } from './support/centered'
import { test, visit } from './support/fixtures'

// The narrowest phones in use, the project's own 390 px included.
const PHONE_WIDTHS = [360, 375, 390]
const PAGES = ['/', '/history', '/workouts/new', '/upgrade', '/login']

const expectNoHorizontalOverflow = async (page: Page): Promise<void> => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, 'horizontal overflow').toBeLessThanOrEqual(0)
}

const expectInsideViewport = async (page: Page, element: Locator): Promise<void> => {
  const viewport = page.viewportSize()
  const box = await element.boundingBox()
  expect(viewport).not.toBeNull()
  expect(box).not.toBeNull()
  if (viewport && box) {
    expect(box.x, 'starts inside the viewport').toBeGreaterThanOrEqual(0)
    expect(box.x + box.width, 'ends inside the viewport').toBeLessThanOrEqual(viewport.width)
  }
}

const accountMenu = (page: Page): Locator => page.getByRole('menu')

const openAccountMenu = async (page: Page, name = 'Account menu'): Promise<void> => {
  await page.getByRole('button', { name }).click()
  await accountMenu(page).waitFor({ state: 'visible' })
  // The menu scales in; axe reads the half-faded text as low contrast.
  await page.waitForTimeout(300)
}

test.describe('phones', () => {
  test.skip(({ isMobile }) => !isMobile, 'phones only')

  test('keeps every page inside a phone viewport', async ({ page }) => {
    // Five page loads under the whole suite.
    test.slow()
    for (const path of PAGES) {
      await visit(page, path)
      for (const width of PHONE_WIDTHS) {
        await page.setViewportSize({ width, height: 844 })
        await expectNoHorizontalOverflow(page)
      }
    }
  })

  test('carries nothing but the brand and the account in the top bar', async ({ page }) => {
    await visit(page, '/')
    const bar = page.locator('header')
    await expect(bar.getByRole('button')).toHaveCount(1)
    await expect(bar.getByRole('link')).toHaveCount(1)
    await expect(bar.getByRole('button', { name: 'Account menu' })).toBeVisible()
    await expectNoHorizontalOverflow(page)
  })

  test('navigates with the tab bar fixed at the bottom', async ({ page }) => {
    await visit(page, '/')
    const navigation = page.getByRole('navigation', { name: 'Main navigation' })
    const box = await navigation.boundingBox()
    const viewport = page.viewportSize()
    expect(box).not.toBeNull()
    expect(viewport).not.toBeNull()
    if (box && viewport) expect(Math.abs(box.y + box.height - viewport.height), 'tab bar sits on the bottom edge').toBeLessThanOrEqual(1)
    await expect(navigation).toHaveCSS('position', 'fixed')
    const workouts = navigation.getByRole('link', { name: 'Workouts' })
    const history = navigation.getByRole('link', { name: 'History' })
    await expect(workouts).toHaveAttribute('aria-current', 'page')
    for (const tab of [workouts, history]) await expectMinTarget(tab, 48)

    await history.click()
    await expect(page).toHaveURL(/\/history$/)
    await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible()
    await expect(history).toHaveAttribute('aria-current', 'page')
    await expect(workouts).not.toHaveAttribute('aria-current')
    // The page keeps its last rows clear of the bar.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const covered = await page.locator('main').evaluate((main, selector) => {
      const bar = document.querySelector(selector)
      return bar === null || [...main.querySelectorAll('h1, h2, li')].every(element => element.getBoundingClientRect().bottom <= bar.getBoundingClientRect().top)
    }, 'nav[aria-label="Main navigation"]')
    expect(covered, 'content hidden behind the tab bar').toBe(true)
    await expectAccessible(page)
  })

  test('keeps language and theme inside the account menu', async ({ page }) => {
    await visit(page, '/')
    await openAccountMenu(page)
    const menu = accountMenu(page)
    await expectInsideViewport(page, menu)
    await expect(menu.getByRole('menuitemcheckbox', { name: 'English', exact: true })).toHaveAttribute('aria-checked', 'true')
    await expect(menu.getByRole('menuitemcheckbox', { name: 'Auto', exact: true })).toHaveAttribute('aria-checked', 'true')
    for (const control of await menu.getByRole('menuitemcheckbox').all()) await expectMinTarget(control, 44)
    await expectAccessible(page)

    // The dark switch flips the scheme on the root element.
    await menu.getByRole('menuitemcheckbox', { name: 'Dark', exact: true }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await expect(menu).toBeHidden()

    await openAccountMenu(page)
    await accountMenu(page).getByRole('menuitemcheckbox', { name: 'Čeština', exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'cs')
    await expect(page.getByRole('heading', { level: 1, name: 'Vaše tréninky' })).toBeVisible()

    await openAccountMenu(page, 'Nabídka účtu')
    await expect(accountMenu(page).getByRole('menuitemcheckbox', { name: 'Tmavý', exact: true })).toHaveAttribute('aria-checked', 'true')
    await expect(accountMenu(page).getByRole('menuitemcheckbox', { name: 'Čeština', exact: true })).toHaveAttribute('aria-checked', 'true')
  })
})

test.describe('tablet and desktop', () => {
  test.skip(({ isMobile }) => isMobile, 'tablet and desktop only')

  test('lines up language, theme and account as equal controls', async ({ page }) => {
    await visit(page, '/')
    const header = page.locator('header')
    const controls = [
      ...await header.getByRole('button', { name: /^Switch to/ }).all(),
      ...await header.getByRole('button', { name: /theme$/ }).all(),
      header.getByRole('button', { name: 'Account menu' })
    ]
    const boxes = []
    for (const control of controls) {
      await expect(control).toBeVisible()
      const box = await control.boundingBox()
      expect(box).not.toBeNull()
      if (box) boxes.push(box)
    }
    expect(boxes.map(({ height }) => height), 'every control is 44 px tall').toEqual(boxes.map(() => 44))
    const lefts = boxes.map(({ x }) => Math.round(x))
    expect(lefts, 'language, theme and account from left to right').toEqual([...lefts].sort((a, b) => a - b))
    await expectCentered(header.getByRole('button'))
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeHidden()
  })

  test('keeps the navigation centred in the desktop header', async ({ page }) => {
    test.skip(!test.info().project.name.startsWith('desktop'), 'desktop only')
    await visit(page, '/')
    const header = await page.locator('header').boundingBox()
    const workouts = await page.getByRole('link', { name: 'Workouts', exact: true }).boundingBox()
    const history = await page.getByRole('link', { name: 'History', exact: true }).boundingBox()
    expect(header).not.toBeNull()
    expect(workouts).not.toBeNull()
    expect(history).not.toBeNull()
    if (header && workouts && history) {
      expect(Math.abs((workouts.x + history.x + history.width) / 2 - (header.x + header.width / 2)), 'navigation is centred').toBeLessThanOrEqual(2)
    }
    await expect(page.getByRole('link', { name: 'Workouts', exact: true })).toHaveAttribute('aria-current', 'page')
  })
})
