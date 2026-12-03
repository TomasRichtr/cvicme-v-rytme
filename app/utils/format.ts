// Returns the key itself when there is no translation for it, so plain-text messages pass through untouched.
export type Translate = (key: string) => string

export const formatClock = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0')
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

const dateTimeFormatters = useMemoize((locale: string): Intl.DateTimeFormat => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }))

export const formatDateTime = (isoDate: string, locale: string): string => dateTimeFormatters(locale).format(new Date(isoDate))

// Server failures carry translation keys (form validation) or stable auth error codes instead of prose.
export const getErrorMessage = (error: unknown, fallback: string, translate: Translate): string => {
  const { data, status } = (error as { data?: { message?: unknown, code?: unknown }, status?: unknown } | null) ?? {}
  const code = status === 429 ? 'TOO_MANY_REQUESTS' : data?.code
  const key = typeof code === 'string' ? `errors.auth.${code}` : data?.message
  const message = typeof key === 'string' ? translate(key) : ''
  if (message && message !== key) return message
  return typeof data?.message === 'string' ? data.message : fallback
}
