import { expect, type Locator, type Page } from '@playwright/test'

// The narrowest phones in use, the project's own 390 px included.
export const PHONE_WIDTHS = [360, 375, 390]

// An iPhone's home-indicator inset. Desktop browsers report no inset, so a page stands in for the device:
// the app reads every inset from these custom properties.
export const HOME_INDICATOR_INSET = 34

export const simulateHomeIndicator = async (page: Page): Promise<void> => {
  await page.addInitScript((inset) => {
    document.addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('--safe-bottom', `${inset}px`), { once: true })
  }, HOME_INDICATOR_INSET)
}

// By markup, not by role: an open sheet or dialog hides the rest of the page from the accessibility tree.
export const tabBar = (page: Page): Locator => page.locator('nav[aria-label="Main navigation"]')

// An open sheet or dialog is painted over the bar: a tap there cannot reach the bar.
export const expectTabBarCovered = async (page: Page): Promise<void> => {
  const covered = await tabBar(page).evaluate((bar) => {
    const { x, y, width, height } = bar.getBoundingClientRect()
    return !bar.contains(document.elementFromPoint(x + width / 2, y + height / 2))
  })
  expect(covered, 'the tab bar is covered').toBe(true)
}

export const expectNoHorizontalOverflow = async (page: Page): Promise<void> => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, 'horizontal overflow').toBeLessThanOrEqual(0)
}

// The control's bottom edge stays clear of the tab bar's top edge.
export const expectAboveTabBar = async (control: Locator, label: string): Promise<void> => {
  const [box, bar] = await Promise.all([control.boundingBox(), tabBar(control.page()).boundingBox()])
  if (!box || !bar) throw new Error(`${label}: the control or the tab bar is not rendered`)
  expect(box.y + box.height, `${label} ends above the tab bar`).toBeLessThanOrEqual(bar.y)
}
