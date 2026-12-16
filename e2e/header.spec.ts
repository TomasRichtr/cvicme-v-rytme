import { expect, type Locator, type Page } from '@playwright/test'
import { MIX_NAME, routineId } from './support/account'
import { expectAccessible, expectMinTarget } from './support/a11y'
import { expectCentered } from './support/centered'
import { test, visit } from './support/fixtures'
import { expectAboveTabBar, expectNoHorizontalOverflow, expectTabBarCovered, HOME_INDICATOR_INSET, PHONE_WIDTHS, simulateHomeIndicator, tabBar } from './support/phone'

const PAGES = ['/', '/history', '/workouts/new', '/upgrade', '/login']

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

  test('keeps the last control of every page above the tab bar, home indicator included', async ({ page, request }) => {
    // One load per page: the three widths only resize the viewport.
    test.slow()
    await simulateHomeIndicator(page)
    const save = (page: Page): Locator => page.getByRole('button', { name: 'Save workout' })
    const pages: [string, (page: Page) => Locator][] = [
      ['/', page => page.getByRole('link', { name: 'Start', exact: true }).last()],
      ['/history', page => page.locator('main li').last()],
      ['/workouts/new', save],
      [`/workouts/${await routineId(request, MIX_NAME)}/edit`, save],
      ['/upgrade', page => page.getByRole('link', { name: 'Back to workouts' })]
    ]
    for (const [path, lastControl] of pages) {
      await visit(page, path)
      for (const width of PHONE_WIDTHS) {
        await page.setViewportSize({ width, height: 844 })
        expect((await tabBar(page).boundingBox())?.height, `${path} at ${width}: the bar is as tall as its items, line and inset`).toBe(48 + 1 + HOME_INDICATOR_INSET)
        // Halfway down a scrolling page, the editor's Save footer stays pinned right above the bar.
        if (path.startsWith('/workouts')) {
          await page.evaluate(() => window.scrollTo(0, (document.documentElement.scrollHeight - window.innerHeight) / 2))
          const [footer, bar] = await Promise.all([page.locator('form .sticky').boundingBox(), tabBar(page).boundingBox()])
          expect(footer && bar && Math.abs(footer.y + footer.height - bar.y) <= 1, `${path} at ${width}: the Save footer sits right on the bar`).toBe(true)
        }
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        await expectAboveTabBar(lastControl(page), `${path} at ${width}`)
      }
    }
  })

  test('keeps the exercise sheet and dialogs above the tab bar', async ({ page }) => {
    await simulateHomeIndicator(page)
    await visit(page, '/workouts/new')
    await page.getByLabel('Exercise', { exact: true }).click()
    const sheet = page.getByRole('dialog')
    await expect(sheet).toBeVisible()
    // The sheet covers the bar, and scrolled to its end its last row clears the home indicator.
    await expectTabBarCovered(page)
    const last = sheet.getByRole('button').last()
    await last.scrollIntoViewIfNeeded()
    const box = await last.boundingBox()
    const viewport = page.viewportSize()
    expect(box && viewport && box.y + box.height <= viewport.height - HOME_INDICATOR_INSET, 'the sheet\'s last row ends above the home indicator').toBe(true)

    await visit(page, '/')
    await page.getByLabel('Delete workout', { exact: true }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: 'Delete this workout?' })).toBeVisible()
    await expectTabBarCovered(page)
    await expectAboveTabBar(dialog.getByRole('button').last(), 'dialog buttons')
    await expectAccessible(page)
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
    // The Czech pages live under their own prefix, and the navigation follows.
    await expect(page).toHaveURL(/\/cs$/)
    await expect(page.getByRole('link', { name: 'Tréninky', exact: true })).toHaveAttribute('aria-current', 'page')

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
      ...await header.getByRole('link', { name: /^Switch to/ }).all(),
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
