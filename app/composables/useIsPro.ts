import type { ComputedRef } from 'vue'

// Shares the cached `/api/me` request with the auth middleware.
export const useIsPro = async (): Promise<ComputedRef<boolean>> => {
  const { data } = await useFetch('/api/me')
  return computed(() => data.value?.isPro === true)
}
