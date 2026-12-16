// A server route rather than a static file: the sitemap address has to follow the public site URL.
export default defineEventHandler((event) => {
  setResponseHeader(event, 'content-type', 'text/plain')
  const { baseUrl } = useRuntimeConfig(event).public.i18n
  return ['User-agent: *', 'Disallow: /api/', '', `Sitemap: ${baseUrl}/sitemap.xml`, ''].join('\n')
})
