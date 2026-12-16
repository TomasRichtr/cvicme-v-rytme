import { PUBLIC_PAGES } from '#shared/public-pages'

export default defineEventHandler((event) => {
  setResponseHeader(event, 'content-type', 'application/xml')
  const { baseUrl, defaultLocale, locales } = useRuntimeConfig(event).public.i18n
  const codes = locales.flatMap(({ code }) => code ?? [])

  const pageUrl = (page: string, code: string): string => {
    const prefix = code === defaultLocale ? '' : `/${code}`
    return new URL(page === 'index' ? (prefix || '/') : `${prefix}/${page}`, baseUrl).href
  }

  const link = (hreflang: string, page: string): string =>
    `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${pageUrl(page, hreflang === 'x-default' ? defaultLocale : hreflang)}" />`

  // Every language version is its own entry, and each lists all the others.
  const urls = PUBLIC_PAGES.flatMap(page =>
    codes.map(code =>
      ['  <url>', `    <loc>${pageUrl(page, code)}</loc>`, ...codes.map(other => link(other, page)), link('x-default', page), '  </url>'].join('\n')
    )
  )

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    ''
  ].join('\n')
})
