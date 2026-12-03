const MAX_BODY_BYTES = 64 * 1024

// Workouts and auth payloads are a few KB at most; the platform itself allows 4.5 MB.
export default defineEventHandler((event) => {
  if (!event.path.startsWith('/api/')) return
  setResponseHeader(event, 'cache-control', 'no-store')
  const contentLength = Number(event.headers.get('content-length'))
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) throw createError({ statusCode: 413, statusMessage: 'Payload Too Large' })
})
