import type { Translate } from '~/utils/format'

export const useTranslate = (): Translate => {
  const { t, te } = useI18n()
  return key => (te(key) ? t(key) : key)
}
