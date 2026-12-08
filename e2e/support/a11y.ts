import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'

// Nothing that is tapped mid-workout may be smaller than this (WCAG 2.5.8 asks for 24).
export const expectMinTarget = async (control: Locator, size: number): Promise<void> => {
  const box = await control.boundingBox()
  expect(box?.height ?? 0, 'height').toBeGreaterThanOrEqual(size)
  expect(box?.width ?? 0, 'width').toBeGreaterThanOrEqual(size)
}

// The counterpart of a target taller than its control (a tag's remove button): the colour the control shows for it on
// hover fills only the box the control gives it.
export const expectHoverColourInside = async (control: Locator, container: Locator): Promise<void> => {
  await control.hover()
  // Phones have no hover (Tailwind wraps `hover:` in `@media (hover: hover)`); elsewhere the colour must be on, or there is nothing to contain.
  if (await control.page().evaluate(() => matchMedia('(hover: hover)').matches)) {
    await expect.poll(() => control.evaluate(element => getComputedStyle(element).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
  }
  const painted = await control.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    // A colour clipped to the content box (`bg-clip-content`) stays out of the padding.
    const inset = (padding: string): number => (style.backgroundClip === 'content-box' ? Number.parseFloat(padding) : 0)
    const padding = { top: inset(style.paddingTop), right: inset(style.paddingRight), bottom: inset(style.paddingBottom), left: inset(style.paddingLeft) }
    return { x: x + padding.left, y: y + padding.top, right: x + width - padding.right, bottom: y + height - padding.bottom }
  })
  const box = await container.boundingBox()
  if (!box) throw new Error('The container is not rendered')
  // How far the colour reaches outside the box on each side. Layout rounds to 1/64 px, hence the tolerance of 1 px.
  const outside = { left: box.x - painted.x, top: box.y - painted.y, right: painted.right - box.x - box.width, bottom: painted.bottom - box.y - box.height }
  for (const side of ['left', 'top', 'right', 'bottom'] as const) expect(outside[side], `${side}: the hover colour stays inside`).toBeLessThanOrEqual(1)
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
