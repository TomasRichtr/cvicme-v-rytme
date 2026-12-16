import type { ComputedRef } from 'vue'

export const useIsPro = async (): Promise<ComputedRef<boolean>> => {
  const { data } = await useCurrentAccount()
  return computed(() => data.value?.isPro === true)
}
