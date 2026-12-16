import { randomUUID } from 'node:crypto'

const SCRIPT_OPEN_TAG = /<script\b(?![^>]*\snonce=)[^>]*>/g

const withNonce = (nonce: string, chunks: string[]): string[] => chunks.map(chunk => chunk.replace(SCRIPT_OPEN_TAG, tag => tag.replace('<script', `<script nonce="${nonce}"`)))

const contentSecurityPolicy = (nonce: string): string => [
  'default-src \'self\'',
  // Paddle's checkout: its script and stylesheet, which the upgrade page loads, and the frame the checkout runs in.
  `script-src 'self' 'nonce-${nonce}' https://cdn.paddle.com`,
  'style-src \'self\' \'unsafe-inline\' https://cdn.paddle.com https://sandbox-cdn.paddle.com',
  'img-src \'self\' data: https:',
  'font-src \'self\' data:',
  'media-src \'self\' blob:',
  'connect-src \'self\'',
  'frame-src https://*.paddle.com',
  'worker-src \'self\' blob:',
  'manifest-src \'self\'',
  'object-src \'none\'',
  'base-uri \'self\'',
  'form-action \'self\'',
  'frame-ancestors \'none\''
].join('; ')

// Dev is skipped: Vite, Nuxt DevTools and HMR inject their own inline scripts.
// Browsers report one `script-src eval` violation per page: valibot (inside Nuxt UI) probes for Function() and falls back to its interpreter.
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html, { event }) => {
    if (process.env.NODE_ENV === 'development') return
    const nonce = randomUUID()
    html.head = withNonce(nonce, html.head)
    html.bodyPrepend = withNonce(nonce, html.bodyPrepend)
    html.bodyAppend = withNonce(nonce, html.bodyAppend)
    setResponseHeader(event, 'content-security-policy', contentSecurityPolicy(nonce))
  })

  nitroApp.hooks.hook('beforeResponse', (event) => {
    event.node.res.removeHeader('x-powered-by')
    // Only the public address belongs in a search index; previews and local runs serve the same content.
    const siteHost = URL.parse(useRuntimeConfig(event).public.i18n.baseUrl)?.host
    const requestHosts = [getRequestHost(event), getRequestHost(event, { xForwardedHost: true })]
    if (siteHost && !requestHosts.includes(siteHost)) setResponseHeader(event, 'x-robots-tag', 'noindex')
  })
})
