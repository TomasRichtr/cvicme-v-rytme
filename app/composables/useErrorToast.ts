type ErrorToast = (title: string, error: unknown, fallback: string) => void

export const useErrorToast = (): ErrorToast => {
  const toast = useToast()
  return (title, error, fallback) => toast.add({ title, description: getErrorMessage(error, fallback), color: 'error', icon: 'i-lucide-circle-exclamation-point' })
}
