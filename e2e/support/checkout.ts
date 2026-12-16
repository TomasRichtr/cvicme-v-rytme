// Only the dev server reads this header, where it stands in for a configured Paddle account; a build compiles that away.
export const CHECKOUT_MOCK = { 'x-checkout-mock': '1' } as const

// Stands in for https://cdn.paddle.com/paddle/v2/paddle.js: records what the app asks of Paddle instead of doing it.
export const PADDLE_STUB = `window.paddleCalls = [];
window.Paddle = {
  Environment: { set: (environment) => window.paddleCalls.push({ environment }) },
  Initialize: (options) => window.paddleCalls.push({ initialize: options }),
  Checkout: { open: (options) => window.paddleCalls.push({ open: options }) }
};`
