import { expect, type Locator } from '@playwright/test'

// Nuxt UI centres only `block` buttons, so a square (`min-w-11`) or stretched (`flex-1`) one hugs its start as soon
// as `justify-center` is gone. An icon-only button centres its icon, any other its icon and label together.
// Layout rounds to 1/64 px, hence the tolerance of 1 px.
export const expectCentered = async (controls: Locator): Promise<void> => {
  for (const control of await controls.all()) {
    const { x, y } = await control.evaluate((el) => {
      const box = el.getBoundingClientRect()
      const content = [...el.children].map(child => child.getBoundingClientRect()).filter(({ width, height }) => width > 0 && height > 0)
      // Content centre minus button centre.
      const offset = (start: 'left' | 'top', end: 'right' | 'bottom'): number =>
        (Math.min(...content.map(rect => rect[start])) - box[start] - (box[end] - Math.max(...content.map(rect => rect[end])))) / 2
      return { x: offset('left', 'right'), y: offset('top', 'bottom') }
    })
    const name = (await control.getAttribute('aria-label')) ?? (await control.textContent() ?? '').trim()
    expect(Math.abs(x), `"${name}" is centred horizontally`).toBeLessThanOrEqual(1)
    expect(Math.abs(y), `"${name}" is centred vertically`).toBeLessThanOrEqual(1)
  }
}
