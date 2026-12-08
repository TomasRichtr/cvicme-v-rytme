// Returns the key itself when there is no translation for it, so plain-text messages pass through untouched.
export type Translate = (key: string) => string

// `m:ss` without a padded minute: four characters keep the clock at its 96 px size inside the ring.
export const formatClock = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / 60).toString()
  const seconds = (totalSeconds % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
}

const durationUnits = (t: Translate) => ({ hour: t('common.units.hour'), minute: t('common.units.minute'), second: t('common.units.second') })

export const formatDuration = (totalSeconds: number, t: Translate): string => {
  const { hour, minute, second } = durationUnits(t)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const parts = [hours && `${hours} ${hour}`, minutes && `${minutes} ${minute}`, !hours && seconds && `${seconds} ${second}`]
  return parts.filter(Boolean).join(' ') || `0 ${second}`
}

const clockFormatters = useMemoize((locale: string): Intl.DateTimeFormat => new Intl.DateTimeFormat(locale, { timeStyle: 'short' }))
const dayFormatters = useMemoize((locale: string): Intl.DateTimeFormat => new Intl.DateTimeFormat(locale, { dateStyle: 'full' }))

export const formatTime = (isoDate: string, locale: string): string => clockFormatters(locale).format(new Date(isoDate))

export const formatDay = (isoDate: string, locale: string): string => dayFormatters(locale).format(new Date(isoDate))

// Server failures carry translation keys (form validation) or stable auth error codes instead of prose.
// Nitro nests what a handler gave `createError` under `data`; better-auth responds with the bare object.
type ErrorPayload = { message?: unknown, code?: unknown }

export const getErrorMessage = (error: unknown, fallback: string, translate: Translate): string => {
  const { data, status } = (error as { data?: ErrorPayload & { data?: ErrorPayload | null }, status?: unknown } | null) ?? {}
  const payload = data?.data ?? data
  const code = status === 429 ? 'TOO_MANY_REQUESTS' : payload?.code
  const key = typeof code === 'string' ? `errors.auth.${code}` : payload?.message
  const message = typeof key === 'string' ? translate(key) : ''
  if (message && message !== key) return message
  return typeof payload?.message === 'string' ? payload.message : fallback
}
