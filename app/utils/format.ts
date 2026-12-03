export const formatClock = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0')
  const seconds = (totalSeconds % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
}

export const formatDuration = (totalSeconds: number): string => {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const parts = [hours && `${hours} h`, minutes && `${minutes} min`, !hours && seconds && `${seconds} s`]
  return parts.filter(Boolean).join(' ') || '0 s'
}

export const pluralize = (count: number, singular: string, plural = `${singular}s`): string => `${count} ${count === 1 ? singular : plural}`

const dateTimeFormatter = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' })

export const formatDateTime = (isoDate: string): string => dateTimeFormatter.format(new Date(isoDate))

export const getErrorMessage = (error: unknown, fallback: string): string => {
  const message = (error as { data?: { message?: unknown } } | null)?.data?.message
  return typeof message === 'string' ? message : fallback
}
