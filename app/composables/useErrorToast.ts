type ErrorToast = (title: string, error: unknown, fallback: string) => void

export const useErrorToast = (): ErrorToast => {
  const toast = useToast()
  const translate = useTranslate()
  return (title, error, fallback) => toast.add({ title, description: getErrorMessage(error, fallback, translate), color: 'error', icon: 'i-lucide-circle-exclamation-point' })
}
