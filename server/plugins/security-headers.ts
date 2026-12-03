import { randomUUID } from 'node:crypto'

const SCRIPT_OPEN_TAG = /<script\b(?![^>]*\snonce=)[^>]*>/g

const withNonce = (nonce: string, chunks: string[]): string[] => chunks.map(chunk => chunk.replace(SCRIPT_OPEN_TAG, tag => tag.replace('<script', `<script nonce="${nonce}"`)))

const contentSecurityPolicy = (nonce: string): string => [
  'default-src \'self\'',
  `script-src 'self' 'nonce-${nonce}'`,
  'style-src \'self\' \'unsafe-inline\'',
  'img-src \'self\' data: https:',
  'font-src \'self\' data:',
  'media-src \'self\' blob:',
  'connect-src \'self\'',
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
  })
})
