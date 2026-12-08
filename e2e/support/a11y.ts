import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'

// Nothing that is tapped mid-workout may be smaller than this (WCAG 2.5.8 asks for 24).
export const expectMinTarget = async (control: Locator, size: number): Promise<void> => {
  const box = await control.boundingBox()
  expect(box?.height ?? 0, 'height').toBeGreaterThanOrEqual(size)
  expect(box?.width ?? 0, 'width').toBeGreaterThanOrEqual(size)
}

// Enter and leave transitions read as low-contrast text to axe; the ring and playhead never settle.
const TRANSITIONING = '[class*="-enter-"], [class*="-leave-"]'
const PERPETUAL_MOTION = '[data-slot=ring], [data-slot=playhead]'

export const expectAccessible = async (page: Page): Promise<void> => {
  // Vue applies a transition's class one frame before the transition itself runs, hence both checks.
  await page.waitForFunction(([transitioning, perpetual]) => document.querySelector(transitioning) === null && document.getAnimations().every(animation =>
    animation.playState !== 'running' || (animation.effect instanceof KeyframeEffect && animation.effect.target instanceof Element && animation.effect.target.closest(perpetual) !== null)), [TRANSITIONING, PERPETUAL_MOTION] as const)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  const report = violations.map(({ id, help, nodes }) => [`${id}: ${help}`, ...nodes.map(({ target }) => `  ${String(target)}`)].join('\n'))
  expect(violations.map(({ id }) => id), report.join('\n')).toEqual([])
}
